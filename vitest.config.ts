import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
  },
  projects: [
    {
      test: {
        name: 'web',
        include: ['web/src/**/*.test.ts', 'web/src/**/*.test.tsx'],
      },
    },
    {
      test: {
        name: 'api',
        include: ['api/src/**/*.test.ts'],
      },
    },
  ],
});
