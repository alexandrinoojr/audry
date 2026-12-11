import { useState } from 'react';

const STANDALONE_QUERY = '(display-mode: standalone)';

type WindowWithStandalone = Pick<Window, 'matchMedia'> & {
  readonly navigator: Navigator & { readonly standalone?: boolean };
};

/**
 * true quando o app roda instalado: `display-mode: standalone` ou `navigator.standalone` do iOS.
 * Exemplo: isStandaloneWindow(window) === false // num navegador comum
 */
export function isStandaloneWindow(target: WindowWithStandalone): boolean {
  const isDisplayStandalone =
    typeof target.matchMedia === 'function' && target.matchMedia(STANDALONE_QUERY).matches;
  return isDisplayStandalone || target.navigator.standalone === true;
}

/**
 * Lê uma vez se o app está instalado (decisão 7 do dono: lá o código já aparece aberto).
 * Exemplo: const isStandalone = useStandaloneMode();
 */
export function useStandaloneMode(): boolean {
  const [isStandalone] = useState(() => isStandaloneWindow(window));
  return isStandalone;
}
