-- GoDesi National Venue Marketplace (Phase 1 Foundation)
-- Extends Venue and adds VenueHall, VenuePackage, VenueSubscription, VenueLead,
-- VenueLeadRecipient, VenueLeadStatusHistory, VenueProspect, and VenueAuditLog.

ALTER TABLE "Venue"
  ADD COLUMN IF NOT EXISTS "legalName" TEXT,
  ADD COLUMN IF NOT EXISTS "description" TEXT,
  ADD COLUMN IF NOT EXISTS "citySlug" TEXT,
  ADD COLUMN IF NOT EXISTS "stateSlug" TEXT,
  ADD COLUMN IF NOT EXISTS "zipCode" TEXT,
  ADD COLUMN IF NOT EXISTS "contactPerson" TEXT,
  ADD COLUMN IF NOT EXISTS "socialLinks" JSONB,
  ADD COLUMN IF NOT EXISTS "businessHours" TEXT,
  ADD COLUMN IF NOT EXISTS "yearsInOperation" INTEGER,
  ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN IF NOT EXISTS "verified" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "featured" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "featuredRank" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "categories" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "eventTypes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "facilities" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "cateringOptions" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "indoorOutdoor" TEXT,
  ADD COLUMN IF NOT EXISTS "totalSqFt" INTEGER,
  ADD COLUMN IF NOT EXISTS "maxCapacity" INTEGER,
  ADD COLUMN IF NOT EXISTS "seatedCapacity" INTEGER,
  ADD COLUMN IF NOT EXISTS "theaterCapacity" INTEGER,
  ADD COLUMN IF NOT EXISTS "standingCapacity" INTEGER,
  ADD COLUMN IF NOT EXISTS "coverPhotoUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "logoUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "videoUrls" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "virtualTourUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "floorPlanUrls" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "brochureUrls" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "mediaAuthorized" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "referralCode" TEXT,
  ADD COLUMN IF NOT EXISTS "referredByVenueId" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "Venue_referralCode_key" ON "Venue"("referralCode");
CREATE INDEX IF NOT EXISTS "Venue_stateSlug_citySlug_idx" ON "Venue"("stateSlug", "citySlug");
CREATE INDEX IF NOT EXISTS "Venue_status_featured_idx" ON "Venue"("status", "featured");

