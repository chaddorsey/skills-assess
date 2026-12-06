// Plan 004, unit S9: Hazbot acts on flood — looks at, rings, moves to and
// points at flood's controls, its Graph tab, its graph line and its map
// gauges — through the dispatcher, as the `script` source. Hazbot presses
// nothing in flood (plan 004, Boundaries): every Hazbot action here is checked
// to have caused no student event. The test itself acts as the student where
// the plan says so (Start and Stop, clicking a tab, dragging the camera).
//
// All at 1440x900 (plan 004, amendment 71). Flood loads slowly (S3: 87-261 s)
// and runs slowly (S3, S5: 615-930 s for a whole run), so timeouts are long.
// Measurements are printed as `S9-NOTES {...}` and, with HAZBOT_S9_OUT set,
// written to `$HAZBOT_S9_OUT/s9-notes.json`; docs/completion/S9.md records them.
import { writeFileSync } from "node:fs";
import type { BrowserContext, Frame, Locator, Page } from "@playwright/test";
import { PNG } from "pngjs";
import { FLOOD_BAR_ANCHORS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";
import { installNetworkGuard, type NetworkGuard } from "../../../tools/e2e/network-guard";

interface Point { x: number; y: number }
interface Rect { x: number; y: number; width: number; height: number }

const FRAME_PATH = "/sim/flooding-model/index.html";
// features/actions.ts: how far short of a pointed-at thing the hand stops.
const HAND_GAP = 12;
const LOAD_MS = 600_000;
const OUT = process.env.HAZBOT_S9_OUT;
const notes: Record<string, unknown> = {};

test.use({ viewport: { width: 1440, height: 900 } });

// ---- helpers -----------------------------------------------------------------

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;

const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");

const floodFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FRAME_PATH));
  if (!frame) throw new Error("flood frame not found");
  return frame;
};

const centre = (r: Rect): Point => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
const intersects = (a: Rect, b: Rect): boolean => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const toRect = (r: Rect): Rect => ({ x: r.x, y: r.y, width: r.width, height: r.height });
// Distance from a point to a rectangle (0 inside it).
const toBox = (p: Point, r: Rect): number =>
  Math.hypot(Math.max(r.x - p.x, 0, p.x - (r.x + r.width)), Math.max(r.y - p.y, 0, p.y - (r.y + r.height)));
const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const r1 = (n: number): number => Math.round(n * 10) / 10;

