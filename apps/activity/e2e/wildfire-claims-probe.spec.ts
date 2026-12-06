// Plan 012, unit G5b (a probe, not product code): measure, in the running
// wildfire simulation, what each of the eleven pages offers the student and
// the behaviours the claims map left "to be measured" (docs/completion/012-G3.md
// "The owner's review" items 5 and 6; 012-D7.md item 9; 012-G13.md Q6;
// 012-G13b.md question 4).
//
// The spec PLAYS THE STUDENT: it presses the simulation's own buttons (Setup,
// Spark, Start, Restart, Clear All, Fireline, the speed slider), clicks the
// map and drags markers with the mouse, as a student would. Every READ is a
// pure read of the frame's own objects (`window.sim`, its cells, config,
// sparks, town markers) copied out as plain data. Nothing calls a method that
// changes the simulation, and nothing is patched. A probe spec may evaluate in
// the frame directly (only PRODUCT code is held to `reach-in.ts`). Our product
// code presses nothing; this spec is not product code.
//
// The questions (each test writes its raw measurements as JSON):
//   pages    for each of the eleven pages: zones, wind, sparks, towns drawn,
//            config switches, the bottom bar's buttons, the displays, and what
//            Setup offers per zone (vegetation and drought marks, terrain
//            selector, the wind slider's range); on a4p1, a4p4 and a4p6
//            whether a preset spark can be dragged before Start; on a2p3
//            whether a spark the student placed can be dragged.
//   a4p1     the page's "run it again without changing the setup": five runs
//            by Restart and three by Clear All, unchanged; how much the
//            outcomes vary. In run 1: a pause, and whether a spark can be added
//            or dragged while paused and after the run's end (a spark in a
//            burned area); after Restart, whether the burned area survives.
//            After run 8: whether a spark can be dragged after Restart.
//   a3p5     the page's set-up (Forest in Zone 1, Forest with Suppression in
//            Zone 2, a spark in each): which burned cells are survivors, by
//            vegetation, and the burn index reached; two runs by Restart.
//   a3p4     the page's start (Shrub on Mountains, Hills, Plains; calm), one
//            spark per zone: the burn index reached per zone.
//   a4p6     fire lines against the burn index: a baseline run; a line in the
//            Mountains Forest zone downwind of the sparks; a line in the
//            Foothills Shrub zone (with one preset spark dragged there, if the
//            spark can be dragged); a line in the same Forest place with Zone 1
//            set to Forest with Suppression in Setup; the Shrub line again with
//            the wind set to 0 in Setup. For every fire-line cell:
//            whether it burned, and the highest burn index among burned cells
//            within 2.5 cells of it (the engine's spread distance).
//   a5p5     ST-W-037's own reveal condition, on the one page that offers all
//            of it: one spark, a fire line ahead of it at 0 mph (the preset's
//            No Drought), then at 30 mph with Severe Drought in every zone.
//
// Output: HAZBOT_G5B_OUT=<dir> (default: the test's output directory).
// Runs use the simulation's own speed slider at "2x" once any tool is placed;
// the same speed for every run of a comparison.
import { mkdirSync, writeFileSync } from "node:fs";
import { loadavg } from "node:os";
import { join } from "node:path";
import type { Frame, FrameLocator, Locator, Page, TestInfo } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/wildfire-model/index.html";
const LOAD_MS = 600_000;
const RUN_MS = 900_000;
const CELL_FT = 500;
const PAGES = ["a2p3", "a2p4", "a2p5", "a3p2", "a3p3", "a3p4", "a3p5", "a4p1", "a4p4", "a4p6", "a5p5"] as const;
const PRESET_SPARK_PAGES = new Set(["a4p1", "a4p4", "a4p6"]);

interface Cell { x: number; y: number }
interface Pt { x: number; y: number }

let OUT = "";
const out = (info: TestInfo): string => {
  OUT = process.env.HAZBOT_G5B_OUT ?? info.outputPath("g5b");
  mkdirSync(OUT, { recursive: true });
  return OUT;
};
const save = (name: string, value: unknown): void => {
  writeFileSync(join(OUT, name), JSON.stringify(value, null, 1) + "\n");
};
const env = () => ({ at: new Date().toISOString(), load1: loadavg()[0] });

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const events = (page: Page): Promise<{ name: string; data?: any }[]> => h(page, "events");
const simFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes(FRAME_PATH));
  if (!f) throw new Error("wildfire frame not found");
  return f;
};
const project = async (page: Page, cell: Cell): Promise<{ x: number; y: number; visible: boolean }> => {
  const p = await h<{ x: number; y: number; visible: boolean } | null>(page, "bridge.projectCell", cell);
  if (!p) throw new Error(`cannot project cell ${cell.x},${cell.y}`);
  return p;
};

// ---- Pure reads in the frame ------------------------------------------------------

const VEG = ["Grass", "Shrub", "Forest", "Forest With Suppression"];
const DRO = ["No Drought", "Mild Drought", "Medium Drought", "Severe Drought"];
const TER = ["Plains", "Foothills", "Mountains"];

