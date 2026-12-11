const HMAC_ALGORITHM = { name: 'HMAC', hash: 'SHA-256' } as const;

type HmacKeyUsage = 'sign' | 'verify';

// Segredo de texto vira chave HMAC-SHA256 não exportável do WebCrypto.
async function importHmacKey(secret: string, usage: HmacKeyUsage): Promise<CryptoKey> {
  const keyBytes = new TextEncoder().encode(secret);
  return crypto.subtle.importKey('raw', keyBytes, HMAC_ALGORITHM, false, [usage]);
}

/**
 * HMAC-SHA256 de `message` com `secret`.
 * Exemplo: const mac = await signHmacSha256(config.RATE_LIMIT_PEPPER, 'ratelimit:v1:dono@exemplo.com');
 */
export async function signHmacSha256(secret: string, message: string): Promise<Uint8Array> {
  const key = await importHmacKey(secret, 'sign');
  const signature = await crypto.subtle.sign(
    HMAC_ALGORITHM,
    key,
    new TextEncoder().encode(message),
  );
  return new Uint8Array(signature);
}

/**
 * Confere uma assinatura HMAC-SHA256 em tempo constante (`crypto.subtle.verify`).
 * Exemplo: await verifyHmacSha256(key, signature, 'csrf:v1:' + sessionId)
 */
export async function verifyHmacSha256(
  secret: string,
  signature: Uint8Array,
  message: string,
): Promise<boolean> {
  const key = await importHmacKey(secret, 'verify');
  return crypto.subtle.verify(HMAC_ALGORITHM, key, signature, new TextEncoder().encode(message));
}
