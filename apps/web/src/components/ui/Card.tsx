import type { ReactNode } from 'react';

export interface CardProps {
  readonly children: ReactNode;
  /** Sem moldura no celular e cartão a partir de md (tela de login, UI-SPEC B). */
  readonly isFlatOnMobile?: boolean;
}

const CARD_CLASSES = 'rounded-lg border border-border bg-surface p-4 md:p-6';
const FLAT_ON_MOBILE_CLASSES = 'md:rounded-lg md:border md:border-border md:bg-surface md:p-6';

/**
 * Cartão plano do tema café: fundo surface, borda crema de 1px, raio 16px, padding 16px no
 * celular e 24px a partir de md; sem sombra e sem margem externa (UI-SPEC, Card).
 * Exemplo: <Card><h2>Sua loja</h2></Card>
 */
export function Card({ children, isFlatOnMobile = false }: CardProps) {
  const frame = isFlatOnMobile ? FLAT_ON_MOBILE_CLASSES : CARD_CLASSES;
  return <div className={`flex flex-col gap-6 ${frame}`}>{children}</div>;
}
