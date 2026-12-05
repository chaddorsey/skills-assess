// Plan 014, unit E1: the end-to-end flood moment. A recorded proposer picks
// from the flood claims menu at flood's triggers on A2P1 and the page carries
// out each pick, checked against the menu at that moment
// (docs/plans/2026-12-04-014-feat-flood-chooser-plan.md, units T1 to P1).
//
// Switch off: without `claims=1`, or without `model=`, nothing of the chooser
// exists: no `window.__hazbot.floodChooser`, no entry with source `model`, no
// `support`.
//
// The moment, `statements=1&claims=1&model=recorded:flood-demo-a2p1`
// (fixtures/claims-map/proposals/flood-demo-a2p1.json):
//  - THE TEST, as the student, slides Amount of Rain to Heavy. The file's
//    `setting-changed` item fires: pick attend:hazbot for ST-F-008, carried out
//    as lookAt and pointAt at anchor:rain-duration (Storm Duration), source
//    model, through the single gate. No support (a pointing pick writes none).
//    The file has no moveTo: Hazbot points from where it stands. (Owner ruling
//    17, bar-spot.ts, places Hazbot ABOVE the bar only when it moves to a bar
//    control, flood-actions.spec.ts; nothing here moves it, so that placement
//    is not exercised and Hazbot's position is logged, not asserted.)
//  - The test presses Start: `run-started` fires a goHome, source model.
//  - The run ends by itself: within 10 s the record gains, in order, one
//    `support` (rival, ST-F-005, rung 6, model, activity), the card's posing
//    of ST-F-005 (the approved row's words, supportSeq = the support's seq),
//    and one `action-rejected` for the ST-F-019 item (the code and reason
//    unit X1 pinned). The card shows the row's words.
//  - The test answers Disagree citing run 1: the answer is prompted-content
//    with the support's seq; one `uptake taken` follows; ST-F-005 leaves the
//    claims within reach.
// Nothing of ours presses a control: every dispatched action is of a tier
// other than operate, and every student event is the student's.
// Screenshots: docs/completion/014-E1-shots/.
//
// Timeouts are flood-statement.spec.ts's (LOAD_MS, RUN_MS): a flood load
// takes 75-261 s and a whole run 821-930 s headless on a loaded machine.
// Playwright rule (owner ruling 7): one run at a time, --workers=1.
import { mkdirSync } from "node:fs";
import { loadavg } from "node:os";
import type { Frame, FrameLocator, Page } from "@playwright/test";
import { ACTION_SPECS, FLOOD_STATEMENTS, PROPOSAL_REJECTIONS, type ActionType } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 900_000;
const RUN_MS = 2 * 930_000;
const SHOTS = new URL("../../../docs/completion/014-E1-shots/", import.meta.url);
const ST = "ST-F-005";
const ROW = FLOOD_STATEMENTS.find((r) => r.id === ST)!;
const FILE = "flood-demo-a2p1";
const MOMENT = `&statements=1&claims=1&model=recorded:${FILE}`;
// Pinned by unit X1 (apps/activity/src/engine/external/flood.test.ts, "(5)").
const ST_F_019_CODE = "pick-not-within-reach";
const ST_F_019_REASON = "pick-not-within-reach: ST-F-019 is not within reach on page a2p1: page in-part-only";
const RAIN_DURATION = { kind: "anchor", id: "rain-duration" };
const notes: Record<string, unknown> = {};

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
const shot = async (page: Page, name: string) => {
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname });
};
const studentEvents = async (page: Page, name: string) => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const fromModel = (rec: readonly any[]) => rec.filter((e) => e.source === "model" || e.kind === "support" || e.kind === "uptake");

// flood-runs.spec.ts's helper: clicks a MUI slider's mark, as a student does.
async function slideTo(page: Page, sim: FrameLocator, testId: string, label: string): Promise<void> {
  const root = sim.locator(`[data-testid="${testId}"]`);
  const mark = (await root.locator(".MuiSlider-markLabel", { hasText: label }).first().boundingBox())!;
  const rail = (await root.locator(".MuiSlider-rail").boundingBox())!;
  await page.mouse.click(mark.x + mark.width / 2, rail.y + rail.height / 2);
}

// flood-statement.spec.ts's boot, plus Hazbot on the stage (the chooser points).
async function boot(page: Page, query: string) {
  await page.goto(`/?sim=flooding-model&page=a2p1${query}`);
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect
    .poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] })
    .toBe(true);
  await expect(start).toBeEnabled({ timeout: 300_000 });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
  expect(await h<boolean>(page, "hazbotReady")).toBe(true);
  return { sim, start };
}

