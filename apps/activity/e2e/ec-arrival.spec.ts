// Plan 028 (unit BR, docs/completion/028-BR.md): arrival on Evolution Readiness's open page a10p5, the evo counterpart
// of plan 021 OX8 ("arrival and the journey milestone"). Under OX-D11 (b) (docs/plans/2026-12-09-021-feat-open-
// exploration-plan.md, the owner's answer: "Stands alone, reached by a teacher's link"), the open page has no Next page
// into it or out of it; evo's curriculum follows that (`pageOrder` = contracts ER_PAGE_ORDER, open pages left out). What
// arrives with the student is the open deck er-open (plan 020 CX1), only for a student who has not done the activities.
//
//  Plan 028, unit SQ (docs/completion/028-SQ.md; was: the open deck er-open on a10p5, and a refusal after an activity
//  deck): there is no open deck any more. The ten decks are the real activities' (er-a1 … er-a10); activity 10's deck
//  er-a10 is a10p5's (a10p5 is no longer an open page: it carries CQ-E-a10) and re-opens on the open pages a10p8, a10p9.
//  1. A fresh record at a10p8 with context=1, question=1, nextpage=1, drafts=1: no deck comes up (a10p8 is no deck's
//     page; the refusal says so); the deck's re-open control sits in the central question's band and puts er-a10 up;
//     no Next page control is shown (blocked "no-next-page").
//  2. a10p5, a fresh record: er-a10 is up alone (4 slides), as any activity deck.
// Pictures to docs/completion/028-BR-shots/ (ec-arrival-*.png).
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 180_000;
const SHOTS = new URL("../../../docs/completion/028-BR-shots/", import.meta.url);
// Plan 028, unit AP (named edit; was page=a10p8): a10p8 carries CQ-E-a10 since AP (the real page's fixed challenge); the
// one open page is a10p9. er-a10 now ends on its approved question card, so it has 5 steps (was 4). NOT RUN (no
// browser in unit AP); edited by reasoning.
const OPEN = "/?sim=evolution-readiness&page=a10p9&drafts=1&context=1&question=1&nextpage=1&statements=1";

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
async function boot(page: Page, url: string) {
  await page.goto(url);
  await expect(page.frameLocator(SIM).locator('[data-testid="reset"]')).toHaveCount(1, { timeout: LOAD_MS });
}

test.use({ viewport: { width: 1440, height: 900 } });

test("a10p9, a fresh record: no deck at load, the re-open control in the question band puts er-a10 up, and no Next page", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 60_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await boot(page, OPEN);
  const band = page.getByTestId("central-question");
  await expect(band.getByTestId("context-reopen")).toBeVisible({ timeout: 30_000 });
  expect(await page.getByTestId("context").count()).toBe(0);
  expect(await page.evaluate(() => (window as any).__hazbot.contextRefused)).toBe('context=1: no context deck on page "a10p9" of "evolution-readiness"');
  // Plan 028 FIN: polled, with the address printed (added after queue run fin1, whose `.status` of undefined was first
  // read as this handle's; fin2 showed the handle present at once and the failure on `__hazbot.context`, below).
  console.log("ARRIVAL-AT-LOAD", JSON.stringify(await page.evaluate(() => ({ href: location.href, pageChange: Boolean((window as any).__hazbot?.pageChange), context: (window as any).__hazbot?.context?.status?.() ?? null }))));
  await expect.poll(() => page.evaluate(() => (window as any).__hazbot.pageChange?.status() ?? null), { timeout: 30_000, intervals: [250] }).toMatchObject({ page: "a10p9", next: null, shown: false, blocked: "no-next-page" });
  expect(await page.getByTestId("context").count()).toBe(0);
  expect(await page.getByTestId("page-change-next").count()).toBe(0);
  await page.mouse.move(2, 2);
  await page.screenshot({ path: new URL("ec-arrival-1-open-page.png", SHOTS).pathname });
  await band.getByTestId("context-reopen").click();
  await expect(page.getByTestId("context")).toBeVisible();
  // Plan 028 FIN (was `__hazbot.context.status()`): a deck put up by the re-open control has no `__hazbot.context`
  // handle (features/opening.ts sets it only in mountWithContext, the deck of the page's own; queue runs fin1 and fin2
  // failed on `.status` of undefined). The deck is read from the page instead, as ec-context.spec.ts's a1p4 test does:
  // five dots (four slides and the approved question card); the record's entries below name er-a10.
  await expect(page.getByTestId("context-dot")).toHaveCount(5);
  await page.getByTestId("context-start").click();
  await expect(page.getByTestId("context")).toHaveCount(0);
  expect((await record(page)).filter((e) => e.kind === "context")).toEqual([
    expect.objectContaining({ deckId: "er-a10", phase: "shown", trigger: "reopen" }),
    expect.objectContaining({ deckId: "er-a10", phase: "dismissed" }),
  ]);
  await page.screenshot({ path: new URL("ec-arrival-2-started.png", SHOTS).pathname });
  expect(errors).toEqual([]);
  expect(networkGuard.violations).toEqual([]);
});

test("a10p5, a fresh record: er-a10 is up alone, as any activity deck", async ({ page, networkGuard }) => {
  test.setTimeout(LOAD_MS + 60_000);
  await boot(page, "/?sim=evolution-readiness&page=a10p5&drafts=1&context=1");
  await expect(page.getByTestId("context")).toBeVisible({ timeout: 30_000 });
  expect(await page.evaluate(() => (window as any).__hazbot.context.status())).toMatchObject({ deckId: "er-a10", kind: "activity", withClip: false, steps: 5 });
  expect(networkGuard.violations).toEqual([]);
});
