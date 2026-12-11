// Conversão só de exibição entre o percentual que o dono digita ("12,5") e a fração decimal que a
// API guarda ('0.1250', numeric(7,4)) — D-07. Tudo em inteiros de "pontos-base" (1/100 de 1%)
// para não passar por ponto flutuante: 12,5% = 1250 pontos = 0.1250.

const BASIS_POINTS_PER_UNIT = 10_000;
const MAX_BASIS_POINTS = 10_000;
// 0 a 100 com até 2 casas, vírgula (ou ponto) decimal: "23", "12,5", "0,75", "100".
const PERCENT_INPUT_PATTERN = /^(\d{1,3})(?:[,.](\d{1,2}))?$/;
// Fração de 0 a 1 com até 4 casas, como a API devolve: "0.2300", "1".
const RATE_PATTERN = /^([01])(?:\.(\d{1,4}))?$/;

/**
 * Percentual digitado → fração decimal da API, ou null se não for um número de 0 a 100.
 * Exemplo: toRateString('12,5') === '0.1250'; toRateString('120') === null
 */
export function toRateString(percentText: string): string | null {
  const match = PERCENT_INPUT_PATTERN.exec(percentText.trim());
  if (match === null) return null;
  const basisPoints = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  if (basisPoints > MAX_BASIS_POINTS) return null;
  const whole = Math.floor(basisPoints / BASIS_POINTS_PER_UNIT);
  const fraction = String(basisPoints % BASIS_POINTS_PER_UNIT).padStart(4, '0');
  return `${whole}.${fraction}`;
}

/**
 * Fração decimal da API → percentual para mostrar, com vírgula e sem zeros à direita.
 * Exemplo: toPercentLabel('0.2300') === '23'; toPercentLabel('0.1250') === '12,5'
 */
export function toPercentLabel(rate: string): string {
  const match = RATE_PATTERN.exec(rate);
  if (match === null) {
    throw new Error(`rate ${JSON.stringify(rate)} is invalid; expected a decimal like '0.2300'`);
  }
  const basisPoints = Number(match[1]) * BASIS_POINTS_PER_UNIT + Number(padRate(match[2]));
  const whole = String(Math.floor(basisPoints / 100));
  const fraction = String(basisPoints % 100)
    .padStart(2, '0')
    .replace(/0+$/, '');
  return fraction === '' ? whole : `${whole},${fraction}`;
}

function padRate(fraction: string | undefined): string {
  return (fraction ?? '').padEnd(4, '0');
}
