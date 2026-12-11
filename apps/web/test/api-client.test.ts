import { MeResponseSchema } from '@audry/contracts/me';
import { describe, expect, it, vi } from 'vitest';
import { createApiClient, type SessionLossReason } from '../src/lib/api-client';
import { ApiError } from '../src/lib/api-error';
import { apiErrorBody, FakeApiFetch, meBody } from './fakes/fake-api-fetch';

function buildClient(fake: FakeApiFetch) {
  const lostReasons: SessionLossReason[] = [];
  const client = createApiClient({
    fetchImpl: fake.fetch,
    onSessionLost: (reason) => lostReasons.push(reason),
  });
  return { client, lostReasons };
}

describe('createApiClient: cabeçalhos e corpo', () => {
  it('usa /api/v1, same-origin e X-Audry-Client em toda chamada', async () => {
    const fake = new FakeApiFetch().on('GET /me', { status: 200, body: meBody() });
    const { client } = buildClient(fake);

    await client.request('/me', { schema: MeResponseSchema });

    expect(fake.calls[0]?.path).toBe('/me');
    expect(fake.calls[0]?.credentials).toBe('same-origin');
    expect(fake.calls[0]?.headers.get('x-audry-client')).toBe('web');
    expect(fake.calls[0]?.headers.has('content-type')).toBe(false);
  });

  it('manda JSON e o CSRF em memória só nas mutações', async () => {
    const fake = new FakeApiFetch()
      .on('POST /auth/logout', { status: 204 })
      .on('GET /me', { status: 200, body: meBody() });
    const { client } = buildClient(fake);
    client.setCsrfToken('csrf-1');

    await client.request('/auth/logout', { method: 'POST', body: {} });
    await client.request('/me', { schema: MeResponseSchema });

    expect(fake.calls[0]?.headers.get('x-csrf-token')).toBe('csrf-1');
    expect(fake.calls[0]?.headers.get('content-type')).toBe('application/json');
    expect(fake.calls[0]?.body).toEqual({});
    expect(fake.calls[1]?.headers.has('x-csrf-token')).toBe(false);
  });

  it('clearCsrfToken tira o header das próximas mutações', async () => {
    const fake = new FakeApiFetch().on('POST /auth/logout', { status: 204 });
    const { client } = buildClient(fake);
    client.setCsrfToken('csrf-1');
    client.clearCsrfToken();

    await client.request('/auth/logout', { method: 'POST', body: {} });

    expect(fake.calls[0]?.headers.has('x-csrf-token')).toBe(false);
  });
});

describe('createApiClient: renovação da sessão', () => {
  it('duas chamadas com 401 ao mesmo tempo geram um só POST /auth/refresh', async () => {
    const fake = new FakeApiFetch()
      .on('GET /me', { status: 401, body: apiErrorBody('SESSION_EXPIRED') })
      .on('GET /me', { status: 401, body: apiErrorBody('SESSION_EXPIRED') })
      .on('GET /me', { status: 200, body: meBody() });
    const refresh = fake.hold('POST /auth/refresh', { status: 204 });
    const { client } = buildClient(fake);

    const both = Promise.all([
      client.request('/me', { schema: MeResponseSchema }),
      client.request('/me', { schema: MeResponseSchema }),
    ]);
    await vi.waitFor(() => expect(fake.count('POST /auth/refresh')).toBe(1));
    refresh.release();
    const results = await both;

    expect(fake.count('POST /auth/refresh')).toBe(1);
    expect(results.map((me) => me.user.email)).toEqual(['dono@exemplo.com', 'dono@exemplo.com']);
  });

  it('401 sem cookie de access (UNAUTHENTICATED) também tenta renovar uma vez', async () => {
    const fake = new FakeApiFetch()
      .on('GET /me', { status: 401, body: apiErrorBody('UNAUTHENTICATED') })
      .on('GET /me', { status: 200, body: meBody() })
      .on('POST /auth/refresh', { status: 204 });
    const { client } = buildClient(fake);

    const me = await client.request('/me', { schema: MeResponseSchema });

    expect(me.csrfToken).toBe('csrf-test');
    expect(fake.count('GET /me')).toBe(2);
  });

  it('renovação recusada chama onSessionLost("expired") e lança o 401 original', async () => {
    const fake = new FakeApiFetch()
      .on('GET /me', { status: 401, body: apiErrorBody('SESSION_EXPIRED') })
      .on('POST /auth/refresh', { status: 401, body: apiErrorBody('SESSION_EXPIRED') });
    const { client, lostReasons } = buildClient(fake);

    const failure = client.request('/me', { schema: MeResponseSchema });

    await expect(failure).rejects.toMatchObject({ status: 401, code: 'SESSION_EXPIRED' });
    expect(lostReasons).toEqual(['expired']);
  });

  it('sem cookie de refresh (visitante novo) só lança o 401, sem aviso de sessão perdida', async () => {
    const fake = new FakeApiFetch()
      .on('GET /me', { status: 401, body: apiErrorBody('UNAUTHENTICATED') })
      .on('POST /auth/refresh', { status: 401, body: apiErrorBody('UNAUTHENTICATED') });
    const { client, lostReasons } = buildClient(fake);

    await expect(client.request('/me')).rejects.toBeInstanceOf(ApiError);
    expect(lostReasons).toEqual([]);
    expect(fake.count('GET /me')).toBe(1);
  });

  it('401 nas rotas /auth/* não dispara renovação (sem laço)', async () => {
    const fake = new FakeApiFetch().on('POST /auth/email-code/verify', {
      status: 401,
      body: apiErrorBody('UNAUTHENTICATED'),
    });
    const { client } = buildClient(fake);

    await expect(
      client.request('/auth/email-code/verify', { method: 'POST', body: {} }),
    ).rejects.toMatchObject({ status: 401 });
    expect(fake.count('POST /auth/refresh')).toBe(0);
  });
});

