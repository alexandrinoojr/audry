import { createContext, useContext } from 'react';

/**
 * Diz se a tela está dentro da casca do app (`AppShell`), que tem a `TabBar` fixa embaixo no
 * celular. O `FormActionBar` usa isso para parar logo acima da barra em vez de ficar por baixo dela.
 * Exemplo: <InsideAppShellContext value={true}>...</InsideAppShellContext>
 */
export const InsideAppShellContext = createContext(false);

/** Exemplo: const isInsideShell = useIsInsideAppShell(); */
export function useIsInsideAppShell(): boolean {
  return useContext(InsideAppShellContext);
}
