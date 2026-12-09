// Plan 019, unit W1m: flood's four display marks behind glosses=1 (features/marks.ts; sims/flooding-model/marks.ts), on
// real pages, each shown with the switch on and absent with it off. The owner's mandate: docs/completion/019-G2-review.md
// "Owner's later answers", item 4. Note: docs/completion/019-W1m.md.
//
// The spec plays the student only (tabs, map layers, sliders, the storm menu, Start), as flood-glosses.spec.ts does.
// Nothing of ours presses anything; every mark has pointer-events: none.
//
//  1. a3p4 (opens on the permeability layer, on the Graph tab), glosses=1: the wordless point at the Maps tab (W4-relief),
//     the key under the graph with exactly "Up: Flood Area (acres). Across: Time (days)." (W4-read-graph B) and the
//     simulation's own permeability key (W4-permeability-key) are drawn; the keys sit under the simulation's frame and
//     overlap no anchor; opening the Maps tab ends the point; the Street layer hides the permeability key, Permeability
//     brings it back; the graph key is drawn only while the Graph tab is open.
//  2. a5p4 (mapType=perm, which no map button matches, so the simulation draws no key at all), glosses=1: the
//     permeability key is drawn.
//  3. a2p1, glosses=1, Heavy and Long: no point at the peak while the line rises; once the run is past its peak, a
//     wordless point at the highest point of the line (W4-graph-peak), measured against the bridge's graph read.
//  4. Off: a3p4 and a2p1 without glosses=1: no mark element ever, through a run past its peak.
//
// With HAZBOT_W1M_SHOTS=<dir> set, pictures are written there (docs/completion/019-W1m-shots/).
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { Frame, FrameLocator, Page } from "@playwright/test";
import { FLOOD_ANCHORS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 120_000;
const RUN_MS = 150_000;
const STEP_MS = 30_000;
const ANCHOR_IDS = Object.keys(FLOOD_ANCHORS);
const SHOTS = process.env.HAZBOT_W1M_SHOTS;
const GRAPH_KEY = "Up: Flood Area (acres). Across: Time (days).";
const PERM_KEY = "KeyHigh (rural)Medium (suburban)Low (urban)";

const floodFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FRAME_PATH));
  if (!frame) throw new Error("flood frame not found");
  return frame;
};
async function boot(page: Page, url: string): Promise<FrameLocator> {
  await page.goto(url);
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [500] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  return sim;
}
async function slideTo(page: Page, sim: FrameLocator, testId: string, label: string): Promise<void> {
  const root = sim.locator(`[data-testid="${testId}"]`);
  const mark = (await root.locator(".MuiSlider-markLabel").filter({ hasText: new RegExp(`^${label}$`) }).first().boundingBox())!;
  const rail = (await root.locator(".MuiSlider-rail").boundingBox())!;
  await page.mouse.click(mark.x + mark.width / 2, rail.y + rail.height / 2);
}
async function pickStorm(sim: FrameLocator, word: string): Promise<void> {
  await sim.locator('[data-testid="rain-duration-select"]').click();
  await sim.getByRole("option", { name: word, exact: true }).click();
  await expect(sim.getByRole("option")).toHaveCount(0);
}
async function openTab(page: Page, sim: FrameLocator, name: string): Promise<void> {
  const tabs = await floodFrame(page).evaluate(() => (window as any).stores.simulation.config.tabs as string[]);
  await sim.getByRole("tab").nth(tabs.indexOf(name)).click();
  await expect.poll(() => floodFrame(page).evaluate(() => (window as any).stores.simulation.config.tabs[(window as any).stores.ui.tabIndex]), { timeout: STEP_MS }).toBe(name);
}
async function clickText(page: Page, sim: FrameLocator, text: string): Promise<void> {
  const box = (await sim.getByText(text, { exact: true }).first().boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}
const shot = async (page: Page, name: string): Promise<void> => {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: join(SHOTS, name) });
};
const key = (page: Page, mark: string) => page.locator(`[data-testid="mark-key"][data-mark="${mark}"]`);
const point = (page: Page, mark: string) => page.locator(`.mark-ring[data-mark="${mark}"]`);

