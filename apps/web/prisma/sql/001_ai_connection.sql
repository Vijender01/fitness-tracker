-- Additive and safe to re-run. Use this instead of `prisma db push` on an existing
-- database: push would try to drop the runtime-added MemoryEmbedding.embedding_vec.
CREATE TABLE IF NOT EXISTS "AiConnection" (
  "userId"       TEXT NOT NULL,
  "encryptedKey" TEXT NOT NULL,
  "model"        TEXT NOT NULL,
  "lastError"    TEXT,
  "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AiConnection_pkey" PRIMARY KEY ("userId"),
  CONSTRAINT "AiConnection_userId_fkey" FOREIGN KEY ("userId")
    REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
