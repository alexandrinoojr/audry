import type { StoreProfileInput } from '@audry/contracts/onboarding';
import { type StoreSummary, StoreSummarySchema } from '@audry/contracts/store';
import type { ApiClient } from '../../../lib/api-client';

/** Chave do TanStack Query do resumo da loja. Exemplo: storeQueryKey(storeId) */
export function storeQueryKey(storeId: string | null) {
  return ['store', storeId] as const;
}

/**
 * Resumo da loja (`GET /api/v1/stores/:storeId`). Loja de outra pessoa responde 404 (CONTA-12).
 * Exemplo: const store = await fetchStore(apiClient, storeId);
 */
export function fetchStore(apiClient: ApiClient, storeId: string): Promise<StoreSummary> {
  return apiClient.request(`/stores/${encodeURIComponent(storeId)}`, {
    schema: StoreSummarySchema,
  });
}

/**
 * Edita nome, cidade, cardápio e canais da loja (`PATCH /api/v1/stores/:storeId/settings`, 204),
 * com o corpo já validado pelo mesmo schema do passo 1. Loja de outra pessoa responde 404.
 * Exemplo: await saveStoreProfile(apiClient, storeId, input);
 */
export function saveStoreProfile(
  apiClient: ApiClient,
  storeId: string,
  input: StoreProfileInput,
): Promise<void> {
  return apiClient.request(`/stores/${encodeURIComponent(storeId)}/settings`, {
    method: 'PATCH',
    body: input,
  });
}
