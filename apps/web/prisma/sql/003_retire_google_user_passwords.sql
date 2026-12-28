-- Run once AFTER deploying the secure Google linking fix. Accounts linked to Google
-- before the fix kept their old password, which may belong to someone else.
-- '!' is not a valid bcrypt hash, so no password matches it. Google login still works.
-- Also signs these users out once. Safe to re-run.
UPDATE "User" SET "passwordHash" = '!' WHERE "googleId" IS NOT NULL AND "passwordHash" <> '!';
