// Plan 015, unit A2c (a probe, not product code; written, NOT run by A2c): what does a
// flood gauge's cross-section show of the water table before the land floods, and what
// does the logged outcome hold of it? ST-F-034's reveal entry
// (docs/pedagogy/store/authored/reveal-flood.json) reads the water-table line in the
// gauge cross-section, the proxy for saturation the owner accepted on 2026-12-05 (plan
// 015: "it's intended as a proxy for that"). A2c read it from the code only
// (docs/completion/015-A2c.md, "The saturation reveal condition"); this probe measures it.
//
// The spec plays the student: on a2p6 (all three starting levels, all three gauges) it
// opens the Gauge 1 tab, moves the simulation's own Starting Water Level and Amount of
// Rain sliders, picks the storm in the Storm Duration menu, presses Start, and presses
// Restart (between runs, and once mid-run to cut a flooded run as a student would).
// Every READ is a pure read of the flood frame's own objects and DOM:
//   - `stores.simulation.crossSectionState[i]` (the five cells per gauge the
//     cross-section is drawn from: centre, left and right waterSaturation and waterDepth);
//   - `stores.simulation.timeInHours`, `floodArea` and `stores.floodAreaDataset.points`;
//   - the open gauge tab's SVG: the drawn paths `left_water_line`, `center_water_line`,
//     `right_water_line`, `flood_left_water_level`, `flood_right_water_level` (their `d`
//     attribute is empty or not, and their bounding box);
//   - the Hazbot record (`__hazbot.record()`): SimulationStarted and SimulationEnded,
//     whose outcome carries baselineCrossSections and finalCrossSections.
// The sampler is a requestAnimationFrame loop in the flood frame that keeps one row per
// simulated hour. It calls no method that changes anything.
//
// Runs (a2p6, Heavy rain, Medium storm: the page's prescribed storm, PAGES.md A2P6):
//   1. High starting level, to its natural end;
//   2. Low starting level, to its natural end (the comparison the reveal entry names);
//   3. High starting level again, cut with Restart two simulated hours after the flooded
//      area first passes 1 acre (what the logged outcome holds at a cut while flooded).
// Output: one JSON per run in docs/completion/015-A2c-data/ (override with
// HAZBOT_A2C_OUT). Measurement only: the assertions check the probe's own consistency,
// never what the model shows.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Frame, FrameLocator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 900_000;
const RUN_MS = 2_400_000;
const REPO = fileURLToPath(new URL("../../../", import.meta.url));
const OUT = process.env.HAZBOT_A2C_OUT ?? join(REPO, "docs/completion/015-A2c-data");
const PAGE_ID = "a2p6";
const RAIN = "Heavy";
const STORM = "Medium";

const save = (name: string, value: unknown): void => {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, name), JSON.stringify(value, null, 1) + "\n");
};
const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const floodFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FRAME_PATH));
  if (!frame) throw new Error("flood frame not found");
  return frame;
};
const count = async (page: Page, pred: (e: any) => boolean): Promise<number> => (await record(page)).filter(pred).length;
const isStart = (e: any) => e.kind === "student-event" && e.name === "SimulationStarted";
const isEnded = (e: any) => e.kind === "student-event" && e.name === "SimulationEnded";

async function boot(page: Page) {
  await page.goto(`/?sim=flooding-model&page=${PAGE_ID}`);
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect
    .poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] })
    .toBe(true);
  await expect(start).toBeEnabled({ timeout: 300_000 });
  return { sim, start };
}

