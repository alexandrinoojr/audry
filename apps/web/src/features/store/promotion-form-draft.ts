import {
  type CampaignDiscount,
  type CampaignInput,
  CampaignInputSchema,
  type CampaignType,
  type CampaignView,
  WEEKDAYS,
} from '@audry/contracts/campaign';
import { messages } from '../../lib/messages';
import { centsToInput, toCents } from '../../lib/money-format';
import { toPercentLabel, toRateString } from '../../lib/percent-format';

/** Campos do formulário de promoção, na ordem da tela (decide qual recebe o foco primeiro). */
export const PROMOTION_FORM_FIELDS = [
  'campaignType',
  'value',
  'startDate',
  'endDate',
  'weekdays',
] as const;

export type PromotionFormField = (typeof PROMOTION_FORM_FIELDS)[number];

export type PromotionFormErrors = Partial<Record<PromotionFormField, string>>;

/** Forma do valor: em reais ou em porcentagem. */
export type DiscountKind = CampaignDiscount['kind'];

/**
 * O que o dono preencheu. `value` é o texto do campo ("10,50" em R$ ou "12,5" em %); datas
 * `AAAA-MM-DD` ou vazias; `weekdays` de 0 (domingo) a 6.
 */
export interface PromotionDraft {
  readonly campaignType: CampaignType | null;
  readonly valueKind: DiscountKind;
  readonly value: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly weekdays: readonly number[];
}

export type PromotionDraftValidation =
  | { readonly input: CampaignInput; readonly errors: PromotionFormErrors }
  | { readonly input: null; readonly errors: PromotionFormErrors };

// Padrões do UI-SPEC: R$ no cupom, % no item e no cardápio; entrega grátis não tem valor.
const DEFAULT_KIND: Readonly<Record<CampaignType, DiscountKind | null>> = {
  coupon: 'amount',
  item_discount: 'rate',
  free_delivery: null,
  menu_percentage: 'rate',
};

// Caminho do `fields` do 422 da API → campo da tela.
const SERVER_FIELD_TO_FORM: Readonly<Record<string, PromotionFormField>> = {
  campaignType: 'campaignType',
  discount: 'value',
  startDate: 'startDate',
  endDate: 'endDate',
  weekdays: 'weekdays',
};

const FIELD_MESSAGES: Readonly<Record<PromotionFormField, string>> = {
  campaignType: messages.promotionErrors.type,
  value: messages.promotionErrors.value,
  startDate: messages.promotionErrors.startDate,
  endDate: messages.promotionErrors.endDate,
  weekdays: messages.promotionErrors.weekdays,
};

/** O tipo tem valor? Exemplo: hasDiscountValue('free_delivery') === false */
export function hasDiscountValue(type: CampaignType | null): boolean {
  return type !== null && DEFAULT_KIND[type] !== null;
}

/** O tipo deixa escolher R$ ou %? Só Cupom e Desconto em item (UI-SPEC). */
export function allowsAmount(type: CampaignType | null): boolean {
  return type === 'coupon' || type === 'item_discount';
}

/**
 * Rascunho inicial: a promoção salva (Editar) ou vazio com os 7 dias marcados.
 * Exemplo: draftFromCampaign(null).weekdays.length === 7
 */
export function draftFromCampaign(campaign: CampaignView | null): PromotionDraft {
  if (campaign === null) return EMPTY_DRAFT;
  const { discount } = campaign;
  return {
    campaignType: campaign.campaignType,
    valueKind: discount?.kind ?? 'amount',
    value: discountToInput(discount),
    startDate: campaign.startDate ?? '',
    endDate: campaign.endDate ?? '',
    weekdays: campaign.weekdays,
  };
}

/**
 * Trocar o tipo volta a forma do valor ao padrão do tipo e limpa o valor.
 * Exemplo: chooseCampaignType(draft, 'menu_percentage').valueKind === 'rate'
 */
export function chooseCampaignType(draft: PromotionDraft, type: CampaignType): PromotionDraft {
  return { ...draft, campaignType: type, valueKind: DEFAULT_KIND[type] ?? 'amount', value: '' };
}

