import { resolve } from 'node:path';
import { defineConfig } from '@playwright/test';
import { testDatabaseUrl } from './e2e/test-database';

const frontendUrl = 'http://127.0.0.1:4200';

export default defineConfig({
  testDir: './e2e',
  outputDir: './playwright-report/artifacts',
  workers: 1,
  timeout: 60_000,
  use: { browserName: 'chromium', baseURL: frontendUrl },
  webServer: [
    {
      cwd: resolve(__dirname, '../backend'),
      command: 'npx prisma generate && npx prisma migrate deploy && npm run build && node dist/main.js',
      url: 'http://127.0.0.1:3000/api/health',
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        DATABASE_URL: testDatabaseUrl(),
        JWT_SECRET: 'flynext-playwright-local-signing-key',
        JWT_TTL: '1h',
        LOCK_TTL_SECONDS: '60',
        MAX_SEATS_PER_SELECTION: '4',
        SWEEP_INTERVAL_MS: '100',
        CORS_ORIGIN: frontendUrl,
      },
    },
    {
      command: 'npm start -- --host 127.0.0.1 --port 4200',
      url: frontendUrl,
      reuseExistingServer: false,
      timeout: 120_000,
      env: { NG_CLI_ANALYTICS: 'false' },
    },
  ],
});
