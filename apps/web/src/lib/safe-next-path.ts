// Mesma regra do Worker (apps/api/src/modules/auth/domain/safe-next-path.ts, T-01-26/T-01-32):
// o front não importa código da API, então a regra é espelhada aqui e coberta pelos mesmos casos.
const FALLBACK_PATH = '/';
const MAX_NEXT_PATH_LENGTH = 200;
// Uma barra seguida de algo que não seja barra nem barra invertida (o navegador lê "/\" como "//").
const INTERNAL_PATH_PATTERN = /^\/(?![/\\])/;
// biome-ignore lint/suspicious/noControlCharactersInRegex: o objetivo é justamente achar controles.
const CONTROL_CHARACTER_PATTERN = /[\u0000-\u001f\u007f]/;
const PROBE_ORIGIN = 'https://audry.invalid';

function staysOnSameOrigin(path: string): boolean {
  return new URL(path, PROBE_ORIGIN).origin === PROBE_ORIGIN;
}

/**
 * Valida o destino depois do login: só caminho interno com uma barra única no início, sem
 * caractere de controle, até 200 caracteres e que continua na mesma origem. O resto vira "/".
 * Exemplo: toSafeNextPath('/minha-loja') === '/minha-loja'; toSafeNextPath('//evil.com') === '/'
 */
export function toSafeNextPath(raw: string | null | undefined): string {
  if (raw === null || raw === undefined || raw.length > MAX_NEXT_PATH_LENGTH) return FALLBACK_PATH;
  if (!INTERNAL_PATH_PATTERN.test(raw) || CONTROL_CHARACTER_PATTERN.test(raw)) {
    return FALLBACK_PATH;
  }
  return staysOnSameOrigin(raw) ? raw : FALLBACK_PATH;
}
