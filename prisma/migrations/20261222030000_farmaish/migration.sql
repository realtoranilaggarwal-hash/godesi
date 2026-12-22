-- CreateEnum
CREATE TYPE "FarmaishStatus" AS ENUM ('OPEN', 'PAUSED', 'ENDED');

-- CreateEnum
CREATE TYPE "FarmaishRequestStatus" AS ENUM ('QUEUED', 'SINGING', 'SUNG', 'SKIPPED');

-- CreateTable
CREATE TABLE "FarmaishBoard" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "performerName" TEXT NOT NULL,
    "performerType" TEXT NOT NULL DEFAULT 'SINGER',
    "venue" TEXT,
    "city" TEXT,
    "bio" TEXT,
    "minTipUsd" INTEGER NOT NULL DEFAULT 0,
    "platformFeePct" INTEGER NOT NULL DEFAULT 10,
    "status" "FarmaishStatus" NOT NULL DEFAULT 'OPEN',
    "createdById" TEXT NOT NULL,
    "clubId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FarmaishBoard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FarmaishRequest" (
    "id" TEXT NOT NULL,
    "boardId" TEXT NOT NULL,
    "songTitle" TEXT NOT NULL,
    "artist" TEXT,
    "requesterName" TEXT NOT NULL,
    "dedication" TEXT,
    "votesCount" INTEGER NOT NULL DEFAULT 1,
    "tipCents" INTEGER NOT NULL DEFAULT 0,
    "status" "FarmaishRequestStatus" NOT NULL DEFAULT 'QUEUED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FarmaishRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FarmaishVote" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "voterKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FarmaishVote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FarmaishTip" (
    "id" TEXT NOT NULL,
    "boardId" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "tipperName" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "platformFeeCents" INTEGER NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "status" "AdOrderStatus" NOT NULL DEFAULT 'PENDING',
    "stripeSessionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FarmaishTip_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FarmaishRating" (
    "id" TEXT NOT NULL,
    "boardId" TEXT NOT NULL,
    "raterName" TEXT NOT NULL,
    "raterKey" TEXT NOT NULL,
    "stars" INTEGER NOT NULL,
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FarmaishRating_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FarmaishBoard_slug_key" ON "FarmaishBoard"("slug");

-- CreateIndex
CREATE INDEX "FarmaishBoard_createdById_idx" ON "FarmaishBoard"("createdById");

-- CreateIndex
CREATE INDEX "FarmaishBoard_clubId_idx" ON "FarmaishBoard"("clubId");

-- CreateIndex
CREATE INDEX "FarmaishBoard_status_createdAt_idx" ON "FarmaishBoard"("status", "createdAt");

-- CreateIndex
CREATE INDEX "FarmaishRequest_boardId_status_tipCents_votesCount_idx" ON "FarmaishRequest"("boardId", "status", "tipCents", "votesCount");

-- CreateIndex
CREATE UNIQUE INDEX "FarmaishVote_requestId_voterKey_key" ON "FarmaishVote"("requestId", "voterKey");

-- CreateIndex
CREATE INDEX "FarmaishVote_requestId_idx" ON "FarmaishVote"("requestId");

-- CreateIndex
CREATE UNIQUE INDEX "FarmaishTip_stripeSessionId_key" ON "FarmaishTip"("stripeSessionId");

-- CreateIndex
CREATE INDEX "FarmaishTip_boardId_status_idx" ON "FarmaishTip"("boardId", "status");

-- CreateIndex
CREATE INDEX "FarmaishTip_requestId_status_idx" ON "FarmaishTip"("requestId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "FarmaishRating_boardId_raterKey_key" ON "FarmaishRating"("boardId", "raterKey");

-- CreateIndex
CREATE INDEX "FarmaishRating_boardId_idx" ON "FarmaishRating"("boardId");

-- AddForeignKey
ALTER TABLE "FarmaishBoard" ADD CONSTRAINT "FarmaishBoard_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FarmaishBoard" ADD CONSTRAINT "FarmaishBoard_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FarmaishRequest" ADD CONSTRAINT "FarmaishRequest_boardId_fkey" FOREIGN KEY ("boardId") REFERENCES "FarmaishBoard"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FarmaishVote" ADD CONSTRAINT "FarmaishVote_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "FarmaishRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FarmaishTip" ADD CONSTRAINT "FarmaishTip_boardId_fkey" FOREIGN KEY ("boardId") REFERENCES "FarmaishBoard"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FarmaishTip" ADD CONSTRAINT "FarmaishTip_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "FarmaishRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FarmaishRating" ADD CONSTRAINT "FarmaishRating_boardId_fkey" FOREIGN KEY ("boardId") REFERENCES "FarmaishBoard"("id") ON DELETE CASCADE ON UPDATE CASCADE;
