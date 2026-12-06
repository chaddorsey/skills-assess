// Plan 018, unit L2 (docs/completion/018-L2.md): the wordless flood ladder, ring and walk, on a2p1, behind
// `flood-ladder=1` with the situations table (`situations=1` and what it needs: `claims=1`, `statements=1`, `facts=1`,
// `tiers=1`; `opening=beside` as flood-situations.spec.ts has it).
//
// The student (the test, clicking as a student's hand does, tools/e2e/pointer.ts clickAsStudent) presses Start and,
// a few simulated hours in (before any seen-enough condition), Restart: a run cut before condition A. The situations
// table's R-slider (S1) raises a point at the time slider; 20 s with no student act later it is delivered, and with
// flood-ladder=1 it starts the flood ladder on `flood-time-slider` (engine/ladder/flood-targets.ts):
//   rung 1 look (lookAt), 8 s; rung 2 point with a ring (pointAt, pulse), 10 s; rung 3 walk to the time slider's
//   standing spot above the bar (moveTo; features/bar-spot.ts, owner ruling 17) and point with a ring, 10 s; then
//   the episode ends timed-out, the ring is cleared and Hazbot goes home.
// Checked: one `support` per rung (source rules, decisionKey R-slider:<seq>), one `uptake` per support (timed-out);
// every pointAt with a pulse on the same anchor in its rung (the record keeps the order the actions ran in: at rung 3
// the pulse may run while Hazbot is still walking, before the pointAt); at rung 3 Hazbot's foot at the bar-spot rule's position for
// the time slider (x within 4 px of the rule's x; y at most the slider's top and within 8 px of the rule's y: Hazbot
// bobs while it floats, which features/actions.ts pads 6 px for); nothing of tier above indicate, no `say`, no
// `setPrompt`, no support with words; then the student's own use of the time slider within the grace period after the
// episode is stamped `cued` with the rung-3 support's seq. A picture of each rung: docs/completion/018-L2-shots/.
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { ACTION_SPECS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";
import { aboveBarSpot, type BarRect } from "../src/features/bar-spot";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 300_000;
const URL_ON = "/?sim=flooding-model&page=a2p1&claims=1&statements=1&facts=1&tiers=1&situations=1&opening=beside&flood-ladder=1";
const SHOTS = new URL("../../../docs/completion/018-L2-shots/", import.meta.url);
// The bar controls (contracts FLOOD_BAR_ANCHORS), by test id.
const BAR_IDS = ["rain-intensity", "rain-duration", "starting-water-level", "levees-button", "reload-button", "restart-button", "start-stop-button", "time-slider"];
// bar-spot.test.ts's measured box (S9): about 54 px each side of the feet.
const MEASURED = { left: 54, right: 54 };

type Point = { x: number; y: number };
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
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
  return sim;
}

// Playwright's actionability checks first, without clicking; then the student's click.
async function clickCentre(page: Page, l: Locator): Promise<void> {
  await l.click({ trial: true, timeout: 30_000 });
  const b = (await l.boundingBox())!;
  await clickAsStudent(page, b.x + b.width / 2, b.y + b.height / 2);
}

async function boxOf(sim: FrameLocator, testId: string): Promise<BarRect | null> {
  const found = sim.locator(`[data-testid="${testId}"]`);
  if ((await found.count()) === 0) return null;
  const b = await found.first().boundingBox();
  return b && b.width > 0 ? { x: b.x, y: b.y, width: b.width, height: b.height } : null;
}

async function shot(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname });
}

const supportsOf = (rec: any[]) => rec.filter((e) => e.kind === "support");
const dispatchedOf = (rec: any[]) => rec.filter((e) => e.kind === "action-dispatched");

test.use({ viewport: { width: 1440, height: 900 } });

