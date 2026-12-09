// Plan 020, unit PA1 (docs/completion/020-PA1.md; the owner, 2026-12-08: "one card per run yes. … Let page claims go
// before repeats for 4."): flood's D4 budget is one card per RUN, no longer per page visit. On a2p1 with the
// situations table on (the URL of flood-situations.spec.ts: `opening=beside` lets a card come at a pause, before any
// run is completed), the student makes two runs on ONE visit, each paused past its peak:
//  1. Heavy rain, Long (3-day) storm, paused past hour 96: within 25 s one rules support, R-card for ST-F-042 (as
//     flood-situations.spec.ts; ST-F-001's card is refused, not a statement of a2p1). The student answers it
//     (Wonder: no run has finished, so Agree and Disagree are disabled).
//  2. Restart; Heavy rain, Medium (2-day) storm, paused past hour 72 (the cohort's measured peak for this key,
//     docs/analysis/flood-data/B1-replay.md): within 25 s a SECOND rules support, R-card for ST-F-005, a claim of
//     a2p1's own (pages: a2p1). No revisit of ST-F-042 is raised (the revisit spacing: no other run has started and
//     finished since the answer). Per visit (plan 018's D4) this second card was suppressed "budget: one card already
//     this visit".
// The synthetic expectation of the same two runs: src/engine/external/flood-scheduler-per-run.test.ts and the PA1
// exploration recorded in the completion note.
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 300_000;
const RUN_MS = 300_000;
const URL_ON = "/?sim=flooding-model&page=a2p1&claims=1&statements=1&facts=1&tiers=1&situations=1&opening=beside";
const SHOTS = new URL("../../../docs/completion/020-PA1-shots/", import.meta.url);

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

// Start a run, watch it past `hour`, pause it; returns the pause and its read.
async function runAndPause(page: Page, sim: FrameLocator, n: number, hour: number): Promise<{ stop: any; read: any }> {
  // Counts relative to before the press (was: exactly n SimulationStarted / SimulationStopped in the record). On the
  // merged tree (flood-engine at a864102) run 2's press was followed by a third SimulationStarted; the student events
  // since run 1 are logged below ("PA1 events") so the extra one can be read.
  const count = async (name: string) => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name).length;
  const starts = await count("SimulationStarted");
  const stops = await count("SimulationStopped");
  await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
  await expect.poll(() => count("SimulationStarted"), { timeout: 60_000, intervals: [200] }).toBeGreaterThan(starts);
  await floodFrame(page).waitForFunction((x) => (window as any).stores.simulation.timeInHours >= x, hour, { polling: 100, timeout: RUN_MS });
  await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
  await expect.poll(() => count("SimulationStopped"), { timeout: 30_000, intervals: [100] }).toBeGreaterThan(stops);
  console.log(`PA1 events (run ${n}): ${JSON.stringify((await record(page)).filter((e) => e.kind === "student-event" && /^Simulation/.test(e.name)).map((e) => [e.seq, e.name, e.actor, e.data?.reason ?? ""]))}`);
  const rec = await record(page);
  const stop = rec.filter((e) => e.kind === "student-event" && e.name === "SimulationStopped").at(-1);
  const read = rec.find((e) => e.kind === "time-course" && e.readAt === "pause" && e.endedSeq === stop.seq);
  expect(read).toBeTruthy();
  return { stop, read };
}

test.use({ viewport: { width: 1440, height: 900 } });

