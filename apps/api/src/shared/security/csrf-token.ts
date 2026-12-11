import { decodeBase64Url, encodeBase64Url } from './base64url';
import { signHmacSha256, verifyHmacSha256 } from './hmac';

// Rótulo de domínio do HMAC: a mesma chave nunca assina outra coisa com o mesmo formato.
const CSRF_MESSAGE_PREFIX = 'csrf:v1:';

function csrfMessage(sessionId: string): string {
  return `${CSRF_MESSAGE_PREFIX}${sessionId}`;
}

/**
 * Token CSRF ligado à sessão: base64url(HMAC-SHA256(CSRF_SIGNING_KEY, "csrf:v1:" + session_id)).
 * Entregue no corpo de GET /api/v1/me e guardado só em memória pelo front (Pattern 4).
 * Exemplo: const csrfToken = await createCsrfToken(session.sessionId, config.CSRF_SIGNING_KEY);
 */
export async function createCsrfToken(sessionId: string, signingKey: string): Promise<string> {
  return encodeBase64Url(await signHmacSha256(signingKey, csrfMessage(sessionId)));
}

/**
 * Confere o token recebido com `crypto.subtle.verify` (tempo constante; nada de comparar string).
 * Token malformado ou de outra sessão devolve false.
 * Exemplo: if (!(await verifyCsrfToken(sessionId, header, key))) throw new ForbiddenError(...)
 */
export async function verifyCsrfToken(
  sessionId: string,
  token: string,
  signingKey: string,
): Promise<boolean> {
  const signature = decodeBase64Url(token);
  if (signature === null || signature.length === 0) return false;
  return verifyHmacSha256(signingKey, signature, csrfMessage(sessionId));
}
