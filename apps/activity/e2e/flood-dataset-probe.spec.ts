// Plan 011, unit F6 (a probe, not product code): can our page read a flood
// run's time course at the run's natural end WITHOUT operating the simulation?
//
// The spec plays the student: it sets the simulation's own controls, presses
// Start and Restart, opens tabs and scrubs the time slider, as a student would.
// Every READ is a pure read of the flood frame's own objects
// (`window.stores.floodAreaDataset`, `.gaugeReadingDataset`, `.simulation`),
// copied out as plain data; nothing of ours presses, sets or calls anything
// that changes the simulation. A probe spec may evaluate in the frame directly
// (only PRODUCT code is held to `reach-in.ts`).
//
// What the flood bundle holds (read from
// apps/activity/public/sim/flooding-model/assets/index.c4fce336656acf05b04f.js):
// `FloodAreaDataset.points[hour] = {x: hour/24, y: 0.000247097 * floodArea}`,
// written on the simulation's `hourChange`, emptied on `restart`;
// `getCurrentPoints()` is `points.slice(0, timeInHours + 1)`.
// `GaugeReadingDataset.points[gauge][hour] = {x: days, y: riverDepth * 3.281}`.
//
// Test 1 (a1p7, the page's prescribed heavy / Long / medium):
//   run 1 with the Graph tab open (a1p7 opens on it): a mid-run read, a read
//   in our page's handler of the simulation's own SimulationEnded message, a
//   read after the end, the graph's own data through the existing
//   `bridge.graph.read()` (readFloodGraph), a check that reading changes
//   nothing visible, a scrub back to day 5 and forward to day 14;
//   Restart and run 2 at MEDIUM rain, the student opening the Maps tab during
//   the run (so the Graph tab is closed at the end); the record's events are
//   written as the captured two-run fixture at run 2's end; then the student
//   opens the Graph tab and the graph is read again;
//   run 3 (HAZBOT_F6_RUN3=0 skips it): Restart, heavy again, Maps tab opened
//   BEFORE Start (the graph never shown during the run): is the series
//   identical to run 1's?
// Test 2: the options each of a1p7, a2p6, a5p4, a5p5 offers (rain marks,
//   storm-duration menu, config values), and on a5p4 the days recorded for
//   each storm word, with a started-and-restarted run for Short and Very Long.
//
// Output: HAZBOT_F6_OUT=<dir> (default: the test's output directory) gets one
// JSON file per measurement, written as it goes. HAZBOT_F6_FIXTURE=<path>
// gets the two-run event stream ({name, data?, at} lines, as
// fixtures/flooding-model/runs-*.jsonl).
import { mkdirSync, writeFileSync } from "node:fs";
import { loadavg } from "node:os";
import { join } from "node:path";
import type { Frame, FrameLocator, Page, TestInfo } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 900_000;
const RUN_MS = 2_400_000;
const FIXTURE_SESSION = "fixture-flood-facts-captured-a1p7-two-runs";

interface Pt { x: number; y: number }
type Series = (Pt | null)[];
interface DatasetRead {
  ms: number;
  timeInHours: number;
  timeInDays: number;
  started: boolean;
  running: boolean;
  ended: boolean;
  maxDay: number;
  snapshots: number;
  floodAreaAcresNow: number;
  tab: string;
  raw: Series;
  current: Series;
  gaugesRaw: Series[];
  gaugesCurrent: Series[];
  shape: Record<string, unknown>;
}

