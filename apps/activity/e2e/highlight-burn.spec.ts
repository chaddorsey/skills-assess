// Unit 10 end-to-end (plan Unit 10, K12): after a run to BURN-OUT on rung 1
// with a spark at cell (60,40), the burned region is highlighted INSIDE the
// simulation's own terrain rendering — through `window.__hazbot.dispatch`
// with `source: "script"` — and screenshot pixels at `bridge.projectCell(...)`
// of chosen cells move as the plan says (the skeleton's probe 7 method).
// One page load; the run takes a few minutes.
import type { Page } from "@playwright/test";
import { PNG } from "pngjs";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

type RGB = [number, number, number];
interface Cell { x: number; y: number }
interface Sample { name: "burned" | "boundary" | "unburned"; cell: Cell; pixel: { x: number; y: number } }

const SPARK: Cell = { x: 60, y: 40 };
const RUN_LIMIT_MS = 12 * 60_000;

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;

const dispatch = (page: Page, action: unknown) =>
  page.evaluate((a) => (window as any).__hazbot.dispatch({ source: "script", action: a }), action);

// Two animation frames inside the simulation, then a little more, so the
// recoloured terrain is on screen before the screenshot.
const frames = async (page: Page): Promise<void> => {
  const sim = page.frames().find((f) => f.url().includes("/sim/wildfire-model/index.html"))!;
  await sim.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null)))));
  await page.waitForTimeout(250);
};

async function shoot(page: Page, samples: readonly Sample[]): Promise<Record<string, RGB>> {
  const png = PNG.sync.read(await page.screenshot());
  const scale = png.width / page.viewportSize()!.width;
  const out: Record<string, RGB> = {};
  for (const s of samples) {
    const i = (Math.round(s.pixel.y * scale) * png.width + Math.round(s.pixel.x * scale)) * 4;
    out[s.name] = [png.data[i]!, png.data[i + 1]!, png.data[i + 2]!];
  }
  return out;
}
const diff = (a: RGB, b: RGB): number => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));

