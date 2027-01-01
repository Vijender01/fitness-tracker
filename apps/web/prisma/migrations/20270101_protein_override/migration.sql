-- Additive only: optional user-applied protein target from the protein simulator. Existing profiles stay null (recommended target).
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "proteinOverrideG" INTEGER;
