import type { CampaignView } from '@audry/contracts/campaign';
import { describe, expect, it } from 'vitest';
import {
  campaignDetail,
  campaignTitle,
  describeCampaign,
  describeWeekdays,
  isCampaignEnded,
} from '../src/lib/campaign-summary';
import { centsToInput, formatCents, toCents } from '../src/lib/money-format';

function campaign(overrides: Partial<CampaignView> = {}): CampaignView {
  return {
    id: '44444444-4444-4444-8444-444444444444',
    campaignType: 'coupon',
    discount: { kind: 'amount', amountCents: 1000 },
    startDate: null,
    endDate: null,
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    ...overrides,
  };
}

const FREE_DELIVERY_WEEKDAYS = campaign({
  campaignType: 'free_delivery',
  discount: null,
  endDate: '2026-12-31',
  weekdays: [1, 2, 3, 4, 5],
});
const MENU_WEEKEND = campaign({
  campaignType: 'menu_percentage',
  discount: { kind: 'rate', rate: '0.1000' },
  weekdays: [0, 6],
});

describe('describeCampaign: os 3 exemplos do UI-SPEC', () => {
  it.each([
    [campaign(), 'Cupom de R$ 10,00 · todos os dias'],
    [FREE_DELIVERY_WEEKDAYS, 'Entrega grátis · seg a sex · até 31/12/2026'],
    [MENU_WEEKEND, '10% no cardápio · sáb e dom'],
  ])('%#: %s', (view, text) => {
    expect(describeCampaign(view)).toBe(text);
  });
});

describe('campaignDetail e campaignTitle', () => {
  it('sem datas mostra "Sem data definida" (UI Considerations, partial)', () => {
    expect(campaignDetail(campaign())).toBe('Todos os dias · Sem data definida');
  });

  it('com fim: "Seg a sex · até 31/12/2026"', () => {
    expect(campaignDetail(FREE_DELIVERY_WEEKDAYS)).toBe('Seg a sex · até 31/12/2026');
  });

  it('com início e fim, ou só início', () => {
    const both = campaign({ startDate: '2026-12-01', endDate: '2026-12-31' });
    const start = campaign({ startDate: '2026-12-01' });

    expect(campaignDetail(both)).toBe('Todos os dias · de 01/12/2026 até 31/12/2026');
    expect(campaignDetail(start)).toBe('Todos os dias · desde 01/12/2026');
  });

  it('títulos de desconto em item e cupom em %', () => {
    const item = campaign({
      campaignType: 'item_discount',
      discount: { kind: 'rate', rate: '0.125' },
    });
    const percentCoupon = campaign({ discount: { kind: 'rate', rate: '0.1' } });

    expect(campaignTitle(item)).toBe('Desconto em item de 12,5%');
    expect(campaignTitle(percentCoupon)).toBe('Cupom de 10%');
  });
});

describe('describeWeekdays', () => {
  it.each([
    [[0, 1, 2, 3, 4, 5, 6], 'todos os dias'],
    [[1, 2, 3, 4, 5], 'seg a sex'],
    [[0, 6], 'sáb e dom'],
    [[1, 3, 5], 'seg, qua e sex'],
    [[5, 6, 0], 'sex a dom'],
    [[2], 'ter'],
  ])('%j → %s', (days, text) => {
    expect(describeWeekdays(days)).toBe(text);
  });
});

describe('isCampaignEnded', () => {
  it('fim hoje ou antes é encerrada; sem fim ou fim depois, não', () => {
    expect(isCampaignEnded({ endDate: '2026-12-11' }, '2026-12-11')).toBe(true);
    expect(isCampaignEnded({ endDate: '2026-12-10' }, '2026-12-11')).toBe(true);
    expect(isCampaignEnded({ endDate: '2026-12-12' }, '2026-12-11')).toBe(false);
    expect(isCampaignEnded({ endDate: null }, '2026-12-11')).toBe(false);
  });
});

describe('money-format', () => {
  it('formata centavos em reais com espaço comum', () => {
    expect(formatCents(1000)).toBe('R$ 10,00');
    expect(formatCents(123456)).toBe('R$ 1.234,56');
  });

  it.each([
    ['10', 1000],
    ['10,5', 1050],
    ['9.90', 990],
    ['0', null],
    ['abc', null],
    ['100000', null],
    ['1,234', null],
  ])('toCents(%s) → %s', (text, cents) => {
    expect(toCents(text)).toBe(cents);
  });

  it('centsToInput volta o texto do campo', () => {
    expect(centsToInput(1050)).toBe('10,50');
    expect(centsToInput(1000)).toBe('10');
    expect(centsToInput(5)).toBe('0,05');
  });
});
