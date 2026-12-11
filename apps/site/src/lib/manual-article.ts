/**
 * Leitura dos artigos do manual (`docs/manual/NN-*.md`) para as páginas `/ajuda/SLUG`.
 * O artigo não tem frontmatter: o título é o primeiro `# ` e a descrição de SEO é o primeiro
 * parágrafo (bloco 11). O slug é o nome do arquivo sem extensão, igual ao `help-articles.ts`
 * do app, que monta `VITE_SITE_URL + /ajuda/ + slug`.
 *
 * @example
 * readArticleTitle('# Primeiros passos\n\nTexto.'); // 'Primeiros passos'
 */
const MAX_DESCRIPTION_LENGTH = 155;
const ARTICLE_FILE_PATTERN = /^(\d{2}-[a-z0-9-]+)\.md$/;
// Título, citação, imagem, item de lista numerada ou com marcador não servem de descrição.
const NON_PARAGRAPH_START = /^(?:#|>|!\[|\d+\.\s|[*-]\s)/;

export function readArticleTitle(markdown: string): string {
  const titleLine = markdown.split('\n').find((line) => line.startsWith('# '));
  if (titleLine === undefined) {
    throw new Error(
      `Artigo do manual sem título: esperado uma linha "# Título", veio "${markdown.slice(0, 40)}".`,
    );
  }
  return titleLine.slice(2).trim();
}

/**
 * Primeiro parágrafo depois do título, sem marcação Markdown, cortado em 155 caracteres.
 *
 * @example
 * readArticleDescription('# T\n\nVocê entra **sem senha**.'); // 'Você entra sem senha.'
 */
export function readArticleDescription(markdown: string): string {
  const paragraph = markdown
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .find((block) => block !== '' && !NON_PARAGRAPH_START.test(block));
  if (paragraph === undefined) {
    throw new Error('Artigo do manual sem parágrafo de abertura depois do título.');
  }
  return truncateText(stripInlineMarkdown(paragraph), MAX_DESCRIPTION_LENGTH);
}

/**
 * Slug do artigo a partir do caminho do arquivo dentro de `docs/manual`.
 *
 * @example
 * articleSlugFromPath('01-primeiros-passos.md'); // '01-primeiros-passos'
 */
export function articleSlugFromPath(entryPath: string): string {
  const match = ARTICLE_FILE_PATTERN.exec(entryPath);
  if (match?.[1] === undefined) {
    throw new Error(
      `Arquivo do manual fora do padrão: "${entryPath}". Esperado NN-nome-em-minusculas.md.`,
    );
  }
  return match[1];
}

function stripInlineMarkdown(text: string): string {
  return text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength - 1);
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}
