# FitTrack 💪

Personalised workout, food and water tracker.

- Signup/login (email + password, JWT cookie)
- Onboarding: age, height, weight, goal, diet, experience, gym days, workout & meal times
- Generated workout split + Indian home-food plan with calorie/protein/water targets
- Guided workout mode: tap ▶ Start Workout — it tells you the exercise, set and target reps (weight prefilled from your last session/PR), you log the set, rest countdown runs automatically (+30s/skip), then it moves to the next set until the finish summary
- Food + water daily log vs targets, weight trend, recent workouts and PRs

## Stack (free tier)
- `apps/web` — Next.js (frontend + API route handlers, Nest-style server modules in `src/server`)
- `apps/api` — NestJS skeleton for phase-2 dedicated hosting (Nest is a long-running
  server; on Vercel serverless the MVP API runs in Next.js route handlers instead)
- Neon Postgres (free) + Prisma ORM
- Weight recommendation: average of your last 3 working sets for the exercise,
  adjusted by reps vs target range (+2.5 kg upper / +5 kg lower compounds at top
  of range, -2.5 kg below range), rounded to 2.5 kg, basis shown in guided mode.
- AI coach: post-workout insight + weekly review. Default free LLM is Google
  Gemini free tier (OpenAI-compatible endpoint
  `https://generativelanguage.googleapis.com/v1beta/openai/`, model
  `gemini-3.5-flash-lite`). Get a free key at https://aistudio.google.com/apikey and
  set `AI_API_KEY` in Vercel env vars (optional `AI_BASE_URL`, `AI_MODEL`).
  Groq alternative: `AI_BASE_URL=https://api.groq.com/openai/v1`,
  `AI_MODEL=llama-3.3-70b-versatile`. Without a key, rule-based insights are used
  and the dashboard shows "rule-based fallback".
- Vector memory: pgvector (`embedding_vec vector(384)`) on Neon + JSON mirror.
  Workout and food-day summaries are embedded and stored after each save;
  similar past sessions are retrieved for insights. Embeddings use Hugging Face
  `all-MiniLM-L6-v2` when `HF_API_KEY` is set, otherwise a local deterministic
  hashing fallback (labelled `local-hash-fallback`).

## Users' own AI accounts
Settings → **Connect with OpenRouter** lets each user run the AI features on Claude,
GPT or Gemini, billed to their own OpenRouter credits (not a ChatGPT/Claude/Gemini
subscription). Keys are stored encrypted. Users who connect nothing use `AI_API_KEY`.
Requires `AI_KEY_SECRET` (32+ random characters) and the `AiConnection` table. On an
existing database, run this from `apps/web` **before** deploying:

    npx prisma db execute --schema prisma/schema.prisma --file prisma/sql/001_ai_connection.sql

## Login with Google (optional)
The "Continue with Google" button appears only when `GOOGLE_CLIENT_ID` and
`GOOGLE_CLIENT_SECRET` are set; without them, email/password login works as before.
Google users are matched by verified email, so an existing email/password account
with the same email is linked automatically. Because email signup does not verify
the address, first linking replaces the old password, signs out all sessions and
removes any connected AI account, unless that email was already confirmed.

Setup:
1. Google Cloud Console → APIs & Services → Credentials → Create credentials →
   OAuth client ID → Web application.
2. Authorized redirect URI:
   `https://fittrack-eight-lovat.vercel.app/api/auth/google/callback`
   (add `http://localhost:3000/api/auth/google/callback` too for local dev).
3. On an existing database, run this from `apps/web` **before** deploying:

       npx prisma db execute --schema prisma/schema.prisma --file prisma/sql/002_google_login.sql

4. Add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in Vercel env vars
   (Production + Preview), then redeploy.

## Password reset and email confirmation
Set `SMTP_USER` and `SMTP_PASS` to turn these on (Gmail address + app password; other
providers also need `SMTP_HOST`, `SMTP_PORT`, `EMAIL_FROM`). Email/password users must
then confirm their address before logging in, including existing users once. Google
users are already confirmed. Links use `APP_URL`, or the Vercel production domain.
Without SMTP settings, local development prints the links in the server log.
Run this from `apps/web` **before** deploying, or all logins fail:

    npx prisma db execute --schema prisma/schema.prisma --file prisma/sql/003_email_verification.sql

## Deploy
Push to `main` → Vercel auto-deploys (root directory `apps/web`).
Env vars: `DATABASE_URL`, `JWT_SECRET`, optional `AI_API_KEY`, `HF_API_KEY`,
`AI_KEY_SECRET` (needed for users to connect their own AI), `APP_URL`,
`SMTP_USER` and `SMTP_PASS` (password reset and email confirmation).

Production: https://fittrack-eight-lovat.vercel.app
