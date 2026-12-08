// Plan 016, unit L9 (docs/plans/2026-12-05-016-feat-lab-water-model-linked-to-flood-explorer-plan.md, section 6b.3
// "L9: the end-to-end milestone", and the old section 6 L9 it refers to): one scripted student path on the open flood
// page with the Lab water model as its companion, ending in one linked piece. Note: docs/completion/016-L9.md.
//
// URL: `page=open&open=1&companion=lab:a2p5&drafts=1&statements=1&facts=1&tiers=1`. Every switch already exists:
// `companion=` and `drafts=1` (L2: the tab labels are drafts), `statements=1&facts=1` (our column, so the shelf and the
// card: L6c), `tiers=1` (flood's pause reads, so "seen past its peak" is the product's own read, plan 018 F2). Every
// Lab claims member and tour is PROPOSED (the owner, 2026-12-07: "will review claims later but proceed in draft for
// now"), so all of this runs only with `drafts=1`.
//
// The path (each step the student's, except where it says Hazbot), with where the built product made it differ:
//  V1 (page load 1)
//   0. SEEDED, not played: the posing of ST-F-034 is written into the page's stored record before the first load
//      (as companion-saved-runs.spec.ts's second case does). Posing on page `open` needs plan 019 F5
//      (`open-statements=1`), which is not built: `floodPoseProblem` refuses every statement there. The card restores
//      the unanswered posing as after a reload (statement.ts `restorablePosing`). Everything after the seed is played.
//   1. Starting water level High (the simulation's own slider), Start; watched past the peak (the flooded area fell
//      below its highest, after the rain stopped); paused. The pause read meets condition A ("past the flood's peak").
//      Then resumed, and run 1 ends by itself (the card cites completed runs only).
//  V2 (page load 2, the same URL plus `tour=model-tab`)
//   2. Hazbot's model-tab tour (`tour:model-tab`, L7): look, point, ring the Lab tab, clear, home. ADAPTED: the only
//      live trigger is the switch `tour=model-tab`, which plays the tour at page load; the situations row that would
//      offer it after the run (R-co-model-tab, L8) has no page mount (machinery until plan 019 F5). So the student's
//      reload is the visit boundary (as m-flood-scaffold.spec.ts's), and the tour plays after run 1, in the plan's order.
//   3. The student opens the Lab tab ("Water close-up: water table [draft]").
//   4. Low template (the default): Start, a few seconds live, Stop, then advanced by the model's own step
//      (`APP.anim.step()`) while paused. High template (the pulldown: the model reloads, closing the low span). Start,
//      Stop, advanced by its own step to tick 1,098 (L0's run lab5: standing water on the banks by ticks 1,037 to 1,098).
//   5. The high span saved ("Save this run"); Reset closes it as completed (OL6b).
//   6. Back to the Flood Explorer (the "Town model" tab).
//   7. ST-F-034 answered Agree, citing flood run 1 and the saved Lab item (`{kind: "item"}`, L6c (b)).
//   8. The record yields exactly one linked piece (claims/linked.ts `linkedPieces`, the CARD path), attested on both
//      sides. The idea path does not link a Lab span saved on the companion page (its page is `open`, not a2p5): open,
//      recorded in the note, not exercised here.
//  V3 (page load 3, `inspect=1` added): pictures of the inspector (Record and Runs tabs) only; nothing is asserted.
//
// The spec never calls a debug handle to make something happen; it reads (`record`, `statement.runs`,
// `flood.seenEnough`, `modelTabTour.status`, `companion`, `savedRuns`) and, in the Lab, advances the paused model by its
// own animator step (L0's method, as lab-saved-runs.spec.ts). The linked pieces are derived in the page from the page's
// own record by the product's pure code (vite serves `/src/claims/linked.ts`).
//
// Pictures at 1440 x 900 to docs/completion/016-L9-shots/. Timings are logged as `L9-NUM` lines for the owner's review.
// Every wait is bounded; the test's timeout is 10 minutes.
import { mkdirSync } from "node:fs";
import { loadavg } from "node:os";
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { ACTION_SPECS, FLOOD_STATEMENTS, FLOOD_STORM_LENGTHS, type ActionType } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const LAB = '[data-testid="companion-frame"]';
const TAB = (id: string) => `[data-testid="companion-tab"][data-tab="${id}"]`;
const FLOOD_PATH = "/sim/flooding-model/index.html";
const PAGE = "/?sim=flooding-model&page=open&open=1&companion=lab:a2p5&drafts=1&statements=1&facts=1&tiers=1";
const ST = "ST-F-034";
const WORDS = FLOOD_STATEMENTS.find((s) => s.id === ST)!.words;
const TEST_MS = 600_000;
const LOAD_MS = 150_000;
const RUN_MS = 240_000;
const STEP_MS = 60_000;
const PLAY_MS = 60_000;
const SHOT_MS = 15_000;
const LOW_TICKS = 300;
const HIGH_TICKS = 1098;
const TOUR = "lookAt anchor:model-tab:lab:a2p5\npointAt anchor:model-tab:lab:a2p5\npulse model-tab:lab:a2p5\nwait 3s\nclearPulse\ngoHome\n";
const SHOTS = new URL("../../../docs/completion/016-L9-shots/", import.meta.url);
const T0 = Date.now();
const load = (): number => Number(loadavg()[0]!.toFixed(2));
const step = (name: string): void => console.log(`L9-STEP ${Math.round((Date.now() - T0) / 1000)}s ${name}`);
const num = (name: string, value: unknown): void => console.log(`L9-NUM ${name} ${JSON.stringify(value)}`);

