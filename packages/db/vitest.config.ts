import { defineProject } from 'vitest/config';

// Testes unitários (entram no `pnpm test` da raiz, sem banco). Os de integração precisam do
// Postgres local e rodam só por `pnpm test:db` (vitest.integration.config.ts).
export default defineProject({
  test: {
    name: '@audry/db',
    environment: 'node',
    include: ['test/**/*.test.ts'],
    exclude: ['**/node_modules/**', '**/*.integration.test.ts'],
  },
});
