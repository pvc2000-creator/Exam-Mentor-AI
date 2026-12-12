/**
 * Real past-paper (previous-year) questions for MP Police Constable. Server and script use only.
 *
 * The paper and source records live in the repository (data/questions/pyq-papers.json). The question text
 * does not: the papers belong to the exam board and coaching sites, so the checked question file is kept
 * outside the public repository and passed in with PYQ_FILE (default data/questions/pyq/questions.json,
 * which git ignores). Every question in that file is PENDING_REVIEW: it reaches mock tests only after the
 * reviewer approves it in the review sheet.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import papersFile from "../../../data/questions/pyq-papers.json";
import type { PrismaClient } from "@prisma/client";
import type { QuestionInput } from "./types";

export const DEFAULT_PYQ_FILE = "data/questions/pyq/questions.json";

export interface PyqSource {
  id: string;
  title: string;
  organization: string;
  license: string;
  allowsRepublish: boolean;
  notes: string;
}

export interface PyqPaper {
  id: string;
  title: string;
  year: number;
  cycle: string;
  shift: string;
  sourceId: string;
  isVerified: boolean;
  notes: string;
}

export const PYQ_SOURCES: PyqSource[] = papersFile.sources;
export const PYQ_PAPERS: PyqPaper[] = papersFile.papers;

export function pyqFilePath(file = process.env.PYQ_FILE) {
  return path.resolve(file || DEFAULT_PYQ_FILE);
}

/** Reads the checked past-paper file. Returns [] when the file is not on this machine. */
export function loadPyqQuestions(file?: string): QuestionInput[] {
  const p = pyqFilePath(file);
  if (!existsSync(p)) return [];
  const data = JSON.parse(readFileSync(p, "utf8")) as { questions?: QuestionInput[] } | QuestionInput[];
  const list = Array.isArray(data) ? data : (data.questions ?? []);
  // Never let a file promote itself: past-paper questions always start waiting for review.
  return list.map((q) => ({ ...q, verificationStatus: "PENDING_REVIEW" as const }));
}

/** Creates or updates the past-paper sources and papers, so questions can point at them. */
export async function upsertPyqPapers(db: Pick<PrismaClient, "source" | "paperRecord">) {
  for (const { id, ...rest } of PYQ_SOURCES) await db.source.upsert({ where: { id }, create: { id, ...rest }, update: rest });
  for (const { id, ...rest } of PYQ_PAPERS) await db.paperRecord.upsert({ where: { id }, create: { id, ...rest }, update: rest });
}
