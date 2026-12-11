import { defineProject } from 'vitest/config';

// Testes de unidade do site (conteúdo, ambiente de build, arquivos de borda); entram no `pnpm test`.
// Os testes do HTML gerado ficam em test-dist/ e rodam só depois do build (vitest.dist.config.ts).
export default defineProject({
  test: {
    name: '@audry/site',
    environment: 'node',
    include: ['test/**/*.test.ts'],
  },
});
