import { defineConfig, devices } from '@playwright/test';

const PUERTO = Number(process.env.E2E_PORT ?? 3100);
const URL_BASE = `http://localhost:${PUERTO}`;

// Los E2E corren contra la API real: Playwright levanta el servidor con
// NODE_ENV=test (existen resetear y sembrar) y PGlite en memoria, sin Docker.
export default defineConfig({
  testDir: './tests/e2e',
  // Todos los tests comparten la misma base, así que van de a uno.
  workers: 1,
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    baseURL: URL_BASE,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm start',
    url: `${URL_BASE}/api/salud`,
    timeout: 60_000,
    // Siempre un servidor propio: nunca se resetea una base de desarrollo.
    reuseExistingServer: false,
    env: {
      NODE_ENV: 'test',
      PORT: String(PUERTO),
      DB_DRIVER: 'pglite',
      DB_USER: 'pglite',
      DB_PASSWORD: 'pglite',
      SESSION_SECRET: 'secreto-solo-para-los-e2e',
      BCRYPT_ROUNDS: '4',
    },
  },
});
