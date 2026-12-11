import { defineProject } from 'vitest/config';

export default defineProject({
  test: {
    name: '@audry/api',
    environment: 'node',
    include: ['test/**/*.test.ts'],
  },
});
