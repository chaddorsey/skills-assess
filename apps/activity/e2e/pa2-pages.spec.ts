// Plan 020, unit PA2 (docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md, last section, the owner's
// "Turn on the past/present for 2. Add a Present for 3."; note docs/completion/020-PA2.md): a3p4 and a5p4 now carry
// `timePeriodButtons=true` in pages.json, so the simulation's own Past / Present / Future buttons show on the Maps tab.
//
// Test 1, a3p4 (fix 2): the page boots as the owner sees it (`defaults=on`), the student runs heavy / long / high on
// the PAST map, then the same storm on the PRESENT map, each paused past the rain's stop hour + 18 h (seen-enough A:
// past the flood's peak), then 25 s idle (the scheduler's 20 s quiet), then Restart. ST-F-014 must become due: a
// posing of ST-F-014, or a situations decision that delivers it. The simulation's config is read at each step (pure
// reads of `window.stores`): the URL's `permeabilityValues` and `maxLevees` stay in force on both maps (a URL value
// wins over a preset at every `load()`, INVENTORY section 2).
//
// Test 2, a5p4 (fix 3): the Present button exists, a press switches the map to present (one TimePeriodChanged, the
// config's timePeriod "present"), and the page's own `rainStrength` and `permeabilityValues` stay in force on the
// present map. Then one heavy / long / high run on each of present and future, recorded as data (not asserted).
//
// The spec plays the student only (tools/e2e/pointer.ts clickAsStudent). Measurements go to the test's annotations.
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 600_000;
const STOP: Record<string, number> = { Short: 48, Medium: 72, Long: 96, "Very Long": 120 };
const SHOTS = new URL("../../../docs/completion/020-PA2-shots/", import.meta.url);

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target?.[p];
    const fnv = target?.[path.at(-1)!];
    return typeof fnv === "function" ? fnv(...(a as unknown[])) : null;
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const events = async (page: Page, name: string) => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const count = async (page: Page, name: string) => (await events(page, name)).length;

const floodFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes(FRAME_PATH));
  if (!f) throw new Error("flood frame not found");
  return f;
};
const config = (page: Page) =>
  floodFrame(page).evaluate(() => {
    const sim = (window as any).stores.simulation;
    const c = sim.config;
    return {
      timePeriod: c.timePeriod ?? null,
      preset: c.preset ?? null,
      timePeriodButtons: c.timePeriodButtons ?? null,
      permeabilityValues: [...c.permeabilityValues] as number[],
      rainStrength: [...c.rainStrength] as number[],
      maxLevees: c.maxLevees as number,
      permeability: c.permeability as string,
      dataReady: !!sim.dataReady,
    };
  });

async function clickCentre(page: Page, l: Locator): Promise<void> {
  await l.click({ trial: true, timeout: 30_000 });
  const b = (await l.boundingBox())!;
  await clickAsStudent(page, b.x + b.width / 2, b.y + b.height / 2);
}
async function slideTo(page: Page, sim: FrameLocator, testId: string, label: string): Promise<void> {
  const root = sim.locator(`[data-testid="${testId}"]`);
  const mark = (await root.locator(".MuiSlider-markLabel").filter({ hasText: new RegExp(`^${label}$`) }).first().boundingBox())!;
  const rail = (await root.locator(".MuiSlider-rail").boundingBox())!;
  await clickAsStudent(page, mark.x + mark.width / 2, rail.y + rail.height / 2);
}
async function pickStorm(page: Page, sim: FrameLocator, word: string): Promise<void> {
  await clickCentre(page, sim.locator('[data-testid="rain-duration-select"]'));
  await clickCentre(page, sim.getByRole("option", { name: word, exact: true }));
  await expect(sim.getByRole("option")).toHaveCount(0);
  await expect(sim.locator(".MuiBackdrop-root, .MuiPopover-root, .MuiMenu-root")).toHaveCount(0, { timeout: 10_000 });
}
async function openMapsTab(page: Page, sim: FrameLocator): Promise<void> {
  const tabs = await floodFrame(page).evaluate(() => (window as any).stores.simulation.config.tabs as string[]);
  await clickCentre(page, sim.getByRole("tab").nth(tabs.indexOf("maps")));
  await expect.poll(() => floodFrame(page).evaluate(() => {
    const s = (window as any).stores;
    return s.simulation.config.tabs[s.ui.tabIndex];
  })).toBe("maps");
}
async function switchMap(page: Page, sim: FrameLocator, title: "Past" | "Present" | "Future", value: string): Promise<void> {
  const before = await count(page, "TimePeriodChanged");
  await clickCentre(page, sim.getByText(title, { exact: true }));
  await expect.poll(async () => (await config(page)).timePeriod, { timeout: 120_000, intervals: [250] }).toBe(value);
  await expect.poll(async () => (await config(page)).dataReady, { timeout: 120_000, intervals: [250] }).toBe(true);
  await expect.poll(() => count(page, "TimePeriodChanged"), { timeout: 30_000 }).toBe(before + 1);
  expect((await events(page, "TimePeriodChanged")).at(-1)!.data).toEqual({ value });
}

