-- AlterTable
ALTER TABLE "EventListing" ADD COLUMN "zelleTo" TEXT,
ADD COLUMN "zelleName" TEXT,
ADD COLUMN "venmoHandle" TEXT,
ADD COLUMN "payContacts" TEXT;

-- AlterTable
ALTER TABLE "Ticket" ADD COLUMN "payGroup" TEXT,
ADD COLUMN "paidClaimMinor" INTEGER;

-- CreateIndex
CREATE INDEX "Ticket_payGroup_idx" ON "Ticket"("payGroup");
