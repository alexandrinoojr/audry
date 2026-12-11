import { describe, expect, it } from 'vitest';
import { sumCents } from '../src/lib/money-math.ts';

describe('sumCents', () => {
  it('soma centavos inteiros', () => {
    expect(sumCents([48700, 61200, 45900])).toBe(155800);
  });

  it('lista vazia soma zero', () => {
    expect(sumCents([])).toBe(0);
  });

  it('recusa valor que não é inteiro de centavos', () => {
    expect(() => sumCents([100, 0.5])).toThrow(/0.5/);
  });
});
