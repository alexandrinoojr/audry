import { describe, expect, it } from 'vitest';
import { barWidthClass } from '../src/lib/bar-width.ts';

describe('barWidthClass', () => {
  it('arredonda para o quinto mais próximo', () => {
    expect(barWidthClass(124000, 205000)).toBe('w-3/5');
    expect(barWidthClass(88000, 205000)).toBe('w-2/5');
    expect(barWidthClass(205000, 205000)).toBe('w-full');
  });

  it('nunca some: valor muito pequeno ou zero vira 1/5', () => {
    expect(barWidthClass(0, 205000)).toBe('w-1/5');
    expect(barWidthClass(1, 205000)).toBe('w-1/5');
  });

  it('recusa máximo zero ou valor acima do máximo', () => {
    expect(() => barWidthClass(1, 0)).toThrow(/max=0/);
    expect(() => barWidthClass(300, 200)).toThrow(/value=300/);
  });
});
