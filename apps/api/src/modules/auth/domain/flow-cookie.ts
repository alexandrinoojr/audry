import type { Context } from 'hono';
import { deleteCookie, getSignedCookie, setSignedCookie } from 'hono/cookie';
import { z } from 'zod';
import { decodeBase64Url, encodeBase64Url } from '../../../shared/security/base64url';
import { toSafeNextPath } from './safe-next-path';

export const FLOW_COOKIE_NAME = 'audry-flow';
const FLOW_MAX_AGE_SECONDS = 600;

// SameSite=Lax de propósito (skill seguranca §2.3.2, Pitfall 1 da RESEARCH): o retorno do Google
// para /api/v1/auth/callback é uma navegação iniciada em outro site, e um cookie Strict não iria
// junto. O cookie só guarda o verifier PKCE por 10 min e é apagado no retorno.
const FLOW_COOKIE = {
  prefix: 'host',
  secure: true,
  httpOnly: true,
  sameSite: 'Lax',
  path: '/',
} as const;

/** O que o navegador que começou o login precisa apresentar no retorno. */
export type OAuthFlow = { readonly verifier: string; readonly next: string };

/** Chave HMAC do cookie (COOKIE_SIGNING_KEY) e a hora atual, injetada para o teste controlar. */
export type FlowCookieScope = { readonly signingKey: string; readonly nowMs: number };

const FlowPayloadSchema = z.strictObject({
  v: z.string().regex(/^[A-Za-z0-9_-]{43,128}$/),
  n: z.string().max(200),
  e: z.number().int().positive(),
});

/**
 * Grava `__Host-audry-flow` assinado (o HMAC do Hono cobre nome e valor) com o verifier, o
 * destino e o vencimento, que também é conferido no servidor.
 * Exemplo: await writeFlowCookie(c, { verifier, next }, { signingKey, nowMs: clock.nowMs() });
 */
export async function writeFlowCookie(
  c: Context,
  flow: OAuthFlow,
  scope: FlowCookieScope,
): Promise<void> {
  const payload = { v: flow.verifier, n: flow.next, e: scope.nowMs + FLOW_MAX_AGE_SECONDS * 1000 };
  const value = encodeBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  await setSignedCookie(c, FLOW_COOKIE_NAME, value, scope.signingKey, {
    ...FLOW_COOKIE,
    maxAge: FLOW_MAX_AGE_SECONDS,
  });
}

function parseFlowPayload(value: string, nowMs: number): OAuthFlow | null {
  const bytes = decodeBase64Url(value);
  if (bytes === null) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
  const parsed = FlowPayloadSchema.safeParse(raw);
  if (!parsed.success || parsed.data.e <= nowMs) return null;
  return { verifier: parsed.data.v, next: toSafeNextPath(parsed.data.n) };
}

/**
 * Lê o cookie de fluxo. Ausente, com assinatura errada, malformado ou vencido → null.
 * Exemplo: const flow = await readFlowCookie(c, { signingKey, nowMs });
 */
export async function readFlowCookie(
  c: Context,
  scope: FlowCookieScope,
): Promise<OAuthFlow | null> {
  const value = await getSignedCookie(c, scope.signingKey, FLOW_COOKIE_NAME, 'host');
  if (typeof value !== 'string' || value.length === 0) return null;
  return parseFlowPayload(value, scope.nowMs);
}

/** Apaga o cookie de fluxo (Max-Age=0 com os mesmos atributos). Exemplo: clearFlowCookie(c); */
export function clearFlowCookie(c: Context): void {
  deleteCookie(c, FLOW_COOKIE_NAME, FLOW_COOKIE);
}