const readModel = (page: Page) =>
  simFrame(page).evaluate(([veg, dro, ter]) => {
    const s = (window as any).sim;
    const c = s.config;
    return {
      preset: c.preset,
      zonesCount: s.zonesCount,
      zones: s.zones.map((z: any) => ({ terrain: ter[z.terrainType], vegetation: veg[z.vegetation], drought: dro[z.droughtLevel] })),
      wind: { speed: s.wind.speed, direction: s.wind.direction, mph: Math.round(s.wind.speed / c.windScaleFactor) },
      sparks: Array.from(s.sparks as ArrayLike<any>, (p: any) => ({ x: p.x, y: p.y })),
      remainingSparks: s.remainingSparks,
      townsDrawn: Array.from(s.townMarkers ?? [], (t: any) => String(t.name)),
      townsInConfig: (c.towns ?? []).map((t: any) => String(t.name)),
      config: {
        fireLineAvailable: c.fireLineAvailable,
        helitackAvailable: c.helitackAvailable,
        showBurnIndex: c.showBurnIndex,
        severeDroughtAvailable: c.severeDroughtAvailable,
        forestWithSuppressionAvailable: c.forestWithSuppressionAvailable,
        droughtIndexLocked: c.droughtIndexLocked,
        showZoneLines: c.showZoneLines,
        showVegetationKey: c.showVegetationKey,
        elevation: typeof c.elevation === "string" ? c.elevation : c.elevation === undefined ? null : "array",
        windScaleFactor: c.windScaleFactor,
        fireSurvivalProbability: c.fireSurvivalProbability,
        unburntIslandProbability: c.unburntIslandProbability,
        maxFireLineLength: c.maxFireLineLength,
        fireLineDelay: c.fireLineDelay,
        helitackDelay: c.helitackDelay,
      },
      started: !!s.simulationStarted,
      running: !!s.simulationRunning,
      ended: !!s.simulationEnded,
      time: s.time,
      speedMultiplier: s.speedMultiplier,
      speedLabel: s.speedLabel,
    };
  }, [VEG, DRO, TER] as const);

const sparksNow = (page: Page): Promise<Pt[]> =>
  simFrame(page).evaluate(() => Array.from((window as any).sim.sparks as ArrayLike<any>, (p: any) => ({ x: p.x, y: p.y })));
const flags = (page: Page) =>
  simFrame(page).evaluate(() => {
    const s = (window as any).sim;
    return { started: !!s.simulationStarted, running: !!s.simulationRunning, ended: !!s.simulationEnded, time: s.time as number, speed: s.speedMultiplier as number };
  });

// Everything about the cells at this moment, summarised; `state` is one
// character per cell (fire state 0/1/2), for comparing runs in node.
const readCells = (page: Page) =>
  simFrame(page).evaluate(([veg]) => {
    const s = (window as any).sim;
    const W = s.gridWidth as number;
    const Hh = s.gridHeight as number;
    const cells = s.cells as any[];
    const zones: Record<string, any> = {};
    const byVeg: Record<string, any> = {};
    let state = "";
    let islands = 0;
    const lineCells: number[] = [];
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      const fs = Number(c.fireState);
      state += String(fs);
      const z = (zones[c.zoneIdx] ??= { cells: 0, unburnt: 0, burning: 0, burnt: 0, island: 0, river: 0, survivors: 0, burnedBI: [0, 0, 0], maxSpreadRate: 0, fireLine: 0 });
      z.cells++;
      if (fs === 0) z.unburnt++;
      else if (fs === 1) z.burning++;
      else z.burnt++;
      if (c.isUnburntIsland) { z.island++; islands++; }
      if (c.isRiver) z.river++;
      if (c.isFireLine) { z.fireLine++; lineCells.push(i); }
      const vname = veg[c.vegetation] ?? String(c.vegetation);
      const v = (byVeg[vname] ??= { burned: 0, survivors: 0, burnedBI: [0, 0, 0] });
      if (fs !== 0) {
        z.burnedBI[c.burnIndex]++;
        v.burned++;
        v.burnedBI[c.burnIndex]++;
        if (c.spreadRate > z.maxSpreadRate) z.maxSpreadRate = c.spreadRate;
      }
      if (c.isFireSurvivor) { z.survivors++; v.survivors++; }
    }
    // Each fire-line cell: did it burn, and the highest burn index among
    // burned, non-line cells within 2.5 cells (the engine's neighborsDist).
    const line = lineCells.map((i) => {
      const x = i % W;
      const y = (i - x) / W;
      let nbMax = -1;
      let nbBurned = 0;
      for (let dx = -2; dx <= 2; dx++) {
        for (let dy = -2; dy <= 2; dy++) {
          if (dx * dx + dy * dy > 6.25 || (dx === 0 && dy === 0)) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= Hh) continue;
          const n = cells[ny * W + nx];
          if (n.isFireLine || Number(n.fireState) === 0) continue;
          nbBurned++;
          if (n.burnIndex > nbMax) nbMax = n.burnIndex;
        }
      }
      return { x, y, burned: Number(cells[i].fireState) !== 0, ownBI: cells[i].burnIndex, nbMaxBI: nbMax, nbBurned };
    });
    return { W, H: Hh, time: s.time, islands, zones, byVeg, line, state };
  }, [VEG] as const);

