-- Additive only: optional sex for physiology-aware defaults. Existing profiles stay null.
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "sex" TEXT;