/**
 * Valida o envio na ordem da tela; o corpo final passa pelo MESMO schema da rota da API.
 * Exemplo: validatePromotionDraft(EMPTY_DRAFT).errors.campaignType === messages.promotionErrors.type
 */
export function validatePromotionDraft(draft: PromotionDraft): PromotionDraftValidation {
  const errors = draftErrors(draft);
  if (firstInvalidPromotionField(errors) !== null) return { input: null, errors };
  const parsed = CampaignInputSchema.safeParse(toInput(draft));
  if (!parsed.success) return { input: null, errors: schemaErrors(parsed.error.issues) };
  return { input: parsed.data, errors: {} };
}

/**
 * Erros de campo do 422 da API (`fields`), na frase da tela. Caminho desconhecido é ignorado.
 * Exemplo: promotionErrorsFromFieldPaths(['discount.amountCents']).value === messages.promotionErrors.value
 */
export function promotionErrorsFromFieldPaths(paths: readonly string[]): PromotionFormErrors {
  const errors: PromotionFormErrors = {};
  for (const path of paths) {
    const field = SERVER_FIELD_TO_FORM[path.split('.')[0] ?? ''];
    if (field !== undefined) errors[field] = FIELD_MESSAGES[field];
  }
  return errors;
}

/** Primeiro campo com erro, na ordem da tela, ou null. */
export function firstInvalidPromotionField(errors: PromotionFormErrors): PromotionFormField | null {
  return PROMOTION_FORM_FIELDS.find((field) => errors[field] !== undefined) ?? null;
}

/** Rascunho de uma promoção nova: nada escolhido e os 7 dias marcados (UI-SPEC). */
export const EMPTY_DRAFT: PromotionDraft = {
  campaignType: null,
  valueKind: 'amount',
  value: '',
  startDate: '',
  endDate: '',
  weekdays: WEEKDAYS,
};

function discountToInput(discount: CampaignDiscount | null): string {
  if (discount === null) return '';
  return discount.kind === 'amount'
    ? centsToInput(discount.amountCents)
    : toPercentLabel(discount.rate);
}

function draftErrors(draft: PromotionDraft): PromotionFormErrors {
  const errors: PromotionFormErrors = {};
  if (draft.campaignType === null) errors.campaignType = FIELD_MESSAGES.campaignType;
  if (hasDiscountValue(draft.campaignType) && toDiscount(draft) === null) {
    errors.value = FIELD_MESSAGES.value;
  }
  if (isEndBeforeStart(draft)) errors.endDate = FIELD_MESSAGES.endDate;
  if (draft.weekdays.length === 0) errors.weekdays = FIELD_MESSAGES.weekdays;
  return errors;
}

function isEndBeforeStart(draft: PromotionDraft): boolean {
  return draft.startDate !== '' && draft.endDate !== '' && draft.endDate < draft.startDate;
}

// Valor vazio, fora da faixa ou zero → null (o tipo exige um valor maior que zero).
function toDiscount(draft: PromotionDraft): CampaignDiscount | null {
  if (draft.valueKind === 'amount') {
    const amountCents = toCents(draft.value);
    return amountCents === null ? null : { kind: 'amount', amountCents };
  }
  const rate = toRateString(draft.value);
  return rate === null || Number(rate) === 0 ? null : { kind: 'rate', rate };
}

function toInput(draft: PromotionDraft): Record<string, unknown> {
  const input: Record<string, unknown> = {
    campaignType: draft.campaignType,
    discount: hasDiscountValue(draft.campaignType) ? toDiscount(draft) : null,
    weekdays: [...draft.weekdays],
  };
  if (draft.startDate !== '') input.startDate = draft.startDate;
  if (draft.endDate !== '') input.endDate = draft.endDate;
  return input;
}

function schemaErrors(issues: readonly { readonly path: PropertyKey[] }[]): PromotionFormErrors {
  return promotionErrorsFromFieldPaths(issues.map((issue) => issue.path.map(String).join('.')));
}
