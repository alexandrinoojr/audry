import {
  type CampaignInput,
  type CampaignList,
  CampaignListSchema,
  type CampaignView,
  CampaignViewSchema,
} from '@audry/contracts/campaign';
import type { ApiClient } from '../../../lib/api-client';

/** Chave do TanStack Query das promoções da loja. Exemplo: campaignsQueryKey(storeId) */
export function campaignsQueryKey(storeId: string | null) {
  return ['campaigns', storeId] as const;
}

function campaignsPath(storeId: string): string {
  return `/stores/${encodeURIComponent(storeId)}/campaigns`;
}

function campaignPath(storeId: string, campaignId: string): string {
  return `${campaignsPath(storeId)}/${encodeURIComponent(campaignId)}`;
}

/**
 * Promoções da loja (`GET /api/v1/stores/:storeId/campaigns`).
 * Exemplo: const { campaigns } = await fetchCampaigns(apiClient, storeId);
 */
export function fetchCampaigns(apiClient: ApiClient, storeId: string): Promise<CampaignList> {
  return apiClient.request(campaignsPath(storeId), { schema: CampaignListSchema });
}

/**
 * Cria a promoção (`POST`) e devolve a promoção gravada.
 * Exemplo: await createCampaign(apiClient, storeId, input);
 */
export function createCampaign(
  apiClient: ApiClient,
  storeId: string,
  input: CampaignInput,
): Promise<CampaignView> {
  return apiClient.request(campaignsPath(storeId), {
    method: 'POST',
    body: input,
    schema: CampaignViewSchema,
  });
}

/**
 * Troca os dados de uma promoção (`PATCH`, Editar promoção).
 * Exemplo: await updateCampaign(apiClient, storeId, campaignId, input);
 */
export function updateCampaign(
  apiClient: ApiClient,
  storeId: string,
  campaignId: string,
  input: CampaignInput,
): Promise<CampaignView> {
  return apiClient.request(campaignPath(storeId, campaignId), {
    method: 'PATCH',
    body: input,
    schema: CampaignViewSchema,
  });
}

/**
 * Encerra a promoção hoje (`POST .../end`, decisão 8 do dono). O `{}` só cumpre o JSON exigido
 * em toda mutação.
 * Exemplo: await endCampaign(apiClient, storeId, campaignId);
 */
export function endCampaign(
  apiClient: ApiClient,
  storeId: string,
  campaignId: string,
): Promise<CampaignView> {
  return apiClient.request(`${campaignPath(storeId, campaignId)}/end`, {
    method: 'POST',
    body: {},
    schema: CampaignViewSchema,
  });
}

/**
 * Remove a promoção de vez (`DELETE`).
 * Exemplo: await removeCampaign(apiClient, storeId, campaignId);
 */
export function removeCampaign(
  apiClient: ApiClient,
  storeId: string,
  campaignId: string,
): Promise<void> {
  return apiClient.request(campaignPath(storeId, campaignId), { method: 'DELETE', body: {} });
}
