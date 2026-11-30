-- CreateEnum
CREATE TYPE "CouponListingKind" AS ENUM ('VOUCHER', 'RESALE', 'GIVEAWAY');

-- CreateEnum
CREATE TYPE "CouponListingStatus" AS ENUM ('ACTIVE', 'PAUSED', 'REMOVED');

-- CreateEnum
CREATE TYPE "CouponSaleStatus" AS ENUM ('AWAITING_PAYMENT', 'PAID', 'REPORTED', 'REFUNDED');

-- CreateTable
CREATE TABLE "CouponListing" (
    "id" TEXT NOT NULL,
    "sellerId" TEXT NOT NULL,
    "businessId" TEXT,
    "kind" "CouponListingKind" NOT NULL,
    "brand" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "details" TEXT,
    "category" TEXT,
    "faceValueMinor" INTEGER NOT NULL DEFAULT 0,
    "priceMinor" INTEGER NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "sold" INTEGER NOT NULL DEFAULT 0,
    "code" TEXT,
    "linkUrl" TEXT,
    "imageUrl" TEXT,
    "expiresAt" TIMESTAMP(3),
    "status" "CouponListingStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CouponListing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CouponSale" (
    "id" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "buyerId" TEXT NOT NULL,
    "priceMinor" INTEGER NOT NULL,
    "feeMinor" INTEGER NOT NULL,
    "payoutMinor" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "status" "CouponSaleStatus" NOT NULL DEFAULT 'AWAITING_PAYMENT',
    "voucherCode" TEXT NOT NULL,
    "stripeSessionId" TEXT,
    "paymentIntentId" TEXT,
    "paidAt" TIMESTAMP(3),
    "redeemedAt" TIMESTAMP(3),
    "reportedAt" TIMESTAMP(3),
    "reportNote" TEXT,
    "payoutSentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CouponSale_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CouponListing_status_createdAt_idx" ON "CouponListing"("status", "createdAt");

-- CreateIndex
CREATE INDEX "CouponListing_sellerId_idx" ON "CouponListing"("sellerId");

-- CreateIndex
CREATE UNIQUE INDEX "CouponSale_voucherCode_key" ON "CouponSale"("voucherCode");

-- CreateIndex
CREATE UNIQUE INDEX "CouponSale_stripeSessionId_key" ON "CouponSale"("stripeSessionId");

-- CreateIndex
CREATE INDEX "CouponSale_listingId_idx" ON "CouponSale"("listingId");

-- CreateIndex
CREATE INDEX "CouponSale_buyerId_idx" ON "CouponSale"("buyerId");

-- CreateIndex
CREATE INDEX "CouponSale_status_paidAt_idx" ON "CouponSale"("status", "paidAt");

-- AddForeignKey
ALTER TABLE "CouponListing" ADD CONSTRAINT "CouponListing_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CouponListing" ADD CONSTRAINT "CouponListing_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CouponSale" ADD CONSTRAINT "CouponSale_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "CouponListing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CouponSale" ADD CONSTRAINT "CouponSale_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

