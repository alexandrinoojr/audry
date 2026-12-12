import type { CampaignInput, CampaignView } from '@audry/contracts/campaign';
import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../../app/app-services';
import { type ApiError, toApiError } from '../../../lib/api-error';
import {
  campaignsQueryKey,
  createCampaign,
  endCampaign,
  removeCampaign,
  updateCampaign,
} from '../api/campaigns-api';
import { storeQueryKey } from '../api/store-api';

/** O que salvar: promoção nova (`campaignId` null) ou a edição de uma salva. */
export interface CampaignSaveRequest {
  readonly campaignId: string | null;
  readonly input: CampaignInput;
}

export interface CampaignMutationState {
  readonly isPending: boolean;
  readonly error: ApiError | null;
  /** Some com o erro da última tentativa (ao abrir de novo o formulário, por exemplo). */
  readonly reset: () => void;
}

export interface SaveCampaignAction extends CampaignMutationState {
  /** Envia; um segundo toque durante o envio é ignorado. */
  readonly submit: (request: CampaignSaveRequest) => void;
}

export interface CampaignItemAction extends CampaignMutationState {
  readonly run: (campaign: CampaignView) => void;
  /** Id da promoção em envio agora, ou null. */
  readonly pendingCampaignId: string | null;
}

// A lista e o contador da Início (`campaignCount`) mudam juntos.
async function refreshCampaigns(queryClient: QueryClient, storeId: string): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: campaignsQueryKey(storeId) }),
    queryClient.invalidateQueries({ queryKey: storeQueryKey(storeId) }),
  ]);
}

function useCampaignMutation<Variables>(
  storeId: string,
  mutationFn: (variables: Variables) => Promise<unknown>,
  onDone: () => void,
) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn,
    onSuccess: async () => {
      await refreshCampaigns(queryClient, storeId);
      onDone();
    },
  });
  return {
    run: (variables: Variables) => (mutation.isPending ? undefined : mutation.mutate(variables)),
    isPending: mutation.isPending,
    error: toApiError(mutation.error),
    reset: mutation.reset,
    variables: mutation.isPending ? mutation.variables : undefined,
  };
}

function useCampaignItemMutation(
  storeId: string,
  mutationFn: (campaign: CampaignView) => Promise<unknown>,
  onDone: () => void,
): CampaignItemAction {
  const { variables, ...action } = useCampaignMutation(storeId, mutationFn, onDone);
  return { ...action, pendingCampaignId: variables?.id ?? null };
}

/**
 * Cria ou edita uma promoção; no sucesso relê a lista e o resumo da loja ANTES de `onSaved`.
 * Exemplo: const save = useSaveCampaign(storeId, closeForm); save.submit({ campaignId: null, input })
 */
export function useSaveCampaign(storeId: string, onSaved: () => void): SaveCampaignAction {
  const apiClient = useApiClient();
  const {
    run,
    variables: _variables,
    ...state
  } = useCampaignMutation(
    storeId,
    ({ campaignId, input }: CampaignSaveRequest) =>
      campaignId === null
        ? createCampaign(apiClient, storeId, input)
        : updateCampaign(apiClient, storeId, campaignId, input),
    onSaved,
  );
  return { ...state, submit: run };
}

/**
 * "Encerrar promoção": grava o fim com a data de hoje, sem confirmação (decisão 8 do dono).
 * Exemplo: const end = useEndCampaign(storeId, showEnded); end.run(campaign)
 */
export function useEndCampaign(storeId: string, onEnded: () => void): CampaignItemAction {
  const apiClient = useApiClient();
  return useCampaignItemMutation(
    storeId,
    (campaign) => endCampaign(apiClient, storeId, campaign.id),
    onEnded,
  );
}

/**
 * "Remover promoção" (depois da confirmação): apaga de vez.
 * Exemplo: const remove = useRemoveCampaign(storeId, showRemoved); remove.run(campaign)
 */
export function useRemoveCampaign(storeId: string, onRemoved: () => void): CampaignItemAction {
  const apiClient = useApiClient();
  return useCampaignItemMutation(
    storeId,
    (campaign) => removeCampaign(apiClient, storeId, campaign.id),
    onRemoved,
  );
}
