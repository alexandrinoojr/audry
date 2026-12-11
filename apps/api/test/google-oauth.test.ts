import { createHash } from 'node:crypto';
import { generateSignedCookie } from 'hono/cookie';
import { describe, expect, it } from 'vitest';
import { findSetCookie, TestApi } from './fakes/test-deps';

const START_PATH = '/api/v1/auth/google/start';
const CALLBACK_PATH = '/api/v1/auth/callback';
const FLOW_COOKIE = '__Host-audry-flow';
const TOKEN_OR_CODE_PATTERN = /at-\d|rt-\d|auth-code-xyz|access_denied/;

type StartedFlow = { readonly cookie: string; readonly verifier: string; readonly location: URL };

// O valor do cookie é base64url(JSON) + "." + assinatura; o teste lê o verifier para conferir o S256.
function readVerifier(cookiePair: string): string {
  const value = decodeURIComponent(cookiePair.slice(cookiePair.indexOf('=') + 1));
  const payload = value.slice(0, value.lastIndexOf('.'));
  return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')).v;
}

// Mesmo conteúdo, assinatura com uma chave que o Worker não conhece.
async function resignWithForeignKey(cookiePair: string): Promise<string> {
  const value = decodeURIComponent(cookiePair.slice(cookiePair.indexOf('=') + 1));
  const payload = value.slice(0, value.lastIndexOf('.'));
  const foreign = await generateSignedCookie(
    'audry-flow',
    payload,
    'foreign-key-'.padEnd(40, 'z'),
    {
      prefix: 'host',
    },
  );
  return foreign.split(';')[0] ?? '';
}

async function startFlow(api: TestApi, query = ''): Promise<StartedFlow> {
  const response = await api.request(`${START_PATH}${query}`);
  const setCookie = findSetCookie(response, FLOW_COOKIE) ?? '';
  const cookie = setCookie.split(';')[0] ?? '';
  const location = new URL(response.headers.get('location') ?? 'http://invalid');
  return { cookie, verifier: readVerifier(cookie), location };
}

function callback(api: TestApi, query: string, cookie?: string): Promise<Response> {
  const headers: Record<string, string> = cookie === undefined ? {} : { cookie };
  return api.request(`${CALLBACK_PATH}${query}`, { headers });
}

describe('GET /api/v1/auth/google/start (CONTA-01)', () => {
  it('responde 302 para o /authorize do Supabase com Google, S256 e redirect_to do APP_ORIGIN mesmo com Host forjado', async () => {
    const api = new TestApi();
    const response = await api.request(START_PATH, { headers: { host: 'evil.com' } });
    const location = new URL(response.headers.get('location') ?? '');
    const verifier = readVerifier((findSetCookie(response, FLOW_COOKIE) ?? '').split(';')[0] ?? '');

    expect(response.status).toBe(302);
    expect(`${location.origin}${location.pathname}`).toBe(
      'http://127.0.0.1:54321/auth/v1/authorize',
    );
    expect(location.searchParams.get('provider')).toBe('google');
    expect(location.searchParams.get('code_challenge_method')).toBe('s256');
    expect(location.searchParams.get('redirect_to')).toBe(
      'http://localhost:8787/api/v1/auth/callback',
    );
    expect(location.searchParams.get('code_challenge')).toBe(
      createHash('sha256').update(verifier).digest('base64url'),
    );
  });

  it('grava __Host-audry-flow assinado com HttpOnly, Secure, SameSite=Lax, Path=/ e Max-Age=600', async () => {
    const api = new TestApi();
    const response = await api.request(START_PATH);
    const attributes = (findSetCookie(response, FLOW_COOKIE) ?? '')
      .split(';')
      .map((part) => part.trim().toLowerCase());

    for (const flag of ['httponly', 'secure', 'samesite=lax', 'path=/', 'max-age=600']) {
      expect(attributes).toContain(flag);
    }
    expect(attributes.some((attribute) => attribute.startsWith('domain='))).toBe(false);
  });
});

