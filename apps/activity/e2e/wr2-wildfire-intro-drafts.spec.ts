// Plan 030, unit WR2 (docs/completion/030-WR2.md): REAL wildfire runs for the drafted intro-only statements of a2p3
// (src/sims/wildfire-model/facts/intro-drafts.ts, drafts ST-WI-001..006, none approved; plan 030 WP: now
// intro-statements.ts, ST-WI-002..006 approved, ST-WI-001 dropped; the file's name is kept so its attempts stay
// comparable) and the two-run wind reader of
// a2p4 (src/sims/wildfire-model/facts/wind.ts, ST-W-006). Each run is made in the browser as a student makes it, through
// the simulation's own controls (Setup, its sliders, Spark, the speed slider, Start, Restart); nothing of ours presses
// anything in the model, and the page is wildfire's ordinary page with its defaults profile. Nothing here changes what
// a student sees. Each walk REPEATS its run (Restart keeps the sparks; the model draws a new run seed on Restart,
// docs/completion/V6.md), so the record shows how often a run goes the other way:
//   WR2-a  a2p3 as it loads (two Plains / Shrub / Mild Drought zones, calm): one spark in the middle of each zone;
//   WR2-b  a2p3, Setup puts zone 2 at Medium Drought (zone 1 Mild);
//   WR2-c  a2p3, Setup puts zone 1 at No Drought (zone 2 Mild);
//   WR2-d  a2p3, Setup puts zone 1 at No Drought and zone 2 at Medium Drought;
//   WR2-e  a2p4 (two Plains / Shrub / Mild zones): a spark in the middle of each zone; runs at 0 mph and at 20 mph by
//          turns (the wind set on Setup's wind panel, its slider moved with the arrow keys to 20).
// Each walk runs to its natural end, then Restart and Start again, while its time allows (at most RUNS runs, and no new
// run after BUDGET_MS of the test). Which way each run came out is the model's, not asserted here; the committed
// recordings' readings are pinned by src/sims/wildfire-model/facts/intro-drafts-recorded.test.ts. With
// HAZBOT_WR2_WRITE=1 (and only then) each walk's record is written to fixtures/wildfire-model/wr2-<walk>.json.
// Plan 030 WP (the owner's round-9 WR2-wind-speeds = any-two): one more walk,
//   WP-f   a2p4: a spark in the middle of each zone; runs at 10 mph and at 30 mph by turns (two windy speeds, one
//          direction), repeated; written to fixtures/wildfire-model/wp-a2p4-wind-10-30.json with HAZBOT_WP_WRITE=1
//          only (its own flag, so the WR2 recordings are not rewritten), read by
//          src/sims/wildfire-model/facts/intro-statements-recorded.test.ts.
// Every test is held to 5 minutes; every wait is bounded. The speed slider is set to 2x.
import { mkdirSync, writeFileSync } from "node:fs";
import type { FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";
import { wildfireRunView } from "../src/sims/wildfire-model/facts/claims";
import { deriveWildfireIntroReadings } from "../src/sims/wildfire-model/facts/intro-statements";
import { deriveWildfireWindReadings } from "../src/sims/wildfire-model/facts/wind";

const SIM = '[data-testid="sim-frame"]';
const TEST_MS = 300_000;
const LOAD_MS = 150_000;
const STEP_MS = 30_000;
const RUN_MS = 120_000;
const BANDS = [3, 8, 15];
const FIXTURES = new URL("../../../fixtures/wildfire-model/", import.meta.url);
const WRITE = process.env.HAZBOT_WR2_WRITE === "1";
const WP_WRITE = process.env.HAZBOT_WP_WRITE === "1";

interface Point { x: number; y: number }
interface CellState { grid: { gridWidth: number; gridHeight: number }; zoneIndex: number[]; elevation: number[]; sparks: Point[] }

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const cellState = (page: Page): Promise<CellState> => h<CellState>(page, "bridge.readCellState");
const simFrame = (page: Page) => {
  const f = page.frames().find((x) => x.url().includes("/sim/wildfire-model/index.html"));
  if (!f) throw new Error("simulation frame not found");
  return f;
};
const sparkModel = (page: Page): Promise<{ started: boolean; sparks: number; remaining: number }> =>
  simFrame(page).evaluate(() => {
    const s = (window as any).sim;
    return { started: !!s.simulationStarted, sparks: s.sparks.length, remaining: s.remainingSparks };
  });
const events = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);

