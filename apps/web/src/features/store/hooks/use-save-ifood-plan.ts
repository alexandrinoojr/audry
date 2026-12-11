import type { IfoodPlanInput } from '@audry/contracts/ifood-plan';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../../app/app-services';
import { ApiError } from '../../../lib/api-error';
import { ME_QUERY_KEY } from '../../session/api/me-api';
import { saveIfoodPlan } from '../api/ifood-plan-api';
import { storeQueryKey } from '../api/store-api';

export interface SaveIfoodPlanAction {
  /** Envia; um segundo toque durante o envio é ignorado. */
  readonly submit: (input: IfoodPlanInput) => void;
  readonly isSaving: boolean;
  readonly error: ApiError | null;
}

function asApiError(error: Error | null): ApiError | null {
  if (error === null) return null;
  return error instanceof ApiError ? error : new ApiError(0, 'UNKNOWN_ERROR');
}

/**
 * Grava o plano do iFood da loja. No sucesso relê o `/me` e o resumo da loja ANTES de chamar
 * `onSaved` (a guarda e a Início precisam ver o plano novo).
 * Exemplo: const save = useSaveIfoodPlan(storeId, () => navigate('/cadastro/3')); save.submit(input)
 */
export function useSaveIfoodPlan(storeId: string, onSaved: () => void): SaveIfoodPlanAction {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();
  async function refreshAndContinue(): Promise<void> {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: storeQueryKey(storeId) }),
    ]);
    onSaved();
  }
  const mutation = useMutation({
    mutationFn: (input: IfoodPlanInput) => saveIfoodPlan(apiClient, storeId, input),
    onSuccess: refreshAndContinue,
  });
  return {
    submit: (input) => (mutation.isPending ? undefined : mutation.mutate(input)),
    isSaving: mutation.isPending,
    error: asApiError(mutation.error),
  };
}
