import { ApiErrorBodySchema } from '@audry/contracts/api-error';
import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { AUTH_RATE_LIMITS } from '../src/modules/auth/http/auth-rate-limits';
import { emailKey, ipKey } from '../src/shared/rate-limit/rate-limit-keys';
import { preLoginHeaders, TestApi } from './fakes/test-deps';

const EMAIL_CODE_PATH = '/api/v1/auth/email-code';
const VERIFY_PATH = '/api/v1/auth/email-code/verify';
const REFRESH_PATH = '/api/v1/auth/refresh';
const OWNER_EMAIL = 'dono@exemplo.com';
const PEPPER = 'test-pepper-'.padEnd(40, 'x');

function postFromIp(api: TestApi, path: string, ip: string, body: unknown): Promise<Response> {
  return api.request(path, {
    method: 'POST',
    headers: preLoginHeaders({ 'cf-connecting-ip': ip }),
    body: JSON.stringify(body),
  });
}

async function statusesOf(requests: (() => Promise<Response>)[]): Promise<number[]> {
  const statuses: number[] = [];
  for (const send of requests) statuses.push((await send()).status);
  return statuses;
}

function repeat<T>(times: number, make: (index: number) => T): T[] {
  return Array.from({ length: times }, (_, index) => make(index));
}

describe('limite de envio do código (CONTA-02, decisão 10 do dono)', () => {
  it('o 6º pedido do mesmo e-mail na hora responde 429 RATE_LIMITED com Retry-After', async () => {
    const api = new TestApi();
    const statuses = await statusesOf(
      repeat(
        5,
        (index) => () =>
          postFromIp(api, EMAIL_CODE_PATH, `203.0.113.${index + 1}`, { email: OWNER_EMAIL }),
      ),
    );
    const sixth = await postFromIp(api, EMAIL_CODE_PATH, '203.0.113.99', {
      email: 'Dono@Exemplo.com',
    });

    expect(statuses).toEqual([202, 202, 202, 202, 202]);
    expect(sixth.status).toBe(429);
    expect(sixth.headers.get('retry-after')).toBe('3600');
    expect(ApiErrorBodySchema.parse(await sixth.json()).error.code).toBe('RATE_LIMITED');
    expect(api.fakes.authGateway.callsTo('sendEmailCode')).toHaveLength(5);
  });

  it('e-mails diferentes do mesmo IP também param no 6º', async () => {
    const api = new TestApi();
    const statuses = await statusesOf(
      repeat(
        6,
        (index) => () =>
          postFromIp(api, EMAIL_CODE_PATH, '198.51.100.7', { email: `dono${index}@exemplo.com` }),
      ),
    );

    expect(statuses).toEqual([202, 202, 202, 202, 202, 429]);
  });

  it('a vaga volta quando a hora passa', async () => {
    const api = new TestApi();
    const send = () => postFromIp(api, EMAIL_CODE_PATH, '198.51.100.8', { email: OWNER_EMAIL });
    await statusesOf(repeat(6, () => send));
    api.fakes.clock.advanceSeconds(AUTH_RATE_LIMITS.emailCodePerEmail.windowSeconds);

    expect((await send()).status).toBe(202);
  });

  it('a chave guardada não contém o e-mail em claro (só HMAC com RATE_LIMIT_PEPPER)', async () => {
    const api = new TestApi();
    await postFromIp(api, EMAIL_CODE_PATH, '198.51.100.9', { email: OWNER_EMAIL });
    const keys = api.fakes.rateLimitStore.keys();

    expect(keys).toContain(
      await emailKey('ml:email', OWNER_EMAIL, api.env.RATE_LIMIT_PEPPER ?? ''),
    );
    expect(keys).toContain('ml:ip:198.51.100.9');
    expect(keys.join('|')).not.toMatch(/dono|exemplo/i);
  });

  it('corpo inválido responde 422 sem gastar a cota do e-mail', async () => {
    const api = new TestApi();
    await postFromIp(api, EMAIL_CODE_PATH, '198.51.100.10', { email: OWNER_EMAIL, extra: 1 });

    expect(api.fakes.rateLimitStore.keys()).toEqual([]);
  });
});

describe('limite de tentativas do código (CONTA-02)', () => {
  it('a 6ª tentativa em 10 min para o mesmo e-mail responde 429 sem chamar o Supabase', async () => {
    const api = new TestApi();
    const attempt = (index: number) => () =>
      postFromIp(api, VERIFY_PATH, `203.0.113.${index + 1}`, {
        email: OWNER_EMAIL,
        code: '123456',
      });
    const statuses = await statusesOf(repeat(6, attempt));

    expect(statuses).toEqual([204, 204, 204, 204, 204, 429]);
    expect(api.fakes.authGateway.callsTo('verifyEmailCode')).toHaveLength(5);
  });
});

describe('limite do refresh por IP', () => {
  it(`o pedido ${AUTH_RATE_LIMITS.refreshPerIp.limit + 1} do mesmo IP em 10 min responde 429`, async () => {
    const api = new TestApi();
    const { limit } = AUTH_RATE_LIMITS.refreshPerIp;
    const refresh = () =>
      api.request(REFRESH_PATH, {
        method: 'POST',
        headers: preLoginHeaders({ 'cf-connecting-ip': '192.0.2.1' }),
      });
    const statuses = await statusesOf(repeat(limit + 1, () => refresh));

    expect(statuses.slice(0, limit).every((status) => status === 401)).toBe(true);
    expect(statuses[limit]).toBe(429);
  });
});

describe('emailKey e ipKey', () => {
  it('emailKey normaliza o e-mail e muda com o pepper', async () => {
    const key = await emailKey('ml:email', ' Dono@Exemplo.COM ', PEPPER);

    expect(key).toBe(await emailKey('ml:email', OWNER_EMAIL, PEPPER));
    expect(key).toMatch(/^ml:email:[A-Za-z0-9_-]{43}$/);
    expect(key).not.toBe(await emailKey('ml:email', OWNER_EMAIL, PEPPER.replace('x', 'y')));
  });

  it('ipKey usa CF-Connecting-IP; sem header vira unknown, valor longo demais vira invalid', async () => {
    const app = new Hono();
    app.get('/', (c) => c.text(ipKey('ml:ip', c)));
    const keyFor = async (headers: Record<string, string>) =>
      (await app.request('/', { headers })).text();

    expect(await keyFor({ 'cf-connecting-ip': '2001:db8::1' })).toBe('ml:ip:2001:db8::1');
    expect(await keyFor({})).toBe('ml:ip:unknown');
    expect(await keyFor({ 'cf-connecting-ip': '1'.repeat(46) })).toBe('ml:ip:invalid');
  });
});