// Loads a flood page and waits for: the simulation's data, the patched camera
// (the bridge is ready only with it), and Hazbot on the stage.
async function boot(page: Page, pageId: string): Promise<void> {
  await page.goto(`/?sim=flooding-model&page=${pageId}`, { waitUntil: "commit" });
  const sim = page.frameLocator('[data-testid="sim-frame"]');
  await expect(sim.locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
  expect(await h<boolean>(page, "hazbotReady")).toBe(true);
}

// Dispatches one action as the script source and waits for it to complete.
// Returns the outcome and every student event recorded meanwhile (none means
// Hazbot pressed nothing: the test does not touch the page during it).
async function act(page: Page, action: unknown): Promise<{ accepted: any; completed: any; events: any[] }> {
  const before = (await record(page)).at(-1)?.seq ?? 0;
  const out = await h<{ accepted: any; completed: any }>(page, "dispatch", { source: "script", action });
  const events = (await record(page)).filter((e) => e.seq > before && e.kind === "student-event");
  return { ...out, events };
}

const hazbot = (page: Page): Promise<{ foot: Point; head: Point; handL: Point; handR: Point }> => h(page, "hazbot");
const handGap = (hz: { handL: Point; handR: Point }, to: (p: Point) => number): number => Math.min(to(hz.handL), to(hz.handR));

// Hazbot's on-screen box, from the stage's own pixels (as m2.spec.ts): the
// stage canvas draws only Hazbot, so hiding it and comparing two screenshots
// leaves exactly what Hazbot covers. Rings are cleared first (they pulse).
async function hazbotBox(page: Page): Promise<Rect | null> {
  const stage = page.locator('[data-testid="hazbot-stage"]');
  const withHazbot = PNG.sync.read(await page.screenshot());
  await stage.evaluate((el) => ((el as HTMLElement).style.visibility = "hidden"));
  const without = PNG.sync.read(await page.screenshot());
  await stage.evaluate((el) => ((el as HTMLElement).style.visibility = ""));
  const scale = withHazbot.width / page.viewportSize()!.width;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let y = 0; y < withHazbot.height; y++) {
    for (let x = 0; x < withHazbot.width; x++) {
      const i = (y * withHazbot.width + x) * 4;
      const d = Math.max(
        Math.abs(withHazbot.data[i]! - without.data[i]!),
        Math.abs(withHazbot.data[i + 1]! - without.data[i + 1]!),
        Math.abs(withHazbot.data[i + 2]! - without.data[i + 2]!),
      );
      if (d < 40) continue;
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
  }
  if (x0 === Infinity) return null;
  return { x: x0 / scale, y: y0 / scale, width: (x1 + 1 - x0) / scale, height: (y1 + 1 - y0) / scale };
}

// A control's box measured by Playwright in the page (independent of the bridge).
async function boxOf(page: Page, selector: string): Promise<Rect | null> {
  // Not drawn (levees-button where maxLevees is 0): null at once, without
  // waiting for it to appear (boundingBox would wait).
  const found = page.frameLocator('[data-testid="sim-frame"]').locator(selector);
  if ((await found.count()) === 0) return null;
  const b = await found.first().boundingBox();
  return b ? toRect(b) : null;
}

// Gauge 1's marker centre on screen, computed in the frame from upstream's
// own formula (`gauges.tsx`, `marker.tsx`, `helpers.ts` at 083868b) and the
// live camera (patch 0001), in page pixels. The exact point Hazbot should
// reach; the bridge's projection is compared with it.
async function markerOnScreen(page: Page, gauge: number): Promise<{ point: Point; world: number[]; visible: boolean; polarDeg: number; distance: number } | null> {
  const frameBox = await page.locator('[data-testid="sim-frame"]').boundingBox();
  const inFrame = await floodFrame(page).evaluate((g) => {
    const w = window as any;
    const s = w.sim;
    const c = s?.config;
    const cam = w.hazbotCamera;
    const cc = w.hazbotCameraControls;
    if (!s || !cam || !cc || !c.tabs.includes(`gauge${g}`)) return null;
    const cs = s.crossSections[g - 1];
    const size = (cs.marker.scale || 1) * 0.08;
    const ratio = 1 / c.modelWidth;
    const px = cs.riverGauge.x * c.modelWidth;
    const py = cs.riverGauge.y * c.modelHeight;
    const x = px * ratio + (0.5 - (cs.marker.anchorX ?? 0.5)) * size;
    const y = py * ratio + (0.5 - (cs.marker.anchorY ?? 0.5)) * size;
    const elev = s.cellAt(px, py)?.elevation || 0;
    const z = c.view3d ? (elev === 0 ? 0 : (elev - c.minElevation) * ratio * c.view3dElevationMult) : 0;
    cam.updateMatrixWorld(true);
    const v = cam.position.clone().set(x, y, z).project(cam);
    const canvas = document.querySelector('canvas[data-engine^="three.js"]') ?? document.querySelector("canvas");
    const r = canvas!.getBoundingClientRect();
    const t = cc.getTarget(cam.position.clone(), false);
    const d = cam.position.clone().sub(t);
    return {
      x: r.left + ((v.x + 1) / 2) * r.width,
      y: r.top + ((1 - v.y) / 2) * r.height,
      world: [x, y, z],
      visible: Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1,
      polarDeg: (Math.acos(d.z / d.length()) * 180) / Math.PI,
      distance: d.length(),
    };
  }, gauge);
  if (!inFrame || !frameBox) return null;
  return { point: { x: frameBox.x + inFrame.x, y: frameBox.y + inFrame.y }, world: inFrame.world, visible: inFrame.visible, polarDeg: inFrame.polarDeg, distance: inFrame.distance };
}

// moveTo then pointAt a target (as the ladder and scripts do), both through
// the dispatcher; returns the two outcomes and the student events meanwhile.
async function goAndPoint(page: Page, target: unknown): Promise<{ moved: any; pointed: any; events: any[] }> {
  const moved = await act(page, { type: "moveTo", target });
  const pointed = await act(page, { type: "pointAt", target });
  await poseSettled(page);
  return { moved, pointed, events: [...moved.events, ...pointed.events] };
}

// The point pose is a clip, held once reached. Run 3 read the hands 800 ms
// after pointAt completed and caught some mid-raise (the hand 19-25 px above
// the feet instead of about 50), so wait until neither hand has moved more
// than 0.5 px across three looks 250 ms apart (at most 15 s).
async function poseSettled(page: Page): Promise<void> {
  let last: { handL: Point; handR: Point } | null = null;
  let still = 0;
  for (let waited = 0; waited < 15_000 && still < 3; waited += 250) {
    await page.waitForTimeout(250);
    const hz = await hazbot(page);
    still = last && dist(hz.handL, last.handL) < 0.5 && dist(hz.handR, last.handR) < 0.5 ? still + 1 : 0;
    last = hz;
  }
}

// The student presses one of flood's side-panel tabs, and the press's own
// SidePanelTabChanged is waited for: it reaches the record a little after the
// tab changes, and must not land inside a later act()'s window (whose events
// are Hazbot's to account for). With Chrome running natively it once arrived
// in the next test's window (2026-12-05; docs/completion/E2E-SPEED-2026-12-05.md).
async function studentTab(page: Page, tab: Locator): Promise<void> {
  const mark = (await record(page)).at(-1)?.seq ?? 0;
  await tab.click();
  await page.waitForFunction(
    (m) => (window as any).__hazbot.record().some((e: any) => e.seq > m && e.kind === "student-event" && e.name === "SidePanelTabChanged"),
    mark,
    { timeout: 60_000, polling: 250 },
  );
}

// ---- A3P4: gauge tabs, view3d=true ---------------------------------------------
// One page for these tests (a load takes minutes). Each test leaves the page
// as it found it, or says what it changed.

let context: BrowserContext;
let page: Page;
let guard: NetworkGuard;

test.describe("flood A3P4 (gauge tabs, view3d=true)", () => {
  test.beforeAll(async ({ browser }, info) => {
    info.setTimeout(LOAD_MS + 120_000);
    context = await browser.newContext({ baseURL: info.project.use.baseURL, viewport: { width: 1440, height: 900 } });
    guard = await installNetworkGuard(context);
    page = await context.newPage();
    await boot(page, "a3p4");
    notes.frame = await page.locator('[data-testid="sim-frame"]').boundingBox();
  });

  test.afterAll(async () => {
    expect(guard.violations, "requests outside localhost and Google Fonts").toEqual([]);
    await context.close();
  });

  test("a ring on rain-intensity, starting-water-level, start-stop-button and the Graph tab each encloses its target's box within 4 px", async () => {
    test.setTimeout(300_000);
    const targets: [string, string][] = [
      ["rain-intensity", '[data-testid="rain-intensity"]'],
      ["starting-water-level", '[data-testid="starting-water-level"]'],
      ["start-stop-button", '[data-testid="start-stop-button"]'],
      ["graph-tab", '[role="tab"]:has-text("Graph")'],
    ];
    const rows: Record<string, unknown> = {};
    for (const [anchor, selector] of targets) {
      const out = await act(page, { type: "pulse", anchor });
      expect(out.accepted.ok, `${anchor}: ${out.accepted.reason ?? ""}`).toBe(true);
      expect(out.completed.ok, anchor).toBe(true);
      expect(out.events, `${anchor}: Hazbot pressed nothing`).toEqual([]);
      const target = await boxOf(page, selector);
      expect(target, anchor).not.toBeNull();
      // The ring's own box: its inline geometry (the pulse animation scales it
      // with a transform, which getBoundingClientRect would include).
      const ring = await page.evaluate((a) => {
        const el = document.querySelector(`.pulse-ring[data-anchor="${a}"]`) as HTMLElement | null;
        return el ? { x: parseFloat(el.style.left), y: parseFloat(el.style.top), width: parseFloat(el.style.width), height: parseFloat(el.style.height) } : null;
      }, anchor);
      expect(ring, `${anchor}: a ring is up`).not.toBeNull();
      // Both boxes are read back as floats; Chrome lays out in 1/64 px units,
      // so each gap is taken to that unit (measured: the left gap read
      // 4.0005 px for a ring placed exactly 4 px out, run 2).
      const unit = (n: number): number => Math.round(n * 64) / 64;
      const gaps = {
        left: unit(target!.x - ring!.x),
        top: unit(target!.y - ring!.y),
        right: unit(ring!.x + ring!.width - (target!.x + target!.width)),
        bottom: unit(ring!.y + ring!.height - (target!.y + target!.height)),
      };
      rows[anchor] = { target, ring, gaps };
      for (const [side, gap] of Object.entries(gaps)) {
        expect(gap, `${anchor} ${side}: the ring encloses the target`).toBeGreaterThanOrEqual(0);
        expect(gap, `${anchor} ${side}: within 4 px`).toBeLessThanOrEqual(4);
      }
    }
    notes.rings = rows;
    await act(page, { type: "clearPulse" });
  });

  test("lookAt the Graph tab is recorded as action-dispatched, and the screen point it resolved is within 4 px of the tab's centre", async () => {
    test.setTimeout(120_000);
    const before = (await record(page)).at(-1)?.seq ?? 0;
    const out = await act(page, { type: "lookAt", target: { kind: "anchor", id: "graph-tab" } });
    expect(out.accepted.ok, out.accepted.reason).toBe(true);
    expect(out.events, "Hazbot pressed nothing").toEqual([]);
    const dispatched = (await record(page)).filter((e) => e.seq > before && e.kind === "action-dispatched" && e.action.type === "lookAt");
    expect(dispatched).toHaveLength(1);
    const resolved = (await h<{ point: Point | null }>(page, "resolveTarget", { kind: "anchor", id: "graph-tab" })).point;
    const tab = await boxOf(page, '[role="tab"]:has-text("Graph")');
    const off = dist(resolved!, centre(tab!));
    notes.lookAtGraphTab = { resolved, tab, offPx: off };
    expect(off).toBeLessThanOrEqual(4);
  });

  // Plan 012, unit FP (owner ruling 17 of 2026-12-04, "4) agreed": option 1
  // of docs/completion/012-FP-flood-placement.md), replacing plan 004
  // amendment 97 for bar controls: Hazbot stands ABOVE the bar, as on wildfire
  // (features/bar-spot.ts), so its box covers no bar control, and the hand is
  // accepted not to reach the control. Computed from S9's rectangles
  // (bar-spot.test.ts): the pointing hand ends 58-106 px from the control
  // (time-slider 83-106, rain-duration 67-90, the others 58-81), so the bound
  // is that maximum plus the 4 px tolerance HAND_GAP + 4 used. The old
  // assertion (amendment 97) was `gap <= HAND_GAP + 4` (16 px), box unasserted.
  const HAND_ABOVE_BAR_MAX = 106 + 4;
  test("moveTo and pointAt each bar control leaves Hazbot's box over no bar control, feet above the control, hand within 110 px of it (ruling 17: Hazbot stands above the bar)", async () => {
    test.setTimeout(900_000);
    // Enumerated from flood's contracts anchor table, not from the layout.
    const ids = Object.keys(FLOOD_BAR_ANCHORS);
    const bar: Record<string, Rect> = {};
    for (const id of ids) {
      const b = await boxOf(page, `[data-testid="${id}"]`);
      if (b && b.width > 0) bar[id] = b;
    }
    notes.bar = bar;
    // levees-button is drawn only where maxLevees > 0 (not A3P4).
    expect(Object.keys(bar).sort()).toEqual(ids.filter((id) => id !== "levees-button").sort());
    const rows: Record<string, unknown> = {};
    const failures: string[] = [];
    for (const id of Object.keys(bar)) {
      const out = await goAndPoint(page, { kind: "anchor", id });
      expect(out.moved.completed.ok && out.pointed.completed.ok, id).toBe(true);
      expect(out.events, `${id}: Hazbot pressed nothing`).toEqual([]);
      const hz = await hazbot(page);
      const gap = handGap(hz, (p) => toBox(p, bar[id]!));
      const box = await hazbotBox(page);
      const over = box ? Object.entries(bar).filter(([, r]) => intersects(box, r)).map(([k]) => k) : ["(no box)"];
      rows[id] = { handGapPx: r1(gap), hazbotBox: box, foot: hz.foot, handL: hz.handL, handR: hz.handR, intersects: over };
      if (over.length > 0) failures.push(`${id}: Hazbot's box covers ${over.join(", ")}`);
      // The rule puts the feet 6 px above the top; Hazbot bobs while it floats
      // (actions.ts pads its box 6 px for that), so the check is the top itself.
      if (!(hz.foot.y <= bar[id]!.y)) failures.push(`${id}: feet at y ${r1(hz.foot.y)}, below the control's top ${r1(bar[id]!.y)}`);
      if (!(gap <= HAND_ABOVE_BAR_MAX)) failures.push(`${id}: hand ${r1(gap)} px from the control (limit ${HAND_ABOVE_BAR_MAX})`);
      // Home between controls, as cbio-actions.spec.ts does. Measured without
      // it (run a97-flood-actions-1): the first control's hand ended 9.6 px
      // away, and each later one, pointed at from the held point pose,
      // 23.0-26.6 px away with the hand about 48 px right of and 52-56 px
      // above the feet instead of 63 and 67.
      await act(page, { type: "goHome" });
    }
    notes.pointBar = rows;
    await act(page, { type: "goHome" });
    expect(failures, "every bar control: box over no bar control, feet above it, hand within the bound").toEqual([]);
  });

  test("on a view3d=true page, pointAt gauge-1 ends with the hand within 40 px of the marker, before and after the test drags the camera", async () => {
    test.setTimeout(600_000);
    const rows: Record<string, unknown> = {};
    const measure = async (label: string): Promise<number> => {
      const marker = await markerOnScreen(page, 1);
      expect(marker, `${label}: gauge 1's marker is drawn`).not.toBeNull();
      const resolved = (await h<{ point: Point | null }>(page, "resolveTarget", { kind: "region", region: { name: "gauge-1" } })).point;
      expect(resolved, `${label}: the bridge locates gauge-1`).not.toBeNull();
      const out = await goAndPoint(page, { kind: "region", region: { name: "gauge-1" } });
      expect(out.moved.completed.ok && out.pointed.completed.ok, `${label}: ${out.pointed.accepted.reason ?? ""}`).toBe(true);
      expect(out.events, `${label}: Hazbot pressed nothing`).toEqual([]);
      const hz = await hazbot(page);
      const gap = handGap(hz, (p) => dist(p, marker!.point));
      rows[label] = {
        marker: marker!.point,
        markerWorld: marker!.world,
        markerVisible: marker!.visible,
        polarDeg: r1(marker!.polarDeg),
        cameraDistance: marker!.distance,
        resolved,
        projectionErrorPx: r1(dist(resolved!, marker!.point)),
        handGapPx: r1(gap),
        handToResolvedPx: r1(handGap(hz, (p) => dist(p, resolved!))),
        foot: hz.foot,
        handL: hz.handL,
        handR: hz.handR,
      };
      return gap;
    };
    const before = await measure("before");
    await act(page, { type: "goHome" });
    // The student drags the map up: the camera tilts (S3: 700 px reached the
    // 81° limit in flood's own viewport).
    const frame = (await page.locator('[data-testid="sim-frame"]').boundingBox())!;
    const map = (await boxOf(page, 'canvas[data-engine^="three.js"]'))!;
    const from = { x: map.x + map.width / 2, y: map.y + map.height * 0.8 };
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x, from.y - 350, { steps: 25 });
    await page.mouse.up();
    await page.waitForTimeout(3000); // camera-controls eases to the new pose
    rows.drag = { frame, map, from, byPx: 350 };
    const after = await measure("after");
    notes.gauge1 = rows;
    await act(page, { type: "goHome" });
    // Put the camera back as the student (reset-camera), so later tests start top-down.
    const reset = page.frameLocator('[data-testid="sim-frame"]').locator('[data-testid="reset-camera"]');
    await reset.click({ timeout: 10_000 }).catch(() => undefined);
    await page.waitForTimeout(2000);
    expect(before, "before the drag: hand within 40 px of the marker").toBeLessThanOrEqual(40);
    expect(after, "after the drag: hand within 40 px of the marker").toBeLessThanOrEqual(40);
  });

  test("with the Graph tab open (opened by the test as the student), pointAt the flood-area line ends with the hand within 40 px of the line", async () => {
    test.setTimeout(1_800_000);
    const sim = page.frameLocator('[data-testid="sim-frame"]');
    // The student opens Maps and then Graph again, so the Graph tab is open by their hand.
    await sim.locator('[role="tab"]:has-text("Maps")').click();
    await sim.locator('[role="tab"]:has-text("Graph")').click();
    await expect.poll(() => floodFrame(page).evaluate(() => (window as any).stores.simulation.config.tabs[(window as any).stores.ui.tabIndex]), { timeout: 60_000 }).toBe("graph");
    // A line needs data: the student sets heavy rain (as S3 and S5 did: the
    // slider's mark label) and runs the model until day 3 (S3: A3P4 floods
    // from about day 1.8 with heavy rain), then stops it.
    await sim.locator('[data-testid="rain-intensity"] .MuiSlider-markLabel', { hasText: "Heavy" }).click();
    const start = sim.locator('[data-testid="start-stop-button"]');
    await start.click();
    await expect
      .poll(() => floodFrame(page).evaluate(() => (window as any).sim.timeInDays as number), { timeout: 1_200_000, intervals: [2000] })
      .toBeGreaterThanOrEqual(3);
    await start.click();
    await page.waitForTimeout(2000);
    const graph = await h<any>(page, "bridge.graph.read");
    expect(graph.open).toBe(true);
    expect(graph.series[0].points.length).toBeGreaterThan(10);
    const target = { kind: "graph", series: "flood-area", stretch: "whole" };
    const resolved = (await h<{ point: Point | null }>(page, "resolveTarget", target)).point;
    expect(resolved, "the bridge finds a point on the flood-area line").not.toBeNull();
    const out = await goAndPoint(page, target);
    expect(out.moved.completed.ok && out.pointed.completed.ok, out.pointed.accepted.reason).toBe(true);
    expect(out.events, "Hazbot pressed nothing").toEqual([]);
    const hz = await hazbot(page);
    const pts: Point[] = graph.series[0].points;
    const toLine = (p: Point): number => {
      let best = Infinity;
      for (let i = 0; i + 1 < pts.length; i++) {
        const a = pts[i]!, b = pts[i + 1]!;
        const dx = b.x - a.x, dy = b.y - a.y;
        const t = dx === 0 && dy === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
        best = Math.min(best, Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy)));
      }
      return best;
    };
    const gapToPoint = handGap(hz, (p) => dist(p, resolved!));
    const gapToLine = handGap(hz, toLine);
    // The plan's metric is the line. The distance to the one point resolved
    // on it is recorded too (run 2: 44.3 px to the point, 23.3 px to the line).
    notes.graphLine = { plot: graph.plot, points: pts.length, first: pts[0], last: pts.at(-1), resolved, handToPointPx: r1(gapToPoint), handToLinePx: r1(gapToLine), foot: hz.foot, handL: hz.handL, handR: hz.handR, hazbotBox: await hazbotBox(page) };
    await act(page, { type: "goHome" });
    expect(gapToLine, "hand within 40 px of the line").toBeLessThanOrEqual(40);
  });

  test("pointAt the flood-area line while a gauge tab is open rejects with a reason", async () => {
    test.setTimeout(180_000);
    const sim = page.frameLocator('[data-testid="sim-frame"]');
    await studentTab(page, sim.locator('[role="tab"][class*="side-container--gauge1Border--"]'));
    await expect.poll(() => floodFrame(page).evaluate(() => (window as any).stores.simulation.config.tabs[(window as any).stores.ui.tabIndex]), { timeout: 60_000 }).toBe("gauge1");
    const out = await act(page, { type: "pointAt", target: { kind: "graph", series: "flood-area", stretch: "whole" } });
    notes.graphWhileGauge = out.accepted;
    expect(out.accepted.ok).toBe(false);
    expect(out.accepted.reason).toContain("graph flood-area (whole) does not currently exist");
    expect(out.events, "Hazbot pressed nothing").toEqual([]);
    await studentTab(page, sim.locator('[role="tab"]:has-text("Graph")'));
  });

  test("openGraph, setGraphRange, highlightGraph and highlightRegion reject with reasons; the record has action-rejected entries and no press", async () => {
    test.setTimeout(120_000);
    const before = (await record(page)).at(-1)?.seq ?? 0;
    const tried = [
      { type: "openGraph" },
      { type: "setGraphRange", range: "all" },
      { type: "highlightGraph", series: "flood-area", stretch: "whole" },
      { type: "highlight", region: { name: "gauge-1" }, style: "tint" },
      // Plan 004 amendment 94(d): Hazbot does not move flood's camera.
      { type: "view", region: { name: "gauge-1" } },
    ];
    const reasons: Record<string, string> = {};
    for (const action of tried) {
      const out = await act(page, action);
      expect(out.accepted.ok, action.type).toBe(false);
      expect(out.events, `${action.type}: Hazbot pressed nothing`).toEqual([]);
      reasons[action.type] = out.accepted.reason;
    }
    notes.refused = reasons;
    expect(reasons.openGraph).toContain('the simulation "flooding-model" has no graphControl capability');
    expect(reasons.setGraphRange).toContain("no graphControl capability");
    expect(reasons.highlightGraph).toContain("no graphControl capability");
    expect(reasons.highlight).toContain("no highlight capability");
    expect(reasons.view).toContain("read-only camera");
    const after = (await record(page)).filter((e) => e.seq > before);
    expect(after.filter((e) => e.kind === "action-rejected")).toHaveLength(tried.length);
    expect(after.filter((e) => e.kind === "action-dispatched")).toEqual([]);
  });

  test("nothing Hazbot did is recorded as a press: every student event is the student's", async () => {
    const events = (await record(page)).filter((e) => e.kind === "student-event");
    notes.studentEvents = events.map((e) => `${e.name}:${e.actor}`);
    expect(events.filter((e) => e.actor !== "student")).toEqual([]);
  });
});

