import { z } from 'zod';

// Fração decimal de 0 a 1 com até 4 casas, como o numeric(7,4) do banco: '0.23', '0.2300', '1'.
// Texto e não número: 0.1 + 0.2 em ponto flutuante não é 0.3, e a taxa entra em conta de dinheiro.
const DECIMAL_RATE_PATTERN = /^(?:0(?:\.\d{1,4})?|1(?:\.0{1,4})?)$/;

/**
 * Taxa como fração decimal em texto (`'0.2300'` = 23%), usada pela comissão do plano e pelo
 * desconto em % das promoções. A conversão 23 ↔ 0,23 é só exibição no app (D-07).
 * Exemplo: DecimalRateSchema.parse('0.125')
 */
export const DecimalRateSchema = z.string().regex(DECIMAL_RATE_PATTERN);
