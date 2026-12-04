// Plan 012, unit G7b (a probe, not product code): when does the rain start and
// stop in the flood simulation, and how much flooded area remains after it
// stops? Owner ruling 5 (docs/completion/012-G10b.md): a short probe so that
// EXP-F-saw-flood-after-rain can later be read from the recorded time course.
//
// The spec plays the student: it moves the simulation's own Amount of Rain
// slider and Storm Duration menu, presses Start, waits for the natural end and
// presses Restart. Every READ is a pure read of the flood frame's own objects:
//   - `stores.simulation.weather` (a getter in the bundle: "partlyCloudy" before
//     config.rainStartDay, "<amount>Rain" while timeInDays < rainStartDay +
//     rainDurationInDays, then "sunny");
//   - `stores.simulation.engine.waterSaturationIncrement` (what the physics is
//     fed each step; set in tick() from `currentRiverWaterIncrement`);
//   - `stores.simulation.time` / `timeInHours`;
//   - the on-screen time display's class (TimeDisplay renders
//     `className = timeDisplay + styles[weather]`) and its text;
//   - `stores.floodAreaDataset.points` (the flooded-area series, F6).
// The sampler is a requestAnimationFrame loop in the flood frame that keeps a
// row whenever (timeInHours, weather, increment, display class) changes, and
// the largest jump in model time between two consecutive frames (resolution).
// It calls no method that changes anything.
//
// Runs: a5p4 (offers Short, Medium, Long, Very Long and four rain amounts):
// Heavy x Short/Medium/Long/Very Long, then Light x Long (second amount).
// a1p7 (a second page): Heavy x Long, the run F6/F7 measured (repetition).
// Output: one JSON per run in docs/completion/012-G7b-data/ (override with
// HAZBOT_G7B_OUT). HAZBOT_G7B_ONLY=a5p4|a1p7 runs one test.
import { mkdirSync, writeFileSync } from "node:fs";
import { loadavg } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Frame, FrameLocator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 900_000;
const RUN_MS = 2_400_000;
const REPO = fileURLToPath(new URL("../../../", import.meta.url));
const OUT = process.env.HAZBOT_G7B_OUT ?? join(REPO, "docs/completion/012-G7b-data");
const ONLY = process.env.HAZBOT_G7B_ONLY ?? "";

const save = (name: string, value: unknown): void => {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, name), JSON.stringify(value, null, 1) + "\n");
};
const loadAvg = (): string => loadavg()[0]!.toFixed(2);

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const floodFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FRAME_PATH));
  if (!frame) throw new Error("flood frame not found");
  return frame;
};
const count = async (page: Page, pred: (e: any) => boolean): Promise<number> => (await record(page)).filter(pred).length;
const isEnd = (e: any) => e.kind === "student-event" && e.name === "SimulationEnded" && e.data?.reason === "ByItself";
const isStart = (e: any) => e.name === "SimulationStarted";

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

// As the student: the slider's mark label's x, on the slider's rail (S3, F6).
async function slideTo(page: Page, sim: FrameLocator, testId: string, label: string): Promise<void> {
  const root = sim.locator(`[data-testid="${testId}"]`);
  const mark = (await root.locator(".MuiSlider-markLabel").filter({ hasText: new RegExp(`^${label}$`) }).first().boundingBox())!;
  const rail = (await root.locator(".MuiSlider-rail").boundingBox())!;
  await page.mouse.click(mark.x + mark.width / 2, rail.y + rail.height / 2);
}

// ---- The sampler (pure reads in the flood frame) ------------------------------------

