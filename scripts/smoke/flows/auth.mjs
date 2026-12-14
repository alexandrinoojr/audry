// Fluxo `auth` do smoke (plan 01-06): login pelo código do e-mail lido no Mailpit local, sessão só
// em cookies HttpOnly, GET /api/v1/me, refresh com rotação e reuso, logout com CSRF, revogação
// imediata do access antigo e Origin estranho recusado. Plan 01-08: limite de envios no Durable
// Object, link mágico consumido só pelo POST do token_hash e início do Google com o cookie de fluxo.
// Uso: pnpm db:start && pnpm smoke:local --flow auth
import { randomInt } from 'node:crypto';
import { waitForEmailCode, waitForTokenHash } from '../../lib/mailpit.mjs';
import { assertSmoke } from '../smoke-context.mjs';

export const needsSupabase = true;

const APP_ORIGIN = 'http://localhost:8787';
const ACCESS_COOKIE = '__Host-audry-at';
const REFRESH_COOKIE = '__Secure-audry-rt';
const REFRESH_PATH = '/api/v1/auth/refresh';
const LOGOUT_PATH = '/api/v1/auth/logout';
const MAGIC_LINK_CONFIRM_PATH = '/api/v1/auth/magic-link/confirm';
const FLOW_COOKIE = '__Host-audry-flow';
const LOCAL_AUTHORIZE_URL = 'http://127.0.0.1:54321/auth/v1/authorize';
// Fora da janela de reuso de 10 s do config.toml (refresh_token_reuse_interval).
const REUSE_WAIT_MS = 11_000;

/**
 * IP fictício (faixa de teste 198.18.0.0/15, RFC 2544) para o header CF-Connecting-IP. O wrangler
 * dev mantém o header recebido, e o Durable Object guarda os contadores entre execuções; um IP
 * novo por execução deixa o smoke repetível dentro da mesma hora.
 */
export function smokeIp() {
  return `198.18.${randomInt(0, 256)}.${randomInt(1, 255)}`;
}

const RUN_IP = smokeIp();

/** Headers do app antes do login, sem corpo (refresh): Origin, X-Audry-Client e o IP da execução. */
export function clientHeaders(extra = {}) {
  return { origin: APP_ORIGIN, 'x-audry-client': 'web', 'cf-connecting-ip': RUN_IP, ...extra };
}

/** Headers do app nas rotas antes do login, com corpo JSON. */
export function webHeaders(extra = {}) {
  return clientHeaders({ 'content-type': 'application/json', ...extra });
}

/** E-mail fictício e único por execução (o GoTrue limita 1 e-mail por minuto por endereço). */
export function smokeEmail(label) {
  return `smoke+${Date.now()}-${label}@example.com`;
}

/** Set-Cookie do cookie `name`, ou null. */
export function findSetCookie(response, name) {
  return response.headers.getSetCookie().find((header) => header.startsWith(`${name}=`)) ?? null;
}

/** Confere flags do cookie de sessão: HttpOnly, Secure, SameSite=Strict, Path, sem Domain. */
export function assertSessionCookie(header, name, path) {
  assertSmoke(header !== null, `sem Set-Cookie de ${name}`);
  const attributes = header.split(';').map((part) => part.trim().toLowerCase());
  for (const flag of ['httponly', 'secure', 'samesite=strict', `path=${path.toLowerCase()}`]) {
    assertSmoke(attributes.includes(flag), `${name} sem ${flag}`);
  }
  assertSmoke(!attributes.some((attr) => attr.startsWith('domain=')), `${name} com Domain`);
}

async function requestCode(context, email) {
  const since = new Date();
  const response = await context.fetchWithCookies('/api/v1/auth/email-code', {
    method: 'POST',
    headers: webHeaders(),
    body: JSON.stringify({ email }),
  });
  assertSmoke(response.status === 202, `email-code = ${response.status}, esperado 202`);
  return waitForEmailCode(email, { since });
}

