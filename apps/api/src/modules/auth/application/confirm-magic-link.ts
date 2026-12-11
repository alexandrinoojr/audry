import { toSignInError } from './auth-failure';
import type { AuthGateway, AuthSessionTokens } from './auth-gateway';

/**
 * Consome o link mágico pelo `token_hash` e devolve o par de tokens (a rota grava nos cookies).
 * Só roda no POST que a tela /entrar/confirmar faz quando o dono toca no botão: abrir o link (ou o
 * leitor de e-mail pré-carregar a página) não gasta o link (Pitfall 5, T-01-30).
 * Link vencido ou já usado → 400 LINK_INVALID, sem dizer qual dos dois.
 * Exemplo: const tokens = await confirmMagicLink(body.tokenHash, services.authGateway);
 */
export async function confirmMagicLink(
  tokenHash: string,
  authGateway: AuthGateway,
): Promise<AuthSessionTokens> {
  try {
    return await authGateway.verifyTokenHash(tokenHash);
  } catch (error) {
    throw toSignInError(error, 'LINK_INVALID');
  }
}