// The bottom bar and displays as the student sees them.
async function readBar(page: Page, sim: FrameLocator) {
  const ids = ["spark-button", "start-button", "restart-button", "clear-all-button", "terrain-button", "fireline-button", "helitack-button"];
  const buttons: Record<string, unknown> = {};
  for (const id of ids) {
    const loc = sim.locator(`[data-testid="${id}"]`);
    const n = await loc.count();
    buttons[id] = n === 0 ? { present: false } : { present: true, disabled: await loc.first().isDisabled(), text: (await loc.first().innerText()).trim() };
  }
  const count = (sel: string) => sim.locator(sel).count();
  const displays = {
    fireIntensityScale: await count('[data-testid="fire-intensity-scale"]'),
    fireIntensitySwatches: await count('[data-testid="fire-intensity-scale-swatch"]'),
    graphTab: await count('[data-testid="right-panel-tab"]'),
    vegetationKeySwitch: await count('[data-testid="vegetation-key-switch"]'),
    speedControl: await count('[data-testid="speed-control"]'),
    speedMarks: await sim.locator('[data-testid="speed-control"] .MuiSlider-markLabel').allTextContents(),
    zoneInfo: await sim.locator('[data-testid="zone-info"]').allInnerTexts(),
    windMeter: await sim.locator('[data-testid="wind-meter-label"]').allInnerTexts(),
  };
  void page;
  return { buttons, displays };
}

// ---- The student's hands -----------------------------------------------------------

async function boot(page: Page, pageId: string) {
  await page.goto(`/?page=${pageId}`, { waitUntil: "commit" });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready?.(), undefined, { timeout: LOAD_MS, polling: 1000 });
  await page.mouse.move(5, 5);
  return sim;
}

// Horizontal MUI slider (the speed control): click the rail under the mark.
async function slideH(page: Page, root: Locator, label: string): Promise<void> {
  const mark = (await root.locator(".MuiSlider-markLabel").filter({ hasText: new RegExp(`^${label.replace(".", "\\.")}$`) }).first().boundingBox())!;
  const rail = (await root.locator(".MuiSlider-rail").first().boundingBox())!;
  await page.mouse.click(mark.x + mark.width / 2, rail.y + rail.height / 2);
}
// Vertical MUI slider (vegetation, drought): click the rail beside the mark.
async function slideV(page: Page, root: Locator, label: string): Promise<void> {
  const mark = (await root.locator(".MuiSlider-markLabel").filter({ hasText: new RegExp(`^${label}$`) }).first().boundingBox())!;
  const rail = (await root.locator(".MuiSlider-rail").first().boundingBox())!;
  await page.mouse.click(rail.x + rail.width / 2, mark.y + mark.height / 2);
}
async function setSpeed(page: Page, sim: FrameLocator, label: "0.5x" | "1x" | "2x"): Promise<void> {
  await slideH(page, sim.locator('[data-testid="speed-control"]'), label);
  await expect.poll(async () => (await readModel(page)).speedLabel, { timeout: 10_000 }).toBe(label);
}

async function placeSpark(page: Page, sim: FrameLocator, cell: Cell): Promise<Pt[]> {
  const before = (await sparksNow(page)).length;
  await sim.locator('[data-testid="spark-button"]').click();
  await expect(sim.locator('[data-testid="spark-button"]')).toBeDisabled();
  const at = await project(page, cell);
  // The pointer rests on the cell first, as a student's does (tools/e2e/pointer.ts):
  // natively a click straight after spark mode placed no spark (3d5c92d; this probe
  // failed so on 2026-12-05, run gfc1b; docs/completion/E2E-GATE-2026-12-05.md).
  await clickAsStudent(page, at.x, at.y);
  await expect.poll(async () => (await sparksNow(page)).length, { timeout: 10_000 }).toBe(before + 1);
  await page.mouse.move(5, 5);
  return sparksNow(page);
}

// The spark marker is a camera-facing sprite (upstream Marker: 0.06 view
// units square, its foot at the spark, ftToViewUnit = 1/modelWidth). Its
// screen height in CSS pixels, from the camera's own matrices (a pure read).
const markerHeightPx = (page: Page, at: Pt): Promise<number> =>
  simFrame(page).evaluate(({ x, y }) => {
    const w = window as any;
    const s = w.sim;
    const cam = w.hazbotCamera;
    const I = 1 / s.config.modelWidth;
    const cs = s.config.cellSize;
    const cell = s.cells[Math.floor(y / cs) * s.gridWidth + Math.floor(x / cs)];
    const p0: [number, number, number] = [x * I, y * I, cell.elevation * I];
    const mw = cam.matrixWorld.elements;
    const up: [number, number, number] = [mw[4], mw[5], mw[6]];
    const n = Math.hypot(up[0], up[1], up[2]);
    const p1: [number, number, number] = [p0[0] + (0.06 * up[0]) / n, p0[1] + (0.06 * up[1]) / n, p0[2] + (0.06 * up[2]) / n];
    const mul = (m: ArrayLike<number>, v: number[]) => [0, 1, 2, 3].map((r) => m[r]! * v[0]! + m[4 + r]! * v[1]! + m[8 + r]! * v[2]! + m[12 + r]! * v[3]!);
    const canvas = document.querySelector('canvas[data-engine^="three.js"]') as HTMLCanvasElement;
    const ch = canvas.getBoundingClientRect().height;
    const sy = (v: number[]) => {
      const c = mul(cam.projectionMatrix.elements, mul(cam.matrixWorldInverse.elements, [...v, 1]));
      return ((1 - c[1]! / c[3]!) / 2) * ch;
    };
    return sy(p0) - sy(p1);
  }, at);

