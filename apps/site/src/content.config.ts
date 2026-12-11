import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { articleSlugFromPath } from './lib/manual-article.ts';

// Coleção do manual do usuário (bloco 11): os artigos moram em docs/manual, na raiz do
// repositório, e viram /ajuda/SLUG. Só entram os NN-*.md (o README fica de fora). O artigo não
// tem frontmatter: o título sai do primeiro "#" na página (readArticleTitle), por isso o schema
// é um objeto vazio e estrito, que recusa frontmatter inesperado.
const manual = defineCollection({
  loader: glob({
    base: '../../docs/manual',
    pattern: '[0-9][0-9]-*.md',
    generateId: ({ entry }) => articleSlugFromPath(entry),
  }),
  schema: z.strictObject({}),
});

export const collections = { manual };
