/**
 * The student's own study plan. Items are stored as Recommendation rows with kind "MY_PLAN" (no database
 * change needed). The mentor's own suggestions are replaced after every test; these rows never are.
 */
import { prisma } from "./db";
import { expectedMocks, expectedPractice, istDay, planPhases, planStatus, type PlanPhase, type PlanStatus } from "../engine/coach";

export const MY_PLAN = "MY_PLAN";
const MAX_ITEMS = 50;

export function myPlan(userId: string) {
  return prisma.recommendation.findMany({ where: { userId, kind: MY_PLAN, status: { in: ["ACTIVE", "COMPLETED"] } }, orderBy: [{ status: "asc" }, { createdAt: "asc" }], take: MAX_ITEMS });
}

export async function addPlanItem(userId: string, raw: string, nodeId: string | null = null) {
  const title = raw.replace(/\s+/g, " ").trim().slice(0, 200);
  if (!title) return;
  const count = await prisma.recommendation.count({ where: { userId, kind: MY_PLAN, status: "ACTIVE" } });
  if (count >= MAX_ITEMS) return;
  const dup = await prisma.recommendation.findFirst({ where: { userId, kind: MY_PLAN, status: "ACTIVE", title } });
  if (dup) return;
  await prisma.recommendation.create({ data: { userId, kind: MY_PLAN, nodeId, title, reason: "", priority: 0 } });
}

export async function setPlanItem(userId: string, id: string, action: "done" | "undo" | "remove") {
  const status = action === "done" ? "COMPLETED" : action === "undo" ? "ACTIVE" : "DISMISSED";
  await prisma.recommendation.updateMany({ where: { id, userId, kind: MY_PLAN }, data: { status } });
}

// ---- Plan by exam date (Aqua, 2026-12-19) ----------------------------------------------------------


const DAY_MS = 86_400_000;

export async function savePlanSetup(userId: string, examDate: Date, dailyHours: number, now = new Date()) {
  const hours = Math.min(12, Math.max(1, Math.round(dailyHours)));
  const current = await prisma.user.findUnique({ where: { id: userId }, select: { planStartedAt: true } });
  await prisma.user.update({ where: { id: userId }, data: { examDate, dailyHours: hours, planStartedAt: current?.planStartedAt ?? now } });
}

export type PlanOverview = {
  examDate: Date;
  dailyHours: number;
  totalDays: number;
  day: number;
  daysLeft: number;
  phases: PlanPhase[];
  phase: PlanPhase;
  status: PlanStatus;
  done: { practice: number; mocks: number; today: { practice: number; mocks: number } };
  expected: { practice: number; mocks: number };
  /** When behind: what is left, spread over the days that remain. */
  catchUp: { practicePerWeek: number; mocksPerWeek: number } | null;
  idleDays: number;
};

export async function planOverview(userId: string, now = new Date()): Promise<PlanOverview | null> {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { examDate: true, dailyHours: true, planStartedAt: true } });
  if (!u?.examDate || !u.dailyHours) return null;
  const start = u.planStartedAt ?? now;
  const totalDays = Math.max(4, istDay(u.examDate) - istDay(start) + 1);
  const day = Math.min(totalDays, Math.max(1, istDay(now) - istDay(start) + 1));
  const daysLeft = Math.max(0, istDay(u.examDate) - istDay(now));
  const phases = planPhases(totalDays);
  const phase = [...phases].reverse().find((p) => day >= p.startDay) ?? phases[0];
  const since = await prisma.attempt.findMany({
    where: { userId, status: { not: "IN_PROGRESS" }, submittedAt: { gte: new Date(start.getTime() - DAY_MS) } },
    select: { submittedAt: true, mockTest: { select: { type: true } } },
    orderBy: { submittedAt: "desc" },
  });
  const isPractice = (t: string) => t === "TOPIC_PRACTICE" || t === "ADAPTIVE_WEAKNESS" || t === "REVISION" || t === "SUBJECT";
  const isMock = (t: string) => t === "FULL_LENGTH" || t === "MIXED" || t === "DIAGNOSTIC";
  const today = istDay(now);
  const done = {
    practice: since.filter((a) => isPractice(a.mockTest.type)).length,
    mocks: since.filter((a) => isMock(a.mockTest.type)).length,
    today: {
      practice: since.filter((a) => isPractice(a.mockTest.type) && istDay(a.submittedAt!) === today).length,
      mocks: since.filter((a) => isMock(a.mockTest.type) && istDay(a.submittedAt!) === today).length,
    },
  };
  const expected = { practice: expectedPractice(phases, day), mocks: expectedMocks(phases, day) };
  const status = planStatus(done, expected);
  const finalExpected = { practice: expectedPractice(phases, totalDays), mocks: expectedMocks(phases, totalDays) };
  const weeksLeft = Math.max(1, daysLeft / 7);
  const catchUp = status === "BEHIND"
    ? {
        practicePerWeek: Math.ceil(Math.max(0, finalExpected.practice - done.practice) / weeksLeft),
        mocksPerWeek: Math.ceil(Math.max(0, finalExpected.mocks - done.mocks) / weeksLeft),
      }
    : null;
  const lastAt = since[0]?.submittedAt;
  const idleDays = lastAt ? today - istDay(lastAt) : day - 1;
  return { examDate: u.examDate, dailyHours: u.dailyHours, totalDays, day, daysLeft, phases, phase, status, done, expected, catchUp, idleDays };
}
