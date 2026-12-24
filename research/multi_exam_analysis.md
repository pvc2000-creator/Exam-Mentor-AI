# Pattern and question-style analysis: UPSC, MPPSC, UPPSC, Railways, Banking

Written 25 December 2026 for the multi-exam launch. Past papers were downloaded to the owner's machine
(`ExamMentor/past-papers/<exam>/`, outside this repository) and studied for pattern, topic spread and
question style. **No past-paper question text is stored in this repository.** Every question in
`data/questions/authored-*.json` is newly written.

Which exam stands for each family on the platform:

| Picker card | Exam modelled | Config |
|---|---|---|
| UPSC | Civil Services Prelims, GS Paper I | `upsc-cse-prelims-2027.json` |
| MPPSC | State Service Prelims, GS Paper I | `mppsc-prelims-2027.json` |
| UPPSC | PCS Prelims, GS Paper I | `uppsc-pcs-prelims-2027.json` |
| Railways | RRB NTPC, CBT 1 (the most common railway exam) | `rrb-ntpc-cbt1-2026.json` |
| Banking | IBPS PO Prelims (the most common bank PO exam) | `ibps-po-prelims-2026.json` |

## Papers studied

| Exam | Papers | Where from |
|---|---|---|
| UPSC | CSP 2024, 2025 and 2026 GS-I | upsc.gov.in (scanned PDFs; pages read as images) |
| MPPSC | SSE Prelims 2019, 2025 and 2026 GS-I | mppsc.mp.gov.in old question papers |
| UPPSC | PCS Prelims 2022, 2023 and 2026 GS-I | official site was down; copies from a coaching mirror |
| RRB NTPC | No official papers are published | 2025 CBT 1 shift analyses (Adda247, PracticeMock) |
| IBPS PO | No official papers are published | 2025 Prelims analyses (PW, Career Power) |

## Patterns used in the configs

| Exam | Questions | Time | Marks | Negative | Options | Sections |
|---|---|---|---|---|---|---|
| UPSC GS-I | 100 | 120 min | 200 (+2) | −2/3 | 4 | History & culture 18, Geography 14, Polity 15, Economy 16, Environment 15, Science 12, Current/IR 10 |
| MPPSC GS-I | 100 | 120 min | 300 (+3) | −1 | 4 | History 16, Geography 15, Polity 13, Economy 12, Science & ICT 18, MP culture & tribes 14, Current 12 |
| UPPSC GS-I | 150 | 120 min | 150 here (official 200) | −1/3 | 4 | History 22, Geography 22, Polity 20, Economy 20, Science & environment 26, UP special 22, Current 18 |
| RRB NTPC CBT 1 | 100 | 90 min | 100 | −1/3 | 4 | General awareness 40, Maths 30, Reasoning 30 |
| IBPS PO Prelims | 100 | 60 min (20 per section) | 100 | −0.25 | 5 | English 30, Quant 35, Reasoning 35 |

Notes:
- **MPPSC changed its marking.** The 2026 paper's cover says 100 questions, 300 marks, +3 for a right answer and −1 for a wrong one. Earlier years were +2 with no negative marking. The config and the coach use the 2026 scheme.
- **UPPSC** awards 200 marks officially (4/3 per question). The app scores 1 per question with −1/3, which keeps the same ratio.
- **IBPS PO** has a 20-minute timer per section. The app does not yet enforce sectional timers; the coach shows the 20-minute plan.

## Question styles (and how the new questions copy the style, not the text)

Counts come from a simple classifier over the papers that had a text layer, so treat them as indicative.

| Paper | Direct one-fact | Statement-based | Match the list | Assertion-Reason | Order/sequence | Other |
|---|---|---|---|---|---|---|
| UPPSC 2026 (150) | 20 | 67 | 33 | 25 | 5 | – |
| UPPSC 2023 (126 found) | 67 | 24 | 17 | 5 | – | 9 negative ("NOT") |
| UPPSC 2022 (150) | 89 | 10 | 34 | 8 | – | – |
| MPPSC 2026 (59 found) | mostly | few | few | – | – | – |
| UPSC 2024 to 2026 (sampled pages) | few | most ("How many of the above", Statement-I/II) | some | – | – | – |

What this means for the mock questions:
- **UPSC** has moved to "How many of the above are correct?" and Statement-I / Statement-II items, which punish elimination. The UPSC set uses these heavily, with one-fact items mostly in current affairs and IR.
- **UPPSC 2026** jumped to statement, match and Assertion-Reason items (about 85% of the paper, up from about 40% in 2022). The UPPSC set mixes all three with direct items, and a quarter of it is UP-specific (districts, ODOP, rivers, culture, legislature).
- **MPPSC** stays mostly direct single-fact, with a large MP block (history, geography, tribes, culture, schemes). The MPPSC set follows that.
- **RRB NTPC** general awareness is one-fact recall (science about a sixth, then history, geography, polity, static GK, current affairs). Maths and reasoning are calculation items, generated with computed answers.
- **IBPS PO** English uses reading comprehension, error spotting, fillers, sentence rearrangement and vocabulary, with 5 options. Quant leans on data interpretation, approximation and arithmetic; reasoning on puzzles and seating, inequalities, syllogism and direction. All 5-option items are generated or written for this paper.

## Difficulty

| Exam | What the papers show | Mix in the authored set |
|---|---|---|
| UPSC | Hard: multi-statement items and less common facts | mostly MEDIUM and HARD |
| UPPSC | Moderate to hard since 2026 | MEDIUM-heavy, some HARD |
| MPPSC | Moderate; the MP block decides ranks | EASY to MEDIUM, some HARD |
| RRB NTPC | Easy to moderate, speed matters | EASY to MEDIUM |
| IBPS PO | Moderate; DI and puzzles take time | MEDIUM-heavy |

## Bank sizes at launch

| Exam | Questions | Full mock needs |
|---|---|---|
| UPSC | 112 | 100 |
| MPPSC | 112 | 100 |
| UPPSC | 156 | 150 |
| Railways | 199 | 100 |
| Banking | 175 | 100 |

Every section has at least as many questions as a full mock asks for (checked by
`tests/unit/exam-banks.test.ts` and `scripts/check-exam-banks.ts`), so the first full-length mock is
complete. A student who takes several full mocks will start to see repeats in the GS papers, so these
banks should grow before heavy use. All questions import as PROVISIONAL and wait for human review.
