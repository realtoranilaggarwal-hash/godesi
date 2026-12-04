-- AlterTable
ALTER TABLE "EventListing" ADD COLUMN "askFood" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "askQuestions" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "minAge" INTEGER,
ADD COLUMN "sendReminders" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Ticket" ADD COLUMN "foodChoice" TEXT,
ADD COLUMN "dietNote" TEXT,
ADD COLUMN "question" TEXT,
ADD COLUMN "remindedAt" TIMESTAMP(3);
