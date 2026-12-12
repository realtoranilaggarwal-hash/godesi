-- AlterTable
ALTER TABLE "ChatterPost" ADD COLUMN     "profileUserId" TEXT;

-- CreateIndex
CREATE INDEX "ChatterPost_profileUserId_createdAt_idx" ON "ChatterPost"("profileUserId", "createdAt");