// Cells of `zone` away from its edge, by their standing (elevation minus the mean within each band, averaged), the most
// extreme first for "top"/"bottom", or nearest the zone's middle for "middle" (statement-two-runs.spec.ts's rule).
function candidates(s: CellState, zone: number, want: "top" | "bottom" | "middle"): Point[] {
  const { gridWidth: W, gridHeight: H } = s.grid;
  const at = (x: number, y: number) => s.elevation[y * W + x]!;
  const R = Math.max(...BANDS);
  const out: (Point & { standing: number })[] = [];
  for (let y = R + 1; y < H - R - 1; y += 2) {
    for (let x = R + 1; x < W - R - 1; x += 2) {
      let inside = true;
      for (let dy = -4; dy <= 4 && inside; dy++) for (let dx = -4; dx <= 4 && inside; dx++) inside = s.zoneIndex[(y + dy) * W + x + dx] === zone;
      if (!inside) continue;
      const e = at(x, y);
      const tpi = BANDS.map((b) => {
        let sum = 0;
        let n = 0;
        for (let dy = -b; dy <= b; dy++) for (let dx = -b; dx <= b; dx++) if (dx * dx + dy * dy <= b * b) { sum += at(x + dx, y + dy); n++; }
        return e - sum / n;
      });
      out.push({ x, y, standing: tpi.reduce((a, b) => a + b, 0) / tpi.length });
    }
  }
  if (want === "middle") {
    const cx = out.reduce((a, p) => a + p.x, 0) / out.length;
    const cy = out.reduce((a, p) => a + p.y, 0) / out.length;
    return out.sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy));
  }
  return out.sort((a, b) => (want === "top" ? b.standing - a.standing : a.standing - b.standing));
}

async function steadyPoint(page: Page, cell: Point): Promise<{ x: number; y: number; visible: boolean } | null> {
  let prev = await h<{ x: number; y: number; visible: boolean } | null>(page, "bridge.projectCell", cell);
  for (let i = 0; i < 30; i++) {
    await page.waitForTimeout(250);
    const cur = await h<{ x: number; y: number; visible: boolean } | null>(page, "bridge.projectCell", cell);
    if (prev && cur && Math.hypot(cur.x - prev.x, cur.y - prev.y) < 0.5) return cur;
    prev = cur;
  }
  return null;
}

// Is the page point on the simulation's canvas, nothing of ours over it?
async function onCanvas(page: Page, p: Point): Promise<boolean> {
  const onPage = await page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.tagName ?? "none", [p.x, p.y]);
  const box = (await page.locator(SIM).boundingBox())!;
  const inSim = await simFrame(page).evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.tagName ?? "none", [p.x - box.x, p.y - box.y]);
  return onPage === "IFRAME" && inSim === "CANVAS";
}

// One spark in `zone`, on the first candidate cell that is on screen, uncovered and takes the spark within two cells.
async function sparkIn(page: Page, sim: FrameLocator, list: Point[], label: string, notes: Record<string, unknown>): Promise<Point> {
  const button = sim.locator('[data-testid="spark-button"]');
  for (let k = 0; k < Math.min(list.length, 12); k++) {
    const target = list[k]!;
    const before = await sparkModel(page);
    expect(before.remaining, `${label}: the simulation can take another spark`).toBeGreaterThan(0);
    if (!(await button.isDisabled())) {
      await button.click({ timeout: STEP_MS });
      await expect(button).toBeDisabled({ timeout: STEP_MS });
    }
    const at = await steadyPoint(page, target);
    if (!at?.visible || !(await onCanvas(page, at))) continue;
    await clickAsStudent(page, at.x, at.y);
    try {
      await expect.poll(async () => (await sparkModel(page)).sparks, { timeout: 10_000 }).toBe(before.sparks + 1);
    } catch {
      continue;
    }
    const landed = (await cellState(page)).sparks.at(-1)!;
    await page.mouse.move(5, 5);
    if (Math.abs(landed.x - target.x) <= 2 && Math.abs(landed.y - target.y) <= 2) {
      notes[label] = { target, landed, candidate: k };
      return landed;
    }
    throw new Error(`${label}: the spark landed at ${JSON.stringify(landed)}, not near ${JSON.stringify(target)}`);
  }
  throw new Error(`${label}: no candidate cell took a spark`);
}

async function boot(page: Page, pageId: string): Promise<FrameLocator> {
  await page.goto(`/?sim=wildfire-model&page=${pageId}`, { waitUntil: "commit" });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready?.(), undefined, { timeout: LOAD_MS });
  await expect.poll(async () => !!(await cellState(page))?.grid, { timeout: STEP_MS }).toBe(true);
  return sim;
}