let OUT = "";
const out = (info: TestInfo): string => {
  OUT = process.env.HAZBOT_F6_OUT ?? info.outputPath("f6");
  mkdirSync(OUT, { recursive: true });
  return OUT;
};
const save = (name: string, value: unknown): void => {
  writeFileSync(join(OUT, name), JSON.stringify(value, null, 1) + "\n");
};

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
const endsByItself = async (page: Page): Promise<number> =>
  (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationEnded" && e.data?.reason === "ByItself").length;

// ---- Pure reads in the flood frame -------------------------------------------------

// Everything is copied to plain {x, y}; holes become null. No method that
// changes state is called: getCurrentPoints() is a slice.
const readDatasets = (page: Page): Promise<DatasetRead> =>
  floodFrame(page).evaluate(() => {
    const t0 = performance.now();
    const s = (window as any).stores;
    const fa = s.floodAreaDataset;
    const gr = s.gaugeReadingDataset;
    const sim = s.simulation;
    const copy = (arr: ArrayLike<any> | undefined): ({ x: number; y: number } | null)[] =>
      Array.from(arr ?? [], (p: any) => (p == null ? null : { x: p.x, y: p.y }));
    const raw = copy(fa.points);
    const current = copy(fa.getCurrentPoints());
    const gaugesRaw = (gr.points as any[]).map((a) => copy(a));
    const gaugesCurrent = (gr.points as any[]).map((_: unknown, i: number) => copy(gr.getCurrentPoints(i)));
    const ms = performance.now() - t0;
    const proto = (o: any) => Object.getOwnPropertyNames(Object.getPrototypeOf(o)).sort();
    return {
      ms,
      timeInHours: sim.timeInHours,
      timeInDays: sim.timeInDays,
      started: sim.simulationStarted,
      running: sim.simulationRunning,
      ended: sim.simulationEnded,
      maxDay: s.snapshotsManager.maxDay,
      snapshots: s.snapshotsManager.snapshots.length,
      floodAreaAcresNow: sim.floodArea * 0.000247105,
      tab: sim.config.tabs[s.ui.tabIndex],
      raw,
      current,
      gaugesRaw,
      gaugesCurrent,
      shape: {
        storesKeys: Object.keys(s).sort(),
        floodAreaDataset: { ownKeys: Object.keys(fa).sort(), proto: proto(fa), pointsIsArray: Array.isArray(fa.points) },
        gaugeReadingDataset: { ownKeys: Object.keys(gr).sort(), proto: proto(gr), gauges: (gr.points as any[]).length },
        crossSections: sim.crossSections?.length ?? null,
      },
    };
  });

// A cheap status read (no copy).
const status = (page: Page) =>
  floodFrame(page).evaluate(() => {
    const s = (window as any).stores;
    const sim = s.simulation;
    return {
      timeInHours: sim.timeInHours as number,
      timeInDays: sim.timeInDays as number,
      started: !!sim.simulationStarted,
      running: !!sim.simulationRunning,
      points: (s.floodAreaDataset.points as unknown[]).length,
      tab: sim.config.tabs[s.ui.tabIndex] as string,
    };
  });

// Our page's own handler of the simulation's SimulationEnded log message: the
// moment F7 would read. Installed in the top document after each load; it
// reads (copies) the datasets synchronously and keeps the copy on
// window.__f6.ends. It touches nothing else.
async function installEndListener(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as any;
    w.__f6 = { ends: [] as unknown[] };
    window.addEventListener("message", (ev: MessageEvent) => {
      const iframe = document.querySelector('[data-testid="sim-frame"]') as HTMLIFrameElement | null;
      if (!iframe || ev.source !== iframe.contentWindow) return;
      let d: any = ev.data;
      if (typeof d === "string") {
        try {
          d = JSON.parse(d);
        } catch {
          return;
        }
      }
      if (d?.type !== "log" || d.content?.action !== "SimulationEnded") return;
      const t0 = performance.now();
      const s = (iframe.contentWindow as any).stores;
      const copy = (arr: ArrayLike<any>) => Array.from(arr ?? [], (p: any) => (p == null ? null : { x: p.x, y: p.y }));
      const points = copy(s.floodAreaDataset.points);
      const gauges = (s.gaugeReadingDataset.points as any[]).map(copy);
      const ms = performance.now() - t0;
      w.__f6.ends.push({
        reason: d.content.data?.reason ?? null,
        outcomeAcres: d.content.data?.outcome?.floodAreaAcres ?? null,
        ms,
        timeInHours: s.simulation.timeInHours,
        currentLength: s.floodAreaDataset.getCurrentPoints().length,
        points,
        gauges,
      });
    });
  });
}
const endReads = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__f6.ends);

