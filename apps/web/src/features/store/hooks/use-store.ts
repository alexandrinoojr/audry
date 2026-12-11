import type { StoreSummary } from '@audry/contracts/store';
import { skipToken, type UseQueryResult, useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../../app/app-services';
import { fetchStore, storeQueryKey } from '../api/store-api';

/**
 * Resumo da loja pelo TanStack Query (chave `['store', storeId]`); sem `storeId` não busca nada.
 * Exemplo: const store = useStore(me.data?.store?.id ?? null); if (store.isSuccess) store.data.city
 */
export function useStore(storeId: string | null): UseQueryResult<StoreSummary, Error> {
  const apiClient = useApiClient();
  return useQuery({
    queryKey: storeQueryKey(storeId),
    queryFn: storeId === null ? skipToken : () => fetchStore(apiClient, storeId),
  });
}
