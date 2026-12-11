import { readFileSync } from 'node:fs';
import { colorValues } from '@audry/brand-tokens/color-values';
import { describe, expect, it } from 'vitest';

// Imagem Open Graph (UI-SPEC "Ativos de marca", SITE-04): a fonte HTML só usa cores do tema
// café, nenhum texto abaixo de 30px, e o PNG versionado tem exatamente 1200x630.
const OG_CARD_HTML = readFileSync(new URL('../og/og-card.html', import.meta.url), 'utf8');
const OG_PNG = readFileSync(new URL('../public/og.png', import.meta.url));
const PNG_SIGNATURE = '89504e470d0a1a0a';
const MIN_FONT_PX = 30;

/** Largura e altura do PNG lidas do cabeçalho IHDR (bytes 16 a 23, big-endian). */
function readPngSize(png: Buffer): { width: number; height: number } {
  if (png.subarray(0, 8).toString('hex') !== PNG_SIGNATURE) {
    throw new Error(`Assinatura ${png.subarray(0, 8).toString('hex')}; esperado PNG.`);
  }
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

describe('og-card.html e og.png (SITE-04)', () => {
  it('toda cor hexadecimal do HTML existe em colorValues', () => {
    const themeColors = new Set(Object.values(colorValues).map((hex) => hex.toUpperCase()));
    const usedColors = [...OG_CARD_HTML.matchAll(/#[0-9a-f]{3,8}\b/gi)].map(([hex]) =>
      hex.toUpperCase(),
    );
    expect(usedColors.length).toBeGreaterThan(0);
    expect(usedColors.filter((hex) => !themeColors.has(hex))).toEqual([]);
  });

  it('nenhum texto com menos de 30px', () => {
    const sizes = [...OG_CARD_HTML.matchAll(/font-size:\s*(\d+)px/g)].map(([, px]) => Number(px));
    expect(sizes.length).toBeGreaterThan(0);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(MIN_FONT_PX);
  });

  it('traz o número R$ 1.558 e a frase do h1', () => {
    expect(OG_CARD_HTML).toContain('R$&nbsp;1.558');
    expect(OG_CARD_HTML).toContain('Descubra quanto o iFood ficou devendo à sua loja.');
  });

  it('og.png tem 1200x630', () => {
    expect(readPngSize(OG_PNG)).toEqual({ width: 1200, height: 630 });
  });
});
