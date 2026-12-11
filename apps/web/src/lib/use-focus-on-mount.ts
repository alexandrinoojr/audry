import { type RefObject, useEffect, useRef } from 'react';

/**
 * Ref que recebe o foco quando a tela abre (UI-SPEC, Acessibilidade: troca de passo move o foco
 * para o título, que tem `tabIndex={-1}`).
 * Exemplo: const headingRef = useFocusOnMount<HTMLHeadingElement>(); <h1 ref={headingRef} tabIndex={-1}>
 */
export function useFocusOnMount<Element extends HTMLElement>(): RefObject<Element | null> {
  const ref = useRef<Element>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return ref;
}