// Drag a spark marker with the mouse, as a student would. The marker is a
// sprite whose foot is at the spark, so the press is tried at the foot and at
// a few heights above it (screen pixels); each try re-projects (a missed press
// on the map may turn the camera). Returns every attempt.
const DRAG_DY = [6, 14, 24, 36, 50];
async function dragSpark(page: Page, from: Pt, toCell: Cell, dys: readonly number[] = DRAG_DY) {
  const attempts: unknown[] = [];
  const before = await sparksNow(page);
  // Presses at a quarter, half and three quarters of the marker's height, then the fixed list.
  const hpx = await markerHeightPx(page, from).catch(() => null);
  const tries = hpx && hpx > 0 ? [hpx * 0.5, hpx * 0.25, hpx * 0.75, ...dys] : [...dys];
  for (const dy of tries) {
    const fromCell = { x: Math.floor(from.x / CELL_FT), y: Math.floor(from.y / CELL_FT) };
    const a = await project(page, fromCell);
    const b = await project(page, toCell);
    // What the page has on top at the press point (the frame, or something of ours over it).
    const top = await page.evaluate(({ x, y }) => {
      const e = document.elementFromPoint(x, y);
      return e ? `${e.tagName.toLowerCase()}${e.getAttribute("data-testid") ? `[data-testid=${e.getAttribute("data-testid")}]` : ""}.${String(e.className).slice(0, 40)}` : null;
    }, { x: a.x, y: a.y - dy });
    await page.mouse.move(a.x, a.y - dy);
    await page.mouse.down();
    await page.mouse.move(a.x + (b.x - a.x) * 0.3, a.y - dy + (b.y - a.y) * 0.3, { steps: 6 });
    await page.mouse.move(b.x, b.y - dy, { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(400);
    const after = await sparksNow(page);
    const moved = after.map((p, i) => (before[i] && (p.x !== before[i]!.x || p.y !== before[i]!.y) ? i : -1)).filter((i) => i >= 0);
    attempts.push({ dy, top, pressAt: { x: a.x, y: a.y - dy }, releaseAt: { x: b.x, y: b.y - dy }, fromVisible: a.visible, moved, after });
    if (moved.length > 0) return { moved: true, dy, markerHeightPx: hpx, before, after, attempts };
  }
  await page.mouse.move(5, 5);
  return { moved: false, dy: null, markerHeightPx: hpx, before, after: await sparksNow(page), attempts };
}

async function start(page: Page, sim: FrameLocator): Promise<void> {
  await sim.locator('[data-testid="start-button"]').click();
  await expect.poll(async () => (await flags(page)).running, { timeout: 30_000 }).toBe(true);
}
async function waitEnd(page: Page): Promise<number> {
  const t0 = Date.now();
  await expect.poll(async () => (await flags(page)).ended, { timeout: RUN_MS, intervals: [2000] }).toBe(true);
  return Date.now() - t0;
}
async function lastEnd(page: Page) {
  const ends = (await events(page)).filter((e) => e.name === "SimulationEnded");
  return ends.at(-1)?.data ?? null;
}
async function restart(page: Page, sim: FrameLocator): Promise<void> {
  await sim.locator('[data-testid="restart-button"]').click();
  await expect.poll(async () => (await flags(page)).started, { timeout: 15_000 }).toBe(false);
}
async function clearAll(page: Page, sim: FrameLocator): Promise<void> {
  await sim.locator('[data-testid="clear-all-button"]').click();
  await expect.poll(async () => (await flags(page)).started, { timeout: 15_000 }).toBe(false);
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready?.(), undefined, { timeout: 120_000 });
}

// The fire line, as the student draws it: the Fireline button (which pauses a
// running run), a press at one end, a press at the other; then Start resumes
// and the line is built.
async function drawFireLine(page: Page, sim: FrameLocator, a: Cell, b: Cell) {
  const n0 = (await events(page)).length;
  await sim.locator('[data-testid="fireline-button"]').click();
  await expect.poll(async () => (await flags(page)).running, { timeout: 10_000 }).toBe(false);
  const pa = await project(page, a);
  const pb = await project(page, b);
  // Each press rests the pointer first, as a student's does (tools/e2e/pointer.ts);
  // natively a press straight after the Fireline button drew no line (2026-12-05,
  // run gfc1b; docs/completion/E2E-GATE-2026-12-05.md), as for spark clicks (3d5c92d).
  await clickAsStudent(page, pa.x, pa.y);
  await page.mouse.move((pa.x + pb.x) / 2, (pa.y + pb.y) / 2, { steps: 5 });
  await page.mouse.move(pb.x, pb.y, { steps: 5 });
  await clickAsStudent(page, pb.x, pb.y);
  await expect
    .poll(async () => (await events(page)).slice(n0).some((e) => e.name === "FireLineAdded"), { timeout: 10_000 })
    .toBe(true);
  await page.mouse.move(5, 5);
  const added = (await events(page)).slice(n0).filter((e) => e.name === "FireLineAdded").at(-1)?.data ?? null;
  const timeAtDraw = (await flags(page)).time;
  await start(page, sim);
  await expect.poll(async () => (await readCells(page)).line.length, { timeout: 10_000 }).toBeGreaterThan(0);
  const built = await readCells(page);
  return {
    a, b, pressA: pa, pressB: pb, added, timeAtDraw,
    builtAt: built.time,
    lineCells: built.line.length,
    lineCellsAlreadyBurnedAtBuild: built.line.filter((c) => c.burned).length,
  };
}

// A radio is a hidden input inside its label: the student clicks the label.
const pick = (radio: Locator): Promise<void> => radio.locator("xpath=ancestor::label[1]").click();
const attempt = async <T>(f: () => Promise<T>): Promise<T | { error: string }> => {
  try {
    return await f();
  } catch (e) {
    return { error: String(e).slice(0, 600) };
  }
};

// Setup, as the student uses it: zone tabs, the vegetation and drought
// sliders, Next to the wind panel, OK!.
async function setupZones(page: Page, sim: FrameLocator, wanted: { zone: number; vegetation?: string; drought?: string }[], wind?: "low" | "high") {
  await sim.locator('[data-testid="terrain-button"]').click();
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toBeVisible();
  for (const w of wanted) {
    await pick(sim.locator('[data-testid="zone-option"]').nth(w.zone));
    if (w.vegetation) await slideV(page, sim.locator('[data-testid="vegetation-slider"]'), w.vegetation);
    if (w.drought) await slideV(page, sim.locator('[data-testid="drought-slider"]'), w.drought);
  }
  await sim.locator('[data-testid="terrain-next"]').click();
  await expect(sim.locator('[data-testid="terrain-wind"]')).toBeVisible();
  if (wind) {
    // The wind speed slider pressed at the low or high end of its rail.
    const rail = (await sim.locator('[data-testid="wind-speed-slider"] .MuiSlider-rail').first().boundingBox())!;
    await page.mouse.click(wind === "low" ? rail.x + 1 : rail.x + rail.width - 1, rail.y + rail.height / 2);
  }
  await sim.getByRole("button", { name: "OK!" }).click();
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toHaveCount(0);
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready?.(), undefined, { timeout: 120_000 });
  return (await readModel(page)).zones;
}

