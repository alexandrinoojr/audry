import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Teste estrutural do manual (definição de pronto, bloco 11). O título de cada artigo vem da
// tabela "Artigos obrigatórios" do bloco 11, que é a fonte da verdade; aqui só ficam os slugs
// já publicados. Ameaça T-01-35: nenhum dado pessoal real nem link para fora do app e do site.
const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const MANUAL_DIR = join(REPO_ROOT, 'docs', 'manual');
const BLOCK_11_PATH = join(REPO_ROOT, 'docs', 'funcionalidades', '11-manual-do-usuario.md');

const PUBLISHED_ARTICLE_SLUGS = [
  '01-primeiros-passos',
  '02-plano-do-ifood',
  '03-promocoes',
] as const;

// O domínio próprio do app e do site ainda não existe (D-12): só links relativos são aceitos.
// Quando o domínio chegar, os hosts do app e do site entram aqui, e nenhum outro.
const ALLOWED_LINK_HOSTS: ReadonlySet<string> = new Set<string>();
const FICTIONAL_EMAIL_DOMAIN = 'example.com';

const EMAIL_PATTERN = /[a-z0-9._%+-]+@([a-z0-9.-]+\.[a-z]{2,})/gi;
const CPF_PATTERN = /\b\d{3}\.?\d{3}\.?\d{3}-\d{2}\b/;
const CNPJ_PATTERN = /\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-\d{2}\b/;
const PHONE_PATTERN = /\(?\b\d{2}\)?\s?9?\d{4}-\d{4}\b/;
const LINK_TARGET_PATTERN = /\]\(([^)\s]+)[^)]*\)|(https?:\/\/[^\s)>]+)/g;
const IMAGE_PATTERN = /!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g;
const ABSOLUTE_URL_PATTERN = /^(?:[a-z][a-z0-9+.-]*:)?\/\//i;

// Prints do manual (plan 01-16): PNG de celular, 390 px de largura, até 300 KB, sempre em img/.
const IMAGE_DIR_PREFIX = 'img/';
const PRINT_WIDTH_PX = 390;
const MAX_IMAGE_BYTES = 300 * 1024;
const PNG_SIGNATURE = '89504e470d0a1a0a';

function readArticle(slug: string): string {
  return readFileSync(join(MANUAL_DIR, `${slug}.md`), 'utf8');
}

/** Lê a tabela do bloco 11: número do artigo → título exigido. */
function readRequiredTitles(): ReadonlyMap<number, string> {
  const rows = readFileSync(BLOCK_11_PATH, 'utf8').matchAll(/^\| (\d+) \| ([^|]+?) \| [^|]+\|$/gm);
  return new Map([...rows].map((row) => [Number(row[1]), (row[2] ?? '').trim()]));
}

function articleNumber(slug: string): number {
  return Number(slug.slice(0, 2));
}

function emailDomains(markdown: string): string[] {
  return [...markdown.matchAll(EMAIL_PATTERN)].map((match) => (match[1] ?? '').toLowerCase());
}

function linkTargets(markdown: string): string[] {
  return [...markdown.matchAll(LINK_TARGET_PATTERN)].map((match) => match[1] ?? match[2] ?? '');
}

function isAllowedLink(target: string): boolean {
  if (!ABSOLUTE_URL_PATTERN.test(target)) return true;
  const parsed = URL.parse(target.startsWith('//') ? `https:${target}` : target);
  return parsed !== null && ALLOWED_LINK_HOSTS.has(parsed.host);
}

interface ArticleImage {
  readonly altText: string;
  readonly path: string;
}

function articleImages(markdown: string): ArticleImage[] {
  return [...markdown.matchAll(IMAGE_PATTERN)].map((match) => ({
    altText: (match[1] ?? '').trim(),
    path: match[2] ?? '',
  }));
}

/**
 * Largura de um PNG lida do cabeçalho IHDR (bytes 16 a 19), ou null se não for PNG.
 * Exemplo: readPngWidth(readFileSync('docs/manual/img/01-entrar.png')) === 390
 */
function readPngWidth(bytes: Buffer): number | null {
  if (bytes.subarray(0, 8).toString('hex') !== PNG_SIGNATURE) return null;
  return bytes.readUInt32BE(16);
}

function lastNonEmptyLine(markdown: string): string {
  return markdown.trimEnd().split('\n').at(-1)?.trim() ?? '';
}

