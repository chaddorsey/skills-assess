// Plan 019, unit N3: the replay is the simulation, with its own tabs to flip (features/replay.ts with the members'
// `replayView`; wildfire patch 0007, flood patch 0004).
//
// On each simulation a live run is made and saved as a student makes and saves it, then opened in the replay viewer.
// In the replay frame (not inert; its URL turns on the simulation's replay mode):
//  - every run-changing control the simulation's member lists is disabled (or, for wildfire's top bar reload, not
//    shown), and pressing each changes nothing: the "exact" check at the last tick still passes afterwards;
//  - each tab of the simulation is clicked and shows its graph or gauge for that run (flood: all five tabs, although
//    the live page A2P1 shows only Maps and Graph; wildfire: the Graph tab);
//  - the scrubber goes forward to a point A, then on to B, then back to A: the open graph's data at A after the
//    backward seek equals its data at A from the first visit, ends at A's hour, and differs from B's;
//  - the saved item's `replay` piece carries the live page's display state (the owner: "save the state of what was
//    visible (tabs/controls) and not visible during a run as metadata").
// Nothing the student does in the replay frame reaches the record (no student-event from it). Closing the viewer
// leaves no <dialog> in the page. Pictures to docs/completion/019-N3-shots/.
//
// The member's lists and the saved piece are read through the page's own modules (vite serves `/src/...`); the
// graphs through the replay instance's own globals (flood `window.stores`, wildfire `window.hazbotGraph`), read only.
import { mkdirSync } from "node:fs";
import type { Frame, FrameLocator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const REPLAY = '[data-testid="replay-frame"]';
// Every wait has a limit sized to its step (a stall in n3-b ran to the 50-minute test timeout; docs/completion/019-N3.md).
// Page and simulation loads: a flood or wildfire page loads in 2 to 8 s here (tools/e2e/README.md).
const LOAD_MS = 120_000;
// A seek to any tick of these runs settles in seconds with checkpoints (019-N2: under 1 s).
const SEEK_MS = 120_000;
// Flood's live run from Start to 200 ticks: 7 s in n3-c, n3-d and n3-e (steps "started" 5 s, "paused" 12 s); capped a
// little above.
const TICKS_200_MS = 30_000;
// Wildfire's live run is paused and saved once its model has gone WILDFIRE_HOURS hours (as run-notes.spec.ts pauses
// after a while), never waited to its natural end (that wait held the shared browser queue ~40 minutes in n3-c).
const WILDFIRE_HOURS = 12;
// Measured from Start to 12 model hours: 4 s in n3-d, 5 s in n3-e (steps "started" 29 s, "ran" 34 s); capped at 1 minute.
const WILDFIRE_RUN_MS = 60_000;
// Each test: at most 10 minutes.
const TEST_MS = 600_000;
const SHOTS = new URL("../../../docs/completion/019-N3-shots/", import.meta.url);
const notes: Record<string, unknown> = {};

// Each step logged with its time, and every in-page read bounded, so a stuck step is named in the log.
const T0 = Date.now();
const step = (name: string): void => console.log(`N3-STEP ${Math.round((Date.now() - T0) / 1000)}s ${name}`);
const within = <T>(ms: number, label: string, p: Promise<T>): Promise<T> =>
  Promise.race([p, new Promise<T>((_, reject) => setTimeout(() => reject(new Error(`${label}: no answer in ${ms} ms`)), ms))]);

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

async function press(page: Page, sim: FrameLocator, name: string, button: string): Promise<any> {
  const before = (await events(page, name)).length;
  await sim.locator(`[data-testid="${button}"]`).click({ timeout: 30_000 });
  await page.mouse.move(640, 880);
  await expect.poll(async () => (await events(page, name)).length, { timeout: 60_000 }).toBe(before + 1);
  return (await events(page, name)).at(-1);
}

// The scrubber left at `to` as a drag leaves it; resolves once the viewer shows that tick, ready.
const seekTo = (page: Page, to: number): Promise<void> =>
  page.evaluate(async ([t, ms]) => {
    const dialog = document.querySelector('[data-testid="replay-viewer"]') as HTMLElement;
    const scrub = document.querySelector('[data-testid="replay-scrubber"]') as HTMLInputElement;
    scrub.value = String(t);
    scrub.dispatchEvent(new Event("input", { bubbles: true }));
    scrub.dispatchEvent(new Event("change", { bubbles: true }));
    const limit = performance.now() + ms;
    await new Promise<void>((resolve, reject) => {
      const poll = (): void => {
        if (dialog.dataset.phase === "ready" && dialog.dataset.tick === String(t)) return resolve();
        if (dialog.dataset.phase === "failed") return reject(new Error("the replay failed"));
        if (performance.now() > limit) return reject(new Error("the seek did not settle"));
        setTimeout(poll, 5);
      };
      poll();
    });
  }, [to, SEEK_MS] as const);

// The simulation's member's replay view lists, from the page's own modules.
const memberLists = (page: Page, key: string) => within(30_000, "memberLists", memberListsRaw(page, key));
const memberListsRaw = (page: Page, key: string): Promise<{ viewing: { id: string; selector: string }[]; runChanging: { id: string; selector: string }[] }> =>
  page.evaluate(async (k) => {
    const path = "/src/features/run-record.ts";
    const m = await import(/* @vite-ignore */ path);
    const v = m.runRecordOf({ key: k }).replayView;
    return { viewing: v.viewing, runChanging: v.runChanging };
  }, key);

// The saved item's replay piece's display state, from the page's own content store.
const savedDisplay = (page: Page, key: string, item: string): Promise<any> => within(30_000, "savedDisplay", savedDisplayRaw(page, key, item));
const savedDisplayRaw = (page: Page, key: string, item: string): Promise<any> =>
  page.evaluate(async ([k, i]) => {
    const path = "/src/evidence/content.ts";
    const m = await import(/* @vite-ignore */ path);
    const line = await m.openContentStore(k).get(i, "replay");
    return line?.value?.display ?? null;
  }, [key, item] as const);

const replayFrame = async (page: Page): Promise<Frame> => (await (await page.locator(REPLAY).elementHandle())!.contentFrame())!;

// Each run-changing control: absent, or disabled (its own `disabled`, `aria-disabled`, or MUI's disabled class on it
// or on what it holds).
const controlStates = (frame: Frame, list: { id: string; selector: string }[]) =>
  frame.evaluate((l) => l.map(({ id, selector }) => {
    const el = document.querySelector(selector) as HTMLElement | null;
    if (!el) return { id, state: "absent" };
    const disabled = (e: Element): boolean =>
      (e as HTMLButtonElement).disabled === true || e.getAttribute("aria-disabled") === "true" || e.classList.contains("Mui-disabled") || e.classList.contains("disabled") || [...e.classList].some((c) => /--disabled--/.test(c));
    const held = [...el.querySelectorAll("*")];
    return { id, state: disabled(el) || held.some((e) => e.matches('[role="slider"], [role="button"], button, input') && disabled(e)) ? "disabled" : "enabled" };
  }), list);

// Presses each run-changing control that is there, as a student would try to (forced: a disabled control takes the
// press and does nothing).
async function pressAll(frame: FrameLocator, list: { id: string; selector: string }[]): Promise<string[]> {
  const pressed: string[] = [];
  for (const c of list) {
    const loc = frame.locator(c.selector).first();
    if ((await loc.count()) === 0 || !(await loc.isVisible())) continue;
    await loc.click({ force: true, timeout: 10_000 }).catch(() => undefined);
    pressed.push(c.id);
  }
  return pressed;
}

async function saveAndOpen(page: Page, item: string): Promise<{ opened: any; last: number }> {
  await page.getByTestId("saved-runs-save-run").click({ timeout: 30_000 });
  await expect.poll(async () => (await record(page)).find((e) => e.kind === "saved" && e.item === item) ?? null, { timeout: 60_000 }).not.toBeNull();
  // A note prompt may have opened on the new card; leave it as a student would (Escape skips it).
  await page.keyboard.press("Escape");
  step("saved; open the card");
  const c = page.locator(`[data-testid="saved-card"][data-item="${item}"]`);
  await expect(c).toBeVisible({ timeout: 60_000 });
  if (!(await c.locator("details").evaluate((d) => (d as HTMLDetailsElement).open))) await c.locator("summary").click({ timeout: 30_000 });
  await expect(c.locator("details")).toHaveJSProperty("open", true);
  await expect(c.getByTestId("saved-card-replay")).toBeEnabled({ timeout: 60_000 });
  expect(await page.locator("dialog").count(), "no dialog in the page before the viewer opens").toBe(0);
  step("press Replay");
  const before = (await record(page)).length;
  await c.getByTestId("saved-card-replay").click({ timeout: 30_000 });
  await expect(page.getByTestId("replay-viewer")).toBeVisible({ timeout: 30_000 });
  step("viewer visible");
  await expect.poll(async () => (await viewer(page)).phase, { timeout: LOAD_MS, intervals: [500] }).toBe("ready");
  const opened = (await record(page)).slice(before).find((e) => e.kind === "replay" && e.op === "opened");
  return { opened, last: (await viewer(page)).lastTick as number };
}

// After the viewer closes: no dialog, no event from the replay frame, every check exact.
// Plan 016 L6c (the orchestrator's brief): the pointer is moved off both frames (to the page's corner, 0,0) and Close
// is pressed from the keyboard, so the pointer is never over the live frame when the viewer goes; before, a click left
// it on Close, over the live frame, and once the dialog was removed Chromium's hover update logged a
// `SimulationMouseEnter` from the page's own frame (docs/completion/016-L6.md, "replay-views fails"). Actions only.
async function closeAndCheck(page: Page, opened: any, last: number): Promise<void> {
  await page.mouse.move(0, 0);
  await page.getByTestId("replay-close").focus({ timeout: 30_000 });
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("replay-viewer")).toHaveCount(0);
  expect(await page.locator("dialog").count(), "no dialog in the page once the viewer closed").toBe(0);
  const entries = (await record(page)).filter((e) => e.seq > opened.seq);
  expect(entries.filter((e) => e.kind === "student-event"), "no simulation event from the replay").toEqual([]);
  const checks = entries.filter((e) => e.kind === "replay" && e.op === "checked");
  expect(checks.length).toBeGreaterThanOrEqual(1);
  expect(checks.every((e) => e.result === "exact" && e.tick === last), "every check exact at the last tick").toBe(true);
}