// What Setup offers on this page, read and then cancelled (Cancel discards).
async function readSetupOffers(page: Page, sim: FrameLocator, zonesCount: number) {
  await sim.locator('[data-testid="terrain-button"]').click();
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toBeVisible();
  const zones: unknown[] = [];
  const labels = (sel: string) => sim.locator(`${sel} .MuiSlider-markLabel`).allTextContents();
  const disabled = (sel: string) =>
    sim.locator(sel).first().evaluate((el) => el.className.includes("Mui-disabled") || el.querySelector("input")?.disabled === true);
  for (let z = 0; z < zonesCount; z++) {
    await pick(sim.locator('[data-testid="zone-option"]').nth(z));
    await page.waitForTimeout(150);
    const terrainSelector = await sim.locator('[data-testid="terrain-type-selector"]').count();
    const entry: Record<string, unknown> = {
      zone: z + 1,
      vegetation: await labels('[data-testid="vegetation-slider"]'),
      drought: await labels('[data-testid="drought-slider"]'),
      droughtDisabled: await disabled('[data-testid="drought-slider"]'),
      terrainSelector: terrainSelector > 0,
      terrainLabels: await sim.locator(".MuiFormControlLabel-root").allInnerTexts().catch(() => []),
    };
    // Where terrain can be changed: the vegetation offered under each terrain.
    if (terrainSelector > 0) {
      const byTerrain: Record<string, string[]> = {};
      const radios = sim.locator('[data-testid="terrain-type-selector"] input[type="radio"]');
      const n = await radios.count();
      for (let k = 0; k < n; k++) {
        await pick(radios.nth(k));
        await page.waitForTimeout(150);
        byTerrain[["Plains", "Hills", "Mountains"][k] ?? String(k)] = await labels('[data-testid="vegetation-slider"]');
      }
      entry.vegetationByTerrain = byTerrain;
    }
    zones.push(entry);
  }
  await sim.locator('[data-testid="terrain-next"]').click();
  await expect(sim.locator('[data-testid="terrain-wind"]')).toBeVisible();
  const wind = await sim.locator('[data-testid="wind-speed-slider"]').evaluate((el) => {
    const input = el.querySelector('input[type="range"]') as HTMLInputElement | null;
    const thumb = el.querySelector('[role="slider"]');
    return {
      min: input?.min ?? thumb?.getAttribute("aria-valuemin") ?? null,
      max: input?.max ?? thumb?.getAttribute("aria-valuemax") ?? null,
      step: input?.step ?? null,
      value: input?.value ?? thumb?.getAttribute("aria-valuenow") ?? null,
      marks: Array.from(el.querySelectorAll(".MuiSlider-markLabel"), (m) => m.textContent),
    };
  });
  const windText = await sim.locator('[data-testid="terrain-wind"]').innerText();
  await sim.locator('[data-testid="terrain-cancel"]').click();
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toHaveCount(0);
  return { zones, wind, windText: windText.replace(/\s+/g, " ").trim() };
}

