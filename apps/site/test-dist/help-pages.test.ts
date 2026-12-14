import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// Confere as páginas /ajuda/SLUG que o build gerou a partir de docs/manual (bloco 11, regra 3).
// Rode antes: pnpm --filter @audry/site build. O dist e o docs/manual são achados a partir de
// SITE_DIST_INDEX (resolvido no vitest.dist.config.ts), porque no jsdom o import.meta.url não
// é um file://.
const DIST_DIR = dirname(process.env.SITE_DIST_INDEX ?? 'dist/index.html');
const MANUAL_DIR = resolve(DIST_DIR, '..', '..', '..', 'docs', 'manual');

// Os artigos que precisam estar no ar nesta fase; os demais NN-*.md também viram página.
const REQUIRED_ARTICLE_SLUGS = ['01-primeiros-passos', '02-plano-do-ifood', '03-promocoes'];

function publishedSlugs(): string[] {
  return readdirSync(MANUAL_DIR)
    .filter((name) => /^\d{2}-[a-z0-9-]+\.md$/.test(name))
    .map((name) => name.replace(/\.md$/, ''));
}

function articleTitle(slug: string): string {
  const firstLine = readFileSync(join(MANUAL_DIR, `${slug}.md`), 'utf8').split('\n')[0] ?? '';
  return firstLine.replace(/^# /, '').trim();
}

function loadHelpPage(slug: string): Document {
  const pagePath = join(DIST_DIR, 'ajuda', slug, 'index.html');
  if (!existsSync(pagePath)) {
    throw new Error(`${pagePath} não existe; rode pnpm --filter @audry/site build.`);
  }
  return new DOMParser().parseFromString(readFileSync(pagePath, 'utf8'), 'text/html');
}

function countMarkdownImages(slug: string): number {
  const markdown = readFileSync(join(MANUAL_DIR, `${slug}.md`), 'utf8');
  return [...markdown.matchAll(/!\[[^\]]*\]\([^)\s]+\)/g)].length;
}

/**
 * Caminho no dist do `src` de uma imagem da página (absoluto do site, sem query).
 * Exemplo: distAssetPath('/_astro/01-entrar.abc123.png') → dist/_astro/01-entrar.abc123.png
 */
function distAssetPath(src: string): string {
  if (!src.startsWith('/')) throw new Error(`src de imagem fora do site: "${src}", esperado /...`);
  return join(DIST_DIR, src.split('?')[0] ?? '');
}

function visibleText(node: Element): string {
  return (node.textContent ?? '').replace(/\s+/g, ' ').trim();
}

describe('páginas de ajuda geradas (dist/ajuda)', () => {
  it('os artigos obrigatórios da fase estão em docs/manual', () => {
    expect(publishedSlugs()).toEqual(expect.arrayContaining(REQUIRED_ARTICLE_SLUGS));
  });

  describe.each(publishedSlugs())('/ajuda/%s', (slug) => {
    it('tem lang pt-BR e um único h1 com o título do artigo', () => {
      const page = loadHelpPage(slug);
      expect(page.documentElement.getAttribute('lang')).toBe('pt-BR');
      const headings = [...page.querySelectorAll('h1')].map(visibleText);
      expect(headings).toEqual([articleTitle(slug)]);
    });

    it('tem canonical do próprio artigo e descrição', () => {
      const page = loadHelpPage(slug);
      const canonical = page.querySelector('link[rel="canonical"]')?.getAttribute('href');
      expect(canonical).toMatch(new RegExp(`^https?://[^/]+/ajuda/${slug}/?$`));
      const description = page.querySelector('meta[name="description"]')?.getAttribute('content');
      expect(description?.length ?? 0).toBeGreaterThan(0);
      expect(description?.length ?? 0).toBeLessThanOrEqual(155);
    });

    it('cada print do artigo vira <img> com alt e o arquivo existe no dist', () => {
      const markdownImages = countMarkdownImages(slug);
      const images = [...loadHelpPage(slug).querySelectorAll('main img, article img')];
      expect(images).toHaveLength(markdownImages);
      for (const image of images) {
        expect(image.getAttribute('alt')?.trim() ?? '').not.toBe('');
        expect(existsSync(distAssetPath(image.getAttribute('src') ?? '')), image.outerHTML).toBe(
          true,
        );
      }
    });

    it('o cabeçalho tem o "Entrar" para /entrar do app', () => {
      const signIn = [...loadHelpPage(slug).querySelectorAll('header a')].find(
        (link) => visibleText(link) === 'Entrar',
      );
      expect(signIn?.getAttribute('href')).toMatch(/\/entrar$/);
    });

    it('as âncoras do cabeçalho voltam para as seções da landing', () => {
      const anchors = [...loadHelpPage(slug).querySelectorAll('header nav a')].map((link) =>
        link.getAttribute('href'),
      );
      expect(anchors.length).toBeGreaterThan(0);
      for (const href of anchors) {
        expect(href).toMatch(/^\/#[a-z-]+$/);
      }
    });
  });
});
