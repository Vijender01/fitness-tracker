-- Run BEFORE deploying email verification: the new code reads these columns, so
-- every login fails without them. Additive and safe to re-run.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "emailVerifiedAt" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "lastEmailAt" TIMESTAMP(3);
-- Accounts already linked to Google have a proven email, but may still carry a
-- password set by whoever signed up first. Retire it ('!' matches no password; they
-- can set a new one with "Forgot password") and mark the email verified.
UPDATE "User" SET "passwordHash" = '!', "emailVerifiedAt" = CURRENT_TIMESTAMP
  WHERE "googleId" IS NOT NULL AND "emailVerifiedAt" IS NULL;
