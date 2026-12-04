// Plan 005, unit V7: the run's record (patch 0005), items that carry what a
// replay needs, and the headless check — a second frame, no viewer — that a
// replay reaches the same model-state digest as the live run (K9, K11, K12).
//
// Every run here is a live run of the simulation on our page with
// `engine=causal`, started, paused and resumed through the simulation's own
// buttons, its sparks, helitack drop and fire line placed through the
// simulation's own test helpers (`window.test`), its islands and spark moves
// through the model (`window.sim`), as a student's pointer would. Each run is
// saved with "Save this run" as a student saves it; the replay is
// `__hazbot.savedRuns.checkReplay`, which loads the item's stored record into
// a second frame of the simulation and compares digests. Nothing here
// changes how the live run advances time.
//
// Test 1 (A2P3): a plain run; the step list has one step per tick and sums to
// the model's time; the seeds are SimulationStarted's; the digest is the same
// with the graph open and closed; replay in one go and in 8 ms slices is
// exact; one altered step is found; no entry is appended on account of the
// hook or the replay. Then Restart, the slow speed, a pause and a resume.
// Test 2 (A4P4): a helitack drop while running and a fire line built at a
// resume, in order, each within the step list; exact.
// Test 3 (A3P3, mountains: plains-plains has no islands, docs/completion/V6.md):
// a spark inside an island, run, Restart, move the spark, run, save the
// second run; its record names the removed island; exact; and without the
// removed island the replay differs.
import type { Frame, FrameLocator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const SIM_PATH = "/sim/wildfire-model/index.html";
const Q = "engine=causal";
const RUN_LIMIT_MS = 30 * 60_000;
// Every event name the simulation logs: upstream's `log("…")` calls at the pin,
// and the two it logs through a condition (`src/models/ui.ts`,
// `src/components/vegetation-key-switch.tsx`). Patches 0001-0005 add none
// (patch 0005 contains no `log(` call).
const UPSTREAM_LOG_NAMES = new Set([
  "AboutDialogOpened", "FireLineAdded", "FireLineButtonClicked", "FireLineCanceled", "FireLineFirstEndPlaced", "FireLineUpdated",
  "FirstEvent", "FullscreenDisabled", "FullscreenEnabled", "GraphDataRangeToggled", "HazbotButtonClicked", "HazbotCoachMarkHiddenByRun",
  "HazbotFeedbackShown", "HazbotShowMeClicked", "HazbotTourCompleted", "HazbotTourDismissed", "Helitack", "HelitackButtonClicked",
  "SecondEvent", "ShareDialogOpened", "SimulationClicked", "SimulationEnded", "SimulationMouseEnter", "SimulationMouseLeave",
  "SimulationReloaded", "SimulationRestarted", "SimulationStarted", "SimulationStopped", "SparkButtonClicked", "SparkPlaced",
  "SpeedChanged", "TerrainPanelButtonClicked", "TerrainPanelClosed", "TerrainPanelNextButtonClicked", "TerrainPanelPreviousButtonClicked",
  "TerrainPanelSettingsSaved", "TerrainPanelZoneChanged", "TopBarReloadButtonClicked", "WindUpdated", "ZonesCountChanged", "ZoneUpdated",
  "ChartTabShown", "ChartTabHidden", "VegetationKeyShown", "VegetationKeyHidden",
]);
const notes: Record<string, unknown> = {};

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const events = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
// The live simulation's frame (a replay check's frame carries `runSeed=` in its URL).
const liveFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes(SIM_PATH) && !x.url().includes("runSeed="));
  if (!f) throw new Error("live simulation frame not found");
  return f;
};
const model = (page: Page) =>
  liveFrame(page).evaluate(() => {
    const s = (window as any).sim;
    return { time: s.time as number, running: !!s.simulationRunning, started: !!s.simulationStarted, ended: !!s.simulationEnded, ticks: (window as any).__v7ticks ?? null };
  });

async function boot(page: Page, url: string): Promise<FrameLocator> {
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.savedRuns && !!(window as any).__hazbot?.engine, undefined, { timeout: 600_000 });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 600_000 });
  await h(page, "hazbotReady");
  await page.waitForTimeout(2000);
  return sim;
}