const record = (page: Page): Promise<any[]> => page.evaluate(() => (window as any).__hazbot.record());
const named = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const floodFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FLOOD_PATH));
  if (!frame) throw new Error("flood frame not found");
  return frame;
};
const labModel = (page: Page): Frame | undefined =>
  page.frames().filter((f) => f.url().includes("/sim/lab/water/lab-embeddable.html") && f.parentFrame()?.url().includes("replayMode") !== true).at(-1);
const companion = (page: Page): Promise<any> => page.evaluate(() => (window as any).__hazbot.companion());
const phaseOf = async (page: Page, tab: string): Promise<string | null> => ((await companion(page)).frames as any[]).find((f) => f.tab === tab)?.phase ?? null;

async function shot(page: Page, name: string): Promise<void> {
  mkdirSync(SHOTS, { recursive: true });
  try {
    await page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname, timeout: SHOT_MS });
  } catch (e) {
    console.log(`L9-SHOT ${name} not taken: ${String(e).split("\n")[0]}`);
  }
}

// Playwright's actionability check first (without clicking), then the student's click (tools/e2e/pointer.ts).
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

// Presses a control in a frame and waits for its student-event to reach the record.
async function pressIn(page: Page, frame: string, selector: string, name: string): Promise<any> {
  const before = (await named(page, name)).length;
  await page.frameLocator(frame).locator(selector).click({ timeout: 30_000 });
  await page.mouse.move(0, 0);
  await expect.poll(async () => (await named(page, name)).length, { timeout: STEP_MS, intervals: [250] }).toBe(before + 1);
  return (await named(page, name)).at(-1);
}

async function boot(page: Page, url: string): Promise<{ sim: FrameLocator; ms: number }> {
  const t = Date.now();
  await page.goto(url, { timeout: LOAD_MS });
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [500] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await expect(page.locator(".saved-runs")).toBeVisible({ timeout: LOAD_MS });
  const ms = Date.now() - t;
  await expect(page.getByTestId("statement-card")).toHaveAttribute("data-statement", ST, { timeout: STEP_MS });
  return { sim, ms };
}

