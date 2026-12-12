import { messages } from '../../lib/messages';
import type { IconName } from './Icon';

/** Item da navegação principal (TabBar no celular, SideMenu a partir de 768px). */
export interface AppNavItem {
  readonly path: string;
  readonly label: string;
  readonly icon: IconName;
  /** `/` só fica ativo nele mesmo (senão a Início acenderia em toda rota). */
  readonly isExact: boolean;
}

/**
 * Abas do app autenticado, na ordem da UI-SPEC (D-19). Hoje são 2; o rótulo de 14px cabe até 5
 * abas de 64px e a 6ª exige revisão de design antes de entrar (suposição do planner, 01-14).
 * Exemplo: APP_NAV_ITEMS.map((item) => item.label) // ['Início', 'Minha loja']
 */
export const APP_NAV_ITEMS: readonly AppNavItem[] = [
  { path: '/', label: messages.shell.home, icon: 'house', isExact: true },
  { path: '/minha-loja', label: messages.shell.myStore, icon: 'store', isExact: false },
];

/** Teto de abas da TabBar sem revisão de design (UI Considerations, overflow da barra). */
export const MAX_TAB_BAR_ITEMS = 5;
