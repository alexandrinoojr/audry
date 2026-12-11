import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { AuthSessionTokens } from '../application/auth-gateway';

/** Caminho único em que o cookie de refresh viaja (skill seguranca §2.2.6). */
export const REFRESH_COOKIE_PATH = '/api/v1/auth/refresh';
export const ACCESS_COOKIE_NAME = 'audry-at';
export const REFRESH_COOKIE_NAME = 'audry-rt';

// Mesmo prazo do jwt_expiry do Supabase (900 s): o cookie some quando o JWT venceria.
const ACCESS_MAX_AGE_SECONDS = 900;
// Teto do cookie de refresh; a sessão de verdade é governada pelo GoTrue (rotação e reuso).
const REFRESH_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

// __Host- exige Path=/ e nenhum Domain; o refresh tem Path restrito, então usa __Secure-
// (descoberta 1 da RESEARCH, desvio de prefixo aprovado pelo dono na decisão 1).
const ACCESS_COOKIE = {
  prefix: 'host',
  secure: true,
  httpOnly: true,
  sameSite: 'Strict',
  path: '/',
} as const;
const REFRESH_COOKIE = {
  prefix: 'secure',
  secure: true,
  httpOnly: true,
  sameSite: 'Strict',
  path: REFRESH_COOKIE_PATH,
} as const;

/**
 * Grava a sessão só em cookies HttpOnly: `__Host-audry-at` (15 min) e `__Secure-audry-rt`
 * (Path do refresh). Nenhum token vai para o corpo da resposta.
 * Exemplo: writeSessionCookies(c, await gateway.verifyEmailCode(email, code));
 */
export function writeSessionCookies(c: Context, tokens: AuthSessionTokens): void {
  setCookie(c, ACCESS_COOKIE_NAME, tokens.accessToken, {
    ...ACCESS_COOKIE,
    maxAge: ACCESS_MAX_AGE_SECONDS,
  });
  setCookie(c, REFRESH_COOKIE_NAME, tokens.refreshToken, {
    ...REFRESH_COOKIE,
    maxAge: REFRESH_MAX_AGE_SECONDS,
  });
}

/**
 * Apaga os dois cookies com `Max-Age=0` repetindo prefixo e Path (senão o navegador mantém o
 * de refresh). Exemplo: clearSessionCookies(c);
 */
export function clearSessionCookies(c: Context): void {
  deleteCookie(c, ACCESS_COOKIE_NAME, ACCESS_COOKIE);
  deleteCookie(c, REFRESH_COOKIE_NAME, REFRESH_COOKIE);
}

/** Valor de `__Host-audry-at`, ou undefined. Exemplo: const accessToken = readAccessCookie(c); */
export function readAccessCookie(c: Context): string | undefined {
  return nonEmpty(getCookie(c, ACCESS_COOKIE_NAME, 'host'));
}

/** Valor de `__Secure-audry-rt`, ou undefined. Exemplo: const refreshToken = readRefreshCookie(c); */
export function readRefreshCookie(c: Context): string | undefined {
  return nonEmpty(getCookie(c, REFRESH_COOKIE_NAME, 'secure'));
}

function nonEmpty(value: string | undefined): string | undefined {
  return value === undefined || value.length === 0 ? undefined : value;
}
