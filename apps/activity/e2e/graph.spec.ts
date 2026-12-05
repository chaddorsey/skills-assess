// Unit E1 end-to-end (docs/plans/2026-11-20-003-feat-pedagogical-engine-plan.md,
// Unit E1, KE3, KE4): the simulation's graph through patch 0003.
//
// Rung 1. As a student would: Setup through the simulation's own controls,
// zone 2's drought set higher than zone 1's (Medium vs the preset's Mild);
// one spark per zone; Start; the run left to burn out. Then:
//  - `openGraph` (source rules) presses the graph's own tab, and the record's
//    `ChartTabShown` is stamped actor "hazbot" with causeSeq = the dispatch;
//    a second `openGraph` succeeds without pressing anything;
//  - the page point for graph{zone1, steepest} lies inside the plot area and
//    within 3 px of a pixel of zone 1's line colour;
//  - `highlightGraph{zone1, whole}` changes >= 40 plot-area pixels by >= 40 in
//    some channel; after `clearGraphHighlight` at most 10 differ;
//  - a student's click on the tab is stamped actor "student";
//  - Unit E11: a student's press on "Show All Data" / "Show Recent Data" is
//    stamped actor "student"; `setGraphRange all` then shows all the data
//    (`bridge.graph.read().allData`), its GraphDataRangeToggled stamped actor
//    "hazbot" with causeSeq = the dispatch; a second one presses nothing;
//  - measurements for docs/completion/E1.md, printed as `E1-MEASURE {json}`
//    (and written to $HAZBOT_E1_OUT/graph-measure.json when set).
// One page load; the run takes several minutes.
import { writeFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { PNG } from "pngjs";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";

interface Point { x: number; y: number }
interface Rect { x: number; y: number; width: number; height: number }

// One spark per zone (rung 1's grid is 240 x 160; zone 1 is the left half).
const SPARKS: Point[] = [{ x: 60, y: 80 }, { x: 180, y: 80 }];
// Zone 1's line colour (upstream src/components/graph.tsx, chartColor0 #e85bd4).
const ZONE1_RGB: [number, number, number] = [0xe8, 0x5b, 0xd4];
const COLOUR_TOLERANCE = 40;
const RUN_LIMIT_MS = 40 * 60_000; // generous: e2e runs share a busy machine
const OUT = process.env.HAZBOT_E1_OUT;

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;

const dispatch = (page: Page, action: unknown): Promise<{ accepted: any; completed: any }> =>
  page.evaluate((a) => (window as any).__hazbot.dispatch({ source: "rules", action: a }), action);

const chartTabShown = async (page: Page): Promise<any[]> =>
  (await h<any[]>(page, "record")).filter((e) => e.kind === "student-event" && e.name === "ChartTabShown");

// Two animation frames inside the simulation, then a little more.
const frames = async (page: Page): Promise<void> => {
  const sim = page.frames().find((f) => f.url().includes("/sim/wildfire-model/index.html"))!;
  await sim.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null)))));
  await page.waitForTimeout(300);
};

const shot = async (page: Page): Promise<{ png: PNG; scale: number }> => {
  const png = PNG.sync.read(await page.screenshot());
  return { png, scale: png.width / page.viewportSize()!.width };
};

// Pixels inside `r` (page pixels) that differ by >= 40 in some channel.
function changedPixels(a: PNG, b: PNG, scale: number, r: Rect): number {
  let n = 0;
  for (let y = Math.ceil(r.y * scale); y < Math.floor((r.y + r.height) * scale); y++) {
    for (let x = Math.ceil(r.x * scale); x < Math.floor((r.x + r.width) * scale); x++) {
      const i = (y * a.width + x) * 4;
      if (Math.max(Math.abs(a.data[i]! - b.data[i]!), Math.abs(a.data[i + 1]! - b.data[i + 1]!), Math.abs(a.data[i + 2]! - b.data[i + 2]!)) >= 40) n++;
    }
  }
  return n;
}

