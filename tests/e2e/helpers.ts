import { expect, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { E2E_DB } from "../../playwright.config";

/** Direct database access for the test oracle (which option is correct) and for checking stored state. */
export const db = new PrismaClient({ datasourceUrl: E2E_DB });

export async function shot(page: Page, name: string) {
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `docs/screenshots/${name}.png`, fullPage: true });
}

export async function register(page: Page, name: string, email: string) {
  await page.goto("/register");
  await page.getByLabel("Full name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("synthetic-pass-123");
  await page.getByRole("button", { name: /create account/i }).click();
  // New students first choose their exam; only open exams have mocks.
  await page.waitForURL(/\/exams/);
  await page.getByRole("button", { name: /MP Police Constable/ }).click();
  await page.waitForURL(/\/dashboard/);
}

/** Starts a "Practise old mistakes" mock (the personalised one) from the Mocks page. */
export async function startPersonalised(page: Page) {
  await page.goto("/mocks?type=ADAPTIVE_WEAKNESS");
  await page.getByTestId("start-test").click();
  await page.waitForURL(/\/attempt\//);
}

export type Decide = (q: { topicId: string; correct: string; position: number }) => { pick: "correct" | "wrong" | "skip"; waitMs?: number };

/** Answers an open attempt through the exam UI, using the database only to know the right option. */
/**
 * Walks the post-mock review: on each wrong answer, opens the one-line "Error log" button next to the
 * question number and tags `errorType` (a list item label). Tagging is optional, but the test tags every
 * wrong answer so the student's own reasons drive the result. The last step opens the result.
 */
export async function completeReview(page: Page, errorType = "Didn't know how to solve it", opts: { shotAtWrong?: string } = {}) {
  await page.waitForURL(/\/results\/[^/]+\/review/, { timeout: 60_000 });
  let shotTaken = false;
  for (let guard = 0; guard < 250; guard++) {
    const logBtn = page.getByTestId("error-log-button");
    const finish = page.getByRole("button", { name: "See my result" });
    if ((await logBtn.isVisible()) && /Error log/.test((await logBtn.textContent()) ?? "")) {
      await logBtn.click();
      if (opts.shotAtWrong && !shotTaken) { await shot(page, opts.shotAtWrong); shotTaken = true; }
      await page.getByRole("option").filter({ hasText: new RegExp(`^${errorType.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`) }).getByRole("button").click();
      await expect(page.getByText(/^✓ Saved/)).toBeVisible();
    }
    if (await finish.isVisible()) {
      await finish.click();
      break;
    }
    await page.getByRole("button", { name: "Next question" }).click();
  }
  await page.waitForURL(/\/results\/[^/]+$/, { timeout: 60_000 });
}

export async function answerAttempt(page: Page, decide: Decide, opts: { screenshotAt?: number; name?: string; errorType?: string; reviewShot?: string } = {}) {
  await page.waitForURL(/\/attempt\//);
  const attemptId = page.url().split("/attempt/")[1].split(/[?#]/)[0];
  const mtqs = await db.mockTestQuestion.findMany({ where: { mockTest: { attempt: { id: attemptId } } }, orderBy: { position: "asc" } });
  // The page orders questions by position.
  await expect(page.getByText(`Question 1 of ${mtqs.length}`)).toBeVisible();
  const plan: Array<{ topicId: string; pick: string; correct: string }> = [];
  for (let i = 0; i < mtqs.length; i++) {
    const m = mtqs[i];
    await expect(page.getByText(`Question ${i + 1} of ${mtqs.length}`)).toBeVisible();
    const d = decide({ topicId: m.topicIdSnapshot, correct: m.correctOptionSnapshot, position: m.position });
    if (d.waitMs) await page.waitForTimeout(d.waitMs);
    if (d.pick !== "skip") {
      const key = d.pick === "correct" ? m.correctOptionSnapshot : m.correctOptionSnapshot === "A" ? "B" : "A";
      await page.locator("fieldset label").filter({ hasText: new RegExp(`^${key}\\.`) }).click();
      plan.push({ topicId: m.topicIdSnapshot, pick: key, correct: m.correctOptionSnapshot });
    } else plan.push({ topicId: m.topicIdSnapshot, pick: "", correct: m.correctOptionSnapshot });
    if (opts.screenshotAt === i && opts.name) {
      await page.getByRole("button", { name: /mark for review/i }).click();
      await shot(page, opts.name);
    }
    if (i < mtqs.length - 1) await page.getByRole("button", { name: /save & next/i }).click();
  }
  await page.getByRole("button", { name: "Finish" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Submit now" }).click();
  await completeReview(page, opts.errorType, { shotAtWrong: opts.reviewShot });
  return { attemptId, plan, correct: plan.filter((p) => p.pick === p.correct).length, unanswered: plan.filter((p) => !p.pick).length };
}

export async function topicStates(userEmail: string) {
  const u = await db.user.findUniqueOrThrow({ where: { email: userEmail } });
  const rows = await db.studentSkillState.findMany({ where: { userId: u.id, level: "TOPIC" }, orderBy: { nodeId: "asc" } });
  return { user: u, rows };
}

export async function latestMock(userId: string) {
  return db.mockTest.findFirstOrThrow({ where: { userId }, orderBy: { createdAt: "desc" }, include: { questions: true } });
}
