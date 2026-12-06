// Plan 018, unit F2 (the plan's "Amendment 2026-12-05 (M0 and F2)", item 5):
// the live reads and the seen-enough moments on a real page, a2p1 with
// facts=1&tiers=1. The test plays the student only: it moves the simulation's
// own rain slider and storm menu and presses Start, Restart and Reload, as a
// student would. Nothing of ours presses, sets or listens inside the frame: the
// page's periodic read is a read (features/flood-facts.ts).
//
//  1. Run 1, Heavy and Medium (2 days), left to end by itself: the page's kept
//     series equals the run's `time-course` entry exactly (liveReadLog).
//  2. Run 2, Heavy and Long (3 days), cut by Restart at least 20 simulated hours
//     after the peak (the peak read from the kept series itself): the record
//     holds the kept series (`readAt: "cut"`), and the live facts hold the
//     seen-enough moment for condition A for that run, taken at the cut, paired
//     with run 1 (ST-F-005, storm length; Heavy, medium water both), with how
//     stale the kept series was.
//  3. Run 3, the same, cut by Reload: the same.
//  4. Run 4, the same, cut by Restart before the peak: no moment for that run,
//     and its cut read does not meet A.
// No Hazbot action is dispatched and every student event is the student's.
import type { Frame, FrameLocator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 300_000;
const RUN_MS = 300_000;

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

async function boot(page: Page) {
  await page.goto(`/?sim=flooding-model&page=a2p1&facts=1&tiers=1`);
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [500] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  return sim;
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
async function setHeavy(page: Page, sim: FrameLocator, storm: "Medium" | "Long", days: number): Promise<void> {
  await slideTo(page, sim, "rain-intensity", "Heavy");
  await pickStorm(sim, storm);
  await expect.poll(() => floodFrame(page).evaluate(() => (window as any).stores.simulation.rainDurationInDays), { timeout: 60_000 }).toBe(days);
}
async function pressStart(page: Page, sim: FrameLocator): Promise<any> {
  const n = await countEv(page, "SimulationStarted");
  await sim.locator('[data-testid="start-stop-button"]').click();
  await expect.poll(() => countEv(page, "SimulationStarted"), { timeout: 60_000, intervals: [100] }).toBe(n + 1);
  return (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").at(-1);
}
const waitHour = (page: Page, hour: number) =>
  floodFrame(page).waitForFunction((n) => (window as any).stores.simulation.timeInHours >= n, hour, { polling: 100, timeout: RUN_MS });

function peakOf(area: (number | null)[]): number {
  let at = -1;
  let v = -Infinity;
  area.forEach((y, i) => {
    if (y !== null && y > v) {
      v = y;
      at = i;
    }
  });
  return at;
}

// Presses a cut button and waits for the page's cut line; returns the cut's entries and facts.
async function cut(page: Page, sim: FrameLocator, button: "restart-button" | "reload-button", startedSeq: number) {
  const lines = (await h<any[]>(page, "flood.liveReadLog")).length;
  await sim.locator(`[data-testid="${button}"]`).click();
  await expect.poll(async () => (await h<any[]>(page, "flood.liveReadLog")).length, { timeout: 60_000, intervals: [100] }).toBe(lines + 1);
  const line = (await h<any[]>(page, "flood.liveReadLog")).at(-1);
  const rec = await record(page);
  const end = rec.find((e) => e.seq === line.eventSeq);
  const course = rec.find((e) => e.kind === "time-course" && e.readAt === "cut" && e.endedSeq === line.eventSeq);
  const facts = await h<any>(page, "flood.seenEnough");
  const read = facts.reads.find((r: any) => r.how === "cut" && r.startedSeq === startedSeq);
  const moments = facts.moments.filter((m: any) => m.startedSeq === startedSeq);
  return { line, end, course, read, moments };
}

test.use({ viewport: { width: 1440, height: 900 } });

test("tiers=1 on a2p1: kept series equals the natural end's entry; cuts 20+ hours after the peak by Restart and by Reload have the A moment; a cut before the peak has none", async ({ page }) => {
  test.setTimeout(LOAD_MS + 6 * RUN_MS);
  const sim = await boot(page);
  expect(await h<any>(page, "flood.liveStatus")).toMatchObject({ reading: false, keptPoints: 0 });

  // 1. Run 1: Heavy, Medium, to its natural end.
  await setHeavy(page, sim, "Medium", 2);
  const run1 = await pressStart(page, sim);
  expect(run1.data).toMatchObject({ rainIntensity: "heavy", stormDuration: 2, startingWaterLevel: "medium" });
  await expect.poll(() => countEv(page, "SimulationEnded", "ByItself"), { timeout: RUN_MS, intervals: [500] }).toBe(1);
  await expect.poll(async () => (await h<any[]>(page, "flood.liveReadLog")).length, { timeout: 60_000 }).toBe(1);
  const natural = (await h<any[]>(page, "flood.liveReadLog"))[0];
  console.log(`F2 natural end: ${JSON.stringify(natural)}`);
  expect(natural).toMatchObject({ at: "natural end", keptPoints: 337, keptEqualsEntry: true });
  await sim.locator('[data-testid="restart-button"]').click();
  await expect.poll(() => countEv(page, "SimulationRestarted"), { timeout: 60_000 }).toBe(1);

  // 2 and 3. Runs 2 and 3: Heavy, Long, cut 20+ hours after the peak, by Restart, then by Reload.
  const after: any[] = [];
  for (const button of ["restart-button", "reload-button"] as const) {
    await setHeavy(page, sim, "Long", 3);
    const run = await pressStart(page, sim);
    expect(run.data).toMatchObject({ rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium" });
    await waitHour(page, 120);
    const c = await cut(page, sim, button, run.seq);
    const peakHour = peakOf(c.course.area);
    const cutHour = c.end.data.outcome.timeInHours;
    const summary = { button, startedSeq: run.seq, cutHour, keptLastHour: c.course.points - 1, peakHour, hoursAfterPeak: cutHour - peakHour, staleHours: c.read.staleHours, conditions: c.read.conditions, moments: c.moments.map((m: any) => [m.claim, m.condition, m.how, m.hour, m.staleHours, m.with]) };
    console.log(`F2 cut after the peak: ${JSON.stringify(summary)}`);
    after.push(summary);
    expect(c.line).toMatchObject({ at: "cut", written: c.course.seq });
    expect(c.end.data.reason).toBe(button === "restart-button" ? "SimulationRestarted" : "SimulationReloaded");
    expect(cutHour - peakHour).toBeGreaterThanOrEqual(20);
    expect(c.read.staleHours).toBe(cutHour - (c.course.points - 1));
    expect(c.read.conditions).toContain("A");
    const a = c.moments.filter((m: any) => m.condition === "A");
    expect(a.map((m: any) => [m.claim, m.how, m.seq, m.with])).toEqual([["ST-F-005", "cut", c.end.seq, [run1.seq]]]);
    expect(a[0].staleHours).toBe(c.read.staleHours);
    await expect.poll(() => floodFrame(page).evaluate(() => !!(window as any).stores.simulation.simulationStarted), { timeout: 60_000 }).toBe(false);
  }

  // 4. Run 4: Heavy, Long, cut by Restart before the peak.
  await setHeavy(page, sim, "Long", 3);
  const run4 = await pressStart(page, sim);
  await waitHour(page, 70);
  const c4 = await cut(page, sim, "restart-button", run4.seq);
  const before = { cutHour: c4.end.data.outcome.timeInHours, keptLastHour: c4.course?.points - 1, staleHours: c4.read?.staleHours, conditions: c4.read?.conditions, moments: c4.moments };
  console.log(`F2 cut before the peak: ${JSON.stringify(before)}`);
  expect(before.cutHour).toBeLessThan(after[0].peakHour);
  expect(c4.read.conditions).not.toContain("A");
  expect(c4.moments).toEqual([]);

  // The record: one natural-end series, three cut series, no pause series; nothing of Hazbot's.
  const rec = await record(page);
  const courses = rec.filter((e) => e.kind === "time-course").map((e) => e.readAt ?? "natural end");
  expect(courses).toEqual(["natural end", "cut", "cut", "cut"]);
  expect(rec.filter((e) => e.kind === "action-dispatched")).toHaveLength(0);
  expect(rec.filter((e) => e.kind === "student-event" && e.actor !== "student")).toHaveLength(0);
  console.log(`F2 live status: ${JSON.stringify(await h<any>(page, "flood.liveStatus"))}`);
});
