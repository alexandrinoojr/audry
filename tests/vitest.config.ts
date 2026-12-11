import { defineProject } from 'vitest/config';

// Testes do repositório (hooks, scripts e guardas transversais), fora dos pacotes.
export default defineProject({
  test: {
    name: 'repo',
    environment: 'node',
    include: ['**/*.test.ts'],
    testTimeout: 30_000,
  },
});
