// Fluxo `auth` do smoke (plan 01-06): login pelo código do e-mail lido no Mailpit local, sessão só
// em cookies HttpOnly e GET /api/v1/me. Uso: pnpm db:start && pnpm smoke:local --flow auth
import { waitForEmailCode } from '../../lib/mailpit.mjs';
import { assertSmoke } from '../smoke-context.mjs';

export const needsSupabase = true;

const APP_ORIGIN = 'http://localhost:8787';
const ACCESS_COOKIE = '__Host-audry-at';
const REFRESH_COOKIE = '__Secure-audry-rt';
const REFRESH_PATH = '/api/v1/auth/refresh';

/** Headers do app nas rotas antes do login. */
export function webHeaders(extra = {}) {
  return {
    origin: APP_ORIGIN,
    'x-audry-client': 'web',
    'content-type': 'application/json',
    ...extra,
  };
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

export async function run(context) {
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
