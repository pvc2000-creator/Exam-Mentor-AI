# Question bank files (for going public)

The full bank is kept as JSON files in the project files (`exammentor-ai/question-bank/`), not in this
repository. The repository is public and some files hold past-paper or coaching-notes text. Every question in
every file is `PENDING_REVIEW`. A question reaches a mock only after the reviewer approves it in its sheet.

| File | Questions | What it is |
| --- | --- | --- |
| `mp-constable-pyq-checked-2026-12-12.json` | 1,476 | Real past papers 2016–2025, re-solved (see `past-papers.md`) |
| `mp-constable-notes-gk-2026-12-12.json` | 768 | Hindi GK / MP GK questions from the coaching notes Aqua supplied |
| `mp-constable-maths-reasoning-practice-2026-12-12.json` | 5,000 | 2,500 maths + 2,500 reasoning from computed patterns, each with a short trick |
| `mp-constable-mp-gk-facts-2026-12-12.json` | 2,009 | MP GK from ExamMentor fact lists (districts, rivers, places, people, schemes) |
| `mp-constable-gk-science-facts-2026-12-12.json` | 2,112 | GK, polity, history, computer and science from ExamMentor fact lists |
| `mp-constable-current-affairs-2026-12-12.json` | 627 | Current affairs Jan–Dec 2026, written from public monthly news summaries (marked DATED) |

Totals with all files: maths ≈ 2,500, reasoning ≈ 2,500, MP GK ≈ 2,550, GK + science ≈ 2,860,
current affairs ≈ 740 (including past-paper and notes items).

## Load them

`PYQ_FILE` takes a comma-separated list:

```bash
PYQ_FILE=/path/a.json,/path/b.json npm run db:seed
npx tsx scripts/check-bank-file.ts /path/*.json     # offline check: errors, warnings, duplicates
```

## Review

One approval sheet per file is in `exammentor-ai/question-review/approve-*-2026-12-12.xlsx`. Fill the
Decision column and import it with `npm run review:import -- file.xlsx` (see `question-review.md`).
Fact questions and current affairs carry a review note asking the reviewer to confirm the fact.

## Rebuild

- Maths and reasoning: `npx tsx scripts/build-practice-bank.ts --out file.json` (deterministic).
- Fact questions and current affairs: the Python generators and fact tables are kept in the project files
  (`exammentor-ai/generators/`): `python3 build_mp.py out.json`, `python3 build_gk.py out.json`,
  `python3 ca/build_ca.py ca out.json`.

## Revision v2 (12 December 2026, after the reviewer's audit reports)

Use the `-2026-12-12-v2` bank files and `approve-*-2026-12-12-v2.xlsx` sheets in project files; the change list is
`question-review/audit-fixes-2026-12-12-v2.md`. Code changes in this repo:

- Practice bank: no two questions share the same wording; odd-one-out number questions list their numbers and are
  redrawn when another option stands out by parity; notation-only questions get a Hindi instruction.
- Review sheet: Hindi-only questions (`language: "HI"`) appear under the Hindi columns with English left empty.
- Exam config: two new MP GK subtopics, `gk-mp-districts` and `gk-mp-govt-schemes` (re-install the syllabus on the
  database before importing the MP GK facts file).