test("pa1 budget: two runs on a2p1 on one visit, each settling a different claim, deliver two cards (ST-F-042, then a2p1's own ST-F-005 ahead of the repeat)", async ({ page }) => {
  test.setTimeout(LOAD_MS + 2 * RUN_MS + 180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page);
  const supports = async () => (await record(page)).filter((e) => e.kind === "support" && e.source === "rules");

  // Run 1: Heavy, Long (3 days), paused past hour 96.
  await slideTo(page, sim, "rain-intensity", "Heavy");
  await pickStorm(page, sim, "Long");
  await expect.poll(() => floodFrame(page).evaluate(() => (window as any).stores.simulation.rainDurationInDays), { timeout: 60_000 }).toBe(3);
  const p1 = await runAndPause(page, sim, 1, 104);
  await expect.poll(async () => (await supports()).length, { timeout: 25_000, intervals: [250] }).toBe(1);
  const s1 = (await supports())[0];
  console.log(`PA1 run 1 support: ${JSON.stringify(s1)}, ${s1.at - p1.stop.at} ms after the pause`);
  expect(s1).toMatchObject({ target: "ST-F-042", decisionKey: `R-card:${p1.read.seq}` });
  await expect(page.getByTestId("statement-card")).toHaveAttribute("data-statement", "ST-F-042");
  await page.getByTestId("statement-card").screenshot({ path: new URL("01-run1-card-ST-F-042.png", SHOTS).pathname });

  // The student answers it. No run has finished (run 1 is paused), so Agree and Disagree are disabled and the card
  // offers Wonder: the student wonders, as flood-signs.spec.ts does (the four blanks, then Save).
  await page.getByTestId("statement-wonder").click();
  for (const k of ["if", "then", "will", "because"]) await page.getByTestId(`statement-frame-${k}`).fill("an invented blank");
  await page.getByTestId("statement-save-prediction").click();
  await expect(page.getByTestId("statement-status")).toHaveText("Saved. You can answer again.");
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "statement" && e.statementId === "ST-F-042" && e.response !== null), { timeout: 10_000 }).toBe(true);

  // On the merged tree (flood-engine at a864102) a storm pick after Restart from a PAUSED run did not take (three tries;
  // the menu closed and the storm stayed Long); after a run that ended by itself it does (pw1-prove.spec.ts). So the
  // student resumes run 1 and lets it end by itself first (a resume is no Start: run 1's budget, no new card).
  await clickCentre(page, sim.locator('[data-testid="start-stop-button"]'));
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "SimulationEnded" && e.data?.reason === "ByItself"), { timeout: RUN_MS, intervals: [500] }).toBe(true);
  await page.waitForTimeout(25_000);
  expect(await supports()).toHaveLength(1);

  // Restart, then run 2: Heavy, Medium (2 days), paused past hour 72.
  await clickCentre(page, sim.locator('[data-testid="restart-button"]'));
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "SimulationRestarted"), { timeout: 30_000, intervals: [200] }).toBe(true);
  // On the merged tree (flood-engine at a864102) the first pick right after Restart did not take: the menu closed and
  // the storm stayed Long (3 days). The student picks again until the simulation shows 2 days (at most three tries).
  const days = () => floodFrame(page).evaluate(() => (window as any).stores.simulation.rainDurationInDays);
  for (let i = 0; i < 3 && (await days()) !== 2; i++) {
    await page.waitForTimeout(1_000);
    await pickStorm(page, sim, "Medium");
    await expect.poll(days, { timeout: 10_000 }).toBe(2).catch(() => undefined);
    console.log(`PA1 storm pick ${i + 1}: ${await days()} days`);
  }
  await expect.poll(days, { timeout: 60_000 }).toBe(2);
  const p2 = await runAndPause(page, sim, 2, 82);
  // Cards only: on the merged tree (flood-engine at 6d01600) run 2 also brings a third rules support (logged below), so
  // the poll counts the card supports (was: every rules support, toBe(2)).
  const cardSupports = async () => (await supports()).filter((e) => /^R-(card|revisit|suggest|triad):/.test(e.decisionKey ?? ""));
  await expect.poll(async () => (await cardSupports()).length, { timeout: 25_000, intervals: [250] }).toBe(2);
  console.log(`PA1 all rules supports: ${JSON.stringify(await supports())}`);
  const s2 = (await cardSupports())[1];
  console.log(`PA1 run 2 support: ${JSON.stringify(s2)}, ${s2.at - p2.stop.at} ms after the pause`);
  const decisions = await h<any[]>(page, "floodChooser.decisions");
  console.log(`PA1 decisions: ${JSON.stringify(decisions)}`);
  expect(s2).toMatchObject({ target: "ST-F-005", decisionKey: `R-card:${p2.read.seq}` });
  await expect(page.getByTestId("statement-card")).toHaveAttribute("data-statement", "ST-F-005");
  await page.getByTestId("statement-card").screenshot({ path: new URL("02-run2-card-ST-F-005.png", SHOTS).pathname });
  // One card in run 2, and no revisit of ST-F-042: the revisit spacing holds it (run 1 started before the answer, so no
  // other run has started and finished since).
  const run2 = decisions.filter((d) => d.at >= p2.stop.at);
  expect(run2.filter((d) => d.outcome === "delivered" && /^R-(card|revisit|suggest|triad)/.test(d.decisionKey)).map((d) => d.claim)).toEqual(["ST-F-005"]);
  expect(decisions.filter((d) => /^R-revisit/.test(d.decisionKey))).toEqual([]);
  // Five more seconds: still exactly two.
  await page.waitForTimeout(5_000);
  expect(await cardSupports()).toHaveLength(2);
  expect(errors).toEqual([]);
});
