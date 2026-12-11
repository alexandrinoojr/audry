const BASE64URL_PATTERN = /^[A-Za-z0-9_-]*$/;

/**
 * Bytes em base64url sem padding (RFC 4648 §5). Exemplo: encodeBase64Url(new Uint8Array([251])) === '-w'
 */
export function encodeBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

/**
 * base64url sem padding de volta para bytes; null se o texto não for base64url válido.
 * Exemplo: decodeBase64Url('-w') → Uint8Array [251]
 */
export function decodeBase64Url(text: string): Uint8Array | null {
  if (!BASE64URL_PATTERN.test(text) || text.length % 4 === 1) return null;
  const padded = text
    .replaceAll('-', '+')
    .replaceAll('_', '/')
    .padEnd(Math.ceil(text.length / 4) * 4, '=');
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}
