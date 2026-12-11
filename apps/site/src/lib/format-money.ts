const WHOLE_REAIS_FORMAT = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/**
 * Formata centavos inteiros como reais sem centavos, no padrão pt-BR ("R$ 59", com espaço
 * não separável depois de "R$"), usado nos preços e números de destaque da landing.
 *
 * @example
 * formatWholeReais(5900); // 'R$ 59'
 */
export function formatWholeReais(amountCents: number): string {
  if (!Number.isSafeInteger(amountCents) || amountCents % 100 !== 0) {
    throw new Error(
      `formatWholeReais recebeu ${amountCents}; esperado um inteiro de centavos múltiplo de 100.`,
    );
  }
  return WHOLE_REAIS_FORMAT.format(amountCents / 100);
}

const REAIS_WITH_CENTS_FORMAT = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formata centavos inteiros como reais com centavos ("R$ 1,20"), para valores pequenos
 * como o prejuízo por prato no exemplo da landing.
 *
 * @example
 * formatReaisWithCents(120); // 'R$ 1,20'
 */
export function formatReaisWithCents(amountCents: number): string {
  if (!Number.isSafeInteger(amountCents)) {
    throw new Error(
      `formatReaisWithCents recebeu ${amountCents}; esperado um inteiro de centavos.`,
    );
  }
  return REAIS_WITH_CENTS_FORMAT.format(amountCents / 100);
}

// Sinal sempre explícito (UI-SPEC: estado nunca só por cor). "−" é o sinal de menos
// tipográfico (U+2212), não o hífen.
const PLUS_SIGN = '+';
const MINUS_SIGN = '\u2212';

/**
 * Prefixa o valor com "+" ou "−" e formata o módulo com o formatador dado; zero sai sem sinal.
 *
 * @example
 * formatSignedReais(124000, formatWholeReais); // '+ R$ 1.240'
 * formatSignedReais(-120, formatReaisWithCents); // '− R$ 1,20'
 */
export function formatSignedReais(
  amountCents: number,
  formatAbsolute: (absoluteCents: number) => string,
): string {
  const formatted = formatAbsolute(Math.abs(amountCents));
  if (amountCents === 0) return formatted;
  return `${amountCents > 0 ? PLUS_SIGN : MINUS_SIGN} ${formatted}`;
}
