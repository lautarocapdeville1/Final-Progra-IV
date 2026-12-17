import { defineConfig } from 'vitest/config';

/**
 * Configuración de Vitest.
 *
 * `npm test` corre los tres niveles que no necesitan Docker:
 *   - tests/unit        funciones puras (validaciones, transiciones, roles…)
 *   - tests/resolvers   resolvers con server.executeOperation
 *   - tests/integracion POST /graphql por HTTP con Supertest
 *
 * La base de datos es PGlite (PostgreSQL compilado a WebAssembly) en memoria:
 * cada archivo de test arranca con su propia base vacía, sin contenedores.
 */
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
