// Plan 018, unit RR1: saved runs, the shelf and the replay viewer on flood (patch 0002's run record and
// replay hook; flood's saved-runs member, sims/flooding-model/run-record.ts), with the defaults profile on
// (`defaults=on`: our column is there, so the shelf is).
//
// As the student, on A2P1: run A with the simulation's settings as they open, pause it after a stretch of
// model time and press "Save this run"; Restart; set heavy rain and run B, a different scenario, and pause it;
// open run A's card and press Replay; seek to its last tick (End on the scrubber, as a student works it). The
// viewer's check reaches the last tick with the same model-state digest as the save: the `replay` entry
// `checked` there is `exact`. Hazbot presses nothing in flood; every press here is the student's, through the
// simulation's own controls and our shelf's.
//
// Run lengths: a full flood run took 821-930 s headless on a loaded machine (docs/completion/S3.md), so each
// run here is paused after RUN_TICKS ticks of the model rather than waiting for its natural end.
//
// Pictures to docs/completion/018-RR1-shots/.
import { mkdirSync } from "node:fs";
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FLOOD_FRAME = "/sim/flooding-model/index.html";
const URL_A2P1 = "/?sim=flooding-model&page=a2p1&defaults=on";
const LOAD_MS = 900_000;
const RUN_TICKS = 240;
const SHOTS = new URL("../../../docs/completion/018-RR1-shots/", import.meta.url);
const EXACT = "This replay matches the original.";
const notes: Record<string, unknown> = {};

const shot = async (page: Page, name: string): Promise<void> => {
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname });
};

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const events = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const viewer = (page: Page): Promise<any> => h<any>(page, "savedRuns.viewer");

// The live simulation's frame: the one in the sim slot (a flood replay frame's URL is the live one's).
async function liveFrame(page: Page): Promise<Frame> {
  const f = await (await page.locator(SIM).elementHandle())!.contentFrame();
  if (!f) throw new Error("live flood frame not found");
  return f;
}
const liveRun = async (page: Page): Promise<{ ticks: number; running: boolean; time: number }> =>
  (await liveFrame(page)).evaluate(() => {
    const w = window as any;
    return { ticks: w.hazbotRun?.current()?.ticks ?? 0, running: !!w.sim?.simulationRunning, time: w.sim?.time as number };
  });

async function press(page: Page, sim: FrameLocator, name: string, button: string): Promise<any> {
  const before = (await events(page, name)).length;
  await sim.locator(`[data-testid="${button}"]`).click();
  await page.mouse.move(640, 880);
  await expect.poll(async () => (await events(page, name)).length, { timeout: 60_000 }).toBe(before + 1);
  return (await events(page, name)).at(-1);
}
const pressStart = (page: Page, sim: FrameLocator) => press(page, sim, "SimulationStarted", "start-stop-button");
const pressPause = (page: Page, sim: FrameLocator) => press(page, sim, "SimulationStopped", "start-stop-button");
const pressRestart = (page: Page, sim: FrameLocator) => press(page, sim, "SimulationRestarted", "restart-button");
async function untilTicks(page: Page, ticks: number): Promise<void> {
  await expect.poll(async () => (await liveRun(page)).ticks, { timeout: 600_000, intervals: [500] }).toBeGreaterThanOrEqual(ticks);
}

// As the student: the slider's mark label's x, on the slider's rail (flood-runs.spec.ts, S3).
async function slideTo(page: Page, sim: FrameLocator, testId: string, label: string): Promise<void> {
  const root = sim.locator(`[data-testid="${testId}"]`);
  const mark = (await root.locator(".MuiSlider-markLabel", { hasText: label }).first().boundingBox())!;
  const rail = (await root.locator(".MuiSlider-rail").boundingBox())!;
  await page.mouse.click(mark.x + mark.width / 2, rail.y + rail.height / 2);
}

const card = (page: Page, item: string): Locator => page.locator(`[data-testid="saved-card"][data-item="${item}"]`);
async function openCard(page: Page, item: string): Promise<Locator> {
  const c = card(page, item);
  await expect(c).toBeVisible({ timeout: 60_000 });
  if (!(await c.locator("details").evaluate((d) => (d as HTMLDetailsElement).open))) await c.locator("summary").click();
  await expect(c.locator("details")).toHaveJSProperty("open", true);
  return c;
}

test.use({ viewport: { width: 1440, height: 900 } });

