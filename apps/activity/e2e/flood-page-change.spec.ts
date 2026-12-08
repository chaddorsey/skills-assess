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
// Plan 019, unit F6b: "Next page" on flood is a full page navigation (the address with the next page, every other
// switch kept; the record persists in localStorage; features/page-arrival.ts). Extended, nothing weakened:
// (a) also: the press is followed by a new document (the old one's marker gone), the URL's page is a2p1, the record
//     still holds exactly one `rung` entry for a2p1 (the load reached by the change writes none), at the last seq + 1,
//     followed only by entries stamped a2p1, the new document's `session` entry among them; the new page's control
//     still counts one change.
// (c) `statements=1&tour=1&nextpage=1`: on a1p7 the a1p7-only statements ST-F-001..004 are statements of the page;
//     after "Next page" (a new document) each is refused as "not a statement of this page (a2p1)" (the card mounted on
//     a2p1), an a2p1 statement is not refused for its page, exactly one `rung` entry for a2p1, and the new page's tour
//     `tour-a2p1` plays to its end with nothing rejected (F6's gen-flood-pt-next: the next page's tour after Next page).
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
// Plan 019, unit F6b: the old document is marked before the press; a new document (the navigation) has no mark.
const markDocument = (page: Page): Promise<void> => page.evaluate(() => void ((window as any).__f6bOldDocument = true));
async function newDocument(page: Page): Promise<void> {
  await expect
    .poll(async () => page.evaluate(() => !(window as any).__f6bOldDocument && !!(window as any).__hazbot?.record && !!(window as any).__hazbot?.pageChange).catch(() => false), { timeout: LOAD_MS, intervals: [500] })
    .toBe(true);
}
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
  await markDocument(page);
  await nextButton(page).click({ timeout: 10_000 });
  // Plan 019, unit F6b: the press loads the whole page afresh on a2p1.
  await newDocument(page);
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "rung" && e.enteredRung === "a2p1"), { timeout: 10_000 }).toBe(true);
  const at = await record(page);
  const rung = at.find((e) => e.kind === "rung" && e.enteredRung === "a2p1")!;
  expect(rung.seq).toBe(lastSeq + 1);
  expect(at.filter((e) => e.kind === "rung").map((e) => e.enteredRung)).toEqual(["a1p7", "a2p1"]);
  expect(at.find((e) => e.seq > lastSeq)).toMatchObject({ kind: "rung", enteredRung: "a2p1" });
  expect(at.filter((e) => (e.kind === "action-dispatched" || e.kind === "action-rejected") && e.action?.type === "nextPage")).toEqual([]);
  expect(new URL(page.url()).searchParams.get("page")).toBe("a2p1");
  // Plan 019, unit F6b: every switch kept; after the rung entry only entries stamped a2p1, the new document's session
  // entry among them (the record persisted across the navigation).
  expect(new URL(page.url()).searchParams.get("nextpage")).toBe("1");
  expect(new URL(page.url()).searchParams.get("sim")).toBe("flooding-model");
  const afterRung = at.filter((e) => e.seq > rung.seq);
  expect(afterRung.every((e) => e.rung === "a2p1")).toBe(true);
  expect(afterRung.some((e) => e.kind === "session")).toBe(true);
  expect(at.filter((e) => e.seq <= lastSeq)).toEqual(before);
  notes.navigatedRecord = at.slice(before.length - 1, before.length + 4).map((e) => `${e.seq} ${e.kind}${e.name ? `:${e.name}` : ""}${e.enteredRung ? `:${e.enteredRung}` : ""} rung=${e.rung}`);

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

