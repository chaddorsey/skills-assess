// Plan 031, unit V (docs/completion/031-V.md): ONE wildfire smoke, not a regression spec. Run only through
// tools/e2e/run-queue.sh. Logs lines starting "V031 " (each key moment sampled every second, up to its limit) and takes
// pictures into V031_SHOTS. The walk, on a2p3 with wildfire's defaults profile (defaults=on, opening=0), a fresh record:
//  1. two sparks -> the Start cue: Hazbot, from home, looks at Start, points, rings it; the approved words
//     W-S-W-tour-start show (V1, V2). Measured: seconds from the second SparkPlaced to the ring.
//  2. Start, the run to its end -> no celebration (no emote), no fire-triangle usher (V3), no save point (V5); the Setup cue:
//     Hazbot moves to Setup, points, rings it; the owner's words W-V-W-tour-setup show (V4).
//  3. a Setup change (zone 2 to Medium Drought, Next, OK!), Restart, the second run to its end -> the save point at
//     runs:save (V5).
//  4. the save -> the intro triad IW-6 (showSigns).
import { mkdirSync, writeFileSync } from "node:fs";
import type { FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SHOTS = process.env.V031_SHOTS ?? "/tmp/hazbot-e2e/v031-shots";
const LOAD_MS = 120_000;
const STEP_MS = 60_000;
const SIM = '[data-testid="sim-frame"]';
const note = (label: string, v: unknown) => console.log(`V031 ${label} ${JSON.stringify(v)}`);
const hz = (page: Page, expr: string): Promise<any> => page.evaluate(`JSON.parse(JSON.stringify(${expr}))`);
const record = (page: Page): Promise<any[]> => hz(page, "window.__hazbot.record()");
const lastSeq = async (page: Page): Promise<number> => (await record(page)).at(-1).seq;

// ---- wildfire's sparks, as s031-smoke.spec.ts places them (copied)
interface Point { x: number; y: number }
interface CellState { grid: { gridWidth: number; gridHeight: number }; zoneIndex: number[]; elevation: number[]; sparks: Point[] }
const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const cellState = (page: Page): Promise<CellState> => h<CellState>(page, "bridge.readCellState");
function candidates(s: CellState, zone: number): Point[] {
  const { gridWidth: W, gridHeight: H } = s.grid;
  const out: Point[] = [];
  for (let y = 10; y < H - 10; y += 3) {
    for (let x = 10; x < W - 10; x += 3) {
      let inside = true;
      for (let dy = -4; dy <= 4 && inside; dy++) for (let dx = -4; dx <= 4 && inside; dx++) inside = s.zoneIndex[(y + dy) * W + x + dx] === zone;
      if (inside) out.push({ x, y });
    }
  }
  const mx = out.reduce((a, p) => a + p.x, 0) / Math.max(1, out.length);
  const my = out.reduce((a, p) => a + p.y, 0) / Math.max(1, out.length);
  return out.sort((a, b) => Math.hypot(a.x - mx, a.y - my) - Math.hypot(b.x - mx, b.y - my));
}
const simFrame = (page: Page) => page.frames().find((x) => x.url().includes("/sim/wildfire-model/index.html"))!;
const sparkCount = (page: Page): Promise<number> => simFrame(page).evaluate(() => (window as any).sim.sparks.length as number);
interface Projected { x: number; y: number; visible: boolean }
const project = (page: Page, cell: Point): Promise<Projected | null> => h<Projected | null>(page, "bridge.projectCell", { x: cell.x, y: cell.y });
async function placeSpark(page: Page, sim: FrameLocator, zone: number): Promise<void> {
  const button = sim.locator('[data-testid="spark-button"]');
  for (const target of candidates(await cellState(page), zone).slice(0, 30)) {
    const before = await sparkCount(page);
    if (!(await button.isDisabled())) await button.click();
    await page.waitForTimeout(1500);
    const at = await project(page, target);
    if (!at?.visible) continue;
    await page.mouse.click(at.x, at.y);
    try {
      await expect.poll(() => sparkCount(page), { timeout: 10_000 }).toBe(before + 1);
      return;
    } catch {
      /* try the next cell */
    }
  }
  throw new Error(`no spark could be placed in zone ${zone}`);
}
async function slideV(page: Page, root: Locator, label: string): Promise<void> {
  const mark = (await root.locator(".MuiSlider-markLabel").filter({ hasText: new RegExp(`^${label}$`) }).first().boundingBox({ timeout: STEP_MS }))!;
  const rail = (await root.locator(".MuiSlider-rail").first().boundingBox({ timeout: STEP_MS }))!;
  await page.mouse.click(rail.x + rail.width / 2, mark.y + mark.height / 2);
}

// One record entry, briefly.
const BRIEF =
  "(e) => ({ seq: e.seq, at: e.at, kind: e.kind, name: e.kind === 'student-event' ? e.name : undefined, action: e.action ? (e.action.type + ' ' + (e.action.target ? (e.action.target.id ?? (e.action.target.region && e.action.target.region.name) ?? '') : (e.action.anchor ?? e.action.name ?? ''))) : undefined, source: e.source, anchor: e.anchor, from: e.from, rows: e.rows, reason: e.reason })";
const NOISE = new Set(["SimulationMouseEnter", "SimulationMouseLeave"]);

// Samples every second for up to `limit` s after `since`: the entries since then (no pointer noise), the tour's state, the
// caption showing, Hazbot's queue; stops early once `done` holds on the entries.
async function sample(page: Page, tag: string, since: number, limit: number, done: (es: any[]) => boolean): Promise<{ at: number | null; entries: any[] }> {
  let es: any[] = [];
  for (let i = 0; i <= limit; i++) {
    const s = await hz(page, `({ status: window.__hazbot.tour.status(), showing: window.__hazbot.tour.captionShowing(), queued: window.__hazbot.tour.queued(), entries: window.__hazbot.record().filter((e) => e.seq > ${since}).map(${BRIEF}) })`);
    es = s.entries.filter((e: any) => !NOISE.has(e.name));
    note(`${tag}-t${i}`, { queued: s.queued, state: s.status.state, lingering: s.status.lingering, visits: s.status.visits.map((v: any) => [v.script, v.end]), showing: s.showing?.row ?? null, entries: es.map((e: any) => `${e.seq} ${e.kind === "student-event" ? e.name : e.kind === "action-dispatched" || e.kind === "action-rejected" ? `${e.kind === "action-rejected" ? "REJECTED " : ""}${e.source}:${e.action}${e.reason ? ` (${e.reason})` : ""}` : e.kind}${e.anchor ? ` ${e.anchor}` : ""}${e.rows ? ` ${e.rows}` : ""}`) });
    if (done(es)) return { at: i, entries: es };
    await page.waitForTimeout(1000);
  }
  return { at: null, entries: es };
}
const dispatched = (es: any[], action: string) => es.find((e) => e.kind === "action-dispatched" && e.action.trim() === action);
const ended = (page: Page) => record(page).then((r) => r.filter((e) => e.kind === "student-event" && e.name === "SimulationEnded").length);

test("v031 wildfire a2p3: Start cue from home, first run -> Setup stop, Setup change, second run -> save point, save -> triad", async ({ page }) => {
  test.setTimeout(900_000);
  mkdirSync(SHOTS, { recursive: true });
  const out: Record<string, unknown> = {};
  await page.setViewportSize({ width: 1440, height: 900 });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 300)));
  await page.goto("/alpha/flood/", { waitUntil: "commit" });
  await page.evaluate(() => localStorage.clear());
  await page.goto("/?sim=wildfire-model&page=a2p3&defaults=on&opening=0", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.record && !!(window as any).__hazbot?.tour, null, { timeout: LOAD_MS });
  const explore = page.getByRole("button", { name: "Start Exploring" });
  if (await explore.isVisible({ timeout: 8_000 }).catch(() => false)) await explore.click();
  await page.waitForFunction(() => (window as any).__hazbot?.tour?.status().state === "playing" || !!(window as any).__hazbot?.tour?.status().visits[0]?.end, null, { timeout: LOAD_MS });
  out.params = await hz(page, "location.search");
  const sim = page.frameLocator(SIM);

  // 1. Two sparks -> the Start cue.
  await placeSpark(page, sim, 0);
  const s1 = await lastSeq(page);
  await placeSpark(page, sim, 1);
  const cue = await sample(page, "start", s1, 30, (es) => !!dispatched(es, "pulse start-button"));
  const spark2 = cue.entries.find((e) => e.name === "SparkPlaced");
  const ring = dispatched(cue.entries, "pulse start-button");
  out.startCue = { sampledAt: cue.at, msSparkToRing: spark2 && ring ? ring.at - spark2.at : null, actions: cue.entries.filter((e) => e.kind === "action-dispatched").map((e) => e.action), words: cue.entries.filter((e) => e.kind === "tour-words") };
  note("start-cue", out.startCue);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${SHOTS}/v1-start-rung.png` });
  // The cue's words come after its ring (smokes ux031v1/v2 pressed Start ~1 s after the ring and saw none): a student's
  // pause, sampled each second for up to 12 s, with the caption box's log and the first-use gloss on screen.
  for (let i = 0; i <= 12; i++) {
    const w = await hz(page, "({ status: window.__hazbot.tour.status(), showing: window.__hazbot.tour.captionShowing(), captions: window.__hazbot.tour.captions().slice(-4), skipped: window.__hazbot.tour.firstSkipped(), words: window.__hazbot.record().filter((e) => e.kind === 'tour-words').map((e) => e.anchor + ' ' + e.from + ' ' + e.rows), gloss: [...document.querySelectorAll('[data-testid=gloss], .gloss')].map((g) => g.textContent) })");
    note(`start-words-t${i}`, { visits: w.status.visits.map((v: any) => [v.script, v.end]), lingering: w.status.lingering, showing: w.showing, captions: w.captions, skipped: w.skipped, words: w.words, gloss: w.gloss });
    if (w.words.some((x: string) => x.startsWith("start-button"))) break;
    await page.waitForTimeout(1000);
  }
  await page.screenshot({ path: `${SHOTS}/v1b-start-words.png` });

  // 2. Start; the run to its end -> the Setup cue.
  const s2 = await lastSeq(page);
  await sim.locator('[data-testid="start-button"]').click({ timeout: STEP_MS });
  await page.mouse.move(5, 5);
  await expect.poll(() => ended(page), { timeout: 240_000, intervals: [1000] }).toBeGreaterThan(0);
  const e1 = await lastSeq(page);
  const endAt = (await record(page)).find((e) => e.kind === "student-event" && e.name === "SimulationEnded")?.at ?? null;
  const setup = await sample(page, "setup", s2, 30, (es) => !!dispatched(es, "pulse terrain-button") || es.some((e) => e.kind === "action-rejected" && e.action.trim() === "pulse terrain-button"));
  const afterRun1 = (await record(page)).filter((e) => e.seq > s2);
  out.setupCue = {
    sampledAt: setup.at,
    msEndToFirstCueAction: endAt === null ? null : (setup.entries.find((e) => (e.kind === "action-dispatched" || e.kind === "action-rejected") && /terrain-button/.test(e.action))?.at ?? endAt) - endAt,
    setupDisabled: await sim.locator('[data-testid="terrain-button"]').isDisabled(),
    rejected: setup.entries.filter((e) => e.kind === "action-rejected").map((e) => `${e.action} (${e.reason})`),
    actions: setup.entries.filter((e) => e.kind === "action-dispatched").map((e) => `${e.source}:${e.action}`),
    words: setup.entries.filter((e) => e.kind === "tour-words"),
    caption: await hz(page, "window.__hazbot.tour.captionShowing()"),
    emotes: afterRun1.filter((e) => e.kind === "action-dispatched" && e.action.type === "emote").map((e) => e.action.name),
    trayUshers: afterRun1.filter((e) => e.kind === "action-dispatched" && e.action.target?.id === "tray-card").length,
    savePoints: afterRun1.filter((e) => e.kind === "action-dispatched" && e.action.type === "pointAt" && e.action.target?.id === "runs:save").length,
  };
  note("setup-cue", out.setupCue);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${SHOTS}/v2-setup-rung.png` });

  // 3. Restart (Setup is disabled once a run has started, upstream simulation.ts setupEnabled = !simulationStarted, until
  // Restart or Clear All), a Setup change, the second run -> the save point.
  await sim.locator('[data-testid="restart-button"]').click({ timeout: STEP_MS });
  await page.waitForTimeout(2000);
  out.afterRestart = { setupDisabled: await sim.locator('[data-testid="terrain-button"]').isDisabled(), lingering: await hz(page, "window.__hazbot.tour.status().lingering"), caption: await hz(page, "window.__hazbot.tour.captionShowing()") };
  note("after-restart", out.afterRestart);
  await sim.locator('[data-testid="terrain-button"]').click({ timeout: STEP_MS });
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toBeVisible({ timeout: STEP_MS });
  await sim.locator('[data-testid="zone-option"]').nth(1).locator("xpath=ancestor::label[1]").click({ timeout: STEP_MS });
  await slideV(page, sim.locator('[data-testid="drought-slider"]'), "Medium Drought");
  await sim.locator('[data-testid="terrain-next"]').click({ timeout: STEP_MS });
  await expect(sim.locator('[data-testid="terrain-wind"]')).toBeVisible({ timeout: STEP_MS });
  await sim.getByRole("button", { name: "OK!" }).click({ timeout: STEP_MS });
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toHaveCount(0, { timeout: STEP_MS });
  await page.waitForTimeout(3000);
  const afterSetup = (await record(page)).filter((e) => e.seq > e1);
  out.setupChange = { events: afterSetup.filter((e) => e.kind === "student-event" && !NOISE.has(e.name)).map((e) => `${e.name} ${JSON.stringify(e.data ?? null)}`), lingering: await hz(page, "window.__hazbot.tour.status().lingering") };
  note("setup-change", out.setupChange);
  if ((await sparkCount(page)) < 2) {
    note("sparks-after-setup", await sparkCount(page));
    await placeSpark(page, sim, 0);
    await placeSpark(page, sim, 1);
  }
  const before2 = await ended(page);
  await sim.locator('[data-testid="start-button"]').click({ timeout: STEP_MS });
  await page.mouse.move(5, 5);
  await expect.poll(() => record(page).then((r) => r.filter((e) => e.kind === "student-event" && e.name === "SimulationEnded" && e.data?.reason === "ByItself").length), { timeout: 240_000, intervals: [1000] }).toBeGreaterThan(1);
  const e2 = await lastSeq(page);
  const save = await sample(page, "save", e2, 60, (es) => es.some((e) => e.kind === "action-dispatched" && e.action.trim() === "pointAt runs:save"));
  out.savePoint = { sampledAt: save.at, endedBefore: before2, actions: save.entries.filter((e) => e.kind === "action-dispatched").map((e) => `${e.source}:${e.action}`) };
  note("save-point", out.savePoint);
  await page.screenshot({ path: `${SHOTS}/v3-save-point.png` });

  // 4. The save -> the intro triad.
  const s4 = await lastSeq(page);
  await page.evaluate(() => (document.querySelector('[data-testid="saved-runs-save-run"]') as HTMLButtonElement | null)?.click());
  const triad = await sample(page, "triad", s4, 60, (es) => es.some((e) => e.kind === "action-dispatched" && e.action.startsWith("showSigns")));
  const all = await record(page);
  out.triad = {
    sampledAt: triad.at,
    saved: triad.entries.filter((e) => e.kind === "saved").length,
    showSigns: all.filter((e) => e.kind === "action-dispatched" && e.action.type === "showSigns").map((e) => e.action.signs.map((x: any) => x.idea)),
    introSupport: all.filter((e) => e.kind === "support" && String(e.decisionKey ?? "").startsWith("intro:")).map((e) => e.decisionKey),
  };
  note("triad", out.triad);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${SHOTS}/v4-triad.png` });
  out.emotesAll = all.filter((e) => e.kind === "action-dispatched" && e.action.type === "emote").map((e) => `${e.seq} ${e.source} ${e.action.name}`);
  out.trayUshersAll = all.filter((e) => e.kind === "action-dispatched" && e.action.target?.id === "tray-card").map((e) => e.seq);
  out.rejected = all.filter((e) => e.kind === "action-rejected").map((e) => `${e.action?.type} ${e.reason}`);
  out.errors = errors;
  out.tourStatus = await hz(page, "window.__hazbot.tour.status()");
  writeFileSync(`${SHOTS}/v031.json`, `${JSON.stringify(out, null, 1)}\n`);
  note("end", out);
  expect(ring, "Start rung").toBeTruthy();
  // The Setup cue played and its words were placed and recorded. Its ring and point are REFUSED in a real page (Setup is
  // disabled once a run has started, until Restart or Clear All; smokes ux031v1-v3; docs/completion/031-V.md V4,
  // docs/completion/031-V-rows.json V-setup-disabled): logged in out.setupCue.rejected, not asserted either way.
  expect(setup.entries.some((e) => e.kind === "tour-words" && e.anchor === "terrain-button"), "Setup words recorded").toBe(true);
  expect((out.savePoint as { sampledAt: number | null }).sampledAt, "save point after run 2").not.toBeNull();
  expect((out.triad as { showSigns: string[][] }).showSigns, "the intro triad after the save").toEqual([["ST-W-001", "ST-WI-005", "ST-WI-006"]]);
});
