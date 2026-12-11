import type { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import type { AppEnv } from '../src/shared/http/app-env';
import { protectedMutation } from '../src/shared/http/protected-mutation';
import { createCsrfToken } from '../src/shared/security/csrf-token';
import { buildValidTestEnv } from './fakes/fake-env';
import { APP_TEST_ORIGIN, OWNER_IDENTITY, TestApi } from './fakes/test-deps';

const MUTATION_PATH = '/api/v1/test/mutation';
const OTHER_SESSION_ID = '44444444-4444-4444-8444-444444444444';

type ErrorBody = { error: { code: string } };

/** Rota de mutação só de teste, protegida pela mesma composição das rotas reais. */
function registerTestMutation(app: Hono<AppEnv>): void {
  app.post(MUTATION_PATH, ...protectedMutation, (c) => c.json({ ok: true }, 200));
}

async function validHeaders(cookie: string): Promise<Record<string, string>> {
  const csrfKey = buildValidTestEnv().CSRF_SIGNING_KEY ?? '';
  return {
    origin: APP_TEST_ORIGIN,
    'content-type': 'application/json',
    'x-csrf-token': await createCsrfToken(OWNER_IDENTITY.sessionId, csrfKey),
    cookie,
  };
}

async function mutate(change: (headers: Record<string, string>) => void): Promise<Response> {
  const api = new TestApi({ extraRoutes: registerTestMutation });
  const headers = await validHeaders(api.signIn());
  change(headers);
  return api.request(MUTATION_PATH, { method: 'POST', headers, body: '{}' });
}

async function expectRefusal(response: Response, status: number, code: string): Promise<void> {
  expect(response.status).toBe(status);
  expect(((await response.json()) as ErrorBody).error.code).toBe(code);
}

describe('protectedMutation: Origin → JSON → sessão → CSRF (CONTA-04, T-01-18)', () => {
  it('tudo certo → 2xx', async () => {
    const response = await mutate(() => undefined);

    expect(response.status).toBe(200);
  });

  it('sem Origin → 403 ORIGIN_NOT_ALLOWED', async () => {
    await expectRefusal(
      await mutate((headers) => delete headers.origin),
      403,
      'ORIGIN_NOT_ALLOWED',
    );
  });

  it.each(['https://example.com', 'http://localhost:8787.example.com', 'http://localhost:878'])(
    'Origin %s → 403 ORIGIN_NOT_ALLOWED (comparação exata)',
    async (origin) => {
      const response = await mutate((headers) => {
        headers.origin = origin;
      });
      await expectRefusal(response, 403, 'ORIGIN_NOT_ALLOWED');
    },
  );

  it('sem X-CSRF-Token → 403 CSRF_INVALID', async () => {
    const response = await mutate((headers) => delete headers['x-csrf-token']);
    await expectRefusal(response, 403, 'CSRF_INVALID');
  });

  it('token de outra sessão → 403 CSRF_INVALID', async () => {
    const otherToken = await createCsrfToken(
      OTHER_SESSION_ID,
      buildValidTestEnv().CSRF_SIGNING_KEY ?? '',
    );
    const response = await mutate((headers) => {
      headers['x-csrf-token'] = otherToken;
    });
    await expectRefusal(response, 403, 'CSRF_INVALID');
  });

  it('token malformado → 403 CSRF_INVALID', async () => {
    const response = await mutate((headers) => {
      headers['x-csrf-token'] = 'não é base64url!';
    });
    await expectRefusal(response, 403, 'CSRF_INVALID');
  });

  it('Content-Type text/plain → 415', async () => {
    const response = await mutate((headers) => {
      headers['content-type'] = 'text/plain';
    });
    await expectRefusal(response, 415, 'UNSUPPORTED_MEDIA_TYPE');
  });

  it('Content-Type application/json; charset=utf-8 é aceito', async () => {
    const response = await mutate((headers) => {
      headers['content-type'] = 'application/json; charset=utf-8';
    });

    expect(response.status).toBe(200);
  });

  it('sem sessão → 401 antes de olhar o CSRF', async () => {
    await expectRefusal(await mutate((headers) => delete headers.cookie), 401, 'UNAUTHENTICATED');
  });
});
