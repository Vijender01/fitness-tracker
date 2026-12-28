-- Login with Google: store the Google account id on the user.
-- Additive and idempotent; safe to run before deploying the code.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "googleId" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "User_googleId_key" ON "User" ("googleId");
