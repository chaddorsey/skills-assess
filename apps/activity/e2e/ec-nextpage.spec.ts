// Plan 028 (unit BR, docs/completion/028-BR.md): "Next page" (plan 019 F6/F6b, `nextpage=1`) on Evolution Readiness,
// whose curriculum's `pageOrder` is the paper's order without the two open pages (contracts ER_PAGE_ORDER).
//
// a1p3 with statements=1 (so our column is there) and nextpage=1: the control is shown, enabled, next a1p4. The student
// presses Play: refused while the run is running ("You can go to the next page when the run is over."). Pause: enabled
// again (evo's facts member counts a paused run as closed: sims/evolution-readiness/facts/runs.ts `erRunOpen`, line 103;
// flood's differs, which is evo's design and not checked here). The press: the page is loaded afresh on a1p4 with every
// switch kept; the record carries on with exactly one new `rung` entry (a1p4), at the last seq + 1; the control on a1p4
// says next a2p2 and counts one change. (Plan 028 INT2: the rename re-homed provisional a1p2 to a1p4 here, so this
// line read "next a1p4"; in the real page order the page after a1p4 is a2p2.)
// Pictures to docs/completion/028-BR-shots/ (ec-nextpage-*.png).
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 180_000;
const SHOTS = new URL("../../../docs/completion/028-BR-shots/", import.meta.url);
const A1P1 = "/?sim=evolution-readiness&page=a1p3&drafts=1&statements=1&nextpage=1";

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const status = (page: Page): Promise<any> => page.evaluate(() => (window as any).__hazbot.pageChange.status());
const nextButton = (page: Page) => page.getByTestId("page-change-next");
const events = async (page: Page, name: string) => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name).length;

test.use({ viewport: { width: 1440, height: 900 } });

test("a1p3 -> a1p4: refused while a run is running, allowed when paused; the page loads afresh and the record carries on", async ({ page, networkGuard }) => {
  test.setTimeout(2 * LOAD_MS + 60_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(A1P1);
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="reset"]')).toHaveCount(1, { timeout: LOAD_MS });
  await expect(nextButton(page)).toBeVisible({ timeout: 30_000 });
  await expect(nextButton(page)).toHaveText("Next page");
  await expect(nextButton(page)).toBeEnabled();
  expect(await status(page)).toMatchObject({ page: "a1p3", next: "a1p4", shown: true, enabled: true, blocked: null, changes: 0 });

  await sim.locator('[data-testid="play"]').click();
  await expect.poll(() => events(page, "ModelStarted"), { timeout: 30_000 }).toBe(1);
  await expect(nextButton(page)).toBeDisabled({ timeout: 30_000 });
  await expect(page.getByTestId("page-change-why")).toHaveText("You can go to the next page when the run is over.");
  expect(await status(page)).toMatchObject({ blocked: "run-open", enabled: false });
  await page.mouse.move(2, 2);
  await page.screenshot({ path: new URL("ec-nextpage-1-running.png", SHOTS).pathname });

  await sim.locator('[data-testid="pause"]').click();
  await expect.poll(() => events(page, "ModelStopped"), { timeout: 30_000 }).toBe(1);
  await expect(nextButton(page)).toBeEnabled({ timeout: 30_000 });

  const lastSeq = (await record(page)).at(-1)!.seq;
  await page.evaluate(() => void ((window as any).__ecOldDocument = true));
  await nextButton(page).click();
  await expect
    .poll(() => page.evaluate(() => !(window as any).__ecOldDocument && !!(window as any).__hazbot?.pageChange).catch(() => false), { timeout: LOAD_MS, intervals: [500] })
    .toBe(true);
  await expect(page.frameLocator(SIM).locator('[data-testid="reset"]')).toHaveCount(1, { timeout: LOAD_MS });
  const url = new URL(page.url());
  expect(url.searchParams.get("page")).toBe("a1p4");
  for (const [k, v] of [["sim", "evolution-readiness"], ["drafts", "1"], ["statements", "1"], ["nextpage", "1"]] as const) expect(url.searchParams.get(k)).toBe(v);
  const rec = await record(page);
  expect(rec.filter((e) => e.kind === "rung").map((e) => e.enteredRung)).toEqual(["a1p3", "a1p4"]);
  expect(rec.find((e) => e.seq === lastSeq + 1)).toMatchObject({ kind: "rung", enteredRung: "a1p4" });
  await expect.poll(() => status(page)).toMatchObject({ page: "a1p4", next: "a2p2", shown: true, changes: 1 });
  await page.mouse.move(2, 2);
  await page.screenshot({ path: new URL("ec-nextpage-2-a1p4.png", SHOTS).pathname });
  expect(errors).toEqual([]);
  expect(networkGuard.violations).toEqual([]);
});
