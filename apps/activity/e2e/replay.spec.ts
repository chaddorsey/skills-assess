// Plan 005, unit V8: the replay viewer (R11–R14, R14a; K11, K13; amendment 75).
//
// Every run here is a live run of the simulation on our page with
// `engine=causal`: sparks placed through the simulation's own test helper
// (`window.test`), Start, pause and resume through its own buttons, each item
// saved with "Save this run" / "Save this moment" as a student saves it, and
// each replay opened, played, scrubbed and closed through the viewer's own
// controls as a student works them. The viewer replays in a second frame
// (test id `replay-frame`) that is wired to nothing.
//
// Test 1 (A2P3): the Replay control is disabled while the live run is running
// and enabled when it is paused; the run, saved while running, is completed at
// its end; the page's question (row 2) is open with 30 s of its 45 s wait
// elapsed when the viewer is opened; the viewer is open for 60 s, `nextPage`
// is refused meanwhile, and Play reaches the last tick: exact; closed: the
// question has not lapsed, no support entry was written in the interval, and
// it lapses 15 s later; the record gained `replay` entries and no
// `student-event`; the run count is unchanged.
// Test 2 (A2P3): a moment opens at its tick, exact; seek backward to the
// first tick and forward to the end, exact; the live run, paused, keeps its
// model-state digest through opening, seeking and closing; closing mid-seek
// leaves no frame and appends `closed`.
// Test 3 (A2P3): one stored step altered: differs, and the card is labelled
// after closing and after a reload; the stored engine changed: "not checked on
// this browser", nothing recorded or labelled; the stored build changed: not
// offered, and says why.
//
// HAZBOT_V8_SHOTS=1 writes the screenshots to docs/completion/V8-shots/.
import { mkdirSync } from "node:fs";
import type { Frame, FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const SIM_PATH = "/sim/wildfire-model/index.html";
const URL_A2P3 = "/?page=a2p3&engine=causal";
const RUN_LIMIT_MS = 30 * 60_000;
const SHOTS = new URL("../../../docs/completion/V8-shots/", import.meta.url);
const WORDS = {
  whileRunning: "Pause or finish the run to replay it.",
  otherBuild: "This can't be replayed: the simulation has changed since it was saved.",
  exact: "This replay matches the original.",
  differs: "This replay differs from the original.",
  notChecked: "Not checked on this browser.",
};
const notes: Record<string, unknown> = {};

const shot = async (page: Page, name: string): Promise<void> => {
  if (process.env.HAZBOT_V8_SHOTS !== "1") return;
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
const now = (page: Page): Promise<number> => page.evaluate(() => Date.now());
// The live simulation's frame (the replay frame carries `runSeed=` in its URL).
const liveFrame = (page: Page): Frame => {
  const f = page.frames().find((x) => x.url().includes(SIM_PATH) && !x.url().includes("runSeed="));
  if (!f) throw new Error("live simulation frame not found");
  return f;
};
const model = (page: Page) =>
  liveFrame(page).evaluate(() => {
    const s = (window as any).sim;
    return { time: s.time as number, running: !!s.simulationRunning };
  });
const viewer = (page: Page): Promise<any> => h<any>(page, "savedRuns.viewer");

async function boot(page: Page, url: string): Promise<FrameLocator> {
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.savedRuns && !!(window as any).__hazbot?.engine, undefined, { timeout: 600_000 });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 600_000 });
  await h(page, "hazbotReady");
  await page.waitForTimeout(2000);
  return sim;
}

