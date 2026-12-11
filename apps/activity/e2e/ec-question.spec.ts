// Plan 023, unit EC9 (section 8 EC9; section 9 item 7; queue submission Q1): the central question on Evolution
// Readiness's pages, with question=1 and drafts=1 (every question is PROPOSED, plan 023 D3; the curriculum's questions
// member exists on a page only when its address carries drafts=1, best guess BG40).
//
//  1. a4p3 (investigation i4): the band shows i4's question; the record holds one `question-set` entry, source
//     "activity", activity "i4".
//  2. a10p5 (an open page): the student follows the link "Not sure? Pick a question to work on [draft]" and presses the
//     second of the four questions; the record holds one `question-set`, source "chosen", activity "i2", and the band
//     shows that question.
// Plan 028, unit QK (DEC-bg39; docs/completion/028-QK.md): the activities were "a104" and "a102" (plan 023 BG39 keyed
// the investigations a101 … a104); evidence/question.ts now accepts i1 … i4, so the entries name the investigation.
// The spec types and clicks where a student would; it waits on rendered elements and the record.
import type { Page } from "@playwright/test";
import { EVO_QUESTIONS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 180_000;
const URL = (page: string) => `/?sim=evolution-readiness&page=${page}&question=1&drafts=1`;
const textOf = (inv: string) => EVO_QUESTIONS.find((q) => q.activity === inv)!.text;

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const sets = async (page: Page) => (await record(page)).filter((e) => e.kind === "question-set");

async function boot(page: Page, id: string): Promise<void> {
  await page.goto(URL(id));
  await expect(page.frameLocator(SIM).locator('[data-testid="reset"]')).toHaveCount(1, { timeout: LOAD_MS });
}

test.use({ viewport: { width: 1440, height: 900 } });

test("a4p3: the band shows investigation i4's question; one question-set entry, activity i4", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 60_000);
  await boot(page, "a4p3");
  await expect(page.getByTestId("central-question")).toHaveAttribute("data-kind", "activity", { timeout: 30_000 });
  await expect(page.getByTestId("cq-text")).toContainText(textOf("i4"));
  await expect.poll(async () => (await sets(page)).length, { timeout: 30_000 }).toBe(1);
  expect((await sets(page))[0]).toMatchObject({ source: "activity", activity: "i4" });
  expect(networkGuard.violations).toEqual([]);
});

test("a10p5 (open): choosing the second question records source chosen, activity i2, and shows it", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 60_000);
  await boot(page, "a10p5");
  await expect(page.getByTestId("central-question")).toHaveAttribute("data-kind", "open", { timeout: 30_000 });
  await page.getByTestId("cq-choose-link").click();
  const choices = page.getByTestId("cq-choice");
  await expect(choices).toHaveCount(4);
  await choices.nth(1).click();
  await expect.poll(async () => (await sets(page)).length, { timeout: 30_000 }).toBe(1);
  expect((await sets(page))[0]).toMatchObject({ source: "chosen", activity: "i2" });
  await expect(page.getByTestId("cq-text")).toContainText(textOf("i2"));
  expect(networkGuard.violations).toEqual([]);
});
