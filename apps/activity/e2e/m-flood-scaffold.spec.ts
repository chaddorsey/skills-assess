// Plan 018, unit X1 (docs/completion/018-X1.md): the milestone spec. One scripted student path on a2p1 with every
// switch on and `drafts=1`, played by the test as a student's hand (tools/e2e/pointer.ts clickAsStudent after
// Playwright's actionability check). The spec never calls a debug handle to make something happen; it only reads
// (`record`, `statement.card`, `statement.runs`, `statement.revisits`, `floodChooser.decisions/ladder/status`,
// `flood.seenEnough`, `flood.snapshot` with `tiers` and `claimTiers`, the *Refused flags). The reporting items are
// derived in Node from the page's own record by the product's own pure code.
//
// URL: every switch of plan 018 is on. `situations=1` needs `claims=1&statements=1&facts=1&tiers=1`; then `ask=1`,
// `revisit=1`, `glosses=1`, `resources=1`, `flood-ladder=1`, `drafts=1`; `opening=beside` because plan 007 amendment
// 11 refuses any card before a completed run.
//
// The path, with where the product made it differ from the plan's one-line Goal (each recorded in the note):
//  V1 (page load 1; the budget is two moves a visit, one a card, so each card below needs a visit of its own and the
//     student's page reload is the visit boundary)
//   1. Heavy rain, a 3-day storm, Start; watched past the peak (hour 104); paused.
//   2. R-card poses ST-F-042 (ST-F-001's card is refused: its statement is not on a2p1). ADAPTED: the card has no run
//      to cite while run 1 is open ("No run has finished yet"), so the student resumes and run 1 ends by itself.
//   3. Agree, citing run 1.   4. A "Why?" reply.
//   5. A second run (Restart, Start) cut early by Restart at hour 3.
//   6. R-slider: Hazbot's point at the time slider, climbing the flood ladder to a ring (rungs 1 to 3).
//  V2 (reload; visit 2)
//   7. A second card. Plan 020, unit PA1 (own claims first): the second card is R-card on ST-F-005, a2p1's OWN claim,
//      ahead of R-revisit on ST-F-042 (a repeat: pages a1p7, a2p1, a5p2), which is suppressed by the run's one card.
//      The student chooses Agree and "I haven't seen this happen". (Was: R-revisit on ST-F-042, by row priority.)
//  V3 (reload; visit 3)
//   8. A third run (Heavy, 3-day) ends by itself; it is the run the brought-back card names.
//   9. R-revisit brings ST-F-042 back beside it (its latest answer is V1's, and runs 2 and V2's have since finished:
//      the revisit spacing is met; ST-F-005's revisit is held, no run between its V2 answer and run 3): the student
//      disagrees citing it and replies to "Why?". With it, R-display for ST-F-001 climbs the ladder at the time
//      slider to a ring (the visit's second move).
//  Plan 020, unit PA1 also: in V1 the early-cut run 2 has a card budget of its own, so R-suggest (ST-F-042) is
//  carried and refused by the page (ST-F-042 is already evidenced by the cited run 1): one more action-rejected.
//  The student never presses Restart before a reload: the reload alone starts the next run afresh (defect 1, fixed).
//  10. The record's moments, tiers and items as the expectation below says.
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { ACTION_SPECS } from "@hazbot/contracts";
import { readRecord } from "@hazbot/reporting";
import { floodExtractor } from "../src/sims/flooding-model/reporting/extractor";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 300_000;
const RUN_MS = 300_000;
const URL_ON =
  "/?sim=flooding-model&page=a2p1&claims=1&statements=1&facts=1&tiers=1&situations=1&ask=1&revisit=1&glosses=1&resources=1&flood-ladder=1&drafts=1&opening=beside";
const SHOTS = new URL("../../../docs/completion/018-X1-shots/", import.meta.url);
const REFUSED = ["engineRefused", "floodChooserRefused", "factsRefused", "statementsRefused", "glossesRefused", "resourcesRefused"];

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

