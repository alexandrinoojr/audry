import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { useApiClient } from '../../../app/app-services';
import { ApiError } from '../../../lib/api-error';
import { messages } from '../../../lib/messages';

/** Destino depois de sair: o login com o aviso "Você saiu da conta." */
export const SIGNED_OUT_PATH = '/entrar?aviso=saiu';

export interface LogoutAction {
  readonly signOut: () => void;
  readonly isLoading: boolean;
  /** "Não deu para sair agora…" quando a rede falhou; a sessão continua (UI-SPEC F). */
  readonly errorMessage: string | null;
}

// 401 no logout = a sessão já não existe no servidor: limpar e sair é o resultado certo.
function isAlreadySignedOut(error: Error): boolean {
  return error instanceof ApiError && error.status === 401;
}

/**
 * Sair da conta (CONTA-05): `POST /api/v1/auth/logout` com o CSRF; só depois da resposta limpa o
 * cache do TanStack Query e o CSRF em memória e vai para `/entrar?aviso=saiu`. Falha de rede
 * mantém tudo como está e devolve a mensagem. Usado no cadastro (01-11) e na casca (01-14).
 * Exemplo: const logout = useLogout(); <Button isLoading={logout.isLoading} onClick={logout.signOut}>
 */
export function useLogout(): LogoutAction {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  function finishSignOut(): void {
    queryClient.clear();
    apiClient.clearCsrfToken();
    void navigate(SIGNED_OUT_PATH, { replace: true });
  }
  const mutation = useMutation({
    mutationFn: () => apiClient.request('/auth/logout', { method: 'POST', body: {} }),
    onSuccess: finishSignOut,
    onError: (error) => (isAlreadySignedOut(error) ? finishSignOut() : undefined),
  });
  const isFailure = mutation.isError && !isAlreadySignedOut(mutation.error);
  return {
    signOut: () => (mutation.isPending ? undefined : mutation.mutate()),
    isLoading: mutation.isPending,
    errorMessage: isFailure ? messages.account.signOutFailed : null,
  };
}
