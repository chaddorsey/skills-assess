// Plan 019, unit F6 (OD10 and OD11, proceeding on the best guesses; profile off, as every spec without defaults=on).
//
// (a) "Next page" on flood, `nextpage=1`: on a1p7 the control is there with the existing words ("Next page"), enabled
//     between runs. The student presses the simulation's own Start: the control is disabled ("run-open"), and a press
//     on it changes nothing. The student presses Restart (the run is abandoned: no run open): the control is enabled.
//     The student presses "Next page": the simulation reloads with a2p1's parameters in the same frame and the record
//     carries on: exactly one entry is appended at the press, the `rung` entry for a2p1, at the last seq + 1; no
//     `action-dispatched` entry; seq strictly increasing across the change. After the reload the bridge is ready again
//     and the student's Start in the new document is in the record stamped a2p1 (the stream flows after the reload),
//     and the control says a2p1 -> a2p6.
// (b) Flood's wordless page tour, `tour=1`, on a1p7: the tour `tour-a1p7` plays to its end untouched; every action of it
//     is in the record as `action-dispatched`, source `script`, of wordless types only; none is rejected; it points at
//     exactly the stops pinned in sims/flooding-model/page-tours.test.ts (the owner's sheet, row 1); no `say`,
//     `setPrompt` or `statement` entry in its window. One picture while it plays.
//
// Every press is the spec's, as a student's; Hazbot presses nothing in flood. Each test is bounded at 5 minutes and
// every wait has its own bound.
import { mkdirSync } from "node:fs";
import type { Frame, FrameLocator, Page } from "@playwright/test";
import { ACTION_SPECS, type ActionType } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const LOAD_MS = 150_000;
const SHOTS = new URL("../../../docs/completion/019-F6-shots/", import.meta.url);
const WORDS = (t: string): boolean => ACTION_SPECS[t as ActionType]?.words !== false;
const notes: Record<string, unknown> = {};
// The owner's sheet, row 1 (docs/pedagogy/review/page-tours-flood.md); pinned in page-tours.test.ts too.
const A1P7_STOPS = ["anchor:rain-intensity", "anchor:rain-duration", "anchor:starting-water-level", "anchor:graph-tab", "anchor:maps-tab", "region:river-at-gauge-1", "region:river-at-gauge-2", "anchor:time-slider"];

test.setTimeout(300_000);
test.afterAll(() => {
  console.log(`F6-NOTES ${JSON.stringify(notes)}`);
});

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const events = async (page: Page, name: string): Promise<any[]> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name);
const status = (page: Page): Promise<any> => h<any>(page, "pageChange.status");
const nextButton = (page: Page) => page.getByRole("button", { name: "Next page" });
const targetName = (t: any): string => (t?.kind === "anchor" ? `anchor:${t.id}` : t?.kind === "region" ? `region:${t.region?.name ?? t.name}` : String(t?.kind));

async function liveFrame(page: Page): Promise<Frame> {
  const f = await (await page.locator(SIM).elementHandle())!.contentFrame();
  if (!f) throw new Error("live flood frame not found");
  return f;
}

// The flood simulation loaded, its data ready, Start enabled, the bridge ready.
async function simReady(page: Page): Promise<FrameLocator> {
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect.poll(async () => (await liveFrame(page)).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] }).toBe(true);
  await expect(start).toBeEnabled({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: LOAD_MS });
  return sim;
}

async function press(page: Page, sim: FrameLocator, name: string, button: string): Promise<any> {
  const before = (await events(page, name)).length;
  await sim.locator(`[data-testid="${button}"]`).click();
  await page.mouse.move(640, 880);
  await expect.poll(async () => (await events(page, name)).length, { timeout: 60_000 }).toBe(before + 1);
  return (await events(page, name)).at(-1);
}