async function sparks(page: Page): Promise<void> {
  await liveFrame(page).evaluate(() => {
    (window as any).test.placeSparkInZone(0);
    (window as any).test.placeSparkInZone(1);
  });
}
async function press(page: Page, sim: FrameLocator, name: string, button: string): Promise<any> {
  const before = (await events(page, name)).length;
  await sim.locator(`[data-testid="${button}"]`).click();
  await page.mouse.move(640, 780);
  await expect.poll(async () => (await events(page, name)).length, { timeout: 60_000 }).toBe(before + 1);
  return (await events(page, name)).at(-1);
}
const pressStart = (page: Page, sim: FrameLocator) => press(page, sim, "SimulationStarted", "start-button");
const pressPause = (page: Page, sim: FrameLocator) => press(page, sim, "SimulationStopped", "start-button");
async function untilEnded(page: Page, start: any): Promise<any> {
  await expect
    .poll(async () => (await events(page, "SimulationEnded")).some((e) => e.seq > start.seq), { timeout: RUN_LIMIT_MS, intervals: [2000] })
    .toBe(true);
  return (await events(page, "SimulationEnded")).find((e) => e.seq > start.seq);
}
async function untilModelTime(page: Page, minutes: number): Promise<void> {
  await expect.poll(async () => (await model(page)).time, { timeout: 300_000, intervals: [100] }).toBeGreaterThan(minutes);
}

// The student's saves; each returns the `saved` entry.
async function save(page: Page, which: "run" | "moment"): Promise<any> {
  const before = (await record(page)).filter((e) => e.kind === "saved").length;
  const button = page.getByTestId(which === "run" ? "saved-runs-save-run" : "saved-runs-save-moment");
  await expect(button).toBeVisible({ timeout: 60_000 });
  await button.click();
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "saved").length, { timeout: 60_000 }).toBe(before + 1);
  return (await record(page)).filter((e) => e.kind === "saved").at(-1);
}

const card = (page: Page, item: string): Locator => page.locator(`[data-testid="saved-card"][data-item="${item}"]`);
// Opens the card (its summary is a <details> toggle), if it is not open.
async function openCard(page: Page, item: string): Promise<Locator> {
  const c = card(page, item);
  await expect(c).toBeVisible({ timeout: 60_000 });
  if (!(await c.locator("details").evaluate((d) => (d as HTMLDetailsElement).open))) await c.locator("summary").click();
  await expect(c.locator("details")).toHaveJSProperty("open", true);
  return c;
}

// Presses the card's Replay control; returns the `opened` entry.
async function replay(page: Page, item: string): Promise<any> {
  const c = await openCard(page, item);
  const before = (await record(page)).length;
  await c.getByTestId("saved-card-replay").click();
  await expect(page.getByTestId("replay-viewer")).toBeVisible({ timeout: 30_000 });
  await expect.poll(async () => (await record(page)).slice(before).find((e) => e.kind === "replay" && e.op === "opened") ?? null, { timeout: 30_000 }).not.toBeNull();
  return (await record(page)).slice(before).find((e) => e.kind === "replay" && e.op === "opened");
}
async function untilReady(page: Page, tick?: number): Promise<any> {
  await expect
    .poll(async () => {
      const v = await viewer(page);
      return v.phase === "ready" && (tick === undefined || v.tick === tick);
    }, { timeout: 600_000, intervals: [500] })
    .toBe(true);
  return viewer(page);
}
async function closeViewer(page: Page): Promise<any> {
  const before = (await record(page)).length;
  await page.getByTestId("replay-close").click();
  await expect(page.getByTestId("replay-viewer")).toBeHidden();
  await expect(page.locator('[data-testid="replay-frame"]')).toHaveCount(0);
  await expect.poll(async () => (await record(page)).slice(before).find((e) => e.kind === "replay" && e.op === "closed") ?? null).not.toBeNull();
  return (await record(page)).slice(before).find((e) => e.kind === "replay" && e.op === "closed");
}
const between = (entries: any[], a: any, b: any) => entries.filter((e) => e.seq > a.seq && e.seq < b.seq);

