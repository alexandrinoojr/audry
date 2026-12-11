import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { type ColorTokenName, colorValues } from '../src/color-values.ts';

const tokensCss = readFileSync(new URL('../src/tokens.css', import.meta.url), 'utf8');

function readCssColor(name: string): string | undefined {
  const match = new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})\\s*;`).exec(tokensCss);
  return match?.[1]?.toUpperCase();
}

// Luminância relativa do WCAG 2.1 (https://www.w3.org/TR/WCAG21/#dfn-relative-luminance).
function channelLuminance(channel: number): number {
  const srgb = channel / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string): number {
  const red = Number.parseInt(hex.slice(1, 3), 16);
  const green = Number.parseInt(hex.slice(3, 5), 16);
  const blue = Number.parseInt(hex.slice(5, 7), 16);
  return (
    0.2126 * channelLuminance(red) +
    0.7152 * channelLuminance(green) +
    0.0722 * channelLuminance(blue)
  );
}

function contrastRatio(foreground: ColorTokenName, background: ColorTokenName): number {
  const first = relativeLuminance(colorValues[foreground]);
  const second = relativeLuminance(colorValues[background]);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

describe('tokens do tema café', () => {
  it.each(Object.entries(colorValues))('--color-%s tem o mesmo valor no CSS (%s)', (name, hex) => {
    expect(readCssColor(name)).toBe(hex);
  });

  it('isola a cor de erro em --color-error-text e --color-error-border', () => {
    expect(tokensCss).toContain('--color-error-text:');
    expect(tokensCss).toContain('--color-error-border:');
  });

  it('zera os padrões do Tailwind antes de declarar os tokens', () => {
    for (const reset of ['--color-*: initial', '--spacing: initial', '--text-*: initial']) {
      expect(tokensCss).toContain(reset);
    }
  });

  it('a escala de espaçamento é a da skill frontend (base 4px)', () => {
    const steps = [...tokensCss.matchAll(/--spacing-(\d+):\s*([\d.]+)rem/g)].map((match) => [
      Number(match[1]),
      Number(match[2]) * 16,
    ]);
    const allowed = new Map([
      [0, 0],
      [1, 4],
      [2, 8],
      [3, 12],
      [4, 16],
      [6, 24],
      [8, 32],
      [11, 44],
      [12, 48],
      [16, 64],
      [24, 96],
    ]);
    for (const [step, pixels] of steps) {
      expect(allowed.get(step ?? -1)).toBe(pixels);
    }
    expect(steps).toHaveLength(allowed.size);
  });

  it.each([
    ['text', 'background'],
    ['link', 'background'],
    ['text-muted', 'surface'],
    ['error-text', 'surface'],
    ['surface', 'brand'],
    ['text-inverse', 'surface-inverse'],
    ['text-inverse-muted', 'surface-inverse'],
    ['feedback-money-text', 'feedback-money-bg'],
    ['feedback-loss-text', 'feedback-loss-bg'],
    ['feedback-warning-text', 'feedback-warning-bg'],
  ] as const)('%s sobre %s passa no AA (>= 4,5:1)', (foreground, background) => {
    expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(4.5);
  });
});
