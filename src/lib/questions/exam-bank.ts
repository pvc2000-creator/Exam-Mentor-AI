/**
 * Loads the AI-authored question files of the exams added after MP Constable (UPSC, MPPSC, UPPSC,
 * Railways, Banking): data/questions/authored-<exam>.json. Every stem in them is original. Computed maths
 * and reasoning items (marked m = DETERMINISTIC_COMPUTATION) have generator-calculated answers; the rest
 * are AI-authored facts awaiting human review. All import as PROVISIONAL. Server and scripts only (uses fs).
 */
import fs from "node:fs";
import path from "node:path";
import type { QuestionInput, Verification, VerificationMethodT } from "./types";
import { AUTHORED_SOURCE_ID } from "./bank";

const KEYS = ["A", "B", "C", "D", "E", "F"] as const;
const EXPECTED_TIME = { EASY: 30, MEDIUM: 45, HARD: 60 } as const;

interface ExamAuthoredItem {
  t: string; st: string; k: string; d: "EASY" | "MEDIUM" | "HARD";
  q: string; qh?: string; o: string[]; oh?: string[]; a: number; e: string; eh?: string;
  s?: Verification; n?: string; m?: VerificationMethodT;
}
interface ExamAuthoredFile {
  meta: { examCode: string; author: string; license: string };
  items: ExamAuthoredItem[];
}

export function examAuthoredFile(fileName: string, dir = path.join(process.cwd(), "data/questions")): ExamAuthoredFile {
  return JSON.parse(fs.readFileSync(path.join(dir, fileName), "utf8")) as ExamAuthoredFile;
}

export function examAuthoredQuestions(file: ExamAuthoredFile, subjectOfTopic: (topicId: string) => string | undefined): QuestionInput[] {
  return file.items.map((it) => {
    const computed = it.m === "DETERMINISTIC_COMPUTATION";
    // Only a plain number counts as a numerical answer (not a ratio, fraction or worded option).
    const numerical = computed && /^[₹\-\d.,\s%]+$/.test(it.o[it.a]);
    return {
      subjectId: subjectOfTopic(it.t) ?? "unknown",
      topicId: it.t,
      subtopicId: it.st,
      skillKey: it.k,
      language: "EN",
      stem: it.q,
      stemHi: it.qh ?? null,
      options: it.o.map((text, i) => ({
        key: KEYS[i],
        text,
        ...(it.oh?.[i] && it.oh[i] !== text ? { textHi: it.oh[i] } : {}),
        ...(i === it.a ? { rationale: "Correct." } : {}),
      })),
      correctOption: KEYS[it.a],
      explanation: it.e,
      explanationHi: it.eh ?? null,
      difficulty: it.d,
      difficultyBasis: computed
        ? "Generator rubric: steps and number size set the level"
        : "Rubric: EASY = direct recall of a core fact; MEDIUM = recall with a common confusable or a two-statement check; HARD = less common fact, three or more statements, or a frequent mix-up",
      requiredSkill: it.k,
      expectedTimeSec: EXPECTED_TIME[it.d],
      isNumerical: numerical,
      origin: "AI_AUTHORED",
      isSynthetic: true,
      generator: file.meta.author,
      sourceId: AUTHORED_SOURCE_ID,
      verificationStatus: it.s ?? "PROVISIONAL",
      verificationMethod: it.m ?? "AUTOMATED_CHECKS",
      license: file.meta.license,
      reviewNotes: it.n ?? (computed ? "Answer computed by the generator; wording awaits human review." : "AI-authored; passed structural checks; awaiting independent human review."),
    };
  });
}
