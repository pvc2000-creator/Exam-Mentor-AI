-- Which exam each student is preparing for. Nullable: existing students pick it on their next visit.
ALTER TABLE "User" ADD COLUMN "targetExam" TEXT;
