// Plan 031, unit W (docs/completion/031-W.md): wildfire smokes, not regression specs. Run only through
// tools/e2e/run-queue.sh. Logs lines starting "W031 " (each key moment sampled every second, up to its limit) and takes
// pictures into W031_SHOTS. Helpers copied from v031-smoke.spec.ts (unit V). On a2p3 with wildfire's defaults profile
// (defaults=on, opening=0), a fresh record each test:
//  restart: two sparks, Start, the first run to its end -> the Restart stop (W1: Hazbot moves to Restart, points, rings it;
//    the owner's words W-W-W-tour-restart); Restart pressed -> the Setup stop (W2: Setup enabled, rung, W-V-W-tour-setup);
//    the second run (Setup NOT opened) to its end -> the save point at runs:save (W3).
//  clear-all: the same to the Restart stop; Clear All pressed instead -> the Setup stop (W2); Clear All never rung; sparks
//    placed again, the second run to its end -> the save point (W3).
// Measured: ms from the first run's SimulationEnded to `pulse restart-button`; from the Restart / Clear All
// (SimulationRestarted / SimulationReloaded entry) to `pulse terrain-button`.
import { mkdirSync, writeFileSync } from "node:fs";
import type { FrameLocator, Locator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SHOTS = process.env.W031_SHOTS ?? "/tmp/hazbot-e2e/w031-shots";
const LOAD_MS = 120_000;
const STEP_MS = 60_000;
const SIM = '[data-testid="sim-frame"]';
const note = (label: string, v: unknown) => console.log(`W031 ${label} ${JSON.stringify(v)}`);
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


const pulses = (es: any[]) => es.filter((e) => e.kind === "action-dispatched" && e.action.startsWith("pulse ")).map((e) => e.action.trim());
const rejectedOf = (es: any[]) => es.filter((e) => e.kind === "action-rejected").map((e) => `${e.source}:${e.action} (${e.reason})`);

async function open(page: Page): Promise<FrameLocator> {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/alpha/flood/", { waitUntil: "commit" });
  await page.evaluate(() => localStorage.clear());
  await page.goto("/?sim=wildfire-model&page=a2p3&defaults=on&opening=0", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.record && !!(window as any).__hazbot?.tour, null, { timeout: LOAD_MS });
  const explore = page.getByRole("button", { name: "Start Exploring" });
  if (await explore.isVisible({ timeout: 8_000 }).catch(() => false)) await explore.click();
  await page.waitForFunction(() => (window as any).__hazbot?.tour?.status().state === "playing" || !!(window as any).__hazbot?.tour?.status().visits[0]?.end, null, { timeout: LOAD_MS });
  return page.frameLocator(SIM);
}

// Two sparks (the Start cue rings Start), Start, the run to its natural end; then the Restart stop, sampled each second.
async function firstRunToRestartStop(page: Page, sim: FrameLocator, tag: string, out: Record<string, unknown>): Promise<void> {
  await placeSpark(page, sim, 0);
  const s1 = await lastSeq(page);
  await placeSpark(page, sim, 1);
  const startCue = await sample(page, `${tag}-start`, s1, 20, (es) => !!dispatched(es, "pulse start-button"));
  out.startCue = { sampledAt: startCue.at };
  await page.waitForTimeout(3000);
  const s2 = await lastSeq(page);
  await sim.locator('[data-testid="start-button"]').click({ timeout: STEP_MS });
  await page.mouse.move(5, 5);
  await expect.poll(() => ended(page), { timeout: 300_000, intervals: [1000] }).toBeGreaterThan(0);
  const endEntry = (await record(page)).find((e) => e.seq > s2 && e.kind === "student-event" && e.name === "SimulationEnded");
  const r = await sample(page, `${tag}-restart`, s2, 40, (es) => !!dispatched(es, "pulse restart-button") && es.some((e) => e.kind === "tour-words" && e.anchor === "restart-button"));
  const ring = dispatched(r.entries, "pulse restart-button");
  await page.waitForTimeout(1000);
  out.restartStop = {
    endReason: endEntry?.data?.reason ?? null,
    sampledAt: r.at,
    msEndToRing: ring && endEntry ? ring.at - endEntry.at : null,
    words: r.entries.filter((e) => e.kind === "tour-words").map((e) => `${e.anchor} ${e.rows}`),
    caption: await hz(page, "window.__hazbot.tour.captionShowing()"),
    lingering: await hz(page, "window.__hazbot.tour.status().lingering"),
    restartDisabled: await sim.locator('[data-testid="restart-button"]').isDisabled(),
    setupDisabled: await sim.locator('[data-testid="terrain-button"]').isDisabled(),
    actions: r.entries.filter((e) => e.kind === "action-dispatched").map((e) => `${e.source}:${e.action}`),
    rejected: rejectedOf(r.entries),
    savePoints: r.entries.filter((e) => e.kind === "action-dispatched" && e.action.trim() === "pointAt runs:save").length,
  };
  note(`${tag}-restart-stop`, out.restartStop);
  await page.screenshot({ path: `${SHOTS}/${tag}-1-restart-rung.png` });
}

// The student's press (Restart or Clear All) -> the Setup stop, sampled each second.
async function pressToSetupStop(page: Page, sim: FrameLocator, tag: string, button: string, event: string, out: Record<string, unknown>): Promise<void> {
  const s = await lastSeq(page);
  await sim.locator(`[data-testid="${button}"]`).click({ timeout: STEP_MS });
  await page.mouse.move(5, 5);
  const r = await sample(page, `${tag}-setup`, s, 40, (es) => !!dispatched(es, "pulse terrain-button") && es.some((e) => e.kind === "tour-words" && e.anchor === "terrain-button"));
  const press = r.entries.find((e) => e.kind === "student-event" && e.name === event);
  const ring = dispatched(r.entries, "pulse terrain-button");
  await page.waitForTimeout(1000);
  out.setupStop = {
    pressedBy: event,
    sampledAt: r.at,
    msPressToRing: ring && press ? ring.at - press.at : null,
    words: r.entries.filter((e) => e.kind === "tour-words").map((e) => `${e.anchor} ${e.rows}`),
    caption: await hz(page, "window.__hazbot.tour.captionShowing()"),
    lingering: await hz(page, "window.__hazbot.tour.status().lingering"),
    setupDisabled: await sim.locator('[data-testid="terrain-button"]').isDisabled(),
    actions: r.entries.filter((e) => e.kind === "action-dispatched").map((e) => `${e.source}:${e.action}`),
    rejected: rejectedOf(r.entries),
  };
  note(`${tag}-setup-stop`, out.setupStop);
  await page.screenshot({ path: `${SHOTS}/${tag}-2-setup-rung.png` });
}

// The second run (Setup not opened) to its end -> the save point, sampled each second.
async function secondRunToSavePoint(page: Page, sim: FrameLocator, tag: string, out: Record<string, unknown>): Promise<void> {
  if ((await sparkCount(page)) < 1) {
    await placeSpark(page, sim, 0);
    await placeSpark(page, sim, 1);
  }
  const before = await ended(page);
  await page.waitForTimeout(1500);
  await sim.locator('[data-testid="start-button"]').click({ timeout: STEP_MS });
  await page.mouse.move(5, 5);
  await expect.poll(() => record(page).then((r) => r.filter((e) => e.kind === "student-event" && e.name === "SimulationEnded" && e.data?.reason === "ByItself").length), { timeout: 300_000, intervals: [1000] }).toBeGreaterThan(1);
  const e2 = await lastSeq(page);
  const r = await sample(page, `${tag}-save`, e2, 60, (es) => es.some((e) => e.kind === "action-dispatched" && e.action.trim() === "pointAt runs:save"));
  out.savePoint = { sampledAt: r.at, endedBefore: before, actions: r.entries.filter((e) => e.kind === "action-dispatched").map((e) => `${e.source}:${e.action}`) };
  note(`${tag}-save-point`, out.savePoint);
  await page.screenshot({ path: `${SHOTS}/${tag}-3-save-point.png` });
}

async function finish(page: Page, tag: string, out: Record<string, unknown>, errors: string[]): Promise<any[]> {
  const all = await record(page);
  out.pulsesAll = pulses(all.map((e) => ({ ...e, action: e.action ? `${e.action.type} ${e.action.anchor ?? e.action.target?.id ?? ""}` : undefined })));
  out.rejectedAll = all.filter((e) => e.kind === "action-rejected").map((e) => `${e.action?.type} ${e.reason}`);
  out.errors = errors;
  out.tourStatus = await hz(page, "window.__hazbot.tour.status()");
  writeFileSync(`${SHOTS}/w031-${tag}.json`, `${JSON.stringify(out, null, 1)}\n`);
  note(`${tag}-end`, out);
  return all;
}

test("w031 wildfire a2p3: first run ends -> Restart stop; Restart -> Setup stop; second run (Setup unopened) -> save point", async ({ page }) => {
  test.setTimeout(900_000);
  mkdirSync(SHOTS, { recursive: true });
  const out: Record<string, unknown> = {};
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 300)));
  const sim = await open(page);
  await firstRunToRestartStop(page, sim, "restart", out);
  await pressToSetupStop(page, sim, "restart", "restart-button", "SimulationRestarted", out);
  await secondRunToSavePoint(page, sim, "restart", out);
  await finish(page, "restart", out, errors);
  const rs = out.restartStop as any;
  const ss = out.setupStop as any;
  expect(rs.sampledAt, "Restart rung, its words recorded").not.toBeNull();
  expect(rs.savePoints, "no save point at run 1").toBe(0);
  expect(ss.sampledAt, "Setup rung, its words recorded").not.toBeNull();
  expect(ss.rejected, "nothing refused at Setup").toEqual([]);
  expect((out.pulsesAll as string[]).filter((x) => x.includes("clear-all-button")), "Clear All never rung").toEqual([]);
  expect((out.savePoint as any).sampledAt, "save point after run 2").not.toBeNull();
});

test("w031 wildfire a2p3: first run ends -> Restart stop; Clear All -> Setup stop; Clear All never rung; second run -> save point", async ({ page }) => {
  test.setTimeout(900_000);
  mkdirSync(SHOTS, { recursive: true });
  const out: Record<string, unknown> = {};
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 300)));
  const sim = await open(page);
  await firstRunToRestartStop(page, sim, "clear", out);
  await pressToSetupStop(page, sim, "clear", "clear-all-button", "SimulationReloaded", out);
  await secondRunToSavePoint(page, sim, "clear", out);
  await finish(page, "clear", out, errors);
  const ss = out.setupStop as any;
  expect(ss.sampledAt, "Setup rung after Clear All, its words recorded").not.toBeNull();
  expect(ss.rejected, "nothing refused at Setup").toEqual([]);
  expect((out.pulsesAll as string[]).filter((x) => x.includes("clear-all-button")), "Clear All never rung").toEqual([]);
  expect((out.savePoint as any).sampledAt, "save point after run 2").not.toBeNull();
});
