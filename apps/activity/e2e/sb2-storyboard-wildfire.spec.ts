// Plan 025, unit SB-W (docs/plans/2026-12-10-025-feat-storyboard-plan.md, round 5 "SB-wildfire: do it next, and add
// settings chips and stats"; docs/completion/025-SBW.md): the storyboard on wildfire, live, on a2p4 with
// `engine=causal&notebook=1&storyboard=1` (wildfire's shelf and notebook exist only with its engine; 020-WF2.md), at
// 1440x900. The spec plays the student (the simulation's buttons, the notebook's buttons, the pointer); it reads the
// stored storyboard through __hazbot.storyboard.doc() and never calls a handle to make anything happen.
//
//  1. Two sparks, Start; the run ends by itself; Save this run.
//  2. "Add to storyboard" on the run's card: one drawer tile.
//  3. The storyboard opens; the tile is dragged onto the paper (a copy; the tile stays).
//  4. The run card shows its settings chips (the saved-run card's setup lines and the sparks).
//  5. Create Card: an artifact card; its first slot switched to "Map" (the picture shows).
//  6. Flip: the stats side lists the settings, the acres burned per zone, and the length.
// Unit SB-G after the merge (named edits marked "SB-G"; docs/completion/025-SBG.md addendum): the W-SB-wf words
// ("Sparks", "fastest", "Length", "{h} hours") are DRAFT rows of the wording store; this URL has no drafts=1, so the
// sparks chip, the fastest hour and the length are left out (never an id).
// Plan 025, round 6, unit SB-H (named edits marked "SB-H"; docs/completion/025-SBH.md): the four W-SB-wf words are
// approved as drafted, so the sparks chip and the length show again without drafts=1. WF-peak (round 6): a zone's
// hour is the hour its fire stopped growing, whose word is a DRAFT, so without drafts=1 a zone shows its acres only.
// Plan 025, "Owner's answers after round 6", unit SB-I (named edit marked "SB-I"): that word is approved, so each zone
// shows "Burned N acres, stopped growing at hour H".
// Pictures to docs/completion/025-SBW-shots/.
import { mkdirSync } from "node:fs";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 300_000;
const URL_A2P4 = "/?page=a2p4&engine=causal&notebook=1&storyboard=1";
const SHOTS = new URL("../../../docs/completion/025-SBW-shots/", import.meta.url);

const shot = async (page: Page, name: string): Promise<void> => {
  mkdirSync(SHOTS, { recursive: true });
  await page.waitForTimeout(400);
  await page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname });
};
const doc = (page: Page): Promise<any> => page.evaluate(() => (window as any).__hazbot.storyboard.doc());
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());

