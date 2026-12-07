// Plan 018, unit I3 (docs/completion/018-I3.md): the flood opening's scenario caption (the owner's answer c5), on
// a1p7 with `opening=beside`. Plan 018 named this file `opening-why.spec.ts`; the "Why?" at the opening is withdrawn
// by the owner (D16), so the spec covers the caption only and is named for it.
//
// With `drafts=1` and without: the caption is under the clip, unmarked (row W7-caption approved by the owner's wording
// marks, docs/completion/018-W1-marks.md, applied by plan 018 unit W1; before: marked "[draft]" with drafts=1 and no
// caption element without), beside the simulation and not over it. In neither is anything at the opening a "Why?",
// and dismissing the opening writes no `rationale`.
import type { Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 900_000;
const CAPTION = "This is Silverton, a small town on a river. A big rain storm is on the way.";

async function bootTo(page: Page, url: string): Promise<void> {
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.record && !!(window as any).__hazbot?.opening, undefined, { timeout: LOAD_MS });
}
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const overlap = (a: { x: number; y: number; width: number; height: number }, b: { x: number; y: number; width: number; height: number }): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

test.use({ viewport: { width: 1440, height: 900 } });

test("drafts=1: the scenario caption under the clip, unmarked (approved), beside the simulation; no Why? at the opening", async ({ page }) => {
  test.setTimeout(LOAD_MS + 120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await bootTo(page, "/?sim=flooding-model&page=a1p7&opening=beside&drafts=1");
  const opening = page.getByTestId("opening");
  await expect(opening).toBeVisible({ timeout: LOAD_MS });
  const caption = page.getByTestId("opening-caption");
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): W7-caption approved, unmarked (was `${CAPTION} [draft]`, data-wording "draft").
  await expect(caption).toHaveText(CAPTION);
  await expect(caption).not.toHaveAttribute("data-wording");
  expect(await caption.evaluate((el) => el.parentElement?.dataset.testid)).toBe("opening-clip");
  expect(overlap((await caption.boundingBox())!, (await page.locator(SIM).boundingBox())!)).toBe(false);
  await page.getByTestId("opening-to-questions").click();
  await expect(opening).not.toContainText("Why");
  await page.getByTestId("opening-answer-know").fill("invented");
  await page.getByRole("button", { name: "Start Exploring" }).click();
  await expect(opening).toHaveCount(0);
  const rec = await record(page);
  expect(rec.filter((e) => e.kind === "opening" && e.phase === "answer")).toHaveLength(1);
  expect(rec.filter((e) => e.kind === "rationale")).toEqual([]);
  expect(errors).toEqual([]);
});

// Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): W7-caption is approved, so the caption is drawn without
// drafts=1, unmarked (was: "without drafts=1: no caption element (W7 is a draft)", count 0, no "Silverton").
test("without drafts=1: the caption under the clip, unmarked (W7 approved)", async ({ page }) => {
  test.setTimeout(LOAD_MS + 120_000);
  await bootTo(page, "/?sim=flooding-model&page=a1p7&opening=beside");
  await expect(page.getByTestId("opening")).toBeVisible({ timeout: LOAD_MS });
  await expect(page.getByTestId("opening-caption")).toHaveText(CAPTION);
  await expect(page.locator("[data-wording]")).toHaveCount(0);
});
