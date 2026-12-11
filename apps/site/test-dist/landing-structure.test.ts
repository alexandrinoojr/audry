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

// Títulos exatos do UI-SPEC (A, "Seções, em ordem"), da dor (3) à chamada final (12).
const EXPECTED_SECTION_TITLES = [
  'Vendeu bastante e o dinheiro não bate?',
  'Como a Audry funciona',
  'Cada cobrança a mais, explicada em uma frase.',
  'Peça de volta em poucos toques.',
  'Onde a sua operação perde dinheiro, prato por prato e canal por canal.',
  'No seu celular, sem loja de aplicativos.',
  'Escolha seu plano',
  'Garantia Audry',
  'Perguntas frequentes',
  'Veja quanto o iFood pode estar devendo a você.',
];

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
    // Dono aprovou em 2026-12-11 uma descrição de 158 caracteres (plano 01-07, D-17); o teto
    // passou de 155 (UI-SPEC) para 160, ainda dentro do que os buscadores mostram.
    expect(description?.length ?? 0).toBeLessThanOrEqual(160);
    expect(page.querySelector('link[rel="canonical"]')?.getAttribute('href')).toMatch(/^https?:/);
    expect(page.querySelector('meta[property="og:image"]')?.getAttribute('content')).toMatch(
      /\/og\.png$/,
    );
  });

  it('tem os títulos de seção (h2) na ordem do UI-SPEC', () => {
    const titles = [...page.querySelectorAll('main h2')].map(visibleText);
    expect(titles).toEqual(EXPECTED_SECTION_TITLES);
  });

  it('a garantia vem logo antes das perguntas frequentes', () => {
    const sectionIds = [...page.querySelectorAll('main section[id]')].map((section) => section.id);
    expect(sectionIds.indexOf('garantia') + 1).toBe(sectionIds.indexOf('perguntas'));
  });

  it('o FAQ tem de 6 a 9 details nativos e começa pela senha do Portal', () => {
    const faqItems = page.querySelectorAll('#perguntas details');
    expect(faqItems.length).toBeGreaterThanOrEqual(6);
    // 9 itens: o dono aprovou em 2026-12-11 a pergunta de quem vende pouco pelo iFood (D-17).
    expect(faqItems.length).toBeLessThanOrEqual(9);
    const firstQuestion = faqItems[0]?.querySelector('summary');
    expect(firstQuestion && visibleText(firstQuestion)).toBe(
      'A Audry pede a senha do meu Portal do iFood?',
    );
  });

  it('todo exemplo desenhado é fictício, escondido do leitor de tela e com resumo sr-only', () => {
    const figures = [...page.querySelectorAll('main figure')];
    expect(figures.length).toBeGreaterThanOrEqual(4);
    for (const figure of figures) {
      expect(visibleText(figure.querySelector('figcaption') ?? figure)).toBe(
        'Exemplo com dados fictícios',
      );
      expect(figure.querySelector('[aria-hidden="true"]')).not.toBeNull();
      expect(figure.querySelector('.sr-only')?.textContent).toMatch(/Hamburgueria do Bairro/);
    }
  });

  it('mostra o valor achado do exemplo', () => {
    expect(visibleText(page.getElementById('achados') ?? page.body)).toContain('R$ 1.558');
  });

  it('mostra os preços dos planos vindos de site.ts', () => {
    const plansText = visibleText(page.getElementById('planos') ?? page.body);
    expect(plansText).toContain('R$ 0');
    expect(plansText).toContain('R$ 59');
    expect(plansText).toContain('R$ 99');
    expect(plansText).toContain('15 dias grátis, sem cartão');
  });
});