// As the student: the slider's mark label's x, on the slider's rail (as flood-rain-probe.spec.ts).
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
    if (w.__a2c) return;
    const st = { rows: [] as any[], lastHour: null as number | null, error: null as string | null };
    w.__a2c = st;
    const cell = (c: any) => (c ? { sat: c.waterSaturation, depth: c.waterDepth } : null);
    const path = (id: string) => {
      const el = document.getElementById(id) as SVGGraphicsElement | null;
      if (!el) return null;
      const d = el.getAttribute("d") || "";
      let box: { y: number; h: number } | null = null;
      try {
        const b = el.getBBox();
        box = { y: Math.round(b.y * 10) / 10, h: Math.round(b.height * 10) / 10 };
      } catch {
        box = null;
      }
      return { drawn: d.length > 0, box };
    };
    const loop = () => {
      try {
        const sim = w.stores?.simulation;
        if (sim && sim.simulationStarted) {
          const hour = sim.timeInHours as number;
          if (hour !== st.lastHour) {
            st.lastHour = hour;
            const ui = w.stores.ui;
            st.rows.push({
              hour,
              day: hour / 24,
              weather: sim.weather,
              floodAreaAcres: (sim.floodArea ?? 0) * 0.000247105,
              openTab: sim.config.tabs[ui.tabIndex] ?? null,
              gauges: (sim.crossSectionState ?? []).map((s: any) => ({
                centre: cell(s.centerCell),
                left: cell(s.leftCell),
                right: cell(s.rightCell),
                leftLevee: !!s.leftLeveeCell?.isLevee,
                rightLevee: !!s.rightLeveeCell?.isLevee,
              })),
              // The open gauge tab's drawn lines (only one gauge tab is mounted at a time).
              svg: {
                left_water_line: path("left_water_line"),
                center_water_line: path("center_water_line"),
                right_water_line: path("right_water_line"),
                flood_left_water_level: path("flood_left_water_level"),
                flood_right_water_level: path("flood_right_water_level"),
              },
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
const resetSampler = (page: Page) =>
  floodFrame(page).evaluate(() => {
    const st = (window as any).__a2c;
    st.rows = [];
    st.lastHour = null;
    st.error = null;
  });
const readSampler = (page: Page) => floodFrame(page).evaluate(() => JSON.parse(JSON.stringify((window as any).__a2c)));

// ---- Derived values (node side): when the line reached the top, when water lay on the land

function derive(rows: any[]) {
  const first = (pred: (r: any) => boolean) => rows.find(pred)?.hour ?? null;
  const out: Record<string, unknown> = {};
  for (const side of ["left", "right"] as const) {
    for (let g = 0; g < 3; g++) {
      const k = `gauge${g + 1}.${side}`;
      out[`${k}.firstHourSaturationAtLeast1`] = first((r) => (r.gauges[g]?.[side]?.sat ?? 0) >= 1);
      out[`${k}.firstHourWaterOnLand`] = first((r) => (r.gauges[g]?.[side]?.depth ?? 0) > 0);
      out[`${k}.startSaturation`] = rows[0]?.gauges[g]?.[side]?.sat ?? null;
      out[`${k}.maxSaturation`] = Math.max(...rows.map((r) => r.gauges[g]?.[side]?.sat ?? -1));
    }
  }
  out.firstHourFloodedAbove1Acre = first((r) => r.floodAreaAcres > 1);
  out.peakFloodAcres = Math.max(0, ...rows.map((r) => r.floodAreaAcres));
  out.gauge1FloodLevelDrawnFirstHour = first((r) => !!(r.svg.flood_left_water_level?.drawn || r.svg.flood_right_water_level?.drawn));
  out.hoursSampled = rows.length;
  return out;
}

// ---- One run, as the student ------------------------------------------------------------

async function oneRun(page: Page, sim: FrameLocator, start: any, level: string, n: number, cutAfterFlood: boolean) {
  await slideTo(page, sim, "starting-water-level", level);
  await slideTo(page, sim, "rain-intensity", RAIN);
  await sim.locator('[data-testid="rain-duration-select"]').click();
  await sim.getByRole("option", { name: STORM, exact: true }).click();
  await expect(sim.getByRole("option")).toHaveCount(0);
  await resetSampler(page);
  const endedBefore = await count(page, isEnded);
  await start.click();
  await expect.poll(() => count(page, isStart), { timeout: 300_000, intervals: [1000] }).toBe(n);
  const started = (await record(page)).filter(isStart).at(-1).data;
  if (cutAfterFlood) {
    // Wait until the flooded area has passed 1 acre for two simulated hours, then press Restart, as a student would.
    await expect
      .poll(async () => {
        const s = await readSampler(page);
        const i = s.rows.findIndex((r: any) => r.floodAreaAcres > 1);
        return i >= 0 && s.rows.length > i + 2;
      }, { timeout: RUN_MS, intervals: [1000] })
      .toBe(true);
    await sim.locator('[data-testid="restart-button"]').click();
  }
  await expect.poll(() => count(page, isEnded), { timeout: RUN_MS, intervals: [5000] }).toBe(endedBefore + 1);
  await page.waitForTimeout(1000);
  const samp = await readSampler(page);
  const ended = (await record(page)).filter(isEnded).at(-1).data;
  const result = {
    page: PAGE_ID,
    level,
    rain: RAIN,
    storm: STORM,
    runIndexOnPage: n,
    cut: cutAfterFlood,
    started,
    endedReason: ended?.reason ?? null,
    loggedOutcome: {
      timeInDays: ended?.outcome?.timeInDays ?? null,
      floodAreaAcres: ended?.outcome?.floodAreaAcres ?? null,
      baselineCrossSections: ended?.outcome?.baselineCrossSections ?? null,
      finalCrossSections: ended?.outcome?.finalCrossSections ?? null,
    },
    derived: derive(samp.rows),
    samplerError: samp.error,
    rows: samp.rows,
  };
  const file = `${PAGE_ID}-${level.toLowerCase()}-${RAIN.toLowerCase()}-${STORM.toLowerCase()}${cutAfterFlood ? "-cut" : ""}.json`;
  save(file, result);
  console.log(`A2c ${file} ${JSON.stringify({ endedReason: result.endedReason, derived: result.derived })}`);

  // The probe's own consistency only.
  expect(result.samplerError).toBeNull();
  expect(samp.rows.length).toBeGreaterThan(0);
  expect(samp.rows.every((r: any, i: number) => i === 0 || r.hour > samp.rows[i - 1].hour)).toBe(true);
  expect(samp.rows.every((r: any) => r.openTab === "gauge1")).toBe(true);
  // Restart for the next run, as the student (the cut run was already restarted), and wait for the model to be reset.
  if (!cutAfterFlood) await sim.locator('[data-testid="restart-button"]').click();
  await expect
    .poll(() => floodFrame(page).evaluate(() => !(window as any).stores.simulation.simulationStarted), { timeout: 60_000 })
    .toBe(true);
  return result;
}

test.use({ viewport: { width: 1440, height: 900 } });

test("A2c a2p6: the gauge cross-section's water table before the land floods, and the logged outcome", async ({ page }) => {
  test.setTimeout(LOAD_MS + 3 * RUN_MS);
  const { sim, start } = await boot(page);
  // As the student: open the Gauge 1 tab (its border class tells the three gauge tabs apart).
  await sim.locator('[role="tab"][class*="side-container--gauge1Border--"]').click();
  await expect
    .poll(() => floodFrame(page).evaluate(() => (window as any).stores.simulation.config.tabs[(window as any).stores.ui.tabIndex]), { timeout: 60_000 })
    .toBe("gauge1");
  await installSampler(page);
  const summary = [];
  summary.push(await oneRun(page, sim, start, "High", 1, false));
  summary.push(await oneRun(page, sim, start, "Low", 2, false));
  summary.push(await oneRun(page, sim, start, "High", 3, true));
  save("summary.json", summary.map((r) => ({ level: r.level, cut: r.cut, endedReason: r.endedReason, derived: r.derived, loggedOutcome: r.loggedOutcome })));
});
