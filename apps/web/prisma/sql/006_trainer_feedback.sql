-- Additive, idempotent: trainer-feedback fields. Nullable columns only;
-- existing users/profiles/sessions are untouched and keep working as-is.
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "carbsG" INTEGER;
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "muscleMassKg" DOUBLE PRECISION;
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "bodyFatPct" DOUBLE PRECISION;
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "trainingIntensity" TEXT;
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "returningAfterBreak" BOOLEAN;
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "daysSinceLastWorkout" INTEGER;
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "jointPainToday" TEXT;
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "proteinFormula" JSONB;
ALTER TABLE "FoodLog" ADD COLUMN IF NOT EXISTS "carbsG" INTEGER;
