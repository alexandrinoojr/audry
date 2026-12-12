import type { CampaignStore } from './campaign-store';
import type { CampaignItemRequest } from './end-campaign';
import { campaignNotFound } from './store-not-found';

/**
 * "Remover promoção" (decisão 8 do dono, ação secundária, com confirmação no app): apaga a
 * promoção e os dias (cascade). Fora da cadeia loja → promoção → 404.
 * Exemplo: await removeCampaign(services.campaignStore, { userId, storeId, campaignId });
 */
export function removeCampaign(store: CampaignStore, request: CampaignItemRequest): Promise<void> {
  const { storeId, campaignId } = request;
  return store.inStoreTx(request.userId, storeId, async (tx) => {
    if (!(await tx.deleteCampaign(campaignId))) throw campaignNotFound(storeId, campaignId);
  });
}
