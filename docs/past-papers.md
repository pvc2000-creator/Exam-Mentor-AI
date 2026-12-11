# Past papers (previous-year questions)

The app can hold real MP Police Constable past-paper questions. They follow the same rule as every other
question: **nothing reaches a mock test until the reviewer approves it in the review sheet.**

## What is in the repository and what is not

| Kept in the repository | Kept outside it |
| --- | --- |
| `data/questions/pyq-papers.json`: the 3 sources and 21 paper records (year, date, shift, where the copy came from) | The question text itself (`data/questions/pyq/questions.json`, ignored by git) |
| The exam config with topic weights counted from the real papers | |

The papers belong to the exam board and to the coaching sites that published copies, and this repository is
public, so the question text is never committed. The checked file is kept in the project files
(`exammentor-ai/question-bank/`). Put it at `data/questions/pyq/questions.json`, or point `PYQ_FILE` at it.

## Sources

| Source id | Papers | Answer key |
| --- | --- | --- |
| `mppeb-mp-constable-papers` | 2016 (3), 2017 (4), 2022 (4), 2023 (3) | Official board key. 2016/2017 are poor scans. |
| `testbook-mp-constable-2025` | 2025: 30 Oct, 1 Nov, 2 Nov | Key shown on the response sheet |
| `adda247-mp-constable-2025` | 2025: 6 Nov, 17 Nov, 10 Dec, 15 Dec | **No official key.** Answers solved by us. Stored as `SOURCE_MATERIAL` with verification method `NONE`, never as an official key. |

## What the checked file holds

Every question in it was read and solved again on 2026-12-12. Each one is `PENDING_REVIEW`, and its review
notes say one of the following:

- the answer matches the official key;
- the official key looks wrong, and the answer we use instead (with the reason in the explanation);
- the paper has no official key, so the reviewer must check our answer;
- the fact may be out of date.

These questions are left out of the file:

- questions that need a picture (non-verbal reasoning, figures);
- questions whose text or options are broken in the scan;
- questions where the official key is wrong and no option is right;
- questions that show the same option twice.

They are listed in the full check sheet for repair.

## Commands

```bash
npm run db:seed                                          # adds the paper records; adds the questions too if the file is present (SEED_PYQ=false skips them)
npm run review:export -- --topics all --from pyq         # reviewer sheet with "Paper and question" and "Our check notes" columns
npm run review:export -- --topics gk --from pyq --paper 2025
npm run review:import -- reviewed.xlsx --dry-run         # then without --dry-run
```

Approve in the sheet makes the question `VERIFIED` by `HUMAN_REVIEW`. The import inserts the question if the
database does not have it yet, so production never needs the question file. Only the approved questions are
inserted, from the sheet itself.

## Exam pattern

The 2025 papers keep the three sections from the rule book: General Knowledge and Reasoning 40,
Intelligence and Mental Aptitude 30, and Science and Simple Arithmetic 30. Inside each section, the topic
weights in `data/exam-config/mp-police-constable-2026.json` are the average number of questions per paper
across the 14 papers from 2022 to 2025. Topics that appear in the papers but were missing from the syllabus
are now included: picture reasoning, syllogism, Venn diagrams, alphabet, seating, statements, sign change, emotional
intelligence, decision making, probability, data interpretation, trigonometry and current affairs.
