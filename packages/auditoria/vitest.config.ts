import { defineProject } from 'vitest/config';

// Regras de achado e cálculos puros: sem I/O, sem banco, só Node.
export default defineProject({
  test: {
    name: '@audry/auditoria',
    environment: 'node',
    include: ['test/**/*.test.ts'],
  },
});
