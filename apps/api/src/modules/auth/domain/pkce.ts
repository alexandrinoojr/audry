import { encodeBase64Url } from '../../../shared/security/base64url';

/** Rota de retorno do OAuth; precisa estar na lista exata de redirects do Supabase Auth. */
export const OAUTH_CALLBACK_PATH = '/api/v1/auth/callback';

// 48 bytes aleatórios viram 64 caracteres base64url (RFC 7636 pede de 43 a 128).
const VERIFIER_BYTES = 48;

export type PkcePair = { readonly verifier: string; readonly challenge: string };

/** De onde saem as URLs: as duas vêm da config validada, nunca do `Host` da requisição. */
export type AuthUrlConfig = { readonly supabaseUrl: string; readonly appOrigin: string };

/**
 * Par PKCE no formato do auth-js 2.120: verifier do CSPRNG e challenge S256 em base64url.
 * Exemplo: const { verifier, challenge } = await createPkcePair();
 */
export async function createPkcePair(): Promise<PkcePair> {
  const verifier = encodeBase64Url(crypto.getRandomValues(new Uint8Array(VERIFIER_BYTES)));
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return { verifier, challenge: encodeBase64Url(new Uint8Array(digest)) };
}

/**
 * URL de início do login com Google no Supabase Auth (Pattern 1 da RESEARCH). O `redirect_to` é
 * sempre `appOrigin` + rota de retorno (T-01-26); o `state` do provedor fica com o GoTrue.
 * Exemplo: buildAuthorizeUrl({ supabaseUrl, appOrigin: config.APP_ORIGIN }, challenge)
 */
export function buildAuthorizeUrl(cfg: AuthUrlConfig, challenge: string): string {
  const url = new URL(`${cfg.supabaseUrl}/auth/v1/authorize`);
  url.searchParams.set('provider', 'google');
  url.searchParams.set('redirect_to', `${cfg.appOrigin}${OAUTH_CALLBACK_PATH}`);
  url.searchParams.set('code_challenge', challenge);
  url.searchParams.set('code_challenge_method', 's256');
  return url.toString();
}
