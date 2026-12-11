import type { CampaignInput, CampaignView } from '@audry/contracts/campaign';
import { UnprocessableError } from '../../../shared/errors';
import {
  isCampaignOpen,
  MAX_OPEN_CAMPAIGNS_PER_STORE,
  wouldExceedOpenLimit,
} from '../domain/campaign-limits';
import { toCampaignView, toStoredCampaign } from './campaign-mapping';
import type { CampaignStore, CampaignTx, StoredCampaign } from './campaign-store';
import { campaignNotFound, storeNotFound } from './store-not-found';

/**
 * Pedido de gravação: quem, qual loja, qual promoção (o id novo, gerado na rota, ou o da edição),
 * o corpo já validado e o dia de hoje em São Paulo.
 */
export type SaveCampaignRequest = {
  readonly userId: string;
  readonly storeId: string;
  readonly campaignId: string;
  readonly input: CampaignInput;
  readonly today: string;
};

/**
 * Cria a promoção (CONTA-08, D-04) numa transação: loja do usuário (senão 404), teto de abertas
 * (422 CAMPAIGN_LIMIT_REACHED) e gravação com os dias.
 * Exemplo: const view = await createCampaign(services.campaignStore, { userId, storeId, campaignId: crypto.randomUUID(), input, today });
 */
export function createCampaign(
  store: CampaignStore,
  request: SaveCampaignRequest,
): Promise<CampaignView> {
  return store.inStoreTx(request.userId, request.storeId, async (tx) => {
    if (!(await tx.isStoreVisible())) throw storeNotFound(request.storeId);
    const campaign = toStoredCampaign(request.campaignId, request.input);
    await assertWithinOpenLimit(tx, campaign, request.today);
    await tx.insertCampaign(campaign);
    return toCampaignView(campaign);
  });
}

/**
 * Troca os dados da promoção (Editar). Fora da cadeia loja → promoção → 404. Reabrir uma
 * promoção encerrada conta no teto de abertas.
 * Exemplo: const view = await updateCampaign(services.campaignStore, { userId, storeId, campaignId, input, today });
 */
export function updateCampaign(
  store: CampaignStore,
  request: SaveCampaignRequest,
): Promise<CampaignView> {
  return store.inStoreTx(request.userId, request.storeId, (tx) => updateInTx(tx, request));
}

async function updateInTx(tx: CampaignTx, request: SaveCampaignRequest): Promise<CampaignView> {
  const { storeId, campaignId, today } = request;
  const existing = await tx.findCampaign(campaignId);
  if (existing === null) throw campaignNotFound(storeId, campaignId);
  const campaign = toStoredCampaign(campaignId, request.input);
  if (!isCampaignOpen(existing.endDate, today)) await assertWithinOpenLimit(tx, campaign, today);
  if (!(await tx.updateCampaign(campaign))) throw campaignNotFound(storeId, campaignId);
  return toCampaignView(campaign);
}

async function assertWithinOpenLimit(
  tx: CampaignTx,
  campaign: StoredCampaign,
  today: string,
): Promise<void> {
  if (!isCampaignOpen(campaign.endDate, today)) return;
  const openCount = await tx.countOpenCampaigns(today);
  if (!wouldExceedOpenLimit(openCount)) return;
  throw new UnprocessableError(
    'CAMPAIGN_LIMIT_REACHED',
    `store already has ${openCount} open campaigns; expected fewer than ${MAX_OPEN_CAMPAIGNS_PER_STORE}`,
  );
}
