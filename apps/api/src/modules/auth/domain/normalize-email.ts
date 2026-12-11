/**
 * Normaliza o e-mail digitado: só tira espaços das pontas e passa para minúsculas. Nunca reescreve
 * o endereço (pontos do Gmail continuam), porque o Supabase compara a string e reescrever criaria
 * outra conta ou vincularia a conta errada (Pattern 2 da RESEARCH).
 * Exemplo: normalizeEmail('  Dono.Loja@Gmail.com ') === 'dono.loja@gmail.com'
 */
export function normalizeEmail(rawEmail: string): string {
  return rawEmail.trim().toLowerCase();
}
