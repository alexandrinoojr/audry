import { describe, expect, it } from 'vitest';
import { CampaignInputSchema, CampaignViewSchema, isDiscountAllowed } from '../src/campaign';

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const COUPON = {
  campaignType: 'coupon',
  discount: { kind: 'amount', amountCents: 1000 },
  weekdays: ALL_DAYS,
};

function issuePaths(input: unknown): string[] {
  const parsed = CampaignInputSchema.safeParse(input);
  return parsed.success ? [] : parsed.error.issues.map((issue) => issue.path.join('.'));
}

describe('CampaignInputSchema: regras por tipo (D-04)', () => {
  it.each([
    ['cupom em R$', COUPON],
    ['cupom em %', { ...COUPON, discount: { kind: 'rate', rate: '0.1' } }],
    [
      'desconto em item em %',
      { ...COUPON, campaignType: 'item_discount', discount: { kind: 'rate', rate: '0.15' } },
    ],
    ['entrega grátis sem valor', { ...COUPON, campaignType: 'free_delivery', discount: null }],
    [
      '% no cardápio em %',
      { ...COUPON, campaignType: 'menu_percentage', discount: { kind: 'rate', rate: '0.1000' } },
    ],
    ['com datas e fim = início', { ...COUPON, startDate: '2026-12-01', endDate: '2026-12-01' }],
  ])('aceita %s', (_label, input) => {
    expect(issuePaths(input)).toEqual([]);
  });

  it.each([
    ['entrega grátis com valor', { ...COUPON, campaignType: 'free_delivery' }, 'discount'],
    ['% no cardápio com R$', { ...COUPON, campaignType: 'menu_percentage' }, 'discount'],
    ['cupom sem valor', { ...COUPON, discount: null }, 'discount'],
    [
      'fim antes do início',
      { ...COUPON, startDate: '2026-12-10', endDate: '2026-12-01' },
      'endDate',
    ],
  ])('%s → erro em %s', (_label, input, path) => {
    expect(issuePaths(input)).toEqual([path]);
  });

  it.each([
    ['dias vazios', { ...COUPON, weekdays: [] }],
    ['domingo repetido', { ...COUPON, weekdays: [0, 0] }],
    ['8 dias com repetição', { ...COUPON, weekdays: [...ALL_DAYS, 1] }],
    ['dia fora de 0 a 6', { ...COUPON, weekdays: [7] }],
  ])('%s → erro em weekdays', (_label, input) => {
    expect(issuePaths(input)[0]).toMatch(/^weekdays/);
  });

  it.each([
    ['valor zero em R$', { kind: 'amount', amountCents: 0 }],
    ['centavos quebrados', { kind: 'amount', amountCents: 10.5 }],
    ['acima de R$ 99.999,99', { kind: 'amount', amountCents: 10_000_000 }],
    ['taxa zero', { kind: 'rate', rate: '0' }],
    ['taxa acima de 1', { kind: 'rate', rate: '1.5' }],
    ['taxa com 5 casas', { kind: 'rate', rate: '0.12345' }],
    ['taxa como número', { kind: 'rate', rate: 0.1 }],
  ])('%s → erro em discount', (_label, discount) => {
    expect(issuePaths({ ...COUPON, discount })[0]).toMatch(/^discount/);
  });

  it('campo extra no corpo e na união → recusado (strictObject)', () => {
    expect(CampaignInputSchema.safeParse({ ...COUPON, storeId: 'x' }).success).toBe(false);
    const discount = { kind: 'amount', amountCents: 1000, rate: '0.1' };
    expect(CampaignInputSchema.safeParse({ ...COUPON, discount }).success).toBe(false);
  });

  it('data fora do formato AAAA-MM-DD → erro', () => {
    expect(issuePaths({ ...COUPON, startDate: '01/12/2026' })).toEqual(['startDate']);
  });
});

describe('isDiscountAllowed', () => {
  it('segue a tabela do D-04', () => {
    const amount = { kind: 'amount', amountCents: 100 } as const;
    const rate = { kind: 'rate', rate: '0.1' } as const;

    expect(isDiscountAllowed('coupon', amount)).toBe(true);
    expect(isDiscountAllowed('item_discount', rate)).toBe(true);
    expect(isDiscountAllowed('free_delivery', null)).toBe(true);
    expect(isDiscountAllowed('free_delivery', rate)).toBe(false);
    expect(isDiscountAllowed('menu_percentage', amount)).toBe(false);
    expect(isDiscountAllowed('menu_percentage', null)).toBe(false);
  });
});

describe('CampaignViewSchema', () => {
  it('aceita datas null e exige o id UUID', () => {
    const view = {
      id: '44444444-4444-4444-8444-444444444444',
      campaignType: 'free_delivery',
      discount: null,
      startDate: null,
      endDate: '2026-12-31',
      weekdays: [1, 2, 3, 4, 5],
    };

    expect(CampaignViewSchema.safeParse(view).success).toBe(true);
    expect(CampaignViewSchema.safeParse({ ...view, id: 'x' }).success).toBe(false);
  });
});
