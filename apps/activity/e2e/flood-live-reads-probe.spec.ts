// Plan 018, unit M0 (a MEASUREMENT probe, not product code, not a test of
// product behaviour): the live reads the flood facts need.
// Plan: docs/plans/2026-12-05-018-feat-flood-engine-and-scaffolding-build-plan.md,
// "M0", correction C1, and the branch rule for F2 and P2 fixed there.
// Results: docs/completion/018-M0.md, data in docs/completion/018-M0-data/.
//
// Opt-in: every test is skipped unless FLOOD_LIVE_PROBE=1 (so a full e2e pass
// never runs it). Run it only through the queue:
//   FLOOD_LIVE_PROBE=1 PORT=5312 tools/e2e/run-queue.sh <label> flood-live-reads-probe
//   (EXTRA="--grep=M0-series" | "--grep=M0-map" | "--grep=M0-watertable" | "--grep=M0-periodic" for one group)
//
// The spec plays the student only: it moves the simulation's own sliders and
// menu, presses Start, Pause (the start/stop button while running), Restart and
// Reload, drags the time slider, opens tabs and presses the Maps tab's Time
// Period buttons, as a student would. Every READ is a pure read:
//   - in our top document, a `message` listener added AFTER the LARA host's own
//     (packages/sim-host/src/lara/host.ts, `iframePhoneEndpoint`, which is also a
//     window `message` listener), so it runs in the same dispatch, right after the
//     host has emitted the event to its subscribers: the moment our page's
//     handler of a log message sees (as features/flood-facts.ts's F7 handler of
//     SimulationEnded does). In it, the PRODUCT's reader
//     `readFloodTimeCourse(createReachIn(iframe), outcome.timeInHours + 1)`
//     (packages/sim-host/src/sims/flooding-model/time-course.ts, loaded from the
//     dev server as flood-time-course.spec.ts does) is called, plus a plain copy
//     of `points` whatever its length;
//   - in the flood frame: a capture-phase `click` listener on the document and a
//     bubble-phase one on the window, which only note the time and the length of
//     `stores.floodAreaDataset.points` (the last moment before the simulation's
//     own click handler runs, and the first moment after it);
//   - a requestAnimationFrame sampler in the flood frame (as
//     flood-saturation-probe.spec.ts) for the water table.
// Nothing of ours presses, sets, calls or patches anything in the simulation.
// The assertions check only the probe's own consistency (the settings asked for
// were the ones run; the expected messages arrived; no non-student event).
import { mkdirSync, readFileSync, existsSync, writeFileSync } from "node:fs";
import { loadavg } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Frame, FrameLocator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

test.skip(process.env.FLOOD_LIVE_PROBE !== "1", "opt-in measurement probe (plan 018 M0): set FLOOD_LIVE_PROBE=1");

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 300_000;
const RUN_MS = 1_800_000;
const REPO = fileURLToPath(new URL("../../../", import.meta.url));
const OUT = process.env.HAZBOT_M0_OUT ?? join(REPO, "docs/completion/018-M0-data");
const PAUSE_AFTER_HOUR = 101; // "a pause after hour 100" (plan 018 M0 (1))
const REPS = 3;

const save = (name: string, value: unknown): void => {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, name), JSON.stringify(value, null, 1) + "\n");
};
const load = (): number => Number(loadavg()[0]!.toFixed(2));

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
const countEv = async (page: Page, name: string, reason?: string): Promise<number> =>
  (await record(page)).filter((e) => e.kind === "student-event" && e.name === name && (reason === undefined || e.data?.reason === reason)).length;

async function boot(page: Page, pageId: string) {
  await page.goto(`/?sim=flooding-model&page=${pageId}`);
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [500] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  return { sim, start };
}

// As the student: the slider's mark label's x, on the slider's rail.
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
// As the student: drag the time slider's thumb to a day's mark (flood-dataset-probe.spec.ts).
async function scrubTo(page: Page, sim: FrameLocator, day: number): Promise<void> {
  const root = sim.locator('[data-testid="time-slider"]');
  const mark = (await root.locator(".MuiSlider-markLabel").filter({ hasText: new RegExp(`^${day}$`) }).first().boundingBox())!;
  const thumb = (await root.locator(".MuiSlider-thumb").first().boundingBox())!;
  const from = { x: thumb.x + thumb.width / 2, y: thumb.y + thumb.height / 2 };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(mark.x + mark.width / 2, from.y, { steps: 10 });
  await page.mouse.up();
}
async function openTab(page: Page, sim: FrameLocator, name: string): Promise<void> {
  const tabs = await floodFrame(page).evaluate(() => (window as any).stores.simulation.config.tabs as string[]);
  const i = tabs.indexOf(name);
  if (i < 0) throw new Error(`no ${name} tab (${tabs.join(",")})`);
  await sim.getByRole("tab").nth(i).click();
  await expect.poll(() => floodFrame(page).evaluate(() => (window as any).stores.simulation.config.tabs[(window as any).stores.ui.tabIndex]), { timeout: 60_000 }).toBe(name);
}
const simState = (page: Page) =>
  floodFrame(page).evaluate(() => {
    const s = (window as any).stores;
    const sim = s.simulation;
    return {
      timeInHours: sim.timeInHours as number,
      started: !!sim.simulationStarted,
      running: !!sim.simulationRunning,
      areaLength: (s.floodAreaDataset.points as unknown[]).length,
      currentLength: (s.floodAreaDataset.getCurrentPoints() as unknown[]).length,
      gaugeLengths: (s.gaugeReadingDataset.points as unknown[][]).map((a) => a.length),
      rainDurationInDays: sim.rainDurationInDays as number,
    };
  });
const waitHour = (page: Page, hour: number) =>
  floodFrame(page).waitForFunction((n) => (window as any).stores.simulation.timeInHours >= n, hour, { polling: "raf", timeout: RUN_MS });
// Two animation frames in the flood frame (the simulation ticks on rAF).
const twoFrames = (page: Page) => floodFrame(page).evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));

// ---- The reads -----------------------------------------------------------------

const LOGGED = ["SimulationEnded", "SimulationStopped", "SimulationRestarted", "SimulationReloaded", "SimulationStarted", "TimePeriodChanged", "TimeSliderChanged"];

