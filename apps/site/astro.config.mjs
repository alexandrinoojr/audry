import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, passthroughImageService } from 'astro/config';
import { edgeFiles } from './integrations/edge-files.ts';
import { parseSiteBuildEnv } from './src/build-env.ts';

// Falha fechado: em dev/production sem PUBLIC_SITE_URL/PUBLIC_APP_URL https o build para aqui.
const buildEnv = parseSiteBuildEnv(process.env);

// CSP sem 'unsafe-inline' (SITE-04): CSS sempre em arquivo (inlineStylesheets 'never'),
// nada de data: inline (assetsInlineLimit 0) e sem prefetch/viewTransitions, que injetam script.
export default defineConfig({
  output: 'static',
  site: buildEnv.siteUrl,
  build: {
    inlineStylesheets: 'never',
  },
  // Páginas /ajuda (manual em Markdown): o realce de código gera style= inline e quebraria a
  // CSP; e as imagens dos artigos passam sem otimização, sem depender do sharp (nativo).
  markdown: {
    syntaxHighlight: false,
  },
  image: {
    service: passthroughImageService(),
  },
  vite: {
    plugins: [tailwindcss()],
    build: {
      assetsInlineLimit: 0,
    },
  },
  integrations: [sitemap(), edgeFiles(buildEnv)],
});