// Changes an item's stored `replay` piece in the browser's content store (the
// test's own edit of what was saved; the page offers no way to do this).
const alterPiece = (page: Page, item: string, change: "step" | "engine" | "build") =>
  page.evaluate(
    async ([it, ch]) => {
      const db: IDBDatabase = await new Promise((res, rej) => {
        const r = indexedDB.open("hazbot.content.v1", 1);
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
      const get = (): Promise<any> =>
        new Promise((res, rej) => {
          const r = db.transaction("pieces", "readonly").objectStore("pieces").get([it, "replay"]);
          r.onsuccess = () => res(r.result);
          r.onerror = () => rej(r.error);
        });
      const line = await get();
      const v = { ...line.value };
      if (ch === "step") {
        const bytes = Uint8Array.from(atob(v.steps), (c) => c.charCodeAt(0));
        const view = new DataView(bytes.buffer);
        view.setFloat64(16, view.getFloat64(16, true) * 3, true);
        let s = "";
        bytes.forEach((b) => (s += String.fromCharCode(b)));
        v.steps = btoa(s);
      } else if (ch === "engine") v.engine = { family: "gecko", major: 1 };
      else v.build = "index.00000000000000000000.js";
      await new Promise<void>((res, rej) => {
        const tx = db.transaction("pieces", "readwrite");
        tx.objectStore("pieces").put({ ...line, value: v });
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
      });
      db.close();
      return { ticks: v.ticks, build: v.build, engine: v.engine };
    },
    [item, change] as const,
  );

test.afterAll(() => {
  console.log(`V8-NOTES ${JSON.stringify(notes)}`);
});

test("a full run: Replay disabled while running; the question waits while the viewer is open (30 s / 60 s / 15 s); Play to the end is exact", async ({ page }) => {
  test.setTimeout(3_600_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page, URL_A2P3);
  await sparks(page);
  const start = await pressStart(page, sim);
  await untilModelTime(page, 200);

  // Saved while running: the card's Replay is offered and disabled, with the reason shown.
  const saved = await save(page, "run");
  expect(saved).toMatchObject({ reproducible: true, reason: null });
  const c = await openCard(page, saved.item);
  await expect(c.getByTestId("saved-card-replay")).toBeDisabled();
  await expect(c.getByTestId("saved-card-replay-why")).toHaveText(WORDS.whileRunning);
  await shot(page, "3-replay-disabled-while-running");
  // Paused: enabled. Resumed: disabled again.
  await pressPause(page, sim);
  await expect(c.getByTestId("saved-card-replay")).toBeEnabled();
  await expect(c.getByTestId("saved-card-replay-why")).toHaveCount(0);
  await pressStart(page, sim);
  await expect(c.getByTestId("saved-card-replay")).toBeDisabled();
  const end = await untilEnded(page, start);
  notes.endReason = end.data?.reason;
  await expect(c.getByTestId("saved-card-replay")).toBeEnabled({ timeout: 30_000 });
  // V7: the piece of a run saved while running is completed when it ends.
  await expect.poll(async () => (await h<any[]>(page, "savedRuns.replayCompletions")).some((x) => x.item === saved.item), { timeout: 60_000 }).toBe(true);
  const live = await model(page);

  // The page's question about the run (row 2), open.
  await expect.poll(async () => (await record(page)).find((e) => e.kind === "elicitation" && e.response === null && e.seq > end.seq) ?? null, { timeout: 300_000, intervals: [500] }).not.toBeNull();
  const asked = (await record(page)).find((e) => e.kind === "elicitation" && e.response === null && e.seq > end.seq);
  await expect(page.getByTestId("engine-card")).toBeVisible();
  const runsBefore = (await h<any>(page, "engine.facts")).runs.length;
  const startedBefore = (await events(page, "SimulationStarted")).length;
  const endedBefore = (await events(page, "SimulationEnded")).length;
  // 30 s of its 45 s wait elapsed.
  await page.waitForTimeout(Math.max(0, asked.at + 30_000 - (await now(page))));
  const opened = await replay(page, saved.item);
  notes.openedAfterAskedMs = opened.at - asked.at;
  expect(opened.at - asked.at, "opened with 30 s of the wait elapsed").toBeGreaterThanOrEqual(30_000);
  // (The press itself takes a moment: reading the item's piece before `opened` is appended.)
  expect(opened.at - asked.at).toBeLessThan(40_000);
  expect(opened).toMatchObject({ item: saved.item, tick: 0 });
  await expect(page.locator('[data-testid="replay-frame"]')).toHaveCount(1);
  await expect(page.locator(SIM)).toHaveCount(1);

  // nextPage is refused while the viewer is open (assessment A9).
  const refused = await h<any>(page, "dispatch", { source: "script", action: { type: "nextPage" } });
  expect(refused.accepted).toMatchObject({ ok: false, reason: "replay-open: the replay viewer is open" });
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "action-rejected" && e.seq > opened.seq).map((e) => e.reason), { timeout: 30_000 }).toEqual([
    "replay-open: the replay viewer is open",
  ]);

  // The replay loads; Play (it may still be playing when the 60 s are up:
  // closing then is closing mid-play).
  const ready = await untilReady(page, 0);
  notes.fullRun = { lastTick: ready.lastTick, loadMs: ready.loadMs, liveTime: live.time };
  await page.getByTestId("replay-play").click();

  // Open for 60 s.
  await page.waitForTimeout(Math.max(0, opened.at + 60_000 - (await now(page))));
  const pressAt = Date.now();
  const closed = await closeViewer(page);
  notes.openForMs = closed.at - opened.at;
  // How long the Close press took to land while the replay plays (the replay
  // frame shares the page's main thread): measured, not asserted below 10 s.
  notes.closeLatencyMs = closed.at - pressAt;
  expect(closed.at - opened.at).toBeGreaterThanOrEqual(60_000);
  expect(closed.at - opened.at).toBeLessThan(70_000);
  const inside = between(await record(page), opened, closed);
  notes.inside = inside.map((e) => ({ kind: e.kind, op: e.op, reason: e.reason }));
  expect(inside.filter((e) => e.kind === "support"), "no support entry in the interval").toEqual([]);
  expect(inside.filter((e) => e.kind === "student-event"), "no simulation event from the replay").toEqual([]);
  expect(inside.filter((e) => e.kind === "uptake" || e.kind === "elicitation")).toEqual([]);
  // The question has not lapsed.
  expect((await h<any>(page, "engine.status")).openQuestion).toBe(asked.questionId);
  await expect(page.getByTestId("engine-card")).toBeVisible();

  // It lapses 15 s later (45 s of its wait, the 60 s left out).
  const due = closed.at + (45_000 - (opened.at - asked.at));
  await page.waitForTimeout(Math.max(0, due - 1_500 - (await now(page))));
  expect((await h<any>(page, "engine.status")).openQuestion, "not lapsed 1.5 s before it is due").toBe(asked.questionId);
  await expect.poll(async () => (await h<any>(page, "engine.status")).openQuestion, { timeout: 15_000, intervals: [100] }).toBeNull();
  const lapsedAt = await now(page);
  notes.lapse = { dueAfterCloseMs: due - closed.at, observedAfterCloseMs: lapsedAt - closed.at };
  expect(lapsedAt).toBeGreaterThanOrEqual(due - 1_500);
  expect(lapsedAt).toBeLessThan(due + 5_000);

  // Replay again, Play to the last tick: exact.
  const opened2 = await replay(page, saved.item);
  await untilReady(page, 0);
  await page.getByTestId("replay-play").click();
  await expect.poll(async () => {
    const v = await viewer(page);
    return v.phase === "ready" && v.tick === v.lastTick ? v.result : null;
  }, { timeout: 600_000, intervals: [500] }).toBe("exact");
  await expect(page.getByTestId("replay-message")).toHaveText(WORDS.exact);
  const checked = (await record(page)).filter((e) => e.kind === "replay" && e.op === "checked" && e.seq > opened2.seq);
  expect(checked).toHaveLength(1);
  expect(checked[0]).toMatchObject({ item: saved.item, result: "exact", engine: { family: "chromium" } });
  expect(checked[0].tick).toBe(ready.lastTick);
  notes.fullRun = { ...(notes.fullRun as object), openToExactMs: checked[0].at - opened2.at };
  await shot(page, "1-viewer-full-run-exact");
  const closed2 = await closeViewer(page);
  expect(between(await record(page), opened2, closed2).filter((e) => e.kind === "student-event")).toEqual([]);

  // The run count is unchanged; the record gained replay entries and no student-event.
  expect((await h<any>(page, "engine.facts")).runs.length).toBe(runsBefore);
  expect((await events(page, "SimulationStarted")).length).toBe(startedBefore);
  expect((await events(page, "SimulationEnded")).length).toBe(endedBefore);
  const replays = (await record(page)).filter((e) => e.kind === "replay");
  notes.replayOps = replays.map((e) => `${e.op}:${e.tick}${e.result ? `:${e.result}` : ""}`);
  expect(replays.map((e) => e.op).filter((op) => op !== "checked")).toEqual(["opened", "closed", "opened", "closed"]);
  expect(replays.filter((e) => e.op === "checked").every((e) => e.result === "exact")).toBe(true);
  expect(errors).toEqual([]);
});