// The Lab shell's model has loaded the template (its `#interactive` connected `loads` times).
async function labModelReady(page: Page, template: string, loads: number): Promise<void> {
  await expect(page.frameLocator(LAB).locator("#interactive")).toHaveAttribute("data-connected", String(loads), { timeout: LOAD_MS });
  await expect
    .poll(async () => (await labModel(page)?.evaluate((t) => {
      const m = (window as any).APP;
      return Boolean(m && m.template === t && m.world && m.patches && m.patches.some((p: any) => p.type !== "sky"));
    }, template)) ?? false, { timeout: LOAD_MS, intervals: [500] })
    .toBe(true);
}

// Advances the paused Lab model by its own animator step to `to` ticks (in calls of up to 2 s); returns ticks a second.
async function stepTo(page: Page, to: number): Promise<{ ticks: number; perSecond: number }> {
  const limit = Date.now() + RUN_MS;
  const t = Date.now();
  let from: number | null = null;
  for (;;) {
    const r = await labModel(page)!.evaluate((target) => {
      const m = (window as any).APP;
      const before = m.anim.ticks as number;
      const stop = performance.now() + 2000;
      while (m.anim.ticks < target && performance.now() < stop) m.anim.step();
      return { before, ticks: m.anim.ticks as number };
    }, to);
    from ??= r.before;
    if (r.ticks >= to) return { ticks: r.ticks, perSecond: Math.round(((r.ticks - from) / Math.max(1, Date.now() - t)) * 1000) };
    if (Date.now() > limit) throw new Error(`the Lab model did not reach tick ${to}`);
  }
}

// Frames a second our page paints over `ms` (requestAnimationFrame callbacks).
const pageFps = (page: Page, ms: number): Promise<number> =>
  page.evaluate(
    (d) =>
      new Promise<number>((resolve) => {
        let n = 0;
        const t0 = performance.now();
        const tick = (): void => {
          n += 1;
          if (performance.now() - t0 < d) requestAnimationFrame(tick);
          else resolve(Math.round((n * 1000) / (performance.now() - t0)));
        };
        requestAnimationFrame(tick);
      }),
    ms,
  );

test.use({ viewport: { width: 1440, height: 900 } });

