// Plan 028 (unit BR, docs/completion/028-BR.md): arrival on Evolution Readiness's open page a10p5, the evo counterpart
// of plan 021 OX8 ("arrival and the journey milestone"). Under OX-D11 (b) (docs/plans/2026-12-09-021-feat-open-
// exploration-plan.md, the owner's answer: "Stands alone, reached by a teacher's link"), the open page has no Next page
// into it or out of it; evo's curriculum follows that (`pageOrder` = contracts ER_PAGE_ORDER, open pages left out). What
// arrives with the student is the open deck er-open (plan 020 CX1), only for a student who has not done the activities.
//
//  1. A fresh record at a10p5 with context=1, question=1, nextpage=1, drafts=1: the er-open deck is up alone; the student
//     steps through its 3 slides and presses Start Exploring; the deck's re-open control sits in the central question's
//     band; no Next page control is shown (blocked "no-next-page").
//  2. A fresh record that first dismisses an activity deck (er-i1 on a1p3), then opens a10p5: no deck, and
//     `__hazbot.contextRefused` says the open deck is only for a student who has not done the activities.
// Pictures to docs/completion/028-BR-shots/ (ec-arrival-*.png).
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 180_000;
const SHOTS = new URL("../../../docs/completion/028-BR-shots/", import.meta.url);
const OPEN = "/?sim=evolution-readiness&page=a10p5&drafts=1&context=1&question=1&nextpage=1&statements=1";

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
async function boot(page: Page, url: string) {
  await page.goto(url);
  await expect(page.frameLocator(SIM).locator('[data-testid="reset"]')).toHaveCount(1, { timeout: LOAD_MS });
}

test.use({ viewport: { width: 1440, height: 900 } });

test("a10p5, a fresh record: the open deck alone, then the re-open control in the question band, and no Next page", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 60_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, OPEN);
  await expect(page.getByTestId("context")).toBeVisible({ timeout: 30_000 });
  expect(await page.evaluate(() => (window as any).__hazbot.context.status())).toMatchObject({ deckId: "er-open", kind: "open", withClip: false, steps: 3 });
  for (let i = 1; i < 3; i++) await page.getByTestId("context-next").click();
  await page.mouse.move(2, 2);
  await page.screenshot({ path: new URL("ec-arrival-1-open-deck.png", SHOTS).pathname });
  await page.getByTestId("context-start").click();
  await expect(page.getByTestId("context")).toHaveCount(0);
  const band = page.getByTestId("central-question");
  await expect(band.getByTestId("context-reopen")).toBeVisible({ timeout: 30_000 });
  expect((await record(page)).filter((e) => e.kind === "context").map((e) => [e.deckId, e.phase])).toEqual([
    ["er-open", "shown"],
    ["er-open", "dismissed"],
  ]);
  expect(await page.evaluate(() => (window as any).__hazbot.pageChange.status())).toMatchObject({ page: "a10p5", next: null, shown: false, blocked: "no-next-page" });
  expect(await page.getByTestId("page-change-next").count()).toBe(0);
  await page.screenshot({ path: new URL("ec-arrival-2-started.png", SHOTS).pathname });
  expect(errors).toEqual([]);
  expect(networkGuard.violations).toEqual([]);
});

test("a10p5 after an activity deck: no open deck, and the refusal says why", async ({ page, networkGuard }) => {
  test.setTimeout(2 * LOAD_MS + 60_000);
  await boot(page, "/?sim=evolution-readiness&page=a1p3&drafts=1&context=1");
  await expect(page.getByTestId("context")).toBeVisible({ timeout: 30_000 });
  await page.getByTestId("context-start").click();
  await expect(page.getByTestId("context")).toHaveCount(0);
  await boot(page, OPEN);
  await page.waitForFunction(() => (window as any).__hazbot?.contextRefused !== undefined, undefined, { timeout: 30_000 });
  expect(await page.evaluate(() => (window as any).__hazbot.contextRefused)).toBe(
    "context=1: the open deck er-open is only for a student who has not done the activities (an activity deck is dismissed in this record)",
  );
  expect(await page.getByTestId("context").count()).toBe(0);
  expect((await record(page)).filter((e) => e.kind === "context" && e.deckId === "er-open")).toEqual([]);
  expect(networkGuard.violations).toEqual([]);
});
