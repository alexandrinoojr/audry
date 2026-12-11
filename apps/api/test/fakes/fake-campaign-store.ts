import type {
  CampaignStore,
  CampaignTx,
  StoredCampaign,
} from '../../src/modules/stores/application/campaign-store';

type FakeCampaignShop = { readonly ownerId: string; readonly campaigns: StoredCampaign[] };

/**
 * CampaignStore falso em memória: cada loja tem um dono e só ele a enxerga (como a RLS); toda
 * operação procura a promoção DENTRO da loja da rota (cadeia loja → promoção).
 * Exemplo: store.addStore(OWNER_IDENTITY.userId, storeId); store.campaignsOf(storeId)
 */
export class FakeCampaignStore implements CampaignStore {
  private readonly shops = new Map<string, FakeCampaignShop>();

  addStore(ownerId: string, storeId: string): void {
    this.shops.set(storeId, { ownerId, campaigns: [] });
  }

  /** Grava direto (preparo do teste), sem passar pelas regras do caso de uso. */
  seed(storeId: string, campaign: StoredCampaign): void {
    this.shops.get(storeId)?.campaigns.push({ ...campaign });
  }

  campaignsOf(storeId: string): StoredCampaign[] {
    return [...(this.shops.get(storeId)?.campaigns ?? [])];
  }

  async inStoreTx<Result>(
    userId: string,
    storeId: string,
    work: (tx: CampaignTx) => Promise<Result>,
  ): Promise<Result> {
    const shop = this.shops.get(storeId);
    return work(shop?.ownerId === userId ? bindShop(shop.campaigns) : HIDDEN_STORE_TX);
  }
}

function bindShop(campaigns: StoredCampaign[]): CampaignTx {
  const indexOf = (campaignId: string) => campaigns.findIndex((item) => item.id === campaignId);
  return {
    isStoreVisible: async () => true,
    listCampaigns: async () => campaigns.map((item) => ({ ...item })),
    findCampaign: async (campaignId) => campaigns.find((item) => item.id === campaignId) ?? null,
    countOpenCampaigns: async (today) =>
      campaigns.filter((item) => item.endDate === null || item.endDate >= today).length,
    insertCampaign: async (campaign) => void campaigns.push({ ...campaign }),
    updateCampaign: async (campaign) => replaceAt(campaigns, indexOf(campaign.id), campaign),
    endCampaign: async (campaignId, endDate) => endAt(campaigns, indexOf(campaignId), endDate),
    deleteCampaign: async (campaignId) => removeAt(campaigns, indexOf(campaignId)),
  };
}

function replaceAt(campaigns: StoredCampaign[], index: number, next: StoredCampaign): boolean {
  if (index === -1) return false;
  campaigns[index] = { ...next };
  return true;
}

function endAt(campaigns: StoredCampaign[], index: number, endDate: string): boolean {
  const current = campaigns[index];
  if (current === undefined) return false;
  campaigns[index] = { ...current, endDate };
  return true;
}

function removeAt(campaigns: StoredCampaign[], index: number): boolean {
  if (index === -1) return false;
  campaigns.splice(index, 1);
  return true;
}

// Loja alheia ou inexistente: a RLS esconde tudo e recusa a escrita.
const HIDDEN_STORE_TX: CampaignTx = {
  isStoreVisible: async () => false,
  listCampaigns: async () => [],
  findCampaign: async () => null,
  countOpenCampaigns: async () => 0,
  insertCampaign: async (campaign) => {
    throw new Error(`RLS: write to a store not visible to this user; got ${campaign.id}`);
  },
  updateCampaign: async () => false,
  endCampaign: async () => false,
  deleteCampaign: async () => false,
};