// ---- Series arithmetic (node side) -------------------------------------------------

function summary(series: Series) {
  const pts = series.filter((p): p is Pt => p !== null);
  const holes = series.length - pts.length;
  let peak: Pt | null = null;
  for (const p of pts) if (peak === null || p.y > peak.y) peak = p;
  const wet = pts.filter((p) => p.y > 1);
  return {
    length: series.length,
    holes,
    first: series[0] ?? null,
    last: series.at(-1) ?? null,
    peakAcres: peak?.y ?? null,
    peakDay: peak?.x ?? null,
    firstDayAbove1Acre: wet[0]?.x ?? null,
    lastDayAbove1Acre: wet.at(-1)?.x ?? null,
  };
}
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

// Graph (readFloodGraph through the page's own debug handle) against a series.
function compareGraph(graph: any, series: Series) {
  const line = graph?.series?.[0]?.points ?? [];
  const pts = series.filter((p): p is Pt => p !== null);
  let maxDayDiff = 0;
  let maxAcreDiff = 0;
  const n = Math.min(line.length, pts.length);
  for (let i = 0; i < n; i++) {
    maxDayDiff = Math.max(maxDayDiff, Math.abs(line[i].hour / 24 - pts[i]!.x));
    maxAcreDiff = Math.max(maxAcreDiff, Math.abs(line[i].acres - pts[i]!.y));
  }
  return { graphOpen: !!graph?.open, graphPoints: line.length, seriesPoints: pts.length, compared: n, maxDayDiff, maxAcreDiff };
}

// ---- The student's hands -----------------------------------------------------------

async function boot(page: Page, pageId: string) {
  await page.goto(`/?sim=flooding-model&page=${pageId}`);
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect
    .poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] })
    .toBe(true);
  await expect(start).toBeEnabled({ timeout: 300_000 });
  return { sim, start };
}

// As the student: the slider's mark label's x, on the slider's rail (S3).
async function slideTo(page: Page, sim: FrameLocator, testId: string, label: string): Promise<void> {
  const root = sim.locator(`[data-testid="${testId}"]`);
  const mark = (await root.locator(".MuiSlider-markLabel").filter({ hasText: new RegExp(`^${label}$`) }).first().boundingBox())!;
  const rail = (await root.locator(".MuiSlider-rail").boundingBox())!;
  await page.mouse.click(mark.x + mark.width / 2, rail.y + rail.height / 2);
}

// The time slider hides its rail. As the student: drag the thumb to the
// day's mark label's x (a plain click on the label committed the first scrub
// but not a second one in the first counted attempt).
async function scrubTo(page: Page, sim: FrameLocator, day: number): Promise<unknown> {
  const root = sim.locator('[data-testid="time-slider"]');
  const mark = (await root.locator(".MuiSlider-markLabel").filter({ hasText: new RegExp(`^${day}$`) }).first().boundingBox())!;
  const thumb = (await root.locator(".MuiSlider-thumb").first().boundingBox())!;
  const from = { x: thumb.x + thumb.width / 2, y: thumb.y + thumb.height / 2 };
  const to = { x: mark.x + mark.width / 2, y: from.y };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 10 });
  await page.mouse.up();
  const geometry = { day, mark, thumb, from, to };
  console.log(`F6 scrub drag ${JSON.stringify(geometry)}`);
  return geometry;
}

async function openTab(page: Page, sim: FrameLocator, name: string): Promise<void> {
  const tabs = await floodFrame(page).evaluate(() => (window as any).stores.simulation.config.tabs as string[]);
  const i = tabs.indexOf(name);
  if (i < 0) throw new Error(`no ${name} tab on this page (${tabs.join(",")})`);
  await sim.getByRole("tab").nth(i).click();
  await expect.poll(async () => (await status(page)).tab, { timeout: 60_000 }).toBe(name);
}

