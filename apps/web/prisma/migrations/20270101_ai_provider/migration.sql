-- Additive only: existing OpenRouter connections keep working untouched.
ALTER TABLE "AiConnection" ADD COLUMN IF NOT EXISTS "provider" TEXT NOT NULL DEFAULT 'openrouter';
ALTER TABLE "AiConnection" ADD COLUMN IF NOT EXISTS "baseUrl" TEXT;