// Plan 019, unit F6b.
test("(c) statements=1, tour=1, nextpage=1: after Next page from a1p7 every feature is on a2p1 (the card's page, the tour)", async ({ page }) => {
  const A1P7_ONLY = ["ST-F-001", "ST-F-002", "ST-F-003", "ST-F-004"];
  await page.goto("/?sim=flooding-model&page=a1p7&statements=1&tour=1&nextpage=1", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.pageChange && !!(window as any).__hazbot?.statement && !!(window as any).__hazbot?.tour, undefined, { timeout: LOAD_MS });
  await simReady(page);
  await h(page, "hazbotReady");
  // On a1p7 the a1p7-only statements are the page's (refused for another reason: no completed run yet).
  for (const id of A1P7_ONLY) expect(await h<string | null>(page, "statement.whyNot", id), id).not.toMatch(/is not a statement of this page/);
  expect(await h<string | null>(page, "statement.whyNot", "ST-F-005")).toBe("ST-F-005 is not a statement of this page (a1p7)");
  await expect(nextButton(page)).toBeEnabled({ timeout: 30_000 });
  const before = await record(page);
  const lastSeq = before.at(-1)!.seq;
  await markDocument(page);
  await nextButton(page).click({ timeout: 10_000 });
  await newDocument(page);
  expect(new URL(page.url()).searchParams.get("page")).toBe("a2p1");
  for (const k of ["statements", "tour", "nextpage"]) expect(new URL(page.url()).searchParams.get(k), k).toBe("1");
  await page.waitForFunction(() => !!(window as any).__hazbot?.statement && !!(window as any).__hazbot?.tour, undefined, { timeout: LOAD_MS });
  const at = await record(page);
  const a2p1 = at.filter((e) => e.kind === "rung" && e.enteredRung === "a2p1");
  expect(a2p1).toHaveLength(1);
  expect(a2p1[0].seq).toBeGreaterThan(lastSeq);
  expect(at.filter((e) => e.kind === "rung").map((e) => e.enteredRung)).toEqual(["a1p7", "a2p1"]);
  // The card mounted on a2p1: its debug reports the page in its refusal, and no a1p7-only statement is offered.
  for (const id of A1P7_ONLY) {
    expect(await h<string | null>(page, "statement.whyNot", id), id).toBe(`${id} is not a statement of this page (a2p1)`);
    expect(await h<unknown>(page, "statement.pose", id), id).toBeNull();
  }
  expect(await h<string | null>(page, "statement.whyNot", "ST-F-005")).not.toMatch(/is not a statement of this page/);
  expect(await status(page)).toMatchObject({ page: "a2p1", next: "a2p6", changes: 1 });
  // The next page's tour plays after Next page (F6's sheet, general question 4).
  // Unit M2 (owner's G2 marks, 2026-12-07, 3a B; was: tour-a2p1 polled to end "finished", visits [["a2p1", "tour-a2p1"]]):
  // a2p1 has nothing new against a1p7, so it has no tour: the tour feature is mounted (tour=1, flood has page tours) and
  // stays idle with no visit. The next page's tour after Next page is test (d), a2p1 -> a2p6.
  await simReady(page);
  const tour = (): Promise<any> => h<any>(page, "tour.status");
  await page.waitForTimeout(5_000);
  const st = await tour();
  expect(st.state).toBe("idle");
  expect(st.visits).toEqual([]);
  const rec = await record(page);
  expect(rec.filter((e) => e.kind === "action-rejected" && e.seq > lastSeq)).toEqual([]);
  expect(rec.filter((e) => e.kind === "statement" && e.seq > lastSeq)).toEqual([]);
  notes.tourAfterNextPage = { visits: st.visits, readiness: st.readiness };
});