test("L9 milestone: a High-start flood run seen past its peak; Hazbot's model-tab tour; the Lab tab; low and high templates; a saved Lab span; back to the Flood Explorer; ST-F-034 Agree citing the Lab item and run 1; one linked piece, attested on both sides", async ({ page }) => {
  test.setTimeout(TEST_MS);
  page.setDefaultTimeout(STEP_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  num("load-at-start", load());

  // ---------------------------------------------------------------- 0. the seeded posing (plan 019 F5 not built)
  await page.addInitScript(([w, id]) => {
    if (window !== window.top) return;
    const prefix = "hazbot.evidence.flooding-model.v1.";
    for (let i = 0; i < localStorage.length; i++) if (localStorage.key(i)?.startsWith(prefix)) return;
    const at = Date.now();
    const put = (e: Record<string, unknown>) => localStorage.setItem(prefix + String(e.seq).padStart(10, "0"), JSON.stringify(e));
    put({ seq: 1, at, rung: null, kind: "session", sessionId: "l9-seed", persisted: true, sim: "flooding-model" });
    put({ seq: 2, at, rung: "open", kind: "rung", enteredRung: "open" });
    put({ seq: 3, at, rung: "open", kind: "statement", statementId: id, presenter: "activity", words: w, response: null, supportSeq: null });
  }, [WORDS, ST] as const);

  // ---------------------------------------------------------------- V1
  let { sim, ms } = await boot(page, PAGE);
  num("v1-flood-load-ms", ms);
  const card = page.getByTestId("statement-card");
  await expect(card.getByTestId("statement-card-text")).toHaveText(WORDS);
  await expect(card.getByTestId("statement-agree")).toBeDisabled();
  expect(await page.evaluate(() => (window as any).__hazbot.statement.runs())).toEqual([]);
  // Without tour=model-tab there is no model-tab tour on this load.
  expect(await page.evaluate(() => (window as any).__hazbot.modelTabTour ?? null)).toBeNull();
  await shot(page, "01-open-page-card-restored");
  step("V1 booted, card restored");

  // 1. High start, Start, watched past the peak, paused.
  await slideTo(page, sim, "starting-water-level", "High");
  await expect.poll(async () => (await named(page, "StartingWaterLevelUpdated")).length, { timeout: STEP_MS, intervals: [250] }).toBeGreaterThanOrEqual(1);
  const days = await floodFrame(page).evaluate(() => (window as any).stores.simulation.rainDurationInDays as number);
  const stopHour = FLOOD_STORM_LENGTHS.find((l) => l.days === days)!.rainStopHour;
  const started = await pressIn(page, SIM, '[data-testid="start-stop-button"]', "SimulationStarted");
  expect(started.data).toMatchObject({ startingWaterLevel: "high" });
  expect(started.frame).toBeUndefined();
  const runT = Date.now();
  await floodFrame(page).waitForFunction(
    (stop) => {
      const s = (window as any).stores.simulation;
      const w = window as any;
      const a = s.floodArea * 0.000247105;
      w.__l9peak = Math.max(w.__l9peak ?? 0, a);
      return s.timeInHours >= stop && w.__l9peak > 1 && a < 0.95 * w.__l9peak;
    },
    stopHour,
    { polling: 100, timeout: RUN_MS },
  );
  const stopped = await pressIn(page, SIM, '[data-testid="start-stop-button"]', "SimulationStopped");
  const atPause = await floodFrame(page).evaluate(() => ({ hour: (window as any).stores.simulation.timeInHours, peakAcres: (window as any).__l9peak, acres: (window as any).stores.simulation.floodArea * 0.000247105 }));
  num("v1-flood-paused", { ...atPause, stopHour, days, msFromStart: Date.now() - runT, hoursPerSecond: Number((atPause.hour / ((Date.now() - runT) / 1000)).toFixed(1)) });
  await expect.poll(async () => (await page.evaluate(() => (window as any).__hazbot.flood.seenEnough())).reads.some((r: any) => r.seq === stopped.seq), { timeout: STEP_MS, intervals: [250] }).toBe(true);
  const seen = await page.evaluate(() => (window as any).__hazbot.flood.seenEnough());
  const pauseRead = seen.reads.find((r: any) => r.seq === stopped.seq);
  console.log(`L9-PAUSE-READ ${JSON.stringify(pauseRead)} moments ${JSON.stringify(seen.moments)}`);
  expect(pauseRead).toMatchObject({ how: "pause", startedSeq: started.seq });
  expect(pauseRead.conditions).toContain("A");
  await expect.poll(() => phaseOf(page, "host"), { timeout: STEP_MS, intervals: [250] }).toBe("paused");
  await expect(page.locator(TAB("lab:a2p5"))).toBeEnabled();
  await shot(page, "02-flood-high-start-paused-past-peak");
  step("V1 paused past the peak");

  // The student resumes; run 1 ends by itself (the card cites completed runs only).
  await pressIn(page, SIM, '[data-testid="start-stop-button"]', "SimulationStarted");
  await expect.poll(async () => (await named(page, "SimulationEnded")).filter((e) => e.data?.reason === "ByItself").length, { timeout: RUN_MS, intervals: [500] }).toBe(1);
  num("v1-flood-run-ms", Date.now() - runT);
  await expect.poll(() => page.evaluate(() => (window as any).__hazbot.statement.runs().map((r: any) => r.run)), { timeout: STEP_MS, intervals: [250] }).toEqual([1]);
  await shot(page, "03-flood-run-1-ended");
  step("V1 run 1 ended by itself");

  // ---------------------------------------------------------------- V2 (the student's reload; the tour's switch)
  ({ sim, ms } = await boot(page, `${PAGE}&tour=model-tab`));
  num("v2-flood-load-ms", ms);
  step("V2 booted");
  // 2. Hazbot's model-tab tour: ring on the Lab tab; nothing pressed.
  const tourT = Date.now();
  await expect.poll(() => page.evaluate(() => (window as any).__hazbot.modelTabTour?.status().visits.length ?? 0), { timeout: LOAD_MS, intervals: [250] }).toBe(1);
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.source === "script" && e.action.type === "pulse"), { timeout: PLAY_MS, intervals: [100] })
    .toBe(true);
  const ring = async () =>
    page.evaluate(() => {
      const r = document.querySelector(".pulse-ring") as HTMLElement | null;
      const tab = document.querySelector('[data-testid="companion-tab"][data-tab="lab:a2p5"]') as HTMLElement | null;
      if (!r || !tab) return null;
      const a = r.getBoundingClientRect();
      const b = tab.getBoundingClientRect();
      return { dx: a.x + a.width / 2 - (b.x + b.width / 2), dy: a.y + a.height / 2 - (b.y + b.height / 2) };
    });
  await expect.poll(ring, { timeout: 5000, intervals: [100] }).not.toBeNull();
  const r = (await ring())!;
  num("v2-tour-ring-offset-px", Number(Math.hypot(r.dx, r.dy).toFixed(1)));
  expect(Math.hypot(r.dx, r.dy)).toBeLessThanOrEqual(8);
  await shot(page, "04-model-tab-tour-ring");
  await expect.poll(() => page.evaluate(() => (window as any).__hazbot.modelTabTour.status().visits[0].end), { timeout: PLAY_MS, intervals: [250] }).toBe("finished");
  num("v2-tour-ms", Date.now() - tourT);
  let rec = await record(page);
  const tourVisit = (await page.evaluate(() => (window as any).__hazbot.modelTabTour.status())).visits[0];
  const tourActs = rec.filter((e) => e.kind === "action-dispatched" && e.seq > tourVisit.startSeq && e.source === "script");
  expect(tourActs.map((e) => e.action.type)).toEqual(["lookAt", "pointAt", "pulse", "clearPulse", "goHome"]);
  for (const e of tourActs) {
    expect(ACTION_SPECS[e.action.type as ActionType].words).toBe(false);
    expect(ACTION_SPECS[e.action.type as ActionType].tier).toBe("indicate");
  }
  expect(TOUR.split("\n").filter((l) => l && !l.startsWith("wait")).length).toBe(tourActs.length);
  expect(rec.filter((e) => e.kind === "action-rejected")).toEqual([]);
  expect(rec.filter((e) => e.kind === "student-event" && e.name === "ModelShown")).toEqual([]);
  expect((await companion(page)).shown).toBe("host");
  expect(await page.evaluate(() => [...document.querySelectorAll("iframe")].filter((f) => f.src.includes("/sim/lab/")).length)).toBe(0);
  step("V2 tour finished");

  // 3. The student opens the Lab tab.
  const labT = Date.now();
  await page.locator(TAB("lab:a2p5")).click({ timeout: 30_000 });
  await labModelReady(page, "state/low-res/water-table-low.json", 1);
  num("v2-lab-frame-load-ms", Date.now() - labT);
  const shown = (await named(page, "ModelShown")).at(-1);
  console.log(`L9-MODEL-SHOWN ${JSON.stringify(shown)}`);
  expect(shown.data).toMatchObject({ from: "flooding-model", to: "lab:a2p5" });
  expect((await companion(page)).shown).toBe("lab:a2p5");
  await shot(page, "05-lab-tab-open-low");
  step("V2 Lab shown");

  // 4a. The low template: Start, a few seconds live (measured), Stop; then the model's own step while paused.
  const low = await pressIn(page, LAB, "#playback .play-pause", "StartedModel");
  expect(low).toMatchObject({ frame: "lab", data: { template: "state/low-res/water-table-low.json" } });
  const live0 = await labModel(page)!.evaluate(() => ({ ticks: (window as any).APP.anim.ticks as number, t: performance.now() }));
  num("v2-page-fps-lab-running", await pageFps(page, 3000));
  const live1 = await labModel(page)!.evaluate(() => ({ ticks: (window as any).APP.anim.ticks as number, t: performance.now() }));
  num("v2-lab-live-ticks-per-second", Math.round(((live1.ticks - live0.ticks) / (live1.t - live0.t)) * 1000));
  await pressIn(page, LAB, "#playback .play-pause", "StoppedModel");
  num("v2-lab-low-step", await stepTo(page, LOW_TICKS));
  await shot(page, "06-lab-low-template");

  // 4b. The high template: the model reloads (the low span closes, completed), Start, Stop, its own step to 1,098.
  await page.frameLocator(LAB).locator("#templatePulldown select").selectOption("2");
  await labModelReady(page, "state/low-res/water-table-high.json", 2);
  const high = await pressIn(page, LAB, "#playback .play-pause", "StartedModel");
  expect(high).toMatchObject({ frame: "lab", data: { template: "state/low-res/water-table-high.json" } });
  await pressIn(page, LAB, "#playback .play-pause", "StoppedModel");
  const hs = await stepTo(page, HIGH_TICKS);
  num("v2-lab-high-step", hs);
  expect(hs.ticks).toBe(HIGH_TICKS);
  await shot(page, "07-lab-high-template-tick-1098");
  step("V2 Lab high at 1098");

  // 5. The high span saved, then Reset (completed).
  await page.getByTestId("saved-runs-save-run").click({ timeout: 30_000 });
  await expect.poll(async () => (await record(page)).find((e) => e.kind === "saved" && e.startedSeq === high.seq) ?? null, { timeout: STEP_MS }).not.toBeNull();
  await page.keyboard.press("Escape");
  const labSaved = (await record(page)).find((e) => e.kind === "saved" && e.startedSeq === high.seq);
  console.log(`L9-LAB-SAVED ${JSON.stringify(labSaved)}`);
  expect(labSaved).toMatchObject({ frame: "lab", itemKind: "run", page: "open", reproducible: true });
  await expect(page.locator(`[data-testid="saved-card"][data-item="${labSaved.item}"]`)).toBeVisible({ timeout: STEP_MS });
  await shot(page, "08-lab-span-saved");
  await pressIn(page, LAB, "#playback .reset", "ReloadedModel");
  await expect.poll(() => phaseOf(page, "lab:a2p5"), { timeout: STEP_MS, intervals: [250] }).not.toBe("running");
  step("V2 Lab span saved and completed");

  // 6. Back to the Flood Explorer.
  await page.locator(TAB("host")).click({ timeout: 30_000 });
  await expect(page.locator(SIM)).toBeVisible({ timeout: STEP_MS });
  await expect.poll(async () => (await companion(page)).shown, { timeout: STEP_MS, intervals: [250] }).toBe("host");
  expect((await named(page, "ModelShown")).at(-1).data).toMatchObject({ from: "lab:a2p5", to: "flooding-model" });

  // 7. ST-F-034: flood's completed run 1, then the saved Lab item with its draft label (the Lab's own ordinal: 2).
  const runs = await page.evaluate(() => (window as any).__hazbot.statement.runs());
  console.log(`L9-STATEMENT-RUNS ${JSON.stringify(runs)}`);
  expect(runs).toHaveLength(2);
  expect(runs[0]).toMatchObject({ run: 1, label: "Run 1" });
  expect(runs[0].item).toBeUndefined();
  // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: "Water close-up, run 2 [draft]").
  expect(runs[1]).toEqual({ run: 2, label: "Water close-up, run 2", description: "", item: labSaved.item });
  await expect(card.getByTestId("statement-agree")).toBeEnabled({ timeout: STEP_MS });
  await card.getByTestId("statement-agree").click();
  await card.getByTestId("statement-run").selectOption("1");
  await expect(card.getByTestId("statement-run-2-row")).toBeVisible({ timeout: STEP_MS });
  await expect(card.getByTestId("statement-run-2").locator(`option[value="item:${labSaved.item}"]`)).toHaveText("Water close-up, run 2"); // Unit M2 (was "Water close-up, run 2 [draft]").
  await card.getByTestId("statement-run-2").selectOption(`item:${labSaved.item}`);
  await shot(page, "09-agree-citing-run-1-and-lab-item");
  await card.getByTestId("statement-use-run").click();
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "statement" && e.response !== null).length, { timeout: STEP_MS }).toBe(1);
  rec = await record(page);
  const answer = rec.find((e) => e.kind === "statement" && e.response !== null);
  console.log(`L9-ANSWER ${JSON.stringify(answer)}`);
  expect(answer).toMatchObject({
    statementId: ST,
    posedSeq: 3,
    response: "agree",
    evidence: [{ kind: "run", run: 1 }, { kind: "item", item: labSaved.item }],
  });
  await shot(page, "10-answered");
  step("V2 answered");

  // 8. Exactly one linked piece, by the product's pure fold over the page's own record.
  const pieces = await page.evaluate(async ([linkedPath, labPath]) => {
    const linked = await import(/* @vite-ignore */ linkedPath);
    const lab = await import(/* @vite-ignore */ labPath);
    return JSON.parse(JSON.stringify(linked.linkedPieces((window as any).__hazbot.record(), lab.FLOOD_LAB_LINKS)));
  }, ["/src/claims/linked.ts", "/src/curricula/geo-flood-678/lab.ts"] as const);
  console.log(`L9-LINKED ${JSON.stringify(pieces)}`);
  expect(pieces).toEqual([
    {
      source: "card",
      seq: answer.seq,
      statementId: ST,
      pair: { mechanism: "ST-F-034", effect: "ST-F-011", edge: "DE-F-24", mechanismSim: "lab", effectSim: "flooding-model" },
      mechanismItems: [{ sim: "lab", frame: "lab", kind: "saved", ref: labSaved.item, page: "open" }],
      effectItems: [{ sim: "flooding-model", frame: null, kind: "run", ref: 1, page: "open" }],
      tiers: { mechanism: "attested", effect: "attested", link: "attested" },
    },
  ]);

  // Nothing was pressed by Hazbot; every student-event is the student's (or the page's own, actor activity).
  expect(rec.filter((e) => e.kind === "student-event" && e.actor === "hazbot")).toEqual([]);
  console.log(`L9-RECORD ${JSON.stringify(rec.map((e) => `${e.seq} ${e.kind}${e.name ? `:${e.name}` : ""}${e.frame ? `@${e.frame}` : ""}${e.action ? `:${e.action.type}:${e.source}` : ""}`))}`);
  num("record-entries", rec.length);

  // ---------------------------------------------------------------- V3 (pictures of the inspector only)
  // Flood has no engine, so the inspector offers Record and Runs only (model.ts `tabAvailable`: Ideas needs an engine).
  // No inspector view shows a linked piece (claims/linked.ts is read by no page yet); the Record tab's JSON of the
  // answer shows the two references it cites.
  await page.goto(`${PAGE}&inspect=1`, { timeout: LOAD_MS });
  try {
    await page.getByTestId("inspector-tab-record").click({ timeout: 30_000 });
    const row = page.getByTestId("inspector-panel-record").locator(`tr[data-seq="${answer.seq}"]`);
    await row.scrollIntoViewIfNeeded({ timeout: 10_000 });
    await row.click({ timeout: 10_000 });
    await expect(page.getByTestId("inspector-json")).toContainText('"kind": "item"', { timeout: 10_000 });
    await page.getByTestId("inspector-json").scrollIntoViewIfNeeded({ timeout: 10_000 });
    await shot(page, "11-inspector-record-answer-json");
    await page.getByTestId("inspector-tab-runs").click({ timeout: 10_000 });
    await page.waitForTimeout(500);
    await shot(page, "12-inspector-runs");
  } catch (e) {
    console.log(`L9-INSPECTOR not pictured: ${String(e).split("\n")[0]}`);
  }
  num("load-at-end", load());
  expect(errors).toEqual([]);
});