// Horizontal / vertical MUI sliders: click the rail at the mark (wildfire-claims-probe.spec.ts's slideH / slideV).
async function slideH(page: Page, root: Locator, label: string): Promise<void> {
  const mark = (await root.locator(".MuiSlider-markLabel").filter({ hasText: new RegExp(`^${label.replace(".", "\\.")}$`) }).first().boundingBox({ timeout: STEP_MS }))!;
  const rail = (await root.locator(".MuiSlider-rail").first().boundingBox({ timeout: STEP_MS }))!;
  await page.mouse.click(mark.x + mark.width / 2, rail.y + rail.height / 2);
}
async function slideV(page: Page, root: Locator, label: string): Promise<void> {
  const mark = (await root.locator(".MuiSlider-markLabel").filter({ hasText: new RegExp(`^${label}$`) }).first().boundingBox({ timeout: STEP_MS }))!;
  const rail = (await root.locator(".MuiSlider-rail").first().boundingBox({ timeout: STEP_MS }))!;
  await page.mouse.click(rail.x + rail.width / 2, mark.y + mark.height / 2);
}

// Setup, as a student: per zone the vegetation and/or drought, Next, OK!; then wait for the cells to be rebuilt.
async function setupZones(page: Page, sim: FrameLocator, wanted: { zone: number; vegetation?: string; drought?: string }[]): Promise<void> {
  await sim.locator('[data-testid="terrain-button"]').click({ timeout: STEP_MS });
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toBeVisible({ timeout: STEP_MS });
  for (const w of wanted) {
    await sim.locator('[data-testid="zone-option"]').nth(w.zone).locator("xpath=ancestor::label[1]").click({ timeout: STEP_MS });
    await expect(sim.locator('[data-testid="zone-option"]').nth(w.zone)).toBeChecked({ timeout: STEP_MS });
    if (w.vegetation) await slideV(page, sim.locator('[data-testid="vegetation-slider"]'), w.vegetation);
    if (w.drought) await slideV(page, sim.locator('[data-testid="drought-slider"]'), w.drought);
  }
  await sim.locator('[data-testid="terrain-next"]').click({ timeout: STEP_MS });
  await expect(sim.locator('[data-testid="terrain-wind"]')).toBeVisible({ timeout: STEP_MS });
  await sim.getByRole("button", { name: "OK!" }).click({ timeout: STEP_MS });
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toHaveCount(0, { timeout: STEP_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready?.(), undefined, { timeout: STEP_MS });
  await expect.poll(async () => !!(await cellState(page))?.grid, { timeout: STEP_MS }).toBe(true);
}

async function setSpeed2x(page: Page, sim: FrameLocator): Promise<void> {
  await slideH(page, sim.locator('[data-testid="speed-control"]'), "2x");
  await expect.poll(() => simFrame(page).evaluate(() => (window as any).sim.speedLabel), { timeout: 10_000 }).toBe("2x");
}

const RUNS = 8;
const BUDGET_MS = 190_000;

// Start, and wait (bounded) for the run to end by itself.
async function runToEnd(page: Page, sim: FrameLocator): Promise<void> {
  const before = (await events(page, "SimulationEnded")).length;
  await sim.locator('[data-testid="start-button"]').click({ timeout: STEP_MS });
  await page.mouse.move(5, 5);
  await expect.poll(async () => (await events(page, "SimulationEnded")).length, { timeout: RUN_MS, intervals: [1000] }).toBeGreaterThan(before);
  const ended = (await events(page, "SimulationEnded")).at(-1);
  expect(ended.data.reason).toBe("ByItself");
}

// The simulation's Restart: the fire state is reset; the sparks stay (checked).
async function restart(page: Page, sim: FrameLocator): Promise<void> {
  const before = (await events(page, "SimulationRestarted")).length;
  await sim.locator('[data-testid="restart-button"]').click({ timeout: STEP_MS });
  await expect.poll(async () => (await events(page, "SimulationRestarted")).length, { timeout: STEP_MS }).toBeGreaterThan(before);
  await expect.poll(async () => (await sparkModel(page)).started, { timeout: STEP_MS }).toBe(false);
}

// Setup's wind panel, as a student: Setup, Next, the wind speed slider moved with the arrow keys to `mph`, OK!.
async function setWind(page: Page, sim: FrameLocator, mph: number): Promise<void> {
  await sim.locator('[data-testid="terrain-button"]').click({ timeout: STEP_MS });
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toBeVisible({ timeout: STEP_MS });
  await sim.locator('[data-testid="terrain-next"]').click({ timeout: STEP_MS });
  await expect(sim.locator('[data-testid="terrain-wind"]')).toBeVisible({ timeout: STEP_MS });
  // The slider's own input, by keyboard (m2.spec.ts's way; one press is 1 mph).
  const slider = sim.locator('[data-testid="wind-speed-slider"] input[type="range"]');
  const now = async () => Number(await slider.inputValue({ timeout: STEP_MS }));
  await slider.focus({ timeout: STEP_MS });
  for (let i = 0; i < 40 && (await now()) !== mph; i++) await slider.press((await now()) < mph ? "ArrowRight" : "ArrowLeft", { timeout: STEP_MS });
  await expect(slider).toHaveValue(String(mph), { timeout: STEP_MS });
  await sim.getByRole("button", { name: "OK!" }).click({ timeout: STEP_MS });
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toHaveCount(0, { timeout: STEP_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready?.(), undefined, { timeout: STEP_MS });
  await expect.poll(async () => !!(await cellState(page))?.grid, { timeout: STEP_MS }).toBe(true);
}

// One spark in the middle of each zone, unless the model already holds them (it keeps them through Restart and Setup;
// m2.spec.ts measured that the bridge reads them again a few seconds after Setup's OK!, so wait for it, bounded).
async function sparksInMiddles(page: Page, sim: FrameLocator, notes: Record<string, unknown>, label: string): Promise<void> {
  if ((await sparkModel(page)).sparks === 2) {
    await expect.poll(async () => (await cellState(page))?.sparks?.length ?? -1, { timeout: STEP_MS }).toBe(2);
    return;
  }
  if ((await sparkModel(page)).sparks !== 0) throw new Error(`${label}: ${(await sparkModel(page)).sparks} spark(s) left; want 0 or 2`);
  const land = await cellState(page);
  for (const z of [0, 1]) await sparkIn(page, sim, candidates(land, z, "middle"), `${label}-zone${z + 1}`, notes);
}

async function finish(page: Page, walk: string, pageId: string, notes: Record<string, unknown>): Promise<any[]> {
  const entries = await record(page);
  const starts = entries.filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").map((e) => e.seq);
  notes.runs = starts.map((s) => {
    const v = wildfireRunView(entries, s);
    return { startedSeq: s, mph: v?.setup.wind.mph, zones: v?.setup.codes, how: v?.read?.how, hours: v?.read?.outcome.durationHours, burned: v?.read?.outcome.zones.map((z) => [z.burnPercentage, z.maxBurnRate]) };
  });
  notes.drafts = deriveWildfireIntroReadings(entries).map((r) => `${r.startedSeq} ${r.id}:${r.verdict} (${r.result})`);
  notes.wind = deriveWildfireWindReadings(entries).map((r) => `${r.slowerSeq}+${r.fasterSeq} (${r.mph.join("/")} mph) ${r.claim}:${r.verdict}`);
  test.info().annotations.push({ type: "wr2-notes", description: JSON.stringify(notes).slice(0, 8000) });
  console.log(`WR2-${walk} ${JSON.stringify(notes)}`);
  if (WRITE) {
    mkdirSync(FIXTURES, { recursive: true });
    writeFileSync(
      new URL(`wr2-${walk}.json`, FIXTURES),
      JSON.stringify({ about: `Plan 030 WR2: the record of e2e/wr2-wildfire-intro-drafts.spec.ts walk ${walk} on ${pageId}: real runs made in the browser through the simulation's own controls, repeated with Restart; read by src/sims/wildfire-model/facts/intro-drafts-recorded.test.ts. Written only with HAZBOT_WR2_WRITE=1.`, page: pageId, entries }, null, 1) + "\n",
    );
  }
  return entries;
}

// Run, Restart, run again, while the time allows (at least two runs).
async function repeatRuns(page: Page, sim: FrameLocator, t0: number, before: (i: number) => Promise<void>): Promise<number> {
  let n = 0;
  while (n < RUNS && (n < 2 || Date.now() - t0 < BUDGET_MS)) {
    if (n > 0) await restart(page, sim);
    await before(n);
    await runToEnd(page, sim);
    n++;
  }
  return n;
}

test.use({ viewport: { width: 1440, height: 900 } });

const DROUGHT_WALKS: { walk: string; label: string; wanted: { zone: number; drought: string }[]; zones: string[] }[] = [
  { walk: "a", label: "a2p3-mild-mild", wanted: [], zones: ["Mild Drought", "Mild Drought"] },
  { walk: "b", label: "a2p3-mild-medium", wanted: [{ zone: 1, drought: "Medium Drought" }], zones: ["Mild Drought", "Medium Drought"] },
  { walk: "c", label: "a2p3-no-mild", wanted: [{ zone: 0, drought: "No Drought" }], zones: ["No Drought", "Mild Drought"] },
  { walk: "d", label: "a2p3-no-medium", wanted: [{ zone: 0, drought: "No Drought" }, { zone: 1, drought: "Medium Drought" }], zones: ["No Drought", "Medium Drought"] },
];

for (const w of DROUGHT_WALKS) {
  test(`WR2-${w.walk}: a2p3, zones ${w.zones.join(" / ")}, a spark in the middle of each, runs repeated with Restart`, async ({ page }) => {
    test.setTimeout(TEST_MS);
    const t0 = Date.now();
    const notes: Record<string, unknown> = {};
    const sim = await boot(page, "a2p3");
    if (w.wanted.length) await setupZones(page, sim, w.wanted);
    await sparksInMiddles(page, sim, notes, "sparks");
    await setSpeed2x(page, sim);
    notes.count = await repeatRuns(page, sim, t0, async () => {
      expect((await sparkModel(page)).sparks).toBe(2);
    });
    const entries = await finish(page, w.label, "a2p3", notes);
    for (const s of entries.filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").map((e) => e.seq)) {
      const v = wildfireRunView(entries, s)!;
      expect(v.setup.zones.map((z) => z.drought)).toEqual(w.zones);
      expect(v.setup.zones.map((z) => z.terrain)).toEqual(["Plains", "Plains"]);
      expect(v.unfair).toEqual([]);
      expect(v.read?.how).toBe("natural end");
    }
  });
}

test("WR2-e: a2p4, a spark in the middle of each zone, runs at 0 mph and 20 mph by turns, repeated", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const t0 = Date.now();
  const notes: Record<string, unknown> = {};
  const sim = await boot(page, "a2p4");
  await sparksInMiddles(page, sim, notes, "sparks");
  await setSpeed2x(page, sim);
  notes.count = await repeatRuns(page, sim, t0, async (i) => {
    const mph = i % 2 === 0 ? 0 : 20;
    const cur = await simFrame(page).evaluate(() => Math.round((window as any).sim.wind.speed / (window as any).sim.config.windScaleFactor));
    if (cur !== mph) await setWind(page, sim, mph);
    await sparksInMiddles(page, sim, notes, `run${i + 1}`);
  });
  const entries = await finish(page, "a2p4-wind", "a2p4", notes);
  const starts = entries.filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").map((e) => e.seq);
  expect(starts.map((s) => wildfireRunView(entries, s)!.setup.wind.mph)).toEqual(starts.map((_, i) => (i % 2 === 0 ? 0 : 20)));
  for (const s of starts) {
    const v = wildfireRunView(entries, s)!;
    expect(v.unfair).toEqual([]);
    expect(v.read?.how).toBe("natural end");
  }
});

test("WP-f: a2p4, a spark in the middle of each zone, runs at 10 mph and 30 mph by turns, repeated", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const t0 = Date.now();
  const notes: Record<string, unknown> = {};
  const sim = await boot(page, "a2p4");
  await sparksInMiddles(page, sim, notes, "sparks");
  await setSpeed2x(page, sim);
  const speed = (i: number) => (i % 2 === 0 ? 10 : 30);
  notes.count = await repeatRuns(page, sim, t0, async (i) => {
    const cur = await simFrame(page).evaluate(() => Math.round((window as any).sim.wind.speed / (window as any).sim.config.windScaleFactor));
    if (cur !== speed(i)) await setWind(page, sim, speed(i));
    await sparksInMiddles(page, sim, notes, `run${i + 1}`);
  });
  const entries = await finish(page, "a2p4-wind-10-30", "a2p4", notes);
  if (WP_WRITE) {
    writeFileSync(
      new URL("wp-a2p4-wind-10-30.json", FIXTURES),
      JSON.stringify({ about: "Plan 030 WP: the record of e2e/wr2-wildfire-intro-drafts.spec.ts walk WP-f on a2p4 (runs at 10 and 30 mph by turns, a spark in the middle of each zone): real runs made in the browser through the simulation's own controls, repeated with Restart; read by src/sims/wildfire-model/facts/intro-statements-recorded.test.ts. Written only with HAZBOT_WP_WRITE=1.", page: "a2p4", entries }, null, 1) + "\n",
    );
  }
  const starts = entries.filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").map((e) => e.seq);
  expect(starts.map((s) => wildfireRunView(entries, s)!.setup.wind.mph)).toEqual(starts.map((_, i) => speed(i)));
  for (const s of starts) {
    const v = wildfireRunView(entries, s)!;
    expect(v.unfair).toEqual([]);
    expect(v.read?.how).toBe("natural end");
  }
});
