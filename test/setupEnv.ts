import 'dotenv/config';
import { testDatabaseUrl } from './testDatabaseUrl';

process.env.DATABASE_URL = testDatabaseUrl();
process.env.JWT_SECRET = 'e2e-secret-that-is-only-used-by-the-tests';
process.env.BETTER_AUTH_SECRET = 'e2e-better-auth-secret-only-for-tests';