const cellOf = (p: Pt): Cell => ({ x: Math.floor(p.x / CELL_FT), y: Math.floor(p.y / CELL_FT) });
const strip = <T extends { state: string }>(c: T): Omit<T, "state"> => {
  const { state: _s, ...rest } = c;
  return rest;
};
// Line-cell cross-tab: burned or not, by the highest neighbour burn index.
function lineTable(line: { burned: boolean; nbMaxBI: number }[]) {
  const t: Record<string, { cells: number; burned: number }> = {};
  for (const c of line) {
    const k = ["none", "Low", "Medium", "High"][c.nbMaxBI + 1]!;
    const r = (t[k] ??= { cells: 0, burned: 0 });
    r.cells++;
    if (c.burned) r.burned++;
  }
  return t;
}
// Burned cells beyond a north-south line (x greater than its column), within its rows.
function beyond(state: string, W: number, col: number, y0: number, y1: number): number {
  let n = 0;
  for (let y = y0; y <= y1; y++) for (let x = col + 1; x < W; x++) if (state[y * W + x] !== "0") n++;
  return n;
}
// Burned cells beyond an east-west line (y greater than its row), within its columns.
function beyondRow(state: string, W: number, row: number, x0: number, x1: number, H: number): number {
  let n = 0;
  for (let y = row + 1; y < H; y++) for (let x = x0; x <= x1; x++) if (state[y * W + x] !== "0") n++;
  return n;
}
function compareStates(a: string, b: string) {
  let both = 0, onlyA = 0, onlyB = 0;
  for (let i = 0; i < a.length; i++) {
    const x = a[i] !== "0";
    const y = b[i] !== "0";
    if (x && y) both++;
    else if (x) onlyA++;
    else if (y) onlyB++;
  }
  return { both, onlyA, onlyB, identical: a === b, jaccard: both + onlyA + onlyB === 0 ? 1 : both / (both + onlyA + onlyB) };
}
const summariseOutcome = (end: any) =>
  end
    ? {
        reason: end.reason,
        durationHours: end.outcome?.durationHours ?? null,
        zones: (end.outcome?.zones ?? []).map((z: any) => ({ zone: z.zoneIndex, burnPercentage: z.burnPercentage, burnedAcres: z.burnedAcres, maxBurnRate: z.maxBurnRate, timeOfMaxBurnRate: z.timeOfMaxBurnRate })),
        towns: (end.outcome?.towns ?? []).map((t: any) => ({ name: t.name, burned: t.burned })),
      }
    : null;

// =====================================================================================

test("G5b pages: what each of the eleven pages offers; preset sparks dragged before Start", async ({ page }, info) => {
  test.setTimeout(11 * 2 * LOAD_MS);
  out(info);
  const all: Record<string, unknown> = {};
  // HAZBOT_G5B_PAGES=a2p3,a4p1 limits the pages (for developing the probe only).
  const only = process.env.HAZBOT_G5B_PAGES?.split(",");
  const pages = PAGES.filter((p) => !only || only.includes(p));
  for (const id of pages) {
    const t0 = Date.now();
    const sim = await boot(page, id);
    const entry: Record<string, unknown> = { env: env(), loadMs: Date.now() - t0 };
    entry.iframeSrc = await page.locator(SIM).getAttribute("src");
    const model = await readModel(page);
    entry.model = model;
    entry.bar = await readBar(page, sim);
    entry.setup = await attempt(() => readSetupOffers(page, sim, model.zonesCount));
    if (await sim.locator('[data-testid="terrain-panel-container"]').count()) await attempt(() => sim.locator('[data-testid="terrain-cancel"]').click());
    entry.cellsAtLoad = strip(await readCells(page));
    if (PRESET_SPARK_PAGES.has(id)) {
      // Drag the (coincident) preset sparks' top marker ten cells east, before Start.
      const s0 = model.sparks[0]!;
      const c0 = cellOf(s0);
      const drag = await attempt(() => dragSpark(page, s0, { x: c0.x + 10, y: c0.y }));
      entry.presetSparkDrag = drag;
      entry.eventsAfterDrag = (await events(page)).map((e) => e.name).slice(-10);
    }
    if (id === "a2p3") {
      // A spark the student placed, then dragged, before Start.
      const placed = await placeSpark(page, sim, { x: 60, y: 80 });
      entry.placedSpark = placed;
      entry.placedSparkDrag = await attempt(() => dragSpark(page, placed.at(-1)!, { x: 70, y: 80 }));
      entry.sparkButtonAfterOne = await sim.locator('[data-testid="spark-button"]').isDisabled();
      // A second spark placed on the first one's cell (coincident, as the preset sparks are), then dragged.
      const first = (await sparksNow(page))[0]!;
      const both = await placeSpark(page, sim, cellOf(first));
      entry.coincidentSparks = both;
      entry.coincidentDrag = await attempt(() => dragSpark(page, both[1]!, { x: cellOf(first).x, y: cellOf(first).y + 10 }));
      entry.sparkButtonAfterTwo = await sim.locator('[data-testid="spark-button"]').isDisabled();
    }
    all[id] = entry;
    save(`pages-${id}.json`, entry);
  }
  // The probe's bar: every page was read.
  expect(Object.keys(all)).toEqual(pages);
  for (const id of pages.filter((p) => PRESET_SPARK_PAGES.has(p))) expect((all[id] as any).presetSparkDrag).toBeTruthy();
});

