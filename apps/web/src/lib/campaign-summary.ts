import type { CampaignDiscount, CampaignView } from '@audry/contracts/campaign';
import { messages } from './messages';
import { formatCents } from './money-format';
import { toPercentLabel } from './percent-format';

// Semana do dono começa na segunda: "seg a sex", "sáb e dom" (0 = domingo fica por último).
const DISPLAY_WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;
const MIN_RUN_FOR_RANGE = 3;
// Data do calendário (AAAA-MM-DD) não tem fuso: formata em UTC para não andar um dia.
const DATE_FORMAT = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' });
const { promotionSummary } = messages;

/**
 * Título do cartão da promoção (UI-SPEC): "Cupom de R$ 10,00", "10% no cardápio", "Entrega grátis".
 * Exemplo: campaignTitle({ campaignType: 'coupon', discount: { kind: 'amount', amountCents: 1000 }, ... }) === 'Cupom de R$ 10,00'
 */
export function campaignTitle(campaign: Pick<CampaignView, 'campaignType' | 'discount'>): string {
  const value = discountLabel(campaign.discount);
  if (campaign.campaignType === 'coupon') return promotionSummary.couponOf(value);
  if (campaign.campaignType === 'item_discount') return promotionSummary.itemDiscountOf(value);
  if (campaign.campaignType === 'menu_percentage') return promotionSummary.menuPercentage(value);
  return promotionSummary.freeDelivery;
}

/**
 * Resumo de uma linha (UI-SPEC, "Resumo da promoção"), usado no diálogo de remoção:
 * "Cupom de R$ 10,00 · todos os dias", "Entrega grátis · seg a sex · até 31/12/2026".
 * Exemplo: describeCampaign(view) === '10% no cardápio · sáb e dom'
 */
export function describeCampaign(campaign: CampaignView): string {
  const period = periodLabel(campaign);
  const parts = [campaignTitle(campaign), describeWeekdays(campaign.weekdays)];
  return (period === null ? parts : [...parts, period]).join(' · ');
}

/**
 * Linha de detalhe do cartão: dias e período, com "Sem data definida" quando não há datas.
 * Exemplo: campaignDetail(view) === 'Seg a sex · até 31/12/2026'
 */
export function campaignDetail(campaign: CampaignView): string {
  const period = periodLabel(campaign) ?? promotionSummary.noDates;
  return capitalize(`${describeWeekdays(campaign.weekdays)} · ${period}`);
}

/**
 * Dias em texto curto: "todos os dias", "seg a sex", "sáb e dom", "seg, qua e sex".
 * Exemplo: describeWeekdays([1, 2, 3, 4, 5]) === 'seg a sex'
 */
export function describeWeekdays(weekdays: readonly number[]): string {
  const ordered = DISPLAY_WEEK_ORDER.filter((day) => weekdays.includes(day));
  if (ordered.length === DISPLAY_WEEK_ORDER.length) return promotionSummary.allDays;
  const names = ordered.map((day) => messages.weekdayShortNames[day] ?? '');
  if (isContiguousRun(ordered) && names.length >= MIN_RUN_FOR_RANGE) {
    return `${names[0]} a ${names[names.length - 1]}`;
  }
  return joinWithAnd(names);
}

/**
 * A promoção já terminou em `today` (fim hoje ou antes)? "Encerrar" some do cartão.
 * Exemplo: isCampaignEnded({ endDate: '2026-12-11' }, '2026-12-11') === true
 */
export function isCampaignEnded(campaign: Pick<CampaignView, 'endDate'>, today: string): boolean {
  return campaign.endDate !== null && campaign.endDate <= today;
}

function discountLabel(discount: CampaignDiscount | null): string {
  if (discount === null) return '';
  if (discount.kind === 'amount') return formatCents(discount.amountCents);
  return `${toPercentLabel(discount.rate)}%`;
}

function periodLabel(campaign: Pick<CampaignView, 'startDate' | 'endDate'>): string | null {
  const { startDate, endDate } = campaign;
  if (startDate !== null && endDate !== null) {
    return promotionSummary.between(formatDate(startDate), formatDate(endDate));
  }
  if (endDate !== null) return promotionSummary.until(formatDate(endDate));
  return startDate === null ? null : promotionSummary.from(formatDate(startDate));
}

function formatDate(isoDate: string): string {
  return DATE_FORMAT.format(new Date(`${isoDate}T00:00:00Z`));
}

function isContiguousRun(ordered: readonly number[]): boolean {
  const weekOrder: readonly number[] = DISPLAY_WEEK_ORDER;
  const positions = ordered.map((day) => weekOrder.indexOf(day));
  return positions.every(
    (position, index) => index === 0 || position === (positions[index - 1] ?? 0) + 1,
  );
}

function joinWithAnd(names: readonly string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
