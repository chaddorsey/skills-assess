// Plan 031, unit S (docs/completion/031-S.md): ONE short smoke per family, not a regression spec. Logs lines starting
// "S031S " and takes pictures into S031S_SHOTS. Run only through tools/e2e/run-queue.sh.
//  - wildfire a2p3 (S2, S4): the tour plays only its Spark stop; after two sparks Hazbot moves to Start, points, rings it,
//    and with drafts=1 the draft W-S-W-tour-start shows and is recorded as `tour-words`;
//  - flood a1p7 (S1, S2): the Graph tab's caption W-FR-a1p7-aff-graph shows; no motion at the gauge regions;
//  - Evolution Readiness (S3): the landing page's Explore link opens a1p3 for a new user, with the opening and the tour.
import { mkdirSync } from "node:fs";
import type { FrameLocator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

const SHOTS = process.env.S031S_SHOTS ?? "/tmp/hazbot-e2e/s031s-shots";
const LOAD_MS = 120_000;
const note = (label: string, v: unknown) => console.log(`S031S ${label} ${JSON.stringify(v)}`);
const hz = (page: Page, expr: string): Promise<any> => page.evaluate(`JSON.parse(JSON.stringify(${expr}))`);
const SIM = '[data-testid="sim-frame"]';

async function fresh(page: Page, url: string): Promise<string[]> {
  mkdirSync(SHOTS, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 300)));
  await page.goto("/alpha/flood/", { waitUntil: "commit" });
  await page.evaluate(() => localStorage.clear());
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.record, null, { timeout: LOAD_MS });
  return errors;
}

// ---- wildfire's sparks, as wordless-tour.spec.ts places them (copied, trimmed)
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
  // Nearest the zone's middle first.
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

// Plan 031, unit S follow-up (the cue's first smoke, ux031s1, saw the cue visit start and nothing dispatched in 2.5 s):
// after the second real spark, 30 s sampled each second: the record entries since the second spark (kind, name or
// action, code/reason), Hazbot's queue length, the tour's status, the caption showing. With and without drafts=1.
// Run alone with EXTRA="--grep=wildfire".
for (const drafts of [true, false]) {
  test(`s031 wildfire a2p3 Start cue, ${drafts ? "drafts=1" : "no drafts"}: 30 s after the second spark`, async ({ page }) => {
    test.setTimeout(400_000);
    const tag = drafts ? "d" : "n";
    const errors = await fresh(page, `/?sim=wildfire-model&page=a2p3&tour=1&engine=causal${drafts ? "&drafts=1" : ""}`);
    await page.waitForFunction(() => (window as any).__hazbot?.tour?.status().state === "playing" || !!(window as any).__hazbot?.tour?.status().visits[0]?.end, null, { timeout: LOAD_MS });
    const sim = page.frameLocator(SIM);
    await placeSpark(page, sim, 0);
    const before = await hz(page, "window.__hazbot.record().at(-1).seq");
    await placeSpark(page, sim, 1);
    const brief = "(e) => ({ seq: e.seq, kind: e.kind, name: e.name, action: e.action ? (e.action.type + ' ' + (e.action.target ? (e.action.target.id ?? (e.action.target.region && e.action.target.region.name)) : (e.action.anchor ?? ''))) : undefined, code: e.code, reason: e.reason, anchor: e.anchor, from: e.from })";
    let shotAt = -1;
    for (let i = 0; i <= 30; i++) {
      const s = await hz(page, `({ t: ${i}, queued: window.__hazbot.tour.queued(), status: window.__hazbot.tour.status(), showing: window.__hazbot.tour.captionShowing(), entries: window.__hazbot.record().filter((e) => e.seq > ${before} && e.kind !== 'student-event' || (e.seq > ${before} && e.kind === 'student-event')).map(${brief}) })`);
      note(`wildfire-${tag}-t${i}`, { queued: s.queued, state: s.status.state, lingering: s.status.lingering, visits: s.status.visits.map((v: any) => [v.script, v.startSeq, v.end, v.stoppedBy]), showing: s.showing?.row ?? null, entries: s.entries });
      const pulsed = s.entries.some((e: any) => e.kind === "action-dispatched" && e.action === "pulse start-button");
      if (pulsed && shotAt < 0) {
        shotAt = i;
        await page.waitForTimeout(800);
        await page.screenshot({ path: `${SHOTS}/w-${tag}-start-rung.png` });
      }
      await page.waitForTimeout(1000);
    }
    await page.screenshot({ path: `${SHOTS}/w-${tag}-30s.png` });
    const out = await hz(page, "({ status: window.__hazbot.tour.status(), captions: window.__hazbot.tour.captions(), words: window.__hazbot.record().filter((e) => e.kind === 'tour-words') })");
    note(`wildfire-${tag}-end`, { ...out, shotAt });
    note(`wildfire-${tag}-errors`, errors);
    expect(shotAt, "Start rung within 30 s").toBeGreaterThanOrEqual(0);
    expect(out.words.map((e: any) => [e.anchor, e.from])).toEqual(drafts ? [["start-button", "draft"]] : []);
  });
}

test("s031 flood a1p7: the Graph tab's caption is the owner's sentence; no motion at the gauge regions", async ({ page }) => {
  test.setTimeout(400_000);
  const errors = await fresh(page, "/?sim=flooding-model&page=a1p7&tour=1");
  let shot = false;
  const until = Date.now() + 240_000;
  while (Date.now() < until) {
    const s = await hz(page, "({ st: window.__hazbot.tour?.status() ?? null, cap: window.__hazbot.tour?.captionShowing() ?? null })");
    if (!shot && s.cap?.row === "W-FR-a1p7-aff-graph") {
      await page.screenshot({ path: `${SHOTS}/f1-graph-caption.png` });
      shot = true;
    }
    if (s.st?.visits.at(-1)?.end || s.st?.lingering) break;
    await page.waitForTimeout(300);
  }
  const out = await hz(page, "({ status: window.__hazbot.tour.status(), captions: window.__hazbot.tour.captions(), regions: window.__hazbot.record().filter((e) => e.kind === 'action-dispatched' && e.source === 'script' && e.action.target && e.action.target.kind === 'region').map((e) => e.action) })");
  note("flood", { ...out, shot });
  note("flood-errors", errors);
  expect(out.regions).toEqual([]);
  expect(out.captions.some((c: any) => c.row === "W-FR-a1p7-aff-graph" && c.shown === true)).toBe(true);
});

test("s031 evo: the landing page's Explore link opens a1p3 for a new user, with the opening and the tour", async ({ page }) => {
  test.setTimeout(300_000);
  const errors = await fresh(page, "/?sim=evolution-readiness&defaults=on&users=1");
  await page.waitForFunction(() => (window as any).__hazbot?.record().some((e: any) => e.kind === "rung"), null, { timeout: LOAD_MS });
  await page.waitForTimeout(4000);
  const out = await hz(page, "({ url: location.href, rungs: window.__hazbot.record().filter((e) => e.kind === 'rung').map((e) => e.enteredRung), opening: !!document.querySelector('[data-testid=opening-clip], [data-testid=opening-video]'), tour: window.__hazbot.tour ? window.__hazbot.tour.status() : null })");
  await page.screenshot({ path: `${SHOTS}/e1-landing.png` });
  note("evo", out);
  note("evo-errors", errors);
  expect(out.rungs.at(-1)).toBe("a1p3");
  expect(out.opening).toBe(true);
  expect(out.tour?.visits[0]?.script).toBe("tour-a1p3");
});
