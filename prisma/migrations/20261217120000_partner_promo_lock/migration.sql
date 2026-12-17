-- CreateTable
CREATE TABLE "PartnerPromoLock" (
    "id" TEXT NOT NULL,
    "promoCode" TEXT NOT NULL,
    "ipHash" TEXT NOT NULL,
    "firstSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "claimedAt" TIMESTAMP(3),

    CONSTRAINT "PartnerPromoLock_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PartnerPromoLock_promoCode_ipHash_key" ON "PartnerPromoLock"("promoCode", "ipHash");

-- CreateIndex
CREATE INDEX "PartnerPromoLock_expiresAt_idx" ON "PartnerPromoLock"("expiresAt");
