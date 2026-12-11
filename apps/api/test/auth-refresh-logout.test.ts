import { describe, expect, it } from 'vitest';
import { createCsrfToken } from '../src/shared/security/csrf-token';
import { buildValidTestEnv } from './fakes/fake-env';
import { APP_TEST_ORIGIN, OWNER_IDENTITY, preLoginHeaders, TestApi } from './fakes/test-deps';

const REFRESH_PATH = '/api/v1/auth/refresh';
const LOGOUT_PATH = '/api/v1/auth/logout';

type ErrorBody = { error: { code: string } };

function refreshRequest(api: TestApi, headers: Record<string, string>): Promise<Response> {
  return api.request(REFRESH_PATH, { method: 'POST', headers });
}

function cookieNamed(response: Response, name: string): string | undefined {
  return response.headers.getSetCookie().find((cookie) => cookie.startsWith(`${name}=`));
}

async function csrfFor(sessionId: string): Promise<string> {
  return createCsrfToken(sessionId, buildValidTestEnv().CSRF_SIGNING_KEY ?? '');
}

describe('POST /api/v1/auth/refresh (CONTA-04, rotação)', () => {
  it('refresh válido grava os dois cookies novos e responde 204', async () => {
    const api = new TestApi();
    const headers = {
      origin: APP_TEST_ORIGIN,
      'x-audry-client': 'web',
      cookie: '__Secure-audry-rt=rt-old',
    };
    const response = await refreshRequest(api, headers);

    expect(response.status).toBe(204);
    expect(api.fakes.authGateway.callsTo('refresh')[0]?.args).toEqual(['rt-old']);
    expect(cookieNamed(response, '__Host-audry-at')).toMatch(/^__Host-audry-at=at-1;/);
    expect(cookieNamed(response, '__Secure-audry-rt')).toMatch(/^__Secure-audry-rt=rt-1;/);
  });

  it.each([
    { label: 'sem Origin', headers: { 'x-audry-client': 'web' }, code: 'ORIGIN_NOT_ALLOWED' },
    {
      label: 'Origin de outro site',
      headers: { origin: 'https://example.com', 'x-audry-client': 'web' },
      code: 'ORIGIN_NOT_ALLOWED',
    },
    {
      label: 'sem X-Audry-Client',
      headers: { origin: APP_TEST_ORIGIN },
      code: 'CLIENT_HEADER_MISSING',
    },
  ])('$label → 403 $code sem chamar o Supabase', async ({ headers, code }) => {
    const api = new TestApi();
    const response = await refreshRequest(api, { ...headers, cookie: '__Secure-audry-rt=rt-old' });

    expect(response.status).toBe(403);
    expect(((await response.json()) as ErrorBody).error.code).toBe(code);
    expect(api.fakes.authGateway.calls).toEqual([]);
  });

  it('refresh reusado apaga os dois cookies, 401 SESSION_EXPIRED e registra refresh_token_reuse', async () => {
    const api = new TestApi();
    api.fakes.authGateway.failNext('refresh', 'refresh_reused');
    const headers = {
      origin: APP_TEST_ORIGIN,
      'x-audry-client': 'web',
      cookie: '__Secure-audry-rt=rt-stolen',
    };
    const response = await refreshRequest(api, headers);

    expect(response.status).toBe(401);
    expect(((await response.json()) as ErrorBody).error.code).toBe('SESSION_EXPIRED');
    expect(cookieNamed(response, '__Host-audry-at')).toMatch(/Max-Age=0/);
    expect(cookieNamed(response, '__Secure-audry-rt')).toMatch(
      /Max-Age=0.*Path=\/api\/v1\/auth\/refresh/,
    );
    expect(api.fakes.logger.entries.map((entry) => entry.event)).toEqual(['refresh_token_reuse']);
    expect(api.fakes.logger.serialized()).not.toContain('rt-stolen');
  });

  it('sessão inexistente no GoTrue apaga os cookies e responde 401 SESSION_EXPIRED', async () => {
    const api = new TestApi();
    api.fakes.authGateway.failNext('refresh', 'session_not_found');
    const headers = {
      origin: APP_TEST_ORIGIN,
      'x-audry-client': 'web',
      cookie: '__Secure-audry-rt=rt-gone',
    };
    const response = await refreshRequest(api, headers);

    expect(response.status).toBe(401);
    expect(cookieNamed(response, '__Secure-audry-rt')).toMatch(/Max-Age=0/);
    expect(api.fakes.logger.entries.map((entry) => entry.event)).toEqual(['session_not_found']);
  });

  it('sem cookie de refresh responde 401 UNAUTHENTICATED sem chamar o Supabase', async () => {
    const api = new TestApi();
    const response = await refreshRequest(api, {
      origin: APP_TEST_ORIGIN,
      'x-audry-client': 'web',
    });

    expect(response.status).toBe(401);
    expect(((await response.json()) as ErrorBody).error.code).toBe('UNAUTHENTICATED');
    expect(api.fakes.authGateway.calls).toEqual([]);
  });

  it('Supabase fora do ar responde 503 e mantém os cookies', async () => {
    const api = new TestApi();
    api.fakes.authGateway.failNext('refresh', 'upstream_unavailable');
    const headers = {
      origin: APP_TEST_ORIGIN,
      'x-audry-client': 'web',
      cookie: '__Secure-audry-rt=rt-old',
    };
    const response = await refreshRequest(api, headers);

    expect(response.status).toBe(503);
    expect(response.headers.getSetCookie()).toEqual([]);
  });
});

