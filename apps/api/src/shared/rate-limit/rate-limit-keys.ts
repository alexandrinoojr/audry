import type { Context } from 'hono';
import { normalizeEmail } from '../../modules/auth/domain/normalize-email';
import { encodeBase64Url } from '../security/base64url';
import { signHmacSha256 } from '../security/hmac';

// Rótulo de domínio do HMAC (o pepper nunca assina outra coisa com o mesmo formato).
const EMAIL_KEY_LABEL = 'ratelimit:email:v1:';
// Maior texto de IP válido (IPv6 com IPv4 embutido); acima disso a chave não usa o valor recebido.
const MAX_IP_LENGTH = 45;

/**
 * Chave do limitador para um e-mail: `prefixo:` + base64url(HMAC-SHA256(RATE_LIMIT_PEPPER, e-mail
 * normalizado)). O e-mail nunca entra em claro na chave nem no Durable Object (LGPD, T-01-29).
 * Exemplo: await emailKey('ml:email', 'Dono@Exemplo.com', config.RATE_LIMIT_PEPPER) → 'ml:email:Q2x...'
 */
export async function emailKey(prefix: string, email: string, pepper: string): Promise<string> {
  const mac = await signHmacSha256(pepper, `${EMAIL_KEY_LABEL}${normalizeEmail(email)}`);
  return `${prefix}:${encodeBase64Url(mac)}`;
}

/**
 * Chave do limitador para o IP do cliente (`CF-Connecting-IP`, que a Cloudflare sobrescreve na
 * borda). Sem o header, todos caem na mesma chave `unknown` (fail closed, nunca sem limite).
 * Exemplo: ipKey('ml:ip', c) → 'ml:ip:203.0.113.7'
 */
export function ipKey(prefix: string, c: Context): string {
  const ip = c.req.header('cf-connecting-ip')?.trim() ?? '';
  if (ip.length === 0) return `${prefix}:unknown`;
  return ip.length > MAX_IP_LENGTH ? `${prefix}:invalid` : `${prefix}:${ip}`;
}