async function boot(page: Page, load: boolean): Promise<FrameLocator> {
  if (load) await page.goto(URL_ON);
  else await page.reload();
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [500] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
  await expect(page.getByTestId("surface")).toHaveAttribute("data-statements", "flood");
  return sim;
}

// Playwright's actionability checks first (without clicking), then the student's click.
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
const pressStartStop = (page: Page, sim: FrameLocator) => clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
const pressRestart = (page: Page, sim: FrameLocator) => clickCentre(page, sim.locator('[data-testid="restart-button"]'));
async function shot(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname });
}
const supportsOf = (rec: any[], from = 0) => rec.filter((e) => e.kind === "support" && e.seq > from);
const dispatchedOf = (rec: any[]) => rec.filter((e) => e.kind === "action-dispatched");
const named = (rec: any[], name: string, from = 0) => rec.filter((e) => e.seq > from && e.kind === "student-event" && e.name === name);
const naturalEnds = (rec: any[], from = 0) => named(rec, "SimulationEnded", from).filter((e) => e.data?.reason === "ByItself");

// Waits until the ladder has no open episode.
async function ladderSettled(page: Page): Promise<void> {
  await expect.poll(async () => (await h<any>(page, "floodChooser.ladder")).open, { timeout: 90_000, intervals: [500] }).toBeNull();
}
const momentLines = async (page: Page): Promise<string[]> =>
  (await h<any>(page, "flood.seenEnough")).moments.map((m: any) => `${m.claim} ${m.condition} run ${m.run} ${m.how}`);

test.use({ viewport: { width: 1440, height: 900 } });

