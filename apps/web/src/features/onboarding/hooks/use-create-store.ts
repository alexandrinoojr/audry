import type { StoreProfileInput } from '@audry/contracts/onboarding';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { useApiClient } from '../../../app/app-services';
import { ApiError } from '../../../lib/api-error';
import { ME_QUERY_KEY } from '../../session/api/me-api';
import { onboardingStepPath } from '../../session/onboarding-step-path';
import { createStore } from '../api/onboarding-api';

export interface CreateStoreAction {
  /** Envia; um segundo toque durante o envio é ignorado. */
  readonly submit: (input: StoreProfileInput) => void;
  readonly isSaving: boolean;
  readonly error: ApiError | null;
}

// A conta já tem loja (outra aba, toque duplo que escapou): seguir em frente é o certo.
function isStoreAlreadyCreated(error: Error): boolean {
  return error instanceof ApiError && error.code === 'STORE_ALREADY_EXISTS';
}

function asApiError(error: Error | null): ApiError | null {
  if (error === null || isStoreAlreadyCreated(error)) return null;
  return error instanceof ApiError ? error : new ApiError(0, 'UNKNOWN_ERROR');
}

/**
 * Cria a loja (passo 1). No sucesso relê o `/me` ANTES de navegar (senão a guarda ainda vê
 * `nextStep: store` e volta ao passo 1) e vai ao próximo passo.
 * Exemplo: const create = useCreateStore(); create.submit(input)
 */
export function useCreateStore(): CreateStoreAction {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  async function goToNextStep(): Promise<void> {
    await queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
    await navigate(onboardingStepPath('plan'), { replace: true });
  }
  const mutation = useMutation({
    mutationFn: (input: StoreProfileInput) => createStore(apiClient, input),
    onSuccess: goToNextStep,
    onError: (error) => (isStoreAlreadyCreated(error) ? goToNextStep() : undefined),
  });
  return {
    submit: (input) => (mutation.isPending ? undefined : mutation.mutate(input)),
    isSaving: mutation.isPending,
    error: asApiError(mutation.error),
  };
}