// The distance (page pixels) from `p` to the nearest pixel of `rgb` within `radius`, or null.
function nearestColour(png: PNG, scale: number, p: Point, rgb: [number, number, number], radius: number): number | null {
  let best: number | null = null;
  const cx = p.x * scale;
  const cy = p.y * scale;
  const r = Math.ceil(radius * scale);
  for (let y = Math.floor(cy) - r; y <= Math.ceil(cy) + r; y++) {
    for (let x = Math.floor(cx) - r; x <= Math.ceil(cx) + r; x++) {
      const i = (y * png.width + x) * 4;
      const ok = [0, 1, 2].every((k) => Math.abs(png.data[i + k]! - rgb[k]!) <= COLOUR_TOLERANCE);
      if (!ok) continue;
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / scale;
      if (best === null || d < best) best = d;
    }
  }
  return best;
}

const summarise = (g: any) => g && {
  open: g.open,
  allData: g.allData,
  plot: g.plot,
  hours: g.hours,
  acres: g.acres,
  series: g.series.map((s: any) => {
    let rise = 0;
    for (let i = 0; i + 1 < s.points.length; i++) rise = Math.max(rise, s.points[i].y - s.points[i + 1].y);
    return {
      zone: s.zone,
      color: s.color,
      points: s.points.length,
      firstHour: s.points[0]?.hour ?? null,
      lastHour: s.points.at(-1)?.hour ?? null,
      firstAcres: s.points[0]?.acres ?? null,
      maxAcres: Math.max(0, ...s.points.map((p: any) => p.acres)),
      // Between consecutive drawn points (what `steepest` picks from).
      largestRisePx: rise,
      // From the first drawn point to the last.
      totalRisePx: s.points.length ? s.points[0].y - s.points.at(-1).y : 0,
    };
  }),
};