describe('manual do usuário: artigos publicados', () => {
  const requiredTitles = readRequiredTitles();

  it('a tabela do bloco 11 tem os 15 artigos obrigatórios', () => {
    expect(requiredTitles.size).toBe(15);
  });

  describe.each(PUBLISHED_ARTICLE_SLUGS)('%s', (slug) => {
    it('existe em docs/manual', () => {
      expect(existsSync(join(MANUAL_DIR, `${slug}.md`))).toBe(true);
    });

    it('está listado no README do manual com link relativo', () => {
      expect(readFileSync(join(MANUAL_DIR, 'README.md'), 'utf8')).toContain(`](./${slug}.md)`);
    });

    it('começa com "# " e o título exato do bloco 11', () => {
      const firstLine = readArticle(slug).split('\n')[0];
      expect(firstLine).toBe(`# ${requiredTitles.get(articleNumber(slug))}`);
    });

    it('tem passos numerados', () => {
      expect(readArticle(slug)).toMatch(/^1\. \S/m);
      expect(readArticle(slug)).toMatch(/^2\. \S/m);
    });

    it('termina com a data de atualização', () => {
      expect(lastNonEmptyLine(readArticle(slug))).toMatch(/^Atualizado em \d{2}\/\d{2}\/\d{4}$/);
    });

    it('só tem e-mails fictícios (example.com)', () => {
      for (const domain of emailDomains(readArticle(slug))) {
        expect(domain).toBe(FICTIONAL_EMAIL_DOMAIN);
      }
    });

    it('não tem CPF, CNPJ nem telefone', () => {
      const markdown = readArticle(slug);
      expect(markdown).not.toMatch(CPF_PATTERN);
      expect(markdown).not.toMatch(CNPJ_PATTERN);
      expect(markdown).not.toMatch(PHONE_PATTERN);
    });

    it('não tem link para domínio externo', () => {
      const externalLinks = linkTargets(readArticle(slug)).filter((t) => !isAllowedLink(t));
      expect(externalLinks).toEqual([]);
    });

    it('toda imagem tem texto alternativo e aponta para um arquivo que existe em img/', () => {
      for (const image of articleImages(readArticle(slug))) {
        expect(image.altText).not.toBe('');
        expect(image.path.startsWith(IMAGE_DIR_PREFIX), image.path).toBe(true);
        expect(existsSync(join(MANUAL_DIR, image.path)), image.path).toBe(true);
      }
    });

    it('tem pelo menos um print', () => {
      expect(articleImages(readArticle(slug)).length).toBeGreaterThan(0);
    });

    it('cada print é PNG de 390 px de largura e até 300 KB', () => {
      for (const image of articleImages(readArticle(slug))) {
        const imagePath = join(MANUAL_DIR, image.path);
        expect(statSync(imagePath).size, image.path).toBeLessThanOrEqual(MAX_IMAGE_BYTES);
        expect(readPngWidth(readFileSync(imagePath)), image.path).toBe(PRINT_WIDTH_PX);
      }
    });
  });
});

// Textos que as decisões do dono exigem em cada artigo (D-03, D-06, D-08, D-09, decisão 8).
const REQUIRED_SNIPPETS: Readonly<Record<string, readonly string[]>> = {
  '01-primeiros-passos': ['Portal do iFood', 'Entrar com Google', 'Código de 6 dígitos'],
  '02-plano-do-ifood': ['Não sei meu plano', 'Confira', 'Vale desde', 'Plano a confirmar'],
  '03-promocoes': ['Encerrar promoção', 'Remover promoção', 'Não ativei nenhuma promoção'],
};

describe('manual do usuário: textos obrigatórios', () => {
  it.each(Object.entries(REQUIRED_SNIPPETS))('%s tem os textos das telas', (slug, snippets) => {
    const markdown = readArticle(slug);
    for (const snippet of snippets) {
      expect(markdown).toContain(snippet);
    }
  });

  it('o artigo do plano não promete o envio do print (fase 2)', () => {
    expect(readArticle('02-plano-do-ifood')).not.toMatch(/\bprint\b|envie a imagem/i);
  });
});

describe('manual do usuário: guardas do próprio teste', () => {
  it('as expressões acusam dado pessoal real e aceitam o fictício', () => {
    expect('cpf 123.456.789-09').toMatch(CPF_PATTERN);
    expect('cnpj 12.345.678/0001-95').toMatch(CNPJ_PATTERN);
    expect('ligue (11) 91234-5678').toMatch(PHONE_PATTERN);
    expect('Atualizado em 11/12/2026').not.toMatch(PHONE_PATTERN);
    expect(emailDomains('dono@gmail.com e voce@example.com')).toEqual(['gmail.com', 'example.com']);
  });

  it('readPngWidth lê a largura do cabeçalho e recusa o que não é PNG', () => {
    const header = Buffer.alloc(24);
    Buffer.from(PNG_SIGNATURE, 'hex').copy(header);
    header.writeUInt32BE(390, 16);
    expect(readPngWidth(header)).toBe(390);
    expect(readPngWidth(Buffer.from('GIF89a-nao-e-png-0000000'))).toBeNull();
  });

  it('articleImages separa texto alternativo e caminho', () => {
    expect(articleImages('a ![Tela de entrada](img/01-entrar.png) b')).toEqual([
      { altText: 'Tela de entrada', path: 'img/01-entrar.png' },
    ]);
  });

  it('só links relativos passam enquanto não há domínio próprio', () => {
    expect(isAllowedLink('./02-plano-do-ifood.md')).toBe(true);
    expect(isAllowedLink('https://outro-site.example.org/x')).toBe(false);
    expect(linkTargets('[a](https://x.example.org) e https://y.example.org')).toHaveLength(2);
  });
});
