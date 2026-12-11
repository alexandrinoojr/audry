import { describe, expect, it } from 'vitest';
import { type IfoodPlanPeriod, selectEffectiveIfoodPlan } from '../src/effective-ifood-plan.ts';

const BASIC_FROM_JANUARY: IfoodPlanPeriod = {
  planType: 'basic',
  commissionRate: '0.1200',
  validFromDate: '2026-01-01',
};
const DELIVERY_FROM_JUNE: IfoodPlanPeriod = {
  planType: 'delivery',
  commissionRate: '0.2300',
  validFromDate: '2026-06-01',
};

describe('selectEffectiveIfoodPlan', () => {
  it('devolve null quando a loja não tem plano informado', () => {
    expect(selectEffectiveIfoodPlan([], '2026-03-15')).toBeNull();
  });

  it('devolve o único período que já começou', () => {
    expect(selectEffectiveIfoodPlan([BASIC_FROM_JANUARY], '2026-03-15')).toBe(BASIC_FROM_JANUARY);
  });

  it('escolhe o período mais recente que já começou, em qualquer ordem', () => {
    const periods = [DELIVERY_FROM_JUNE, BASIC_FROM_JANUARY];
    expect(selectEffectiveIfoodPlan(periods, '2026-07-10')).toBe(DELIVERY_FROM_JUNE);
  });

  it('vale o período que começa no próprio dia', () => {
    const periods = [BASIC_FROM_JANUARY, DELIVERY_FROM_JUNE];
    expect(selectEffectiveIfoodPlan(periods, '2026-06-01')).toBe(DELIVERY_FROM_JUNE);
  });

  it('ignora período que ainda não começou', () => {
    expect(selectEffectiveIfoodPlan([DELIVERY_FROM_JUNE], '2026-05-31')).toBeNull();
  });

  it('recusa data fora do formato com o valor recebido e o formato esperado', () => {
    expect(() => selectEffectiveIfoodPlan([BASIC_FROM_JANUARY], '15/03/2026')).toThrow(
      'onDate inválida: "15/03/2026"; esperado AAAA-MM-DD',
    );
  });

  it('recusa validFromDate que não existe no calendário', () => {
    const impossible = { ...BASIC_FROM_JANUARY, validFromDate: '2026-02-30' };
    expect(() => selectEffectiveIfoodPlan([impossible], '2026-03-15')).toThrow(
      'validFromDate inválida: "2026-02-30"',
    );
  });
});
