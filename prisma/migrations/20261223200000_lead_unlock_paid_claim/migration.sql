-- Lead monetization (pay-per-lead unlock) & paid claim package fields

ALTER TABLE "VenueClaim"
  ADD COLUMN IF NOT EXISTS "paidAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "paidAmountUsd" INTEGER,
  ADD COLUMN IF NOT EXISTS "packageTier" TEXT,
  ADD COLUMN IF NOT EXISTS "stripeSessionId" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "VenueClaim_stripeSessionId_key"
  ON "VenueClaim"("stripeSessionId");

ALTER TABLE "VenueBooking"
  ADD COLUMN IF NOT EXISTS "unlockToken" TEXT,
  ADD COLUMN IF NOT EXISTS "unlockPriceUsd" INTEGER NOT NULL DEFAULT 50,
  ADD COLUMN IF NOT EXISTS "unlockedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "unlockedByEmail" TEXT,
  ADD COLUMN IF NOT EXISTS "unlockedByName" TEXT,
  ADD COLUMN IF NOT EXISTS "stripeSessionId" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "VenueBooking_unlockToken_key"
  ON "VenueBooking"("unlockToken");
CREATE UNIQUE INDEX IF NOT EXISTS "VenueBooking_stripeSessionId_key"
  ON "VenueBooking"("stripeSessionId");

ALTER TABLE "BusinessClaim"
  ADD COLUMN IF NOT EXISTS "paidAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "paidAmountUsd" INTEGER,
  ADD COLUMN IF NOT EXISTS "packageTier" TEXT,
  ADD COLUMN IF NOT EXISTS "stripeSessionId" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "BusinessClaim_stripeSessionId_key"
  ON "BusinessClaim"("stripeSessionId");

ALTER TABLE "CardLead"
  ADD COLUMN IF NOT EXISTS "unlockToken" TEXT,
  ADD COLUMN IF NOT EXISTS "unlockPriceUsd" INTEGER NOT NULL DEFAULT 35,
  ADD COLUMN IF NOT EXISTS "unlockedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "unlockedByEmail" TEXT,
  ADD COLUMN IF NOT EXISTS "unlockedByName" TEXT,
  ADD COLUMN IF NOT EXISTS "stripeSessionId" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "CardLead_unlockToken_key"
  ON "CardLead"("unlockToken");
CREATE UNIQUE INDEX IF NOT EXISTS "CardLead_stripeSessionId_key"
  ON "CardLead"("stripeSessionId");
