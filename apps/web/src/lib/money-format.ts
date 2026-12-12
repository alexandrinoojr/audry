// Dinheiro em centavos inteiros ponta a ponta (skill database: `<algo>_amount_cents`); a vírgula
// só existe na tela. Nada passa por ponto flutuante.

const CENTS_PER_REAL = 100;
// Até R$ 99.999,99 (teto do CampaignInputSchema), vírgula ou ponto decimal: "10", "10,5", "9,90".
const MONEY_INPUT_PATTERN = /^(\d{1,5})(?:[,.](\d{1,2}))?$/;
const BRL_FORMAT = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/**
 * Centavos → "R$ 10,00" (pt-BR). O espaço depois do "R$" vira espaço comum, para o texto ser
 * igual ao do UI-SPEC e ao que se digita.
 * Exemplo: formatCents(1000) === 'R$ 10,00'
 */
export function formatCents(cents: number): string {
  return BRL_FORMAT.format(cents / CENTS_PER_REAL).replace(/\s/g, ' ');
}

/**
 * Valor digitado em reais → centavos, ou null se não for um valor de R$ 0,01 a R$ 99.999,99.
 * Exemplo: toCents('10,5') === 1050; toCents('abc') === null
 */
export function toCents(amountText: string): number | null {
  const match = MONEY_INPUT_PATTERN.exec(amountText.trim());
  if (match === null) return null;
  const cents = Number(match[1]) * CENTS_PER_REAL + Number((match[2] ?? '').padEnd(2, '0'));
  return cents > 0 ? cents : null;
}

/**
 * Centavos → texto do campo ("10,50"), para editar uma promoção salva.
 * Exemplo: centsToInput(1050) === '10,50'; centsToInput(1000) === '10'
 */
export function centsToInput(cents: number): string {
  const reais = Math.floor(cents / CENTS_PER_REAL);
  const rest = cents % CENTS_PER_REAL;
  return rest === 0 ? String(reais) : `${reais},${String(rest).padStart(2, '0')}`;
}
