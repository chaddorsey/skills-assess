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
//  2. a2p3 with glosses=1&drafts=1: the first drought change shows exactly one box, the drought gloss, every line
//     marked "[draft]", beside the Setup panel (anchor terrain-panel-container), at least GLOSS_GAP_PX and at most
//     GLOSS_MAX_DISTANCE_PX from it, and overlapping NO anchor's rectangle (every WILDFIRE_ANCHORS id the bridge finds
//     at that moment, measured here: placeGloss's promise). A second drought change brings nothing new.
//
// A picture of the box is written to docs/completion/019-F3-shots/drought.png.
import type { FrameLocator, Page } from "@playwright/test";
import { WILDFIRE_ANCHORS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 300_000;
const STEP_MS = 60_000;
const ANCHOR_IDS = Object.keys(WILDFIRE_ANCHORS);
// features/glosses.ts GLOSS_GAP_PX and GLOSS_MAX_DISTANCE_PX (not imported: the spec measures the page).
const GAP_PX = 8;
const MAX_DISTANCE_PX = 200;
const SHOTS = new URL("../../../docs/completion/019-F3-shots/", import.meta.url);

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

test("a2p3, glosses=1 without drafts=1: mounted, and no gloss element exists after the first drought change", async ({ page }) => {
  test.setTimeout(LOAD_MS + 4 * STEP_MS);
  const sim = await boot(page, "/?page=a2p3&glosses=1");
  expect(await h<boolean>(page, "!!window.__hazbot.glosses")).toBe(true);
  expect(await h<unknown>(page, "window.__hazbot.glossesRefused ?? null")).toBeNull();
  await expect(page.locator('[data-testid="gloss"]')).toHaveCount(0);
  await openSetupZone2(sim);
  await setDrought(page, sim, "Medium Drought");
  await page.waitForTimeout(1000);
  await expect(page.locator('[data-testid="gloss"]')).toHaveCount(0);
  await expect(page.locator(".gloss")).toHaveCount(0);
  const log = await h<any[]>(page, "window.__hazbot.glosses.log()");
  expect(log.map((l) => [l.glosses, l.shown, l.why])).toEqual([[["drought"], false, "no words of its rows may be shown (TD5)"]]);
});

test("a2p3, glosses=1&drafts=1: the first drought change shows exactly one [draft] box beside the Setup panel, over no anchor", async ({ page }) => {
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
  expect(b.text).toBe("Drought is a long period of unusually dry weather. [draft]");
  expect(b.lines).toBe(1);
  expect(b.draftLines).toBe(1);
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
