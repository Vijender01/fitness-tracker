-- Additive, idempotent: custom weekly workout programs.
-- New tables only; existing users/profiles/sessions/templates untouched.
CREATE TABLE IF NOT EXISTS "CustomProgram" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "name" TEXT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS "CustomProgramDay" (
  "id" TEXT PRIMARY KEY,
  "programId" TEXT NOT NULL REFERENCES "CustomProgram"("id") ON DELETE CASCADE,
  "weekday" INTEGER NOT NULL,
  "title" TEXT NOT NULL DEFAULT '',
  "isRest" BOOLEAN NOT NULL DEFAULT false,
  "exercises" JSONB NOT NULL DEFAULT '[]'::jsonb,
  UNIQUE ("programId", "weekday")
);
CREATE INDEX IF NOT EXISTS "CustomProgram_userId_idx" ON "CustomProgram" ("userId");
