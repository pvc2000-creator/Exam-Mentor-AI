-- Saved AI tutor explanations, reused instead of asking the AI again.
CREATE TABLE "TutorExplanation" (
    "id" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "questionHash" TEXT NOT NULL,
    "selectedOption" TEXT NOT NULL,
    "studentErrorType" TEXT NOT NULL,
    "language" "Language" NOT NULL,
    "model" TEXT NOT NULL,
    "promptVersion" INTEGER NOT NULL,
    "text" TEXT NOT NULL,
    "hits" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TutorExplanation_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "TutorExplanation_lookup_key" ON "TutorExplanation"("questionId", "questionHash", "selectedOption", "studentErrorType", "language", "model", "promptVersion");

ALTER TABLE "TutorExplanation" ADD CONSTRAINT "TutorExplanation_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE CASCADE ON UPDATE CASCADE;