describe('createApiClient: CSRF e erros', () => {
  it('403 CSRF_INVALID busca o /me, guarda o token novo e repete uma vez', async () => {
    const fake = new FakeApiFetch()
      .on(
        'POST /auth/logout',
        { status: 403, body: apiErrorBody('CSRF_INVALID') },
        { status: 204 },
      )
      .on('GET /me', { status: 200, body: meBody('csrf-novo') });
    const { client } = buildClient(fake);

    await client.request('/auth/logout', { method: 'POST', body: {} });

    expect(fake.count('POST /auth/logout')).toBe(2);
    expect(fake.calls.at(-1)?.headers.get('x-csrf-token')).toBe('csrf-novo');
  });

  it('erro da API vira ApiError com status, code e fields', async () => {
    const fake = new FakeApiFetch().on('POST /auth/email-code', {
      status: 422,
      body: apiErrorBody('VALIDATION_FAILED', { email: 'invalid' }),
    });
    const { client } = buildClient(fake);

    const failure = client.request('/auth/email-code', { method: 'POST', body: { email: 'x' } });

    await expect(failure).rejects.toMatchObject({
      status: 422,
      code: 'VALIDATION_FAILED',
      fields: { email: 'invalid' },
    });
  });

  it('falha de rede vira ApiError NETWORK_ERROR com status 0', async () => {
    const offline = createApiClient({
      fetchImpl: () => Promise.reject(new TypeError('Failed to fetch')),
      onSessionLost: () => undefined,
    });

    await expect(offline.request('/me')).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
  });

  it('corpo fora do contrato vira INVALID_RESPONSE', async () => {
    const fake = new FakeApiFetch().on('GET /me', { status: 200, body: { user: 'x' } });
    const { client } = buildClient(fake);

    await expect(client.request('/me', { schema: MeResponseSchema })).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });

  it('erro sem envelope vira UNKNOWN_ERROR', async () => {
    const fake = new FakeApiFetch().on('GET /me', { status: 500 });
    const { client } = buildClient(fake);

    await expect(client.request('/me')).rejects.toMatchObject({
      status: 500,
      code: 'UNKNOWN_ERROR',
    });
  });

  it('cada chamada tem timeout (AbortSignal)', async () => {
    let signal: AbortSignal | null | undefined;
    const client = createApiClient({
      fetchImpl: (_input, init) => {
        signal = init.signal;
        return Promise.resolve(new Response(null, { status: 204 }));
      },
      onSessionLost: () => undefined,
      timeoutMs: 1000,
    });

    await client.request('/auth/logout', { method: 'POST', body: {} });

    expect(signal).toBeInstanceOf(AbortSignal);
  });
});
