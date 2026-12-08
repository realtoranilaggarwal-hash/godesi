-- AlterTable
ALTER TABLE "VehicleDetails" ADD COLUMN     "listingId" TEXT,
ALTER COLUMN "businessId" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "VehicleDetails_listingId_key" ON "VehicleDetails"("listingId");

-- AddForeignKey
ALTER TABLE "VehicleDetails" ADD CONSTRAINT "VehicleDetails_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;