// Unit M2 (owner's G2 marks, 2026-12-07: 3a B, only what is new against the page before; 3e A, the next page's tour
// plays after "Next page"). From a2p1 (no tour: nothing new against a1p7) "Next page" goes to a2p6, whose tour
// `tour-a2p6` plays to its end and points at exactly the three Gauge tabs, nothing rejected, wordless.
test("(d) M2: tour=1, nextpage=1 on a2p1: no tour there; after Next page tour-a2p6 plays, pointing at the three Gauge tabs only", async ({ page }) => {
  await page.goto("/?sim=flooding-model&page=a2p1&tour=1&nextpage=1", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.pageChange && !!(window as any).__hazbot?.tour, undefined, { timeout: LOAD_MS });
  await simReady(page);
  await h(page, "hazbotReady");
  const tour = (): Promise<any> => h<any>(page, "tour.status");
  await page.waitForTimeout(3_000);
  expect(await tour()).toMatchObject({ state: "idle", visits: [] });
  await expect(nextButton(page)).toBeEnabled({ timeout: 30_000 });
  const lastSeq = (await record(page)).at(-1)!.seq;
  await markDocument(page);
  await nextButton(page).click({ timeout: 10_000 });
  await newDocument(page);
  expect(new URL(page.url()).searchParams.get("page")).toBe("a2p6");
  await page.waitForFunction(() => !!(window as any).__hazbot?.tour, undefined, { timeout: LOAD_MS });
  await expect.poll(async () => (await tour()).visits[0]?.end ?? null, { timeout: 200_000, intervals: [500] }).toBe("finished");
  const st = await tour();
  expect(st.visits.map((x: any) => [x.page, x.script])).toEqual([["a2p6", "tour-a2p6"]]);
  const v = st.visits[0];
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "action-dispatched" && e.source === "script" && e.action.type === "goHome" && e.seq > v.startSeq), { timeout: 30_000 })
    .toBe(true);
  const rec = await record(page);
  expect(rec.filter((e) => e.kind === "action-rejected" && e.seq > lastSeq)).toEqual([]);
  const end = Math.max(v.endSeq, rec.filter((e) => e.kind === "action-dispatched" && e.source === "script").at(-1)!.seq);
  const dispatched = rec.filter((e) => e.kind === "action-dispatched" && e.seq > v.startSeq && e.seq <= end);
  for (const e of dispatched) {
    expect(e.source, `seq ${e.seq}`).toBe("script");
    expect(WORDS(e.action.type), `seq ${e.seq} ${e.action.type}`).toBe(false);
  }
  expect(dispatched.filter((e) => e.action.type === "pointAt").map((e) => targetName(e.action.target))).toEqual(["anchor:gauge-1-tab", "anchor:gauge-2-tab", "anchor:gauge-3-tab"]);
  expect(dispatched.filter((e) => e.action.type === "goHome")).toHaveLength(1);
  notes.m2TourA2p6 = { visits: st.visits, readiness: st.readiness, actions: dispatched.length };
});

// Unit M2 (owner's G2 marks, 2026-12-07: 3c A, flood's acts stop a tour): on a1p7 with tour=1, once the tour plays, the
// student changes the side panel's tab (SidePanelTabChanged, not a press and not in wildfire's list): the tour stops at
// it, the ring is cleared and Hazbot goes home.
test("(e) M2: a tab change stops flood's page tour (stoppedBy SidePanelTabChanged)", async ({ page }) => {
  await page.goto("/?sim=flooding-model&page=a1p7&tour=1", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.tour && !!(window as any).__hazbot?.record, undefined, { timeout: LOAD_MS });
  const sim = await simReady(page);
  const tour = (): Promise<any> => h<any>(page, "tour.status");
  await expect.poll(async () => (await tour()).state, { timeout: 200_000, intervals: [250] }).toBe("playing");
  const tabs = sim.locator('[role="tab"]');
  const names = ["Maps", "Graph"];
  let target: string | null = null;
  for (const n of names) {
    const t = sim.getByRole("tab", { name: n });
    if ((await t.getAttribute("aria-selected")) !== "true") target = n;
  }
  expect(target, `an unselected tab among ${await tabs.count()}`).not.toBeNull();
  await sim.getByRole("tab", { name: target! }).click();
  await page.mouse.move(640, 880);
  await expect.poll(async () => (await tour()).visits[0]?.end ?? null, { timeout: 30_000, intervals: [250] }).toBe("stopped");
  const st = await tour();
  expect(st.visits[0]).toMatchObject({ page: "a1p7", script: "tour-a1p7", end: "stopped", stoppedBy: "SidePanelTabChanged" });
  const rec = await record(page);
  const act = rec.find((e) => e.kind === "student-event" && e.name === "SidePanelTabChanged")!;
  await expect
    .poll(async () => (await record(page)).filter((e) => e.kind === "action-dispatched" && e.source === "script" && e.seq > act.seq).map((e) => e.action.type), { timeout: 10_000 })
    .toEqual(["clearPulse", "goHome"]);
  notes.m2StopByTab = { tab: target, visit: st.visits[0] };
});
