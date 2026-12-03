export function testDatabaseUrl(): string {
  const url = new URL(process.env.TEST_DATABASE_URL ??
    'postgresql://flynext:flynext_test@127.0.0.1:5433/flynext_test');
  if (!['postgres:', 'postgresql:'].includes(url.protocol) ||
      url.hostname !== '127.0.0.1' || url.port !== '5433' ||
      url.pathname !== '/flynext_test' || url.search || url.hash) {
    throw new Error('TEST_DATABASE_URL debe apuntar a PostgreSQL en 127.0.0.1:5433/flynext_test.');
  }
  return url.href;
}
