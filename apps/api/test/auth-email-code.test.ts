import { EMAIL_CODE_SENT_MESSAGE } from '@audry/contracts/auth';
import { MeResponseSchema } from '@audry/contracts/me';
import { describe, expect, it } from 'vitest';
import { OWNER_IDENTITY, preLoginHeaders, TestApi } from './fakes/test-deps';

const EMAIL_CODE_PATH = '/api/v1/auth/email-code';
const VERIFY_PATH = '/api/v1/auth/email-code/verify';
const TOKEN_FIELD_PATTERN = /access_token|refresh_token|accessToken|refreshToken|at-\d|rt-\d/;

function postJson(api: TestApi, path: string, body: unknown): Promise<Response> {
  return api.request(path, {
    method: 'POST',
    headers: preLoginHeaders(),
    body: JSON.stringify(body),
  });
}

describe('POST /api/v1/auth/email-code (CONTA-02, resposta genérica)', () => {
  it('responde 202 com a mensagem única e envia depois da resposta, com e-mail normalizado', async () => {
    const api = new TestApi();
    const response = await postJson(api, EMAIL_CODE_PATH, { email: 'Dono@Exemplo.COM' });

    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({ message: EMAIL_CODE_SENT_MESSAGE });
    expect(api.fakes.authGateway.callsTo('sendEmailCode')).toEqual([
      { method: 'sendEmailCode', args: ['dono@exemplo.com'] },
    ]);
  });

  it('falha do envio não muda a resposta e o log não traz o e-mail', async () => {
    const api = new TestApi();
    api.fakes.authGateway.failNext('sendEmailCode', 'rate_limited');
    const response = await postJson(api, EMAIL_CODE_PATH, { email: 'dono@exemplo.com' });

    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({ message: EMAIL_CODE_SENT_MESSAGE });
    expect(api.fakes.logger.entries.map((entry) => entry.event)).toEqual([
      'email_code_send_failed',
    ]);
    expect(api.fakes.logger.serialized()).not.toContain('dono@exemplo.com');
  });

  it('e-mail inválido ou campo a mais responde 422 sem chamar o Supabase', async () => {
    const api = new TestApi();
    const invalid = await postJson(api, EMAIL_CODE_PATH, { email: 'nao-e-email' });
    const extra = await postJson(api, EMAIL_CODE_PATH, { email: 'dono@exemplo.com', admin: true });

    expect(invalid.status).toBe(422);
    expect(extra.status).toBe(422);
    expect(api.fakes.authGateway.calls).toEqual([]);
  });

  it('JSON ilegível responde 400 MALFORMED_JSON', async () => {
    const api = new TestApi();
    const response = await api.request(EMAIL_CODE_PATH, {
      method: 'POST',
      headers: preLoginHeaders(),
      body: '{email',
    });

    expect(response.status).toBe(400);
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe(
      'MALFORMED_JSON',
    );
  });
});

describe('POST /api/v1/auth/email-code/verify (CONTA-04, sessão só em cookie)', () => {
  it('código certo grava os dois cookies HttpOnly e responde 204 sem corpo', async () => {
    const api = new TestApi();
    const response = await postJson(api, VERIFY_PATH, {
      email: 'Dono@Exemplo.com',
      code: '123456',
    });
    const cookies = response.headers.getSetCookie();

    expect(response.status).toBe(204);
    expect(await response.text()).toBe('');
    expect(cookies.some((cookie) => cookie.startsWith('__Host-audry-at=at-1;'))).toBe(true);
    expect(cookies.some((cookie) => cookie.startsWith('__Secure-audry-rt=rt-1;'))).toBe(true);
    expect(api.fakes.authGateway.callsTo('verifyEmailCode')[0]?.args).toEqual([
      'dono@exemplo.com',
      '123456',
    ]);
  });

  it('código errado ou vencido responde 400 CODE_INVALID sem cookie', async () => {
    const api = new TestApi();
    api.fakes.authGateway.failNext('verifyEmailCode', 'invalid_code');
    const response = await postJson(api, VERIFY_PATH, {
      email: 'dono@exemplo.com',
      code: '000000',
    });

    expect(response.status).toBe(400);
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe(
      'CODE_INVALID',
    );
    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it('Supabase fora do ar responde 503 AUTH_UNAVAILABLE', async () => {
    const api = new TestApi();
    api.fakes.authGateway.failNext('verifyEmailCode', 'upstream_unavailable');
    const response = await postJson(api, VERIFY_PATH, {
      email: 'dono@exemplo.com',
      code: '123456',
    });

    expect(response.status).toBe(503);
  });

  it('código fora do formato de 6 dígitos responde 422', async () => {
    const api = new TestApi();
    const response = await postJson(api, VERIFY_PATH, {
      email: 'dono@exemplo.com',
      code: '12a456',
    });

    expect(response.status).toBe(422);
  });
});

describe('nenhuma resposta de /api/v1/auth/* traz token no corpo (T-01-17)', () => {
  it.each([
    { path: EMAIL_CODE_PATH, body: { email: 'dono@exemplo.com' } },
    { path: VERIFY_PATH, body: { email: 'dono@exemplo.com', code: '123456' } },
    { path: VERIFY_PATH, body: { email: 'dono@exemplo.com', code: 'xx' } },
  ])('$path', async ({ path, body }) => {
    const api = new TestApi();
    const response = await postJson(api, path, body);

    expect(await response.text()).not.toMatch(TOKEN_FIELD_PATTERN);
  });
});

describe('GET /api/v1/me', () => {
  it('com sessão: usuário, loja nula e csrfToken, no contrato e sem token', async () => {
    const api = new TestApi();
    const cookie = api.signIn();
    const response = await api.request('/api/v1/me', { headers: { cookie } });
    const text = await response.text();
    const body = MeResponseSchema.parse(JSON.parse(text));

    expect(response.status).toBe(200);
    expect(body.user).toEqual({ id: OWNER_IDENTITY.userId, email: OWNER_IDENTITY.email });
    expect(body.store).toBeNull();
    expect(body.csrfToken.length).toBeGreaterThan(20);
    expect(text).not.toContain('at-owner');
  });

  it('devolve a loja resumida quando o usuário tem loja', async () => {
    const api = new TestApi();
    const cookie = api.signIn();
    const store = { id: '33333333-3333-4333-8333-333333333333', name: 'Marmitaria Exemplo' };
    api.fakes.meReader.setSnapshot(OWNER_IDENTITY.userId, { store, nextStep: 'plan' });
    const response = await api.request('/api/v1/me', { headers: { cookie } });

    const body = MeResponseSchema.parse(await response.json());
    expect(body.store).toEqual(store);
    expect(body.nextStep).toBe('plan');
  });

  it('sem loja o próximo passo é store; nome e foto do JWT verificado aparecem no user', async () => {
    const api = new TestApi();
    const avatarUrl = 'https://lh3.googleusercontent.com/a/foto-de-teste';
    const cookie = api.signIn({ ...OWNER_IDENTITY, fullName: 'Ana Dona', avatarUrl });
    const response = await api.request('/api/v1/me', { headers: { cookie } });
    const body = MeResponseSchema.parse(await response.json());

    expect(body.nextStep).toBe('store');
    expect(body.user).toEqual({
      id: OWNER_IDENTITY.userId,
      email: OWNER_IDENTITY.email,
      fullName: 'Ana Dona',
      avatarUrl,
    });
  });

  it('sem cookie responde 401 UNAUTHENTICATED', async () => {
    const response = await new TestApi().request('/api/v1/me');

    expect(response.status).toBe(401);
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe(
      'UNAUTHENTICATED',
    );
  });
});