// Counts the live loop's ticks: wraps the model's own `tick`, which the live
// loop (`rafCallback`) calls once per frame; the wrapper only counts.
const countTicks = (page: Page) =>
  liveFrame(page).evaluate(() => {
    const w = window as any;
    w.__v7ticks = 0;
    if (!w.__v7tickWrapped) {
      const s = w.sim;
      const original = s.tick;
      s.tick = function (step: number) {
        w.__v7ticks += 1;
        return original.call(this, step);
      };
      w.__v7tickWrapped = true;
    }
  });

async function pressStart(page: Page, sim: FrameLocator): Promise<any> {
  const before = (await events(page, "SimulationStarted")).length;
  await sim.locator('[data-testid="start-button"]').click();
  await page.mouse.move(640, 780);
  await expect.poll(async () => (await events(page, "SimulationStarted")).length, { timeout: 60_000 }).toBe(before + 1);
  return (await events(page, "SimulationStarted")).at(-1);
}
async function pressPause(page: Page, sim: FrameLocator): Promise<any> {
  const before = (await events(page, "SimulationStopped")).length;
  await sim.locator('[data-testid="start-button"]').click();
  await page.mouse.move(640, 780);
  await expect.poll(async () => (await events(page, "SimulationStopped")).length, { timeout: 60_000 }).toBe(before + 1);
  return (await events(page, "SimulationStopped")).at(-1);
}
async function pressRestart(page: Page, sim: FrameLocator): Promise<void> {
  const before = (await events(page, "SimulationRestarted")).length;
  await sim.locator('[data-testid="restart-button"]').click();
  await page.mouse.move(640, 780);
  await expect.poll(async () => (await events(page, "SimulationRestarted")).length, { timeout: 60_000 }).toBe(before + 1);
}
async function untilEnded(page: Page, start: any): Promise<any> {
  await expect
    .poll(async () => (await events(page, "SimulationEnded")).some((e) => e.seq > start.seq), { timeout: RUN_LIMIT_MS, intervals: [2000] })
    .toBe(true);
  const end = (await events(page, "SimulationEnded")).find((e) => e.seq > start.seq);
  expect(end.data.reason, "the run ended by itself").toBe("ByItself");
  return end;
}
async function untilModelTime(page: Page, minutes: number): Promise<void> {
  await expect.poll(async () => (await model(page)).time, { timeout: 300_000, intervals: [100] }).toBeGreaterThan(minutes);
}

// "Save this run", as the student presses it; returns the `saved` entry.
async function saveRun(page: Page, start: any): Promise<any> {
  const sessionId = (await record(page)).filter((e) => e.kind === "session" && e.seq < start.seq).at(-1).sessionId as string;
  const item = `run:${sessionId}:${start.seq}`;
  await expect(page.getByTestId("saved-runs-save-run")).toBeVisible({ timeout: 60_000 });
  await page.getByTestId("saved-runs-save-run").click();
  await expect.poll(async () => (await record(page)).find((e) => e.kind === "saved" && e.item === item) ?? null, { timeout: 60_000 }).not.toBeNull();
  return (await record(page)).find((e) => e.kind === "saved" && e.item === item);
}

// The stored piece, with its step list unpacked (little-endian float64).
const pieceOf = (page: Page, item: string) =>
  page.evaluate(async (it) => {
    const p = await (window as any).__hazbot.savedRuns.replayPiece(it);
    if (!p) return null;
    const bytes = Uint8Array.from(atob(p.steps), (c) => c.charCodeAt(0));
    const view = new DataView(bytes.buffer);
    const steps: number[] = [];
    for (let i = 0; i < bytes.length; i += 8) steps.push(view.getFloat64(i, true));
    let sum = 0;
    for (const s of steps) sum += s;
    return { piece: p, steps, sum, size: JSON.stringify(p).length, stepsChars: p.steps.length };
  }, item);

// The headless check, in passes: as stored in one go, in 8 ms slices, and
// optionally with one step multiplied by 3 or without the inactive islands.
const check = (page: Page, item: string, extra: ("altered-step" | "no-islands")[] = []) =>
  page.evaluate(
    async ([it, more]) => {
      const alterStep = (p: any) => {
        const bytes = Uint8Array.from(atob(p.steps), (c) => c.charCodeAt(0));
        const view = new DataView(bytes.buffer);
        view.setFloat64(16, view.getFloat64(16, true) * 3, true);
        let s = "";
        bytes.forEach((b) => (s += String.fromCharCode(b)));
        return { ...p, steps: btoa(s) };
      };
      const passes: any[] = [{}, { slices: true }];
      if ((more as string[]).includes("altered-step")) passes.push({ alter: alterStep });
      if ((more as string[]).includes("no-islands")) passes.push({ alter: (p: any) => ({ ...p, inactiveIslands: [] }) });
      return (window as any).__hazbot.savedRuns.checkReplay(it, { passes });
    },
    [item, extra] as const,
  ) as Promise<any>;

