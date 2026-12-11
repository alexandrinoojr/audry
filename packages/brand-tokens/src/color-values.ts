/**
 * Cores do tema café como dados, espelho exato de `tokens.css` (o teste garante a igualdade).
 * Serve aos testes de contraste e ao gerador de imagens (Open Graph, ícones do PWA).
 *
 * @example
 * import { colorValues } from '@audry/brand-tokens/color-values';
 * colorValues.brand; // '#7A5135'
 */
export const colorValues = {
  text: '#2B1A12',
  'text-muted': '#7A6656',
  brand: '#7A5135',
  'brand-strong': '#4E3020',
  link: '#6A4329',
  surface: '#FFFFFF',
  'surface-soft': '#F3E9DD',
  background: '#FBF7F2',
  border: '#E2CFB6',
  'surface-inverse': '#2B1A12',
  'text-inverse': '#FBF7F2',
  'text-inverse-muted': '#E2CFB6',
  'feedback-money': '#3F7D4E',
  'feedback-money-text': '#2C5A37',
  'feedback-money-bg': '#E3EEDF',
  'feedback-loss': '#B3261E',
  'feedback-loss-text': '#8E1D17',
  'feedback-loss-bg': '#F6E1DC',
  'feedback-warning': '#C98A2E',
  'feedback-warning-text': '#6A4210',
  'feedback-warning-bg': '#F3E0BD',
  'error-text': '#8E1D17',
  'error-border': '#B3261E',
} as const;

export type ColorTokenName = keyof typeof colorValues;
