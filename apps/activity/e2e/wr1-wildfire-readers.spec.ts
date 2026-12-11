// Plan 030, unit WR (docs/completion/030-WR.md): wildfire's claim readers (src/sims/wildfire-model/facts/claims.ts) on
// REAL runs, made in the browser as a student makes them, through the simulation's own controls (Setup, Spark, the
// speed slider, Start). Nothing of ours presses anything in the model; nothing here changes what a student sees (the
// page is wildfire's ordinary page with its defaults profile). Three walks, one run each:
//   WR-a  a2p5 (two Mountains zones as the page loads): a spark at the bottom of zone 1 and one at the top of zone 2
//         (cells chosen by their standing on the land, as statement-two-runs.spec.ts chooses them), run to its end:
//         the spark comparison (ST-W-011 and the statements read through it; ST-W-008 at 0 mph).
//   WR-b  a2p3: Setup puts zone 2 at Medium Drought, one spark in the middle of each zone, run to its end: the
//         drought comparison (ST-W-001).
//   WR-c  a3p2 (three Grass zones as the page loads): Setup puts zone 2 at Shrub and zone 3 at Forest, one spark in the
//         middle of each zone, run to its end: the vegetation comparisons (ST-W-016, ST-W-018).
// Each walk asserts that the run met its comparison's set-up (what the record logged) and notes the readers' readings
// (annotation "wr-readings"). Which way the run came out is the model's, not asserted here: the committed recordings'
// readings are pinned by src/sims/wildfire-model/facts/claims-recorded.test.ts. With HAZBOT_WR1_WRITE=1 (and only
// then) each walk's record is written to fixtures/wildfire-model/wr-<walk>.json.
// Every test is held to 5 minutes; every wait is bounded. The speed slider is set to 2x (012-G5b measured runs of 9 to
// 41 s at 2x on these presets).
import { mkdirSync, writeFileSync } from "node:fs";
import type { FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";
import { wildfireClaimReadings, wildfireRunView, compareRun } from "../src/sims/wildfire-model/facts/claims";

const SIM = '[data-testid="sim-frame"]';
const TEST_MS = 300_000;
const LOAD_MS = 150_000;
const STEP_MS = 30_000;
const RUN_MS = 120_000;
const BANDS = [3, 8, 15];
const FIXTURES = new URL("../../../fixtures/wildfire-model/", import.meta.url);
const WRITE = process.env.HAZBOT_WR1_WRITE === "1";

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

// Start, and wait (bounded) for the run to end by itself.
async function runToEnd(page: Page, sim: FrameLocator): Promise<any> {
  const before = (await events(page, "SimulationEnded")).length;
  await sim.locator('[data-testid="start-button"]').click({ timeout: STEP_MS });
  await page.mouse.move(5, 5);
  await expect.poll(async () => (await events(page, "SimulationEnded")).length, { timeout: RUN_MS, intervals: [1000] }).toBeGreaterThan(before);
  const ended = (await events(page, "SimulationEnded")).at(-1);
  expect(ended.data.reason).toBe("ByItself");
  return ended;
}

async function finish(page: Page, walk: string, pageId: string, notes: Record<string, unknown>): Promise<{ entries: any[]; startedSeq: number }> {
  const entries = await record(page);
  const startedSeq = entries.filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").at(-1).seq;
  const readings = wildfireClaimReadings(entries, startedSeq).map((r) => `${r.claim}:${r.verdict} (${r.result}, ${r.how})`);
  notes.readings = readings;
  notes.view = wildfireRunView(entries, startedSeq);
  test.info().annotations.push({ type: "wr-readings", description: JSON.stringify(readings) }, { type: "wr-notes", description: JSON.stringify(notes).slice(0, 6000) });
  console.log(`WR1-${walk} ${JSON.stringify(notes)}`);
  if (WRITE) {
    mkdirSync(FIXTURES, { recursive: true });
    writeFileSync(
      new URL(`wr-${walk}.json`, FIXTURES),
      JSON.stringify({ about: `Plan 030 WR: the record of e2e/wr1-wildfire-readers.spec.ts walk ${walk} on ${pageId}, a real run made in the browser through the simulation's own controls; read by src/sims/wildfire-model/facts/claims-recorded.test.ts. Written only with HAZBOT_WR1_WRITE=1.`, page: pageId, entries }, null, 1) + "\n",
    );
  }
  return { entries, startedSeq };
}

test.use({ viewport: { width: 1440, height: 900 } });

test("WR-a: a2p5, a spark at the bottom of zone 1 and one at the top of zone 2, run to its end: the spark comparison reads it", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const notes: Record<string, unknown> = {};
  const sim = await boot(page, "a2p5");
  const land = await cellState(page);
  await sparkIn(page, sim, candidates(land, 0, "bottom"), "zone1-bottom", notes);
  await sparkIn(page, sim, candidates(land, 1, "top"), "zone2-top", notes);
  await setSpeed2x(page, sim);
  await runToEnd(page, sim);
  const { entries, startedSeq } = await finish(page, "a2p5-spark", "a2p5", notes);
  const v = wildfireRunView(entries, startedSeq)!;
  expect(v.setup.sparks.map((s) => [s.zoneIndex, s.position])).toEqual([[0, "bottom"], [1, "top"]]);
  expect(v.setup.zones.map((z) => z.terrain)).toEqual(["Mountains", "Mountains"]);
  expect(v.unfair).toEqual([]);
  expect(v.read?.how).toBe("natural end");
  // The comparison gives a result (which way is the model's).
  expect(["bottom-faster", "top-faster"]).toContain(compareRun(v, "spark").result);
});