CREATE TABLE IF NOT EXISTS "VenueHall" (
  "id" TEXT NOT NULL,
  "venueId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT,
  "photos" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "minCapacity" INTEGER,
  "maxCapacity" INTEGER,
  "seatedCapacity" INTEGER,
  "standingCapacity" INTEGER,
  "sqFt" INTEGER,
  "facilities" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "foodArrangements" TEXT,
  "pricingNotes" TEXT,
  "minGuests" INTEGER,
  "availabilityNotes" TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "VenueHall_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "VenueHall_venueId_slug_key" ON "VenueHall"("venueId", "slug");
CREATE INDEX IF NOT EXISTS "VenueHall_venueId_sortOrder_idx" ON "VenueHall"("venueId", "sortOrder");

DO $$ BEGIN
  ALTER TABLE "VenueHall"
    ADD CONSTRAINT "VenueHall_venueId_fkey"
    FOREIGN KEY ("venueId") REFERENCES "Venue"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "VenuePackage" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "monthlyCents" INTEGER NOT NULL DEFAULT 0,
  "annualCents" INTEGER NOT NULL DEFAULT 0,
  "features" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "featuredPlacement" BOOLEAN NOT NULL DEFAULT false,
  "priorityPlacement" BOOLEAN NOT NULL DEFAULT false,
  "maxPhotos" INTEGER NOT NULL DEFAULT 10,
  "maxVideos" INTEGER NOT NULL DEFAULT 1,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "VenuePackage_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "VenuePackage_slug_key" ON "VenuePackage"("slug");

CREATE TABLE IF NOT EXISTS "VenueSubscription" (
  "id" TEXT NOT NULL,
  "venueId" TEXT NOT NULL,
  "packageId" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "billingCycle" TEXT NOT NULL DEFAULT 'MONTHLY',
  "stripeCustomerId" TEXT,
  "stripeSubscriptionId" TEXT,
  "currentPeriodStart" TIMESTAMP(3),
  "currentPeriodEnd" TIMESTAMP(3),
  "trialEndsAt" TIMESTAMP(3),
  "canceledAt" TIMESTAMP(3),
  "discountCode" TEXT,
  "customPriceCents" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "VenueSubscription_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "VenueSubscription_stripeSubscriptionId_key" ON "VenueSubscription"("stripeSubscriptionId");
CREATE INDEX IF NOT EXISTS "VenueSubscription_venueId_status_idx" ON "VenueSubscription"("venueId", "status");
CREATE INDEX IF NOT EXISTS "VenueSubscription_status_currentPeriodEnd_idx" ON "VenueSubscription"("status", "currentPeriodEnd");

DO $$ BEGIN
  ALTER TABLE "VenueSubscription"
    ADD CONSTRAINT "VenueSubscription_venueId_fkey"
    FOREIGN KEY ("venueId") REFERENCES "Venue"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "VenueSubscription"
    ADD CONSTRAINT "VenueSubscription_packageId_fkey"
    FOREIGN KEY ("packageId") REFERENCES "VenuePackage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "VenueLead" (
  "id" TEXT NOT NULL,
  "leadCode" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "eventType" TEXT NOT NULL,
  "preferredDate" TIMESTAMP(3),
  "altDate" TIMESTAMP(3),
  "guestCount" INTEGER,
  "preferredCity" TEXT,
  "preferredState" TEXT,
  "budget" TEXT,
  "indoorOutdoor" TEXT,
  "foodRequirements" TEXT,
  "details" TEXT,
  "consentGiven" BOOLEAN NOT NULL DEFAULT true,
  "consentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "ipHash" TEXT,
  "isSpam" BOOLEAN NOT NULL DEFAULT false,
  "isDuplicate" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "VenueLead_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "VenueLead_leadCode_key" ON "VenueLead"("leadCode");
CREATE INDEX IF NOT EXISTS "VenueLead_createdAt_idx" ON "VenueLead"("createdAt");
CREATE INDEX IF NOT EXISTS "VenueLead_email_createdAt_idx" ON "VenueLead"("email", "createdAt");

CREATE TABLE IF NOT EXISTS "VenueLeadRecipient" (
  "id" TEXT NOT NULL,
  "leadId" TEXT NOT NULL,
  "venueId" TEXT NOT NULL,
  "hallName" TEXT,
  "status" TEXT NOT NULL DEFAULT 'NEW',
  "deliveredAt" TIMESTAMP(3),
  "viewedAt" TIMESTAMP(3),
  "respondedAt" TIMESTAMP(3),
  "ownerNotes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "VenueLeadRecipient_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "VenueLeadRecipient_leadId_venueId_key" ON "VenueLeadRecipient"("leadId", "venueId");
CREATE INDEX IF NOT EXISTS "VenueLeadRecipient_venueId_status_createdAt_idx" ON "VenueLeadRecipient"("venueId", "status", "createdAt");

DO $$ BEGIN
  ALTER TABLE "VenueLeadRecipient"
    ADD CONSTRAINT "VenueLeadRecipient_leadId_fkey"
    FOREIGN KEY ("leadId") REFERENCES "VenueLead"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "VenueLeadRecipient"
    ADD CONSTRAINT "VenueLeadRecipient_venueId_fkey"
    FOREIGN KEY ("venueId") REFERENCES "Venue"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "VenueLeadStatusHistory" (
  "id" TEXT NOT NULL,
  "recipientId" TEXT NOT NULL,
  "fromStatus" TEXT,
  "toStatus" TEXT NOT NULL,
  "note" TEXT,
  "changedById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "VenueLeadStatusHistory_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "VenueLeadStatusHistory_recipientId_createdAt_idx" ON "VenueLeadStatusHistory"("recipientId", "createdAt");

DO $$ BEGIN
  ALTER TABLE "VenueLeadStatusHistory"
    ADD CONSTRAINT "VenueLeadStatusHistory_recipientId_fkey"
    FOREIGN KEY ("recipientId") REFERENCES "VenueLeadRecipient"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "VenueProspect" (
  "id" TEXT NOT NULL,
  "businessName" TEXT NOT NULL,
  "website" TEXT,
  "phone" TEXT,
  "email" TEXT,
  "address" TEXT,
  "city" TEXT NOT NULL,
  "state" TEXT NOT NULL,
  "source" TEXT,
  "contactStatus" TEXT NOT NULL DEFAULT 'DISCOVERED',
  "outreachDate" TIMESTAMP(3),
  "followUpDate" TIMESTAMP(3),
  "subscriptionStatus" TEXT,
  "notes" TEXT,
  "linkedVenueId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "VenueProspect_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "VenueProspect_state_city_idx" ON "VenueProspect"("state", "city");
CREATE INDEX IF NOT EXISTS "VenueProspect_contactStatus_idx" ON "VenueProspect"("contactStatus");

CREATE TABLE IF NOT EXISTS "VenueAuditLog" (
  "id" TEXT NOT NULL,
  "venueId" TEXT,
  "actorId" TEXT,
  "action" TEXT NOT NULL,
  "details" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "VenueAuditLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "VenueAuditLog_venueId_createdAt_idx" ON "VenueAuditLog"("venueId", "createdAt");

DO $$ BEGIN
  ALTER TABLE "VenueAuditLog"
    ADD CONSTRAINT "VenueAuditLog_venueId_fkey"
    FOREIGN KEY ("venueId") REFERENCES "Venue"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
