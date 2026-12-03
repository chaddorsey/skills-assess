// Plan 011, unit F7: the run's time course, recorded at its natural end.
//
// Test 1 (facts=1, a1p7): the test, as the student, sets Amount of Rain to
// Heavy and Storm Duration to Long (the water level stays at the page's medium)
// and presses Start; the run goes to its natural end (about 12 to 13 minutes;
// nothing of ours presses anything). Then the record holds exactly one
// `time-course` entry, after the run's end entry and tied to it, with 337
// points; its stored area equals the graph's own data, read through the
// existing `bridge.graph.read()` (a1p7 opens on the Graph tab and the student
// does not change it), point for point within the stored rounding (0.0005
// acre); the fold's peak equals the graph's peak after rounding to whole acres
// (D6) and falls on the same hour; the days flooded match the stored series;
// the snapshot carries the facts and not the series.
//
// Test 2 (no facts=1, a1p7): a full run is NOT spent here (it would take 12 to
// 13 minutes to show what the unit tests already show with a fake host:
// features/flood-facts-time-course.test.ts, "switch off ... even at a natural
// end"). Instead the test, as the student, presses Start, lets a few simulated
// hours pass, and presses Restart (the simulation then logs SimulationEnded
// with reason SimulationRestarted, and SimulationRestarted). Asserted: there is
// no `__hazbot.flood`; no entry of kind `time-course` exists; and the bridge's
// time-course reader never touched the datasets. The last is measured with a
// spy the TEST installs in the flood frame: it wraps the `points` property of
// both datasets and counts the reads whose call stack passes through our
// reader's module (`time-course.ts`). The spy is shown to bite at the end of
// the test: the test itself calls that module once (loaded from the dev
// server), and the count goes up.
//
// Timeouts follow flood-snapshot.spec.ts (S3's measurements: a load 75-261 s,
// a whole run 821-930 s headless on a loaded machine).
import { fileURLToPath } from "node:url";
import type { Frame, FrameLocator, Page } from "@playwright/test";
import { ACTION_SPECS, type ActionType } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 900_000;
const RUN_MS = 2 * 930_000;
const PAGE = "a1p7";
const REPO = fileURLToPath(new URL("../../../", import.meta.url));

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const floodFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FRAME_PATH));
  if (!frame) throw new Error("flood frame not found");
  return frame;
};

async function boot(page: Page, query: string) {
  await page.goto(`/?sim=flooding-model&page=${PAGE}${query}`);
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect
    .poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] })
    .toBe(true);
  await expect(start).toBeEnabled({ timeout: 300_000 });
  return { sim, start };
}

// As the student: the slider's mark label's x, on the slider's rail (S3, F6).
async function slideTo(page: Page, sim: FrameLocator, testId: string, label: string): Promise<void> {
  const root = sim.locator(`[data-testid="${testId}"]`);
  const mark = (await root.locator(".MuiSlider-markLabel").filter({ hasText: new RegExp(`^${label}$`) }).first().boundingBox())!;
  const rail = (await root.locator(".MuiSlider-rail").boundingBox())!;
  await page.mouse.click(mark.x + mark.width / 2, rail.y + rail.height / 2);
}

test.use({ viewport: { width: 1440, height: 900 } });