describe('POST /api/v1/auth/logout (CONTA-05, logout no servidor)', () => {
  async function logout(api: TestApi): Promise<Response> {
    const cookie = api.signIn();
    const csrfToken = await csrfFor(OWNER_IDENTITY.sessionId);
    const headers = preLoginHeaders({ cookie, 'x-csrf-token': csrfToken });
    return api.request(LOGOUT_PATH, { method: 'POST', headers, body: '{}' });
  }

  it('chama logout(accessToken) no gateway, apaga os dois cookies e responde 204', async () => {
    const api = new TestApi();
    const response = await logout(api);

    expect(response.status).toBe(204);
    expect(api.fakes.authGateway.callsTo('logout')[0]?.args).toEqual(['at-owner']);
    expect(cookieNamed(response, '__Host-audry-at')).toMatch(/Max-Age=0.*Path=\//);
    expect(cookieNamed(response, '__Secure-audry-rt')).toMatch(
      /Max-Age=0.*Path=\/api\/v1\/auth\/refresh/,
    );
  });

  it('mesmo com falha do gateway, apaga os cookies e responde 204', async () => {
    const api = new TestApi();
    api.fakes.authGateway.failNext('logout', 'upstream_unavailable');
    const response = await logout(api);

    expect(response.status).toBe(204);
    expect(cookieNamed(response, '__Host-audry-at')).toMatch(/Max-Age=0/);
    expect(api.fakes.logger.entries.map((entry) => entry.event)).toEqual([
      'logout_upstream_failed',
    ]);
  });

  it('sem X-CSRF-Token responde 403 CSRF_INVALID e não desloga', async () => {
    const api = new TestApi();
    const cookie = api.signIn();
    const headers = preLoginHeaders({ cookie });
    const response = await api.request(LOGOUT_PATH, { method: 'POST', headers, body: '{}' });

    expect(response.status).toBe(403);
    expect(((await response.json()) as ErrorBody).error.code).toBe('CSRF_INVALID');
    expect(api.fakes.authGateway.calls).toEqual([]);
  });

  it('access expirado responde 401 SESSION_EXPIRED para o cliente renovar e repetir', async () => {
    const api = new TestApi();
    api.fakes.tokenVerifier.reject('at-expired', 'expired');
    const headers = preLoginHeaders({ cookie: '__Host-audry-at=at-expired', 'x-csrf-token': 'x' });
    const response = await api.request(LOGOUT_PATH, { method: 'POST', headers, body: '{}' });

    expect(response.status).toBe(401);
    expect(((await response.json()) as ErrorBody).error.code).toBe('SESSION_EXPIRED');
  });
});
