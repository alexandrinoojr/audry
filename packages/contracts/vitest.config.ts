import { defineProject } from 'vitest/config';

export default defineProject({
  test: {
    name: '@audry/contracts',
    environment: 'node',
    include: ['test/**/*.test.ts'],
  },
});