test("facts=1 on a1p7: one time-course entry at the natural end, 337 points, its peak the graph's peak on the same hour", async ({ page }) => {
  test.setTimeout(LOAD_MS + RUN_MS + 300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const { sim, start } = await boot(page, "&facts=1");
  expect(await h<any[]>(page, "flood.timeCourseLog")).toEqual([]);

  // The student: heavy rain, a Long storm; the water level stays medium.
  await slideTo(page, sim, "rain-intensity", "Heavy");
  await expect.poll(async () => (await record(page)).filter((e) => e.name === "RainIntensityUpdated").length, { timeout: 60_000 }).toBeGreaterThan(0);
  await sim.locator('[data-testid="rain-duration-select"]').click();
  await sim.getByRole("option", { name: "Long", exact: true }).click();
  await expect.poll(async () => (await record(page)).filter((e) => e.name === "StormDurationUpdated").length, { timeout: 60_000 }).toBe(1);
  await start.click();
  await expect.poll(async () => (await record(page)).filter((e) => e.name === "SimulationStarted").length, { timeout: 300_000, intervals: [1000] }).toBe(1);
  const startEntry = (await record(page)).find((e) => e.name === "SimulationStarted");
  expect(startEntry.data).toMatchObject({ rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, activeTimePeriod: "past" });
  // Nothing is written while the run goes.
  expect((await record(page)).some((e) => e.kind === "time-course")).toBe(false);
  const runStart = Date.now();
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "SimulationEnded" && e.data?.reason === "ByItself"), {
      timeout: RUN_MS,
      intervals: [5000],
    })
    .toBe(true);
  console.log(`F7 run took ${Math.round((Date.now() - runStart) / 1000)} s`);

  // ---- The record: exactly one time-course entry, after the run's end entry and tied to it.
  const rec = await record(page);
  const end = rec.find((e) => e.kind === "student-event" && e.name === "SimulationEnded" && e.data?.reason === "ByItself");
  const courses = rec.filter((e) => e.kind === "time-course");
  expect(courses).toHaveLength(1);
  const tc = courses[0];
  expect(tc.seq).toBeGreaterThan(end.seq);
  expect(tc.endedSeq).toBe(end.seq);
  expect(tc.rung).toBe(PAGE);
  expect(tc.actor).toBe("activity");
  expect(tc.points).toBe(337);
  expect(tc.area).toHaveLength(337);
  expect(tc.gauges.map((g: unknown[]) => g.length)).toEqual([337, 337, 337]);
  const bytes = JSON.stringify(tc).length;
  expect(bytes).toBeLessThanOrEqual(16_000);
  expect(await h<any[]>(page, "flood.timeCourseLog")).toEqual([{ endedSeq: end.seq, written: tc.seq }]);
  console.log(`F7 entry ${JSON.stringify({ seq: tc.seq, endedSeq: tc.endedSeq, points: tc.points, holes: tc.holes, nonFinite: tc.nonFinite, bytes })}`);

  // ---- The graph's own reading (a1p7 opens on the Graph tab; nothing changed it).
  const graph = await h<any>(page, "bridge.graph.read");
  expect(graph?.open).toBe(true);
  const line: { hour: number; acres: number }[] = graph.series[0].points;
  expect(line).toHaveLength(337);
  let maxDiff = 0;
  line.forEach((p, i) => {
    expect(Math.round(p.hour)).toBe(i);
    expect(tc.area[i]).not.toBeNull();
    maxDiff = Math.max(maxDiff, Math.abs(p.acres - tc.area[i]));
  });
  expect(maxDiff).toBeLessThanOrEqual(0.0005 + 1e-9); // the stored rounding (3 places), plus float noise
  let gPeak = line[0]!;
  for (const p of line) if (p.acres > gPeak.acres) gPeak = p;

  // ---- The fold's outcome facts.
  const facts = await h<any>(page, "flood.facts");
  expect(facts.runs).toHaveLength(1);
  const run = facts.runs[0];
  expect(run.settings).toMatchObject({ "rain-amount": "heavy", "storm-length": 3, "starting-water-level": "medium" });
  const t = run.outcome.timeCourse;
  expect(t.inRecord).toBe(true);
  expect(t.entrySeq).toBe(tc.seq);
  expect(t.peakAcres).toBe(Math.round(gPeak.acres));
  expect(t.peakHour).toBe(Math.round(gPeak.hour));
  // Days flooded match the stored series.
  const wet = (tc.area as (number | null)[]).flatMap((v, i) => (v !== null && v > 1 ? [i] : []));
  expect(t.hoursFlooded).toBe(wet.length);
  expect(t.firstFloodedHour).toBe(wet[0] ?? null);
  expect(t.lastFloodedHour).toBe(wet.at(-1) ?? null);
  expect(t.daysFlooded).toBe(Math.round((wet.length / 24) * 10_000) / 10_000);
  expect(t.comparedWithPrevious).toBeNull();
  console.log(`F7 facts ${JSON.stringify(t)} graphPeak ${JSON.stringify(gPeak)} maxDiff ${maxDiff}`);

  // ---- The snapshot carries the facts, not the series.
  const snap = await h<any>(page, "flood.snapshot");
  expect(snap.facts).toEqual(facts);
  expect(JSON.stringify(snap)).not.toContain('"area"');

  // Nothing operated the simulation; no student event is ours.
  const tiers = rec.filter((e) => e.kind === "action-dispatched").map((e) => ACTION_SPECS[e.action.type as ActionType].tier);
  expect(tiers).not.toContain("operate");
  expect(rec.filter((e) => e.kind === "student-event" && e.actor !== "student")).toEqual([]);
  expect(errors).toEqual([]);
});