test("(a) Next page on flood, nextpage=1: a1p7 -> a2p1 between runs, refused while a run is open, the record carries on", async ({ page }) => {
  const t0 = Date.now();
  await page.goto("/?sim=flooding-model&page=a1p7&nextpage=1", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.pageChange && !!(window as any).__hazbot?.record, undefined, { timeout: LOAD_MS });
  let sim = await simReady(page);
  notes.loadA1p7S = Math.round((Date.now() - t0) / 1000);
  await h(page, "hazbotReady");

  // Between runs: shown, the existing words, enabled; outside the thinking region.
  await expect(nextButton(page)).toBeVisible({ timeout: 30_000 });
  await expect(nextButton(page)).toBeEnabled();
  expect(await page.locator('[data-testid="thinking-region"] [data-testid^="page-change"]').count()).toBe(0);
  expect(await status(page)).toMatchObject({ page: "a1p7", next: "a2p1", shown: true, enabled: true, loading: false, changes: 0 });

  // A run open: refused.
  await press(page, sim, "SimulationStarted", "start-stop-button");
  await expect(nextButton(page)).toBeDisabled({ timeout: 30_000 });
  await expect(page.getByTestId("page-change-why")).toHaveText("You can go to the next page when the run is over.");
  expect(await status(page)).toMatchObject({ page: "a1p7", blocked: "run-open", enabled: false, changes: 0 });
  const whileOpen = (await record(page)).length;
  await nextButton(page).click({ force: true, timeout: 10_000 }).catch(() => {});
  await page.waitForTimeout(1_000);
  expect((await record(page)).filter((e) => e.kind === "rung").map((e) => e.enteredRung)).toEqual(["a1p7"]);
  expect((await status(page)).changes).toBe(0);
  notes.entriesWhileOpen = (await record(page)).length - whileOpen;

  // Restart: the run is abandoned, no run open: enabled.
  await press(page, sim, "SimulationRestarted", "restart-button");
  await expect(nextButton(page)).toBeEnabled({ timeout: 30_000 });

  // The press: one rung entry, at the last seq + 1, nothing else.
  const before = await record(page);
  const lastSeq = before.at(-1)!.seq;
  await nextButton(page).click({ timeout: 10_000 });
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "rung" && e.enteredRung === "a2p1"), { timeout: 10_000 }).toBe(true);
  const at = await record(page);
  const rung = at.find((e) => e.kind === "rung" && e.enteredRung === "a2p1")!;
  expect(rung.seq).toBe(lastSeq + 1);
  expect(at.filter((e) => e.kind === "rung").map((e) => e.enteredRung)).toEqual(["a1p7", "a2p1"]);
  expect(at.find((e) => e.seq > lastSeq)).toMatchObject({ kind: "rung", enteredRung: "a2p1" });
  expect(at.filter((e) => (e.kind === "action-dispatched" || e.kind === "action-rejected") && e.action?.type === "nextPage")).toEqual([]);
  expect(new URL(page.url()).searchParams.get("page")).toBe("a2p1");

  // The new document: a2p1's parameters, the bridge ready again, the stream flowing, stamped a2p1.
  const t1 = Date.now();
  await expect.poll(async () => (await status(page)).loading, { timeout: LOAD_MS, intervals: [1000] }).toBe(false);
  sim = await simReady(page);
  notes.loadA2p1S = Math.round((Date.now() - t1) / 1000);
  notes.frameSrc = await page.locator(SIM).getAttribute("src");
  expect(await status(page)).toMatchObject({ page: "a2p1", next: "a2p6", shown: true, enabled: true, changes: 1 });
  const started = await press(page, sim, "SimulationStarted", "start-stop-button");
  expect(started.rung).toBe("a2p1");
  await expect(nextButton(page)).toBeDisabled({ timeout: 30_000 });
  const all = await record(page);
  for (let i = 1; i < all.length; i++) expect(all[i].seq, `seq at ${i}`).toBe(all[i - 1].seq + 1);
  expect(all.filter((e) => e.kind === "rung")).toHaveLength(2);
  notes.recordA = all.slice(before.length - 3).map((e) => `${e.seq} ${e.kind}${e.name ? `:${e.name}` : ""}${e.enteredRung ? `:${e.enteredRung}` : ""} rung=${e.rung}`);
});

test("(b) flood's page tour, tour=1, on a1p7: tour-a1p7 plays to its end, wordless, nothing rejected, the sheet's stops", async ({ page }) => {
  const t0 = Date.now();
  await page.goto("/?sim=flooding-model&page=a1p7&tour=1", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.tour && !!(window as any).__hazbot?.record, undefined, { timeout: LOAD_MS });
  expect(await page.evaluate(() => (window as any).__hazbot.tourRefused ?? null)).toBeNull();
  const tour = (): Promise<any> => h<any>(page, "tour.status");
  await expect.poll(async () => (await tour()).visits[0]?.startSeq ?? null, { timeout: 200_000, intervals: [500] }).not.toBeNull();
  notes.tourPlayingAtS = Math.round((Date.now() - t0) / 1000);
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.action?.type === "pulse"), { timeout: 30_000, intervals: [200] })
    .toBe(true);
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: new URL("01-a1p7-tour-first-ring.png", SHOTS).pathname });
  await expect.poll(async () => (await tour()).visits[0]?.end ?? null, { timeout: 90_000, intervals: [250] }).toBe("finished");
  const st = await tour();
  const v = st.visits[0];
  expect(st.visits.map((x: any) => [x.page, x.script])).toEqual([["a1p7", "tour-a1p7"]]);
  notes.readiness = st.readiness;
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.source === "script" && e.action.type === "goHome"), { timeout: 30_000 })
    .toBe(true);
  const rec = await record(page);
  const end = Math.max(v.endSeq, rec.filter((e) => e.kind === "action-dispatched" && e.source === "script").at(-1)!.seq);
  const win = rec.filter((e) => e.seq >= v.rungSeq && e.seq <= end);
  expect(win.filter((e) => e.kind === "statement")).toEqual([]);
  expect(win.filter((e) => e.kind === "action-rejected")).toEqual([]);
  expect(win.filter((e) => (e.kind === "action-dispatched") && ["say", "setPrompt"].includes(e.action?.type))).toEqual([]);
  const dispatched = rec.filter((e) => e.kind === "action-dispatched" && e.seq > v.startSeq && e.seq <= end);
  for (const e of dispatched) {
    expect(e.source, `seq ${e.seq}`).toBe("script");
    expect(WORDS(e.action.type), `seq ${e.seq} ${e.action.type}`).toBe(false);
  }
  expect(dispatched.filter((e) => e.action.type === "pointAt").map((e) => targetName(e.action.target))).toEqual(A1P7_STOPS);
  expect(dispatched.map((e) => e.action.type).slice(-2)).toEqual(["clearPulse", "goHome"]);
  notes.tourActions = dispatched.length;
  notes.tourS = Math.round((dispatched.at(-1)!.at - dispatched[0]!.at) / 1000);
});