describe('GET /api/v1/auth/callback (CONTA-01, T-01-25)', () => {
  it('troca o código com o verifier do mesmo navegador, grava a sessão, apaga o fluxo e vai para o next validado', async () => {
    const api = new TestApi();
    const flow = await startFlow(api, '?next=%2Fcadastro%2F1');
    const response = await callback(api, '?code=auth-code-xyz', flow.cookie);

    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe('/cadastro/1');
    expect(api.fakes.authGateway.callsTo('exchangePkceCode')).toEqual([
      { method: 'exchangePkceCode', args: ['auth-code-xyz', flow.verifier] },
    ]);
    expect(findSetCookie(response, '__Host-audry-at')).toMatch(/^__Host-audry-at=at-1;/);
    expect(findSetCookie(response, '__Secure-audry-rt')).toMatch(/^__Secure-audry-rt=rt-1;/);
    expect(findSetCookie(response, FLOW_COOKIE)).toMatch(/Max-Age=0/);
  });

  it('next perigoso no início vira / no fim (T-01-26)', async () => {
    const api = new TestApi();
    const flow = await startFlow(api, '?next=%2F%2Fevil.com');
    const response = await callback(api, '?code=auth-code-xyz', flow.cookie);

    expect(response.headers.get('location')).toBe('/');
  });

  it.each([
    ['sem cookie de fluxo', async () => undefined],
    ['cookie adulterado', async (cookie: string) => cookie.replace('=', '=x')],
    ['cookie assinado com outra chave', resignWithForeignKey],
  ])('%s → /entrar?erro=flow_expired sem chamar o gateway', async (_label, tamper) => {
    const api = new TestApi();
    const flow = await startFlow(api);
    const response = await callback(api, '?code=auth-code-xyz', await tamper(flow.cookie));

    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe('/entrar?erro=flow_expired');
    expect(api.fakes.authGateway.callsTo('exchangePkceCode')).toEqual([]);
  });

  it('cookie vencido (mais de 10 min) → flow_expired sem chamar o gateway', async () => {
    const api = new TestApi();
    const flow = await startFlow(api);
    api.fakes.clock.advanceSeconds(601);
    const response = await callback(api, '?code=auth-code-xyz', flow.cookie);

    expect(response.headers.get('location')).toBe('/entrar?erro=flow_expired');
    expect(api.fakes.authGateway.callsTo('exchangePkceCode')).toEqual([]);
  });

  it('error=access_denied → oauth_cancelled; falha do gateway → oauth_failed', async () => {
    const api = new TestApi();
    const flow = await startFlow(api);
    const cancelled = await callback(api, '?error=access_denied&error_description=x', flow.cookie);
    api.fakes.authGateway.failNext('exchangePkceCode', 'invalid_link');
    const failed = await callback(api, '?code=auth-code-xyz', flow.cookie);
    const noCode = await callback(api, '', flow.cookie);

    expect(cancelled.headers.get('location')).toBe('/entrar?erro=oauth_cancelled');
    expect(failed.headers.get('location')).toBe('/entrar?erro=oauth_failed');
    expect(noCode.headers.get('location')).toBe('/entrar?erro=oauth_failed');
  });

  it('nenhuma resposta de falha traz detalhe técnico na URL, no corpo ou no log', async () => {
    const api = new TestApi();
    const flow = await startFlow(api);
    api.fakes.authGateway.failNext('exchangePkceCode', 'upstream_unavailable');
    const failed = await callback(api, '?code=auth-code-xyz', flow.cookie);
    const cancelled = await callback(api, '?error=access_denied', flow.cookie);

    for (const response of [failed, cancelled]) {
      expect(response.headers.get('location')).toMatch(/^\/entrar\?erro=[a-z_]+$/);
      expect(await response.text()).toBe('');
    }
    const events = api.fakes.logger.entries.map((entry) => entry.event);
    expect(events).toEqual(['oauth_callback_failed', 'oauth_callback_failed']);
    expect(api.fakes.logger.entries.every((entry) => entry.fields.traceId !== undefined)).toBe(
      true,
    );
    expect(api.fakes.logger.serialized()).not.toMatch(TOKEN_OR_CODE_PATTERN);
  });
});