function expectExact(result: any, label: string): void {
  expect(result.results[0], `${label}: in one go`).toMatchObject({ ok: true, exact: true, sameRecord: true, firstDifference: null });
  expect(result.results[0].reached).toBe(result.results[0].ticks);
  expect(result.results[1], `${label}: in 8 ms slices`).toMatchObject({ ok: true, exact: true, sameRecord: true, firstDifference: null });
  expect(result.results[1].digest, `${label}: slices and one go give the same digest`).toBe(result.results[0].digest);
  expect(result.results[1].slices, `${label}: more than one slice`).toBeGreaterThan(1);
}

test.afterAll(() => {
  console.log(`V7-NOTES ${JSON.stringify(notes)}`);
});

test("a plain run, then the slow speed with a pause: the replay reaches the same digest", async ({ page }) => {
  test.setTimeout(3_600_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page, `/?page=a2p3&${Q}`);
  // The bridge never makes a replayer for the live frame.
  expect(await page.evaluate(() => (window as any).__hazbot.bridge.run.replayer(document.querySelector('[data-testid="sim-frame"]')) === null)).toBe(true);
  await liveFrame(page).evaluate(() => {
    (window as any).test.placeSparkInZone(0);
    (window as any).test.placeSparkInZone(1);
  });

  // ---- a plain run at the default speed
  await countTicks(page);
  const lastBefore = (await record(page)).at(-1).seq;
  const start = await pressStart(page, sim);
  await untilEnded(page, start);
  const live = await model(page);
  const saved = await saveRun(page, start);
  expect(saved).toMatchObject({ reproducible: true, reason: null });
  expect(saved.pieces).toContain("replay");
  const p = (await pieceOf(page, saved.item))!;
  expect(p.piece.ticks, "one step per tick").toBe(live.ticks);
  expect(p.steps.length).toBe(live.ticks);
  expect(p.sum, "the steps add up to the model's time").toBe(live.time);
  expect(p.piece.islandSeed, "the island seed is SimulationStarted's").toBe(start.data.islandSeed);
  expect(p.piece.runSeed, "the run seed is SimulationStarted's").toBe(start.data.runSeed);
  expect(p.piece.inputs).toEqual([]);
  expect(p.piece.params).toBe((await page.locator(SIM).getAttribute("src"))!.split("?")[1]);
  notes.plain = { ticks: p.piece.ticks, time: live.time, size: p.size, stepsChars: p.stepsChars, build: p.piece.build, engine: p.piece.engine };

  // K11: the digest with the graph closed and open is the same, and is the saved one.
  expect(await h<string | null>(page, "bridge.graph.close")).not.toBeNull();
  await expect.poll(async () => (await h<any>(page, "bridge.graph.read"))?.open, { timeout: 30_000 }).toBe(false);
  const closed = await h<string>(page, "savedRuns.liveDigest");
  expect(await h<string | null>(page, "bridge.graph.open")).toBe("pressed");
  await expect.poll(async () => (await h<any>(page, "bridge.graph.read"))?.open, { timeout: 30_000 }).toBe(true);
  const open = await h<string>(page, "savedRuns.liveDigest");
  expect(open, "graph open and closed: the same digest").toBe(closed);
  expect(closed, "the live state's digest is the saved one").toBe(p.piece.digest);

  // The claim: a replay in a second frame reaches the same digest.
  const entriesBeforeCheck = (await record(page)).length;
  const r = await check(page, saved.item, ["altered-step"]);
  notes.plainCheck = r;
  expect(r.ok).toBe(true);
  expectExact(r, "plain");
  expect(r.results[2].exact, "one altered step: differs").toBe(false);
  expect(r.results[2].firstDifference, "and the first differing tick is found").not.toBeNull();
  expect(r.results[2].firstDifference.tick).toBeGreaterThanOrEqual(3);
  await expect(page.locator('[data-testid="replay-check-frame"]')).toHaveCount(0);
  // The replay's frame has no host, so nothing it logs reaches the record: no
  // simulation event and no saved-run entry is appended while it runs. (The live
  // page's own engine may append its entries meanwhile, as at any time; they are
  // listed in the notes.)
  const duringCheck = (await record(page)).slice(entriesBeforeCheck);
  notes.appendedDuringCheck = duringCheck.map((e) => ({ seq: e.seq, kind: e.kind, name: e.name, outcome: e.outcome }));
  expect(duringCheck.filter((e) => ["student-event", "saved", "unsaved", "attachment"].includes(e.kind)), "the replay appended no simulation event").toEqual([]);
  // A run adds no entry on account of the hook: every entry since the start is
  // a simulation event upstream logs, or one of our page's own kinds.
  const since = (await record(page)).filter((e) => e.seq > lastBefore);
  const foreign = since.filter((e) => e.kind === "student-event" && !UPSTREAM_LOG_NAMES.has(e.name));
  expect(foreign, "no event the simulation does not log").toEqual([]);
  notes.kindsDuringRun = [...new Set(since.map((e) => (e.kind === "student-event" ? `student-event:${e.name}` : e.kind)))].sort();

  // ---- Restart, the slow speed, a pause and a resume
  await pressRestart(page, sim);
  await liveFrame(page).evaluate(() => (window as any).sim.setSpeedIndex(0));
  await countTicks(page);
  const slow = await pressStart(page, sim);
  expect(slow.data.speedMultiplier).toBe(0.25);
  await untilModelTime(page, 720);
  const pause = await pressPause(page, sim);
  await page.waitForTimeout(2000);
  const resume = await pressStart(page, sim);
  expect(resume.data.runSeed, "a resume keeps the run seed").toBe(slow.data.runSeed);
  await untilEnded(page, resume);
  const liveSlow = await model(page);
  const savedSlow = await saveRun(page, slow);
  expect(savedSlow).toMatchObject({ reproducible: true });
  const ps = (await pieceOf(page, savedSlow.item))!;
  expect(ps.piece.ticks).toBe(liveSlow.ticks);
  expect(ps.sum).toBe(liveSlow.time);
  expect(ps.piece.inputs.map((i: any) => i.kind)).toEqual(["pause", "resume"]);
  expect(ps.piece.inputs[0].tick).toBe(ps.piece.inputs[1].tick);
  // A resume's first step is one model minute.
  expect(ps.steps[ps.piece.inputs[1].tick]).toBe(1);
  expect(pause.seq).toBeLessThan(resume.seq);
  const rs = await check(page, savedSlow.item);
  notes.slow = { ticks: ps.piece.ticks, time: liveSlow.time, size: ps.size, stepsChars: ps.stepsChars, check: rs };
  expect(rs.ok).toBe(true);
  expectExact(rs, "slow, paused and resumed");
  expect(errors).toEqual([]);
});