async function verifyCode(context, email, code) {
  const response = await context.fetchWithCookies('/api/v1/auth/email-code/verify', {
    method: 'POST',
    headers: webHeaders(),
    body: JSON.stringify({ email, code }),
  });
  assertSmoke(response.status === 204, `verify = ${response.status}, esperado 204`);
  assertSmoke((await response.text()) === '', 'verify devolveu corpo; esperado vazio');
  assertSessionCookie(findSetCookie(response, ACCESS_COOKIE), ACCESS_COOKIE, '/');
  assertSessionCookie(findSetCookie(response, REFRESH_COOKIE), REFRESH_COOKIE, REFRESH_PATH);
}

/** Entra com um e-mail novo (código do Mailpit) e deixa os cookies no pote do contexto. */
export async function signInWithEmailCode(context, email) {
  await verifyCode(context, email, await requestCode(context, email));
}

/** GET /api/v1/me com os cookies do pote: 200, e-mail certo, sem loja, csrfToken, sem token. */
export async function readMe(context, email) {
  const response = await context.fetchWithCookies('/api/v1/me');
  assertSmoke(response.status === 200, `GET /api/v1/me = ${response.status}, esperado 200`);
  const text = await response.text();
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE]) {
    const value = context.cookieJar.get(name);
    assertSmoke(value === undefined || !text.includes(value), `corpo de /me contém ${name}`);
  }
  const body = JSON.parse(text);
  assertSmoke(body.user?.email === email, 'user.email diferente do e-mail do login');
  assertSmoke(body.store === null, 'store deveria ser null para conta nova');
  assertSmoke(typeof body.csrfToken === 'string' && body.csrfToken.length > 20, 'sem csrfToken');
  return body;
}

/** POST sem o pote de cookies, com o header Cookie montado à mão (para mandar um token antigo). */
async function postWithCookie(context, path, cookie, headers) {
  return fetch(new URL(path, context.baseUrl), {
    method: 'POST',
    headers: { ...headers, cookie },
    redirect: 'manual',
  });
}

/** Confere que a resposta apaga os dois cookies de sessão (Max-Age=0). */
export function assertCookiesCleared(response) {
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE]) {
    const header = findSetCookie(response, name) ?? '';
    assertSmoke(/max-age=0/i.test(header), `${name} não foi apagado`);
  }
}

// (a) Refresh gira os dois cookies; o refresh ANTIGO, depois da janela de reuso, derruba a sessão.
async function checkRefreshRotation(context) {
  const oldRefresh = context.cookieJar.get(REFRESH_COOKIE);
  const oldAccess = context.cookieJar.get(ACCESS_COOKIE);
  const response = await context.fetchWithCookies(REFRESH_PATH, {
    method: 'POST',
    headers: clientHeaders(),
  });
  assertSmoke(response.status === 204, `refresh = ${response.status}, esperado 204`);
  assertSessionCookie(findSetCookie(response, REFRESH_COOKIE), REFRESH_COOKIE, REFRESH_PATH);
  assertSmoke(context.cookieJar.get(REFRESH_COOKIE) !== oldRefresh, 'refresh não girou');
  assertSmoke(context.cookieJar.get(ACCESS_COOKIE) !== oldAccess, 'access não foi renovado');
  return oldRefresh;
}

async function checkRefreshReuse(context, oldRefresh) {
  await new Promise((resolve) => setTimeout(resolve, REUSE_WAIT_MS));
  const headers = clientHeaders();
  const response = await postWithCookie(
    context,
    REFRESH_PATH,
    `${REFRESH_COOKIE}=${oldRefresh}`,
    headers,
  );
  assertSmoke(response.status === 401, `refresh reusado = ${response.status}, esperado 401`);
  assertCookiesCleared(response);
}

// (b) Logout é mutação com sessão: sem X-CSRF-Token cai em 403; com o token do /me, 204.
async function checkLogoutWithoutCsrf(context) {
  const response = await context.fetchWithCookies(LOGOUT_PATH, {
    method: 'POST',
    headers: webHeaders(),
    body: '{}',
  });
  assertSmoke(response.status === 403, `logout sem CSRF = ${response.status}, esperado 403`);
}

async function checkLogoutWithCsrf(context, csrfToken) {
  const response = await context.fetchWithCookies(LOGOUT_PATH, {
    method: 'POST',
    headers: webHeaders({ 'x-csrf-token': csrfToken }),
    body: '{}',
  });
  assertSmoke(response.status === 204, `logout = ${response.status}, esperado 204`);
  assertCookiesCleared(response);
}