async function boot(page: Page, pageId: string): Promise<FrameLocator> {
  await page.goto(`/?sim=flooding-model&page=${pageId}&defaults=on`);
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
  // Plan 020, named edit after CX2 (found in PA3's queue): context=1 is in flood's profile, so a page with a deck opens it
  // for a fresh record and it covers the Maps tab. Dismiss it with Start Exploring, as defaults-on.spec.ts does.
  const deck = page.getByTestId("context");
  if (await deck.waitFor({ state: "visible", timeout: 5_000 }).then(() => true, () => false)) {
    await page.getByTestId("context-start").click();
    await expect(deck).toHaveCount(0);
  }
  return sim;
}

// A run as the student: settings, Start, pause past the stop hour + 18 h, 25 s idle, then Restart and 25 s idle.
async function run(page: Page, sim: FrameLocator, rain: string, storm: string, water: string): Promise<any> {
  await slideTo(page, sim, "rain-intensity", rain);
  await pickStorm(page, sim, storm);
  await slideTo(page, sim, "starting-water-level", water);
  const started = await count(page, "SimulationStarted");
  await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
  await expect.poll(() => count(page, "SimulationStarted"), { timeout: 60_000, intervals: [250] }).toBe(started + 1);
  const pauseAt = STOP[storm]! + 18;
  await floodFrame(page).waitForFunction((hr) => (window as any).stores.simulation.timeInHours >= hr, pauseAt, { polling: 250, timeout: 1_800_000 });
  const stopped = await count(page, "SimulationStopped");
  await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
  await expect.poll(() => count(page, "SimulationStopped"), { timeout: 30_000, intervals: [100] }).toBe(stopped + 1);
  await page.waitForTimeout(25_000);
  const restarted = await count(page, "SimulationRestarted");
  await clickCentre(page, sim.locator('[data-testid="restart-button"]'));
  await expect.poll(() => count(page, "SimulationRestarted"), { timeout: 30_000, intervals: [100] }).toBe(restarted + 1);
  await page.waitForTimeout(25_000);
  return (await events(page, "SimulationStarted")).at(-1)!.data;
}

const posedIds = async (page: Page): Promise<string[]> => (await record(page)).filter((e) => e.kind === "statement" && e.response === null).map((e) => e.statementId);
const decisions = async (page: Page): Promise<any[]> =>
  ((await h<any[]>(page, "floodChooser.decisions")) ?? []).map((d) => ({ row: d.row ?? d.candidate?.row, claim: d.claim ?? d.candidate?.claim ?? null, move: d.move ?? d.candidate?.move ?? null, outcome: d.outcome ?? d.status ?? null, why: d.why ?? d.reason ?? null }));
const note = (type: string, value: unknown) => test.info().annotations.push({ type, description: JSON.stringify(value) });

test.use({ viewport: { width: 1440, height: 900 } });