async function drag(page: Page, from: Locator, x: number, y: number): Promise<void> {
  const b = (await from.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(b.x + b.width / 2 + ((x - b.x - b.width / 2) * i) / 8, b.y + b.height / 2 + ((y - b.y - b.height / 2) * i) / 8);
  await page.waitForTimeout(150);
  await page.mouse.up();
  await page.waitForTimeout(300);
}

test.use({ viewport: { width: 1440, height: 900 } });

test("wildfire: a saved run added to the storyboard, dragged out, Create Card, the map view, chips and stats", async ({ page }) => {
  test.setTimeout(LOAD_MS + 600_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(URL_A2P4, { waitUntil: "commit", timeout: LOAD_MS });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => !!(window as any).__hazbot?.storyboard && (window as any).__hazbot.bridge.ready(), undefined, { timeout: LOAD_MS });
  await page.waitForTimeout(1500);

  // 1. Two sparks (one per zone), Start; the run ends by itself; save it.
  for (const [x, y] of [[560, 450], [1000, 450]] as const) {
    await sim.locator('[data-testid="spark-button"]').click();
    await page.waitForTimeout(400);
    await page.mouse.click(x, y);
    await page.waitForTimeout(600);
  }
  await sim.locator('[data-testid="start-button"]').click();
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "SimulationEnded"), { timeout: 300_000, intervals: [2000] }).toBe(true);
  const save = page.locator('[data-testid="saved-runs-save-run"]').first();
  await expect(save).toBeVisible({ timeout: 60_000 });
  await save.click();
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "saved").length, { timeout: 60_000 }).toBe(1);
  await page.keyboard.press("Escape");
  const item = (await record(page)).find((e) => e.kind === "saved").item as string;

  // 2. Add to storyboard on the run's card (the Runs tab: a posed statement may have brought Claims back).
  await page.getByTestId("notebook-tab-runs").click();
  const add = page.locator(`[data-testid="story-add"][data-story-ref="${item}"]`);
  await expect(add).toBeVisible();
  await add.click();
  await expect.poll(async () => (await doc(page)).drawer).toEqual([{ kind: "run", ref: item }]);

  // 3. Open; drag the tile onto the paper once the panel has slid in.
  await page.getByTestId("storyboard-toggle").click();
  const panel = page.getByTestId("storyboard-panel");
  await expect(panel).toBeVisible();
  await expect.poll(async () => (await panel.boundingBox())?.x ?? 9999, { timeout: 10_000 }).toBeLessThan(120);
  await page.waitForTimeout(500);
  const tile = page.getByTestId("storyboard-drawer-tile").first();
  await expect(tile.getByTestId("story-card-graph")).toBeVisible();
  const blocks = async (): Promise<any[]> => (await doc(page)).pages[0].blocks;
  for (let i = 0; i < 3 && (await blocks()).length === 0; i++) await drag(page, tile, 500, 260);
  await expect.poll(async () => (await blocks()).map((b) => b.kind)).toEqual(["run"]);
  await expect(page.getByTestId("storyboard-drawer-tile")).toHaveCount(1);

  // 4. The run card's chips.
  const runCard = page.getByTestId("sbc-run").first();
  const chips = runCard.locator(".sbc-chip");
  // SB-G (named edit; was ending "Sparks: 2"): the sparks chip needs a draft word.
  // SB-H (named edit; was without "Sparks: 2"): W-SB-wf-sparks is approved (round 6).
  await expect(chips).toHaveText(["Zone 1: Plains, Shrub, Mild Drought", "Zone 2: Plains, Shrub, Mild Drought", "Wind 0 mph", "Sparks: 2"]);
  await shot(page, "1-run-card-chips");

  // 5. Create Card; the first slot to "Map".
  await runCard.locator('[data-action="create-card"]').click();
  await expect.poll(async () => (await blocks()).map((b) => b.kind)).toEqual(["run", "artifact"]);
  const art = page.getByTestId("sbc-artifact").first();
  const pick = art.locator('[data-action="view"]').first();
  await expect(pick.locator("option")).toContainText(["Area burned over time", "Map"]);
  await pick.selectOption({ label: "Map" });
  await expect.poll(async () => (await blocks())[1].views[0]).toBe("picture:end");
  await expect(art.locator(".sbc-slot-view img").first()).toBeVisible();
  await shot(page, "2-artifact-map");

  // 6. Flip: the stats.
  await art.locator('[data-action="flip"]').first().click();
  const stats = art.getByTestId("sbc-stats");
  await expect(stats).toBeVisible();
  const lines = await stats.locator("dt, dd").allTextContents();
  // SB-G (named edit; was with "Sparks", "2", a zone "..., fastest at hour N" and "N hours"): those need draft words.
  // SB-H (named edit; was the first 6 lines, a bare "Burned N acres" and no "fastest", "hours" or "Sparks"): the
  // W-SB-wf words are approved (round 6), so "Sparks" "2" and "Length" "N hours" show; never an id or a draft mark.
  expect(lines.slice(0, 8)).toEqual(["Zone 1", "Plains, Shrub, Mild Drought", "Zone 2", "Plains, Shrub, Mild Drought", "Wind 0 mph", "", "Sparks", "2"]);
  // SB-H (WF-peak): the zone's hour is now the hour it stopped growing, a DRAFT word (W-SB-wf-stopped); this URL has
  // no drafts=1, so that part is left out, and "fastest" is no longer shown.
  // Plan 025, "Owner's answers after round 6", unit SB-I (named edit; was a bare "Burned N acres" zone line and no
  // "stopped growing"): W-SB-wf-stopped is approved ("approve 1&2", item 1). The run ended by itself and both zones
  // burned, so each zone line reads "Burned N acres, stopped growing at hour H"; still never "fastest".
  expect(lines.filter((t) => /^Burned [\d,]+ acres, stopped growing at hour \d+$/.test(t))).toHaveLength(2);
  expect(lines.some((t) => /fastest/.test(t))).toBe(false);
  expect(lines.slice(-2)[0]).toBe("Length");
  expect(lines.slice(-1)[0]).toMatch(/^\d+ hours$/);
  expect(lines.some((t) => /W-SB|\[draft\]/.test(t))).toBe(false);
  await shot(page, "3-flipped-stats");
  expect(errors).toEqual([]);
});
