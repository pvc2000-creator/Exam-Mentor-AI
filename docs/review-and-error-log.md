# Post-mock review and the student's error log

1. Submitting a mock opens `/results/<id>/review`, not the result. The student steps through every question
   with the correct answer and explanation. Each **wrong** answer needs an error type before "Next" works:
   concept, understanding, confused between options, reading, rushed/careless, calculation, forgot the
   fact/formula, guessed (plus an optional note). Unanswered questions need no tag.
2. The result (`/results/<id>`) stays locked on the server until every wrong answer is tagged
   (`Attempt.reviewCompletedAt`). Attempts submitted before this feature are unlocked by the migration.
3. The tag is stored on the response (`studentErrorType`, `studentErrorNote`) and replaces the automatic
   diagnosis as the working `errorCategory` (the automatic guess is kept in `errorEvidence.systemCategory`).
   So rushed tags feed speed-drill allocation, and patterns in results/recommendations use the student's words.
4. **Personalised mocks** (`ADAPTIVE_WEAKNESS`) reserve up to 25% of questions for re-tests of tagged
   mistakes whose latest answer is still wrong (`pickMistakeRetests`): knowledge-type mistakes get a new
   question on the same skill; slips (reading, rushed, calculation) get the same question after a 2-day gap.
   The rest of the mock is allocated from the learning profile as before.
5. **Recommendations** add specific advice for the two most frequent error types in the last 30 days and a
   "re-test your marked mistakes" step. The result page adds score-band advice (study guidance, not cut-offs).
6. `/errors` shows the student's log by type, subject and topic; admins see the same per student under
   **Admin → Students**.
