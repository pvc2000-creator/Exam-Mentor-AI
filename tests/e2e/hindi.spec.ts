/**
 * Hindi on a phone (360 px): one button switches every page to Hindi, the choice sticks across pages,
 * a whole test + mistake review can be done in Hindi, and no page scrolls sideways in either language.
 */
import { devices, expect, test, type Page } from "@playwright/test";
import { db, register, shot } from "./helpers";

test.use({ ...devices["Pixel 5"], viewport: { width: 360, height: 760 } });

async function noSideScroll(page: Page) {
  const { sw, vw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, vw: document.documentElement.clientWidth }));
  expect(sw, `${page.url()} scrolls sideways`).toBeLessThanOrEqual(vw);
}

test("a student can switch to Hindi and use the whole mistake loop in Hindi on a phone", async ({ page }) => {
  await register(page, "Hindi Student", `hindi-${Date.now()}@example.invalid`);

  // One tap switches the page to Hindi, and the choice is kept for the next pages.
  await page.locator("[data-testid=language-toggle]:visible").first().click();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(page.getByRole("button", { name: "शुरुआती टेस्ट दें" })).toBeVisible();
  await expect(page.getByText("एमपी पुलिस कॉन्स्टेबल").first()).toBeVisible();
  await noSideScroll(page);
  await shot(page, "hi-dashboard");
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("हर गलती");
  await noSideScroll(page);

  // Take the starting test in Hindi: the first 3 answers wrong, the rest right.
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "शुरुआती टेस्ट दें" }).click();
  await page.waitForURL(/\/attempt\//);
  await noSideScroll(page);
  const attemptId = page.url().split("/attempt/")[1].split(/[?#]/)[0];
  const mtqs = await db.mockTestQuestion.findMany({ where: { mockTest: { attempt: { id: attemptId } } }, orderBy: { position: "asc" } });
  for (const [i, m] of mtqs.entries()) {
    await expect(page.getByText(`प्रश्न ${i + 1} / ${mtqs.length}`)).toBeVisible();
    const key = i < 3 ? (m.correctOptionSnapshot === "A" ? "B" : "A") : m.correctOptionSnapshot;
    await page.locator("fieldset label").filter({ hasText: new RegExp(`^${key}\\.`) }).click();
    await page.getByRole("button", { name: i === mtqs.length - 1 ? "समाप्त करें" : "सेव करें, आगे →" }).click();
  }
  await page.getByRole("button", { name: "अभी जमा करें" }).click();

  // Review in Hindi: each wrong answer shows the correction; the one-line error log button next to the
  // question number opens the list of reasons, and one tap saves it.
  await page.waitForURL(/\/results\/[^/]+\/review/, { timeout: 60_000 });
  await noSideScroll(page);
  let tagged = 0;
  for (let guard = 0; guard < 120; guard++) {
    const logBtn = page.getByTestId("error-log-button");
    const nextBtn = page.getByRole("button", { name: /^अगला प्रश्न|मेरा रिज़ल्ट देखें/ }).last();
    await expect(nextBtn).toBeVisible();
    if ((await logBtn.isVisible()) && /गलती का कारण/.test((await logBtn.textContent()) ?? "")) {
      await expect(page.getByText(/^AI अनुमान:/)).toBeVisible();
      await logBtn.click();
      await expect(page.getByRole("listbox")).toBeVisible();
      if (tagged === 0) await shot(page, "hi-review");
      await page.getByRole("option").first().getByRole("button").click();
      await expect(page.getByText(/^✓ सेव हुआ/)).toBeVisible();
      tagged++;
    }
    const finish = page.getByRole("button", { name: /मेरा रिज़ल्ट देखें/ }).last();
    if (tagged >= 3 && (await finish.isVisible())) { await finish.click(); break; }
    if (tagged >= 3) { await page.getByRole("button", { name: /सीधे रिज़ल्ट देखें/ }).click(); break; }
    const qLabel = page.locator("main span").filter({ hasText: /^Q\d+$/ }).first();
    const before = await qLabel.textContent();
    await nextBtn.click();
    await expect(qLabel).not.toHaveText(before ?? "");
  }
  expect(tagged).toBe(3);
  await page.waitForURL(/\/results\/[^/]+$/, { timeout: 60_000 });
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await noSideScroll(page);
  await shot(page, "hi-result");

  const resultUrl = new URL(page.url()).pathname;
  for (const sub of ["mistakes", "questions", "next", "subjects", "speed", "progress"]) {
    await page.goto(`${resultUrl}/${sub}`);
    await noSideScroll(page);
    if (sub === "mistakes" || sub === "next") await shot(page, `hi-result-${sub}`);
  }
  for (const path of ["/dashboard", "/plan", "/mocks", "/practice", "/syllabus", "/review", "/errors", "/news", "/account", "/results"]) {
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("lang", "hi");
    await noSideScroll(page);
    if (path === "/plan" || path === "/dashboard") await shot(page, `hi-${path.slice(1)}`);
  }

  await page.goto("/account");
  await expect(page.getByLabel("आपका पासवर्ड")).toBeVisible();
  await page.goto("/no-such-page");
  await expect(page.getByRole("heading", { name: "यह पेज नहीं मिला" })).toBeVisible();
  await page.goto("/dashboard");

  // Switching back is one tap too.
  await page.locator("[data-testid=language-toggle]:visible").first().click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test.describe("signed out, smallest phones", () => {
  test.use({ viewport: { width: 320, height: 700 } });
  test("the home page header fits at 320px in both languages", async ({ page }) => {
    await page.goto("/");
    await noSideScroll(page);
    await page.locator("[data-testid=language-toggle]:visible").first().click();
    await expect(page.locator("html")).toHaveAttribute("lang", "hi");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("हर गलती");
    await noSideScroll(page);
    await page.goto("/login");
    await noSideScroll(page);
  });
});
