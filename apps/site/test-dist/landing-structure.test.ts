import { existsSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';

// Confere o HTML que o build gerou (SITE-01, SITE-03, SITE-04). Rode antes:
// pnpm --filter @audry/site build
const DIST_INDEX = process.env.SITE_DIST_INDEX ?? 'dist/index.html';

function loadBuiltLanding(): Document {
  if (!existsSync(DIST_INDEX)) {
    throw new Error(
      `dist/index.html não existe em ${DIST_INDEX}; rode pnpm --filter @audry/site build.`,
    );
  }
  return new DOMParser().parseFromString(readFileSync(DIST_INDEX, 'utf8'), 'text/html');
}

// Intl usa espaço não separável depois de "R$"; o teste compara texto com espaço comum.
function visibleText(node: Element): string {
  return (node.textContent ?? '').replaceAll('\u00a0', ' ').replace(/\s+/g, ' ').trim();
}

describe('landing gerada (dist/index.html)', () => {
  let page: Document;

  beforeAll(() => {
    page = loadBuiltLanding();
  });

  it('tem lang pt-BR e um único h1', () => {
    expect(page.documentElement.getAttribute('lang')).toBe('pt-BR');
    expect(page.querySelectorAll('h1')).toHaveLength(1);
  });

  it('o primeiro link da página pula para o conteúdo principal', () => {
    const firstLink = page.querySelector('body a');
    expect(firstLink?.getAttribute('href')).toBe('#conteudo');
    expect(page.getElementById('conteudo')?.tagName).toBe('MAIN');
  });

  it('o Entrar do cabeçalho é um link simples para /entrar do app', () => {
    const signIn = [...page.querySelectorAll('header a')].find(
      (link) => visibleText(link) === 'Entrar',
    );
    expect(signIn?.getAttribute('href')).toMatch(/\/entrar$/);
  });

  it('título até 60 caracteres, descrição, canonical e og:image', () => {
    expect(page.title.length).toBeGreaterThan(0);
    expect(page.title.length).toBeLessThanOrEqual(60);
    const description = page.querySelector('meta[name="description"]')?.getAttribute('content');
    expect(description?.length ?? 0).toBeLessThanOrEqual(155);
    expect(page.querySelector('link[rel="canonical"]')?.getAttribute('href')).toMatch(/^https?:/);
    expect(page.querySelector('meta[property="og:image"]')?.getAttribute('content')).toMatch(
      /\/og\.png$/,
    );
  });

  it('mostra os preços dos planos vindos de site.ts', () => {
    const plansText = visibleText(page.getElementById('planos') ?? page.body);
    expect(plansText).toContain('R$ 0');
    expect(plansText).toContain('R$ 59');
    expect(plansText).toContain('R$ 99');
    expect(plansText).toContain('15 dias grátis, sem cartão');
  });
});
