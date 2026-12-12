import type { QueryClient } from '@tanstack/react-query';

/** Para onde a sessão perdida leva: o login com "Sua sessão acabou. Entre de novo." */
export const SESSION_ENDED_PATH = '/entrar?aviso=sessao';

/** O que o tratamento de sessão perdida precisa (injetado: `main.tsx` e os testes). */
export interface SessionLostDeps {
  readonly queryClient: QueryClient;
  readonly clearCsrfToken: () => void;
  readonly navigate: (path: string) => void;
}

/**
 * `onSessionLost` do api-client (renovação recusada: refresh vencido ou revogado): limpa o cache do
 * TanStack Query e o CSRF em memória e vai ao login com o aviso (UI-SPEC F, T-01-49).
 * Exemplo: const handle = createSessionLostHandler({ queryClient, clearCsrfToken, navigate }); handle()
 */
export function createSessionLostHandler(deps: SessionLostDeps): () => void {
  return () => {
    deps.queryClient.clear();
    deps.clearCsrfToken();
    deps.navigate(SESSION_ENDED_PATH);
  };
}
