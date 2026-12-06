// Plan 018, unit P2: the open flood page (decision D15) and switching the map.
// Plan: docs/plans/2026-12-05-018-feat-flood-engine-and-scaffolding-build-plan.md,
// "P2" and "Amendment 2026-12-05 (M0 and F2)" item 9. Note: docs/completion/018-P2.md.
//
// The page is `?sim=flooding-model&page=open&open=1`. Its map is switched with the
// simulation's own Time Period buttons (on the Maps tab), which the page turns on
// with `timePeriodButtons=true`. The spec plays the student only: it moves the
// simulation's own sliders and menu, presses the levees button and places levees
// on the map, opens the Maps tab, presses the Time Period buttons, Start and
// Restart, as a student would. Reads are pure reads of the simulation's stores
// (`window.stores`) and of our page's debug handle (`window.__hazbot`): the record,
// the LARA messages, and nothing else. Nothing of ours presses anything.
//
// With HAZBOT_P2_OUT=<dir> set, the measurements are also written to
// <dir>/open-switch.json (the note's data, docs/completion/018-P2-data/).
import { mkdirSync, writeFileSync } from "node:fs";
import { loadavg } from "node:os";
import { join } from "node:path";
import type { Frame, FrameLocator, Page } from "@playwright/test";
import type { EvidenceEntry } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";
import { deriveRunsWith } from "../src/evidence/runs";
import { floodRunData } from "../src/sims/flooding-model/run-data";
import { floodRunLifecycle } from "../src/sims/flooding-model/run-lifecycle";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const OPEN_URL = "/?sim=flooding-model&page=open&open=1";
const LOAD_MS = 300_000;
const RUN_MS = 600_000;
const STEP_MS = 90_000;

const OUT = process.env.HAZBOT_P2_OUT;
const save = (name: string, value: unknown): void => {
  if (!OUT) return;
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, name), JSON.stringify(value, null, 1) + "\n");
};
const load = (): number => Number(loadavg()[0]!.toFixed(2));

const record = (page: Page): Promise<EvidenceEntry[]> => page.evaluate(() => (window as any).__hazbot.record());
const messages = (page: Page): Promise<{ direction: string; type: string; content: any }[]> =>
  page.evaluate(() => (window as any).__hazbot.messages());
const floodFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FRAME_PATH));
  if (!frame) throw new Error("flood frame not found");
  return frame;
};
const studentEvents = (entries: EvidenceEntry[], name: string) =>
  entries.filter((e): e is Extract<EvidenceEntry, { kind: "student-event" }> => e.kind === "student-event" && e.name === name);

// The simulation's state, read (no call changes anything; getStartedData builds
// and returns the object the simulation logs as SimulationStarted's data).
const simState = (page: Page) =>
  floodFrame(page).evaluate(() => {
    const s = (window as any).stores;
    const sim = s.simulation;
    const started = sim.getStartedData();
    const slider = document.querySelector('[data-testid="starting-water-level"] [role="slider"]');
    return {
      timePeriod: sim.config.timePeriod ?? null,
      preset: sim.config.preset ?? null,
      timePeriodButtons: sim.config.timePeriodButtons ?? null,
      maxLevees: sim.config.maxLevees as number,
      dataReady: !!sim.dataReady,
      started: !!sim.simulationStarted,
      running: !!sim.simulationRunning,
      timeInHours: sim.timeInHours as number,
      rainIntensity: started.rainIntensity as string,
      stormDuration: started.stormDuration as number,
      startingWaterLevel: started.startingWaterLevel as string,
      initialRiverStage: sim._initialRiverStage as number,
      startingWaterLevelSlider: slider ? slider.getAttribute("aria-valuetext") ?? slider.getAttribute("aria-valuenow") : null,
      leveesCount: sim.leveesCount as number,
      remainingLevees: sim.remainingLevees as number,
      leveeSegments: (sim.riverBankSegments as any[]).filter((seg) => seg[1]?.isLevee).length,
      leveeCells: (sim.cells as any[]).filter((c) => c.isLevee).length,
      leveesInStartedData: (started.levees as unknown[]).length,
      interaction: s.ui.interaction ?? null,
      mainLayer: s.ui.mainLayer,
      tab: sim.config.tabs[s.ui.tabIndex],
      areaPoints: s.floodAreaDataset.points.length,
    };
  });
