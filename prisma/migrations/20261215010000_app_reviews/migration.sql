-- Students can review the app: a 1-5 rating, would they tell a friend, and a comment. One per student.
CREATE TABLE "AppReview" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "recommend" TEXT,
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AppReview_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AppReview_userId_key" ON "AppReview"("userId");
CREATE INDEX "AppReview_createdAt_idx" ON "AppReview"("createdAt");
ALTER TABLE "AppReview" ADD CONSTRAINT "AppReview_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
