# Question review by a human reviewer

Every question used in mocks can be checked by a subject reviewer in a spreadsheet before it counts as
approved. MP Police Constable only.

## 1. Export a file for the reviewer

```bash
npm run review:export -- --topics gk                 # GK questions from the built-in bank, no database needed
npm run review:export -- --topics all                # every subject
npm run review:export -- --topics gk --from db       # what the database (DATABASE_URL) holds now
npm run review:export -- --topics gk-mp,gk-history --status PROVISIONAL --from db --out mp-gk.xlsx
```

`--topics` takes `all`, a topic prefix (`gk`, `rsn`, `ma`, `ar`) or a comma list of topic ids.
`--status` defaults to everything except rejected questions.

The workbook has three sheets:

- **How to review**: instructions, and a cell for the reviewer's name.
- **Questions**: one row per question with subject, topic, difficulty, the question and options in English
  and Hindi, the marked answer, the explanation, where the question came from, and two yellow columns for
  the reviewer: **Decision** (drop-down: Approve, Reject, Needs correction) and **Reviewer comment**.
- **_data** (hidden): the full question record for each row. Do not delete it.

Works in Excel, LibreOffice and Google Sheets (download back as .xlsx, not CSV).

## 2. Load the reviewed file

```bash
npm run review:import -- reviewed.xlsx --dry-run     # shows what would change, writes nothing
npm run review:import -- reviewed.xlsx
```

| Decision | Effect in the database |
| --- | --- |
| Approve | `VERIFIED` by `HUMAN_REVIEW`. Added to the bank first if it is not there yet. |
| Reject | `REJECTED`, never used in mocks. Nothing is added for a question not in the database. |
| Needs correction | `PENDING_REVIEW`, taken out of mocks until it is fixed and reviewed again. |
| empty | Unchanged. |

Safety checks:

- A row whose question, option, answer or explanation text was edited in the sheet is **not approved**; it
  is listed as skipped. Corrections belong in the comment column, so a question only goes live in exactly
  the form the reviewer saw.
- The hidden record must match the row's Question ID (a content fingerprint), so swapped or damaged rows
  are refused.
- Re-importing the same file changes nothing. Each change writes a `ReviewEvent` with the reviewer's name
  and comment, and the file writes one `AuditLog` row.

## 3. Serve only approved questions

- `ALLOW_PROVISIONAL_QUESTIONS=false` makes mocks use only `VERIFIED` questions: reviewer-approved ones plus
  the reasoning and maths templates, whose answers are computed in code. Until enough GK questions are
  approved, a full-length mock will have fewer GK questions than the exam pattern asks for.
- `SEED_AI_AUTHORED=false npm run db:seed` seeds a new database without the unreviewed AI-authored set;
  those questions then enter only through an approved review sheet.

None of the bank's questions are official previous-year questions; the Type column says where each came from.
