-- Link EventSpeaker rows to GoDesi Business listings (e.g. official photographers, DJs, vendors).
ALTER TABLE "EventSpeaker" ADD COLUMN IF NOT EXISTS "businessId" TEXT;

CREATE INDEX IF NOT EXISTS "EventSpeaker_businessId_idx" ON "EventSpeaker"("businessId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'EventSpeaker_businessId_fkey'
  ) THEN
    ALTER TABLE "EventSpeaker"
      ADD CONSTRAINT "EventSpeaker_businessId_fkey"
      FOREIGN KEY ("businessId") REFERENCES "Business"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
