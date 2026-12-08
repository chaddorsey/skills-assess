// Plan 019, unit F3 (docs/completion/019-F3.md): glosses on wildfire, behind glosses=1, on the real page a2p3.
// Plan: docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md, "F3". Feature: apps/activity/src/
// features/glosses.ts; table: apps/activity/src/curricula/wildfire-830/glosses.ts (generated from
// docs/pedagogy/store/authored/glosses-wildfire.json, PROPOSED); words: contracts WILDFIRE_GLOSS_WORDS (all draft).
//
// The spec plays the student only: it opens Setup, picks zone 2 and clicks "Medium Drought" on the drought slider, as
// graph.spec.ts does. Nothing of ours presses anything; the gloss box has pointer-events: none.
//
//  1. a2p3 with glosses=1 and no drafts=1: the feature is mounted (not refused), the drought change is in the record
//     (ZoneUpdated with a `moisture` key), and no gloss element exists, then or after (every row is a draft).
//     Unit M1 (owner's G2 marks, 2026-12-07; was "no gloss element exists" and the log's "no words of its rows may be
//     shown (TD5)"): every row is approved, so the drought gloss shows, unmarked, beside the Setup panel.
//  2. a2p3 with glosses=1&drafts=1: the first drought change shows exactly one box, the drought gloss, every line
//     marked "[draft]", beside the Setup panel (anchor terrain-panel-container), at least GLOSS_GAP_PX and at most
//     GLOSS_MAX_DISTANCE_PX from it, and overlapping NO anchor's rectangle (every WILDFIRE_ANCHORS id the bridge finds
//     at that moment, measured here: placeGloss's promise). A second drought change brings nothing new.
//     Unit M1 (owner's G2 marks, 2026-12-07; was "every line marked [draft]"): an approved row is unmarked with
//     drafts=1 too.
//  3. (Added by unit M1, owner's G2 marks, 2026-12-07.) a2p3 with glosses=1 and no drafts=1: the student places a
//     spark through the simulation's own controls; the spark gloss shows the owner's B words, unmarked, beside the Spark
//     button, over no anchor. Picture: docs/completion/M1-shots/spark.png.
//
// A picture of the box is written to docs/completion/019-F3-shots/drought.png.
import type { FrameLocator, Page } from "@playwright/test";
import { WILDFIRE_ANCHORS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 300_000;
const STEP_MS = 60_000;
const ANCHOR_IDS = Object.keys(WILDFIRE_ANCHORS);
// features/glosses.ts GLOSS_GAP_PX and GLOSS_MAX_DISTANCE_PX (not imported: the spec measures the page).
const GAP_PX = 8;
const MAX_DISTANCE_PX = 200;
const SHOTS = new URL("../../../docs/completion/019-F3-shots/", import.meta.url);
const M1_SHOTS = new URL("../../../docs/completion/M1-shots/", import.meta.url);

const h = <T>(page: Page, expr: string): Promise<T> => page.evaluate((e) => (0, eval)(e), expr) as Promise<T>;
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const droughtEvents = async (page: Page): Promise<number> =>
  (await record(page)).filter((e) => e.kind === "student-event" && e.name === "ZoneUpdated" && e.data && Object.hasOwn(e.data, "moisture")).length;

async function boot(page: Page, url: string): Promise<FrameLocator> {
  await page.goto(url, { waitUntil: "commit" });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS });
  return sim;
}

// As the student: open Setup, pick zone 2, and set its drought (graph.spec.ts's steps).
async function openSetupZone2(sim: FrameLocator): Promise<void> {
  await sim.locator('[data-testid="terrain-button"]').click();
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toHaveCount(1);
  await sim.locator('[data-testid="zone-option"]').nth(1).locator("xpath=..").click();
  await expect(sim.locator('[data-testid="zone-option"]').nth(1)).toBeChecked();
}
async function setDrought(page: Page, sim: FrameLocator, label: string): Promise<void> {
  const n = await droughtEvents(page);
  await sim.locator('[data-testid="terrain-panel-container"]').getByText(label, { exact: true }).click();
  await expect.poll(() => droughtEvents(page), { timeout: STEP_MS, intervals: [100] }).toBe(n + 1);
}

