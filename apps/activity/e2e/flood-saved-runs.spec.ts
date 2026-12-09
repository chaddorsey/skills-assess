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
// Unit RR1b (the owner's placement, plan 018 "Amendment 2026-12-06 (owner: plan 019 answered; flood's saved-runs
// shelf placement)"): the shelf sits directly under the thinking region ("What I think") at the column's full width.
// Both tests check, at their viewport (1440x900, then 1280x800), that it does: under the thinking region, as wide as
// it, clear of Hazbot's home, the simulation, the resource tray and the statement card; every card's words shown
// whole (nothing cut off inside the card, the first card wholly inside the shelf's visible list). Test 2 poses an
// approved statement (ST-F-005, as flood-statement.spec.ts does) so the card is open in the column beside the shelf.
//
// Pictures to docs/completion/018-RR1-shots/.
import { mkdirSync } from "node:fs";
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
// Plan 021, unit OX5 (named edit; was "/?sim=flooding-model&page=a2p1&defaults=on"): `notebook=` (off) is named,
// because OX-D1 (a) put notebook=1 in flood's profile and RR1b's limits below (the shelf directly under the thinking
// region, as wide as it; the first card wholly inside the shelf, 597 px at 1440x900 in 019-G3b) are limits of the
// column WITHOUT the notebook: with it the thinking region and the shelf are two tabs of one notebook (plan 020 NB1,
// the owner's design), never one above the other, so "under the thinking region" has no meaning there. The limits are
// kept, unchanged, for the layout they were measured on; the notebook's own geometry is nb1-notebook.spec.ts's, and the
// open page's with the whole profile is defaults-on.spec.ts's OX5 case (docs/completion/021-OX5.md, "Layout decisions").
const URL_A2P1 = "/?sim=flooding-model&page=a2p1&defaults=on&notebook=";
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

type Box = { x: number; y: number; width: number; height: number };
const apart = (a: Box, b: Box): boolean => a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
const boxOf = async (l: Locator): Promise<Box | null> => ((await l.count()) > 0 && (await l.first().isVisible()) ? l.first().boundingBox() : null);

