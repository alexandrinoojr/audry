import { defineProject } from 'vitest/config';

export default defineProject({
  test: {
    name: '@audry/web',
    environment: 'jsdom',
    include: ['test/**/*.test.ts', 'test/**/*.test.tsx'],
  },
});