async function waitEnd(page: Page, nth: number, label: string, during?: (days: number) => Promise<void>): Promise<number> {
  const t0 = Date.now();
  let done = false;
  while (!done) {
    if (Date.now() - t0 > RUN_MS) throw new Error(`${label}: no natural end within ${RUN_MS} ms`);
    await page.waitForTimeout(5000);
    const st = await status(page);
    if (during) await during(st.timeInDays);
    done = (await endsByItself(page)) >= nth;
  }
  const s = Math.round((Date.now() - t0) / 1000);
  console.log(`F6 ${label} ended by itself after ${s} s from Start`);
  return s;
}

const loadAvg = (): string => loadavg()[0]!.toFixed(2);

test.use({ viewport: { width: 1440, height: 900 } });

test("F6 probe: a1p7 time course read at the natural end, with the Graph tab, another tab, a scrub, a restart", async ({ page }, info) => {
  test.setTimeout(LOAD_MS + 3 * RUN_MS + 600_000);
  out(info);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const notes: Record<string, unknown> = { loadAtStart: loadAvg(), startedAt: new Date().toISOString() };
  const { sim, start } = await boot(page, "a1p7");
  await installEndListener(page);
  notes.iframeSrc = await page.locator(SIM).getAttribute("src");
  const before = await readDatasets(page);
  notes.beforeStart = { ...summary(before.raw), tab: before.tab, timeInHours: before.timeInHours, shape: before.shape };
  console.log(`F6 shape ${JSON.stringify(before.shape)}`);
  save("notes.json", notes);

  // ---- Run 1: heavy, Long, medium (the page's prescribed settings); Graph open.
  await slideTo(page, sim, "rain-intensity", "Heavy");
  await sim.locator('[data-testid="rain-duration-select"]').click();
  await sim.getByRole("option", { name: "Long", exact: true }).click();
  await expect.poll(async () => (await record(page)).filter((e) => e.name === "StormDurationUpdated").length, { timeout: 60_000 }).toBe(1);
  expect((await status(page)).tab).toBe("graph");
  await start.click();
  await expect.poll(async () => (await record(page)).filter((e) => e.name === "SimulationStarted").length, { timeout: 60_000 }).toBe(1);
  const started1 = (await record(page)).find((e) => e.name === "SimulationStarted");
  console.log(`F6 run1 Started ${JSON.stringify(started1.data)}`);
  let mid1: unknown = null;
  const run1s = await waitEnd(page, 1, "run1", async (days) => {
    if (mid1 === null && days >= 5) {
      const r = await readDatasets(page);
      mid1 = {
        timeInHours: r.timeInHours,
        rawLength: r.raw.length,
        currentLength: r.current.length,
        summaryCurrent: summary(r.current),
        gaugeLengths: r.gaugesRaw.map((g) => g.length),
        ms: r.ms,
        tab: r.tab,
        running: r.running,
        current: r.current,
      };
      save("run1-mid.json", mid1);
      console.log(`F6 run1 mid ${JSON.stringify({ ...(mid1 as any), current: undefined })}`);
    }
  });
  const ends1 = await endReads(page);
  const atEnd1 = ends1.find((e) => e.reason === "ByItself");
  const read1 = await readDatasets(page);
  const rec1 = await record(page);
  const ended1 = rec1.filter((e) => e.name === "SimulationEnded" && e.data?.reason === "ByItself")[0];
  const graph1 = await h<any>(page, "bridge.graph.read");
  const run1 = {
    runSeconds: run1s,
    started: started1.data,
    endedOutcomeFloodAreaAcres: ended1.data.outcome.floodAreaAcres,
    endedOutcomeTimeInHours: ended1.data.outcome.timeInHours,
    atEndMessage: {
      ms: atEnd1.ms,
      timeInHours: atEnd1.timeInHours,
      currentLength: atEnd1.currentLength,
      outcomeAcres: atEnd1.outcomeAcres,
      summary: summary(atEnd1.points),
      gauges: atEnd1.gauges.map(summary),
      identicalToLaterRead: same(atEnd1.points, read1.raw) && same(atEnd1.gauges, read1.gaugesRaw),
    },
    later: {
      ms: read1.ms,
      timeInHours: read1.timeInHours,
      running: read1.running,
      started: read1.started,
      tab: read1.tab,
      maxDay: read1.maxDay,
      snapshots: read1.snapshots,
      raw: summary(read1.raw),
      current: summary(read1.current),
      rawEqualsCurrent: same(read1.raw, read1.current),
      gauges: read1.gaugesRaw.map(summary),
      jsonBytesArea: JSON.stringify(read1.raw).length,
      jsonBytesGauges: JSON.stringify(read1.gaugesRaw).length,
    },
    graph: compareGraph(graph1, read1.current),
    s3: { peakAcres: 1376, peakDay: 3.96, firstDayAbove1Acre: 2.54, lastDayAbove1Acre: 5.88 },
  };
  save("run1-end.json", run1);
  save("run1-series.json", { area: read1.raw, gauges: read1.gaugesRaw });
  writeFileSync(join(OUT, "run1-area.csv"), "hour,day,acres\n" + read1.raw.map((p, i) => `${i},${p?.x ?? ""},${p?.y ?? ""}`).join("\n") + "\n");
  console.log(`F6 run1 ${JSON.stringify({ ...run1 })}`);

  // ---- 7: reading has no visible effect. At the end the scene is still.
  const frameEl = page.locator(SIM);
  const shotA = await frameEl.screenshot();
  const evA = (await h<any[]>(page, "events")).length;
  const recA = (await record(page)).length;
  const stA = await status(page);
  const times: number[] = [];
  for (let i = 0; i < 5; i++) times.push((await readDatasets(page)).ms);
  const shotB = await frameEl.screenshot();
  const shotC = await frameEl.screenshot();
  const effect = {
    readMs: times,
    screenshotsIdenticalAcrossReads: shotA.equals(shotB),
    screenshotsIdenticalWithoutRead: shotB.equals(shotC),
    eventsBefore: evA,
    eventsAfter: (await h<any[]>(page, "events")).length,
    recordBefore: recA,
    recordAfter: (await record(page)).length,
    statusBefore: stA,
    statusAfter: await status(page),
  };
  save("effect.json", effect);
  console.log(`F6 effect ${JSON.stringify(effect)}`);

  // ---- 3: scrub back to day 5 (the student), then forward to day 14.
  const scrubGeometry: unknown[] = [];
  scrubGeometry.push(await scrubTo(page, sim, 5));
  await expect.poll(async () => (await status(page)).timeInDays, { timeout: 60_000 }).toBeLessThan(13);
  await page.waitForTimeout(2000);
  const scrubbed = await readDatasets(page);
  save("run1-scrub-back.json", {
    timeInHours: scrubbed.timeInHours,
    timeInDays: scrubbed.timeInDays,
    running: scrubbed.running,
    raw: summary(scrubbed.raw),
    current: summary(scrubbed.current),
    rawIdenticalToEnd: same(scrubbed.raw, read1.raw),
    sliderEvents: (await record(page)).filter((e) => e.name === "TimeSliderChanged").map((e) => e.data),
  });
  scrubGeometry.push(await scrubTo(page, sim, 14));
  await expect.poll(async () => (await status(page)).timeInDays, { timeout: 60_000 }).toBeGreaterThanOrEqual(14);
  await page.waitForTimeout(2000);
  const restored = await readDatasets(page);
  const graphRestored = await h<any>(page, "bridge.graph.read");
  const scrub = {
    sliderEvents: (await record(page)).filter((e) => e.name === "TimeSliderChanged").map((e) => e.data),
    scrubGeometry,
    back: {
      timeInHours: scrubbed.timeInHours,
      timeInDays: scrubbed.timeInDays,
      running: scrubbed.running,
      raw: summary(scrubbed.raw),
      current: summary(scrubbed.current),
      rawIdenticalToEnd: same(scrubbed.raw, read1.raw),
      gaugesRawIdenticalToEnd: same(scrubbed.gaugesRaw, read1.gaugesRaw),
      currentIsPrefixOfEnd: same(scrubbed.current, read1.raw.slice(0, scrubbed.current.length)),
    },
    forward: {
      timeInHours: restored.timeInHours,
      timeInDays: restored.timeInDays,
      running: restored.running,
      raw: summary(restored.raw),
      current: summary(restored.current),
      rawIdenticalToEnd: same(restored.raw, read1.raw),
      currentIdenticalToEnd: same(restored.current, read1.current),
      gaugesIdenticalToEnd: same(restored.gaugesRaw, read1.gaugesRaw),
    },
    graphAfterForward: compareGraph(graphRestored, restored.current),
  };
  save("run1-scrub.json", scrub);
  console.log(`F6 scrub ${JSON.stringify(scrub)}`);

  // ---- 4 and 2: Restart, medium rain, run 2; the student opens Maps mid-run.
  await sim.locator('[data-testid="restart-button"]').click();
  await expect.poll(async () => (await record(page)).filter((e) => e.name === "SimulationRestarted").length, { timeout: 60_000 }).toBe(1);
  await page.waitForTimeout(1000);
  const afterRestart = await readDatasets(page);
  const restart = {
    timeInHours: afterRestart.timeInHours,
    raw: summary(afterRestart.raw),
    gaugeLengths: afterRestart.gaugesRaw.map((g) => g.length),
    endMessagesSoFar: (await endReads(page)).map((e) => e.reason),
  };
  save("restart.json", restart);
  console.log(`F6 restart ${JSON.stringify(restart)}`);
  await slideTo(page, sim, "rain-intensity", "Med");
  await expect.poll(async () => (await record(page)).filter((e) => e.name === "RainIntensityUpdated").length, { timeout: 60_000 }).toBe(2);
  await start.click();
  await expect.poll(async () => (await record(page)).filter((e) => e.name === "SimulationStarted").length, { timeout: 60_000 }).toBe(2);
  const started2 = (await record(page)).filter((e) => e.name === "SimulationStarted")[1];
  console.log(`F6 run2 Started ${JSON.stringify(started2.data)}`);
  let mapsOpenedAtDay: number | null = null;
  let mid2: unknown = null;
  const run2s = await waitEnd(page, 2, "run2", async (days) => {
    if (mapsOpenedAtDay === null && days >= 1) {
      await openTab(page, sim, "maps");
      mapsOpenedAtDay = (await status(page)).timeInDays;
      console.log(`F6 run2 the student opened Maps at day ${mapsOpenedAtDay}`);
    }
    if (mid2 === null && days >= 6) {
      const r = await readDatasets(page);
      mid2 = { timeInHours: r.timeInHours, rawLength: r.raw.length, currentLength: r.current.length, tab: r.tab, summaryCurrent: summary(r.current) };
      console.log(`F6 run2 mid ${JSON.stringify(mid2)}`);
    }
  });
  // The fixture: the page's events at the moment of the second end.
  const events2 = await h<any[]>(page, "events");
  const rec2 = await record(page);
  const fixture = process.env.HAZBOT_F6_FIXTURE;
  const streamText = events2.map((e) => JSON.stringify(e)).join("\n") + "\n";
  if (fixture) writeFileSync(fixture, streamText);
  writeFileSync(join(OUT, "a1p7-two-runs.events.jsonl"), streamText);
  const sid = rec2.find((e) => e.kind === "session")?.sessionId as string;
  writeFileSync(
    join(OUT, "a1p7-two-runs.record.jsonl"),
    rec2.map((e) => JSON.stringify(e).split(JSON.stringify(sid)).join(JSON.stringify(FIXTURE_SESSION))).join("\n") + "\n",
  );
  const ends2 = await endReads(page);
  const atEnd2 = ends2.filter((e) => e.reason === "ByItself")[1];
  const read2 = await readDatasets(page);
  const graph2closed = await h<any>(page, "bridge.graph.read");
  const ended2 = rec2.filter((e) => e.name === "SimulationEnded" && e.data?.reason === "ByItself")[1];
  // The student opens the Graph tab after the end; then the graph is read.
  await openTab(page, sim, "graph");
  await expect.poll(async () => ((await h<any>(page, "bridge.graph.read"))?.series?.[0]?.points?.length ?? 0), { timeout: 120_000 }).toBeGreaterThan(0);
  const graph2 = await h<any>(page, "bridge.graph.read");
  const run2 = {
    runSeconds: run2s,
    started: started2.data,
    mapsOpenedAtDay,
    mid: mid2,
    endedOutcomeFloodAreaAcres: ended2.data.outcome.floodAreaAcres,
    endMessages: ends2.map((e) => e.reason),
    atEndMessage: {
      ms: atEnd2.ms,
      timeInHours: atEnd2.timeInHours,
      currentLength: atEnd2.currentLength,
      summary: summary(atEnd2.points),
      gauges: atEnd2.gauges.map(summary),
      identicalToLaterRead: same(atEnd2.points, read2.raw) && same(atEnd2.gauges, read2.gaugesRaw),
    },
    later: { tab: read2.tab, raw: summary(read2.raw), current: summary(read2.current), gauges: read2.gaugesRaw.map(summary), ms: read2.ms },
    differsFromRun1: !same(read2.raw, read1.raw),
    pointsEqualToRun1: read2.raw.filter((p, i) => same(p, read1.raw[i])).length,
    graphWhileMapsOpen: { open: graph2closed?.open, points: graph2closed?.series?.length ?? 0 },
    graphAfterStudentOpensIt: compareGraph(graph2, read2.current),
    recordEntries: rec2.length,
    events: events2.length,
    runCardsAbandoned: rec2.filter((e) => e.kind === "abandoned").length,
  };
  save("run2-end.json", run2);
  save("run2-series.json", { area: read2.raw, gauges: read2.gaugesRaw });
  console.log(`F6 run2 ${JSON.stringify(run2)}`);

  // ---- Run 3: heavy again, Maps opened BEFORE Start.
  if (process.env.HAZBOT_F6_RUN3 !== "0") {
    await sim.locator('[data-testid="restart-button"]').click();
    await expect.poll(async () => (await record(page)).filter((e) => e.name === "SimulationRestarted").length, { timeout: 60_000 }).toBe(2);
    await slideTo(page, sim, "rain-intensity", "Heavy");
    await expect.poll(async () => (await record(page)).filter((e) => e.name === "RainIntensityUpdated").length, { timeout: 60_000 }).toBe(3);
    await openTab(page, sim, "maps");
    await start.click();
    await expect.poll(async () => (await record(page)).filter((e) => e.name === "SimulationStarted").length, { timeout: 60_000 }).toBe(3);
    const started3 = (await record(page)).filter((e) => e.name === "SimulationStarted")[2];
    const tabs3: string[] = [];
    const run3s = await waitEnd(page, 3, "run3", async () => {
      tabs3.push((await status(page)).tab);
    });
    const ends3 = await endReads(page);
    const atEnd3 = ends3.filter((e) => e.reason === "ByItself")[2];
    const read3 = await readDatasets(page);
    const run3 = {
      runSeconds: run3s,
      started: started3.data,
      tabsSeenDuringRun: [...new Set(tabs3)],
      atEndMessage: { timeInHours: atEnd3.timeInHours, summary: summary(atEnd3.points), identicalToRun1AtEnd: same(atEnd3.points, atEnd1.points) },
      later: { tab: read3.tab, raw: summary(read3.raw) },
      areaIdenticalToRun1: same(read3.raw, read1.raw),
      gaugesIdenticalToRun1: same(read3.gaugesRaw, read1.gaugesRaw),
      maxAcreDiffToRun1: Math.max(...read3.raw.map((p, i) => Math.abs((p?.y ?? NaN) - (read1.raw[i]?.y ?? NaN)))),
    };
    save("run3-end.json", run3);
    console.log(`F6 run3 ${JSON.stringify(run3)}`);
  }

  notes.loadAtEnd = loadAvg();
  notes.pageErrors = errors;
  notes.operateDispatched = (await record(page)).filter((e) => e.kind === "action-dispatched").map((e) => e.action?.type);
  notes.nonStudentEvents = (await record(page)).filter((e) => e.kind === "student-event" && e.actor !== "student").length;
  save("notes.json", notes);
  console.log(`F6 SUMMARY load ${notes.loadAtStart} -> ${notes.loadAtEnd}; run1 ${run1s} s, run2 ${run2s} s; errors ${errors.length}`);
  expect(notes.nonStudentEvents).toBe(0);
});