test("G5b a4p1: repeats unchanged by Restart and by Clear All; sparks while paused, at the end, after Restart", async ({ page }, info) => {
  test.setTimeout(LOAD_MS + 10 * RUN_MS);
  out(info);
  const sim = await boot(page, "a4p1");
  const setup = await readModel(page);
  const runs: any[] = [];
  const states: string[] = [];
  const checks: Record<string, unknown> = { env: env(), setup };

  for (let r = 1; r <= 8; r++) {
    if (r >= 2 && r <= 5) await restart(page, sim);
    if (r >= 6) await clearAll(page, sim);
    const before = await readModel(page);
    const cellsBefore = await readCells(page);
    if (r === 2) {
      // After Restart: does the burned area of run 1 remain? Can a spark be added?
      checks.afterRestart = {
        zones: cellsBefore.zones,
        burnedCells: cellsBefore.state.split("").filter((c) => c !== "0").length,
        sparkButtonDisabled: await sim.locator('[data-testid="spark-button"]').isDisabled(),
        sparks: before.sparks,
        remainingSparks: before.remainingSparks,
      };
    }
    if (r === 1) {
      // Start at 1x, pause with the Start/Stop button, then look.
      await start(page, sim);
      await page.waitForTimeout(1500);
      await sim.locator('[data-testid="start-button"]').click();
      await expect.poll(async () => (await flags(page)).running, { timeout: 10_000 }).toBe(false);
      const paused = await flags(page);
      checks.whilePaused = {
        flags: paused,
        sparkButtonDisabled: await sim.locator('[data-testid="spark-button"]').isDisabled(),
        drag: await dragSpark(page, before.sparks[0]!, { x: cellOf(before.sparks[0]!).x + 10, y: cellOf(before.sparks[0]!).y }, [6, 14, 24]),
        burnedSoFar: (await readCells(page)).state.split("").filter((c) => c !== "0").length,
      };
      await setSpeed(page, sim, "2x");
      await start(page, sim);
    } else {
      await setSpeed(page, sim, "2x");
      await start(page, sim);
    }
    const ms = await waitEnd(page);
    const end = await lastEnd(page);
    const cells = await readCells(page);
    states.push(cells.state);
    runs.push({ run: r, via: r === 1 ? "load" : r <= 5 ? "Restart" : "Clear All", realMs: ms, speed: (await flags(page)).speed, setupAtStart: { zones: before.zones, wind: before.wind, sparks: before.sparks }, islandsAtStart: cellsBefore.islands, outcome: summariseOutcome(end), cells: strip(cells) });
    if (r === 1) {
      // At the natural end, before anything else: a spark in the burned area?
      const burnedSpark = await dragSpark(page, before.sparks[0]!, { x: cellOf(before.sparks[0]!).x + 4, y: cellOf(before.sparks[0]!).y }, [6, 14, 24]);
      checks.atEnd = {
        flags: await flags(page),
        sparkButtonDisabled: await sim.locator('[data-testid="spark-button"]').isDisabled(),
        startButtonDisabled: await sim.locator('[data-testid="start-button"]').isDisabled(),
        terrainButtonDisabled: await sim.locator('[data-testid="terrain-button"]').isDisabled(),
        drag: burnedSpark,
        burnedCells: cells.state.split("").filter((c) => c !== "0").length,
      };
    }
    save("a4p1-runs.json", { checks, runs });
  }
  // After Restart (the last run's end), drag a spark: is it movable again?
  await restart(page, sim);
  const s = (await readModel(page)).sparks;
  checks.dragAfterRestart = await dragSpark(page, s[0]!, { x: cellOf(s[0]!).x + 10, y: cellOf(s[0]!).y });
  const pairs: unknown[] = [];
  for (let i = 0; i < states.length; i++) for (let j = i + 1; j < states.length; j++) pairs.push({ a: i + 1, b: j + 1, ...compareStates(states[i]!, states[j]!) });
  save("a4p1-runs.json", { checks, runs, pairs });
  expect(runs).toHaveLength(8);
  for (const r of runs) expect(r.outcome?.reason).toBe("ByItself");
});

test("G5b a3p5: Forest against Forest with Suppression: survivors and burn index, two runs", async ({ page }, info) => {
  test.setTimeout(LOAD_MS + 3 * RUN_MS);
  out(info);
  const sim = await boot(page, "a3p5");
  const zones = await setupZones(page, sim, [{ zone: 0, vegetation: "Forest" }, { zone: 1, vegetation: "Forest with Suppression" }]);
  const sparks = [await placeSpark(page, sim, { x: 60, y: 80 }), await placeSpark(page, sim, { x: 180, y: 80 })].at(-1);
  const runs: any[] = [];
  for (let r = 1; r <= 2; r++) {
    if (r === 2) await restart(page, sim);
    await setSpeed(page, sim, "2x");
    await start(page, sim);
    const ms = await waitEnd(page);
    runs.push({ run: r, realMs: ms, outcome: summariseOutcome(await lastEnd(page)), cells: strip(await readCells(page)) });
    if (r === 1) await page.screenshot({ path: join(OUT, "a3p5-run1-end.png") });
    save("a3p5-runs.json", { env: env(), zones, sparks, runs });
  }
  expect(zones.map((z: { vegetation: string }) => z.vegetation)).toEqual(["Forest", "Forest With Suppression"]);
  expect(runs).toHaveLength(2);
});

test("G5b a3p4: the burn index each zone reaches at the page's start", async ({ page }, info) => {
  test.setTimeout(LOAD_MS + 2 * RUN_MS);
  out(info);
  const sim = await boot(page, "a3p4");
  const setup = await readModel(page);
  await placeSpark(page, sim, { x: 40, y: 80 });
  await placeSpark(page, sim, { x: 120, y: 80 });
  const sparks = await placeSpark(page, sim, { x: 200, y: 80 });
  await setSpeed(page, sim, "2x");
  await start(page, sim);
  const ms = await waitEnd(page);
  const run = { realMs: ms, outcome: summariseOutcome(await lastEnd(page)), cells: strip(await readCells(page)) };
  await page.screenshot({ path: join(OUT, "a3p4-end.png") });
  save("a3p4-run.json", { env: env(), setup: { zones: setup.zones, wind: setup.wind }, sparks, run });
  expect(run.outcome?.reason).toBe("ByItself");
});

