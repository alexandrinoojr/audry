import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { useApiClient } from '../../../app/app-services';
import { type ApiError, toApiError } from '../../../lib/api-error';
import { ME_QUERY_KEY } from '../../session/api/me-api';
import { onboardingStepPath } from '../../session/onboarding-step-path';
import { storeQueryKey } from '../../store/api/store-api';
import { completeOnboarding } from '../api/onboarding-api';

export interface CompleteOnboardingAction {
  /** Conclui; um segundo toque durante o envio é ignorado. */
  readonly complete: () => void;
  readonly isCompleting: boolean;
  readonly error: ApiError | null;
}

/**
 * Conclui o cadastro (passo 3: "Concluir cadastro", "Não ativei nenhuma promoção" e "Faço
 * depois", D-03) e leva à Início. Relê o `/me` ANTES de navegar: senão a guarda ainda vê o passo
 * `promotions` e devolve o dono ao passo 3.
 * Exemplo: const done = useCompleteOnboarding(storeId); <Button onClick={done.complete}>
 */
export function useCompleteOnboarding(storeId: string): CompleteOnboardingAction {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const mutation = useMutation({
    mutationFn: () => completeOnboarding(apiClient, storeId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: storeQueryKey(storeId) }),
      ]);
      await navigate(onboardingStepPath('home'));
    },
  });
  return {
    complete: () => (mutation.isPending ? undefined : mutation.mutate()),
    isCompleting: mutation.isPending,
    error: toApiError(mutation.error),
  };
}
