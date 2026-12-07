// Plan 018, unit P3: glosses and keys at first use (answers c1, d2, d3, d4), behind glosses=1, on real pages.
// Plan: docs/plans/2026-12-05-018-feat-flood-engine-and-scaffolding-build-plan.md, "P3". Note:
// docs/completion/018-P3.md. Feature: apps/activity/src/features/glosses.ts.
//
// The spec plays the student only: it moves the simulation's own sliders and storm menu, presses the Levee button,
// opens tabs and map layers, presses a Time Period button, Start and Start/Stop (a pause), as a student would.
// Nothing of ours presses anything; the gloss box has pointer-events: none.
//
//  1. The open page with glosses=1&drafts=1: each act brings its gloss once, beside its anchor, unmarked (its rows
//     approved by the owner's wording marks, docs/completion/018-W1-marks.md, plan 018 unit W1; was marked [draft]); a
//     second act of the same kind brings nothing new; for every gloss shown, the box's rectangle overlaps NO anchor's
//     rectangle (every FLOOD_ANCHORS id the bridge finds at that moment), measured here.
//  2. The same page with glosses=1 and no drafts=1 (every W4, W10, W12 row it uses approved, plan 018 unit W1): the
//     glosses are shown, unmarked; none is refused for its words (was: every row a draft, no gloss element, ever).
//  3. a2p1 with facts=1&tiers=1&glosses=1&drafts=1: "floodplain" is absent while a Heavy, Long run has not been seen
//     past its peak with flooded area, and appears at the pause read past the peak (the first seen-enough moment with
//     flooded area), measured for overlap too.
//
// With HAZBOT_P3_SHOTS=<dir> set, a picture of each gloss is written there (not committed).
import { mkdirSync } from "node:fs";
import { loadavg } from "node:os";
import { join } from "node:path";
import type { Frame, FrameLocator, Page } from "@playwright/test";
import { FLOOD_ANCHORS, FLOOD_BAR_ANCHORS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 300_000;
const RUN_MS = 300_000;
const STEP_MS = 60_000;
const ANCHOR_IDS = Object.keys(FLOOD_ANCHORS);
const BAR_IDS = Object.keys(FLOOD_BAR_ANCHORS);
const SHOTS = process.env.HAZBOT_P3_SHOTS;
const load = (): number => Number(loadavg()[0]!.toFixed(2));

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const glossLog = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.glosses.log());
const floodFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FRAME_PATH));
  if (!frame) throw new Error("flood frame not found");
  return frame;
};
const countEv = async (page: Page, name: string): Promise<number> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name).length;

async function boot(page: Page, url: string): Promise<FrameLocator> {
  await page.goto(url);
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [500] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  return sim;
}

// As the student.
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
async function pressStart(page: Page, sim: FrameLocator): Promise<void> {
  const n = await countEv(page, "SimulationStarted");
  await sim.locator('[data-testid="start-stop-button"]').click();
  await expect.poll(() => countEv(page, "SimulationStarted"), { timeout: STEP_MS, intervals: [100] }).toBe(n + 1);
}

// The gloss box now and every anchor the bridge finds now: overlaps and gaps, measured in the page.
async function measure(page: Page) {
  return page.evaluate(([ids, barIds]) => {
    const box = document.querySelector('[data-testid="gloss"]') as HTMLElement | null;
    if (!box) return null;
    const b = box.getBoundingClientRect();
    const g = { x: b.left, y: b.top, width: b.width, height: b.height };
    const hz = (window as any).__hazbot;
    const anchors = ids.flatMap((id: string) => {
      const a = hz.bridge.anchorRect(id);
      return a.found ? [{ id, rect: a.rect as { x: number; y: number; width: number; height: number } }] : [];
    });
    const overlaps = (a: any, c: any) => a.x < c.x + c.width && c.x < a.x + a.width && a.y < c.y + c.height && c.y < a.y + a.height;
    const gap = (a: any, c: any) => Math.hypot(Math.max(0, c.x - (a.x + a.width), a.x - (c.x + c.width)), Math.max(0, c.y - (a.y + a.height), a.y - (c.y + c.height)));
    const gaps = anchors.map((a: any) => ({ id: a.id, gap: Math.round(gap(g, a.rect) * 10) / 10 })).sort((p: any, q: any) => p.gap - q.gap);
    const own = anchors.find((a: any) => a.id === box.dataset.anchor);
    const barTops = anchors.filter((a: any) => barIds.includes(a.id)).map((a: any) => a.rect.y);
    const barTop = barTops.length > 0 ? Math.min(...barTops) : null;
    return {
      gloss: box.dataset.gloss,
      anchor: box.dataset.anchor,
      rect: { x: Math.round(g.x), y: Math.round(g.y), width: Math.round(g.width), height: Math.round(g.height) },
      text: box.textContent,
      draftLines: box.querySelectorAll('[data-wording="draft"]').length,
      lines: box.querySelectorAll("p").length,
      pointerEvents: getComputedStyle(box).pointerEvents,
      anchorsFound: anchors.length,
      overlapping: anchors.filter((a: any) => overlaps(g, a.rect)).map((a: any) => a.id),
      gapToOwnAnchor: own ? Math.round(gap(g, own.rect) * 10) / 10 : null,
      nearest: gaps[0] ?? null,
      // The simulation's bar (its labels sit above the controls' rectangles): the box's bottom above the bar's top.
      aboveBarBy: barTop === null ? null : Math.round((barTop - (g.y + g.height)) * 10) / 10,
    };
  }, [ANCHOR_IDS, BAR_IDS] as const);
}