// (c) Decisão 4: o JWT antigo ainda não venceu, mas a sessão saiu de auth.sessions no logout (ou
// perdeu todos os refresh tokens no reuso, decisão de 13/12/2026).
async function checkOldAccessRefused(context, oldAccess) {
  const response = await fetch(new URL('/api/v1/me', context.baseUrl), {
    headers: { cookie: `${ACCESS_COOKIE}=${oldAccess}` },
  });
  assertSmoke(response.status === 401, `access antigo = ${response.status}, esperado 401`);
}

// (e) Plan 01-08: 6 pedidos para o mesmo e-mail novo, de um IP só deste teste. Os 5 primeiros
// passam (202) e o 6º volta 429 com Retry-After, contado pelo Durable Object AuthThrottle.
async function checkEmailCodeLimit(context) {
  const headers = webHeaders({ 'cf-connecting-ip': smokeIp() });
  const body = JSON.stringify({ email: smokeEmail('limite') });
  const statuses = [];
  let last = null;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    last = await fetch(new URL('/api/v1/auth/email-code', context.baseUrl), {
      method: 'POST',
      headers,
      body,
    });
    statuses.push(last.status);
  }
  assertSmoke(statuses.join(',') === '202,202,202,202,202,429', `status = ${statuses.join(',')}`);
  const retryAfter = Number(last?.headers.get('retry-after'));
  assertSmoke(
    retryAfter > 0 && retryAfter <= 3600,
    `Retry-After = ${retryAfter}, esperado 1..3600`,
  );
}

// (f) Plan 01-08: o link do e-mail só vira sessão pelo POST do token_hash; o mesmo link de novo = 400.
async function requestTokenHash(context, email) {
  const since = new Date();
  const response = await fetch(new URL('/api/v1/auth/email-code', context.baseUrl), {
    method: 'POST',
    headers: webHeaders(),
    body: JSON.stringify({ email }),
  });
  assertSmoke(response.status === 202, `email-code = ${response.status}, esperado 202`);
  return waitForTokenHash(email, { since });
}

async function postTokenHash(context, tokenHash) {
  return fetch(new URL(MAGIC_LINK_CONFIRM_PATH, context.baseUrl), {
    method: 'POST',
    headers: webHeaders(),
    body: JSON.stringify({ tokenHash }),
  });
}

async function checkMagicLinkTap(context, tokenHash) {
  const response = await postTokenHash(context, tokenHash);
  assertSmoke(response.status === 204, `magic-link/confirm = ${response.status}, esperado 204`);
  assertSessionCookie(findSetCookie(response, ACCESS_COOKIE), ACCESS_COOKIE, '/');
  assertSessionCookie(findSetCookie(response, REFRESH_COOKIE), REFRESH_COOKIE, REFRESH_PATH);
}

async function checkMagicLinkReuse(context, tokenHash) {
  const response = await postTokenHash(context, tokenHash);
  assertSmoke(response.status === 400, `link reusado = ${response.status}, esperado 400`);
  const body = await response.json();
  assertSmoke(
    body.error?.code === 'LINK_INVALID',
    `código ${body.error?.code}, esperado LINK_INVALID`,
  );
}

// (g) Plan 01-08: o início do Google redireciona ao Supabase local com o cookie de fluxo Lax.
async function checkGoogleStart(context) {
  const response = await fetch(
    new URL('/api/v1/auth/google/start?next=/cadastro/1', context.baseUrl),
    {
      redirect: 'manual',
    },
  );
  assertSmoke(response.status === 302, `google/start = ${response.status}, esperado 302`);
  const location = response.headers.get('location') ?? '';
  assertSmoke(location.startsWith(`${LOCAL_AUTHORIZE_URL}?`), `Location inesperado: ${location}`);
  const redirectTo = new URL(location).searchParams.get('redirect_to');
  assertSmoke(redirectTo === `${APP_ORIGIN}/api/v1/auth/callback`, `redirect_to = ${redirectTo}`);
  const attributes = (findSetCookie(response, FLOW_COOKIE) ?? '')
    .split(';')
    .map((part) => part.trim().toLowerCase());
  for (const flag of ['httponly', 'secure', 'samesite=lax', 'path=/', 'max-age=600']) {
    assertSmoke(attributes.includes(flag), `${FLOW_COOKIE} sem ${flag}`);
  }
}