async function installReads(page: Page): Promise<void> {
  const files = {
    reader: `/@fs${REPO}packages/sim-host/src/sims/flooding-model/time-course.ts`,
    reach: `/@fs${REPO}packages/sim-host/src/bridge/reach-in.ts`,
    logged: LOGGED,
  };
  await page.evaluate(async (f) => {
    const m = await import(/* @vite-ignore */ f.reader);
    const r = await import(/* @vite-ignore */ f.reach);
    const iframe = document.querySelector('[data-testid="sim-frame"]') as HTMLIFrameElement;
    const reach = r.createReachIn(iframe);
    const w = window as any;
    w.__m0 = { msgs: [] as unknown[] };
    window.addEventListener("message", (ev: MessageEvent) => {
      if (ev.source !== iframe.contentWindow) return;
      let d: any = ev.data;
      if (typeof d === "string") {
        try {
          d = JSON.parse(d);
        } catch {
          return;
        }
      }
      if (d?.type !== "log" || !f.logged.includes(d.content?.action)) return;
      const tAbs = performance.timeOrigin + performance.now();
      const s = (iframe.contentWindow as any).stores;
      const sim = s.simulation;
      const area = s.floodAreaDataset.points as any[];
      const gauges = s.gaugeReadingDataset.points as any[][];
      const evs = w.__hazbot.events() as any[];
      const row: any = {
        action: d.content.action,
        reason: d.content.data?.reason ?? null,
        outcomeTimeInHours: d.content.data?.outcome?.timeInHours ?? null,
        outcomeFloodAreaAcres: d.content.data?.outcome?.floodAreaAcres ?? null,
        data: d.content.data ?? null,
        tAbs,
        hostAlreadyEmitted: evs.at(-1)?.name === d.content.action,
        timeInHours: sim.timeInHours,
        started: !!sim.simulationStarted,
        running: !!sim.simulationRunning,
        timePeriod: sim.config.timePeriod ?? null,
        areaLength: area.length,
        gaugeLengths: gauges.map((g) => g.length),
        rawArea: Array.from(area, (p: any) => (p == null ? null : p.y)),
        rawGauges: gauges.map((g) => Array.from(g, (p: any) => (p == null ? null : p.y))),
      };
      const oh = row.outcomeTimeInHours;
      if (typeof oh === "number") {
        const t0 = performance.now();
        const read = m.readFloodTimeCourse(reach, oh + 1);
        row.readMs = performance.now() - t0;
        row.read = read.ok ? { ok: true, points: read.points, holes: read.holes, nonFinite: read.nonFinite, area: read.area, gauges: read.gauges } : read;
      }
      w.__m0.msgs.push(row);
    });
  }, files);
  await floodFrame(page).evaluate(() => {
    const w = window as any;
    w.__m0f = { clicks: [] as unknown[] };
    const note = (phase: string, ev: Event) => {
      const el = (ev.target as Element | null)?.closest?.("[data-testid]");
      w.__m0f.clicks.push({
        phase,
        testid: el?.getAttribute("data-testid") ?? null,
        tAbs: performance.timeOrigin + performance.now(),
        areaLength: w.stores.floodAreaDataset.points.length,
        timeInHours: w.stores.simulation.timeInHours,
        started: !!w.stores.simulation.simulationStarted,
      });
    };
    document.addEventListener("click", (e) => note("capture", e), true);
    window.addEventListener("click", (e) => note("bubble-window", e), false);
  });
}
const msgs = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__m0.msgs);
const clicks = (page: Page): Promise<any[]> => floodFrame(page).evaluate(() => (window as any).__m0f.clicks);
const msgCount = async (page: Page, action: string, reason?: string) =>
  (await msgs(page)).filter((m) => m.action === action && (reason === undefined || m.reason === reason)).length;
async function waitMsg(page: Page, action: string, n: number, reason?: string): Promise<any> {
  await expect.poll(() => msgCount(page, action, reason), { timeout: 60_000, intervals: [100] }).toBe(n);
  return (await msgs(page)).filter((m) => m.action === action && (reason === undefined || m.reason === reason))[n - 1];
}

// ---- Series arithmetic (node side) -------------------------------------------------

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
function peakOf(area: (number | null)[]) {
  let at = -1;
  let v = -Infinity;
  area.forEach((y, i) => {
    if (y !== null && y > v) {
      v = y;
      at = i;
    }
  });
  return { peakHour: at, peakAcres: v };
}
function prefixCheck(area: (number | null)[], gauges: (number | null)[][], ref: { area: (number | null)[]; gauges: (number | null)[][] }) {
  const n = area.length;
  const firstDiff = area.findIndex((y, i) => y !== ref.area[i]);
  return {
    points: n,
    areaIsPrefixOfNaturalEnd: n <= ref.area.length && same(area, ref.area.slice(0, n)),
    gaugesArePrefixOfNaturalEnd: gauges.length === ref.gauges.length && gauges.every((g, k) => same(g, ref.gauges[k]!.slice(0, g.length))),
    firstDifferingHour: firstDiff,
  };
}
function pastPeak(area: (number | null)[]) {
  const p = peakOf(area);
  const lastHour = area.length - 1;
  return { ...p, lastHour, lastAcres: area[lastHour] ?? null, pastThePeak: p.peakHour >= 0 && p.peakHour < lastHour && (area[lastHour] ?? Infinity) < p.peakAcres };
}

// a2p1 with Heavy rain and the 3-day storm (B1's key `a2p1, heavy, 3, medium`).
async function setA2p1(page: Page, sim: FrameLocator): Promise<void> {
  await slideTo(page, sim, "rain-intensity", "Heavy");
  await pickStorm(sim, "Long");
  await expect.poll(async () => (await simState(page)).rainDurationInDays, { timeout: 60_000 }).toBe(3);
}
const startedData = async (page: Page) => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").at(-1)?.data;
async function pressStart(page: Page, sim: FrameLocator): Promise<any> {
  const n = await countEv(page, "SimulationStarted");
  await sim.locator('[data-testid="start-stop-button"]').click();
  await expect.poll(() => countEv(page, "SimulationStarted"), { timeout: 60_000, intervals: [100] }).toBe(n + 1);
  return startedData(page);
}
const REF_FILE = "series-a2p1-heavy-3d-natural-end.json";

test.use({ viewport: { width: 1440, height: 900 } });

// ---- Group 1: the series at a pause, a scrub during a pause, a cut after a pause --------

