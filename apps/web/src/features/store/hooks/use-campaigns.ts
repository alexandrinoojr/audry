import type { CampaignList } from '@audry/contracts/campaign';
import { skipToken, type UseQueryResult, useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../../app/app-services';
import { campaignsQueryKey, fetchCampaigns } from '../api/campaigns-api';

/**
 * Promoções da loja pelo TanStack Query (chave `['campaigns', storeId]`); sem `storeId` não busca.
 * Exemplo: const campaigns = useCampaigns(storeId); campaigns.data?.campaigns.length
 */
export function useCampaigns(storeId: string | null): UseQueryResult<CampaignList, Error> {
  const apiClient = useApiClient();
  return useQuery({
    queryKey: campaignsQueryKey(storeId),
    queryFn: storeId === null ? skipToken : () => fetchCampaigns(apiClient, storeId),
  });
}