test("G5b a4p6: fire lines in Forest, Shrub and Forest with Suppression against the burn index", async ({ page }, info) => {
  test.setTimeout(LOAD_MS + 7 * RUN_MS);
  out(info);
  const sim = await boot(page, "a4p6");
  const setup = await readModel(page);
  const spark = cellOf(setup.sparks[0]!);
  const result: Record<string, any> = { env: env(), setup: { zones: setup.zones, wind: setup.wind, sparks: setup.sparks, sparkCell: spark } };
  const save6 = () => save("a4p6-firelines.json", result);
  // North-south lines (the wind blows toward the east, 85 degrees).
  const Y0 = spark.y - 14;
  const Y1 = spark.y + 14;
  const FOREST_COL = spark.x + 3;

  async function run(label: string, line: { col: number } | null, before?: () => Promise<unknown>) {
    const pre = before ? await before() : null;
    const m = await readModel(page);
    await setSpeed(page, sim, "0.5x");
    await start(page, sim);
    let drawn = null;
    if (line) drawn = await drawFireLine(page, sim, { x: line.col, y: Y0 }, { x: line.col, y: Y1 });
    await setSpeed(page, sim, "2x");
    const ms = await waitEnd(page);
    const cells = await readCells(page);
    const entry = {
      label, pre, realMs: ms, zones: m.zones, sparks: m.sparks, drawn,
      outcome: summariseOutcome(await lastEnd(page)),
      lineTable: lineTable(cells.line),
      burnedBeyond: line ? beyond(cells.state, cells.W, line.col, Y0, Y1) : null,
      cells: strip(cells),
    };
    result[label] = entry;
    save6();
    return cells;
  }

  const base = await run("A-baseline", null);
  result["A-baseline"].burnedBeyondForestCol = beyond(base.state, base.W, FOREST_COL, Y0, Y1);
  await restart(page, sim);
  await run("C-line-in-forest", { col: FOREST_COL });
  await restart(page, sim);
  // One preset spark dragged into the Foothills Shrub zone (zone 2), the line east of it.
  const SHRUB_SPARK: Cell = { x: 95, y: spark.y };
  const SHRUB_COL = 105;
  // If the spark cannot be dragged, the preset sparks stay and the line is still in zone 2.
  await run("B-line-in-shrub", { col: SHRUB_COL }, async () => ({
    drag: await dragSpark(page, (await readModel(page)).sparks[0]!, SHRUB_SPARK),
    baselineBurnedBeyondShrubCol: beyond(base.state, base.W, SHRUB_COL, Y0, Y1),
  }));
  await restart(page, sim);
  await run("D-line-in-forest-with-suppression", { col: FOREST_COL }, async () => ({
    zones: await setupZones(page, sim, [{ zone: 0, vegetation: "Forest with Suppression" }]),
  }));
  // The same Shrub place with the wind at 0 (Setup's wind slider pressed at
  // its low end): zone 1 back to Forest, the dragged spark (if any) kept.
  await restart(page, sim);
  const sparkNow = cellOf((await readModel(page)).sparks[0]!);
  const CALM_COL = sparkNow.x + 3;
  await run("E-line-in-shrub-calm", { col: CALM_COL }, async () => ({
    zones: await setupZones(page, sim, [{ zone: 0, vegetation: "Forest" }], "low"),
    wind: (await readModel(page)).wind,
    lineCol: CALM_COL,
  }));
  save6();
  for (const k of ["A-baseline", "C-line-in-forest", "B-line-in-shrub", "D-line-in-forest-with-suppression", "E-line-in-shrub-calm"]) {
    expect(result[k]?.outcome?.reason, k).toBe("ByItself");
  }
});

test("G5b a5p5: ST-W-037's own test: a fire line at 0 mph, then at 30 mph with Severe Drought", async ({ page }, info) => {
  test.setTimeout(LOAD_MS + 3 * RUN_MS);
  out(info);
  const sim = await boot(page, "a5p5");
  const setup = await readModel(page);
  const SPARK: Cell = { x: 120, y: 80 };
  // The page's wind comes from 165 degrees and pushes the fire north (+y):
  // an east-west line three cells north of the spark, 28 cells (14,000 ft) long.
  const ROW = SPARK.y + 3;
  const X0 = SPARK.x - 14;
  const X1 = SPARK.x + 14;
  const result: Record<string, any> = { env: env(), setup: { zones: setup.zones, wind: setup.wind }, spark: SPARK, line: { row: ROW, x0: X0, x1: X1 } };
  const runs: [string, () => Promise<unknown>][] = [
    ["calm", async () => setupZones(page, sim, [], "low")],
    ["30mph-severe", async () => setupZones(page, sim, [0, 1, 2].map((zone) => ({ zone, drought: "Severe Drought" })), "high")],
  ];
  for (const [label, prepare] of runs) {
    if (label !== "calm") await restart(page, sim);
    const zones = await prepare();
    if ((await sparksNow(page)).length === 0) await placeSpark(page, sim, SPARK);
    const m = await readModel(page);
    await setSpeed(page, sim, "0.5x");
    await start(page, sim);
    const drawn = await drawFireLine(page, sim, { x: X0, y: ROW }, { x: X1, y: ROW });
    await setSpeed(page, sim, "2x");
    const ms = await waitEnd(page);
    const cells = await readCells(page);
    result[label] = {
      realMs: ms, zones, wind: m.wind, sparks: m.sparks, drawn,
      outcome: summariseOutcome(await lastEnd(page)),
      lineTable: lineTable(cells.line),
      burnedBeyond: beyondRow(cells.state, cells.W, ROW, X0, X1, cells.H),
      cells: strip(cells),
    };
    save("a5p5-firelines.json", result);
  }
  expect(result.calm?.wind?.mph).toBe(0);
  expect(result["30mph-severe"]?.wind?.mph).toBe(30);
  for (const k of ["calm", "30mph-severe"]) expect(result[k]?.outcome?.reason, k).toBe("ByItself");
});