test("highlight the burned region inside the simulation: tint, outline, blink, clear, reduced motion, restart", async ({ page }) => {
  test.setTimeout(RUN_LIMIT_MS + 5 * 60_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const log: Record<string, unknown> = {};

  await page.goto("/");
  const sim = page.frameLocator('[data-testid="sim-frame"]');
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 120_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 120_000 });

  // No highlight exists before anything is burned: refused, with a reason.
  const early = await dispatch(page, { type: "highlight", region: { name: "burned" }, style: "tint" });
  expect(early.accepted).toMatchObject({ ok: false, code: "refused" });
  log.refusedBeforeBurn = early.accepted.reason;

  // ---- Spark at (60,40), Start, and wait for the run to end by itself. ----
  await sim.locator('[data-testid="spark-button"]').click();
  // Spark-placement mode is on once the simulation disables its own Spark button.
  await expect(sim.locator('[data-testid="spark-button"]')).toBeDisabled();
  const sparkAt = await h<{ x: number; y: number; visible: boolean }>(page, "bridge.projectCell", SPARK);
  expect(sparkAt.visible).toBe(true);
  await clickAsStudent(page, sparkAt.x, sparkAt.y);
  await expect.poll(async () => (await h<any>(page, "bridge.readCellState"))?.sparks ?? [], { timeout: 10_000 }).toContainEqual(SPARK);
  await sim.locator('[data-testid="start-button"]').click();
  const started = Date.now();
  await expect
    .poll(async () => (await h<any>(page, "bridge.status")).sim?.simulationStarted, { timeout: 30_000 })
    .toBe(true);
  await expect
    .poll(async () => (await h<any>(page, "bridge.status")).sim?.simulationEnded, { timeout: RUN_LIMIT_MS, intervals: [5_000] })
    .toBe(true);
  log.runMs = Date.now() - started;
  const ended = (await h<{ name: string; data: any }[]>(page, "events")).filter((e) => e.name === "SimulationEnded");
  expect(ended.at(-1)?.data?.reason).toBe("ByItself");
  // Park the mouse off the simulation, over our own empty gutter.
  await page.mouse.move(20, 20);

  // ---- Choose the sample cells from the bridge's actual burned region. ----
  const chosen = await page.evaluate(() => {
    const b = (window as any).__hazbot.bridge;
    const region = b.region({ name: "burned" });
    const state = b.readCellState();
    const { gridWidth: W, gridHeight: H } = state.grid;
    const inBurn = new Uint8Array(W * H);
    for (const c of region.cells) inBurn[c.y * W + c.x] = 1;
    // Distance (4-neighbour steps) from each burned cell to the nearest cell outside the region.
    const dist = new Int32Array(W * H).fill(-1);
    const queue: number[] = [];
    for (let i = 0; i < W * H; i++) if (!inBurn[i]) { dist[i] = 0; queue.push(i); }
    for (let q = 0; q < queue.length; q++) {
      const i = queue[q]!;
      const x = i % W, y = (i - x) / W;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx!, ny = y + dy!;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (dist[j] === -1) { dist[j] = dist[i]! + 1; queue.push(j); }
      }
    }
    // Interior: the burned cell nearest the centroid among those at least 5 cells from outside
    // (so it is well clear of the boundary ring and its one-cell edge fade).
    let interior = region.centroid, best = Infinity, depth = 0;
    for (const c of region.cells) {
      const d = dist[c.y * W + c.x]!;
      if (d < 5) continue;
      const e = Math.hypot(c.x - region.centroid.x, c.y - region.centroid.y);
      if (e < best) { best = e; interior = c; depth = d; }
    }
    // Boundary: in the interior cell's column, the nearest-to-camera (lowest y) boundary cell
    // with an unburnt neighbour straight below it (a clean straight edge).
    const col = region.boundary.filter((c: any) => c.x === interior.x).sort((a: any, b: any) => a.y - b.y);
    const boundary = col.find((c: any) => c.y > 0 && !inBurn[(c.y - 1) * W + c.x]) ?? col[0];
    // Unburned: far (≥ 30 cells) from every burned cell's bounds, unburnt, well inside the canvas.
    const bb = region.bounds;
    const candidates = [{ x: 200, y: 60 }, { x: 180, y: 30 }, { x: 200, y: 100 }, { x: 20, y: 120 }, { x: 120, y: 120 }];
    const far = candidates.find((c) =>
      state.fireState[c.y * W + c.x] === 0 &&
      (c.x < bb.minX - 30 || c.x > bb.maxX + 30 || c.y < bb.minY - 30 || c.y > bb.maxY + 30));
    const project = (c: any) => b.projectCell(c);
    return {
      region: { cellCount: region.cellCount, bounds: region.bounds, centroid: region.centroid, boundaryCount: region.boundary.length },
      interior, interiorDepth: depth, boundary, unburned: far,
      pixels: { interior: project(interior), boundary: project(boundary), unburned: far ? project(far) : null },
    };
  });
  log.chosen = chosen;
  expect(chosen.interiorDepth).toBeGreaterThanOrEqual(5);
  expect(chosen.unburned).toBeTruthy();
  for (const p of Object.values(chosen.pixels)) expect((p as any).visible).toBe(true);
  const samples: Sample[] = [
    { name: "burned", cell: chosen.interior, pixel: chosen.pixels.interior },
    { name: "boundary", cell: chosen.boundary, pixel: chosen.pixels.boundary },
    { name: "unburned", cell: chosen.unburned!, pixel: chosen.pixels.unburned! },
  ];

  // ---- Baseline: let the glow settle; two consecutive screenshots agree. ----
  let baseline: Record<string, RGB> | null = null;
  const settling: unknown[] = [];
  for (let attempt = 0; attempt < 20; attempt++) {
    await page.waitForTimeout(1_500);
    const shot = await shoot(page, samples);
    if (baseline) {
      const d = Math.max(...samples.map((s) => diff(shot[s.name]!, baseline![s.name]!)));
      settling.push(d);
      if (d <= 2) { baseline = shot; break; }
    }
    baseline = shot;
  }
  log.baselineSettling = settling;
  expect(Number(settling.at(-1))).toBeLessThanOrEqual(2);
  const base = baseline!;
  log.baseline = base;

  const measure = async (label: string) => {
    await frames(page);
    const shot = await shoot(page, samples);
    const d = Object.fromEntries(samples.map((s) => [s.name, diff(shot[s.name]!, base[s.name]!)]));
    log[label] = { rgb: shot, diffFromBaseline: d };
    return { shot, d };
  };

  // ---- tint ----
  const tintR = await dispatch(page, { type: "highlight", region: { name: "burned" }, style: "tint" });
  expect(tintR.accepted.ok).toBe(true);
  expect((await h<any>(page, "bridge.highlight.getHighlight")).count).toBe(chosen.region.cellCount);
  const tint = await measure("tint");
  expect(tint.d.burned).toBeGreaterThanOrEqual(40);
  expect(tint.d.unburned).toBeLessThanOrEqual(10);
  log.assistiveTint = await page.getByTestId("assistive-text").textContent();

  // ---- clearHighlight ----
  expect((await dispatch(page, { type: "clearHighlight" })).accepted.ok).toBe(true);
  expect((await h<any>(page, "bridge.highlight.getHighlight")).count).toBe(0);
  const cleared = await measure("clearAfterTint");
  expect(cleared.d.burned).toBeLessThanOrEqual(10);

  // ---- outline ----
  expect((await dispatch(page, { type: "highlight", region: { name: "burned" }, style: "outline" })).accepted.ok).toBe(true);
  log.outlineCells = (await h<any>(page, "bridge.highlight.getHighlight")).count;
  const outline = await measure("outline");
  expect(outline.d.boundary).toBeGreaterThanOrEqual(40);
  expect(outline.d.burned).toBeLessThanOrEqual(10);
  expect((await dispatch(page, { type: "clearHighlight" })).accepted.ok).toBe(true);
  await measure("clearAfterOutline");

  // ---- blink: forced on, then forced off ----
  expect((await dispatch(page, { type: "highlight", region: { name: "burned" }, style: "blink" })).accepted.ok).toBe(true);
  expect(await h<boolean>(page, "highlight.forceBlinkPhase", "on")).toBe(true);
  expect(await h<any>(page, "highlight.status")).toMatchObject({ realisedAs: "blink", phase: "on", forced: true });
  const blinkOn = await measure("blinkOn");
  log.blinkOnVsTint = Object.fromEntries(samples.map((s) => [s.name, diff(blinkOn.shot[s.name]!, tint.shot[s.name]!)]));
  expect(diff(blinkOn.shot.burned!, tint.shot.burned!)).toBeLessThanOrEqual(10);
  expect(blinkOn.d.burned).toBeGreaterThanOrEqual(40);
  expect(await h<boolean>(page, "highlight.forceBlinkPhase", "off")).toBe(true);
  const blinkOff = await measure("blinkOff");
  expect(blinkOff.d.burned).toBeLessThanOrEqual(10);
  expect((await dispatch(page, { type: "clearHighlight" })).accepted.ok).toBe(true);

  // ---- reduced motion: blink is realised as tint ----
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(true);
  expect((await dispatch(page, { type: "highlight", region: { name: "burned" }, style: "blink" })).accepted.ok).toBe(true);
  expect(await h<any>(page, "highlight.status")).toMatchObject({ requested: "blink", realisedAs: "tint" });
  expect(await h<boolean>(page, "highlight.forceBlinkPhase", "off")).toBe(false);
  const reduced = await measure("reducedMotionBlink");
  log.reducedVsTint = Object.fromEntries(samples.map((s) => [s.name, diff(reduced.shot[s.name]!, tint.shot[s.name]!)]));
  expect(reduced.d.burned).toBeGreaterThanOrEqual(40);
  expect(diff(reduced.shot.burned!, tint.shot.burned!)).toBeLessThanOrEqual(10);
  // Longer than a whole blink (6 phases × 400 ms): still on, so no timer runs.
  await page.waitForTimeout(3_000);
  const reducedLater = await measure("reducedMotionBlinkAfter3s");
  expect(reducedLater.d.burned).toBeGreaterThanOrEqual(40);
  expect((await h<any>(page, "bridge.highlight.getHighlight")).count).toBe(chosen.region.cellCount);
  await page.emulateMedia({ reducedMotion: "no-preference" });

  console.log("evidence-before-restart", JSON.stringify(log));

  // ---- restart (the simulation's own Restart button) clears it, no error ----
  // Pressed from the keyboard first, so it is the SimulationRestarted event on
  // the stream (not a pointer-down) that clears the highlight.
  expect((await h<any>(page, "bridge.highlight.getHighlight")).count).toBeGreaterThan(0);
  const restart = sim.locator('[data-testid="restart-button"]');
  await restart.focus();
  await restart.press("Enter");
  await expect.poll(async () => (await h<{ name: string }[]>(page, "events")).map((e) => e.name), { timeout: 15_000 }).toContain("SimulationRestarted");
  await expect.poll(async () => (await h<any>(page, "bridge.highlight.getHighlight"))).toEqual({ count: 0, color: null });
  log.restartByKeyboard = await h<any>(page, "highlight.status");
  expect(log.restartByKeyboard).toMatchObject({ active: false, lastEnded: "event:SimulationRestarted" });

  // After a restart the Restart button is disabled (no run), so the
  // pointer-down path is shown on the terrain itself: a student's click on
  // the simulation clears a highlight.
  expect((await dispatch(page, { type: "highlight", region: { name: "zone", index: 0 }, style: "tint" })).accepted.ok).toBe(true);
  expect((await h<any>(page, "bridge.highlight.getHighlight")).count).toBeGreaterThan(0);
  const terrain = await h<{ x: number; y: number }>(page, "bridge.projectCell", { x: 30, y: 60 });
  await page.mouse.click(terrain.x, terrain.y);
  await expect.poll(async () => (await h<any>(page, "bridge.highlight.getHighlight"))).toEqual({ count: 0, color: null });
  log.pointerDownClear = await h<any>(page, "highlight.status");
  expect(log.pointerDownClear).toMatchObject({ active: false, lastEnded: "pointer-down" });
  await page.waitForTimeout(500);
  expect(errors).toEqual([]);

  // The record holds every dispatch, each with its outcome.
  const record = await h<any[]>(page, "record");
  log.recorded = record
    .filter((e) => e.kind === "action-dispatched" || e.kind === "action-rejected")
    .map((e) => `${e.kind}:${e.action?.type}${e.action?.style ? `/${e.action.style}` : ""}`);
  console.log("evidence", JSON.stringify(log));
});