// RR1b: where the shelf is, and that its cards are shown whole.
async function checkShelf(page: Page, label: string): Promise<Record<string, unknown>> {
  const shelf = (await boxOf(page.getByTestId("saved-runs")))!;
  const thinking = (await boxOf(page.getByTestId("thinking-region")))!;
  const home = (await boxOf(page.getByTestId("hazbot-home")))!;
  const slot = (await boxOf(page.getByTestId("sim-slot")))!;
  const tray = await boxOf(page.getByTestId("resource-tray"));
  const card = await boxOf(page.getByTestId("statement-card"));
  const vp = page.viewportSize()!;
  expect(shelf, label).not.toBeNull();
  expect(Math.abs(shelf.x - thinking.x), `${label}: the shelf's left edge is the thinking region's`).toBeLessThanOrEqual(1);
  expect(Math.abs(shelf.width - thinking.width), `${label}: the shelf is as wide as the thinking region`).toBeLessThanOrEqual(1);
  expect(shelf.y, `${label}: the shelf is under the thinking region`).toBeGreaterThanOrEqual(thinking.y + thinking.height);
  expect(shelf.y - (thinking.y + thinking.height), `${label}: directly under it`).toBeLessThanOrEqual(12);
  expect(apart(shelf, home), `${label}: clear of Hazbot's home`).toBe(true);
  expect(apart(shelf, slot), `${label}: clear of the simulation`).toBe(true);
  if (tray) expect(apart(shelf, tray), `${label}: clear of the tray`).toBe(true);
  if (card) expect(apart(shelf, card), `${label}: clear of the statement card`).toBe(true);
  expect(shelf.y + shelf.height, `${label}: inside the viewport`).toBeLessThanOrEqual(vp.height);
  // Every card's words whole (no text cut off inside a card), and the first card wholly visible in the list.
  const cut = await page.locator('[data-testid="saved-card"] .saved-card-words, [data-testid="saved-card"] .saved-card-body').evaluateAll((els) =>
    els.filter((e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1).map((e) => e.className),
  );
  expect(cut, `${label}: no card's words cut off`).toEqual([]);
  const list = (await boxOf(page.getByTestId("saved-runs-shelf")))!;
  const first = await boxOf(page.getByTestId("saved-card"));
  if (first) expect(first.y + first.height, `${label}: the first card wholly inside the shelf`).toBeLessThanOrEqual(list.y + list.height + 1);
  return { shelf, thinking, home, slot, tray, card, list, first };
}

async function boot(page: Page): Promise<FrameLocator> {
  await page.goto(URL_A2P1, { waitUntil: "commit" });
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(async () => (await liveFrame(page)).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await page.waitForFunction(() => !!(window as any).__hazbot?.savedRuns && (window as any).__hazbot.bridge.ready(), undefined, { timeout: LOAD_MS });
  // Plan 020, named edit after CX2 (found in the wave-3 queue): context=1 is in flood's profile, so a page with a deck
  // opens it for a fresh record and it covers the page. Dismiss it with Start Exploring, as defaults-on.spec.ts does.
  {
    const deck = page.getByTestId("context");
    if (await deck.waitFor({ state: "visible", timeout: 5_000 }).then(() => true, () => false)) {
      await page.getByTestId("context-start").click();
      await expect(deck).toHaveCount(0);
    }
  }
  await expect(page.getByTestId("surface")).toHaveAttribute("data-saved", "flood");
  await expect(page.locator(".saved-runs")).toBeVisible();
  await page.waitForTimeout(2_000);
  return sim;
}

test.describe("1440x900", () => {
test.use({ viewport: { width: 1440, height: 900 } });

test("flood A2P1, defaults on: run A saved, Restart, run B; Replay of run A reaches its last tick, exact", async ({ page }) => {
  test.setTimeout(3_000_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page);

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
  notes.layoutSaved = await checkShelf(page, "run A saved");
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
  notes.layoutB = await checkShelf(page, "run B paused");
  await shot(page, "02-run-b-paused");
  // Run A's card opened: its whole body shown.
  await openCard(page, itemA);
  notes.layoutOpen = await checkShelf(page, "run A's card open");
  await shot(page, "02b-card-open");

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
});

test.describe("1280x800", () => {
test.use({ viewport: { width: 1280, height: 800 } });

test("flood A2P1, defaults on, 1280x800: the shelf under the thinking region, with the statement card open beside it", async ({ page }) => {
  test.setTimeout(LOAD_MS + 2_400_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page);
  notes.layoutEmpty800 = await checkShelf(page, "1280x800, empty shelf");
  await shot(page, "05-1280x800-empty");

  // A run to its natural end (a statement is posed only after a completed run: flood-statement.ts
  // `floodPoseProblem`), saved.
  const startA = await pressStart(page, sim);
  await expect
    .poll(async () => (await events(page, "SimulationEnded")).some((e) => e.seq > startA.seq && e.data?.reason === "ByItself"), { timeout: 1_800_000, intervals: [2000] })
    .toBe(true);
  const sessionId = (await record(page)).filter((e) => e.kind === "session" && e.seq < startA.seq).at(-1).sessionId as string;
  const itemA = `run:${sessionId}:${startA.seq}`;
  await expect(page.getByTestId("saved-runs-save-run")).toBeVisible({ timeout: 60_000 });
  await page.getByTestId("saved-runs-save-run").click();
  await expect(card(page, itemA)).toBeVisible({ timeout: 60_000 });
  notes.layoutSaved800 = await checkShelf(page, "1280x800, a run saved");
  await shot(page, "06-1280x800-run-saved");

  // The statement card open in the column, posed through the debug handle as flood-statement.spec.ts poses it; with
  // the profile's family a sibling poses it (the handle returns a promise of the posing).
  notes.whyNot800 = await h(page, "statement.whyNot", "ST-F-005");
  expect(notes.whyNot800, "ST-F-005 may be posed now").toBeNull();
  await h(page, "statement.pose", "ST-F-005");
  await expect(page.getByTestId("statement-card")).toBeVisible({ timeout: 120_000 });
  await page.waitForTimeout(1_000);
  notes.layoutStatement800 = await checkShelf(page, "1280x800, statement card open");
  await shot(page, "07-1280x800-statement-card-open");
  await openCard(page, itemA);
  notes.layoutStatementOpen800 = await checkShelf(page, "1280x800, statement card and run card open");
  await shot(page, "08-1280x800-statement-and-run-card-open");
  expect(errors).toEqual([]);
  test.info().annotations.push({ type: "notes", description: JSON.stringify(notes) });
});
});
