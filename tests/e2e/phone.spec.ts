/**
 * Phone screens (360 px wide, touch): the menu folds into one button, no page scrolls sideways, and a
 * whole test can be taken with the buttons fixed at the bottom of the screen. Every answer tapped just
 * before "Submit now" must be stored and marked.
 */
import { devices, expect, test, type Page } from "@playwright/test";
import { db, register } from "./helpers";

test.use({ ...devices["Pixel 5"], viewport: { width: 360, height: 760 } });

async function noSideScroll(page: Page) {
  const { sw, vw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, vw: document.documentElement.clientWidth }));
  expect(sw, `${page.url()} scrolls sideways`).toBeLessThanOrEqual(vw);
}

test("a student can use the app and take a whole test on a phone", async ({ page }) => {
  await page.goto("/");
  await noSideScroll(page);
  await register(page, "Phone Student", `phone-${Date.now()}@example.invalid`);

  // The menu is one button; the links open in a panel and close after a tap.
  await expect(page.locator("#menu-panel")).toHaveCount(0);
  await page.getByRole("button", { name: "More" }).click();
  await page.locator("#menu-panel").getByRole("link", { name: /Government updates/ }).click();
  await page.waitForURL(/\/news/);
  await expect(page.locator("#menu-panel")).toHaveCount(0);
  // The bottom bar: Home, Mocks, Results, Progress, More.
  await page.getByRole("navigation", { name: "Quick links" }).getByRole("link", { name: "Progress", exact: true }).click();
  await page.waitForURL(/\/progress/);
  await page.getByRole("link", { name: "Mocks", exact: true }).click();
  await page.waitForURL(/\/mocks/);
  await noSideScroll(page);

  // Slow mobile data: every answer takes a while to reach the server.
  await page.route("**/api/attempts/*/answer", async (route) => {
    await new Promise((r) => setTimeout(r, 400));
    await route.continue();
  });

  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Take the starting test" }).click();
  await page.waitForURL(/\/attempt\//);
  const attemptId = page.url().split("/attempt/")[1].split(/[?#]/)[0];
  const total = await db.mockTestQuestion.count({ where: { mockTest: { attempt: { id: attemptId } } } });
  await noSideScroll(page);

  // Once a test has started, every other page leads back to it.
  await page.goto("/dashboard");
  await page.waitForURL(new RegExp(`/attempt/${attemptId}`));
  // Pause stops the clock; the test opens again (still paused) after leaving, until Continue.
  await page.getByRole("button", { name: "Pause the test" }).click();
  await expect(page.getByRole("dialog", { name: "Test paused" })).toBeVisible();
  await page.goto("/results");
  await page.waitForURL(new RegExp(`/attempt/${attemptId}`));
  await expect(page.getByRole("dialog", { name: "Test paused" })).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Test paused" })).not.toContainText("stopped at 0:00");
  await page.getByRole("button", { name: "Continue test" }).click();
  await expect(page.getByRole("dialog", { name: "Test paused" })).toBeHidden();

  // The bottom buttons are on screen without scrolling.
  const next = page.getByRole("button", { name: "Save & next →" });
  await expect(next).toBeInViewport();
  await page.getByRole("button", { name: /All Qs/ }).click();
  await expect(page.getByRole("dialog", { name: "All questions" })).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).click();

  // A student can report a question that looks wrong without leaving the test.
  await page.getByRole("button", { name: "Report a problem with this question" }).click();
  const report = page.getByRole("dialog", { name: "What is wrong with this question?" });
  await report.getByLabel("Mistake in the question").check();
  await report.getByLabel("Tell us more (optional)").fill("Two options are the same");
  await report.getByRole("button", { name: "Send report" }).click();
  await expect(page.getByRole("status").filter({ hasText: "We will check this question" })).toBeVisible();
  expect(await db.questionReport.count({ where: { attemptId, reason: "QUESTION_MISTAKE" } })).toBe(1);

  for (let i = 0; i < total; i++) {
    await expect(page.getByText(`Question ${i + 1} of ${total}`)).toBeVisible();
    await page.locator("fieldset label").first().click();
    await page.getByRole("button", { name: i === total - 1 ? "Finish" : "Save & next →" }).click();
  }
  await page.getByRole("button", { name: "Submit now" }).click();
  await page.waitForURL(/\/results\/[^/]+\/review/);

  // Answers given right before submitting are all stored and marked.
  const responses = await db.response.findMany({ where: { attemptId } });
  expect(responses.filter((r) => r.selectedOption === null)).toHaveLength(0);
  const attempt = await db.attempt.findUniqueOrThrow({ where: { id: attemptId } });
  expect(attempt.unansweredCount).toBe(0);

  for (const path of ["/exams", "/dashboard", "/progress", "/plan", "/mocks", "/practice", "/syllabus", "/review", "/errors", "/news", "/account", "/results"]) {
    await page.goto(path);
    await noSideScroll(page);
  }
});