test("every flood switch on, drafts=1, a2p1: a paused Heavy 3-day run raises R-card; Agree citing run 1 and a Why?; a run cut early raises the ladder to a ring; the second card is R-revisit, answered not seen yet; the run it names; the claim brought back; the record's moments, tiers and items", async ({ page }) => {
  test.setTimeout(3 * LOAD_MS + 3 * RUN_MS + 600_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));

  // ---------------------------------------------------------------- V1
  let sim = await boot(page, true);
  for (const flag of REFUSED) expect(await page.evaluate((f) => (window as any).__hazbot[f] ?? null, flag), flag).toBeNull();
  expect(await h<any>(page, "floodChooser.status")).toEqual({ source: "situations", delivered: 0, refused: 0, suppressed: 0, pending: 0 });

  // 1. Heavy, Long (3 days), Start; the first gloss (amount of rain) is on screen after the slider act.
  await slideTo(page, sim, "rain-intensity", "Heavy");
  await expect(page.getByTestId("gloss").first()).toBeVisible({ timeout: 10_000 });
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): the gloss rows are approved, unmarked (was: toContainText("[draft]")).
  await expect(page.getByTestId("gloss").first()).not.toContainText("[draft]");
  await shot(page, "01-gloss-amount-of-rain");
  await pickStorm(page, sim, "Long");
  await expect.poll(() => floodFrame(page).evaluate(() => (window as any).stores.simulation.rainDurationInDays), { timeout: 60_000 }).toBe(3);
  await pressStartStop(page, sim);
  await expect.poll(async () => named(await record(page), "SimulationStarted").length, { timeout: 60_000, intervals: [200] }).toBe(1);
  const start1 = named(await record(page), "SimulationStarted")[0];
  expect(start1.data).toMatchObject({ rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium" });
  // Watched past the peak (hour 96), then paused.
  await floodFrame(page).waitForFunction(() => (window as any).stores.simulation.timeInHours >= 104, undefined, { polling: 100, timeout: RUN_MS });
  await pressStartStop(page, sim);
  await expect.poll(async () => named(await record(page), "SimulationStopped").length, { timeout: 30_000, intervals: [100] }).toBe(1);
  let rec = await record(page);
  const stop1 = named(rec, "SimulationStopped")[0];
  const pause1 = rec.find((e) => e.kind === "time-course" && e.readAt === "pause" && e.endedSeq === stop1.seq);
  expect(pause1).toBeTruthy();
  await shot(page, "02-run1-paused");

  // 2. Within 25 s: exactly one support, R-card for ST-F-042; ST-F-001's card refused (not on a2p1).
  await expect.poll(async () => supportsOf(await record(page)).length, { timeout: 25_000, intervals: [250] }).toBe(1);
  rec = await record(page);
  const cardSupport = supportsOf(rec)[0];
  expect(cardSupport).toMatchObject({ source: "rules", target: "ST-F-042", ladderRung: 6, presenter: "activity", decisionKey: `R-card:${pause1.seq}` });
  expect(cardSupport.at - stop1.at).toBeLessThanOrEqual(25_000);
  expect(rec.filter((e) => e.kind === "action-rejected").map((e) => [e.source, e.action?.decisionKey, e.action?.proposal?.pick?.claim])).toEqual([["rules", `R-card:${pause1.seq}`, "ST-F-001"]]);
  const posing1 = rec.find((e) => e.kind === "statement" && e.response === null && e.statementId === "ST-F-042");
  expect(posing1).toMatchObject({ supportSeq: cardSupport.seq });
  await expect(page.getByTestId("statement-card")).toHaveAttribute("data-statement", "ST-F-042");
  // The paused run is open, so the card has no run to cite yet (what the product does; see the note).
  // Plan 020 PA4 (merged into flood-engine; met here by PA1's merge): the picker now offers the paused run that raised
  // the card, labelled unfinished, so the card has a run to point to (was `noRun: true, runs: []`). The student still
  // resumes and lets run 1 end, as before.
  const card1 = await h<any>(page, "statement.card");
  console.log(`X1 card at the pause: ${JSON.stringify(card1)}`);
  expect(card1).toMatchObject({ statementId: "ST-F-042", mode: "ask", noRun: false });
  await shot(page, "03-card-posed-at-the-pause");

  // The student resumes and run 1 ends by itself, so there is a run to cite.
  await pressStartStop(page, sim);
  await expect.poll(async () => naturalEnds(await record(page)).length, { timeout: RUN_MS, intervals: [500] }).toBe(1);
  await expect.poll(async () => (await h<any>(page, "statement.card")).runs, { timeout: 15_000, intervals: [250] }).toEqual([1]);
  expect(await h<any>(page, "statement.runs")).toMatchObject([{ run: 1, label: "Run 1" }]);

  // 3. Agree, citing run 1.   4. "Why?".
  await page.getByTestId("statement-agree").click();
  await page.getByTestId("statement-run").selectOption("1");
  await shot(page, "04-agree-citing-run-1");
  await page.getByTestId("statement-use-run").click();
  await expect(page.getByTestId("statement-why")).toBeVisible();
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): approved, unmarked (was "Why? [draft]").
  await expect(page.getByTestId("statement-why-prompt")).toHaveText("Why?");
  await page.getByTestId("statement-why-text").fill("an invented reason");
  await shot(page, "05-why");
  await page.getByTestId("statement-why-save").click();
  await expect(page.getByTestId("statement-why")).toBeHidden();
  rec = await record(page);
  const stance1 = rec.find((e) => e.kind === "statement" && e.response === "agree" && e.statementId === "ST-F-042");
  expect(stance1).toMatchObject({ posedSeq: posing1.seq, evidence: [{ kind: "run", run: 1 }], assistance: "prompted-content", supportSeq: cardSupport.seq });
  expect(stance1.noEvidence ?? null).toBeNull();
  expect(rec.filter((e) => e.kind === "rationale")).toMatchObject([{ stanceSeq: stance1.seq, question: "Why?", text: "an invented reason", assistance: "prompted-neutral", supportSeq: null }]);
  console.log(`X1 v1 uptakes: ${JSON.stringify(rec.filter((e) => e.kind === "uptake"))}`);

  // 5. A second run, cut early: Restart, Start, hour 3, Restart.
  await pressRestart(page, sim);
  await expect.poll(async () => named(await record(page), "SimulationRestarted").length, { timeout: 30_000, intervals: [100] }).toBeGreaterThanOrEqual(1);
  const startsBefore = named(await record(page), "SimulationStarted").length;
  await pressStartStop(page, sim);
  await expect.poll(async () => named(await record(page), "SimulationStarted").length, { timeout: 60_000, intervals: [200] }).toBe(startsBefore + 1);
  await floodFrame(page).waitForFunction(() => (window as any).stores.simulation.timeInHours >= 3, undefined, { polling: 100, timeout: 120_000 });
  const restartsBefore = named(await record(page), "SimulationRestarted").length;
  await pressRestart(page, sim);
  await expect.poll(async () => named(await record(page), "SimulationRestarted").length, { timeout: 30_000, intervals: [100] }).toBe(restartsBefore + 1);
  rec = await record(page);
  const run2Start = named(rec, "SimulationStarted").at(-1);
  const cut2 = rec.find((e) => e.kind === "student-event" && e.name === "SimulationEnded" && e.data?.reason === "SimulationRestarted" && e.seq > run2Start.seq);
  const cutRead = rec.find((e) => e.kind === "time-course" && e.readAt === "cut" && e.endedSeq === cut2.seq);
  console.log(`X1 cut run: hour ${cut2.data?.outcome?.timeInHours}, seq ${cut2.seq}, read ${cutRead ? cutRead.seq : "none"}`);
  expect(supportsOf(rec).length).toBe(1);

  // 6. R-slider: 20 s of nothing, then the ladder's three rungs on the time slider.
  await expect.poll(async () => supportsOf(await record(page)).length, { timeout: 40_000, intervals: [250] }).toBe(2);
  await expect.poll(async () => dispatchedOf(await record(page)).some((e) => e.action.type === "lookAt"), { timeout: 10_000, intervals: [100] }).toBe(true);
  await expect.poll(async () => supportsOf(await record(page)).length, { timeout: 25_000, intervals: [250] }).toBe(3);
  await expect.poll(async () => dispatchedOf(await record(page)).some((e) => e.action.type === "pulse"), { timeout: 10_000, intervals: [100] }).toBe(true);
  await page.waitForTimeout(1_500);
  await expect(page.locator(".pulse-ring").first()).toBeVisible();
  await shot(page, "06-slider-point-with-ring");
  await expect.poll(async () => supportsOf(await record(page)).length, { timeout: 25_000, intervals: [250] }).toBe(4);
  await expect.poll(async () => dispatchedOf(await record(page)).filter((e) => e.action.type === "pulse").length, { timeout: 10_000, intervals: [100] }).toBe(2);
  await page.waitForTimeout(1_500);
  await shot(page, "07-slider-walk-and-ring");
  await ladderSettled(page);
  await expect.poll(async () => dispatchedOf(await record(page)).some((e) => e.action.type === "clearPulse"), { timeout: 15_000, intervals: [250] }).toBe(true);
  rec = await record(page);
  const slider = supportsOf(rec).slice(1);
  console.log(`X1 slider supports: ${JSON.stringify(slider)}`);
  expect(slider.map((s) => [s.target, s.ladderRung, s.source])).toEqual([1, 2, 3].map((r) => ["flood-time-slider", r, "rules"]));
  expect(new Set(slider.map((s) => s.decisionKey)).size).toBe(1);
  expect(slider[0].decisionKey).toBe(`R-slider:${cut2.seq}`);
  const decisions1 = await h<any[]>(page, "floodChooser.decisions");
  console.log(`X1 v1 decisions: ${JSON.stringify(decisions1)}`);
  // Plan 020, unit PA1 (D4 per run, the owner: "3) yes -- per run and four"): run 2 (the early cut) has a budget of
  // its own, so R-suggest is no longer suppressed by run 1's card. Was:
  //   ["R-first-run", "did it unaided first (a run started)"],
  //   ["R-suggest", "budget: one card already this visit"],
  expect(decisions1.filter((d) => d.outcome === "suppressed").map((d) => [d.row, d.why])).toEqual([
    ["R-first-run", "did it unaided first (a run started)"],
  ]);
  // Plan 020, unit PA1: R-suggest is carried and refused (no support; the slider's supports are unchanged).
  expect(decisions1.filter((d) => d.row === "R-suggest").map((d) => [d.claim, d.outcome])).toEqual([["ST-F-042", "refused"]]);

  // ---------------------------------------------------------------- V2: the student reloads the page (a new visit)
  const v1Length = rec.length;
  sim = await boot(page, false);
  rec = await record(page);
  expect(rec.slice(v1Length).map((e) => e.kind).slice(0, 2)).toEqual(["session", "rung"]);
  const visit2 = rec[v1Length + 1].seq;
  await slideTo(page, sim, "rain-intensity", "Heavy");
  // After a reload the simulation's own default storm is 2 days (Medium): the student leaves it as it is.
  await expect.poll(() => floodFrame(page).evaluate(() => (window as any).stores.simulation.rainDurationInDays), { timeout: 60_000 }).toBe(2);
  await pressStartStop(page, sim);
  await expect.poll(async () => naturalEnds(await record(page), visit2).length, { timeout: RUN_MS, intervals: [500] }).toBe(1);
  rec = await record(page);
  const start2 = named(rec, "SimulationStarted", visit2)[0];
  const end2 = naturalEnds(rec, visit2)[0];
  expect(start2.data).toMatchObject({ rainIntensity: "heavy", stormDuration: 2, startingWaterLevel: "medium" });
  const read2 = rec.find((e) => e.kind === "time-course" && e.seq > end2.seq);
  expect(read2).toBeTruthy();

  // 7. The second card. Plan 020, unit PA1 (own claims first): R-card on ST-F-005 (a2p1's own claim) ahead of the
  // revisit of ST-F-042 (a repeat). Was: R-revisit on ST-F-042 (decisionKey R-revisit:<read2>), with the revisit
  // lines "You said this earlier: Agree", "Run 1", "A newer run: Run 2: ...", "What do you think now?".
  await expect.poll(async () => supportsOf(await record(page), visit2).length, { timeout: 60_000, intervals: [250] }).toBeGreaterThanOrEqual(1);
  rec = await record(page);
  const card2 = supportsOf(rec, visit2)[0];
  expect(card2).toMatchObject({ source: "rules", target: "ST-F-005", ladderRung: 6, presenter: "activity", decisionKey: `R-card:${read2.seq}` });
  const posing2 = rec.find((e) => e.kind === "statement" && e.response === null && e.seq > card2.seq);
  expect(posing2).toMatchObject({ statementId: "ST-F-005", supportSeq: card2.seq });
  await expect(page.getByTestId("statement-card")).toHaveAttribute("data-statement", "ST-F-005");
  await expect(page.getByTestId("statement-revisit-earlier")).toHaveCount(0);
  expect((await h<any[]>(page, "floodChooser.decisions")).filter((d) => d.row === "R-revisit").map((d) => [d.claim, d.outcome, d.why])).toEqual([["ST-F-042", "suppressed", "budget: one card already this run"]]);
  await shot(page, "08-second-card-own-claim");
  await page.getByTestId("statement-agree").click();
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): W2-not-seen B, approved, unmarked (was "I haven't seen it yet [draft]").
  await expect(page.getByTestId("statement-not-seen")).toHaveText("I haven't seen this happen");
  await page.getByTestId("statement-not-seen").click();
  await expect(page.getByTestId("statement-why")).toBeVisible();
  await page.getByTestId("statement-why-skip").click();
  await expect(page.getByTestId("statement-why")).toBeHidden();
  rec = await record(page);
  const stance2 = rec.find((e) => e.kind === "statement" && e.posedSeq === posing2.seq && e.response !== null);
  // Plan 020, unit PA1: on ST-F-005 (was ST-F-042).
  expect(stance2).toMatchObject({ statementId: "ST-F-005", response: "agree", evidence: [], noEvidence: "not-seen-yet", supportSeq: card2.seq });
  console.log(`X1 v2 supports: ${JSON.stringify(supportsOf(rec, visit2))}`);
  await ladderSettled(page);
  // The student leaves with the run ended by itself and no Restart: the reload alone starts the next run afresh
  // (the note's defect 1, fixed: run-lifecycle.ts `observeSession`).
  expect(named(await record(page), "SimulationRestarted", visit2)).toHaveLength(0);
  console.log(`X1 v2 decisions: ${JSON.stringify(await h<any[]>(page, "floodChooser.decisions"))}`);

  // ---------------------------------------------------------------- V3: reload again (a third visit)
  const v2Length = (await record(page)).length;
  sim = await boot(page, false);
  rec = await record(page);
  expect(rec.slice(v2Length).map((e) => e.kind).slice(0, 2)).toEqual(["session", "rung"]);
  const visit3 = rec[v2Length + 1].seq;
  await slideTo(page, sim, "rain-intensity", "Heavy");
  await pickStorm(page, sim, "Long");
  await expect.poll(() => floodFrame(page).evaluate(() => (window as any).stores.simulation.rainDurationInDays), { timeout: 60_000 }).toBe(3);
  await pressStartStop(page, sim);
  await expect.poll(async () => naturalEnds(await record(page), visit3).length, { timeout: RUN_MS, intervals: [500] }).toBe(1);

  // 8. The run it names: run 3.   9. The claim brought back beside it.
  rec = await record(page);
  const start3 = named(rec, "SimulationStarted", visit3)[0];
  const end3 = naturalEnds(rec, visit3)[0];
  expect(start3.data).toMatchObject({ rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium" });
  const read3 = rec.find((e) => e.kind === "time-course" && e.seq > end3.seq);
  expect(read3).toBeTruthy();
  expect(await h<any[]>(page, "flood.timeCourseLog")).toContainEqual({ endedSeq: end3.seq, written: read3.seq });
  await expect.poll(async () => supportsOf(await record(page), visit3).length, { timeout: 60_000, intervals: [250] }).toBeGreaterThanOrEqual(1);
  rec = await record(page);
  const card3 = supportsOf(rec, visit3)[0];
  expect(card3).toMatchObject({ source: "rules", target: "ST-F-042", ladderRung: 6, presenter: "activity", decisionKey: `R-revisit:${read3.seq}` });
  const posing3 = rec.find((e) => e.kind === "statement" && e.response === null && e.seq > card3.seq);
  // 9b. With the card, the visit's second move: R-display for ST-F-001 (S4: its moment at run 3's natural end has no
  // attention signal; it reads the map, not showing, and the time slider). The map has no ladder target (L2), so the
  // point climbs the flood ladder at the time slider: Hazbot's slider point with a ring. At visit 2 (a 2-day storm)
  // ST-F-001's condition B is not met, so no R-display there (the note, "Defects fixed", task 2).
  await expect.poll(async () => supportsOf(await record(page), visit3).filter((s) => s.decisionKey?.startsWith("R-display:")).length, { timeout: 30_000, intervals: [250] }).toBeGreaterThanOrEqual(1);
  await expect(page.locator(".pulse-ring").first()).toBeVisible({ timeout: 10_000 });
  rec = await record(page);
  const display3 = supportsOf(rec, visit3).filter((s) => s.decisionKey?.startsWith("R-display:"));
  expect(display3[0]).toMatchObject({ source: "rules", target: "flood-time-slider", presenter: "hazbot", decisionKey: `R-display:${read3.seq}` });
  expect(dispatchedOf(rec).some((d) => d.seq > display3[0].seq && d.action.type === "pulse")).toBe(true);
  expect((await h<any[]>(page, "floodChooser.decisions")).filter((d) => d.row === "R-display" && d.outcome === "delivered").map((d) => [d.decisionKey, d.claim])).toEqual([[`R-display:${read3.seq}`, "ST-F-001"]]);
  // Plan 018 unit W1: changed by the owner's wording marks (docs/completion/018-W1-marks.md): approved, unmarked (was "Earlier you chose: Agree [draft]" and the line ending " [draft]").
  await expect(page.getByTestId("statement-revisit-earlier")).toHaveText("You said this earlier: Agree");
  // Plan 020, unit PA1: the earlier answer is now V1's, which cited run 1 (was toHaveCount(0): V2's not-seen answer).
  await expect(page.getByTestId("statement-revisit-earlier-run")).toHaveText(/Run 1/);
  // Plan 020 PA4 (merged): a run's label shows its STARTED number; V1's cut run is Run 2, V2's run Run 3, so this run
  // is Run 4 (was "Run 3"; the record's run reference, and the picker's value below, keep the completed number 3).
  await expect(page.getByTestId("statement-revisit-new-run")).toHaveText(/^A newer run: Run 4: rain heavy, storm 3 days, .*levees at start \d+$/);
  // Plan 020, unit PA1: ST-F-005's revisit is held by the spacing (no run finished between its V2 answer and run 3).
  expect((await h<any[]>(page, "floodChooser.decisions")).filter((d) => d.row === "R-revisit" && d.claim === "ST-F-005")).toEqual([]);
  await shot(page, "09-claim-brought-back-beside-run-3");
  await page.getByTestId("statement-disagree").click();
  await page.getByTestId("statement-run").selectOption("3");
  await page.getByTestId("statement-use-run").click();
  await expect(page.getByTestId("statement-why")).toBeVisible();
  await page.getByTestId("statement-why-text").fill("another invented reason");
  await page.getByTestId("statement-why-save").click();
  await expect(page.getByTestId("statement-why")).toBeHidden();
  rec = await record(page);
  const stance3 = rec.find((e) => e.kind === "statement" && e.posedSeq === posing3.seq && e.response !== null);
  expect(stance3).toMatchObject({ statementId: "ST-F-042", response: "disagree", evidence: [{ kind: "run", run: 3 }], supportSeq: card3.seq });
  await ladderSettled(page);
  console.log(`X1 v3 supports: ${JSON.stringify(supportsOf(await record(page), visit3))}`);
  console.log(`X1 v3 decisions: ${JSON.stringify((await h<any[]>(page, "floodChooser.decisions")).filter((d) => d.outcome !== "replayed"))}`);

  // Linked pairs (read through the handle): the second and the third stance each follow an earlier one beside a later run.
  const links = await h<any[]>(page, "statement.revisits");
  console.log(`X1 links: ${JSON.stringify(links)}`);
  // Plan 020, unit PA1: one linked pair (V1's answer, then V3's beside run 3). Was two: [stance1 -> stance2 (run 2)],
  // [stance2 -> stance3 (run 3)].
  expect(links.map((l) => [l.claim, l.earlierSeq, l.seq, l.startedSeq, l.run])).toEqual([["ST-F-042", stance1.seq, stance3.seq, start3.seq, 3]]);

  // ---------------------------------------------------------------- 10. The record, as the expectation says.
  rec = await record(page);
  for (const s of supportsOf(rec)) {
    expect(s.source).toBe("rules");
    expect(s.decisionKey).toMatch(/^R-(card|revisit|suggest|display|slider|first-run):\d+$/);
    expect(s.words).toBeUndefined();
  }
  const dispatched = dispatchedOf(rec);
  expect(dispatched.length).toBeGreaterThan(0);
  for (const d of dispatched) {
    expect(d.source).toBe("rules");
    expect((ACTION_SPECS as any)[d.action.type]?.tier).not.toBe("operate");
    expect(["say", "setPrompt"]).not.toContain(d.action.type);
  }
  // A pulse on the same anchor as each point, among the actions that run together (between two non-action entries).
  const order = rec.filter((e) => e.kind === "support" || e.kind === "action-dispatched");
  let points = 0;
  for (let i = 0; i < order.length; i++) {
    const e = order[i];
    if (e.kind !== "action-dispatched" || e.action.type !== "pointAt") continue;
    points++;
    let from = i;
    while (from > 0 && order[from - 1].kind === "action-dispatched") from--;
    let to = i;
    while (to + 1 < order.length && order[to + 1].kind === "action-dispatched") to++;
    const anchors = order.slice(from, to + 1).filter((x) => x.action.type === "pulse").map((x) => x.action.anchor);
    expect(anchors, `pointAt at seq ${e.seq}`).toContain(e.action.target?.id);
  }
  console.log(`X1 points: ${points}`);
  // Two from R-slider (rungs 2 and 3, visit 1) and two from R-display (its rungs, visit 3).
  expect(points).toBe(4);
  // Plan 020, unit PA1: and V1's R-suggest on ST-F-042 (was ["ST-F-001"]).
  expect(rec.filter((e) => e.kind === "action-rejected").map((e) => e.action?.proposal?.pick?.claim)).toEqual(["ST-F-001", "ST-F-042"]);

  // The snapshot's seenEnough part (through the debug handle): the moments of the three runs, in order.
  const moments = await momentLines(page);
  console.log(`X1 moments: ${JSON.stringify(moments)}`);
  // Run 1 (Heavy, 3 days) paused past the peak: B for the pair ST-F-001/002 and C for ST-F-042. Run 2 (Heavy, 2 days)
  // ends by itself: A for ST-F-005 (storm length: Heavy both, medium water both, paired with run 1) and C. Run 3
  // (Heavy, 3 days): all four again. Written from F2's conditions (018-F2.md) after the first complete run showed
  // that ST-F-005's pair exists (the first expectation, without it, was wrong).
  expect(moments).toEqual([
    "ST-F-001 B run 1 pause", "ST-F-002 B run 1 pause", "ST-F-042 C run 1 pause",
    "ST-F-005 A run 2 natural end", "ST-F-042 C run 2 natural end",
    "ST-F-001 B run 3 natural end", "ST-F-002 B run 3 natural end", "ST-F-005 A run 3 natural end", "ST-F-042 C run 3 natural end",
  ]);
  const snap = await h<any>(page, "flood.snapshot", { tiers: true });
  expect(snap.seenEnough.moments).toHaveLength(9);

  // The snapshot's claimTiers part, through the debug handle (read-only).
  const tiers = (await h<any>(page, "flood.snapshot", { claimTiers: true })).claimTiers;
  const row = tiers.claims.find((c: any) => c.id === "ST-F-042")!;
  console.log(`X1 ST-F-042 tiers row: ${JSON.stringify(row)}`);
  // Plan 020, unit PA1: two stances on ST-F-042 (V2's answer is on ST-F-005). Was three: stance1; stance2 (agree,
  // not-seen-yet, revises stance1); stance3 (revises stance2).
  expect(row.stances.map((s: any) => [s.seq, s.response, s.citedRuns, s.noEvidence, s.revises, s.rationales.length])).toEqual([
    [stance1.seq, "agree", [1], null, null, 1],
    [stance3.seq, "disagree", [3], null, stance1.seq, 1],
  ]);
  expect(row.mismatches).toEqual([]);
  // Attested: the two cited answers (runs 1 and 3); the not-seen-yet answer attests nothing. The path is P6.
  expect(row.attested.map((a: any) => [a.seq, a.citedRun])).toEqual([[stance1.seq, 1], [stance3.seq, 3]]);
  expect(row.position).toMatchObject({ pageCanReveal: true, path: "P6", position: "P6" });

  // The reporting items the record makes (R1's four rows), by flood's extractor over the page's record.
  const sessionId = rec.find((e) => e.kind === "session")!.sessionId;
  const items = floodExtractor.extract(readRecord(rec, sessionId, { sim: "flooding-model", page: "a2p1" }, { [sessionId]: "learner-1" }));
  const r1 = items.filter((i: any) => ["gave-a-reason-for-a-stance", "ran-after-saying-not-seen-yet", "revised-a-stance-after-a-run", "said-not-seen-yet-on-a-claim-no-run-can-show"].includes(i.descriptor));
  console.log(`X1 R1 items: ${JSON.stringify(r1.map((i: any) => [i.descriptor, i.kind, i.assistance, i.facets]))}`);
  expect(r1.map((i: any) => `${i.descriptor} ${i.kind} ${i.assistance}`).sort()).toEqual(
    [
      "gave-a-reason-for-a-stance E5 prompted-neutral",
      "gave-a-reason-for-a-stance E5 prompted-neutral",
      "ran-after-saying-not-seen-yet E4 cued",
      // Plan 020, unit PA1: one revision (stance3 of stance1; was two).
      "revised-a-stance-after-a-run E6 prompted-content",
    ].sort(),
  );
  expect(errors).toEqual([]);
});