test("without facts=1: a started-and-restarted run on a1p7 reads nothing and writes no time-course entry", async ({ page }) => {
  test.setTimeout(LOAD_MS + 600_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const { sim, start } = await boot(page, "");
  expect(await page.evaluate(() => (window as any).__hazbot.flood)).toBeUndefined();

  // The test's spy in the frame: reads of either dataset's `points` whose call
  // stack passes through our reader's module.
  await floodFrame(page).evaluate(() => {
    const w = window as any;
    w.__f7spy = { ours: 0, all: 0 };
    const wrap = (ds: any) => {
      const d = Object.getOwnPropertyDescriptor(ds, "points")!;
      let value = d.value;
      Object.defineProperty(ds, "points", {
        configurable: true,
        enumerable: d.enumerable,
        get() {
          w.__f7spy.all++;
          if ((new Error().stack ?? "").includes("time-course")) w.__f7spy.ours++;
          return d.get ? d.get.call(this) : value;
        },
        set(v) {
          if (d.set) d.set.call(this, v);
          else value = v;
        },
      });
    };
    wrap(w.stores.floodAreaDataset);
    wrap(w.stores.gaugeReadingDataset);
  });

  await start.click();
  await expect.poll(async () => (await record(page)).filter((e) => e.name === "SimulationStarted").length, { timeout: 300_000, intervals: [1000] }).toBe(1);
  await expect.poll(() => floodFrame(page).evaluate(() => (window as any).stores.simulation.timeInHours as number), { timeout: 300_000, intervals: [1000] }).toBeGreaterThan(3);
  await sim.locator('[data-testid="restart-button"]').click();
  await expect.poll(async () => (await record(page)).filter((e) => e.name === "SimulationRestarted").length, { timeout: 60_000 }).toBe(1);
  const rec = await record(page);
  expect(rec.some((e) => e.name === "SimulationEnded" && e.data?.reason === "SimulationRestarted")).toBe(true);
  expect(rec.some((e) => e.name === "SimulationEnded" && e.data?.reason === "ByItself")).toBe(false);
  expect(rec.filter((e) => e.kind === "time-course")).toEqual([]);
  expect(await page.evaluate(() => (window as any).__hazbot.flood)).toBeUndefined();
  const spy = await floodFrame(page).evaluate(() => ({ ...(window as any).__f7spy }));
  console.log(`F7 off spy ${JSON.stringify(spy)}`);
  expect(spy.all).toBeGreaterThan(0); // the simulation itself read and wrote its datasets
  expect(spy.ours).toBe(0);

  // The spy bites: the test calls our reader's module once, from the dev server.
  const files = {
    reader: `/@fs${REPO}packages/sim-host/src/sims/flooding-model/time-course.ts`,
    reach: `/@fs${REPO}packages/sim-host/src/bridge/reach-in.ts`,
  };
  const result = await page.evaluate(async (f) => {
    const m = await import(/* @vite-ignore */ f.reader);
    const r = await import(/* @vite-ignore */ f.reach);
    const iframe = document.querySelector('[data-testid="sim-frame"]') as HTMLIFrameElement;
    return m.readFloodTimeCourse(r.createReachIn(iframe), 337);
  }, files);
  expect(result).toMatchObject({ ok: false, reason: "wrong-length" });
  expect((await floodFrame(page).evaluate(() => (window as any).__f7spy.ours)) as number).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});