test("a moment opens at its tick, exact; seek back and forward, exact; the paused live run keeps its digest; closing mid-seek", async ({ page }) => {
  test.setTimeout(3_600_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page, URL_A2P3);
  await sparks(page);
  await pressStart(page, sim);
  await untilModelTime(page, 2000);
  await pressPause(page, sim);
  const moment = await save(page, "moment");
  expect(moment).toMatchObject({ itemKind: "moment", reproducible: true });
  await page.waitForTimeout(1000);
  const live0 = await model(page);
  const digest0 = await h<string>(page, "savedRuns.liveDigest");
  const piece = await h<any>(page, "savedRuns.replayPiece", moment.item);

  // R12: opens at the moment's own tick, the scrubber spanning the run up to it.
  const opened = await replay(page, moment.item);
  expect(opened.tick).toBe(piece.ticks);
  const v0 = await untilReady(page, piece.ticks);
  expect(v0).toMatchObject({ lastTick: piece.ticks, result: "exact" });
  notes.moment = { ticks: piece.ticks, loadMs: v0.loadMs };
  await expect(page.getByTestId("replay-scrubber")).toHaveAttribute("max", String(piece.ticks));
  await expect(page.getByTestId("replay-message")).toHaveText(WORDS.exact);
  await shot(page, "2-viewer-moment-exact");

  // Seek backward to the first tick, then forward to the end: exact.
  const scrub = page.getByTestId("replay-scrubber");
  await scrub.focus();
  await page.keyboard.press("Home");
  const vBack = await untilReady(page, 0);
  expect(vBack.result).toBeNull();
  await page.keyboard.press("End");
  const vEnd = await untilReady(page, piece.ticks);
  expect(vEnd.result).toBe("exact");
  const closed = await closeViewer(page);
  const ops = between(await record(page), { seq: opened.seq - 1 }, { seq: closed.seq + 1 }).filter((e) => e.kind === "replay");
  expect(ops.map((e) => `${e.op}:${e.tick}${e.result ? `:${e.result}` : ""}`)).toEqual([
    `opened:${piece.ticks}`,
    `checked:${piece.ticks}:exact`,
    "sought:0",
    `sought:${piece.ticks}`,
    `checked:${piece.ticks}:exact`,
    `closed:${piece.ticks}`,
  ]);

  // The live simulation, paused underneath, is untouched.
  expect(await h<string>(page, "savedRuns.liveDigest")).toBe(digest0);
  expect(await model(page)).toEqual(live0);

  // Closing mid-seek: back to the start, then End and at once Escape.
  const opened2 = await replay(page, moment.item);
  await untilReady(page, piece.ticks);
  await scrub.focus();
  await page.keyboard.press("Home");
  await untilReady(page, 0);
  await page.keyboard.press("End");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("replay-viewer")).toBeHidden();
  await expect(page.locator('[data-testid="replay-frame"]')).toHaveCount(0);
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "replay" && e.seq > opened2.seq).at(-1)?.op).toBe("closed");
  await page.waitForTimeout(3000);
  const after = (await record(page)).filter((e) => e.kind === "replay" && e.seq > opened2.seq);
  notes.midSeek = after.map((e) => `${e.op}:${e.tick}`);
  const lastSought = after.filter((e) => e.op === "sought").at(-1);
  expect(lastSought.tick).toBe(piece.ticks);
  expect(after.filter((e) => e.op === "checked" && e.seq > lastSought.seq), "the seek was cut short: no check after it").toEqual([]);
  expect(after.at(-1)).toMatchObject({ op: "closed" });
  expect(after.at(-1).tick).not.toBe(piece.ticks);
  expect(await h<string>(page, "savedRuns.liveDigest")).toBe(digest0);
  expect(await model(page)).toEqual(live0);
  // Nothing the replay instance did reached the record: no simulation event
  // inside any interval the viewer was open (the live frame's own mouse
  // events outside them are the live simulation's).
  const all = await record(page);
  const opens = all.filter((e) => e.kind === "replay" && e.op === "opened");
  const closes = all.filter((e) => e.kind === "replay" && e.op === "closed");
  expect(opens.length).toBe(closes.length);
  for (const [i, o] of opens.entries()) expect(between(all, o, closes[i]).filter((e) => e.kind === "student-event")).toEqual([]);
  expect(errors).toEqual([]);
});