test.use({ viewport: { width: 1440, height: 900 } });

test.afterAll(() => {
  console.log(`E1-NOTES ${JSON.stringify(notes)}`);
});

test("switch off: without claims=1, or without model=, there is no flood chooser and nothing acts as source model", async ({ page }) => {
  test.setTimeout(2 * LOAD_MS + 120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  for (const query of [`&statements=1&model=recorded:${FILE}`, "&statements=1&claims=1"]) {
    await boot(page, query);
    expect(await page.evaluate(() => (window as any).__hazbot.floodChooser), query).toBeUndefined();
    expect(await page.evaluate(() => (window as any).__hazbot.floodChooserRefused), query).toBeUndefined();
    const rec = await record(page);
    expect(rec.filter((e) => e.source === "model"), query).toEqual([]);
    expect(rec.filter((e) => e.kind === "support"), query).toEqual([]);
  }
  expect(errors).toEqual([]);
});

test("the moment on A2P1: the chooser points at Storm Duration, poses ST-F-005 after the natural run with a support, refuses ST-F-019; the answer is taken", async ({ page }) => {
  test.setTimeout(LOAD_MS + RUN_MS + 600_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  notes.loadAtStart = loadavg()[0]!.toFixed(2);
  const t0 = Date.now();
  const { sim, start } = await boot(page, MOMENT);
  notes.loadS = Math.round((Date.now() - t0) / 1000);

  // Mounted, nothing fired yet, nothing of the model's in the record.
  expect(await h<any>(page, "floodChooser.proposer")).toEqual({ name: FILE, note: `replaying recorded proposals ${FILE}`, total: 4, fired: 0, results: [] });
  expect(fromModel(await record(page))).toEqual([]);
  const home = await h<any>(page, "hazbot");

  // ---- the student slides Amount of Rain to Heavy
  await slideTo(page, sim, "rain-intensity", "Heavy");
  await expect.poll(async () => (await studentEvents(page, "RainIntensityUpdated")).length, { timeout: 60_000 }).toBe(1);
  const rain = (await studentEvents(page, "RainIntensityUpdated"))[0];
  expect(rain).toMatchObject({ actor: "student", data: { value: "Heavy" } });
  const pointing = async () => (await record(page)).filter((e) => e.seq > rain.seq && e.kind === "action-dispatched" && e.source === "model");
  await expect.poll(async () => (await pointing()).length, { timeout: 30_000, intervals: [250] }).toBe(2);
  expect((await pointing()).map((e) => e.action)).toEqual([
    { type: "lookAt", target: RAIN_DURATION },
    { type: "pointAt", target: RAIN_DURATION },
  ]);
  await page.waitForTimeout(1500); // the point pose settles
  await shot(page, "hazbot-points-at-storm-duration");
  let rec = await record(page);
  expect(rec.filter((e) => e.kind === "support")).toEqual([]);
  expect(rec.filter((e) => e.kind === "action-rejected")).toEqual([]);
  notes.pointing = { rainSeq: rain.seq, dispatched: (await pointing()).map((e) => `${e.seq} ${e.action.type}`), hazbotHome: home, hazbotPointing: await h<any>(page, "hazbot") };

  // ---- Start: goHome
  await start.click();
  await expect.poll(async () => (await studentEvents(page, "SimulationStarted")).length, { timeout: 300_000, intervals: [1000] }).toBe(1);
  const started = (await studentEvents(page, "SimulationStarted"))[0];
  await expect
    .poll(async () => (await record(page)).filter((e) => e.seq > started.seq && e.kind === "action-dispatched" && e.source === "model").map((e) => e.action), { timeout: 30_000, intervals: [250] })
    .toEqual([{ type: "goHome" }]);
  notes.started = { seq: started.seq, data: started.data };

  // ---- the run ends by itself
  const runStart = Date.now();
  await expect
    .poll(async () => (await studentEvents(page, "SimulationEnded")).some((e) => e.data?.reason === "ByItself"), { timeout: RUN_MS, intervals: [5000] })
    .toBe(true);
  notes.runS = Math.round((Date.now() - runStart) / 1000);
  const end = (await studentEvents(page, "SimulationEnded")).find((e) => e.data?.reason === "ByItself");
  const after = async () => (await record(page)).filter((e) => e.seq > end.seq && ["support", "statement", "action-rejected"].includes(e.kind));
  await expect.poll(async () => (await after()).map((e) => e.kind), { timeout: 10_000, intervals: [250] }).toEqual(["support", "statement", "action-rejected"]);
  const [support, posing, refused] = await after();
  expect(support).toEqual({ seq: expect.any(Number), at: expect.any(Number), rung: "a2p1", kind: "support", intent: "rival", target: ST, ladderRung: 6, source: "model", presenter: "activity" });
  expect(posing).toEqual({ seq: expect.any(Number), at: expect.any(Number), rung: "a2p1", kind: "statement", statementId: ST, presenter: "activity", words: ROW.words, response: null, supportSeq: support.seq });
  expect(refused).toMatchObject({ kind: "action-rejected", source: "model", code: PROPOSAL_REJECTIONS[ST_F_019_CODE], reason: ST_F_019_REASON });
  expect(support.seq).toBeLessThan(posing.seq);
  expect(posing.seq).toBeLessThan(refused.seq);

  // The card in the left column shows the row's words.
  const card = page.getByTestId("statement-card");
  await expect(card).toBeVisible();
  await expect(page.getByTestId("statement-card-text")).toHaveText(ROW.words);
  expect(await card.evaluate((el) => el.parentElement?.dataset.testid)).toBe("thinking-region");
  await shot(page, "card-st-f-005");

  // ---- the student answers Disagree, citing run 1
  await page.getByTestId("statement-disagree").click();
  await card.getByRole("combobox", { name: "Which run is your evidence?" }).selectOption("1");
  await page.getByTestId("statement-use-run").click();
  await expect(page.getByTestId("statement-status")).toHaveText("Saved. You can answer again.");
  rec = await record(page);
  const answer = rec.find((e) => e.kind === "statement" && e.posedSeq === posing.seq && e.response !== null);
  expect(answer).toMatchObject({ statementId: ST, response: "disagree", evidence: [{ kind: "run", run: 1 }], assistance: "prompted-content", supportSeq: support.seq, posedSeq: posing.seq });
  const uptakes = rec.filter((e) => e.kind === "uptake");
  expect(uptakes).toEqual([{ seq: expect.any(Number), at: expect.any(Number), rung: "a2p1", kind: "uptake", supportSeq: support.seq, outcome: "taken" }]);
  expect(uptakes[0].seq).toBeGreaterThan(answer.seq);
  const snap = await h<any>(page, "floodChooser.snapshot");
  expect(snap.claims.reach.withinReach).not.toContain(ST);

  // Every item fired once; what each came to.
  const status = await h<any>(page, "floodChooser.proposer");
  expect(status).toMatchObject({ name: FILE, total: 4, fired: 4 });
  expect(status.results.map((x: any) => [x.when, x.result.ok, x.result.ok ? null : x.result.code])).toEqual([
    ["setting-changed", true, null],
    ["run-started", true, null],
    ["run-ended", true, null],
    ["run-ended", false, ST_F_019_CODE],
  ]);

  // Nothing of ours operated the simulation; every student event is the student's.
  rec = await record(page);
  const tiers = rec.filter((e) => e.kind === "action-dispatched").map((e) => ACTION_SPECS[e.action.type as ActionType].tier);
  expect(tiers).not.toContain("operate");
  expect(rec.filter((e) => e.kind === "action-dispatched").map((e) => `${e.source} ${e.action.type}`)).toEqual(["model lookAt", "model pointAt", "model goHome"]);
  expect(rec.filter((e) => e.kind === "student-event" && e.actor !== "student")).toEqual([]);
  notes.timeline = rec
    .filter((e) => (e.kind === "student-event" && /^(Simulation|RainIntensity)/.test(e.name)) || ["support", "statement", "action-dispatched", "action-rejected", "uptake"].includes(e.kind))
    .map((e) => `${e.seq} ${e.kind === "student-event" ? `${e.name}(${e.assistance})` : e.kind === "support" ? `support:${e.intent}/${e.target}/r${e.ladderRung}/${e.source}` : e.kind === "statement" ? `statement:${e.statementId}:${e.response ?? "posed"}:support ${e.supportSeq}` : e.kind === "uptake" ? `uptake:${e.supportSeq}:${e.outcome}` : e.kind === "action-rejected" ? `rejected:${e.code}` : `${e.action.type}/${e.source}`}`);
  notes.loadAtEnd = loadavg()[0]!.toFixed(2);
  expect(errors).toEqual([]);
});
