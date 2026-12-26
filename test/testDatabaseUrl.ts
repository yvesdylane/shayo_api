/** The tests empty their database, so it must be one made for tests. */
export function testDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error('Set TEST_DATABASE_URL to run the e2e tests');
  if (!new URL(url).pathname.endsWith('_test')) {
    throw new Error('The name of the test database must end with _test');
  }
  return url;
}
