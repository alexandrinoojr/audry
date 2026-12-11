import { describe, expect, it } from 'vitest';
import {
  type PlanValidityRequest,
  resolveValidFromDate,
} from '../src/modules/stores/domain/plan-validity';

const BASE: PlanValidityRequest = {
  existingCount: 1,
  storeCreatedDate: '2026-12-01',
  requested: undefined,
  today: '2026-12-11',
};

describe('resolveValidFromDate (D-09, decisão 5 do dono)', () => {
  it('primeiro plano vale desde o cadastro da loja, em qualquer dia e com qualquer data pedida', () => {
    expect(resolveValidFromDate({ ...BASE, existingCount: 0 })).toEqual({
      ok: true,
      validFromDate: '2026-12-01',
    });
    expect(resolveValidFromDate({ ...BASE, existingCount: 0, requested: '2026-12-05' })).toEqual({
      ok: true,
      validFromDate: '2026-12-01',
    });
  });

  it('mudança sem data vale desde hoje', () => {
    expect(resolveValidFromDate(BASE)).toEqual({ ok: true, validFromDate: '2026-12-11' });
  });

  it('mudança com data passada (até o cadastro) vale desde a data informada', () => {
    expect(resolveValidFromDate({ ...BASE, requested: '2026-12-01' })).toEqual({
      ok: true,
      validFromDate: '2026-12-01',
    });
    expect(resolveValidFromDate({ ...BASE, requested: '2026-12-11' })).toEqual({
      ok: true,
      validFromDate: '2026-12-11',
    });
  });

  it('data no futuro é recusada', () => {
    expect(resolveValidFromDate({ ...BASE, requested: '2026-12-12' })).toEqual({
      ok: false,
      reason: 'future_date',
    });
  });

  it('data antes do cadastro é recusada', () => {
    expect(resolveValidFromDate({ ...BASE, requested: '2026-11-30' })).toEqual({
      ok: false,
      reason: 'before_store_created',
    });
  });

  it('relógio do Worker ainda no dia anterior ao cadastro: sem data, vale desde o cadastro', () => {
    expect(resolveValidFromDate({ ...BASE, today: '2026-11-30' })).toEqual({
      ok: true,
      validFromDate: '2026-12-01',
    });
  });
});
