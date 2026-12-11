import type { OAuthFlow } from '../domain/flow-cookie';
import { type AuthUrlConfig, buildAuthorizeUrl, createPkcePair } from '../domain/pkce';
import { toSafeNextPath } from '../domain/safe-next-path';

/** Para onde mandar o navegador e o que guardar no cookie de fluxo até o retorno. */
export type GoogleLoginStart = { readonly authorizeUrl: string; readonly flow: OAuthFlow };

/**
 * Começa o login com Google: gera o par PKCE, valida o destino pedido e monta a URL do Supabase.
 * A rota grava `flow` no cookie `__Host-audry-flow` e responde 302 para `authorizeUrl`.
 * Exemplo: const { authorizeUrl, flow } = await startGoogleLogin(c.req.query('next'), urlConfig);
 */
export async function startGoogleLogin(
  rawNext: string | undefined,
  urlConfig: AuthUrlConfig,
): Promise<GoogleLoginStart> {
  const { verifier, challenge } = await createPkcePair();
  return {
    authorizeUrl: buildAuthorizeUrl(urlConfig, challenge),
    flow: { verifier, next: toSafeNextPath(rawNext) },
  };
}
