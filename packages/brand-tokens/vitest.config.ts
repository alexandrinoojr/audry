import { defineProject } from 'vitest/config';

export default defineProject({
  test: {
    name: '@audry/brand-tokens',
    environment: 'node',
    include: ['test/**/*.test.ts'],
  },
});
