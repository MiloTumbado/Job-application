-- AlterTable
ALTER TABLE "Application" ADD COLUMN     "firstContactAt" TIMESTAMP(3),
ADD COLUMN     "followUpAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Application_userId_followUpAt_idx" ON "Application"("userId", "followUpAt");