test("an altered step differs and is labelled after closing and on reload; another engine is not checked; another build is not offered", async ({ page }) => {
  test.setTimeout(3_600_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page, URL_A2P3);
  await sparks(page);
  await pressStart(page, sim);
  await untilModelTime(page, 300);
  await pressPause(page, sim);
  const m1 = await save(page, "moment");
  const r1 = await save(page, "run");
  await pressStart(page, sim);
  await untilModelTime(page, 700);
  await pressPause(page, sim);
  const m2 = await save(page, "moment");
  for (const s of [m1, r1, m2]) expect(s).toMatchObject({ reproducible: true });
  const altered = {
    m1: await alterPiece(page, m1.item, "step"),
    r1: await alterPiece(page, r1.item, "engine"),
    m2: await alterPiece(page, m2.item, "build"),
  };
  notes.altered = altered;
  const r1Ticks = altered.r1.ticks as number;

  // One step altered: differs.
  const o1 = await replay(page, m1.item);
  const v1 = await untilReady(page);
  expect(v1.result).toBe("differs");
  await expect(page.getByTestId("replay-message")).toHaveText(WORDS.differs);
  await shot(page, "5-viewer-differs");
  await closeViewer(page);
  const check1 = (await record(page)).filter((e) => e.kind === "replay" && e.op === "checked" && e.seq > o1.seq);
  expect(check1).toHaveLength(1);
  expect(check1[0]).toMatchObject({ item: m1.item, result: "differs" });
  await expect(card(page, m1.item).getByTestId("saved-card-differs")).toHaveText(WORDS.differs);
  await openCard(page, m1.item);
  await shot(page, "4-card-differs");

  // The stored engine is another: not checked on this browser; nothing recorded or labelled.
  const o2 = await replay(page, r1.item);
  await untilReady(page, 0);
  // A run opens at its first tick: to its end.
  await page.getByTestId("replay-scrubber").focus();
  await page.keyboard.press("End");
  const v2 = await untilReady(page, r1Ticks);
  expect(v2.result).toBe("not-checked");
  await expect(page.getByTestId("replay-message")).toHaveText(WORDS.notChecked);
  await shot(page, "6-viewer-not-checked");
  await closeViewer(page);
  expect((await record(page)).filter((e) => e.kind === "replay" && e.seq > o2.seq).map((e) => e.op), "no check recorded").toEqual(["sought", "closed"]);
  await expect(card(page, r1.item).getByTestId("saved-card-differs")).toHaveCount(0);

  // On reload: the label stays; the item of another build is not offered Replay and says why.
  await boot(page, URL_A2P3);
  await expect(card(page, m1.item).getByTestId("saved-card-differs")).toHaveText(WORDS.differs, { timeout: 60_000 });
  await expect(card(page, r1.item).getByTestId("saved-card-differs")).toHaveCount(0);
  const c2 = await openCard(page, m2.item);
  await expect(c2.getByTestId("saved-card-replay-why")).toHaveText(WORDS.otherBuild);
  await expect(c2.getByTestId("saved-card-replay")).toHaveCount(0);
  await expect(card(page, m1.item)).toHaveAttribute("data-replay", "enabled");
  await shot(page, "7-not-offered-other-build");
  const offers = await h<any[]>(page, "savedRuns.replayOffers");
  notes.offersAfterReload = offers;
  expect(offers.find((x) => x.item === m2.item)).toMatchObject({ offer: { shown: false, why: WORDS.otherBuild } });
  expect(errors).toEqual([]);
});