test("a helitack drop while running and a fire line built at a resume: in order, and the replay is exact", async ({ page }) => {
  test.setTimeout(3_600_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page, `/?page=a4p4&${Q}`);
  await countTicks(page);
  const start = await pressStart(page, sim);
  await untilModelTime(page, 300);
  // A helitack drop while the run is running (between two ticks, as a click is).
  await liveFrame(page).evaluate(() => (window as any).test.placeHelitackInZone(0));
  await untilModelTime(page, 900);
  // The simulation's own Fireline button pauses the run; the line is drawn; Start resumes and builds it.
  const stopsBefore = (await events(page, "SimulationStopped")).length;
  await sim.locator('[data-testid="fireline-button"]').click();
  await page.mouse.move(640, 780);
  await expect.poll(async () => (await events(page, "SimulationStopped")).length, { timeout: 60_000 }).toBe(stopsBefore + 1);
  await liveFrame(page).evaluate(() => (window as any).test.placeFireLineInZone(1));
  await pressStart(page, sim);
  await untilEnded(page, start);
  const live = await model(page);
  const saved = await saveRun(page, start);
  expect(saved).toMatchObject({ reproducible: true });
  const p = (await pieceOf(page, saved.item))!;
  expect(p.piece.ticks).toBe(live.ticks);
  expect(p.sum).toBe(live.time);
  const kinds = p.piece.inputs.map((i: any) => i.kind);
  expect(kinds).toEqual(["helitack", "pause", "resume", "fireLine"]);
  const ticks = p.piece.inputs.map((i: any) => i.tick);
  expect(ticks, "inputs in order").toEqual([...ticks].sort((a: number, b: number) => a - b));
  for (const t of ticks) expect(t, "each within the step list").toBeLessThanOrEqual(p.piece.ticks);
  expect(ticks[0], "the drop was made while running, after some ticks").toBeGreaterThan(0);
  expect(ticks[0]).toBeLessThan(ticks[1]);
  notes.interventions = { ticks: p.piece.ticks, inputs: p.piece.inputs, size: p.size };
  const r = await check(page, saved.item);
  notes.interventionsCheck = r;
  expect(r.ok).toBe(true);
  expectExact(r, "helitack and fire line");
  expect(errors).toEqual([]);
});

