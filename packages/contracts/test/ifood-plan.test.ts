import { describe, expect, it } from 'vitest';
import {
  CommissionRateSchema,
  IfoodPlanInputSchema,
  IfoodPlanViewSchema,
  IfoodReferencePlansSchema,
} from '../src/ifood-plan';

function failingPaths(input: unknown): string[] {
  const parsed = IfoodPlanInputSchema.safeParse(input);
  return parsed.success ? [] : parsed.error.issues.map((issue) => issue.path.join('.'));
}

describe('CommissionRateSchema (numeric(7,4), D-07)', () => {
  it.each(['0', '0.12', '0.1200', '0.2300', '1', '1.0000', '0.0001'])('aceita %s', (rate) => {
    expect(CommissionRateSchema.safeParse(rate).success).toBe(true);
  });

  it.each(['1.5', '-0.1', '0.12345', '23', '1.0001', '0,23', '', '.5'])('recusa %s', (rate) => {
    expect(CommissionRateSchema.safeParse(rate).success).toBe(false);
  });

  it('recusa número (a taxa trafega como texto decimal)', () => {
    expect(CommissionRateSchema.safeParse(0.23).success).toBe(false);
  });
});

describe('IfoodPlanInputSchema (T-01-42)', () => {
  const valid = { planType: 'delivery', commissionRate: '0.2300' };

  it('aceita plano sem data e com data AAAA-MM-DD', () => {
    expect(failingPaths(valid)).toEqual([]);
    expect(failingPaths({ ...valid, validFromDate: '2026-12-11' })).toEqual([]);
  });

  it('recusa plano fora da lista e data inválida', () => {
    expect(failingPaths({ ...valid, planType: 'premium' })).toEqual(['planType']);
    expect(failingPaths({ ...valid, validFromDate: '11/12/2026' })).toEqual(['validFromDate']);
    expect(failingPaths({ ...valid, validFromDate: '2026-02-30' })).toEqual(['validFromDate']);
  });

  it('recusa campo extra (storeId no corpo)', () => {
    expect(failingPaths({ ...valid, storeId: '33333333-3333-4333-8333-333333333333' })).toEqual([
      '',
    ]);
  });
});

describe('IfoodPlanViewSchema e IfoodReferencePlansSchema', () => {
  it('o plano vigente exige a data', () => {
    const view = { planType: 'basic', commissionRate: '0.1200', validFromDate: '2026-12-01' };

    expect(IfoodPlanViewSchema.safeParse(view).success).toBe(true);
    expect(IfoodPlanViewSchema.safeParse({ ...view, validFromDate: undefined }).success).toBe(
      false,
    );
  });

  it('a referência aceita lista parcial (plano sem referência não aparece)', () => {
    const partial = { plans: [{ planType: 'basic', commissionRate: '0.1200' }] };

    expect(IfoodReferencePlansSchema.safeParse(partial).success).toBe(true);
    expect(IfoodReferencePlansSchema.safeParse({ plans: [], sourceNote: 'x' }).success).toBe(false);
  });
});
