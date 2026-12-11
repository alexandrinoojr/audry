import { describe, expect, it } from 'vitest';
import { todayInSaoPaulo } from '../src/shared/time/sao-paulo-date';
import { FakeClock } from './fakes/fake-clock';

describe('todayInSaoPaulo', () => {
  it('às 01:30 UTC ainda é o dia anterior em São Paulo (-03:00)', () => {
    expect(todayInSaoPaulo(new FakeClock(Date.UTC(2026, 11, 12, 1, 30)))).toBe('2026-12-11');
  });

  it('às 03:00 UTC já é o mesmo dia em São Paulo', () => {
    expect(todayInSaoPaulo(new FakeClock(Date.UTC(2026, 11, 12, 3, 0)))).toBe('2026-12-12');
  });

  it('formata com zeros à esquerda (AAAA-MM-DD)', () => {
    expect(todayInSaoPaulo(new FakeClock(Date.UTC(2026, 0, 5, 15, 0)))).toBe('2026-01-05');
  });
});
