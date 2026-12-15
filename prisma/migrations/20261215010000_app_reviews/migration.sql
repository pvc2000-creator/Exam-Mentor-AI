-- Students can review the app: a 1-5 rating, would they tell a friend, what they liked and what to make better.
-- One per student. seenAt is null until an admin opens the reviews page, so new reviews can be flagged.
CREATE TABLE "AppReview" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "recommend" TEXT,
    "comment" TEXT,
    "improve" TEXT,
    "seenAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AppReview_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AppReview_userId_key" ON "AppReview"("userId");
CREATE INDEX "AppReview_createdAt_idx" ON "AppReview"("createdAt");
CREATE INDEX "AppReview_seenAt_idx" ON "AppReview"("seenAt");
ALTER TABLE "AppReview" ADD CONSTRAINT "AppReview_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
