// Larguras das barras do exemplo de lucro por canal, em quintos. As classes ficam escritas
// por extenso para o Tailwind gerá-las; largura nunca vem de style= (CSP sem 'unsafe-inline').
const FIFTH_WIDTH_CLASSES = ['w-1/5', 'w-2/5', 'w-3/5', 'w-4/5', 'w-full'] as const;

export type BarWidthClass = (typeof FIFTH_WIDTH_CLASSES)[number];

/**
 * Classe de largura da barra proporcional a `value` dentro de `max`, arredondada para o
 * quinto mais próximo e nunca menor que 1/5 (a barra sempre aparece).
 *
 * @example
 * barWidthClass(124000, 205000); // 'w-3/5'
 */
export function barWidthClass(value: number, max: number): BarWidthClass {
  if (!(max > 0) || !(value >= 0) || value > max) {
    throw new Error(
      `barWidthClass recebeu value=${value}, max=${max}; esperado 0 <= value <= max e max > 0.`,
    );
  }
  const fifths = Math.max(1, Math.round((value / max) * FIFTH_WIDTH_CLASSES.length));
  return FIFTH_WIDTH_CLASSES[fifths - 1] ?? 'w-full';
}
