import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// `pnpm test:db` (da raiz): só os testes de integração contra o Postgres local (supabase start).
// O globalSetup falha cedo com "Banco local fora do ar: rode pnpm db:start" se a porta não responde.
// Arquivos em série: todos usam o mesmo banco e alguns testes fazem COMMIT de verdade.
export default defineConfig({
  test: {
    name: '@audry/db:integration',
    root: fileURLToPath(new URL('.', import.meta.url)),
    environment: 'node',
    include: ['test/**/*.integration.test.ts'],
    globalSetup: ['test/helpers/require-database.ts'],
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
