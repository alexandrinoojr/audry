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