type SimState = Awaited<ReturnType<typeof simState>>;

async function waitFor<T>(page: Page, read: () => Promise<T>, ok: (v: T) => boolean, ms = STEP_MS): Promise<T> {
  const t0 = Date.now();
  for (;;) {
    const v = await read();
    if (ok(v)) return v;
    if (Date.now() - t0 > ms) throw new Error(`not true after ${ms} ms: ${JSON.stringify(v).slice(0, 300)}`);
    await page.waitForTimeout(200);
  }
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
async function openTab(page: Page, sim: FrameLocator, name: string): Promise<void> {
  const tabs = await floodFrame(page).evaluate(() => (window as any).stores.simulation.config.tabs as string[]);
  await sim.getByRole("tab").nth(tabs.indexOf(name)).click();
  await waitFor(page, () => simState(page), (s) => s.tab === name);
}

// As the student: a press on a Time Period button, at its centre. A disabled
// button has no pointer events, so the click lands on what is behind it, as a
// student's would (docs/completion/018-M0.md section 3).
async function pressPeriod(page: Page, sim: FrameLocator, title: "Past" | "Present" | "Future"): Promise<void> {
  const box = (await sim.getByText(title, { exact: true }).boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

// As the student: with the levees button pressed, move over the map near the
// river until the simulation highlights a bank segment (its own hover rule), and
// click there. Returns the point clicked and the segment.
async function placeLevee(page: Page, near: { x: number; y: number }, taken: readonly number[]): Promise<{ x: number; y: number; segment: number }> {
  const target = () => floodFrame(page).evaluate(() => (window as any).stores.ui.interactionTarget as number | null);
  for (let r = 0; r <= 160; r += 8) {
    const steps = r === 0 ? 1 : Math.max(8, Math.round(r / 2));
    for (let i = 0; i < steps; i++) {
      const a = (2 * Math.PI * i) / steps;
      const p = { x: Math.round(near.x + r * Math.cos(a)), y: Math.round(near.y + r * Math.sin(a)) };
      await page.mouse.move(p.x, p.y);
      const t = await target();
      if (t !== null && !taken.includes(t)) {
        const before = (await simState(page)).leveesCount;
        await page.mouse.down();
        await page.mouse.up();
        await waitFor(page, () => simState(page), (s) => s.leveesCount === before + 1, 10_000);
        return { ...p, segment: t };
      }
    }
  }
  throw new Error("no river bank segment found near the river at gauge 1");
}

test.use({ viewport: { width: 1440, height: 900 } });

test("without open=1 there is no open page: a stated error and no simulation frame", async ({ page }) => {
  await page.goto("/?sim=flooding-model&page=open");
  await expect(page.locator('[data-testid="start-error"]')).toContainText('Unknown page "open"');
  await expect(page.locator(SIM)).toHaveCount(0);
});

test("the open page: present map first, levees and the starting water level across a map switch, and past to future and back with a run on each", async ({ page }) => {
  test.setTimeout(LOAD_MS + 6 * RUN_MS);
  page.setDefaultTimeout(STEP_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const meta: Record<string, unknown> = { startedAt: new Date().toISOString(), loadAtStart: load(), url: OPEN_URL };
  let navigations = 0;
  page.on("framenavigated", (f) => {
    if (f.url().includes(FRAME_PATH)) navigations++;
  });

  await page.goto(OPEN_URL);
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await waitFor(page, () => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), (v) => v, LOAD_MS);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  const src = (await page.locator(SIM).getAttribute("src"))!;
  meta.frameSrc = src;
  const atLoad = await simState(page);
  meta.atLoad = atLoad;
  // D15: the present map first, the period buttons on, up to 10 levees, the graph open.
  expect(src).toContain("timePeriodButtons=true");
  expect(atLoad).toMatchObject({ timePeriod: "present", preset: "present", timePeriodButtons: true, maxLevees: 10, tab: "graph", leveesCount: 0 });
  const navAtLoad = navigations;
  const timeOrigin0 = await floodFrame(page).evaluate(() => performance.timeOrigin);
  const hellos = async () => (await messages(page)).filter((m) => m.direction === "in" && m.type === "hello").length;
  const hellosAtLoad = await hellos();

  // As the student: High starting water level, Heavy rain, Short storm (so each
  // run ends by itself soon).
  await slideTo(page, sim, "starting-water-level", "High");
  await slideTo(page, sim, "rain-intensity", "Heavy");
  await pickStorm(sim, "Short");
  const set = await waitFor(page, () => simState(page), (s) => s.startingWaterLevel === "high" && s.rainIntensity === "heavy" && s.stormDuration === 1);
  meta.afterSettings = set;

  // As the student: two levees on the present map, near the river at gauge 1.
  await sim.locator('[data-testid="levees-button"]').click();
  await waitFor(page, () => simState(page), (s) => s.interaction !== null);
  const river = (await page.evaluate(() => (window as any).__hazbot.resolveTarget({ kind: "region", region: { name: "river-at-gauge-1" } }))).point as { x: number; y: number } | null;
  expect(river).not.toBeNull();
  const first = await placeLevee(page, river!, []);
  const second = await placeLevee(page, river!, [first.segment]);
  meta.leveesPlaced = [first, second];
  const withLevees = await simState(page);
  meta.withLevees = withLevees;
  expect(withLevees.leveesCount).toBe(2);
  expect(studentEvents(await record(page), "LeveeAdded")).toHaveLength(2);

  // A map switch, measured on our host and in our record as well as in the simulation.
  const switches: Record<string, unknown>[] = [];
  async function switchTo(title: "Past" | "Present" | "Future", value: string, label: string): Promise<SimState> {
    const before = await simState(page);
    const entriesBefore = (await record(page)).length;
    const msgsBefore = (await messages(page)).length;
    const t0 = Date.now();
    await pressPeriod(page, sim, title);
    const after = await waitFor(page, () => simState(page), (s) => s.timePeriod === value && s.dataReady, STEP_MS);
    const readyMs = Date.now() - t0;
    await page.waitForTimeout(500);
    const entries = (await record(page)).slice(entriesBefore);
    const msgs = (await messages(page)).slice(msgsBefore);
    const changed = studentEvents(entries, "TimePeriodChanged");
    expect(changed, label).toHaveLength(1);
    expect(changed[0]!.data, label).toEqual({ value });
    expect(changed[0]!.actor, label).toBe("student");
    switches.push({
      label,
      readyMs,
      before,
      after: await simState(page),
      newEntries: entries.map((e) => ({ seq: e.seq, kind: e.kind, ...(e.kind === "student-event" ? { name: e.name, data: e.data, actor: e.actor } : {}) })),
      newMessages: msgs.map((m) => ({ direction: m.direction, type: m.type, content: m.content })),
      frameReloaded: (await floodFrame(page).evaluate(() => performance.timeOrigin)) !== timeOrigin0,
      navigationsSinceLoad: navigations - navAtLoad,
      hellosSinceLoad: (await hellos()) - hellosAtLoad,
    });
    return after;
  }

  // A press on a period button refused (the simulation's own rule): no message, no entry, no change.
  const refusals: Record<string, unknown>[] = [];
  async function pressRefused(title: "Past" | "Present" | "Future", label: string): Promise<void> {
    const before = await simState(page);
    const entriesBefore = (await record(page)).length;
    await pressPeriod(page, sim, title);
    await page.waitForTimeout(1500);
    const after = await simState(page);
    const entries = (await record(page)).slice(entriesBefore);
    refusals.push({ label, before, after, timePeriodChanged: studentEvents(entries, "TimePeriodChanged").length });
    expect(studentEvents(entries, "TimePeriodChanged"), label).toHaveLength(0);
    expect(after.timePeriod, label).toBe(before.timePeriod);
  }

  async function runToEnd(label: string): Promise<{ started: unknown; refusedDuringRun: boolean }> {
    const entries0 = await record(page);
    const nStarted = studentEvents(entries0, "SimulationStarted").length;
    const nEnded = studentEvents(entries0, "SimulationEnded").filter((e) => (e.data as any)?.reason === "ByItself").length;
    await start.click();
    await waitFor(page, async () => studentEvents(await record(page), "SimulationStarted").length, (n) => n === nStarted + 1, 60_000);
    const started = studentEvents(await record(page), "SimulationStarted").at(-1)!.data;
    // While the run runs, a press on another map is refused.
    await waitFor(page, () => simState(page), (s) => s.timeInHours >= 3, RUN_MS);
    const other = (started as any).activeTimePeriod === "future" ? "Past" : "Future";
    await pressRefused(other, `${label}: during the run`);
    await waitFor(
      page,
      async () => studentEvents(await record(page), "SimulationEnded").filter((e) => (e.data as any)?.reason === "ByItself").length,
      (n) => n === nEnded + 1,
      RUN_MS,
    );
    return { started, refusedDuringRun: true };
  }

  await openTab(page, sim, "maps");
  await expect(sim.getByText(/^(Past|Present|Future)$/)).toHaveCount(3);

  // 1. Present (2 levees, High) to Past.
  const toPast = await switchTo("Past", "past", "present to past, with 2 levees and High water");
  // 2. A run on the past map, then a press after its natural end (still started).
  const run1 = await runToEnd("run 1 (past)");
  await pressRefused("Future", "after run 1's natural end, before Restart");
  await sim.locator('[data-testid="restart-button"]').click();
  await waitFor(page, () => simState(page), (s) => !s.started && s.timeInHours === 0);
  // 3. Past to Future, a run on the future map.
  await switchTo("Future", "future", "past to future");
  const run2 = await runToEnd("run 2 (future)");
  await sim.locator('[data-testid="restart-button"]').click();
  await waitFor(page, () => simState(page), (s) => !s.started && s.timeInHours === 0);
  // 4. And back: Future to Past, a run on the past map.
  await switchTo("Past", "past", "future to past");
  const run3 = await runToEnd("run 3 (past)");

  // The record: three runs, each with its map read from activeTimePeriod.
  const entries = await record(page);
  const runs = deriveRunsWith(entries, floodRunLifecycle, floodRunData!);
  const periods = runs.map((r) => r.setup.activeTimePeriod);
  meta.runs = runs.map((r) => ({ run: r.run, startedSeq: r.startedSeq, endedSeq: r.endedSeq, setup: r.setup }));
  meta.started = [run1.started, run2.started, run3.started];
  meta.switches = switches;
  meta.refusals = refusals;
  meta.toPast = toPast;
  meta.counts = {
    TimePeriodChanged: studentEvents(entries, "TimePeriodChanged").length,
    LeveeAdded: studentEvents(entries, "LeveeAdded").length,
    LeveeRemoved: studentEvents(entries, "LeveeRemoved").length,
    actionsDispatched: entries.filter((e) => e.kind === "action-dispatched").length,
    nonStudentEvents: entries.filter((e) => e.kind === "student-event" && e.actor !== "student").length,
  };
  meta.frameReloaded = (await floodFrame(page).evaluate(() => performance.timeOrigin)) !== timeOrigin0;
  meta.navigationsSinceLoad = navigations - navAtLoad;
  meta.pageErrors = errors;
  meta.loadAtEnd = load();
  meta.endedAt = new Date().toISOString();
  save("open-switch.json", meta);
  console.log(`P2 open-switch ${JSON.stringify({ periods, counts: meta.counts, frameReloaded: meta.frameReloaded, navigations: meta.navigationsSinceLoad })}`);

  expect(periods).toEqual(["past", "future", "past"]);
  expect(new Set(periods).size).toBe(2);
  for (const r of runs) expect(r.setup.presetName).toBe("present");
  expect(meta.frameReloaded).toBe(false);
  expect(meta.navigationsSinceLoad).toBe(0);
  expect((meta.counts as any).TimePeriodChanged).toBe(3);
  expect((meta.counts as any).actionsDispatched).toBe(0);
  expect((meta.counts as any).nonStudentEvents).toBe(0);
});
