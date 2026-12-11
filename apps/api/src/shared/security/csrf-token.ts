import { decodeBase64Url, encodeBase64Url } from './base64url';

// Rótulo de domínio do HMAC: a mesma chave nunca assina outra coisa com o mesmo formato.
const CSRF_MESSAGE_PREFIX = 'csrf:v1:';
const HMAC_ALGORITHM = { name: 'HMAC', hash: 'SHA-256' } as const;

async function importCsrfKey(signingKey: string): Promise<CryptoKey> {
  const keyBytes = new TextEncoder().encode(signingKey);
  return crypto.subtle.importKey('raw', keyBytes, HMAC_ALGORITHM, false, ['sign', 'verify']);
}

function csrfMessage(sessionId: string): Uint8Array {
  return new TextEncoder().encode(`${CSRF_MESSAGE_PREFIX}${sessionId}`);
}

/**
 * Token CSRF ligado à sessão: base64url(HMAC-SHA256(CSRF_SIGNING_KEY, "csrf:v1:" + session_id)).
 * Entregue no corpo de GET /api/v1/me e guardado só em memória pelo front (Pattern 4).
 * Exemplo: const csrfToken = await createCsrfToken(session.sessionId, config.CSRF_SIGNING_KEY);
 */
export async function createCsrfToken(sessionId: string, signingKey: string): Promise<string> {
  const key = await importCsrfKey(signingKey);
  const signature = await crypto.subtle.sign(HMAC_ALGORITHM, key, csrfMessage(sessionId));
  return encodeBase64Url(new Uint8Array(signature));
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
  const key = await importCsrfKey(signingKey);
  return crypto.subtle.verify(HMAC_ALGORITHM, key, signature, csrfMessage(sessionId));
}
