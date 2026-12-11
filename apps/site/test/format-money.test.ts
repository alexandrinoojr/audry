import { describe, expect, it } from 'vitest';
import {
  formatReaisWithCents,
  formatSignedReais,
  formatWholeReais,
} from '../src/lib/format-money.ts';

// Intl usa espaço não separável depois de "R$"; normaliza para comparar.
function normalizeSpaces(text: string): string {
  return text.replaceAll('\u00a0', ' ');
}

describe('formatWholeReais', () => {
  it('formata centavos inteiros como reais sem centavos', () => {
    expect(normalizeSpaces(formatWholeReais(5900))).toBe('R$ 59');
    expect(normalizeSpaces(formatWholeReais(155800))).toBe('R$ 1.558');
  });

  it('recusa valor com centavos', () => {
    expect(() => formatWholeReais(5950)).toThrow(/5950/);
  });
});

describe('formatReaisWithCents', () => {
  it('formata com duas casas', () => {
    expect(normalizeSpaces(formatReaisWithCents(120))).toBe('R$ 1,20');
  });

  it('recusa valor fracionado', () => {
    expect(() => formatReaisWithCents(1.5)).toThrow(/1.5/);
  });
});

describe('formatSignedReais', () => {
  it('prefixa + no lucro e − (U+2212) na perda', () => {
    expect(normalizeSpaces(formatSignedReais(124000, formatWholeReais))).toBe('+ R$ 1.240');
    expect(normalizeSpaces(formatSignedReais(-120, formatReaisWithCents))).toBe('\u2212 R$ 1,20');
  });

  it('zero sai sem sinal', () => {
    expect(normalizeSpaces(formatSignedReais(0, formatWholeReais))).toBe('R$ 0');
  });
});