test("pa2 a3p4: Past/Present buttons; heavy/long/high on the past map then the present map; ST-F-014 becomes due", async ({ page }) => {
  test.setTimeout(LOAD_MS + 3_600_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page, "a3p4");
  const defaults = await page.evaluate(() => (window as any).__hazbot.defaults);
  note("defaults", defaults);
  expect(defaults.added).toContain("question=1");
  expect(defaults.added).not.toContain("facts=1");
  expect(defaults.added).not.toContain("tiers=1");
  expect(await page.evaluate(() => (window as any).__hazbot.situationsRefused ?? null)).toBeNull();
  expect(await page.evaluate(() => (window as any).__hazbot.floodChooserRefused ?? null)).toBeNull();
  const src = (await page.locator(SIM).getAttribute("src"))!;
  expect(src).toContain("timePeriodButtons=true");
  expect(src).toContain("permeabilityValues=[0.004,0.002,0.0008]");

  const atLoad = await config(page);
  note("config at load", atLoad);
  expect(atLoad).toMatchObject({ timePeriod: "present", timePeriodButtons: true, permeabilityValues: [0.004, 0.002, 0.0008], maxLevees: 0 });

  await openMapsTab(page, sim);
  await expect(sim.getByText(/^(Past|Present|Future)$/)).toHaveCount(3);
  await page.screenshot({ path: new URL("01-a3p4-maps-tab.png", SHOTS).pathname });

  await switchMap(page, sim, "Past", "past");
  const onPast = await config(page);
  note("config on the past map", onPast);
  // The URL's values win over the past preset's at load(): the same permeability values (the engine's default,
  // which the past preset does not set) and no levees.
  expect(onPast).toMatchObject({ timePeriod: "past", timePeriodButtons: true, permeabilityValues: [0.004, 0.002, 0.0008], maxLevees: 0 });
  expect(onPast.permeability).toContain("past");

  const past = await run(page, sim, "Heavy", "Long", "High");
  note("run 1 started", past);
  expect(past).toMatchObject({ activeTimePeriod: "past", rainIntensity: "heavy", startingWaterLevel: "high", stormDuration: 3, presetName: "present" });
  note("after the past run: posed", await posedIds(page));

  await openMapsTab(page, sim);
  await switchMap(page, sim, "Present", "present");
  const onPresent = await config(page);
  note("config back on the present map", onPresent);
  expect(onPresent).toMatchObject({ timePeriod: "present", permeabilityValues: [0.004, 0.002, 0.0008], maxLevees: 0 });

  const present = await run(page, sim, "Heavy", "Long", "High");
  note("run 2 started", present);
  expect(present).toMatchObject({ activeTimePeriod: "present", rainIntensity: "heavy", startingWaterLevel: "high", stormDuration: 3 });

  const posed = await posedIds(page);
  const decs = await decisions(page);
  note("posed", posed);
  note("decisions", decs);
  note("page errors", errors);
  await page.screenshot({ path: new URL("02-a3p4-after-present-run.png", SHOTS).pathname });
  const due = posed.includes("ST-F-014") || decs.some((d) => d.claim === "ST-F-014" && /deliver/.test(String(d.outcome)));
  expect(due, JSON.stringify({ posed, decs })).toBe(true);
});

// Plan 020, unit PA3 (named edit; was boot "a5p4" and maxLevees 0 at load and on the present map): a5p4 is retired into
// a5p5 (contracts FLOOD_RETIRED_PAGES), whose URL carries a5p4's timePeriodButtons=true and its own maxLevees=10; the
// combined page is booted, and the retired id's alias is checked in e2e/pa3-combined.spec.ts.
test("pa2 a5p4 (now a5p5, PA3): a Present button beside Future switches the map; the page's rainStrength and permeability stay", async ({ page }) => {
  test.setTimeout(LOAD_MS + 3_600_000);
  const sim = await boot(page, "a5p5");
  const atLoad = await config(page);
  note("config at load", atLoad);
  expect(atLoad).toMatchObject({ timePeriod: "future", timePeriodButtons: true, rainStrength: [0.0025, 0.005, 0.0125, 0.01], permeabilityValues: [0.009, 0.0009, 0.0001], maxLevees: 10 });

  await openMapsTab(page, sim);
  await expect(sim.getByText("Present", { exact: true })).toBeVisible();
  await expect(sim.getByText("Future", { exact: true })).toBeVisible();
  await switchMap(page, sim, "Present", "present");
  const onPresent = await config(page);
  note("config on the present map", onPresent);
  expect(onPresent).toMatchObject({ timePeriod: "present", rainStrength: [0.0025, 0.005, 0.0125, 0.01], permeabilityValues: [0.009, 0.0009, 0.0001], maxLevees: 10 }); // PA3: was 0 (a5p4)
  expect(onPresent.permeability).toContain("present");
  await page.screenshot({ path: new URL("03-a5p4-present.png", SHOTS).pathname });

  // Data for the note, not asserted: the same storm on the present map, then on the future map.
  const present = await run(page, sim, "Heavy", "Long", "High");
  note("run 1 started", present);
  expect(present).toMatchObject({ activeTimePeriod: "present" });
  await openMapsTab(page, sim);
  await switchMap(page, sim, "Future", "future");
  const future = await run(page, sim, "Heavy", "Long", "High");
  note("run 2 started", future);
  expect(future).toMatchObject({ activeTimePeriod: "future" });
  note("posed", await posedIds(page));
  note("decisions", await decisions(page));
});