// Each drawn mark's rectangle, the frame's, and every anchor a key overlaps (measured in the page).
async function measure(page: Page) {
  return page.evaluate((ids) => {
    const hz = (window as any).__hazbot;
    const box = (el: Element) => {
      const b = el.getBoundingClientRect();
      return { x: b.left, y: b.top, width: b.width, height: b.height };
    };
    const overlaps = (a: any, c: any) => a.x < c.x + c.width && c.x < a.x + a.width && a.y < c.y + c.height && c.y < a.y + a.height;
    const frame = box(document.querySelector('[data-testid="sim-frame"]')!);
    const anchors = ids.flatMap((id: string) => {
      const a = hz.bridge.anchorRect(id);
      return a.found ? [{ id, rect: a.rect }] : [];
    });
    const keys = [...document.querySelectorAll('[data-testid="mark-key"]')].map((el) => {
      const r = box(el);
      return {
        mark: (el as HTMLElement).dataset.mark,
        text: el.textContent,
        rect: r,
        belowFrame: r.y >= frame.y + frame.height,
        inViewport: r.y + r.height <= window.innerHeight,
        overlapping: anchors.filter((a: any) => overlaps(r, a.rect)).map((a: any) => a.id),
        pointerEvents: getComputedStyle(el).pointerEvents,
      };
    });
    const points = [...document.querySelectorAll(".mark-ring")].map((el) => ({ mark: (el as HTMLElement).dataset.mark, anchor: (el as HTMLElement).dataset.anchor, rect: box(el), text: el.textContent, pulse: el.classList.contains("pulse-ring") }));
    return { frame, keys, points };
  }, ANCHOR_IDS);
}

test.use({ viewport: { width: 1440, height: 900 } });

test("a3p4, glosses=1: the Maps-tab point, the key under the graph and the permeability key; each follows its condition", async ({ page }) => {
  test.setTimeout(LOAD_MS + 6 * STEP_MS);
  const sim = await boot(page, "/?sim=flooding-model&page=a3p4&glosses=1");
  await expect(point(page, "W4-relief")).toBeVisible({ timeout: STEP_MS });
  await expect(key(page, "W4-read-graph")).toBeVisible({ timeout: STEP_MS });
  await expect(key(page, "W4-permeability-key")).toBeVisible({ timeout: STEP_MS });
  await page.waitForTimeout(400);
  const m = await measure(page);
  console.log(`W1m a3p4 on load: ${JSON.stringify(m)}`);
  const maps = await page.evaluate(() => (window as any).__hazbot.bridge.anchorRect("maps-tab"));
  const relief = m.points.find((p) => p.mark === "W4-relief")!;
  expect(relief.anchor).toBe("maps-tab");
  expect(relief.text).toBe("");
  expect(relief.pulse).toBe(false);
  // The ring sits one stroke (4 px) outside the tab on every side (ring.ts).
  expect(Math.abs(relief.rect.x + relief.rect.width / 2 - (maps.rect.x + maps.rect.width / 2))).toBeLessThan(2);
  expect(Math.abs(relief.rect.y + relief.rect.height / 2 - (maps.rect.y + maps.rect.height / 2))).toBeLessThan(2);
  const graphKey = m.keys.find((k) => k.mark === "W4-read-graph")!;
  const permKey = m.keys.find((k) => k.mark === "W4-permeability-key")!;
  expect(graphKey.text).toBe(GRAPH_KEY);
  expect(permKey.text).toBe(PERM_KEY);
  for (const k of [graphKey, permKey]) {
    expect(k.belowFrame, k.mark).toBe(true);
    expect(k.inViewport, k.mark).toBe(true);
    expect(k.overlapping, k.mark).toEqual([]);
    expect(k.pointerEvents, k.mark).toBe("none");
  }
  const panel = await page.evaluate(() => (window as any).__hazbot.bridge.anchorRect("side-panel"));
  expect(Math.abs(graphKey.rect.x - panel.rect.x)).toBeLessThan(1);
  await shot(page, "01-a3p4-on-load.png");

  // The student opens the Maps tab: the point ends; the graph key goes with the graph; the permeability key stays.
  await openTab(page, sim, "maps");
  await expect(point(page, "W4-relief")).toHaveCount(0);
  await expect(key(page, "W4-read-graph")).toHaveCount(0);
  await expect(key(page, "W4-permeability-key")).toBeVisible();
  await shot(page, "02-a3p4-maps-tab.png");
  // Street: the permeability layer is off, so is its key. Permeability: back.
  await clickText(page, sim, "Street");
  await expect(key(page, "W4-permeability-key")).toHaveCount(0);
  await clickText(page, sim, "Permeability");
  await expect(key(page, "W4-permeability-key")).toBeVisible({ timeout: STEP_MS });
  await openTab(page, sim, "graph");
  await expect(key(page, "W4-read-graph")).toBeVisible({ timeout: STEP_MS });
  await expect(key(page, "W4-permeability-key")).toBeVisible();
  // Not again: the Maps-tab point was shown once.
  await page.waitForTimeout(1000);
  await expect(page.locator(".mark-ring")).toHaveCount(0);
  const log = await page.evaluate(() => (window as any).__hazbot.marks.log());
  expect(log.filter((l: any) => l.mark === "W4-relief" && l.shown === true)).toHaveLength(1);
  const rec = await page.evaluate(() => (window as any).__hazbot.record());
  expect(rec.filter((e: any) => e.kind === "action-dispatched")).toHaveLength(0);
  expect(rec.filter((e: any) => e.kind === "student-event" && e.actor !== "student")).toHaveLength(0);
});