test("a spark inside an island removes it for the next run; the next run's replay is exact only with that recorded", async ({ page }) => {
  test.setTimeout(3_600_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page, `/?page=a3p3&${Q}`);
  await liveFrame(page).evaluate(() => {
    (window as any).test.placeSparkInZone(0);
    (window as any).test.placeSparkInZone(1);
  });
  // An active island away from the edges, its cells (4-neighbour), and a cell
  // near it that is in no island, for the second run's spark.
  const pick = await liveFrame(page).evaluate(() => {
    const s = (window as any).sim;
    const w = s.gridWidth;
    const hgt = s.gridHeight;
    const inner = (x: number, y: number) => x > 4 && x < w - 5 && y > 4 && y < hgt - 5;
    const at = (x: number, y: number) => s.cells[y * w + x];
    for (const c of s.cells) {
      if (!c.isUnburntIsland || !inner(c.x, c.y)) continue;
      const comp = new Set<number>([c.y * w + c.x]);
      const queue = [c];
      let touchesEdge = false;
      while (queue.length) {
        const q = queue.shift();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const nx = q.x + dx;
          const ny = q.y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= hgt) continue;
          const n = at(nx, ny);
          if (!n.isUnburntIsland || comp.has(ny * w + nx)) continue;
          if (!inner(nx, ny)) touchesEdge = true;
          comp.add(ny * w + nx);
          queue.push(n);
        }
      }
      if (touchesEdge || comp.size < 4 || comp.size > 2000) continue;
      // The second spark: 3 cells outside the island, in no island.
      for (const idx of comp) {
        const x = idx % w;
        const y = Math.floor(idx / w);
        for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3]] as const) {
          const n = at(x + dx, y + dy);
          if (n && inner(n.x, n.y) && !n.isUnburntIsland) {
            const cs = s.config.cellSize;
            return { island: [...comp].sort((a, b) => a - b), spark1: [(c.x + 0.5) * cs, (c.y + 0.5) * cs], spark2: [(n.x + 0.5) * cs, (n.y + 0.5) * cs] };
          }
        }
      }
    }
    return null;
  });
  expect(pick, "an active island away from the edges").not.toBeNull();
  notes.island = { cells: pick!.island.length };

  // Run 1: the spark inside the island; a few ticks; Restart.
  await liveFrame(page).evaluate(([x, y]) => (window as any).sim.setSpark(0, x, y), pick!.spark1);
  const run1 = await pressStart(page, sim);
  await untilModelTime(page, 120);
  await pressRestart(page, sim);
  const removed = await liveFrame(page).evaluate((cells) => cells.filter((i: number) => !(window as any).sim.cells[i].isUnburntIsland).length, pick!.island);
  expect(removed, "run 1 removed the whole island, and Restart did not bring it back").toBe(pick!.island.length);

  // Run 2: the spark moved out of the island, beside it; to the end; saved.
  await liveFrame(page).evaluate(([x, y]) => (window as any).sim.setSpark(0, x, y), pick!.spark2);
  await countTicks(page);
  const run2 = await pressStart(page, sim);
  expect(run2.seq).toBeGreaterThan(run1.seq);
  await untilEnded(page, run2);
  const saved = await saveRun(page, run2);
  expect(saved).toMatchObject({ reproducible: true });
  const p = (await pieceOf(page, saved.item))!;
  // (The other zone's spark may have sat in an island too; that one is named as well.)
  expect(p.piece.inactiveIslands, "the record names the island run 1 removed").toEqual(expect.arrayContaining(pick!.island));
  notes.inactiveIslands = p.piece.inactiveIslands.length;
  const r = await check(page, saved.item, ["no-islands"]);
  notes.islandCheck = r;
  expect(r.ok).toBe(true);
  expectExact(r, "after a spark in an island");
  expect(r.results[2].ok).toBe(true);
  expect(r.results[2].exact, "without the removed island the replay differs").toBe(false);
  expect(errors).toEqual([]);
});
