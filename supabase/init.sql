-- Paste into the Supabase SQL editor AFTER running `npx prisma migrate deploy` with MIGRATE_DATABASE_URL set.
-- Creates a public.users profile + user_wallet row whenever a new user signs up through Supabase Auth
-- (email/password or Google OAuth). Kept outside Prisma migrations because the local/shadow DB has no auth schema.
-- No FK from public.users to auth.users is added, so Prisma never detects schema drift.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  meta      jsonb := coalesce(NEW.raw_user_meta_data, '{}'::jsonb);
  base_name text  := coalesce(nullif(split_part(NEW.email, '@', 1), ''), 'user');
  candidate text  := base_name;
BEGIN
  WHILE EXISTS (SELECT 1 FROM public.users WHERE user_name = candidate) LOOP
    candidate := base_name || '_' || substr(md5(random()::text), 1, 4);
  END LOOP;

  INSERT INTO public.users (
    id, first_name, sur_name, email, user_name,
    is_verified, verified_at, image, created_at, updated_at
  )
  VALUES (
    NEW.id,
    nullif(meta ->> 'first_name', ''),
    nullif(meta ->> 'sur_name', ''),
    NEW.email,
    candidate,
    NEW.email_confirmed_at IS NOT NULL OR NEW.phone_confirmed_at IS NOT NULL,
    CASE
      WHEN NEW.email_confirmed_at IS NOT NULL OR NEW.phone_confirmed_at IS NOT NULL THEN NOW()
      ELSE NULL
    END,
    nullif(meta ->> 'avatar_url', ''),
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_wallet (user_id, current_point, lifetime_point)
  VALUES (NEW.id, 0, 0)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

REVOKE ALL ON FUNCTION public.handle_new_user() FROM anon, authenticated;