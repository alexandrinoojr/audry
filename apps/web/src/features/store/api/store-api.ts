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
