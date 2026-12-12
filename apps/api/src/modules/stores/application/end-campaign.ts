import type { CampaignView } from '@audry/contracts/campaign';
import { UnprocessableError } from '../../../shared/errors';
import { toCampaignView } from './campaign-mapping';
import type { CampaignStore, CampaignTx } from './campaign-store';
import { campaignNotFound } from './store-not-found';

/** Quem encerra, qual promoção de qual loja e o dia de hoje em São Paulo. */
export type CampaignItemRequest = {
  readonly userId: string;
  readonly storeId: string;
  readonly campaignId: string;
};

export type EndCampaignRequest = CampaignItemRequest & { readonly today: string };

/**
 * "Encerrar promoção" (decisão 8 do dono, ação principal de saída, sem confirmação): grava o fim
 * com a data de hoje. Promoção que ainda não começou → 422 CAMPAIGN_NOT_STARTED (o fim ficaria
 * antes do início; o app sugere Remover). Já encerrada antes de hoje → devolve sem mudar a data.
 * Fora da cadeia loja → promoção → 404.
 * Exemplo: const view = await endCampaignToday(services.campaignStore, { userId, storeId, campaignId, today });
 */
export function endCampaignToday(
  store: CampaignStore,
  request: EndCampaignRequest,
): Promise<CampaignView> {
  return store.inStoreTx(request.userId, request.storeId, (tx) => endInTx(tx, request));
}

async function endInTx(tx: CampaignTx, request: EndCampaignRequest): Promise<CampaignView> {
  const { storeId, campaignId, today } = request;
  const campaign = await tx.findCampaign(campaignId);
  if (campaign === null) throw campaignNotFound(storeId, campaignId);
  if (campaign.startDate !== null && campaign.startDate > today) {
    throw new UnprocessableError(
      'CAMPAIGN_NOT_STARTED',
      `campaign ${campaignId} starts on ${campaign.startDate}; expected start on or before ${today}`,
    );
  }
  if (campaign.endDate !== null && campaign.endDate < today) return toCampaignView(campaign);
  if (!(await tx.endCampaign(campaignId, today))) throw campaignNotFound(storeId, campaignId);
  return toCampaignView({ ...campaign, endDate: today });
}
