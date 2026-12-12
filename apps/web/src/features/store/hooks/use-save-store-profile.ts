import type { StoreProfileInput } from '@audry/contracts/onboarding';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../../app/app-services';
import { type ApiError, toApiError } from '../../../lib/api-error';
import { ME_QUERY_KEY } from '../../session/api/me-api';
import { saveStoreProfile, storeQueryKey } from '../api/store-api';

export interface SaveStoreProfileAction {
  /** Envia; um segundo toque durante o envio é ignorado. */
  readonly submit: (input: StoreProfileInput) => void;
  readonly isSaving: boolean;
  readonly error: ApiError | null;
  /** Esquece o erro do último envio (ao abrir a edição de novo). */
  readonly reset: () => void;
}

/**
 * Grava o perfil da loja (Minha loja e passo 1 com a loja criada). No sucesso relê o `/me` (nome
 * da loja na casca) e o resumo ANTES de chamar `onSaved`.
 * Exemplo: const save = useSaveStoreProfile(storeId, () => setNotice('Dados salvos.')); save.submit(input)
 */
export function useSaveStoreProfile(
  storeId: string | null,
  onSaved: () => void,
): SaveStoreProfileAction {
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
    mutationFn: (input: StoreProfileInput) =>
      saveStoreProfile(apiClient, requireId(storeId), input),
    onSuccess: refreshAndContinue,
  });
  return {
    submit: (input) => (mutation.isPending ? undefined : mutation.mutate(input)),
    isSaving: mutation.isPending,
    error: toApiError(mutation.error),
    reset: mutation.reset,
  };
}

// Quem usa só envia com a loja criada; sem id é erro de programação, não do dono.
function requireId(storeId: string | null): string {
  if (storeId === null)
    throw new Error('saveStoreProfile needs a storeId; got null (no store yet)');
  return storeId;
}