// The gloss boxes now and every anchor the bridge finds now: overlaps and gaps, measured in the page.
async function measure(page: Page) {
  return page.evaluate((ids) => {
    const boxes = [...document.querySelectorAll('[data-testid="gloss"]')] as HTMLElement[];
    const hz = (window as any).__hazbot;
    const anchors = ids.flatMap((id: string) => {
      const a = hz.bridge.anchorRect(id);
      return a.found && a.rect.width > 0 && a.rect.height > 0 ? [{ id, rect: a.rect as { x: number; y: number; width: number; height: number } }] : [];
    });
    const overlaps = (a: any, c: any) => a.x < c.x + c.width && c.x < a.x + a.width && a.y < c.y + c.height && c.y < a.y + a.height;
    const gap = (a: any, c: any) => Math.hypot(Math.max(0, c.x - (a.x + a.width), a.x - (c.x + c.width)), Math.max(0, c.y - (a.y + a.height), a.y - (c.y + c.height)));
    return {
      count: boxes.length,
      boxes: boxes.map((box) => {
        const b = box.getBoundingClientRect();
        const g = { x: b.left, y: b.top, width: b.width, height: b.height };
        const own = anchors.find((a: any) => a.id === box.dataset.anchor);
        return {
          gloss: box.dataset.gloss,
          anchor: box.dataset.anchor,
          rect: { x: Math.round(g.x), y: Math.round(g.y), width: Math.round(g.width), height: Math.round(g.height) },
          text: box.textContent,
          lines: box.querySelectorAll("p").length,
          draftLines: box.querySelectorAll('[data-wording="draft"]').length,
          pointerEvents: getComputedStyle(box).pointerEvents,
          anchorsFound: anchors.map((a: any) => a.id),
          overlapping: anchors.filter((a: any) => overlaps(g, a.rect)).map((a: any) => a.id),
          gapToOwnAnchor: own ? Math.round(gap(g, own.rect) * 10) / 10 : null,
        };
      }),
    };
  }, ANCHOR_IDS);
}

test.use({ viewport: { width: 1440, height: 900 } });

// Unit M1 (owner's G2 marks, 2026-12-07). Was: "a2p3, glosses=1 without drafts=1: mounted, and no gloss element exists
// after the first drought change", asserting no [data-testid="gloss"] and no .gloss after the change, and the log
// [[["drought"], false, "no words of its rows may be shown (TD5)"]]. The rows are approved now, so the drought gloss shows
// without drafts=1, unmarked.
test("a2p3, glosses=1 without drafts=1: mounted, and the first drought change shows the drought gloss, unmarked (M1)", async ({ page }) => {
  test.setTimeout(LOAD_MS + 4 * STEP_MS);
  const sim = await boot(page, "/?page=a2p3&glosses=1");
  expect(await h<boolean>(page, "!!window.__hazbot.glosses")).toBe(true);
  expect(await h<unknown>(page, "window.__hazbot.glossesRefused ?? null")).toBeNull();
  await expect(page.locator('[data-testid="gloss"]')).toHaveCount(0);
  await openSetupZone2(sim);
  await setDrought(page, sim, "Medium Drought");
  await expect(page.locator('[data-testid="gloss"][data-gloss="drought"]')).toBeVisible({ timeout: STEP_MS });
  await page.waitForTimeout(250);
  const m = await measure(page);
  expect(m.count).toBe(1);
  const b = m.boxes[0]!;
  expect(b.anchor).toBe("terrain-panel-container");
  expect(b.text).toBe("Drought is a long period of unusually dry weather.");
  expect(b.draftLines).toBe(0);
  expect(b.overlapping).toEqual([]);
  await expect(page.getByText("[draft]")).toHaveCount(0);
  const log = await h<any[]>(page, "window.__hazbot.glosses.log()");
  expect(log.filter((l) => "shown" in l).map((l) => [l.glosses, l.shown, l.rows])).toEqual([[["drought"], true, ["W4-W-drought"]]]);
});

