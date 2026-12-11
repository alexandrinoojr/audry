import { describe, expect, it } from 'vitest';
import { OWNER_IDENTITY, TestApi } from './fakes/test-deps';

type ErrorBody = { error: { code: string } };

async function expectUnauthorized(response: Response, code: string): Promise<void> {
  expect(response.status).toBe(401);
  expect(((await response.json()) as ErrorBody).error.code).toBe(code);
}

describe('requireSession (CONTA-04, CONTA-05)', () => {
  it('sem cookie → 401 UNAUTHENTICATED', async () => {
    await expectUnauthorized(await new TestApi().request('/api/v1/me'), 'UNAUTHENTICATED');
  });

  it('token inválido → 401 UNAUTHENTICATED sem consultar o banco', async () => {
    const api = new TestApi();
    const response = await api.request('/api/v1/me', { headers: { cookie: '__Host-audry-at=x' } });

    await expectUnauthorized(response, 'UNAUTHENTICATED');
    expect(api.fakes.sessionStatus.checkedSessionIds).toEqual([]);
  });

  it('token expirado → 401 SESSION_EXPIRED (o cliente renova)', async () => {
    const api = new TestApi();
    api.fakes.tokenVerifier.reject('at-expired', 'expired');
    const response = await api.request('/api/v1/me', {
      headers: { cookie: '__Host-audry-at=at-expired' },
    });

    await expectUnauthorized(response, 'SESSION_EXPIRED');
  });

  it('sessão encerrada no servidor → 401 e cookies apagados (decisão 4)', async () => {
    const api = new TestApi();
    const cookie = api.signIn();
    api.fakes.sessionStatus.end(OWNER_IDENTITY.sessionId);
    const response = await api.request('/api/v1/me', { headers: { cookie } });
    const cleared = response.headers.getSetCookie();

    await expectUnauthorized(response, 'UNAUTHENTICATED');
    expect(cleared.some((c) => c.startsWith('__Host-audry-at=;') && c.includes('Max-Age=0'))).toBe(
      true,
    );
    expect(
      cleared.some((c) => c.startsWith('__Secure-audry-rt=;') && c.includes('Max-Age=0')),
    ).toBe(true);
  });

  it('cookie sem prefixo __Host- não vale como sessão', async () => {
    const api = new TestApi();
    api.signIn();
    const response = await api.request('/api/v1/me', { headers: { cookie: 'audry-at=at-owner' } });

    await expectUnauthorized(response, 'UNAUTHENTICATED');
  });

  it('sessão ativa → confere o session_id do JWT no banco e segue', async () => {
    const api = new TestApi();
    const response = await api.request('/api/v1/me', { headers: { cookie: api.signIn() } });

    expect(response.status).toBe(200);
    expect(api.fakes.sessionStatus.checkedSessionIds).toEqual([OWNER_IDENTITY.sessionId]);
  });
});
