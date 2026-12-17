-- Create EventPhotoUnlock table for gated event HD photo downloads (GoDesi review or #GoDesi share).
CREATE TABLE IF NOT EXISTS "EventPhotoUnlock" (
  "id" TEXT NOT NULL,
  "eventId" TEXT NOT NULL,
  "method" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT,
  "phone" TEXT,
  "rating" INTEGER,
  "comment" TEXT,
  "postUrl" TEXT,
  "ipHash" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "EventPhotoUnlock_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "EventPhotoUnlock_eventId_createdAt_idx" ON "EventPhotoUnlock"("eventId", "createdAt");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'EventPhotoUnlock_eventId_fkey'
  ) THEN
    ALTER TABLE "EventPhotoUnlock"
      ADD CONSTRAINT "EventPhotoUnlock_eventId_fkey"
      FOREIGN KEY ("eventId") REFERENCES "EventListing"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
