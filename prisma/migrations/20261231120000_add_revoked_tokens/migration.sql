-- Logging out refuses the token at once, instead of when it expires
ALTER TABLE "users" ADD COLUMN "revoked_tokens" TEXT[] DEFAULT ARRAY[]::TEXT[];
