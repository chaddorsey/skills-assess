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

test("s031 wildfire a2p3: the Spark stop only; after two sparks, Start rung with the draft words (drafts=1)", async ({ page }) => {
  test.setTimeout(400_000);
  const errors = await fresh(page, "/?sim=wildfire-model&page=a2p3&tour=1&drafts=1&engine=causal");
  await page.waitForFunction(() => (window as any).__hazbot?.tour?.status().state === "playing" || !!(window as any).__hazbot?.tour?.status().visits[0]?.end, null, { timeout: LOAD_MS });
  const sim = page.frameLocator(SIM);
  await placeSpark(page, sim, 0);
  await placeSpark(page, sim, 1);
  await expect.poll(async () => (await hz(page, "window.__hazbot.tour.status()")).visits.map((v: any) => v.script), { timeout: 30_000 }).toContain("cue-a2p3-start");
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${SHOTS}/w1-start-cue.png` });
  const out = await hz(page, "({ status: window.__hazbot.tour.status(), captions: window.__hazbot.tour.captions(), showing: window.__hazbot.tour.captionShowing(), words: window.__hazbot.record().filter((e) => e.kind === 'tour-words'), script: window.__hazbot.record().filter((e) => e.kind === 'action-dispatched' && e.source === 'script').map((e) => e.action) })");
  note("wildfire", out);
  note("wildfire-errors", errors);
  const targets = out.script.map((a: any) => a.target?.id ?? a.target?.region?.name ?? a.anchor ?? a.type);
  expect(targets).not.toContain("terrain-button");
  expect(targets).not.toContain("zone");
  expect(out.status.lingering).toBe(true);
  expect(out.words.map((e: any) => [e.anchor, e.from])).toEqual([["start-button", "draft"]]);
});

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
