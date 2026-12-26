const REQUIRED = ['DATABASE_URL', 'JWT_SECRET', 'BETTER_AUTH_SECRET'] as const;
const SECRETS = ['JWT_SECRET', 'BETTER_AUTH_SECRET'] as const;
const MIN_SECRET_LENGTH = 32;

export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

/** Refuses to start with missing settings, or with weak secrets in production. */
export function validateEnv(): void {
  const missing = REQUIRED.filter((name) => !process.env[name]);
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(', ')}`);
  }

  if (!isProduction()) return;

  const weak = SECRETS.filter((name) => {
    const value = process.env[name]!;
    return value.length < MIN_SECRET_LENGTH || value.startsWith('change-me');
  });
  if (weak.length > 0) {
    throw new Error(
      `Set a random secret of at least ${MIN_SECRET_LENGTH} characters for: ${weak.join(', ')}`,
    );
  }
}
