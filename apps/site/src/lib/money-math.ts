/**
 * Soma valores em centavos inteiros, recusando qualquer valor que não seja inteiro seguro
 * (dinheiro nunca é float; regra de dados do projeto).
 *
 * @example
 * sumCents([48700, 61200, 45900]); // 155800
 */
export function sumCents(amountsCents: readonly number[]): number {
  const invalid = amountsCents.find((amount) => !Number.isSafeInteger(amount));
  if (invalid !== undefined) {
    throw new Error(`sumCents recebeu ${invalid}; esperado um inteiro de centavos.`);
  }
  return amountsCents.reduce((total, amount) => total + amount, 0);
}
