-- AlterTable
ALTER TABLE "Venue" ADD COLUMN IF NOT EXISTS "bookable" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN IF NOT EXISTS "bookingEmail" TEXT,
ADD COLUMN IF NOT EXISTS "bookingPhone" TEXT;

-- CreateTable
CREATE TABLE IF NOT EXISTS "VenueBooking" (
    "id" TEXT NOT NULL,
    "venueId" TEXT NOT NULL,
    "hall" TEXT,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "eventDate" TIMESTAMP(3) NOT NULL,
    "eventType" TEXT,
    "guestCount" INTEGER,
    "notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VenueBooking_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "VenueBooking_venueId_createdAt_idx" ON "VenueBooking"("venueId", "createdAt");

-- AddForeignKey
DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'VenueBooking_venueId_fkey'
    ) THEN
        ALTER TABLE "VenueBooking" ADD CONSTRAINT "VenueBooking_venueId_fkey" FOREIGN KEY ("venueId") REFERENCES "Venue"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
