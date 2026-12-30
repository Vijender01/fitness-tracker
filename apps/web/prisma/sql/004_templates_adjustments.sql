-- Additive, idempotent: saved workout templates + per-exercise weight adjustments.
CREATE TABLE IF NOT EXISTS "WorkoutTemplate" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "title" TEXT NOT NULL,
  "exercises" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS "ExerciseAdjustment" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "exercise" TEXT NOT NULL,
  "factor" DOUBLE PRECISION NOT NULL DEFAULT 1,
  "reason" TEXT NOT NULL DEFAULT '',
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS "ExerciseAdjustment_userId_exercise_key" ON "ExerciseAdjustment"("userId", "exercise");