test("M0-series pause: a2p1 Heavy 3 days, the series read at a pause after hour 100, a scrub during the pause, Restart after it", async ({ page }) => {
  test.setTimeout(LOAD_MS + 4 * RUN_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const meta: any = { test: "pause", startedAt: new Date().toISOString(), loadAtStart: load() };
  const t0 = Date.now();
  const { sim } = await boot(page, "a2p1");
  meta.bootSeconds = (Date.now() - t0) / 1000;
  await installReads(page);
  await setA2p1(page, sim);

  // Reference: one uninterrupted run to its natural end, read in the end handler.
  const tStart = Date.now();
  const started0 = await pressStart(page, sim);
  expect(started0).toMatchObject({ rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", activeTimePeriod: "past" });
  const end0 = await waitMsgLong(page, "SimulationEnded", 1, "ByItself");
  const ref = { started: started0, runSeconds: (Date.now() - tStart) / 1000, outcomeTimeInHours: end0.outcomeTimeInHours, readOk: end0.read?.ok ?? false, area: end0.read.area as (number | null)[], gauges: end0.read.gauges as (number | null)[][] };
  save(REF_FILE, { ...ref, ...peakOf(ref.area), rainStopsHour: 24 + 24 * 3 });
  meta.reference = { runSeconds: ref.runSeconds, simulatedHoursPerSecond: ref.outcomeTimeInHours / ref.runSeconds, points: ref.area.length, ...peakOf(ref.area), readMs: end0.readMs };
  await sim.locator('[data-testid="restart-button"]').click();
  await expect.poll(() => countEv(page, "SimulationRestarted"), { timeout: 60_000 }).toBe(1);
  meta.restartAfterNaturalEndFiredAnEnd = (await countEv(page, "SimulationEnded")) > 1;

  const reps: any[] = [];
  for (let rep = 1; rep <= REPS + 1; rep++) {
    const resume = rep === REPS + 1; // the extra repetition: resume after the pause and run to the natural end
    const r: any = { rep, resume, startedAt: new Date().toISOString(), load: load() };
    r.started = await pressStart(page, sim);
    await waitHour(page, PAUSE_AFTER_HOUR);
    const stoppedBefore = await msgCount(page, "SimulationStopped");
    await sim.locator('[data-testid="start-stop-button"]').click();
    const atPause = await waitMsg(page, "SimulationStopped", stoppedBefore + 1);
    await expect.poll(() => countEv(page, "SimulationStopped"), { timeout: 60_000, intervals: [100] }).toBe(stoppedBefore + 1);
    await twoFrames(page);
    const later = await simState(page);
    r.pause = {
      hourAtHandler: atPause.timeInHours,
      outcomeTimeInHours: atPause.outcomeTimeInHours,
      runningAtHandler: atPause.running,
      hostAlreadyEmitted: atPause.hostAlreadyEmitted,
      areaLengthAtHandler: atPause.areaLength,
      gaugeLengthsAtHandler: atPause.gaugeLengths,
      productRead: atPause.read ? { ok: atPause.read.ok, points: atPause.read.points ?? null, holes: atPause.read.holes ?? null, reason: atPause.read.reason ?? null, detail: atPause.read.detail ?? null } : null,
      readMs: atPause.readMs ?? null,
      prefix: prefixCheck(atPause.rawArea, atPause.rawGauges, ref),
      ...pastPeak(atPause.rawArea),
      laterAfterTwoFrames: later,
      laterSameLength: later.areaLength === atPause.areaLength && later.timeInHours === atPause.timeInHours,
    };
    if (!resume) {
      // (4) A scrub during the pause (the student drags the slider back to day 2).
      const slid = await countEv(page, "TimeSliderChanged");
      await scrubTo(page, sim, 2);
      await expect.poll(() => countEv(page, "TimeSliderChanged"), { timeout: 60_000, intervals: [100] }).toBe(slid + 1);
      await expect.poll(async () => (await simState(page)).timeInHours, { timeout: 60_000 }).toBeLessThan(PAUSE_AFTER_HOUR);
      await twoFrames(page);
      const scrubbed = await floodFrame(page).evaluate(() => {
        const s = (window as any).stores;
        return {
          timeInHours: s.simulation.timeInHours,
          started: !!s.simulation.simulationStarted,
          running: !!s.simulation.simulationRunning,
          area: Array.from(s.floodAreaDataset.points as any[], (p: any) => (p == null ? null : p.y)),
          gauges: (s.gaugeReadingDataset.points as any[][]).map((g) => Array.from(g, (p: any) => (p == null ? null : p.y))),
          currentLength: s.floodAreaDataset.getCurrentPoints().length,
        };
      });
      r.scrub = {
        sliderEvent: (await record(page)).filter((e) => e.name === "TimeSliderChanged").at(-1)?.data ?? null,
        timeInHours: scrubbed.timeInHours,
        started: scrubbed.started,
        running: scrubbed.running,
        pointsLength: scrubbed.area.length,
        currentLength: scrubbed.currentLength,
        pointsUnchangedByScrub: same(scrubbed.area, atPause.rawArea) && same(scrubbed.gauges, atPause.rawGauges),
      };
      // A cut after the pause and scrub: Restart (the run's end has not fired yet).
      const endsBefore = await msgCount(page, "SimulationEnded");
      const clicksBefore = (await clicks(page)).length;
      await sim.locator('[data-testid="restart-button"]').click();
      const cut = await waitMsg(page, "SimulationEnded", endsBefore + 1);
      await expect.poll(() => countEv(page, "SimulationRestarted"), { timeout: 60_000 }).toBe(rep + 1);
      const cl = (await clicks(page)).slice(clicksBefore).filter((c) => c.testid === "restart-button");
      r.cutAfterPause = cutRow(cut, cl, ref);
    } else {
      const ends = await msgCount(page, "SimulationEnded", "ByItself");
      await sim.locator('[data-testid="start-stop-button"]').click();
      const end = await waitMsgLong(page, "SimulationEnded", ends + 1, "ByItself");
      r.resumedToNaturalEnd = {
        outcomeTimeInHours: end.outcomeTimeInHours,
        productReadOk: end.read?.ok ?? false,
        areaIdenticalToUninterrupted: same(end.read?.area, ref.area),
        gaugesIdenticalToUninterrupted: same(end.read?.gauges, ref.gauges),
      };
      await sim.locator('[data-testid="restart-button"]').click();
      await expect.poll(() => countEv(page, "SimulationRestarted"), { timeout: 60_000 }).toBe(rep + 1);
    }
    reps.push(r);
    save("series-pause.json", { meta, reps });
    console.log(`M0 pause rep ${rep} ${JSON.stringify({ pause: { ...r.pause, laterAfterTwoFrames: undefined }, scrub: r.scrub, cut: r.cutAfterPause && { ...r.cutAfterPause }, resumed: r.resumedToNaturalEnd })}`);
  }
  meta.loadAtEnd = load();
  meta.pageErrors = errors;
  meta.nonStudentEvents = (await record(page)).filter((e) => e.kind === "student-event" && e.actor !== undefined && e.actor !== "student").length;
  meta.actionsDispatched = (await record(page)).filter((e) => e.kind === "action-dispatched").length;
  save("series-pause.json", { meta, reps });
  expect(meta.nonStudentEvents).toBe(0);
  expect(meta.actionsDispatched).toBe(0);
});

function cutRow(cut: any, cl: any[], ref: { area: (number | null)[]; gauges: (number | null)[][] } | null) {
  const capture = cl.find((c) => c.phase === "capture") ?? null;
  const bubble = cl.find((c) => c.phase === "bubble-window") ?? null;
  return {
    reason: cut.reason,
    hostAlreadyEmitted: cut.hostAlreadyEmitted,
    outcomeTimeInHours: cut.outcomeTimeInHours,
    outcomeFloodAreaAcres: cut.outcomeFloodAreaAcres,
    refAcresAtThatHour: ref && cut.outcomeTimeInHours !== null ? ref.area[cut.outcomeTimeInHours] ?? null : null,
    atHandler: { timeInHours: cut.timeInHours, started: cut.started, areaLength: cut.areaLength, gaugeLengths: cut.gaugeLengths },
    productRead: cut.read ? { ok: cut.read.ok, points: cut.read.points ?? null, reason: cut.read.reason ?? null, detail: cut.read.detail ?? null } : null,
    clickCapture: capture && { areaLength: capture.areaLength, timeInHours: capture.timeInHours },
    clickBubbleWindow: bubble && { areaLength: bubble.areaLength, timeInHours: bubble.timeInHours },
    // Milliseconds; negative = the series was already cleared that long before our handler ran.
    msFromClickCaptureToHandler: capture ? cut.tAbs - capture.tAbs : null,
    msFromSimClickHandlerDoneToHandler: bubble ? cut.tAbs - bubble.tAbs : null,
  };
}

async function waitMsgLong(page: Page, action: string, n: number, reason?: string): Promise<any> {
  await expect.poll(() => msgCount(page, action, reason), { timeout: RUN_MS, intervals: [1000] }).toBe(n);
  return (await msgs(page)).filter((m) => m.action === action && (reason === undefined || m.reason === reason))[n - 1];
}

// ---- Group 1b: cuts while running: Restart and Reload ---------------------------------

test("M0-series cut: a2p1 Heavy 3 days, Restart and Reload pressed while running after hour 100", async ({ page }) => {
  test.setTimeout(LOAD_MS + 2 * REPS * RUN_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const meta: any = { test: "cut", startedAt: new Date().toISOString(), loadAtStart: load() };
  const ref = existsSync(join(OUT, REF_FILE)) ? (JSON.parse(readFileSync(join(OUT, REF_FILE), "utf8")) as { area: (number | null)[]; gauges: (number | null)[][] }) : null;
  meta.referenceAvailable = ref !== null;
  const { sim } = await boot(page, "a2p1");
  await installReads(page);
  const rows: any[] = [];
  for (const button of ["restart-button", "reload-button"] as const) {
    for (let rep = 1; rep <= REPS; rep++) {
      await setA2p1(page, sim); // Reload resets the inputs to the page's defaults, so set them each time
      const r: any = { button, rep, startedAt: new Date().toISOString(), load: load() };
      r.started = await pressStart(page, sim);
      expect(r.started).toMatchObject({ rainIntensity: "heavy", stormDuration: 3 });
      await waitHour(page, PAUSE_AFTER_HOUR);
      const endsBefore = await msgCount(page, "SimulationEnded");
      const clicksBefore = (await clicks(page)).length;
      const after = button === "restart-button" ? "SimulationRestarted" : "SimulationReloaded";
      const afterBefore = await msgCount(page, after);
      await sim.locator(`[data-testid="${button}"]`).click();
      const cut = await waitMsg(page, "SimulationEnded", endsBefore + 1);
      const follow = await waitMsg(page, after, afterBefore + 1);
      const cl = (await clicks(page)).slice(clicksBefore).filter((c) => c.testid === button);
      r.cut = cutRow(cut, cl, ref);
      r.followingMessage = { action: follow.action, msAfterEnded: follow.tAbs - cut.tAbs, areaLength: follow.areaLength, timeInHours: follow.timeInHours };
      await expect.poll(async () => (await simState(page)).started, { timeout: 60_000 }).toBe(false);
      rows.push(r);
      save("series-cut.json", { meta, rows });
      console.log(`M0 cut ${button} rep ${rep} ${JSON.stringify(r.cut)}`);
    }
  }
  meta.loadAtEnd = load();
  meta.pageErrors = errors;
  meta.nonStudentEvents = (await record(page)).filter((e) => e.kind === "student-event" && e.actor !== undefined && e.actor !== "student").length;
  meta.actionsDispatched = (await record(page)).filter((e) => e.kind === "action-dispatched").length;
  save("series-cut.json", { meta, rows });
  expect(meta.nonStudentEvents).toBe(0);
  expect(meta.actionsDispatched).toBe(0);
});

// ---- Group 2: switching the map (time period) without reloading the frame ----------------
//
// Measured on 2026-12-05 (the first M0-map run): every one of the nine pages' frame URLs
// carries a period preset (past, present or future), and those presets set
// `timePeriodButtons: false`, so no curriculum page shows the simulation's own Time
// Period buttons (a5p2's frame URL has `preset=present` too). The simulation's own
// switch is therefore measured on the simulation in a bare iframe (no host, no record) with
// a5p2's frame parameters and either `preset=default` (the simulation's own default
// preset: present map, buttons on) or `preset=present&timePeriodButtons=true`. The test
// still acts only as the student: it opens the Maps tab, presses the period buttons,
// Start, Restart and Reload. Reads: the simulation's state, `performance.timeOrigin`
// (a frame reload changes it), Playwright's navigation count, and after each Start the
// simulation's own `getStartedData()` (a getter: it builds and returns the object the
// simulation logs as SimulationStarted's data; it changes nothing).

test("M0-map: which pages show the Time Period buttons, and the simulation's own period switch (past, present, future) with a run on each, frame reloads counted", async ({ page }) => {
  test.setTimeout(LOAD_MS * 12 + 1_800_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const meta: any = { test: "map", startedAt: new Date().toISOString(), loadAtStart: load() };

  // 1. Every page's frame URL and config (pure reads).
  const configOf = (p: Page) =>
    floodFrame(p).evaluate(() => {
      const c = (window as any).stores.simulation.config;
      return { preset: c.preset ?? null, timePeriod: c.timePeriod ?? null, timePeriodButtons: c.timePeriodButtons ?? null, maxLevees: c.maxLevees ?? null };
    });
  meta.pages = {} as Record<string, unknown>;
  let a5p2Params = "";
  for (const id of ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a4p7", "a5p2", "a5p4", "a5p5"]) {
    await boot(page, id);
    const src = (await page.locator(SIM).getAttribute("src"))!;
    meta.pages[id] = { src, ...(await configOf(page)) };
    if (id === "a5p2") a5p2Params = src.split("?")[1]!;
  }
  save("map-switch.json", { meta });

  // 2. The simulation alone, with a5p2's parameters and the buttons on, plus
  // `logMonitor=true` (the simulation's own URL option: its `log` is wrapped and
  // every log message is shown in a panel beside the model; alone, with no host,
  // the messages are not posted anywhere, so this panel is where they are read).
  // Every wait is a step of at most STEP_MS with a progress line, so a stuck step
  // fails fast and names itself (the first form of this loop used 5 to 30 minute
  // waits and sat 12 minutes in cycle 1 without saying where).
  // The simulation is put in an iframe on a bare localhost page served by
  // `page.route` (one iframe, nothing else: no LARA host, no record), as every
  // product page embeds it. Waits are Node-side polls of plain reads (`until`).
  // Runs m0-map5 to m0-map9 (2026-12-05) sat after the first Start; the cause was
  // the probe's own click on the other period's button while running: the
  // simulation disables it (no pointer events), and with no action timeout
  // Playwright retried that click until the test's 90-minute limit. A diagnostic
  // run (m0-diag) had meanwhile shown runs advancing in every configuration used
  // here (about 30 simulated hours a second), including after a switch to past.
  const STEP_MS = 90_000;
  page.setDefaultTimeout(STEP_MS); // every action below fails after 90 s instead of retrying until the test's timeout
  const HOST_PATH = "/m0-map-host.html";
  const fl = page.frameLocator("#m0sim");
  const fr = (): Frame => page.frames().find((f) => f.parentFrame() === page.mainFrame())!;
  // Each read is time-boxed (5 s); a read that does not settle is reported with
  // the page's frames and whether the top document still answers.
  const race = <T>(p: Promise<T>, ms: number): Promise<T | "TIMEOUT"> => Promise.race([p, new Promise<"TIMEOUT">((r) => setTimeout(() => r("TIMEOUT"), ms))]);
  const until = async <A>(fn: (a: A) => unknown, arg: A, ms = STEP_MS): Promise<void> => {
    const t0 = Date.now();
    for (;;) {
      const v = await race(fr().evaluate(fn as any, arg as any), 5000);
      if (v === "TIMEOUT") {
        const top = await race(page.evaluate(() => 1), 3000);
        console.log(`M0 map stall ${JSON.stringify({ top, frames: page.frames().map((f) => ({ url: f.url().slice(0, 50), child: f.parentFrame() === page.mainFrame(), detached: f.isDetached() })) })}`);
      } else if (v) return;
      if (Date.now() - t0 > ms) throw new Error(`until: not true after ${ms} ms: ${fn.toString().slice(0, 120)}`);
      await page.waitForTimeout(100);
    }
  };
  const variants = [
    { name: "preset=default", params: `${a5p2Params.replace("preset=present", "preset=default")}&logMonitor=true` },
    { name: "preset=present&timePeriodButtons=true", params: `${a5p2Params}&timePeriodButtons=true&logMonitor=true` },
  ];
  const results: any[] = [];
  const t00 = Date.now();
  for (const v of variants) {
    let navigations = 0;
    const onNav = (f: Frame) => {
      if (f.parentFrame() === page.mainFrame()) navigations++;
    };
    page.on("framenavigated", onNav);
    const step = (s: string) => console.log(`M0 map step ${v.name} ${s} +${((Date.now() - t00) / 1000).toFixed(1)}s`);
    await page.unroute(`**${HOST_PATH}`);
    await page.route(`**${HOST_PATH}`, (route) =>
      route.fulfill({
        contentType: "text/html",
        body: `<!doctype html><html><body style="margin:0"><iframe id="m0sim" src="${FRAME_PATH}?${v.params.replace(/"/g, "&quot;")}" style="width:100vw;height:100vh;border:0"></iframe></body></html>`,
      }),
    );
    await page.goto(HOST_PATH);
    const start = fl.locator('[data-testid="start-stop-button"]');
    await expect(start).toBeVisible({ timeout: LOAD_MS });
    await until(() => !!(window as any).sim?.dataReady, undefined, LOAD_MS);
    await expect(start).toBeEnabled({ timeout: LOAD_MS });
    step("loaded");
    const navAtLoad = navigations;
    const state = () =>
      fr().evaluate(() => {
        const s = (window as any).stores;
        const sim = s.simulation;
        return {
          timePeriod: sim.config.timePeriod ?? null,
          preset: sim.config.preset ?? null,
          timePeriodButtons: sim.config.timePeriodButtons ?? null,
          dataReady: !!sim.dataReady,
          started: !!sim.simulationStarted,
          running: !!sim.simulationRunning,
          timeInHours: sim.timeInHours as number,
          rainIntensity: sim.rainIntensity,
          rainDurationInDays: sim.rainDurationInDays,
          startingWaterLevel: sim.startingWaterLevel ?? null,
          mainLayer: s.ui.mainLayer,
          tab: sim.config.tabs[s.ui.tabIndex],
          leveesCount: sim.leveesCount ?? null,
          areaLength: s.floodAreaDataset.points.length,
        };
      });
    // The log panel's text: every line that names a log action we care about.
    const logLines = async () =>
      (await fr().evaluate(() => document.body.innerText))
        .split("\n")
        .filter((l) => /TimePeriodChanged|SimulationStarted|SimulationEnded|SimulationRestarted|SimulationReloaded/.test(l));
    const timeOrigin0 = await fr().evaluate(() => performance.timeOrigin);
    const frameReloaded = async () => (await fr().evaluate(() => performance.timeOrigin)) !== timeOrigin0;
    const waitHourHere = (n: number) => until((x) => (window as any).stores.simulation.timeInHours >= x, n);
    const r: any = { variant: v.name, src: `${FRAME_PATH}?${v.params}`, atLoad: await state() };
    // As the student: the Maps tab.
    const tabs = await fr().evaluate(() => (window as any).stores.simulation.config.tabs as string[]);
    await fl.getByRole("tab").nth(tabs.indexOf("maps")).click();
    await expect.poll(async () => (await state()).tab, { timeout: STEP_MS }).toBe("maps");
    step("maps tab");
    // The period buttons, found by their titles (the layer buttons share the button class).
    // (Clicking a button's title reaches the button's own onClick by bubbling, as a student's click does.)
    const buttons = fl.getByText(/^(Past|Present|Future)$/);
    r.buttonCount = await buttons.count();
    r.buttonTexts = await buttons.allInnerTexts();
    expect(r.buttonCount).toBe(3);
    // Each button's class (the simulation marks the active one and, when not
    // dataReady or once started, the disabled ones; a disabled button has no onClick).
    const buttonClasses = () =>
      fr().evaluate(() =>
        Array.from(document.querySelectorAll("div"))
          .filter((d) => /^(Past|Present|Future)$/.test(d.textContent ?? "") && d.children.length === 0)
          .map((d) => ({ title: d.textContent, cls: (d.parentElement?.className ?? "").toString() })),
      );
    r.buttonClassesAtLoad = await buttonClasses();
    // As the student: Heavy rain and the Long storm, to see whether they survive a switch.
    const slide = async (label: string) => {
      const root = fl.locator('[data-testid="rain-intensity"]');
      const mark = (await root.locator(".MuiSlider-markLabel").filter({ hasText: new RegExp(`^${label}$`) }).first().boundingBox())!;
      const rail = (await root.locator(".MuiSlider-rail").boundingBox())!;
      await page.mouse.click(mark.x + mark.width / 2, rail.y + rail.height / 2);
    };
    const storm = async (word: string) => {
      await fl.locator('[data-testid="rain-duration-select"]').click();
      await fl.getByRole("option", { name: word, exact: true }).click();
      await expect(fl.getByRole("option")).toHaveCount(0, { timeout: STEP_MS });
    };
    await slide("Heavy");
    await storm("Long");
    r.inputsSet = await state();
    step(`inputs ${JSON.stringify({ rain: r.inputsSet.rainIntensity, days: r.inputsSet.rainDurationInDays })}`);

    const switchTo = async (period: "Past" | "Present" | "Future") => {
      const want = period.toLowerCase();
      const before = await state();
      const logBefore = (await logLines()).length;
      const t = Date.now();
      await buttons.filter({ hasText: period }).click();
      await until((w) => (window as any).stores.simulation.config.timePeriod === w && (window as any).sim.dataReady, want);
      const msToDataReady = Date.now() - t;
      await page.waitForTimeout(300);
      const res = { period: want, msToDataReady, before, after: await state(), newLogLines: (await logLines()).slice(logBefore), frameReloaded: await frameReloaded(), navigationsSinceLoad: navigations - navAtLoad };
      step(`switched to ${want} in ${msToDataReady} ms; reloaded ${res.frameReloaded}; log ${JSON.stringify(res.newLogLines)}`);
      return res;
    };
    const shortRun = async () => {
      await start.click();
      await until(() => (window as any).stores.simulation.simulationStarted, undefined);
      const startedData = await fr().evaluate(() => JSON.parse(JSON.stringify((window as any).stores.simulation.getStartedData())));
      step(`started ${startedData.activeTimePeriod}`);
      await waitHourHere(3);
      // While started, the student presses another period's button: is it taken?
      const st = await state();
      const other = st.timePeriod === "future" ? "Past" : "Future";
      const classesDuringRun = await buttonClasses();
      const target = buttons.filter({ hasText: other });
      const pointerEvents = await target.evaluate((el) => {
        const out: string[] = [];
        for (let e: Element | null = el; e && out.length < 3; e = e.parentElement) out.push(getComputedStyle(e).pointerEvents);
        return out;
      });
      const logBefore = (await logLines()).length;
      // A student's click (no force). Runs m0-map5 to m0-map9 waited here with no
      // action timeout: Playwright kept retrying the click on the disabled button.
      let clickRefused: string | null = null;
      try {
        await target.click({ timeout: 5000 });
      } catch (e) {
        clickRefused = String(e).split("\n").filter((l) => /not receive pointer events|intercepts pointer events|not enabled|not stable|Timeout/.test(l)).slice(0, 3).join(" | ") || String(e).slice(0, 200);
      }
      const after = await state();
      const pressDuringRun = { pressed: other.toLowerCase(), clickRefused, pointerEventsSelfParentGrandparent: pointerEvents, hourAtPress: st.timeInHours, timePeriodAfter: after.timePeriod, stillStarted: after.started, classesDuringRun, newLogLines: (await logLines()).slice(logBefore) };
      step(`pressed ${other} while running: refused ${JSON.stringify(clickRefused)}; pointer-events ${JSON.stringify(pointerEvents)}; period now ${after.timePeriod}`);
      await fl.locator('[data-testid="restart-button"]').click();
      await until(() => !(window as any).stores.simulation.simulationStarted, undefined);
      step("restarted");
      return {
        startedData: { presetName: startedData.presetName, activeTimePeriod: startedData.activeTimePeriod, rainIntensity: startedData.rainIntensity, stormDuration: startedData.stormDuration },
        pressDuringRun,
        afterRestart: await state(),
      };
    };

    r.cycles = [];
    for (let rep = 1; rep <= REPS; rep++) {
      const c: any = { rep, load: load() };
      step(`cycle ${rep} load ${c.load}`);
      c.toPast = await switchTo("Past");
      c.runOnPast = await shortRun();
      c.toFuture = await switchTo("Future");
      c.runOnFuture = await shortRun();
      // The student presses Reload (not started): which period does the simulation return to?
      await fl.locator('[data-testid="reload-button"]').click();
      await page.waitForTimeout(1000);
      await until(() => !!(window as any).sim.dataReady, undefined);
      c.reloadAfterFuture = { after: await state(), frameReloaded: await frameReloaded() };
      step(`reload: period ${c.reloadAfterFuture.after.timePeriod}; tab ${c.reloadAfterFuture.after.tab}`);
      // Reload puts the simulation back on its configured tab (m0-map10: Graph), so
      // the student opens the Maps tab again to see the period buttons.
      if (c.reloadAfterFuture.after.tab !== "maps") {
        await fl.getByRole("tab").nth(tabs.indexOf("maps")).click();
        await expect.poll(async () => (await state()).tab, { timeout: STEP_MS }).toBe("maps");
      }
      if (c.reloadAfterFuture.after.timePeriod !== "present") c.toPresent = await switchTo("Present");
      await slide("Heavy");
      await storm("Long");
      r.cycles.push(c);
      console.log(`M0 map ${v.name} cycle ${rep} ${JSON.stringify({ past: c.toPast.after, future: c.toFuture.after, runs: [c.runOnPast.startedData, c.runOnFuture.startedData], reload: c.reloadAfterFuture })}`);
      save("map-switch.json", { meta, results: [...results, r] });
    }
    r.logLinesAtEnd = await logLines();
    r.navigationsSinceLoad = navigations - navAtLoad;
    r.frameReloaded = await frameReloaded();
    page.off("framenavigated", onNav);
    results.push(r);
    save("map-switch.json", { meta, results });
  }
  meta.loadAtEnd = load();
  meta.pageErrors = errors;
  save("map-switch.json", { meta, results });
});

// ---- Group 3: the water-table hour on a2p6 (High, Heavy, Medium) -----------------------

async function installSampler(page: Page): Promise<void> {
  await floodFrame(page).evaluate(() => {
    const w = window as any;
    if (w.__m0wt) return;
    const st = { rows: [] as any[], lastHour: null as number | null, error: null as string | null };
    w.__m0wt = st;
    const cell = (c: any) => (c ? { sat: c.waterSaturation, depth: c.waterDepth } : null);
    const loop = () => {
      try {
        const sim = w.stores?.simulation;
        if (sim && sim.simulationStarted) {
          const hour = sim.timeInHours as number;
          if (hour !== st.lastHour) {
            st.lastHour = hour;
            st.rows.push({
              hour,
              floodAreaAcres: (sim.floodArea ?? 0) * 0.000247105,
              gauges: (sim.crossSectionState ?? []).map((s: any) => ({ left: cell(s.leftCell), right: cell(s.rightCell), centre: cell(s.centerCell) })),
            });
          }
        }
      } catch (e) {
        st.error = String(e);
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
}

test("M0-watertable: a2p6 High, Heavy, Medium: the hour the water table reaches the top of the ground at each gauge, three runs", async ({ page }) => {
  test.setTimeout(LOAD_MS + REPS * RUN_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const meta: any = { test: "watertable", startedAt: new Date().toISOString(), loadAtStart: load(), definition: "first simulated hour at which the gauge cross-section's bank cell has waterSaturation >= 1 (the water-table line at the top of the ground; docs/completion/015-A2c.md)" };
  const { sim } = await boot(page, "a2p6");
  await sim.locator('[role="tab"][class*="side-container--gauge1Border--"]').click();
  await expect.poll(() => floodFrame(page).evaluate(() => (window as any).stores.simulation.config.tabs[(window as any).stores.ui.tabIndex]), { timeout: 60_000 }).toBe("gauge1");
  await installSampler(page);
  await slideTo(page, sim, "starting-water-level", "High");
  await slideTo(page, sim, "rain-intensity", "Heavy");
  await pickStorm(sim, "Medium");
  const runs: any[] = [];
  for (let rep = 1; rep <= REPS; rep++) {
    await floodFrame(page).evaluate(() => {
      const st = (window as any).__m0wt;
      st.rows = [];
      st.lastHour = null;
      st.error = null;
    });
    const r: any = { rep, startedAt: new Date().toISOString(), load: load() };
    r.started = await pressStart(page, sim);
    expect(r.started).toMatchObject({ rainIntensity: "heavy", stormDuration: 2, startingWaterLevel: "high" });
    // Until every bank cell at the three gauges has reached saturation 1 and the land has flooded (or hour 200).
    await floodFrame(page).waitForFunction(
      () => {
        const st = (window as any).__m0wt;
        const last = st.rows.at(-1);
        if (!last) return false;
        if (last.hour >= 200) return true;
        const all = [0, 1, 2].every((g) => ["left", "right"].every((side) => st.rows.some((row: any) => (row.gauges[g]?.[side]?.sat ?? 0) >= 1)));
        return all && st.rows.some((row: any) => row.floodAreaAcres > 1) && last.hour >= 60;
      },
      undefined,
      { polling: "raf", timeout: RUN_MS },
    );
    const n = await countEv(page, "SimulationRestarted");
    await sim.locator('[data-testid="restart-button"]').click();
    await expect.poll(() => countEv(page, "SimulationRestarted"), { timeout: 60_000 }).toBe(n + 1);
    const samp = await floodFrame(page).evaluate(() => JSON.parse(JSON.stringify((window as any).__m0wt)));
    const rows = samp.rows as any[];
    const first = (pred: (row: any) => boolean) => rows.find(pred)?.hour ?? null;
    const perBank: Record<string, number | null> = {};
    for (let g = 0; g < 3; g++) for (const side of ["left", "right"]) perBank[`gauge${g + 1}.${side}`] = first((row) => (row.gauges[g]?.[side]?.sat ?? 0) >= 1);
    const hoursSeen = rows.map((row) => row.hour);
    r.samplerError = samp.error;
    r.hoursSampled = rows.length;
    r.firstHour = rows[0]?.hour ?? null;
    r.gapsInHours = hoursSeen.filter((x: number, i: number) => i > 0 && x !== hoursSeen[i - 1] + 1).length;
    r.startSaturation = rows[0]?.gauges?.map((g: any) => [g.left?.sat, g.right?.sat]) ?? null;
    r.firstHourSaturationAtLeast1 = perBank;
    const vals = Object.values(perBank).filter((v): v is number => v !== null);
    r.earliestAtAnyGauge = vals.length ? Math.min(...vals) : null;
    r.latestAcrossBanks = vals.length ? Math.max(...vals) : null;
    r.firstHourFloodedAbove1Acre = first((row) => row.floodAreaAcres > 1);
    r.rowsToHour72 = rows.filter((row) => row.hour <= 72);
    runs.push(r);
    save("watertable-a2p6.json", { meta, runs });
    console.log(`M0 watertable rep ${rep} ${JSON.stringify({ ...r, rowsToHour72: undefined })}`);
    expect(r.samplerError).toBeNull();
  }
  meta.loadAtEnd = load();
  meta.pageErrors = errors;
  const rec = await record(page);
  meta.nonStudentEvents = rec.filter((e) => e.kind === "student-event" && e.actor !== undefined && e.actor !== "student").length;
  meta.actionsDispatched = rec.filter((e) => e.kind === "action-dispatched").length;
  save("watertable-a2p6.json", { meta, runs });
  expect(meta.nonStudentEvents).toBe(0);
  expect(meta.actionsDispatched).toBe(0);
});

// ---- Group 4 (added by the orchestrator, 2026-12-05): "option C", a periodic read ------------
//
// Not one of the plan's two pre-fixed paths. Our TOP document (where a product
// reader would run) reads the simulation's own datasets while a run is running,
// on a requestAnimationFrame loop throttled to an interval, and keeps the last
// good read; at a cut (Restart or Reload, while running or after a pause) the
// kept read is compared with the truth for that run (the natural-end series'
// prefix at the cut's hour). Every reader is read-only: it calls the product's
// `readFloodTimeCourse` or reads `points` through the product's `createReachIn`
// (`reach.global("stores")`); nothing in the simulation is called, pressed or set.
// Readers ("kinds"):
//   full        readFloodTimeCourse(reach, points.length): the whole series each time;
//   latest      only the last point, points[points.length - 1]; the page keeps its own
//               running maximum (value and hour) and the last value;
//   incremental only the points added since the last read (area and gauges), appended
//               to the page's own copy (reset when the length shrinks).
// A frame-rate counter runs in the flood frame for every run (polled or not): it
// counts animation frames while the simulation is running.
// The simulation has no speed control a student can use: `speedMult` is a URL-only
// config value (default 2) that no page sets; it is read and recorded.

const CUTS_ONLY = process.env.M0_PERIODIC_PART === "cuts";
const PERIODIC_FILE = CUTS_ONLY ? "periodic-a2p1-cuts.json" : "periodic-a2p1.json";

type PollKind = "full" | "latest" | "incremental";
interface PollCfg { id: string; kind: PollKind; interval: number }
const POLLERS: PollCfg[] = [
  { id: "full-1s", kind: "full", interval: 1000 },
  { id: "full-2s", kind: "full", interval: 2000 },
  { id: "full-5s", kind: "full", interval: 5000 },
  { id: "latest-1s", kind: "latest", interval: 1000 },
  { id: "incremental-1s", kind: "incremental", interval: 1000 },
];

async function installPollers(page: Page): Promise<void> {
  const files = {
    reader: `/@fs${REPO}packages/sim-host/src/sims/flooding-model/time-course.ts`,
    reach: `/@fs${REPO}packages/sim-host/src/bridge/reach-in.ts`,
  };
  await page.evaluate(async (f) => {
    const m = await import(/* @vite-ignore */ f.reader);
    const r = await import(/* @vite-ignore */ f.reach);
    const iframe = document.querySelector('[data-testid="sim-frame"]') as HTMLIFrameElement;
    const reach = r.createReachIn(iframe);
    const w = window as any;
    const pc: any = { cfgs: [] as any[], cuts: [] as any[] };
    w.__pc = pc;
    const fresh = () => ({ hour: -1, area: [] as (number | null)[], gauges: [[], [], []] as (number | null)[][], maxY: -Infinity, maxHour: -1, lastY: null as number | null, reads: 0, refused: 0 });
    pc.set = (cfgs: any[]) => {
      pc.cfgs = cfgs.map((c: any) => ({ ...c, last: -Infinity, costs: [] as number[], kept: fresh() }));
    };
    const y = (p: any) => (p == null ? null : p.y);
    // Returns whether a read was made. When the series has shrunk (a cut or a
    // reload clears it before the end message arrives: 1.6 ms for Restart,
    // 135 ms for Reload, group 1) the kept read is NOT discarded: a reader that
    // dropped it there would have nothing at the end message. Kept reads are
    // forgotten only at a new run's start (below) or by `set`.
    const readOne = (c: any): boolean => {
      const st = reach.global("stores", "unreachable");
      if (!st.ok) return false;
      const pts = st.value.floodAreaDataset.points as any[];
      const gs = st.value.gaugeReadingDataset.points as any[][];
      const n = pts.length;
      if (n === 0 || n - 1 < c.kept.hour) return false;
      const kk = c.kept;
      if (c.kind === "full") {
        const res = m.readFloodTimeCourse(reach, n);
        if (res.ok) {
          kk.area = res.area as (number | null)[];
          kk.hour = n - 1;
          kk.reads++;
        } else kk.refused++;
      } else if (c.kind === "latest") {
        const v = y(pts[n - 1]);
        kk.hour = n - 1;
        kk.lastY = v;
        if (v !== null && v > kk.maxY) {
          kk.maxY = v;
          kk.maxHour = n - 1;
        }
        kk.reads++;
      } else {
        for (let i = kk.area.length; i < n; i++) kk.area.push(y(pts[i]));
        for (let g = 0; g < gs.length; g++) {
          const arr = (kk.gauges[g] ??= []);
          for (let i = arr.length; i < gs[g]!.length; i++) arr.push(y(gs[g]![i]));
        }
        kk.hour = n - 1;
        kk.reads++;
      }
      return true;
    };
    // Cost is recorded only for reads that were made (not for idle ticks
    // before a start or after a cut).
    const loop = (now: number) => {
      for (const c of pc.cfgs) {
        if (now - c.last < c.interval) continue;
        c.last = now;
        const t0 = performance.now();
        if (readOne(c)) c.costs.push(performance.now() - t0);
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    // At a run's end message: keep a copy of every reader's kept read (the
    // series is already empty by then, measured in group 1). At a start: forget.
    window.addEventListener("message", (ev: MessageEvent) => {
      if (ev.source !== iframe.contentWindow) return;
      let d: any = ev.data;
      if (typeof d === "string") {
        try {
          d = JSON.parse(d);
        } catch {
          return;
        }
      }
      if (d?.type !== "log") return;
      const a = d.content?.action;
      if (a === "SimulationEnded") {
        pc.cuts.push({
          reason: d.content.data?.reason ?? null,
          outcomeTimeInHours: d.content.data?.outcome?.timeInHours ?? null,
          kept: Object.fromEntries(pc.cfgs.map((c: any) => [c.id, { kind: c.kind, hour: c.kept.hour, area: c.kind === "latest" ? null : c.kept.area.slice(), maxY: c.kept.maxY, maxHour: c.kept.maxHour, lastY: c.kept.lastY, reads: c.kept.reads, refused: c.kept.refused }])),
        });
      } else if (a === "SimulationStarted" && (iframe.contentWindow as any).stores.simulation.timeInHours <= 2) {
        for (const c of pc.cfgs) c.kept = fresh();
      }
    });
  }, files);
  await floodFrame(page).evaluate(() => {
    const w = window as any;
    w.__fc = { running: 0 };
    const loop = () => {
      if (w.stores?.simulation?.simulationRunning) w.__fc.running++;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
}

function truthPastPeak(ref: (number | null)[], hour: number) {
  const pre = ref.slice(0, hour + 1);
  const p = pastPeak(pre);
  return p.pastThePeak;
}
function keptPastPeak(k: any): { pastThePeak: boolean | null; hour: number } {
  if (k.hour < 0) return { pastThePeak: null, hour: -1 };
  if (k.kind === "latest") return { pastThePeak: k.maxHour < k.hour && k.lastY !== null && k.lastY < k.maxY, hour: k.hour };
  return { pastThePeak: pastPeak(k.area).pastThePeak, hour: k.hour };
}
const stats = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const q = (p: number) => s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))]!;
  return { n: s.length, min: s[0], median: q(0.5), p95: q(0.95), max: s.at(-1), mean: s.reduce((a, b) => a + b, 0) / s.length };
};

test("M0-periodic: option C, a periodic read while running (1 s, 2 s, 5 s; whole, latest point, new points), its staleness at a cut and its cost", async ({ page }) => {
  test.setTimeout(LOAD_MS + 40 * RUN_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const meta: any = { test: "periodic", startedAt: new Date().toISOString(), loadAtStart: load(), pollers: POLLERS };
  const { sim } = await boot(page, "a2p1");
  await installReads(page);
  await installPollers(page);
  meta.speedConfig = await floodFrame(page).evaluate(() => {
    const c = (window as any).stores.simulation.config;
    return { speedMult: c.speedMult, timeStep: c.timeStep, modelTimeToHours: c.modelTimeToHours };
  });
  meta.speedControlInPage = await floodFrame(page).evaluate(() => /speed/i.test(document.body.innerText));
  const setPollers = (cfgs: PollCfg[]) => page.evaluate((c) => (window as any).__pc.set(c), cfgs);
  const fc = () => floodFrame(page).evaluate(() => (window as any).__fc.running as number);
  const costs = () => page.evaluate(() => Object.fromEntries((window as any).__pc.cfgs.map((c: any) => [c.id, c.costs.slice()])));
  const ref = JSON.parse(readFileSync(join(OUT, REF_FILE), "utf8")) as { area: (number | null)[] };

  // A. Whole natural-end runs: unpolled, and each poller alone (3 runs each).
  // M0_PERIODIC_PART=cuts skips A (part B alone, written to its own file).
  const natural: any[] = [];
  const configs: { id: string; cfgs: PollCfg[] }[] = [{ id: "unpolled", cfgs: [] }, ...POLLERS.map((p) => ({ id: p.id, cfgs: [p] }))];
  await setA2p1(page, sim);
  for (let rep = 1; rep <= (CUTS_ONLY ? 0 : REPS); rep++) {
    for (const c of configs) {
      await setPollers(c.cfgs);
      const f0 = await fc();
      const startedBefore = await msgCount(page, "SimulationStarted");
      const endsBefore = await msgCount(page, "SimulationEnded", "ByItself");
      await pressStart(page, sim);
      const st = await waitMsg(page, "SimulationStarted", startedBefore + 1);
      const end = await waitMsgLong(page, "SimulationEnded", endsBefore + 1, "ByItself");
      const frames = (await fc()) - f0;
      const seconds = (end.tAbs - st.tAbs) / 1000;
      const cost = (await costs())[c.cfgs[0]?.id ?? ""] ?? [];
      natural.push({
        rep,
        config: c.id,
        seconds,
        framesWhileRunning: frames,
        fps: frames / seconds,
        hoursPerSecond: end.outcomeTimeInHours / seconds,
        seriesIdenticalToReference: same(end.read?.area, ref.area),
        readCostMs: stats(cost),
        loadAtEnd: load(),
      });
      await setPollers([]);
      await sim.locator('[data-testid="restart-button"]').click();
      await expect.poll(async () => (await simState(page)).started, { timeout: 60_000 }).toBe(false);
      save(PERIODIC_FILE, { meta, natural });
      console.log(`M0 periodic natural ${c.id} rep ${rep} ${JSON.stringify(natural.at(-1))}`);
    }
  }

  // B. Cuts with every reader running at once: Restart or Reload, while running or
  // right after a pause; cut targets before the peak (hour 80), just after it (98)
  // and well after it (150).
  const cuts: any[] = [];
  for (const target of [80, 98, 150]) {
    for (const button of ["restart-button", "reload-button"] as const) {
      for (const paused of [false, true]) {
        await setA2p1(page, sim);
        await setPollers(POLLERS);
        await pressStart(page, sim);
        await waitHour(page, target);
        if (paused) {
          const n = await msgCount(page, "SimulationStopped");
          await sim.locator('[data-testid="start-stop-button"]').click();
          await waitMsg(page, "SimulationStopped", n + 1);
        }
        const nCuts = await page.evaluate(() => (window as any).__pc.cuts.length as number);
        await sim.locator(`[data-testid="${button}"]`).click();
        await expect.poll(() => page.evaluate(() => (window as any).__pc.cuts.length as number), { timeout: 60_000, intervals: [100] }).toBe(nCuts + 1);
        const cut = await page.evaluate(() => (window as any).__pc.cuts.at(-1));
        await setPollers([]);
        await expect.poll(async () => (await simState(page)).started, { timeout: 60_000 }).toBe(false);
        const H = cut.outcomeTimeInHours as number;
        const truth = truthPastPeak(ref.area, H);
        const per: Record<string, unknown> = {};
        for (const p of POLLERS) {
          const k = cut.kept[p.id];
          const est = keptPastPeak(k);
          per[p.id] = {
            keptHour: k.hour,
            hoursStale: k.hour >= 0 ? H - k.hour : null,
            keptIsPrefixOfTruth: k.area ? same(k.area, ref.area.slice(0, k.area.length)) : null,
            keptMaxIsTruthMaxSoFar: p.kind === "latest" ? k.maxY === Math.max(...(ref.area.slice(0, k.hour + 1) as number[])) : null,
            keptMaxHour: p.kind === "latest" ? k.maxHour : null,
            keptMaxAcres: p.kind === "latest" ? k.maxY : null,
            pastThePeak: est.pastThePeak,
            reads: k.reads,
            refused: k.refused,
          };
        }
        cuts.push({ target, button, paused, reason: cut.reason, cutHour: H, truthPastThePeak: truth, readers: per, load: load() });
        save(PERIODIC_FILE, { meta, natural, cuts });
        console.log(`M0 periodic cut ${JSON.stringify(cuts.at(-1))}`);
      }
    }
  }
  // Confusion counts per reader: truth "past the peak" against the kept read's answer.
  const confusion: Record<string, unknown> = {};
  for (const p of POLLERS) {
    const c = { truePast: 0, missedPast: 0, falsePast: 0, trueNotPast: 0, noRead: 0 };
    for (const x of cuts) {
      const e = (x.readers as any)[p.id].pastThePeak as boolean | null;
      if (e === null) c.noRead++;
      else if (x.truthPastThePeak && e) c.truePast++;
      else if (x.truthPastThePeak && !e) c.missedPast++;
      else if (!x.truthPastThePeak && e) c.falsePast++;
      else c.trueNotPast++;
    }
    confusion[p.id] = { ...c, hoursStale: stats(cuts.map((x) => (x.readers as any)[p.id].hoursStale).filter((v: unknown): v is number => typeof v === "number")) };
  }
  meta.loadAtEnd = load();
  meta.pageErrors = errors;
  const rec = await record(page);
  meta.nonStudentEvents = rec.filter((e) => e.kind === "student-event" && e.actor !== undefined && e.actor !== "student").length;
  meta.actionsDispatched = rec.filter((e) => e.kind === "action-dispatched").length;
  save(PERIODIC_FILE, { meta, natural, cuts, confusion });
  console.log(`M0 periodic confusion ${JSON.stringify(confusion)}`);
  expect(meta.nonStudentEvents).toBe(0);
  expect(meta.actionsDispatched).toBe(0);
});
