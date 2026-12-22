ALTER TABLE "FarmaishBoard" ADD COLUMN IF NOT EXISTS "venueRefId" TEXT;

CREATE INDEX IF NOT EXISTS "FarmaishBoard_venueRefId_idx" ON "FarmaishBoard"("venueRefId");

DO $$ BEGIN
  ALTER TABLE "FarmaishBoard"
    ADD CONSTRAINT "FarmaishBoard_venueRefId_fkey"
    FOREIGN KEY ("venueRefId") REFERENCES "Venue"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
