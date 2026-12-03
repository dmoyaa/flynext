const { execFileSync } = require('node:child_process');
const { resolve } = require('node:path');

module.exports = () => {
  const root = resolve(__dirname, '../..');
  const url = new URL(process.env.TEST_DATABASE_URL ??
    'postgresql://flynext:flynext_test@127.0.0.1:5433/flynext_test');
  if (!['postgres:', 'postgresql:'].includes(url.protocol) ||
      url.hostname !== '127.0.0.1' || url.port !== '5433' ||
      url.pathname !== '/flynext_test' || url.search || url.hash) {
    throw new Error('TEST_DATABASE_URL debe apuntar a PostgreSQL en 127.0.0.1:5433/flynext_test.');
  }

  Object.assign(process.env, {
    DATABASE_URL: url.href,
    JWT_SECRET: 'flynext-jest-local-signing-key',
    JWT_TTL: '1h',
    LOCK_TTL_SECONDS: '2',
    SWEEP_INTERVAL_MS: '100',
    MAX_SEATS_PER_SELECTION: '4',
    CORS_ORIGIN: 'http://localhost:4200',
  });
  const prisma = resolve(root, 'node_modules/prisma/build/index.js');
  for (const args of [['generate'], ['migrate', 'deploy']]) {
    execFileSync(process.execPath, [prisma, ...args], { cwd: root, stdio: 'inherit' });
  }
};