// Plan 020, unit PA3 (named edit; was run): a5p4 is retired into a5p5, whose URL has mapType=street, so page=a5p4 now
// loads the street map and no curriculum page opens on mapType=perm. The perm branch of sims/flooding-model/marks.ts is
// unreached from a page; the test is skipped, not deleted, until the owner decides (docs/completion/020-PA3.md).
test.skip("a5p4 (mapType=perm, no key drawn by the simulation), glosses=1: the permeability key is drawn", async ({ page }) => {
  test.setTimeout(LOAD_MS + 2 * STEP_MS);
  await boot(page, "/?sim=flooding-model&page=a5p4&glosses=1");
  await expect(key(page, "W4-permeability-key")).toBeVisible({ timeout: STEP_MS });
  expect(await key(page, "W4-permeability-key").textContent()).toBe(PERM_KEY);
  await shot(page, "03-a5p4-perm-key.png");
});

test("a2p1, glosses=1, Heavy and Long: a wordless point at the graph's peak once the run is past it", async ({ page }) => {
  test.setTimeout(LOAD_MS + RUN_MS + 2 * STEP_MS);
  const sim = await boot(page, "/?sim=flooding-model&page=a2p1&glosses=1");
  await slideTo(page, sim, "rain-intensity", "Heavy");
  await pickStorm(sim, "Long");
  await sim.locator('[data-testid="start-stop-button"]').click();
  await floodFrame(page).waitForFunction(() => (window as any).stores.simulation.timeInHours >= 72, undefined, { polling: 200, timeout: RUN_MS });
  await expect(point(page, "W4-graph-peak")).toHaveCount(0);
  await expect(point(page, "W4-graph-peak")).toBeVisible({ timeout: RUN_MS });
  await page.waitForTimeout(300);
  const at = await page.evaluate(() => {
    const g = (window as any).__hazbot.bridge.graph.read();
    const pts = g.series[0].points as { x: number; y: number; acres: number; hour: number }[];
    let top = 0;
    for (let i = 1; i < pts.length; i++) if (pts[i]!.acres > pts[top]!.acres) top = i;
    const el = document.querySelector('.mark-ring[data-mark="W4-graph-peak"]') as HTMLElement;
    const b = el.getBoundingClientRect();
    return { peak: pts[top]!, last: pts[pts.length - 1]!, ring: { x: b.left + b.width / 2, y: b.top + b.height / 2 }, text: el.textContent, hours: (window as any).__hazbot.marks.log() };
  });
  console.log(`W1m peak: ${JSON.stringify(at)}`);
  expect(at.text).toBe("");
  expect(at.last.acres).toBeLessThan(at.peak.acres);
  // The ring's scale animation moves its box by a few pixels about its centre only.
  expect(Math.abs(at.ring.x - at.peak.x)).toBeLessThan(2);
  expect(Math.abs(at.ring.y - at.peak.y)).toBeLessThan(2);
  await shot(page, "04-a2p1-peak.png");
});

test("off: a3p4 and a2p1 without glosses=1: no mark, through a run past its peak", async ({ page }) => {
  test.setTimeout(LOAD_MS * 2 + RUN_MS + 2 * STEP_MS);
  await boot(page, "/?sim=flooding-model&page=a3p4");
  await page.waitForTimeout(2000);
  await expect(page.locator("[data-mark]")).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).__hazbot.marks)).toBeUndefined();
  await shot(page, "05-a3p4-off.png");
  const sim = await boot(page, "/?sim=flooding-model&page=a2p1");
  await slideTo(page, sim, "rain-intensity", "Heavy");
  await pickStorm(sim, "Long");
  await sim.locator('[data-testid="start-stop-button"]').click();
  await floodFrame(page).waitForFunction(() => (window as any).stores.simulation.timeInHours >= 130, undefined, { polling: 200, timeout: RUN_MS });
  const past = await page.evaluate(() => {
    const pts = (window as any).__hazbot.bridge.graph.read().series[0].points as { acres: number }[];
    return Math.max(...pts.map((p) => p.acres)) > pts[pts.length - 1]!.acres;
  });
  expect(past).toBe(true);
  await expect(page.locator("[data-mark]")).toHaveCount(0);
  await expect(page.locator(".mark-ring")).toHaveCount(0);
  await shot(page, "06-a2p1-off-past-peak.png");
});
