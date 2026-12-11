import { describe, expect, it } from 'vitest';
import { toPercentLabel, toRateString } from '../src/lib/percent-format';

describe('toRateString (D-07: só formatação)', () => {
  it.each([
    ['12,5', '0.1250'],
    ['12.5', '0.1250'],
    ['23', '0.2300'],
    ['0', '0.0000'],
    ['0,75', '0.0075'],
    ['100', '1.0000'],
    [' 12 ', '0.1200'],
  ])('%s → %s', (percent, rate) => {
    expect(toRateString(percent)).toBe(rate);
  });

  it.each(['120', '100,01', '-1', 'doze', '', '12,345', '1.000,5'])('recusa %s', (percent) => {
    expect(toRateString(percent)).toBeNull();
  });
});

describe('toPercentLabel', () => {
  it.each([
    ['0.2300', '23'],
    ['0.1200', '12'],
    ['0.1250', '12,5'],
    ['0.0075', '0,75'],
    ['1.0000', '100'],
    ['0', '0'],
  ])('%s → %s', (rate, percent) => {
    expect(toPercentLabel(rate)).toBe(percent);
  });

  it('volta ao mesmo valor: toRateString(toPercentLabel(x)) === x', () => {
    expect(toRateString(toPercentLabel('0.1250'))).toBe('0.1250');
  });

  it('taxa fora do formato lança erro com o valor recebido', () => {
    expect(() => toPercentLabel('23%')).toThrow('"23%"');
  });
});
