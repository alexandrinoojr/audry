import { webEnv } from './web-env';

// Lista fechada dos artigos do manual publicados no site (plan 01-10): chave → slug do arquivo.
const HELP_ARTICLE_SLUGS = {
  'primeiros-passos': '01-primeiros-passos',
  'plano-do-ifood': '02-plano-do-ifood',
  promocoes: '03-promocoes',
} as const;

export type HelpArticleKey = keyof typeof HELP_ARTICLE_SLUGS;

/**
 * URL do artigo do manual no site: origem do site + `/ajuda/` + slug.
 * Exemplo: helpArticleUrl('primeiros-passos') === 'http://localhost:4321/ajuda/01-primeiros-passos'
 */
export function helpArticleUrl(key: HelpArticleKey, siteUrl: string = webEnv.siteUrl): string {
  return `${siteUrl}/ajuda/${HELP_ARTICLE_SLUGS[key]}`;
}
