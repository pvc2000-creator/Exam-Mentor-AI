-- CreateEnum
CREATE TYPE "StudentErrorType" AS ENUM ('CONCEPT', 'UNDERSTANDING', 'CONFUSED', 'READING', 'RUSHED', 'CALCULATION', 'FORGOT', 'GUESSED');

-- CreateEnum
CREATE TYPE "NewsCategory" AS ENUM ('VACANCY', 'APPLICATION', 'ADMIT_CARD', 'EXAM_DATE', 'ANSWER_KEY', 'RESULT', 'SYLLABUS', 'OTHER');

-- AlterTable
ALTER TABLE "Attempt" ADD COLUMN     "reviewCompletedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Response" ADD COLUMN     "studentErrorNote" TEXT,
ADD COLUMN     "studentErrorType" "StudentErrorType",
ADD COLUMN     "studentTaggedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "Announcement" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "titleHi" TEXT,
    "summary" TEXT,
    "category" "NewsCategory" NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "sourceName" TEXT,
    "publishedOn" TIMESTAMP(3) NOT NULL,
    "isPinned" BOOLEAN NOT NULL DEFAULT false,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Announcement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Announcement_isPublished_publishedOn_idx" ON "Announcement"("isPublished", "publishedOn");

-- CreateIndex
CREATE INDEX "Response_userId_studentErrorType_idx" ON "Response"("userId", "studentErrorType");

-- AddForeignKey
ALTER TABLE "Announcement" ADD CONSTRAINT "Announcement_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Attempts submitted before this migration keep their results visible (no retroactive review gate).
UPDATE "Attempt" SET "reviewCompletedAt" = COALESCE("submittedAt", NOW()) WHERE "status" <> 'IN_PROGRESS';
