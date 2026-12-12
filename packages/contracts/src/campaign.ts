import { z } from 'zod';
import { DecimalRateSchema } from './decimal-rate';

/** Tipos de promoção (iguais ao CHECK ck_store_campaigns_type do banco, D-04). */
export const CAMPAIGN_TYPES = [
  'coupon',
  'item_discount',
  'free_delivery',
  'menu_percentage',
] as const;

export type CampaignType = (typeof CAMPAIGN_TYPES)[number];

/** Dias da semana: 0 = domingo … 6 = sábado (mesma convenção do banco e do `Date.getUTCDay`). */
export const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const;

// Teto do executor (sem requisito): R$ 99.999,99 por promoção. Evita número absurdo no bigint e
// mantém o valor dentro do inteiro seguro do JavaScript com folga.
const MAX_DISCOUNT_AMOUNT_CENTS = 9_999_999;

const AmountDiscountSchema = z.strictObject({
  kind: z.literal('amount'),
  amountCents: z.int().min(1).max(MAX_DISCOUNT_AMOUNT_CENTS),
});

// Desconto de 0% não é desconto: a taxa vai de 0,0001 a 1.
const RateDiscountSchema = z.strictObject({
  kind: z.literal('rate'),
  rate: DecimalRateSchema.refine((rate) => Number(rate) > 0),
});

/**
 * Valor do desconto: em centavos (`amount`) ou em fração (`rate`, `'0.1000'` = 10%).
 * Exemplo: CampaignDiscountSchema.parse({ kind: 'amount', amountCents: 1000 })
 */
export const CampaignDiscountSchema = z.discriminatedUnion('kind', [
  AmountDiscountSchema,
  RateDiscountSchema,
]);

export type CampaignDiscount = z.infer<typeof CampaignDiscountSchema>;

const WeekdaysSchema = z
  .array(z.int().min(0).max(6))
  .min(1)
  .max(7)
  .refine((days) => new Set(days).size === days.length);

// Quais formas de valor cada tipo aceita (D-04). Lista vazia = o tipo não tem valor.
const DISCOUNT_KINDS_BY_TYPE: Readonly<Record<CampaignType, readonly CampaignDiscount['kind'][]>> =
  {
    coupon: ['amount', 'rate'],
    item_discount: ['amount', 'rate'],
    free_delivery: [],
    menu_percentage: ['rate'],
  };

type CampaignShape = {
  readonly campaignType: CampaignType;
  readonly discount: CampaignDiscount | null;
  readonly startDate?: string | undefined;
  readonly endDate?: string | undefined;
};

/**
 * O tipo aceita esse valor? Entrega grátis só sem valor; % no cardápio só com %; Cupom e Desconto
 * em item com R$ ou %. Exemplo: isDiscountAllowed('free_delivery', null) === true
 */
export function isDiscountAllowed(type: CampaignType, discount: CampaignDiscount | null): boolean {
  const kinds = DISCOUNT_KINDS_BY_TYPE[type];
  if (discount === null) return kinds.length === 0;
  return kinds.includes(discount.kind);
}

function checkCampaignRules(campaign: CampaignShape, ctx: z.RefinementCtx): void {
  if (!isDiscountAllowed(campaign.campaignType, campaign.discount)) {
    ctx.addIssue({ code: 'custom', path: ['discount'], message: 'discount not allowed for type' });
  }
  const { startDate, endDate } = campaign;
  if (startDate !== undefined && endDate !== undefined && endDate < startDate) {
    ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'endDate before startDate' });
  }
}

/**
 * Corpo de `POST /api/v1/stores/:storeId/campaigns` e do `PATCH` de uma promoção (troca tudo).
 * Datas opcionais `AAAA-MM-DD` (sem data = sem início ou sem fim definido); `weekdays` com 1 a 7
 * dias únicos, sempre explícitos. As regras por tipo e "fim ≥ início" apontam o campo do erro.
 * Exemplo: CampaignInputSchema.parse({ campaignType: 'coupon', discount: { kind: 'amount', amountCents: 1000 }, weekdays: [0, 1, 2, 3, 4, 5, 6] })
 */
export const CampaignInputSchema = z
  .strictObject({
    campaignType: z.enum(CAMPAIGN_TYPES),
    discount: CampaignDiscountSchema.nullable(),
    startDate: z.iso.date().optional(),
    endDate: z.iso.date().optional(),
    weekdays: WeekdaysSchema,
  })
  .superRefine(checkCampaignRules);

export type CampaignInput = z.infer<typeof CampaignInputSchema>;

/**
 * Promoção como a API devolve (lista, criação, edição e encerramento). Data ausente vem null.
 * Exemplo: CampaignViewSchema.parse({ id, campaignType: 'free_delivery', discount: null, startDate: null, endDate: '2026-12-31', weekdays: [1, 2, 3, 4, 5] })
 */
export const CampaignViewSchema = z.strictObject({
  id: z.uuid(),
  campaignType: z.enum(CAMPAIGN_TYPES),
  discount: CampaignDiscountSchema.nullable(),
  startDate: z.iso.date().nullable(),
  endDate: z.iso.date().nullable(),
  weekdays: WeekdaysSchema,
});

export type CampaignView = z.infer<typeof CampaignViewSchema>;

/**
 * Resposta de `GET /api/v1/stores/:storeId/campaigns`.
 * Exemplo: CampaignListSchema.parse({ campaigns: [] })
 */
export const CampaignListSchema = z.strictObject({ campaigns: z.array(CampaignViewSchema) });

export type CampaignList = z.infer<typeof CampaignListSchema>;