test("the graph: Hazbot opens it (attributed), points at a line, and lights it inside the chart's own drawing", async ({ page }) => {
  test.setTimeout(RUN_LIMIT_MS + 15 * 60_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const measure: Record<string, unknown> = {};

  await page.goto("/");
  const sim = page.frameLocator('[data-testid="sim-frame"]');
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 300_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 300_000 });
  expect((await h<any>(page, "bridge.graph.read")).open, "the graph starts closed").toBe(false);

  // ---- Setup, as a student: zone 2 to Medium Drought (zone 1 stays Mild) ----
  await sim.locator('[data-testid="terrain-button"]').click();
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toHaveCount(1);
  // The zone's radio input is hidden; a student clicks its picture, the <label> around it.
  await sim.locator('[data-testid="zone-option"]').nth(1).locator("xpath=..").click();
  await expect(sim.locator('[data-testid="zone-option"]').nth(1)).toBeChecked();
  await sim.locator('[data-testid="terrain-panel-container"]').getByText("Medium Drought", { exact: true }).click();
  await sim.locator('[data-testid="terrain-next"]').click();
  await expect(sim.locator('[data-testid="terrain-wind"]')).toHaveCount(1);
  await sim.locator('[data-testid="terrain-panel-container"]').getByText("OK!", { exact: true }).click();
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toHaveCount(0);
  const simFrame = page.frames().find((f) => f.url().includes("/sim/wildfire-model/index.html"))!;
  const droughts = await simFrame.evaluate(() => (window as any).sim.zones.map((z: any) => z.droughtLevel));
  measure.droughtLevels = droughts;
  expect(droughts[1], "zone 2's drought is higher than zone 1's").toBeGreaterThan(droughts[0]);

  // ---- one spark per zone, Start, burn out ----
  for (const spark of SPARKS) {
    await sim.locator('[data-testid="spark-button"]').click();
    await expect(sim.locator('[data-testid="spark-button"]')).toBeDisabled();
    const at = await h<Point>(page, "bridge.projectCell", spark);
    await clickAsStudent(page, at.x, at.y);
    if (OUT) await page.screenshot({ path: `${OUT}/spark-${spark.x}.png` });
    // Placed within a cell of where the student clicked (the click lands on the cell's vertex).
    await expect
      .poll(async () => ((await h<any>(page, "bridge.readCellState"))?.sparks ?? [])
        .some((s: Point) => Math.abs(s.x - spark.x) <= 1 && Math.abs(s.y - spark.y) <= 1), { timeout: 60_000 })
      .toBe(true);
  }
  await sim.locator('[data-testid="start-button"]').click();
  await page.mouse.move(40, 40);
  await expect
    .poll(async () => (await h<any[]>(page, "events")).some((e) => e.name === "SimulationEnded" && e.data?.reason === "ByItself"), {
      timeout: RUN_LIMIT_MS,
      intervals: [2000],
    })
    .toBe(true);
  const ended = (await h<any[]>(page, "events")).filter((e) => e.name === "SimulationEnded").at(-1);
  measure.outcome = ended?.data?.outcome?.zones?.map((z: any) => ({
    zoneIndex: z.zoneIndex, burnedAcres: z.burnedAcres, maxBurnRate: z.maxBurnRate, timeOfMaxBurnRate: z.timeOfMaxBurnRate,
  }));
  measure.durationHours = ended?.data?.outcome?.durationHours;

  // A graph target does not exist while the panel is closed.
  expect((await h<any>(page, "resolveTarget", { kind: "graph", series: "zone1", stretch: "steepest" })).point).toBeNull();

  // Beside the CLOSED graph tab: within arm's reach of its near edge (owner,
  // 2026-11-23), and never over Restart (owner report after M2): either the
  // feet are above the bar or Hazbot is clear of Restart sideways.
  const tabStand = (await h<any>(page, "resolveTarget", { kind: "anchor", id: "right-panel-tab" })).stand;
  const tabRect = (await h<any>(page, "bridge.anchorRect", "right-panel-tab")).rect;
  const restart = await h<any>(page, "bridge.anchorRect", "restart-button");
  expect(tabStand, "a standing spot for the graph tab").not.toBeNull();
  expect(restart.found).toBe(true);
  expect(tabRect.x - tabStand.x, "feet 40-110 px left of the tab: the hand reaches it").toBeGreaterThanOrEqual(40);
  expect(tabRect.x - tabStand.x).toBeLessThanOrEqual(110);
  expect(tabStand.y < restart.rect.y || tabStand.x - 50 > restart.rect.x + restart.rect.width).toBe(true);

  // A pulse stays on, pulsing, until cleared (owner, 2026-11-23).
  await dispatch(page, { type: "pulse", anchor: "right-panel-tab" });
  await page.waitForTimeout(3000);
  expect(await page.locator(".pulse-ring").count(), "the ring is still there after 3 s").toBe(1);
  await dispatch(page, { type: "clearPulse" });
  expect(await page.locator(".pulse-ring").count(), "clearPulse removes it").toBe(0);

  // ---- openGraph: pressed once, the echo is Hazbot's ----
  const shownBefore = (await chartTabShown(page)).length;
  const opened = await dispatch(page, { type: "openGraph" });
  expect(opened.accepted, "openGraph accepted").toMatchObject({ ok: true });
  expect(opened.completed).toMatchObject({ ok: true });
  await expect.poll(async () => (await chartTabShown(page)).length).toBe(shownBefore + 1);
  const hazbotShown = (await chartTabShown(page)).at(-1);
  expect(hazbotShown, "ChartTabShown after openGraph").toMatchObject({ actor: "hazbot", causeSeq: opened.accepted.seq });
  // Idempotent: already open, nothing pressed, no new ChartTabShown.
  const again = await dispatch(page, { type: "openGraph" });
  expect(again.accepted).toMatchObject({ ok: true });
  await page.waitForTimeout(1500);
  expect((await chartTabShown(page)).length, "a second openGraph presses nothing").toBe(shownBefore + 1);
  await page.mouse.move(40, 40);
  await frames(page);

  // ---- measurements in the default ("Show Recent Data") view ----
  const recent = await h<any>(page, "bridge.graph.read");
  measure.recent = summarise(recent);
  expect(recent.open).toBe(true);
  const plot: Rect = recent.plot;
  expect(plot.width).toBeGreaterThan(50);

  // ---- graph{zone1, steepest}: inside the plot, on zone 1's line ----
  const target = await h<any>(page, "resolveTarget", { kind: "graph", series: "zone1", stretch: "steepest" });
  measure.zone1Steepest = target;
  expect(target.point, "graph{zone1, steepest} resolves").not.toBeNull();
  const p: Point = target.point;
  expect(p.x).toBeGreaterThanOrEqual(plot.x);
  expect(p.x).toBeLessThanOrEqual(plot.x + plot.width);
  expect(p.y).toBeGreaterThanOrEqual(plot.y);
  expect(p.y).toBeLessThanOrEqual(plot.y + plot.height);
  const plain = await shot(page);
  const near = nearestColour(plain.png, plain.scale, p, ZONE1_RGB, 3);
  measure.zone1SteepestNearestLinePixelPx = near;
  expect(near, "a pixel of zone 1's line colour within 3 px of the point").not.toBeNull();
  expect(near!).toBeLessThanOrEqual(3);
  // Owner, 2026-11-23 (plan amendment 60): Hazbot stands right next to the
  // line, within an arm's reach of the point (hand about 47-63 px from the
  // feet), and not on the point itself.
  const dx = Math.abs(target.stand.x - p.x);
  expect(dx, "feet within arm's reach of the point, horizontally").toBeGreaterThanOrEqual(30);
  expect(dx).toBeLessThanOrEqual(95);

  // ---- highlightGraph{zone1, whole}: drawn by the chart itself ----
  const lit = await dispatch(page, { type: "highlightGraph", series: "zone1", stretch: "whole" });
  expect(lit.accepted).toMatchObject({ ok: true });
  await frames(page);
  const highlighted = await shot(page);
  const changedOn = changedPixels(plain.png, highlighted.png, plain.scale, plot);
  measure.highlightChangedPixels = changedOn;
  expect(changedOn, ">= 40 plot pixels change by >= 40").toBeGreaterThanOrEqual(40);
  expect((await h<any>(page, "bridge.graph.read")).highlight).toEqual({ zone: 1 });

  expect((await dispatch(page, { type: "clearGraphHighlight" })).accepted).toMatchObject({ ok: true });
  await frames(page);
  const cleared = await shot(page);
  const changedOff = changedPixels(plain.png, cleared.png, plain.scale, plot);
  measure.clearedChangedPixels = changedOff;
  expect(changedOff, "<= 10 plot pixels still differ after clearing").toBeLessThanOrEqual(10);

  // The steepest stretch highlights too (an hour range).
  const steep = await dispatch(page, { type: "highlightGraph", series: "zone1", stretch: "steepest" });
  expect(steep.accepted).toMatchObject({ ok: true });
  measure.steepestHighlight = (await h<any>(page, "bridge.graph.read")).highlight;
  expect((await dispatch(page, { type: "clearGraphHighlight" })).accepted).toMatchObject({ ok: true });

  // ---- a student's click on the tab is the student's ----
  await sim.locator('[data-testid="right-panel-tab"]').click(); // closes
  await expect.poll(async () => (await h<any>(page, "bridge.graph.read")).open).toBe(false);
  await sim.locator('[data-testid="right-panel-tab"]').click(); // opens
  await expect.poll(async () => (await chartTabShown(page)).length).toBe(shownBefore + 2);
  expect((await chartTabShown(page)).at(-1), "ChartTabShown after a student click").toMatchObject({ actor: "student", causeSeq: null });
  const hidden = (await h<any[]>(page, "record")).filter((e) => e.kind === "student-event" && e.name === "ChartTabHidden").at(-1);
  expect(hidden).toMatchObject({ actor: "student", causeSeq: null });

  // ---- measurements with all data shown (the student presses "Show All Data") ----
  await sim.getByText("Show All Data", { exact: true }).click();
  await expect.poll(async () => (await h<any>(page, "bridge.graph.read")).allData).toBe(true);
  await page.mouse.move(40, 40);
  await frames(page);
  measure.all = summarise(await h<any>(page, "bridge.graph.read"));

  // The student's own press on the range control is the student's.
  const rangeToggles = async (): Promise<any[]> =>
    (await h<any[]>(page, "record")).filter((e) => e.kind === "student-event" && e.name === "GraphDataRangeToggled");
  expect((await rangeToggles()).at(-1), "GraphDataRangeToggled after a student press").toMatchObject({ actor: "student", causeSeq: null });

  // ---- Unit E11 (plan amendment 58): setGraphRange presses the range control ----
  // Back to the recent view, as a student; then Hazbot shows all the data.
  const togglesBeforeRecent = (await rangeToggles()).length;
  await sim.getByText("Show Recent Data", { exact: true }).click();
  await expect.poll(async () => (await h<any>(page, "bridge.graph.range")).range).toBe("recent");
  await expect.poll(async () => (await h<any>(page, "bridge.graph.read")).allData).toBe(false);
  // The press's own GraphDataRangeToggled reaches the record after the chart
  // has changed. With Chrome running natively it had not arrived when
  // togglesBefore was counted below (2026-12-05: then 3 toggles where 2 were
  // expected; docs/completion/E2E-SPEED-2026-12-05.md), so wait for it here.
  await expect.poll(async () => (await rangeToggles()).length).toBe(togglesBeforeRecent + 1);
  expect((await rangeToggles()).at(-1), "the student's second press is the student's too").toMatchObject({ actor: "student", causeSeq: null });
  const togglesBefore = (await rangeToggles()).length;
  // Dispatch, and read the graph in the same task as the press (for E11.md:
  // whether the chart has redrawn before anything queued after it could look).
  const ranged = await page.evaluate(async () => {
    const hz = (window as any).__hazbot;
    const pending = hz.dispatch({ source: "rules", action: { type: "setGraphRange", range: "all" } });
    const g = hz.bridge.graph.read();
    const sameTask = { allData: g.allData, hours: g.hours, points: g.series.map((x: any) => x.points.length) };
    return { ...(await pending), sameTask };
  });
  measure.rangeSameTask = ranged.sameTask;
  expect(ranged.accepted, "setGraphRange all accepted").toMatchObject({ ok: true });
  expect(ranged.completed).toMatchObject({ ok: true });
  expect((await h<any>(page, "bridge.graph.read")).allData, "all the data is shown").toBe(true);
  expect((await h<any>(page, "bridge.graph.range")).range).toBe("all");
  await expect.poll(async () => (await rangeToggles()).length).toBe(togglesBefore + 1);
  expect((await rangeToggles()).at(-1), "GraphDataRangeToggled after setGraphRange").toMatchObject({
    actor: "hazbot",
    causeSeq: ranged.accepted.seq,
    data: { showAll: true },
  });
  // Idempotent: already all, nothing pressed, no new GraphDataRangeToggled.
  const rangedAgain = await dispatch(page, { type: "setGraphRange", range: "all" });
  expect(rangedAgain.accepted).toMatchObject({ ok: true });
  await page.waitForTimeout(1500);
  expect((await rangeToggles()).length, "a second setGraphRange all presses nothing").toBe(togglesBefore + 1);
  expect((await h<any>(page, "bridge.graph.read")).allData).toBe(true);
  // The control lies inside the open panel.
  const panel = await h<any>(page, "bridge.anchorRect", "right-panel");
  const control = await h<any>(page, "bridge.graph.range");
  measure.rangeControlRect = control.rect;
  expect(control.rect.x).toBeGreaterThanOrEqual(panel.rect.x);
  expect(control.rect.x + control.rect.width).toBeLessThanOrEqual(panel.rect.x + panel.rect.width + 1);

  const all = measure.all as any;
  const recentM = measure.recent as any;
  measure.largestRisePx = Math.max(...[...all.series, ...recentM.series].map((s: any) => s.largestRisePx));
  measure.verticalAxisMax = Math.max(all.acres.max, recentM.acres.max);
  measure.verticalAxisExpandsPast100 = (measure.verticalAxisMax as number) > 100;
  console.log(`E1-MEASURE ${JSON.stringify(measure)}`);
  if (OUT) writeFileSync(`${OUT}/graph-measure.json`, `${JSON.stringify(measure, null, 2)}\n`);

  expect(errors, "no page errors").toEqual([]);
});