async function runMagicLinkChecks(context) {
  let tokenHash = null;
  await context.check(
    '(auth-12) link mágico por toque: POST do token_hash = 204 com cookies',
    async () => {
      tokenHash = await requestTokenHash(context, smokeEmail('link'));
      await checkMagicLinkTap(context, tokenHash);
    },
  );
  await context.check('(auth-13) link reusado = 400 LINK_INVALID', () =>
    checkMagicLinkReuse(context, tokenHash ?? 'sem-token-hash-do-mailpit'),
  );
}

// (d) Rota antes do login com Origin de outro site.
async function checkForeignOrigin(context) {
  const response = await fetch(new URL('/api/v1/auth/email-code', context.baseUrl), {
    method: 'POST',
    headers: webHeaders({ origin: 'https://example.com' }),
    body: JSON.stringify({ email: smokeEmail('origin') }),
  });
  assertSmoke(response.status === 403, `Origin de outro site = ${response.status}, esperado 403`);
}

async function runLoginChecks(context) {
  const email = smokeEmail('login');
  let code = null;
  await context.check('(auth-1) código lido do Mailpit', async () => {
    code = await requestCode(context, email);
  });
  await context.check(
    '(auth-2) cookies de sessão HttpOnly (__Host-audry-at, __Secure-audry-rt)',
    () => verifyCode(context, email, code ?? '000000'),
  );
  await context.check('(auth-3) GET /api/v1/me com usuário, loja nula e csrfToken', () =>
    readMe(context, email),
  );
}

// GoTrue (v2.199) sempre aceita o PAI imediato do refresh ativo (devolve o mesmo token ativo);
// o reuso só é detectado com um token de duas gerações atrás. Por isso o smoke gira duas vezes.
// auth-5b (migration 20261213120000): o reuso revoga os refresh da sessão e o access mais novo,
// ainda no pote e dentro dos 15 min, cai na hora.
async function runRefreshChecks(context) {
  let grandparent = null;
  let currentAccess = null;
  await context.check('(auth-4) refresh gira os dois cookies (duas vezes)', async () => {
    grandparent = await checkRefreshRotation(context);
    await checkRefreshRotation(context);
    currentAccess = context.cookieJar.get(ACCESS_COOKIE) ?? null;
  });
  await context.check(
    '(auth-5) refresh reusado (2 gerações, depois de 11 s) = 401 e cookies apagados',
    () => checkRefreshReuse(context, grandparent ?? 'sem-refresh'),
  );
  await context.check(
    '(auth-5b) access mais novo após o reuso = 401 (refresh da sessão revogados)',
    () => checkOldAccessRefused(context, currentAccess ?? 'sem-access'),
  );
}

async function runLogoutChecks(context) {
  const email = smokeEmail('logout');
  context.cookieJar.clear();
  let me = null;
  let oldAccess = null;
  await context.check('(auth-6) entrar de novo para o logout', async () => {
    await signInWithEmailCode(context, email);
    me = await readMe(context, email);
    oldAccess = context.cookieJar.get(ACCESS_COOKIE) ?? null;
  });
  await context.check('(auth-7) logout sem CSRF = 403', () => checkLogoutWithoutCsrf(context));
  await context.check('(auth-8) logout com CSRF = 204 e cookies apagados', () =>
    checkLogoutWithCsrf(context, me?.csrfToken ?? ''),
  );
  await context.check(
    '(auth-9) access antigo após logout = 401 (sessão revogada no servidor)',
    () => checkOldAccessRefused(context, oldAccess ?? 'sem-access'),
  );
}

export async function run(context) {
  await runLoginChecks(context);
  await runRefreshChecks(context);
  await runLogoutChecks(context);
  await context.check('(auth-10) Origin de outro site no pedido de código = 403', () =>
    checkForeignOrigin(context),
  );
  await context.check('(auth-11) limite de envios: 6º pedido do mesmo e-mail = 429', () =>
    checkEmailCodeLimit(context),
  );
  await runMagicLinkChecks(context);
  await context.check('(auth-14) início do Google: 302 ao Supabase com __Host-audry-flow Lax', () =>
    checkGoogleStart(context),
  );
}
