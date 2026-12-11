import type { CampaignView } from '@audry/contracts/campaign';
import { toCampaignView } from './campaign-mapping';
import type { CampaignStore } from './campaign-store';
import { storeNotFound } from './store-not-found';

/** Quem lê e de qual loja. */
export type ListCampaignsRequest = { readonly userId: string; readonly storeId: string };

/**
 * Promoções da loja do usuário (passo 3 e Minha loja). Loja alheia ou inexistente → 404 igual
 * (CONTA-12), e não uma lista vazia que confirmaria a existência do id.
 * Exemplo: const campaigns = await listStoreCampaigns(services.campaignStore, { userId, storeId });
 */
export function listStoreCampaigns(
  store: CampaignStore,
  request: ListCampaignsRequest,
): Promise<CampaignView[]> {
  return store.inStoreTx(request.userId, request.storeId, async (tx) => {
    if (!(await tx.isStoreVisible())) throw storeNotFound(request.storeId);
    return (await tx.listCampaigns()).map(toCampaignView);
  });
}
