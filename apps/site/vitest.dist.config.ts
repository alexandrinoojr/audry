import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Confere o dist/ já gerado: rode `pnpm --filter @audry/site build` antes de `test:dist`.
// jsdom só fornece o DOMParser para ler o HTML gerado; nada da página é executado.
// No ambiente jsdom o import.meta.url do teste não é um file://, então o caminho do dist
// é resolvido aqui (Node) e chega ao teste pela variável SITE_DIST_INDEX.
export default defineConfig({
  test: {
    name: '@audry/site-dist',
    environment: 'jsdom',
    include: ['test-dist/**/*.test.ts'],
    env: {
      SITE_DIST_INDEX: fileURLToPath(new URL('./dist/index.html', import.meta.url)),
    },
  },
});