test.afterAll(() => {
  console.log(`N3-NOTES ${JSON.stringify(notes)}`);
});

test("flood A2P1, defaults on: the replay's five tabs flip, its graphs follow the scrubber, nothing in it changes the run", async ({ page }) => {
  test.setTimeout(TEST_MS);
  await page.setViewportSize({ width: 1440, height: 900 });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  // Plan 024 unit AP4's sweep (named edit; not caused by AP4; was "...&defaults=on"): `notebook=` (off) is named, as
  // flood-saved-runs.spec.ts names it since plan 021 OX5 put notebook=1 in flood's profile: with the notebook the shelf
  // is in its "My runs" tab and `.saved-runs` is hidden on entry.
  await page.goto("/?sim=flooding-model&page=a2p1&defaults=on&notebook=", { waitUntil: "commit" });
  // Plan 024 unit AP4's sweep (named edit; not caused by AP4): context=1 (plan 020 CX2) puts a2p1's deck up on entry
  // for a fresh record; dismissed with Start Exploring, as pa2-pages.spec.ts does. Was: no dismissal.
  {
    const deck = page.getByTestId("context");
    if (await deck.waitFor({ state: "visible", timeout: 600_000 }).then(() => true, () => false)) {
      await page.getByTestId("context-start").click();
      await expect(deck).toHaveCount(0);
    }
  }
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-stop-button"]')).toBeEnabled({ timeout: LOAD_MS });
  await page.waitForFunction(() => !!(window as any).__hazbot?.savedRuns && (window as any).__hazbot.bridge.ready(), undefined, { timeout: LOAD_MS });
  await expect(page.locator(".saved-runs")).toBeVisible();
  await page.waitForTimeout(2_000);
  const live = async (): Promise<Frame> => (await (await page.locator(SIM).elementHandle())!.contentFrame())!;
  const liveTabs = await (await live()).evaluate(() => [...document.querySelectorAll('[role="tab"]')].map((t) => t.textContent?.trim()));
  step("started");
  const started = await press(page, sim, "SimulationStarted", "start-stop-button");
  await expect.poll(async () => (await live()).evaluate(() => (window as any).hazbotRun?.current()?.ticks ?? 0), { timeout: TICKS_200_MS, intervals: [500] }).toBeGreaterThanOrEqual(200);
  step("paused");
  await press(page, sim, "SimulationStopped", "start-stop-button");
  const openTabAtSave = await (await live()).evaluate(() => (window as any).hazbotRun.view());
  const sessionId = (await record(page)).filter((e) => e.kind === "session" && e.seq < started.seq).at(-1).sessionId as string;
  const item = `run:${sessionId}:${started.seq}`;
  step("save and open");
  const { opened, last } = await saveAndOpen(page, item);
  const out: Record<string, any> = { item, lastTick: last, liveTabs, openTabAtSave };

  // The saved display state: the live page's tabs (A2P1: Maps and Graph), the open tab at the save.
  step("display");
  const display = await savedDisplay(page, "flooding-model", item);
  out.display = display;
  expect(display.tabs).toEqual({ shown: ["maps", "graph"], hidden: ["gauge1", "gauge2", "gauge3"] });
  expect(display.open).toBe(openTabAtSave.tab);
  expect(liveTabs).toEqual(["Maps", "Graph"]);

  // The replay frame: usable, in replay mode.
  const frameEl = page.locator(REPLAY);
  expect(await frameEl.evaluate((f) => ({ inert: (f as HTMLIFrameElement).inert, src: f.getAttribute("src") }))).toMatchObject({ inert: false, src: expect.stringContaining("replayMode=true") });
  step("replay frame");
  const rf = await replayFrame(page);
  const rl = page.frameLocator(REPLAY);
  await expect(rl.locator('[role="tab"]')).toHaveCount(5, { timeout: 60_000 });

  // Every run-changing control disabled; pressing each changes nothing. The Maps tab first: the time period buttons
  // are in its panel. A control the page's settings leave out is not there (A2P1: maxLevees=0, no levee button).
  step("controls");
  const lists = await memberLists(page, "flooding-model");
  const mapsTab = lists.viewing.find((c) => c.id === "maps-tab")!;
  await rl.locator(mapsTab.selector).click({ timeout: 30_000 });
  out.controls = await controlStates(rf, lists.runChanging);
  expect(out.controls.filter((c: any) => c.state === "enabled"), "no run-changing control is usable").toEqual([]);
  // A control the page's settings hide is not there: the levee button (maxLevees=0) and the time period buttons
  // (A2P1's preset sets timePeriodButtons=false), as the saved display state says.
  const hiddenBySettings = [
    ...(display.controls.hidden.includes("levees") ? ["levees"] : []),
    ...(display.controls.hidden.includes("time-period-buttons") ? lists.runChanging.filter((c) => c.id.startsWith("time-period-")).map((c) => c.id) : []),
  ];
  expect(out.controls.filter((c: any) => c.state === "absent").map((c: any) => c.id)).toEqual(hiddenBySettings);
  const A = Math.round(last * 0.35);
  const B = Math.round(last * 0.8);
  await seekTo(page, A);
  step("press all");
  out.pressed = await pressAll(rl, lists.runChanging);
  await page.waitForTimeout(500);
  expect(await rf.evaluate(() => (window as any).sim.simulationRunning), "the replay instance is not running").toBe(false);

  // Each tab: click it, its panel shows this run's graph or gauge up to the tick.
  const graphAt = () => rf.evaluate(() => {
    const s = (window as any).stores;
    const hour = (window as any).sim.timeInHours;
    return { hour, area: s.floodAreaDataset.getCurrentPoints(), gauges: [0, 1, 2].map((g) => s.gaugeReadingDataset.getCurrentPoints(g)) };
  });
  step("tabs");
  const tabNames = ["maps", "graph", "gauge1", "gauge2", "gauge3"];
  const viewingTabs = lists.viewing.filter((c) => c.id.endsWith("-tab"));
  expect(viewingTabs.map((c) => c.id)).toEqual(["maps-tab", "graph-tab", "gauge-1-tab", "gauge-2-tab", "gauge-3-tab"]);
  out.tabs = [];
  for (const [i, t] of viewingTabs.entries()) {
    await rl.locator(t.selector).click({ timeout: 30_000 });
    await expect.poll(async () => (await rf.evaluate(() => (window as any).hazbotRun.view())).tab, { timeout: 10_000 }).toBe(tabNames[i]);
    await expect(rl.locator(t.selector)).toHaveAttribute("aria-selected", "true");
    const panel = rl.locator('[role="tabpanel"].react-tabs__tab-panel--selected');
    const canvases = await panel.locator("canvas").count();
    out.tabs.push({ tab: tabNames[i], canvases });
    if (tabNames[i] !== "maps") expect(canvases, `${tabNames[i]} draws a graph`).toBeGreaterThan(0);
    await page.waitForTimeout(400);
    await shot(page, `flood-0${i + 1}-tab-${tabNames[i]}`);
  }
  const atA = await graphAt();
  expect(atA.area.length).toBe(atA.hour + 1);
  expect(atA.gauges.every((g) => g.length === atA.hour + 1)).toBe(true);
  expect(atA.gauges.some((g) => g.some((p: any) => p.y > 0))).toBe(true);

  // Scrub on to B and back to A: the graph at A again, not B's.
  step("seek B");
  await seekTo(page, B);
  const atB = await graphAt();
  await page.waitForTimeout(400);
  await shot(page, "flood-06-gauge3-at-B");
  expect(atB.hour).toBeGreaterThan(atA.hour);
  await seekTo(page, A);
  const backA = await graphAt();
  await page.waitForTimeout(400);
  await shot(page, "flood-07-gauge3-back-at-A");
  expect(backA, "the graph after the backward seek is the graph at A").toEqual(atA);
  expect(backA).not.toEqual(atB);
  const seeks = (await viewer(page)).seeks;
  out.backSeek = seeks.at(-1);
  // The Graph tab too, back at A.
  await rl.locator(viewingTabs[1]!.selector).click({ timeout: 30_000 });
  await page.waitForTimeout(400);
  await shot(page, "flood-08-graph-back-at-A");

  // To the end: exact, after every press above.
  step("to the end");
  await seekTo(page, last);
  expect((await viewer(page)).result, "exact at the last tick").toBe("exact");
  await shot(page, "flood-09-end-exact");
  await closeAndCheck(page, opened, last);
  notes.flood = out;
  expect(errors).toEqual([]);
});

