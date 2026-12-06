// Plan 018, unit S2 (docs/completion/018-S2.md): the situations table drives the flood chooser, on a2p1, behind
// `situations=1` with what it needs (`claims=1`, `statements=1`, `facts=1`, `tiers=1`). `opening=beside` lets a card
// be posed before a run has been completed (plan 007 amendment 19), as flood-ask.spec.ts and flood-revisit.spec.ts
// use it: the run here is paused, never completed, so without it amendment 11 refuses every card (unit test
// "without opening=beside ..." in src/features/flood-situations-chooser.test.ts).
//
// The student (the test, clicking as a student's hand does, tools/e2e/pointer.ts clickAsStudent) sets Heavy rain and
// a 3-day storm, presses Start, watches the run past hour 96 (the peak) and pauses it. The page writes the pause's
// read; the seen-enough moments it makes raise the situations' candidates; 20 s with no student act later the
// scheduler delivers. Within 25 s of the pause the record gains EXACTLY ONE `support` with `source: "rules"`, and its
// `decisionKey` names R-card, for ST-F-042 (the synthetic expectation: flood-situations-chooser.test.ts, "20 s after
// the pause: exactly one support ... R-card:<pause read>, for ST-F-042"; ST-F-001's card is refused as one
// `action-rejected`, its statement not being on a2p1). At a pause no R-display point is raised (S1 counts a pause
// as attention). No `action-dispatched` has tier `operate` (none is dispatched at all here).
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { ACTION_SPECS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 300_000;
const RUN_MS = 300_000;
const URL_ON = "/?sim=flooding-model&page=a2p1&claims=1&statements=1&facts=1&tiers=1&situations=1&opening=beside";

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

async function boot(page: Page) {
  await page.goto(URL_ON);
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [500] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await expect(page.getByTestId("surface")).toHaveAttribute("data-statements", "flood");
  return sim;
}

// Playwright's actionability checks first (visible, stable, enabled, nothing over it: a closing menu's backdrop
// swallowed the first Start press when this was a bare mouse click), without clicking; then the student's click.
async function clickCentre(page: Page, l: Locator): Promise<void> {
  await l.click({ trial: true, timeout: 30_000 });
  const b = (await l.boundingBox())!;
  await clickAsStudent(page, b.x + b.width / 2, b.y + b.height / 2);
}
// As the student: the slider's mark label's x, on the slider's rail.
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

test.use({ viewport: { width: 1440, height: 900 } });

test("situations=1 on a2p1: a Heavy, 3-day run watched past hour 96 and paused gives, within 25 s, exactly one rules support naming R-card (ST-F-042); nothing of tier operate", async ({ page }) => {
  test.setTimeout(LOAD_MS + RUN_MS + 120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page);
  expect(await h<any>(page, "floodChooser.status")).toEqual({ source: "situations", delivered: 0, refused: 0, suppressed: 0, pending: 0 });

  // The student: Heavy, Long (3 days), Start.
  await slideTo(page, sim, "rain-intensity", "Heavy");
  await pickStorm(page, sim, "Long");
  await expect.poll(() => floodFrame(page).evaluate(() => (window as any).stores.simulation.rainDurationInDays), { timeout: 60_000 }).toBe(3);
  await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").length, { timeout: 60_000, intervals: [200] }).toBe(1);
  const run = (await record(page)).find((e) => e.kind === "student-event" && e.name === "SimulationStarted");
  expect(run.data).toMatchObject({ rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium" });

  // Watched past hour 96 (the peak), then paused.
  await floodFrame(page).waitForFunction(() => (window as any).stores.simulation.timeInHours >= 104, undefined, { polling: 100, timeout: RUN_MS });
  await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "SimulationStopped"), { timeout: 30_000, intervals: [100] }).toBe(true);
  let rec = await record(page);
  const stop = rec.find((e) => e.kind === "student-event" && e.name === "SimulationStopped");
  const read = rec.find((e) => e.kind === "time-course" && e.readAt === "pause" && e.endedSeq === stop.seq);
  expect(read).toBeTruthy();
  console.log(`S2 pause: hour ${stop.data?.outcome?.timeInHours}, read seq ${read.seq}, ${read.points} points`);

  // Within 25 s of the pause: exactly one support from the rules, naming R-card (the synthetic expectation: ST-F-042).
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "support").length, { timeout: 25_000, intervals: [250] }).toBe(1);
  rec = await record(page);
  const supports = rec.filter((e) => e.kind === "support");
  const delay = supports[0].at - stop.at;
  console.log(`S2 support: ${JSON.stringify(supports[0])}, ${delay} ms after the pause`);
  console.log(`S2 decisions: ${JSON.stringify(await h<any[]>(page, "floodChooser.decisions"))}`);
  expect(delay).toBeLessThanOrEqual(25_000);
  expect(supports).toHaveLength(1);
  expect(supports[0]).toMatchObject({ source: "rules", target: "ST-F-042", ladderRung: 6, presenter: "activity", decisionKey: `R-card:${read.seq}` });
  expect(supports[0].decisionKey).toMatch(/^R-card:/);
  await expect(page.getByTestId("statement-card")).toHaveAttribute("data-statement", "ST-F-042");
  // ST-F-001's card: refused by its check, one action-rejected carrying its decisionKey; nothing of tier operate.
  const rejected = rec.filter((e) => e.kind === "action-rejected");
  expect(rejected.map((e) => [e.source, e.action?.decisionKey, e.action?.proposal?.pick?.claim])).toEqual([["rules", `R-card:${read.seq}`, "ST-F-001"]]);
  const dispatched = rec.filter((e) => e.kind === "action-dispatched");
  expect(dispatched.filter((e) => (ACTION_SPECS as any)[e.action.type]?.tier === "operate")).toEqual([]);
  expect(dispatched).toEqual([]);
  // Five more seconds: still exactly one support.
  await page.waitForTimeout(5_000);
  expect((await record(page)).filter((e) => e.kind === "support")).toHaveLength(1);
  expect(errors).toEqual([]);
});
