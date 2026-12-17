-- CreateEnum (idempotent)
DO $$ BEGIN
    CREATE TYPE "TicketOfferStatus" AS ENUM ('PENDING', 'CONFIRMED', 'COUNTERED', 'DECLINED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "CouponIpLock" (
    "id" TEXT NOT NULL,
    "couponId" TEXT NOT NULL,
    "couponCode" TEXT NOT NULL,
    "ipHash" TEXT NOT NULL,
    "initialPct" INTEGER NOT NULL,
    "firstSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "claimedAt" TIMESTAMP(3),

    CONSTRAINT "CouponIpLock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "EventTicketOffer" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "userId" TEXT,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "offeredMinor" INTEGER NOT NULL,
    "listTotalMinor" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "itemsSummary" TEXT NOT NULL,
    "itemsJson" TEXT NOT NULL,
    "notes" TEXT,
    "status" "TicketOfferStatus" NOT NULL DEFAULT 'PENDING',
    "counterMinor" INTEGER,
    "organizerNote" TEXT,
    "respondedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EventTicketOffer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "CouponIpLock_couponId_ipHash_key" ON "CouponIpLock"("couponId", "ipHash");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "CouponIpLock_expiresAt_idx" ON "CouponIpLock"("expiresAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "EventTicketOffer_eventId_createdAt_idx" ON "EventTicketOffer"("eventId", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "EventTicketOffer_userId_idx" ON "EventTicketOffer"("userId");

-- AddForeignKey (idempotent)
DO $$ BEGIN
    ALTER TABLE "EventTicketOffer" ADD CONSTRAINT "EventTicketOffer_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "EventListing"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "EventTicketOffer" ADD CONSTRAINT "EventTicketOffer_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;