// ---- A1P7: no gauge tabs ------------------------------------------------------

test("on a page with no gauge tabs, pointAt gauge-1 still locates the map marker if it is drawn, and rejects with a reason if it is not", async ({ page }) => {
  test.setTimeout(LOAD_MS + 300_000);
  await boot(page, "a1p7");
  const tabs = await floodFrame(page).evaluate(() => (window as any).sim.config.tabs);
  expect(tabs).toEqual(["maps", "graph"]);
  // Upstream draws a marker only for a gauge whose tab the page has (S3
  // measured 0 marker meshes on A1P7), so none is drawn here and the locator
  // finds none.
  const regions = await h<any[]>(page, "bridge.regions");
  notes.a1p7Regions = regions;
  expect(regions.filter((r) => r.name === "gauge-1")).toEqual([]);
  const before = (await record(page)).at(-1)?.seq ?? 0;
  const out = await h<any>(page, "dispatch", { source: "script", action: { type: "pointAt", target: { kind: "region", region: { name: "gauge-1" } } } });
  notes.a1p7PointGauge = out.accepted;
  expect(out.accepted.ok).toBe(false);
  expect(out.accepted.reason).toContain("region gauge-1 does not currently exist");
  const after = (await record(page)).filter((e) => e.seq > before);
  expect(after.filter((e) => e.kind === "action-rejected")).toHaveLength(1);
  expect(after.filter((e) => e.kind === "student-event")).toEqual([]);
});

// After every test, so a worker restarted by a failure loses nothing.
test.afterEach(({}, info) => {
  console.log(`S9-NOTES ${JSON.stringify({ test: info.title, status: info.status, notes })}`);
  if (OUT) writeFileSync(`${OUT}/s9-notes-${info.workerIndex}.json`, JSON.stringify(notes, null, 2));
});