async function expectGloss(page: Page, id: string, label: string, seen: any[]): Promise<any> {
  await expect(page.locator(`[data-testid="gloss"][data-gloss="${id}"]`)).toBeVisible({ timeout: STEP_MS });
  await page.waitForTimeout(250);
  const m = await measure(page);
  expect(m, label).not.toBeNull();
  expect(m!.gloss, label).toBe(id);
  expect(m!.overlapping, label).toEqual([]);
  expect(m!.aboveBarBy, label).toBeGreaterThanOrEqual(0);
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): the rows are approved, so no line is marked (was: draftLines equal to lines, text containing
  // "[draft]").
  expect(m!.draftLines, label).toBe(0);
  expect(m!.text, label).not.toContain("[draft]");
  expect(m!.pointerEvents, label).toBe("none");
  seen.push({ label, ...m });
  if (SHOTS) {
    mkdirSync(SHOTS, { recursive: true });
    await page.screenshot({ path: join(SHOTS, `${id}.png`) });
  }
  return m;
}

const shownCount = async (page: Page, id: string): Promise<number> =>
  (await glossLog(page)).filter((l) => l.shown === true && (l.glosses as string[]).includes(id)).length;

test.use({ viewport: { width: 1440, height: 900 } });

test("open page, glosses=1&drafts=1: each act's gloss once, beside its anchor, overlapping no anchor", async ({ page }) => {
  test.setTimeout(LOAD_MS + RUN_MS + 10 * STEP_MS);
  const loadAtStart = load();
  const sim = await boot(page, "/?sim=flooding-model&page=open&open=1&glosses=1&drafts=1");
  await expect(page.locator('[data-testid="gloss"]')).toHaveCount(0);
  const seen: any[] = [];

  await slideTo(page, sim, "rain-intensity", "Heavy");
  await expectGloss(page, "amount-of-rain", "rain", seen);
  await slideTo(page, sim, "rain-intensity", "Light");
  await page.waitForTimeout(500);
  expect(await shownCount(page, "amount-of-rain")).toBe(1);

  await pickStorm(sim, "Short");
  await expectGloss(page, "storm-duration", "storm", seen);
  await slideTo(page, sim, "starting-water-level", "High");
  await expectGloss(page, "starting-water-level", "water", seen);
  await slideTo(page, sim, "rain-intensity", "Ext");
  await expectGloss(page, "extreme", "extreme", seen);

  await openTab(page, sim, "gauge1");
  await expectGloss(page, "gauge", "gauge", seen);
  await openTab(page, sim, "maps");
  await clickText(page, sim, "Topographic");
  await expectGloss(page, "topographic", "topographic", seen);
  await clickText(page, sim, "Permeability");
  await expectGloss(page, "permeability", "permeability", seen);

  await sim.locator('[data-testid="levees-button"]').click();
  await expectGloss(page, "levee", "levee", seen);
  await sim.locator('[data-testid="levees-button"]').click();
  await expect(page.locator('[data-testid="gloss"]')).toHaveCount(0);

  await clickText(page, sim, "Past");
  await expectGloss(page, "map-title", "map-title", seen);
  expect(seen.at(-1).text).toContain("Silverton, in the 1800s");

  await openTab(page, sim, "graph");
  await pressStart(page, sim);
  await expectGloss(page, "graph", "graph", seen);
  await expect.poll(() => countEv(page, "SimulationEnded"), { timeout: RUN_MS, intervals: [500] }).toBe(1);
  await expectGloss(page, "graph-end", "graph-end", seen);

  // Each act again: nothing new is shown.
  const before = (await glossLog(page)).filter((l) => l.shown === true).length;
  await sim.locator('[data-testid="restart-button"]').click();
  await slideTo(page, sim, "rain-intensity", "Heavy");
  await pickStorm(sim, "Medium");
  await slideTo(page, sim, "starting-water-level", "Low");
  await openTab(page, sim, "gauge2");
  await openTab(page, sim, "maps");
  await clickText(page, sim, "Topographic");
  await clickText(page, sim, "Permeability");
  await clickText(page, sim, "Future");
  await openTab(page, sim, "graph");
  await pressStart(page, sim);
  await page.waitForTimeout(1000);
  await expect(page.locator('[data-testid="gloss"]')).toHaveCount(0);
  expect((await glossLog(page)).filter((l) => l.shown === true).length).toBe(before);

  const rec = await record(page);
  expect(rec.filter((e) => e.kind === "action-dispatched")).toHaveLength(0);
  expect(rec.filter((e) => e.kind === "support")).toHaveLength(0);
  expect(rec.filter((e) => e.kind === "student-event" && e.actor !== "student")).toHaveLength(0);
  console.log(`P3 open page (load ${loadAtStart} -> ${load()}): ${JSON.stringify(seen)}`);
  console.log(`P3 open page log: ${JSON.stringify(await glossLog(page))}`);
});

// Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): the gloss rows are approved, so glosses are shown without
// drafts=1, unmarked (was: "no gloss element, ever": gloss count 0, every log line { shown: false, why: "no words of
// its rows may be shown (TD5)" }).
test("open page, glosses=1 without drafts=1: glosses shown, unmarked; none refused for its words", async ({ page }) => {
  test.setTimeout(LOAD_MS + 5 * STEP_MS);
  const sim = await boot(page, "/?sim=flooding-model&page=open&open=1&glosses=1");
  await slideTo(page, sim, "rain-intensity", "Heavy");
  await pickStorm(sim, "Short");
  await slideTo(page, sim, "starting-water-level", "High");
  await openTab(page, sim, "gauge1");
  await openTab(page, sim, "maps");
  await clickText(page, sim, "Permeability");
  await sim.locator('[data-testid="levees-button"]').click();
  await pressStart(page, sim);
  await page.waitForTimeout(1000);
  await expect(page.locator("[data-wording]")).toHaveCount(0);
  const log = await glossLog(page);
  expect(log.length).toBeGreaterThanOrEqual(6);
  expect(log.some((l) => l.shown === true)).toBe(true);
  for (const l of log) expect(l).not.toMatchObject({ why: "no words of its rows may be shown (TD5)" });
});

test('a2p1, facts=1&tiers=1&glosses=1&drafts=1: "floodplain" only at the first seen-enough moment with flooded area', async ({ page }) => {
  test.setTimeout(LOAD_MS + RUN_MS + 5 * STEP_MS);
  const sim = await boot(page, "/?sim=flooding-model&page=a2p1&facts=1&tiers=1&glosses=1&drafts=1");
  const seen: any[] = [];
  await slideTo(page, sim, "rain-intensity", "Heavy");
  await pickStorm(sim, "Long");
  await pressStart(page, sim);
  await floodFrame(page).waitForFunction(() => (window as any).stores.simulation.timeInHours >= 60, undefined, { polling: 200, timeout: RUN_MS });
  expect(await shownCount(page, "floodplain")).toBe(0);
  await floodFrame(page).waitForFunction(() => (window as any).stores.simulation.timeInHours >= 105, undefined, { polling: 100, timeout: RUN_MS });
  // Not before: no gloss so far, and no moment in the record yet.
  expect(await shownCount(page, "floodplain")).toBe(0);
  expect((await page.evaluate(() => (window as any).__hazbot.flood.seenEnough())).moments).toEqual([]);
  // As the student: a pause (Start/Stop) past the peak.
  await sim.locator('[data-testid="start-stop-button"]').click();
  await expectGloss(page, "floodplain", "floodplain", seen);
  const facts = await page.evaluate(() => (window as any).__hazbot.flood.seenEnough());
  const line = (await glossLog(page)).find((l) => l.shown === true && l.glosses.includes("floodplain"));
  const rec = await record(page);
  const course = rec.find((e) => e.seq === line.seq);
  expect(course.kind).toBe("time-course");
  expect(course.readAt).toBe("pause");
  const at = facts.moments.filter((m: any) => m.courseSeq === line.seq);
  expect(at.length).toBeGreaterThan(0);
  expect(facts.moments.filter((m: any) => m.courseSeq < line.seq)).toEqual([]);
  expect(seen[0].text).toContain("floodplain");
  console.log(`P3 floodplain: ${JSON.stringify({ seen, courseSeq: line.seq, moments: at.map((m: any) => [m.claim, m.condition, m.hour, m.how]) })}`);
});