test("WR-b: a2p3, zone 2 at Medium Drought, one spark in the middle of each zone, run to its end: the drought comparison reads it", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const notes: Record<string, unknown> = {};
  const sim = await boot(page, "a2p3");
  await setupZones(page, sim, [{ zone: 1, drought: "Medium Drought" }]);
  const land = await cellState(page);
  await sparkIn(page, sim, candidates(land, 0, "middle"), "zone1-middle", notes);
  await sparkIn(page, sim, candidates(land, 1, "middle"), "zone2-middle", notes);
  await setSpeed2x(page, sim);
  await runToEnd(page, sim);
  const { entries, startedSeq } = await finish(page, "a2p3-drought", "a2p3", notes);
  const v = wildfireRunView(entries, startedSeq)!;
  expect(v.setup.zones.map((z) => z.drought)).toEqual(["Mild Drought", "Medium Drought"]);
  expect(new Set(v.setup.sparks.map((s) => s.position)).size).toBe(1);
  expect(v.unfair).toEqual([]);
  expect(v.read?.how).toBe("natural end");
  expect(["drier-faster", "moister-faster"]).toContain(compareRun(v, "drought").result);
});

test("WR-c: a3p2, zones Grass, Shrub, Forest, one spark in the middle of each, run to its end: the vegetation comparisons read it", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const notes: Record<string, unknown> = {};
  const sim = await boot(page, "a3p2");
  await setupZones(page, sim, [{ zone: 1, vegetation: "Shrub" }, { zone: 2, vegetation: "Forest" }]);
  const land = await cellState(page);
  for (const z of [0, 1, 2]) await sparkIn(page, sim, candidates(land, z, "middle"), `zone${z + 1}-middle`, notes);
  await setSpeed2x(page, sim);
  await runToEnd(page, sim);
  const { entries, startedSeq } = await finish(page, "a3p2-vegetation", "a3p2", notes);
  const v = wildfireRunView(entries, startedSeq)!;
  expect(v.setup.zones.map((z) => z.vegetation)).toEqual(["Grass", "Shrub", "Forest"]);
  expect(new Set(v.setup.sparks.map((s) => s.position)).size).toBe(1);
  expect(v.unfair).toEqual([]);
  expect(v.read?.how).toBe("natural end");
  test.info().annotations.push({ type: "wr-vegetation", description: JSON.stringify({ spread: compareRun(v, "vegetation-spread"), burns: compareRun(v, "vegetation-burns") }) });
});