async function installSampler(page: Page): Promise<void> {
  await floodFrame(page).evaluate(() => {
    const w = window as any;
    if (w.__g7b) return;
    const st = { rows: [] as any[], frames: 0, maxTimeJump: 0, backwards: 0, lastTime: null as number | null, lastKey: "", error: null as string | null };
    w.__g7b = st;
    const loop = () => {
      try {
        const sim = w.stores?.simulation;
        if (sim) {
          st.frames++;
          const time = sim.time as number;
          if (st.lastTime !== null) {
            const d = time - st.lastTime;
            if (d < 0) st.backwards++;
            else if (d > st.maxTimeJump) st.maxTimeJump = d;
          }
          st.lastTime = time;
          const el = document.querySelector('[class*="timeDisplay"]') as HTMLElement | null;
          const row = {
            time,
            timeInHours: sim.timeInHours as number,
            weather: sim.weather as string,
            inc: (sim.engine?.waterSaturationIncrement ?? null) as number | null,
            started: !!sim.simulationStarted,
            running: !!sim.simulationRunning,
            displayClass: el?.className ?? null,
            displayText: el?.innerText.replace(/\s+/g, " ").trim() ?? null,
          };
          const key = `${row.timeInHours}|${row.weather}|${row.inc}|${row.displayClass}|${row.started}`;
          if (key !== st.lastKey) {
            st.lastKey = key;
            st.rows.push({ ...row, at: performance.now() });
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
const resetSampler = (page: Page) =>
  floodFrame(page).evaluate(() => {
    const st = (window as any).__g7b;
    st.rows = [];
    st.frames = 0;
    st.maxTimeJump = 0;
    st.backwards = 0;
    st.lastTime = null;
    st.lastKey = "";
  });
const readSampler = (page: Page) => floodFrame(page).evaluate(() => JSON.parse(JSON.stringify((window as any).__g7b)));
const readRunState = (page: Page) =>
  floodFrame(page).evaluate(() => {
    const s = (window as any).stores;
    const sim = s.simulation;
    const c = sim.config;
    return {
      area: Array.from(s.floodAreaDataset.points ?? [], (p: any) => (p == null ? null : { x: p.x, y: p.y })),
      config: {
        rainStartDay: c.rainStartDay,
        simulationLength: c.simulationLength,
        modelTimeToHours: c.modelTimeToHours,
        timeStep: c.timeStep,
        speedMult: c.speedMult,
        rainStrength: c.rainStrength,
        preset: c.preset,
      },
      rainIntensity: sim.rainIntensity,
      rainDurationInDays: sim.rainDurationInDays,
      timeInHours: sim.timeInHours,
      time: sim.time,
    };
  });

// ---- One run, as the student ---------------------------------------------------------

const RAINY = new Set(["lightRain", "mediumRain", "heavyRain", "extremeRain"]);

async function oneRun(page: Page, sim: FrameLocator, start: any, pageId: string, rain: string, storm: string, n: number) {
  await slideTo(page, sim, "rain-intensity", rain);
  await sim.locator('[data-testid="rain-duration-select"]').click();
  await sim.getByRole("option", { name: storm, exact: true }).click();
  await expect(sim.getByRole("option")).toHaveCount(0);
  await resetSampler(page);
  const load = loadAvg();
  const wall0 = Date.now();
  await start.click();
  await expect.poll(() => count(page, isStart), { timeout: 300_000, intervals: [1000] }).toBe(n);
  const started = (await record(page)).filter(isStart).at(-1).data;
  await expect.poll(() => count(page, isEnd), { timeout: RUN_MS, intervals: [5000] }).toBe(n);
  const wallS = Math.round((Date.now() - wall0) / 1000);
  // Let a few frames pass so the sampler sees the end state.
  await page.waitForTimeout(1000);
  const samp = await readSampler(page);
  const state = await readRunState(page);

  // Derived (node side).
  const rows: any[] = samp.rows.filter((r: any) => r.started);
  const rainRows = rows.filter((r) => RAINY.has(r.weather));
  const startHour = rainRows[0]?.timeInHours ?? null;
  const lastRainHour = rainRows.at(-1)?.timeInHours ?? null;
  const afterRain = rows.find((r) => lastRainHour !== null && r.timeInHours > lastRainHour && !RAINY.has(r.weather));
  const stopHour = afterRain?.timeInHours ?? null; // first hour that is not rainy
  const incRows = rows.filter((r) => typeof r.inc === "number" && r.inc > 0);
  const incStartHour = incRows[0]?.timeInHours ?? null;
  const incLastHour = incRows.at(-1)?.timeInHours ?? null;
  const incStop = rows.find((r) => incLastHour !== null && r.timeInHours > incLastHour && !(r.inc > 0));
  const displayRain = rows.filter((r) => typeof r.displayClass === "string" && /rain/i.test(r.displayClass));
  const displayStartHour = displayRain[0]?.timeInHours ?? null;
  const displayLast = displayRain.at(-1)?.timeInHours ?? null;
  const displayStop = rows.find((r) => displayLast !== null && r.timeInHours > displayLast && !/rain/i.test(r.displayClass ?? ""));
  const hours = [...new Set(rows.map((r) => r.timeInHours))].sort((a, b) => a - b);
  const missingHours: number[] = [];
  for (let h = hours[0] ?? 0; h <= (hours.at(-1) ?? -1); h++) if (!hours.includes(h)) missingHours.push(h);
  const weathers = [...new Set(rows.map((r) => r.weather))];
  // Rain is one contiguous block: no rainy row after the first dry row that follows rain.
  const contiguous = rows.every((r, i) => !(RAINY.has(r.weather) && rows.slice(0, i).some((q) => q.timeInHours >= (stopHour ?? Infinity))));

  const area: ({ x: number; y: number } | null)[] = state.area;
  let peak = { hour: -1, acres: -Infinity };
  area.forEach((p, i) => {
    if (p && p.y > peak.acres) peak = { hour: i, acres: p.y };
  });
  const wet = area.flatMap((p, i) => (p && p.y > 1 ? [i] : []));
  const wetAfter = stopHour === null ? [] : wet.filter((i) => i >= stopHour);
  const derived = {
    rainStartHour: startHour,
    rainStopHour: stopHour,
    rainStartDay: startHour === null ? null : startHour / 24,
    rainStopDay: stopHour === null ? null : stopHour / 24,
    rainHours: startHour === null || stopHour === null ? null : stopHour - startHour,
    engineIncPositiveFromHour: incStartHour,
    engineIncPositiveUntilHour: incStop?.timeInHours ?? null,
    displayRainFromHour: displayStartHour,
    displayRainUntilHour: displayStop?.timeInHours ?? null,
    weathersSeen: weathers,
    rainContiguous: contiguous,
    hoursSampled: hours.length,
    firstHour: hours[0] ?? null,
    lastHour: hours.at(-1) ?? null,
    missingHours,
    frames: samp.frames,
    maxModelTimeJumpBetweenFrames: samp.maxTimeJump,
    maxHoursJumpBetweenFrames: samp.maxTimeJump * state.config.modelTimeToHours,
    backwardsTimeSteps: samp.backwards,
    samplerError: samp.error ?? null,
    areaPoints: area.length,
    peakHour: peak.hour,
    peakDay: peak.hour / 24,
    peakAcres: peak.acres,
    firstFloodedHour: wet[0] ?? null,
    lastFloodedHour: wet.at(-1) ?? null,
    hoursFlooded: wet.length,
    hoursFloodedAfterRainStopped: wetAfter.length,
    peakAfterRainStopped: stopHour !== null && peak.hour >= stopHour,
  };
  const result = {
    page: pageId,
    rain,
    storm,
    runIndexOnPage: n,
    wallSeconds: wallS,
    loadAtStart: load,
    started,
    config: state.config,
    rainIntensity: state.rainIntensity,
    rainDurationInDays: state.rainDurationInDays,
    derived,
    samples: samp.rows,
    area: area.map((p) => (p ? Math.round(p.y * 1000) / 1000 : null)),
  };
  const file = `${pageId}-${rain.toLowerCase()}-${storm.toLowerCase().replace(/\s+/g, "-")}.json`;
  save(file, result);
  console.log(`G7b ${file} wall ${wallS}s load ${load} ${JSON.stringify(derived)}`);

  // Internal consistency only.
  expect(derived.samplerError).toBeNull();
  expect(derived.backwardsTimeSteps).toBe(0);
  expect(rows.every((r, i) => i === 0 || r.time >= rows[i - 1].time)).toBe(true);
  expect(startHour).not.toBeNull();
  expect(stopHour).not.toBeNull();
  expect(stopHour!).toBeGreaterThan(startHour!);
  expect(contiguous).toBe(true);
  expect(area.length).toBeGreaterThan(stopHour!);

  // Restart for the next run, as the student.
  await sim.locator('[data-testid="restart-button"]').click();
  await expect.poll(() => count(page, (e) => e.name === "SimulationRestarted"), { timeout: 60_000 }).toBe(n);
  return result;
}

test.use({ viewport: { width: 1440, height: 900 } });

test("G7b a1p7: rain start and stop, Heavy x Long (the F6/F7 run)", async ({ page }) => {
  test.skip(ONLY !== "" && ONLY !== "a1p7", "HAZBOT_G7B_ONLY");
  test.setTimeout(LOAD_MS + RUN_MS);
  const { sim, start } = await boot(page, "a1p7");
  await installSampler(page);
  await oneRun(page, sim, start, "a1p7", "Heavy", "Long", 1);
});

test("G7b a5p4: rain start and stop for each storm length (Heavy), and Light x Long", async ({ page }) => {
  test.skip(ONLY !== "" && ONLY !== "a5p4", "HAZBOT_G7B_ONLY");
  test.setTimeout(LOAD_MS + 5 * RUN_MS);
  const { sim, start } = await boot(page, "a5p4");
  await installSampler(page);
  const plan: [string, string][] = [
    ["Heavy", "Short"],
    ["Heavy", "Medium"],
    ["Heavy", "Long"],
    ["Heavy", "Very Long"],
    ["Light", "Long"],
  ];
  let n = 0;
  for (const [rain, storm] of plan) await oneRun(page, sim, start, "a5p4", rain, storm, ++n);
});