test("wildfire A2P3: the replay's Graph tab opens, its graph follows the scrubber, nothing in it changes the run", async ({ page }) => {
  test.setTimeout(TEST_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/?page=a2p3&engine=causal", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.savedRuns && !!(window as any).__hazbot?.engine, undefined, { timeout: LOAD_MS });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: LOAD_MS });
  await h(page, "hazbotReady");
  await page.waitForTimeout(2_000);
  const live = page.frames().find((x) => x.url().includes("/sim/wildfire-model/index.html") && !x.url().includes("runSeed="))!;
  await live.evaluate(() => {
    (window as any).test.placeSparkInZone(0);
    (window as any).test.placeSparkInZone(1);
  });
  step("started");
  const started = await press(page, sim, "SimulationStarted", "start-button");
  await page.mouse.move(640, 880);
  // A bounded run: until the model has gone WILDFIRE_HOURS hours (or ended by itself sooner), then paused as a student
  // pauses it.
  const ended = async (): Promise<boolean> => (await events(page, "SimulationEnded")).some((e) => e.seq > started.seq);
  await expect
    .poll(async () => (await ended()) || (await live.evaluate(() => (window as any).sim.timeInHours as number)) >= WILDFIRE_HOURS, { timeout: WILDFIRE_RUN_MS, intervals: [500] })
    .toBe(true);
  step("ran");
  if (!(await ended())) await press(page, sim, "SimulationStopped", "start-button");
  step("paused");
  const openTabAtSave = await live.evaluate(() => (window as any).hazbotRun.view());
  const sessionId = (await record(page)).filter((e) => e.kind === "session" && e.seq < started.seq).at(-1).sessionId as string;
  const item = `run:${sessionId}:${started.seq}`;
  await expect(page.getByTestId("saved-runs-save-run")).toBeVisible({ timeout: 60_000 });
  step("save and open");
  const { opened, last } = await saveAndOpen(page, item);
  const out: Record<string, any> = { item, lastTick: last, openTabAtSave };

  // The saved display state: A2P3 turns fire lines and helitack off.
  step("display");
  const display = await savedDisplay(page, "wildfire-model", item);
  out.display = display;
  expect(display.tabs).toEqual({ shown: ["graph"], hidden: [] });
  expect(display.controls.unavailable).toEqual(["fireline", "helitack"]);
  expect(display.open).toBe(openTabAtSave.tab);

  const frameEl = page.locator(REPLAY);
  expect(await frameEl.evaluate((f) => ({ inert: (f as HTMLIFrameElement).inert, src: f.getAttribute("src") }))).toMatchObject({ inert: false, src: expect.stringContaining("replayMode=true") });
  step("replay frame");
  const rf = await replayFrame(page);
  const rl = page.frameLocator(REPLAY);

  step("controls");
  const lists = await memberLists(page, "wildfire-model");
  out.controls = await controlStates(rf, lists.runChanging);
  expect(out.controls.filter((c: any) => c.state === "enabled"), "no run-changing control is usable").toEqual([]);
  // Read-only as upstream's report mode: the top bar's reload is not shown.
  expect(out.controls.filter((c: any) => c.state === "absent").map((c: any) => c.id)).toEqual(["reload"]);
  const A = Math.round(last * 0.35);
  const B = Math.round(last * 0.8);
  await seekTo(page, A);
  step("press all");
  out.pressed = await pressAll(rl, lists.runChanging);
  await page.waitForTimeout(500);
  expect(await rf.evaluate(() => (window as any).sim.simulationRunning), "the replay instance is not running").toBe(false);
  // The vegetation key, a view-only control, is usable.
  await expect(rl.locator('[data-testid="vegetation-key-switch"]')).toBeEnabled();

  // The Graph tab: open it, its graph is this run's up to the tick.
  step("graph tab");
  const graphTab = lists.viewing.find((c) => c.id === "graph-tab")!;
  if ((await rf.evaluate(() => (window as any).hazbotRun.view())).tab !== "graph") await rl.locator(graphTab.selector).click({ timeout: 30_000 });
  await expect.poll(async () => (await rf.evaluate(() => (window as any).hazbotRun.view())).tab, { timeout: 10_000 }).toBe("graph");
  const graphAt = async () => {
    await expect.poll(async () => rf.evaluate(() => (window as any).hazbotGraph.get().series.length), { timeout: 30_000 }).toBeGreaterThan(0);
    return rf.evaluate(() => {
      const g = (window as any).hazbotGraph.get();
      return { hour: (window as any).sim.timeInHours, open: g.open, series: g.series.map((s: any) => ({ zone: s.zone, points: s.points.map((p: any) => [p.hour, p.acres]) })) };
    });
  };
  // "Show All Data" so the whole run so far is drawn (the graph's own view control).
  const all = rl.locator("#line-chart-controls >> text=Show All Data");
  if ((await all.count()) > 0) await all.click({ timeout: 30_000 });
  await page.waitForTimeout(600);
  const atA = await graphAt();
  await shot(page, "wildfire-01-graph-at-A");
  expect(atA.open).toBe(true);
  const lastHour = (s: any) => Math.max(...s.points.map((p: number[]) => p[0]));
  expect(atA.series.every((s: any) => lastHour(s) === atA.hour), "each line ends at the tick's hour").toBe(true);

  step("seek B");
  await seekTo(page, B);
  await page.waitForTimeout(600);
  const atB = await graphAt();
  await shot(page, "wildfire-02-graph-at-B");
  expect(atB.hour).toBeGreaterThan(atA.hour);
  await seekTo(page, A);
  await page.waitForTimeout(600);
  const backA = await graphAt();
  await shot(page, "wildfire-03-graph-back-at-A");
  expect(backA, "the graph after the backward seek is the graph at A").toEqual(atA);
  expect(backA).not.toEqual(atB);
  out.backSeek = (await viewer(page)).seeks.at(-1);
  out.graphHours = { A: atA.hour, B: atB.hour, points: atA.series.map((s: any) => s.points.length) };

  step("to the end");
  await seekTo(page, last);
  expect((await viewer(page)).result, "exact at the last tick").toBe("exact");
  await page.waitForTimeout(600);
  await shot(page, "wildfire-04-end-exact");
  await closeAndCheck(page, opened, last);
  notes.wildfire = out;
  expect(errors).toEqual([]);
});
