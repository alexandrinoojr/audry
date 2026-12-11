import { defineConfig } from 'vitest/config';

// Vitest 5 não procura config em pastas-pai: rode sempre da raiz (`pnpm test`).
// Só entra no `projects` o pacote que já tem o próprio vitest.config.ts.
export default defineConfig({
  test: {
    projects: ['apps/*/vitest.config.ts', 'packages/*/vitest.config.ts', 'tests/vitest.config.ts'],
  },
});
