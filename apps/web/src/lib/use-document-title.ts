import { useEffect } from 'react';

/**
 * Título único da aba por tela (UI-SPEC, Acessibilidade: `<title>` por rota).
 * Exemplo: useDocumentTitle(messages.login.documentTitle);
 */
export function useDocumentTitle(title: string): void {
  useEffect(() => {
    document.title = title;
  }, [title]);
}
