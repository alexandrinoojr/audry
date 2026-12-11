import {
  countOpenCampaigns,
  deleteCampaign,
  endCampaign,
  findCampaign,
  insertCampaign,
  listCampaigns,
  updateCampaign,
} from '@audry/db/campaigns-repository';
import type { DbClient } from '@audry/db/db-client';
import { readStoreSummary } from '@audry/db/stores-repository';
import { withUserTx } from '@audry/db/with-user-tx';
import type { CampaignStore, CampaignTx } from '../application/campaign-store';

/**
 * CampaignStore pelo Postgres: cada `inStoreTx` é uma `withUserTx` (RLS por
 * `private.is_store_member`), e toda operação filtra pelo `storeId` da rota E pelo id da promoção.
 * Exemplo: createDbCampaignStore(requestDb.get).inStoreTx(userId, storeId, work)
 */
export function createDbCampaignStore(getDb: () => Promise<DbClient>): CampaignStore {
  return {
    async inStoreTx(userId, storeId, work) {
      const db = await getDb();
      return withUserTx(db, userId, (tx) => work(bindCampaignTx(tx, storeId)));
    },
  };
}

function bindCampaignTx(tx: DbClient, storeId: string): CampaignTx {
  return {
    isStoreVisible: async () => (await readStoreSummary(tx, storeId)) !== null,
    listCampaigns: () => listCampaigns(tx, storeId),
    findCampaign: (campaignId) => findCampaign(tx, storeId, campaignId),
    countOpenCampaigns: (today) => countOpenCampaigns(tx, storeId, today),
    insertCampaign: (campaign) => insertCampaign(tx, storeId, campaign),
    updateCampaign: (campaign) => updateCampaign(tx, storeId, campaign.id, campaign),
    endCampaign: (campaignId, endDate) => endCampaign(tx, storeId, campaignId, endDate),
    deleteCampaign: (campaignId) => deleteCampaign(tx, storeId, campaignId),
  };
}
