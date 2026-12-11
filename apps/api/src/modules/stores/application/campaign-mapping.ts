import type { CampaignDiscount, CampaignInput, CampaignView } from '@audry/contracts/campaign';
import type { StoredCampaign } from './campaign-store';

/**
 * Corpo validado → linha a gravar. Sem data no corpo = sem início ou fim definido (null).
 * Exemplo: toStoredCampaign(id, { campaignType: 'free_delivery', discount: null, weekdays: [6] })
 */
export function toStoredCampaign(id: string, input: CampaignInput): StoredCampaign {
  const { discount } = input;
  return {
    id,
    campaignType: input.campaignType,
    discountAmountCents: discount?.kind === 'amount' ? discount.amountCents : null,
    discountRate: discount?.kind === 'rate' ? discount.rate : null,
    startDate: input.startDate ?? null,
    endDate: input.endDate ?? null,
    weekdays: [...input.weekdays].sort((a, b) => a - b),
  };
}

/**
 * Linha gravada → resposta da API.
 * Exemplo: toCampaignView(stored).discount // { kind: 'amount', amountCents: 1000 }
 */
export function toCampaignView(stored: StoredCampaign): CampaignView {
  return {
    id: stored.id,
    campaignType: stored.campaignType,
    discount: toDiscount(stored),
    startDate: stored.startDate,
    endDate: stored.endDate,
    weekdays: [...stored.weekdays],
  };
}

function toDiscount(stored: StoredCampaign): CampaignDiscount | null {
  if (stored.discountAmountCents !== null) {
    return { kind: 'amount', amountCents: stored.discountAmountCents };
  }
  return stored.discountRate === null ? null : { kind: 'rate', rate: stored.discountRate };
}
