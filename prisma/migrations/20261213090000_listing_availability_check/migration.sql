-- AlterTable
ALTER TABLE "Listing" ADD COLUMN     "availabilityAskedAt" TIMESTAMP(3),
ADD COLUMN     "confirmedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Existing items count as confirmed when they were last edited.
UPDATE "Listing" SET "confirmedAt" = "updatedAt";