// Unit M1 (owner's G2 marks, 2026-12-07; was "exactly one [draft] box", text "Drought is a long period of unusually dry
// weather. [draft]", draftLines 1): approved rows are unmarked with drafts=1 too.
test("a2p3, glosses=1&drafts=1: the first drought change shows exactly one unmarked box (M1) beside the Setup panel, over no anchor", async ({ page }) => {
  test.setTimeout(LOAD_MS + 4 * STEP_MS);
  const sim = await boot(page, "/?page=a2p3&glosses=1&drafts=1");
  await expect(page.locator('[data-testid="gloss"]')).toHaveCount(0);
  await openSetupZone2(sim);
  await expect(page.locator('[data-testid="gloss"]')).toHaveCount(0);
  await setDrought(page, sim, "Medium Drought");
  await expect(page.locator('[data-testid="gloss"][data-gloss="drought"]')).toBeVisible({ timeout: STEP_MS });
  await page.waitForTimeout(250);
  const m = await measure(page);
  expect(m.count).toBe(1);
  const b = m.boxes[0]!;
  expect(b.gloss).toBe("drought");
  expect(b.anchor).toBe("terrain-panel-container");
  expect(b.anchorsFound).toContain("terrain-panel-container");
  expect(b.text).toBe("Drought is a long period of unusually dry weather.");
  expect(b.lines).toBe(1);
  expect(b.draftLines).toBe(0);
  expect(b.pointerEvents).toBe("none");
  expect(b.overlapping).toEqual([]);
  expect(b.gapToOwnAnchor).toBeGreaterThanOrEqual(GAP_PX);
  expect(b.gapToOwnAnchor).toBeLessThanOrEqual(MAX_DISTANCE_PX);
  const shown = (await h<any[]>(page, "window.__hazbot.glosses.log()")).filter((l) => l.shown === true);
  expect(shown.map((l) => [l.glosses, l.anchor, l.rows])).toEqual([[["drought"], "terrain-panel-container", ["W4-W-drought"]]]);
  await page.screenshot({ path: new URL("drought.png", SHOTS).pathname });
  test.info().annotations.push({ type: "measured", description: JSON.stringify(b) });
  // The same control again: still one box, nothing new.
  await setDrought(page, sim, "Mild Drought");
  await page.waitForTimeout(500);
  const again = await measure(page);
  expect(again.count).toBe(1);
  expect(again.boxes[0]!.gloss).toBe("drought");
  expect(again.boxes[0]!.overlapping).toEqual([]);
  expect((await h<any[]>(page, "window.__hazbot.glosses.log()")).filter((l) => l.shown === true)).toHaveLength(1);
});

// Added by unit M1 (owner's G2 marks, 2026-12-07: spark=B (changed)): the spark gloss with the owner's B words, without
// drafts=1, as the student places a spark through the simulation's own controls (wildfire-resources.spec.ts's steps).
test("a2p3, glosses=1 without drafts=1: placing a spark shows the spark gloss with the owner's B words, unmarked (M1)", async ({ page }) => {
  test.setTimeout(LOAD_MS + 4 * STEP_MS);
  const sim = await boot(page, "/?page=a2p3&glosses=1");
  await sim.locator('[data-testid="spark-button"]').click({ timeout: STEP_MS });
  await expect(sim.locator('[data-testid="spark-button"]')).toBeDisabled({ timeout: STEP_MS });
  const at = await h<{ x: number; y: number }>(page, "window.__hazbot.bridge.projectCell({ x: 60, y: 80 })");
  await clickAsStudent(page, at.x, at.y);
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "SparkPlaced"), { timeout: STEP_MS }).toBe(true);
  await expect(page.locator('[data-testid="gloss"][data-gloss="spark"]')).toBeVisible({ timeout: STEP_MS });
  await page.waitForTimeout(250);
  const m = await measure(page);
  expect(m.count).toBe(1);
  const b = m.boxes[0]!;
  expect(b.gloss).toBe("spark");
  expect(b.anchor).toBe("spark-button");
  expect(b.text).toBe("Each spark you place starts a fire there.");
  expect(b.draftLines).toBe(0);
  expect(b.pointerEvents).toBe("none");
  expect(b.overlapping).toEqual([]);
  await page.screenshot({ path: new URL("spark.png", M1_SHOTS).pathname });
  test.info().annotations.push({ type: "measured", description: JSON.stringify(b) });
});
