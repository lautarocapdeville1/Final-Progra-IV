import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts', 'tests/resolvers/**/*.test.ts', 'tests/integracion/**/*.test.ts'],
    env: {
      NODE_ENV: 'test',
      DB_DRIVER: 'pglite',
      DB_USER: 'pglite',
      DB_PASSWORD: 'pglite',
      SESSION_SECRET: 'secreto-solo-para-los-tests-de-vitest',
      BCRYPT_ROUNDS: '4',
    },
    testTimeout: 20000,
    hookTimeout: 30000,
  },
});
