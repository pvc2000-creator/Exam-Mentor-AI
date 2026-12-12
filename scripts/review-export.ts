/**
 * Exports questions to a reviewer spreadsheet (.xlsx) with a Decision column (Approve / Reject / Needs correction).
 *   npm run review:export -- --topics gk                     # GK questions from the built-in bank (no database needed)
 *   npm run review:export -- --topics gk --from db           # GK questions currently in the database (DATABASE_URL)
 *   npm run review:export -- --topics all --status PROVISIONAL,PENDING_REVIEW --from db --out review.xlsx
 *   npm run review:export -- --topics all --from pyq         # checked past-paper questions (PYQ_FILE, see docs/past-papers.md)
 *   npm run review:export -- --topics gk --from pyq --paper 2025   # only papers whose id contains "2025"
 * --topics takes "all", a topic-id prefix such as "gk" or "rsn", or a comma list of topic ids.
 * --status filters by current status (default: everything except REJECTED). Send the file to the reviewer,
 * then load the returned file with `npm run review:import`.
 */
import { writeFile } from "node:fs/promises";
import { loadConfigFile, lookupFromConfig } from "../src/lib/server/syllabus";
import { authoredQuestions, templateQuestions } from "../src/lib/questions/bank";
import { loadPyqQuestions, pyqFilePath } from "../src/lib/questions/pyq";
import { buildReviewWorkbook, type SheetQuestion } from "../src/lib/questions/review-sheet";
import type { QuestionInput, Verification } from "../src/lib/questions/types";

function arg(name: string, fallback?: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : fallback;
}

function topicFilter(spec: string) {
  if (spec === "all") return () => true;
  const parts = spec.split(",").map((s) => s.trim()).filter(Boolean);
  return (topicId: string) => parts.some((p) => topicId === p || topicId.startsWith(p.endsWith("-") ? p : `${p}-`));
}

async function fromDb(statuses: Verification[]): Promise<SheetQuestion[]> {
  const { prisma } = await import("../src/lib/server/db");
  try {
    const rows = await prisma.question.findMany({ where: { examCode: "MP_POLICE_CONSTABLE", verificationStatus: { in: statuses } }, orderBy: [{ topicId: "asc" }, { subtopicId: "asc" }, { id: "asc" }] });
    return rows.map((r) => ({
      subjectId: r.subjectId, topicId: r.topicId, subtopicId: r.subtopicId, skillKey: r.skillKey, language: r.language,
      stem: r.stem, stemHi: r.stemHi, options: r.options as unknown as QuestionInput["options"], correctOption: r.correctOption,
      explanation: r.explanation, explanationHi: r.explanationHi, difficulty: r.difficulty, difficultyBasis: r.difficultyBasis,
      requiredSkill: r.requiredSkill, expectedTimeSec: r.expectedTimeSec, isNumerical: r.isNumerical, origin: r.origin,
      isSynthetic: r.isSynthetic, generator: r.generator, sourceId: r.sourceId, sourceRef: r.sourceRef, paperId: r.paperId,
      verificationStatus: r.verificationStatus, verificationMethod: r.verificationMethod, license: r.license, reviewNotes: r.reviewNotes,
      currentStatus: r.verificationStatus,
    }));
  } finally {
    await prisma.$disconnect();
  }
}

async function main() {
  const topics = arg("topics", "gk")!;
  const from = arg("from", "bank");
  const statuses = (arg("status", "VERIFIED,PROVISIONAL,PENDING_REVIEW")!.split(",").map((s) => s.trim().toUpperCase())) as Verification[];
  const cfg = loadConfigFile();
  const lookup = lookupFromConfig(cfg);
  const keep = topicFilter(topics);

  let qs: SheetQuestion[];
  if (from === "db") qs = await fromDb(statuses);
  else if (from === "bank") {
    qs = [...authoredQuestions((id) => lookup.subjectOfTopic(id)), ...templateQuestions(Number(process.env.SEED_VARIANTS ?? 14))]
      .filter((q) => statuses.includes(q.verificationStatus));
  } else if (from === "pyq") {
    qs = loadPyqQuestions().filter((q) => statuses.includes(q.verificationStatus));
    if (!qs.length) throw new Error(`No past-paper questions found at ${pyqFilePath()}. Set PYQ_FILE to the checked question file.`);
    const paper = arg("paper");
    if (paper) qs = qs.filter((q) => q.paperId?.includes(paper.toLowerCase()));
  } else throw new Error('--from must be "bank", "db" or "pyq"');
  qs = qs.filter((q) => keep(q.topicId));
  // Group by topic order in the syllabus so the reviewer reads one topic at a time.
  const order = new Map(cfg.syllabus.flatMap((s) => s.topics.map((t) => t.id)).map((id, i) => [id, i]));
  qs.sort((a, b) => (order.get(a.topicId) ?? 999) - (order.get(b.topicId) ?? 999) || (a.subtopicId ?? "").localeCompare(b.subtopicId ?? "") || (a.sourceRef ?? "").localeCompare(b.sourceRef ?? "", undefined, { numeric: true }));
  if (!qs.length) throw new Error("No questions match these filters.");

  const stamp = new Date().toISOString().slice(0, 10);
  const out = arg("out", `mp-constable-${from === "pyq" ? "pyq-" : ""}${topics.replace(/[^a-z0-9]+/gi, "-")}-review-${stamp}.xlsx`)!;
  const label = (topics === "gk" ? "General Knowledge" : topics === "all" ? "All subjects" : topics) + (from === "pyq" ? " (past papers)" : "");
  await writeFile(out, await buildReviewWorkbook(qs, cfg, { title: `MP Police Constable question review: ${label}` }));
  const byOrigin = qs.reduce<Record<string, number>>((m, q) => ((m[q.origin] = (m[q.origin] ?? 0) + 1), m), {});
  console.log(`Wrote ${out}: ${qs.length} questions (${Object.entries(byOrigin).map(([k, v]) => `${v} ${k}`).join(", ")}).`);
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; });