test("flood-ladder=1 on a2p1: a run cut early raises R-slider; the flood ladder looks, points with a ring, walks to the time slider's bar spot and points with a ring; one uptake per support; the student's slider use after it is cued", async ({ page }) => {
  test.setTimeout(LOAD_MS + 240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page);
  expect(await h<any>(page, "floodChooser.status")).toEqual({ source: "situations", delivered: 0, refused: 0, suppressed: 0, pending: 0 });
  expect(await h<any>(page, "floodChooser.ladder")).toMatchObject({ open: null, last: null, budget: { started: 0 } });

  // The student: Start, a few simulated hours, Restart (a cut before any condition).
  await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").length, { timeout: 60_000, intervals: [200] }).toBe(1);
  await floodFrame(page).waitForFunction(() => (window as any).stores.simulation.timeInHours >= 3, undefined, { polling: 100, timeout: 120_000 });
  await clickCentre(page, sim.locator('[data-testid="restart-button"]'));
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "SimulationRestarted"), { timeout: 30_000, intervals: [100] }).toBe(true);
  let rec = await record(page);
  const cut = rec.find((e) => e.kind === "student-event" && e.name === "SimulationEnded" && e.data?.reason === "SimulationRestarted");
  const restarted = rec.find((e) => e.kind === "student-event" && e.name === "SimulationRestarted");
  console.log(`L2 cut: hour ${cut?.data?.outcome?.timeInHours}, seq ${cut?.seq}; restarted seq ${restarted.seq}`);

  // 20 s of nothing: R-slider delivered as the ladder's rung 1 on the time slider.
  await expect.poll(async () => supportsOf(await record(page)).length, { timeout: 30_000, intervals: [250] }).toBe(1);
  rec = await record(page);
  const s1 = supportsOf(rec)[0];
  console.log(`L2 rung 1: ${JSON.stringify(s1)}, ${s1.at - restarted.at} ms after the Restart`);
  expect(s1).toMatchObject({ target: "flood-time-slider", ladderRung: 1, source: "rules", presenter: "hazbot" });
  expect(s1.decisionKey).toMatch(/^R-slider:\d+$/);
  expect(s1.at - restarted.at).toBeGreaterThanOrEqual(19_000);
  await expect.poll(async () => dispatchedOf(await record(page)).some((e) => e.action.type === "lookAt"), { timeout: 10_000, intervals: [100] }).toBe(true);
  await page.waitForTimeout(1_500);
  await shot(page, "rung-1-look");

  // Rung 2: point from where Hazbot stands, with a ring.
  await expect.poll(async () => supportsOf(await record(page)).length, { timeout: 20_000, intervals: [250] }).toBe(2);
  await expect.poll(async () => dispatchedOf(await record(page)).some((e) => e.action.type === "pulse"), { timeout: 10_000, intervals: [100] }).toBe(true);
  await page.waitForTimeout(1_500);
  await expect(page.locator(".pulse-ring").first()).toBeVisible();
  await shot(page, "rung-2-point-ring");

  // Rung 3: walk to the time slider's standing spot above the bar, point with a ring.
  await expect.poll(async () => supportsOf(await record(page)).length, { timeout: 25_000, intervals: [250] }).toBe(3);
  await expect.poll(async () => dispatchedOf(await record(page)).some((e) => e.action.type === "moveTo"), { timeout: 10_000, intervals: [100] }).toBe(true);
  const bar: BarRect[] = [];
  for (const id of BAR_IDS) {
    const b = await boxOf(sim, id);
    if (b) bar.push(b);
  }
  const slider = (await boxOf(sim, "time-slider"))!;
  const frameBox = (await page.locator(SIM).boundingBox())!;
  const rule = aboveBarSpot(slider, bar, MEASURED, { min: frameBox.x + 40, max: frameBox.x + frameBox.width - 40 });
  let foot: Point = { x: NaN, y: NaN };
  await expect
    .poll(
      async () => {
        foot = (await h<{ foot: Point }>(page, "hazbot")).foot;
        return Math.abs(foot.x - rule.x) <= 4 && Math.abs(foot.y - rule.y) <= 8;
      },
      { timeout: 15_000, intervals: [250] },
    )
    .toBe(true);
  await expect.poll(async () => dispatchedOf(await record(page)).filter((e) => e.action.type === "pulse").length, { timeout: 10_000, intervals: [100] }).toBe(2);
  await page.waitForTimeout(1_000);
  foot = (await h<{ foot: Point }>(page, "hazbot")).foot;
  console.log(`L2 rung 3: foot ${JSON.stringify(foot)}, the rule's spot ${JSON.stringify(rule)}, slider ${JSON.stringify(slider)}`);
  expect(Math.abs(foot.x - rule.x)).toBeLessThanOrEqual(4);
  expect(Math.abs(foot.y - rule.y)).toBeLessThanOrEqual(8);
  expect(foot.y).toBeLessThanOrEqual(slider.y);
  await expect(page.locator(".pulse-ring").first()).toBeVisible();
  await shot(page, "rung-3-walk-point-ring");

  // The episode times out: one uptake per support, the ring cleared, Hazbot home.
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "uptake").length, { timeout: 25_000, intervals: [250] }).toBe(3);
  await expect.poll(async () => dispatchedOf(await record(page)).some((e) => e.action.type === "clearPulse"), { timeout: 10_000, intervals: [100] }).toBe(true);
  rec = await record(page);
  const supports = supportsOf(rec);
  expect(supports.map((s) => [s.target, s.ladderRung, s.source, s.decisionKey])).toEqual([1, 2, 3].map((r) => ["flood-time-slider", r, "rules", s1.decisionKey]));
  expect(rec.filter((e) => e.kind === "uptake").map((u) => [u.supportSeq, u.outcome])).toEqual(supports.map((s) => [s.seq, "timed-out"]));
  const actions = dispatchedOf(rec).map((e) => e.action);
  // Rung 1: lookAt. Rung 2: pointAt, pulse. Rung 3: moveTo, pointAt, pulse, recorded in the order they ran: the pulse
  // (its own channel) may run while Hazbot is still walking, so within rung 3 only "moveTo before pointAt" is ordered.
  const types = actions.map((a) => a.type);
  expect(types.slice(0, 3)).toEqual(["lookAt", "pointAt", "pulse"]);
  expect([...types.slice(3, 6)].sort()).toEqual(["moveTo", "pointAt", "pulse"]);
  expect(types.indexOf("moveTo", 3)).toBeLessThan(types.indexOf("pointAt", 3));
  expect(types.slice(6)).toEqual(["goHome", "clearPulse"]);
  // Every pointAt has a pulse on the same anchor within its own rung.
  for (const [from, to] of [[1, 3], [3, 6]]) {
    const rung = actions.slice(from, to);
    for (const a of rung.filter((x) => x.type === "pointAt")) expect(rung.some((x) => x.type === "pulse" && x.anchor === a.target?.id), `rung ${from}-${to}`).toBe(true);
  }
  expect(dispatchedOf(rec).every((e) => e.source === "rules" && (ACTION_SPECS as any)[e.action.type]?.tier === "indicate")).toBe(true);
  expect(actions.filter((a) => a.type === "say" || a.type === "setPrompt")).toEqual([]);
  expect(supports.every((s) => s.words === undefined)).toBe(true);
  expect(rec.filter((e) => e.kind === "action-rejected")).toEqual([]);
  console.log(`L2 decisions: ${JSON.stringify(await h<any[]>(page, "floodChooser.decisions"))}`);
  console.log(`L2 ladder: ${JSON.stringify(await h<any>(page, "floodChooser.ladder"))}`);
  await page.waitForTimeout(1_500);
  await shot(page, "after-home");

  // Within the grace period after the episode (LADDER_TIMING.uptakeGraceMs, 10 s): the student moves the time slider.
  // The student drags the slider's thumb to day 2's mark (as flood-live-reads-probe.spec.ts scrubTo does).
  const root = sim.locator('[data-testid="time-slider"]');
  const mark = (await root.locator(".MuiSlider-markLabel").filter({ hasText: /^2$/ }).first().boundingBox())!;
  const thumb = (await root.locator(".MuiSlider-thumb").first().boundingBox())!;
  const from = { x: thumb.x + thumb.width / 2, y: thumb.y + thumb.height / 2 };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(mark.x + mark.width / 2, from.y, { steps: 10 });
  await page.mouse.up();
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "TimeSliderChanged"), { timeout: 8_000, intervals: [100] }).toBe(true);
  rec = await record(page);
  const slid = rec.find((e) => e.kind === "student-event" && e.name === "TimeSliderChanged");
  console.log(`L2 slider: ${JSON.stringify(slid)}`);
  expect(slid).toMatchObject({ actor: "student", assistance: "cued", supportSeq: supports[2].seq });
  expect(errors).toEqual([]);
});
