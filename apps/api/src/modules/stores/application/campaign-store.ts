import type { CampaignType } from '@audry/contracts/campaign';

/**
 * Promoção como fica gravada (D-04): no máximo um entre `discountAmountCents` e `discountRate`
 * (texto decimal, `'0.1000'` = 10%); datas `AAAA-MM-DD` ou null; dias de 0 (domingo) a 6.
 */
export type StoredCampaign = {
  readonly id: string;
  readonly campaignType: CampaignType;
  readonly discountAmountCents: number | null;
  readonly discountRate: string | null;
  readonly startDate: string | null;
  readonly endDate: string | null;
  readonly weekdays: readonly number[];
};

/**
 * Operações das promoções dentro de UMA transação com a identidade do usuário (RLS), já presas a
 * uma loja: toda busca e escrita usa o `storeId` da rota E o id da promoção (cadeia loja →
 * promoção). As que devolvem boolean dão false quando a promoção não é dessa loja.
 */
export interface CampaignTx {
  /** A loja existe e o usuário é membro (senão a rota responde 404). */
  isStoreVisible(): Promise<boolean>;
  listCampaigns(): Promise<StoredCampaign[]>;
  findCampaign(campaignId: string): Promise<StoredCampaign | null>;
  /** Promoções sem fim ou com fim em `today` ou depois. */
  countOpenCampaigns(today: string): Promise<number>;
  insertCampaign(campaign: StoredCampaign): Promise<void>;
  /** Troca campos e dias. */
  updateCampaign(campaign: StoredCampaign): Promise<boolean>;
  endCampaign(campaignId: string, endDate: string): Promise<boolean>;
  deleteCampaign(campaignId: string): Promise<boolean>;
}

/**
 * Abre a transação das promoções de uma loja. Implementação real: `createDbCampaignStore`
 * (withUserTx + RLS); testes: `FakeCampaignStore`.
 * Exemplo: await store.inStoreTx(userId, storeId, (tx) => tx.listCampaigns());
 */
export interface CampaignStore {
  inStoreTx<Result>(
    userId: string,
    storeId: string,
    work: (tx: CampaignTx) => Promise<Result>,
  ): Promise<Result>;
}
