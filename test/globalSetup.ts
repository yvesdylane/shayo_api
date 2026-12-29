import 'dotenv/config';
import { execSync } from 'node:child_process';
import { Client } from 'pg';
import { testDatabaseUrl } from './testDatabaseUrl';

/** Brings the test database up to date and empties it. */
export default async function globalSetup() {
  const url = testDatabaseUrl();
  execSync('npx prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL: url },
    stdio: 'pipe',
  });

  const client = new Client({ connectionString: url });
  await client.connect();
  const { rows } = await client.query<{ name: string }>(
    `SELECT quote_ident(tablename) AS name FROM pg_tables
     WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`,
  );
  await client.query(
    `TRUNCATE ${rows.map((row) => row.name).join(', ')} RESTART IDENTITY CASCADE`,
  );
  // The files run side by side, and the first use of the settings creates them:
  // two first uses at the same time make one of them fail
  await client.query('INSERT INTO system_settings DEFAULT VALUES');
  await client.end();
}
