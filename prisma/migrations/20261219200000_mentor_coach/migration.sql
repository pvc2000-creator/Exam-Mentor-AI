-- My plan: exam date, daily hours and plan start. Review: time spent on each question in the review.
ALTER TABLE "User" ADD COLUMN "examDate" TIMESTAMP(3),
ADD COLUMN "dailyHours" INTEGER,
ADD COLUMN "planStartedAt" TIMESTAMP(3);

ALTER TABLE "Response" ADD COLUMN "reviewTimeMs" INTEGER NOT NULL DEFAULT 0;