test("F6 probe: the storm and rain options each page offers, and the days recorded for each storm word", async ({ page }, info) => {
  test.setTimeout(4 * LOAD_MS + 600_000);
  out(info);
  const options: Record<string, unknown> = {};
  for (const pageId of ["a1p7", "a2p6", "a5p4", "a5p5"]) {
    const { sim } = await boot(page, pageId);
    const iframeSrc = await page.locator(SIM).getAttribute("src");
    const config = await floodFrame(page).evaluate(() => {
      const s = (window as any).stores;
      const c = s.simulation.config;
      const pick = ["preset", "extremeRain", "veryLongStorm", "rainStrength", "rainIntensity", "rainDuration", "startingWaterLevel", "maxLevees", "tabs", "activeTab", "mapType", "view3d", "permeabilityValues", "simulationLength", "rainStartDay"];
      const out: Record<string, unknown> = {};
      for (const k of pick) out[k] = c[k];
      return {
        config: out,
        locationSearch: window.location.search,
        inputs: { rainIntensity: s.simulation.rainIntensity, rainDurationInDays: s.simulation.rainDurationInDays },
      };
    });
    const rainMarks = await sim.locator('[data-testid="rain-intensity"] .MuiSlider-markLabel').allInnerTexts();
    const levelMarks = await sim.locator('[data-testid="starting-water-level"] .MuiSlider-markLabel').allInnerTexts();
    // As the student: open the storm menu, read it, close it with Escape.
    await sim.locator('[data-testid="rain-duration-select"]').click();
    const opts = sim.getByRole("option");
    await expect(opts.first()).toBeVisible();
    const stormOptions = await opts.allInnerTexts();
    const stormValues = await opts.evaluateAll((els) => els.map((e) => e.getAttribute("data-value")));
    options[pageId] = { iframeSrc, ...config, rainMarks, levelMarks, stormOptions, stormValues };
    console.log(`F6 options ${pageId} ${JSON.stringify(options[pageId])}`);
    save("options.json", options);
    // Close the menu as a keyboard user would: Escape inside the menu's list.
    await sim.getByRole("listbox").press("Escape");
    await expect(opts).toHaveCount(0);

    if (pageId === "a5p4") {
      const days: Record<string, unknown> = {};
      for (const word of ["Short", "Medium", "Long", "Very Long"]) {
        await sim.locator('[data-testid="rain-duration-select"]').click();
        await sim.getByRole("option", { name: word, exact: true }).click();
        await expect.poll(async () => (await record(page)).filter((e) => e.name === "StormDurationUpdated").at(-1)?.data?.value, { timeout: 60_000 }).toBe(word);
        const inDays = await floodFrame(page).evaluate(() => (window as any).stores.simulation.rainDurationInDays);
        const entry: Record<string, unknown> = { rainDurationInDays: inDays, loggedValue: word };
        if (word === "Short" || word === "Very Long") {
          const n = (await record(page)).filter((e) => e.name === "SimulationStarted").length;
          await sim.locator('[data-testid="start-stop-button"]').click();
          await expect.poll(async () => (await record(page)).filter((e) => e.name === "SimulationStarted").length, { timeout: 60_000 }).toBe(n + 1);
          entry.started = (await record(page)).filter((e) => e.name === "SimulationStarted").at(-1).data;
          await sim.locator('[data-testid="restart-button"]').click();
          await expect.poll(async () => (await floodFrame(page).evaluate(() => (window as any).stores.simulation.simulationStarted)), { timeout: 60_000 }).toBe(false);
        }
        days[word] = entry;
        console.log(`F6 days ${word} ${JSON.stringify(entry)}`);
      }
      save("storm-days.json", days);
    }
  }
});
