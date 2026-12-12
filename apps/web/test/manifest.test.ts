// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { colorValues } from '@audry/brand-tokens/color-values';
import { describe, expect, it } from 'vitest';

// CONTA-01 (teste no iPhone com o app na tela de início, plan 01-16): manifesto, ícones e as
// ligações do index.html (UI-SPEC "Ativos de marca"). O service worker é da fase 6.
const WEB_DIR = join(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_DIR = join(WEB_DIR, 'public');
const PNG_SIGNATURE = '89504e470d0a1a0a';

type ManifestIcon = { src: string; sizes: string; type: string; purpose: string };
type Manifest = Record<string, unknown> & { icons: ManifestIcon[] };

function readWebFile(relativePath: string): string {
  return readFileSync(join(WEB_DIR, relativePath), 'utf8');
}

/**
 * Largura e altura do PNG lidas do cabeçalho IHDR (bytes 16 a 23, big-endian).
 * Exemplo: readPngSize(readFileSync('icon-192.png')) // { width: 192, height: 192 }
 */
function readPngSize(png: Buffer): { width: number; height: number } {
  if (png.subarray(0, 8).toString('hex') !== PNG_SIGNATURE) {
    throw new Error(`signature ${png.subarray(0, 8).toString('hex')}; expected a PNG file`);
  }
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

function pngSizeOf(publicPath: string): string {
  const { width, height } = readPngSize(readFileSync(join(PUBLIC_DIR, publicPath)));
  return `${width}x${height}`;
}

function colorsOutsideTheme(text: string): string[] {
  const theme = new Set(Object.values(colorValues).map((hex) => hex.toUpperCase()));
  const used = [...text.matchAll(/#[0-9a-f]{3,8}\b/gi)].map(([hex]) => hex.toUpperCase());
  expect(used.length).toBeGreaterThan(0);
  return used.filter((hex) => !theme.has(hex));
}

const manifest = JSON.parse(readWebFile('public/manifest.webmanifest')) as Manifest;
const indexHtml = readWebFile('index.html');

describe('manifest.webmanifest (CONTA-01)', () => {
  it('nome Audry, standalone, cores do tema, início e escopo na raiz, pt-BR', () => {
    expect(manifest).toMatchObject({
      name: 'Audry',
      short_name: 'Audry',
      lang: 'pt-BR',
      display: 'standalone',
      start_url: '/',
      scope: '/',
      theme_color: colorValues.brand,
      background_color: colorValues.background,
    });
  });

  it('ícones 192, 512 e maskable 512 com o tamanho lido do cabeçalho do PNG', () => {
    const icons = manifest.icons.map((icon) => [icon.src, icon.sizes, icon.purpose]);

    expect(icons).toEqual([
      ['/icons/icon-192.png', '192x192', 'any'],
      ['/icons/icon-512.png', '512x512', 'any'],
      ['/icons/icon-maskable-512.png', '512x512', 'maskable'],
    ]);
    for (const icon of manifest.icons) expect(pngSizeOf(icon.src)).toBe(icon.sizes);
  });

  it('apple-touch-icon tem 180x180', () => {
    expect(pngSizeOf('/icons/apple-touch-icon.png')).toBe('180x180');
  });
});

describe('index.html liga o manifesto e os ícones, sem inline', () => {
  it.each([
    '<link rel="manifest" href="/manifest.webmanifest" />',
    '<link rel="icon" type="image/svg+xml" href="/favicon.svg" />',
    '<link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-touch-icon.png" />',
    `<meta name="theme-color" content="${colorValues.brand}" />`,
    '<meta name="apple-mobile-web-app-capable" content="yes" />',
  ])('tem %s', (tag) => {
    expect(indexHtml).toContain(tag);
  });

  it('os arquivos ligados existem em public/', () => {
    for (const path of ['manifest.webmanifest', 'favicon.svg', 'icons/apple-touch-icon.png']) {
      expect(existsSync(join(PUBLIC_DIR, path))).toBe(true);
    }
  });

  it('nenhum script nem estilo inline (CSP sem unsafe-inline)', () => {
    const scripts = [...indexHtml.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];

    expect(
      scripts.every(([, attributes, body]) => /\bsrc=/.test(attributes ?? '') && body === ''),
    ).toBe(true);
    expect(indexHtml).not.toMatch(/<style\b|\bstyle=/);
  });
});

describe('fontes dos ícones usam só cores do tema café', () => {
  it.each(['brand/icon-source.html', 'brand/icon-maskable-source.html', 'public/favicon.svg'])(
    '%s',
    (path) => {
      expect(colorsOutsideTheme(readWebFile(path))).toEqual([]);
    },
  );
});
