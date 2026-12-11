import { defineProject } from 'vitest/config';

export default defineProject({
  test: {
    name: '@audry/web',
    environment: 'jsdom',
    setupFiles: ['./test/setup.ts'],
    include: ['test/**/*.test.ts', 'test/**/*.test.tsx'],
  },
});