test("flood A2P1, defaults on: run A saved, Restart, run B; Replay of run A reaches its last tick, exact", async ({ page }) => {
  test.setTimeout(3_000_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(URL_A2P1, { waitUntil: "commit" });
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(async () => (await liveFrame(page)).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await page.waitForFunction(() => !!(window as any).__hazbot?.savedRuns && (window as any).__hazbot.bridge.ready(), undefined, { timeout: LOAD_MS });
  await expect(page.getByTestId("surface")).toHaveAttribute("data-saved", "flood");
  await expect(page.locator(".saved-runs")).toBeVisible();
  await page.waitForTimeout(2_000);

  // ---- Run A: the settings as the page opens them.
  const startA = await pressStart(page, sim);
  const t0 = Date.now();
  await untilTicks(page, RUN_TICKS);
  await pressPause(page, sim);
  const liveA = await liveRun(page);
  notes.runA = { ticks: liveA.ticks, time: liveA.time, wallMs: Date.now() - t0, started: startA.data };
  const sessionId = (await record(page)).filter((e) => e.kind === "session" && e.seq < startA.seq).at(-1).sessionId as string;
  const itemA = `run:${sessionId}:${startA.seq}`;
  await expect(page.getByTestId("saved-runs-save-run")).toBeVisible({ timeout: 60_000 });
  await page.getByTestId("saved-runs-save-run").click();
  await expect.poll(async () => (await record(page)).find((e) => e.kind === "saved" && e.item === itemA) ?? null, { timeout: 60_000 }).not.toBeNull();
  await expect(card(page, itemA)).toBeVisible({ timeout: 60_000 });
  await shot(page, "01-run-a-saved");

  // ---- Restart; run B: heavy rain.
  await pressRestart(page, sim);
  await slideTo(page, sim, "rain-intensity", "Heavy");
  await expect.poll(async () => (await events(page, "RainIntensityUpdated")).length, { timeout: 60_000 }).toBeGreaterThan(0);
  const startB = await pressStart(page, sim);
  expect(startB.data, "run B is a different scenario").not.toEqual(startA.data);
  await untilTicks(page, Math.round(RUN_TICKS / 2));
  await pressPause(page, sim);
  const liveB = await liveRun(page);
  notes.runB = { ticks: liveB.ticks, time: liveB.time, started: startB.data };
  await shot(page, "02-run-b-paused");

  // ---- Replay run A, to its last tick.
  const c = await openCard(page, itemA);
  await expect(c.getByTestId("saved-card-replay")).toBeEnabled({ timeout: 60_000 });
  const before = (await record(page)).length;
  await c.getByTestId("saved-card-replay").click();
  await expect(page.getByTestId("replay-viewer")).toBeVisible({ timeout: 30_000 });
  await expect.poll(async () => (await record(page)).slice(before).find((e) => e.kind === "replay" && e.op === "opened") ?? null, { timeout: 30_000 }).not.toBeNull();
  const opened = (await record(page)).slice(before).find((e) => e.kind === "replay" && e.op === "opened");
  expect(opened).toMatchObject({ item: itemA, tick: 0 });
  await expect.poll(async () => (await viewer(page)).phase, { timeout: LOAD_MS, intervals: [500] }).toBe("ready");
  const ready = await viewer(page);
  notes.viewerReady = ready;
  expect(ready.lastTick, "the record's ticks are run A's").toBe(liveA.ticks);
  await shot(page, "03-replay-open");
  const scrub = page.getByTestId("replay-scrubber");
  await scrub.focus();
  await page.keyboard.press("End");
  await expect
    .poll(async () => {
      const v = await viewer(page);
      return v.phase === "ready" && v.tick === v.lastTick ? v.result : null;
    }, { timeout: 900_000, intervals: [500] })
    .toBe("exact");
  await expect(page.getByTestId("replay-message")).toHaveText(EXACT);
  const checked = (await record(page)).filter((e) => e.kind === "replay" && e.op === "checked" && e.seq > opened.seq);
  notes.checked = checked;
  expect(checked).toHaveLength(1);
  expect(checked[0]).toMatchObject({ item: itemA, result: "exact", tick: liveA.ticks });
  await shot(page, "04-replay-exact");

  // Nothing the replay did reached the record as the simulation's.
  const after = (await record(page)).filter((e) => e.seq > opened.seq);
  expect(after.filter((e) => e.kind === "student-event"), "no simulation event from the replay").toEqual([]);
  await page.getByTestId("replay-close").click();
  await expect(page.getByTestId("replay-viewer")).toBeHidden();
  await expect(page.locator('[data-testid="replay-frame"]')).toHaveCount(0);
  expect(errors).toEqual([]);
  test.info().annotations.push({ type: "notes", description: JSON.stringify(notes) });
});
