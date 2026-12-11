import { ApiErrorBodySchema } from '@audry/contracts/api-error';
import { describe, expect, it } from 'vitest';
import { AUTH_RATE_LIMITS } from '../src/modules/auth/http/auth-rate-limits';
import { findSetCookie, preLoginHeaders, TestApi } from './fakes/test-deps';

const CONFIRM_PATH = '/api/v1/auth/magic-link/confirm';
const TOKEN_HASH = 'tokenhashfromlink_0123456789abcdef';

function confirm(api: TestApi, body: unknown, headers = preLoginHeaders()): Promise<Response> {
  return api.request(CONFIRM_PATH, { method: 'POST', headers, body: JSON.stringify(body) });
}

async function errorCodeOf(response: Response): Promise<string> {
  return ApiErrorBodySchema.parse(await response.json()).error.code;
}

describe('POST /api/v1/auth/magic-link/confirm (CONTA-02, Pitfall 5)', () => {
  it('token_hash válido chama verifyTokenHash, grava os cookies de sessão e responde 204 sem corpo', async () => {
    const api = new TestApi();
    const response = await confirm(api, { tokenHash: TOKEN_HASH });

    expect(response.status).toBe(204);
    expect(await response.text()).toBe('');
    expect(api.fakes.authGateway.callsTo('verifyTokenHash')).toEqual([
      { method: 'verifyTokenHash', args: [TOKEN_HASH] },
    ]);
    expect(findSetCookie(response, '__Host-audry-at')).toMatch(/^__Host-audry-at=at-1;/);
    expect(findSetCookie(response, '__Secure-audry-rt')).toMatch(/^__Secure-audry-rt=rt-1;/);
  });

  it('token_hash vencido ou já usado responde 400 LINK_INVALID sem cookies', async () => {
    const api = new TestApi();
    api.fakes.authGateway.failNext('verifyTokenHash', 'invalid_link');
    const response = await confirm(api, { tokenHash: TOKEN_HASH });

    expect(response.status).toBe(400);
    expect(await errorCodeOf(response)).toBe('LINK_INVALID');
    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it('corpo com campo extra responde 422 sem chamar o Supabase', async () => {
    const api = new TestApi();
    const response = await confirm(api, { tokenHash: TOKEN_HASH, email: 'dono@exemplo.com' });

    expect(response.status).toBe(422);
    expect(api.fakes.authGateway.calls).toEqual([]);
  });

  it.each([
    ['sem Origin da allowlist', { origin: 'https://evil.example' }, 'ORIGIN_NOT_ALLOWED'],
    ['sem X-Audry-Client', { 'x-audry-client': 'outro' }, 'CLIENT_HEADER_MISSING'],
  ])('%s responde 403 sem chamar o Supabase', async (_label, override, code) => {
    const api = new TestApi();
    const response = await confirm(api, { tokenHash: TOKEN_HASH }, preLoginHeaders(override));

    expect(response.status).toBe(403);
    expect(await errorCodeOf(response)).toBe(code);
    expect(api.fakes.authGateway.calls).toEqual([]);
  });

  it('o 11º pedido do mesmo IP em 10 minutos responde 429 com Retry-After', async () => {
    const api = new TestApi();
    const { limit } = AUTH_RATE_LIMITS.magicLinkConfirmPerIp;
    const headers = preLoginHeaders({ 'cf-connecting-ip': '203.0.113.50' });
    const statuses: number[] = [];
    for (let index = 0; index < limit; index += 1) {
      statuses.push((await confirm(api, { tokenHash: TOKEN_HASH }, headers)).status);
    }
    const blocked = await confirm(api, { tokenHash: TOKEN_HASH }, headers);

    expect(limit).toBe(10);
    expect(statuses.every((status) => status === 204)).toBe(true);
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('retry-after')).toBe('600');
  });
});
