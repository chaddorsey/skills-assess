// Plan 013, unit N2: Hazbot points at named places on the flood map
// (`poi-*`, `river-at-gauge-*`, plan 013 N1), through the dispatcher as the
// `script` source, before and after the student moves the camera; a place off
// the view, under flood's own controls, or not drawn on the page's period is
// refused with "does not currently exist" (owner's answers D3, m3, m4).
//
// Hazbot presses nothing in flood and never moves its camera: every Hazbot
// action here is checked to have caused no student event. The test itself acts
// as the student, and only to move the camera, as flood-actions.spec.ts and
// flood-map-probe.spec.ts do (a 350 px drag; the map's own zoom-in and
// reset-camera buttons).
//
// Scenarios (plan 013, N2 "Test scenarios"), at 1440x900:
//  (i)   a4p5 (present), two places measured in N0 (Hospital, Bend Elementary):
//        a pixel of the pin colour within 40 px of the point the bridge resolves;
//  (ii)  moveTo then pointAt each: the hand ends within 40 px of the pin as
//        flood itself draws it (upstream's own formula, computed in the frame);
//  (iii) the same after the test drags the camera 350 px as the student;
//  (iv)  after the student zooms in twice (distance 1.0; N0 item 4 found
//        Brookside University, Retirement Village and Airport outside the canvas
//        there on present pages), pointAt poi-airport is refused "does not
//        currently exist", with one action-rejected;
//  (m3)  after one zoom-in (N0: Brookside University and Airport inside the
//        canvas but under flood's time display and bottom bar), every present
//        place resolves exactly when flood's canvas is the topmost element at its
//        point, and pointAt a covered one is refused the same way;
//  (v)   on a past page (a1p7), pointAt poi-hospital is refused the same way
//        (owner's m4), while poi-general-store and river-at-gauge-1 resolve;
//  (vi)  throughout: no action of tier operate dispatched; every student event
//        has actor student.
// Measurements are printed as `N2-NOTES {...}`.
//
// Requires the N1 adapter switch (`floodMapLocator` as flood's `regions`); see
// docs/completion/013-N1.md. Run one at a time: `--workers=1`, a free
// HAZBOT_PORT, no other Playwright run active.
import type { BrowserContext, Frame, Page } from "@playwright/test";
import { PNG } from "pngjs";
import { ACTION_SPECS, type ActionType } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";
import { installNetworkGuard, type NetworkGuard } from "../../../tools/e2e/network-guard";

interface Point { x: number; y: number }
interface Rect { x: number; y: number; width: number; height: number }

const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 600_000;
const LIMIT_PX = 40; // flood-actions.spec.ts's limit for the gauge marker
const notes: Record<string, unknown> = {};

test.use({ viewport: { width: 1440, height: 900 } });

// The two on-view places (N0 finding 4: in and seen at every view measured on present pages).
const ON_VIEW = ["poi-hospital", "poi-bend-elementary"] as const;
const PRESENT = ["poi-brookside-university", "poi-retirement-village", "poi-bend-elementary", "poi-grocery-store", "poi-hospital", "poi-airport"] as const;

// ---- helpers (as flood-actions.spec.ts) ----------------------------------------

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
const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const r1 = (n: number): number => Math.round(n * 10) / 10;
const region = (name: string) => ({ kind: "region", region: { name } });

async function boot(page: Page, pageId: string): Promise<void> {
  await page.goto(`/?sim=flooding-model&page=${pageId}`, { waitUntil: "commit" });
  const sim = page.frameLocator('[data-testid="sim-frame"]');
  await expect(sim.locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
  expect(await h<boolean>(page, "hazbotReady")).toBe(true);
}

async function act(page: Page, action: unknown): Promise<{ accepted: any; completed: any; events: any[]; entries: any[] }> {
  const before = (await record(page)).at(-1)?.seq ?? 0;
  const out = await h<{ accepted: any; completed: any }>(page, "dispatch", { source: "script", action });
  const entries = (await record(page)).filter((e) => e.seq > before);
  return { ...out, events: entries.filter((e) => e.kind === "student-event"), entries };
}

const hazbot = (page: Page): Promise<{ handL: Point; handR: Point; foot: Point }> => h(page, "hazbot");
const handGap = (hz: { handL: Point; handR: Point }, p: Point): number => Math.min(dist(hz.handL, p), dist(hz.handR, p));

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

const resolved = async (page: Page, name: string): Promise<Point | null> =>
  (await h<{ point: Point | null }>(page, "resolveTarget", region(name))).point;

// A screen pixel of the pin colour (N0's classifier, flood-map-probe.spec.ts).
const isTeal = (r: number, g: number, b: number): boolean => g - r > 45 && b - r > 45 && Math.abs(g - b) < 30 && g > 80;

async function nearestTeal(page: Page, p: Point, clip: Rect, radius = 120): Promise<number | null> {
  const png = PNG.sync.read(await page.screenshot());
  const scale = png.width / page.viewportSize()!.width;
  const cx = Math.round(p.x * scale), cy = Math.round(p.y * scale), R = Math.round(radius * scale);
  let best = Infinity;
  for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) {
    if (x < clip.x * scale || y < clip.y * scale || x >= (clip.x + clip.width) * scale || y >= (clip.y + clip.height) * scale) continue;
    if (x < 0 || y < 0 || x >= png.width || y >= png.height) continue;
    const i = (y * png.width + x) * 4;
    if (isTeal(png.data[i]!, png.data[i + 1]!, png.data[i + 2]!)) best = Math.min(best, Math.hypot(x - cx, y - cy));
  }
  return best === Infinity ? null : best / scale;
}

const mapBox = async (page: Page): Promise<Rect> =>
  (await page.frameLocator('[data-testid="sim-frame"]').locator('canvas[data-engine^="three.js"]').boundingBox())!;

// Where flood ITSELF draws a place's pin dot (flood-map-probe.spec.ts
// `drawnInFrame`, flipY), in page pixels, and whether flood's canvas is the
// topmost element there. The pin's image pixel comes from the page's own
// FLOOD_PLACE_TABLE row via the bridge's region (its fractional cell).
async function drawnPin(page: Page, name: string): Promise<{ point: Point; shown: boolean } | null> {
  const r = (await h<any[]>(page, "bridge.regions")).find((x) => x.name === name);
  if (!r) return null;
  const frameBox = (await page.locator('[data-testid="sim-frame"]').boundingBox())!;
  const inFrame = await floodFrame(page).evaluate(([fx, fy]) => {
    const win = window as any;
    const s = win.sim, c = s.config, cam = win.hazbotCamera;
    const gw = s.gridWidth as number, gh = s.gridHeight as number;
    const ratio = 1 / c.modelWidth;
    const planeHeight = c.modelHeight / c.modelWidth;
    const vz = (x: number, y: number): number => {
      const cell = s.cells[y * gw + x];
      if (!c.view3d || !cell || cell.isEdge) return 0;
      const e = cell.baseElevation;
      return e === 0 ? 0 : (e - c.minElevation) * ratio * c.view3dElevationMult;
    };
    const x0 = Math.max(0, Math.min(gw - 1, Math.floor(fx))), y0 = Math.max(0, Math.min(gh - 1, Math.floor(fy)));
    const x1 = Math.min(gw - 1, x0 + 1), y1 = Math.min(gh - 1, y0 + 1);
    const tx = fx - x0, ty = fy - y0;
    const z = (vz(x0, y0) * (1 - tx) + vz(x1, y0) * tx) * (1 - ty) + (vz(x0, y1) * (1 - tx) + vz(x1, y1) * tx) * ty + 0.002;
    cam.updateMatrixWorld(true);
    const v = cam.position.clone().set(fx / (gw - 1), (fy / (gh - 1)) * planeHeight, z).project(cam);
    const canvas = document.querySelector('canvas[data-engine^="three.js"]') ?? document.querySelector("canvas");
    const rect = canvas!.getBoundingClientRect();
    const px = rect.left + ((v.x + 1) / 2) * rect.width, py = rect.top + ((1 - v.y) / 2) * rect.height;
    return { x: px, y: py, shown: document.elementFromPoint(px, py) === canvas };
  }, [r.centroid.x, r.centroid.y] as const);
  return { point: { x: frameBox.x + inFrame.x, y: frameBox.y + inFrame.y }, shown: inFrame.shown };
}

// Whether flood's canvas is the topmost element at a page point (the bridge's own point).
const canvasShownAt = async (page: Page, p: Point): Promise<boolean> => {
  const frameBox = (await page.locator('[data-testid="sim-frame"]').boundingBox())!;
  return floodFrame(page).evaluate(([x, y]) => {
    const canvas = document.querySelector('canvas[data-engine^="three.js"]') ?? document.querySelector("canvas");
    return document.elementFromPoint(x, y) === canvas;
  }, [p.x - frameBox.x, p.y - frameBox.y] as const);
};

// The student's camera moves.
async function dragUp(page: Page, by = 350): Promise<void> {
  const map = await mapBox(page);
  const from = { x: map.x + map.width / 2, y: map.y + map.height * 0.8 };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x, from.y - by, { steps: 25 });
  await page.mouse.up();
  await page.waitForTimeout(3000);
}
async function press(page: Page, testId: string): Promise<void> {
  await page.frameLocator('[data-testid="sim-frame"]').locator(`[data-testid="${testId}"]`).click({ timeout: 10_000 });
  await page.waitForTimeout(3000);
}
const cameraDistance = (page: Page): Promise<number> =>
  floodFrame(page).evaluate(() => {
    const w = window as any;
    const t = w.hazbotCameraControls.getTarget(w.hazbotCamera.position.clone(), false);
    return w.hazbotCamera.position.distanceTo(t);
  });

// Point at a place (moveTo then pointAt) and measure the hand against flood's drawn pin.
async function pointAndMeasure(page: Page, name: string, label: string): Promise<number> {
  const pin = await drawnPin(page, name);
  expect(pin, `${label} ${name}: the place is a region on this page`).not.toBeNull();
  const at = await resolved(page, name);
  expect(at, `${label} ${name}: the bridge locates it`).not.toBeNull();
  const moved = await act(page, { type: "moveTo", target: region(name) });
  const pointed = await act(page, { type: "pointAt", target: region(name) });
  await poseSettled(page);
  expect(moved.completed.ok && pointed.completed.ok, `${label} ${name}: ${pointed.accepted.reason ?? moved.accepted.reason ?? ""}`).toBe(true);
  expect([...moved.events, ...pointed.events], `${label} ${name}: Hazbot pressed nothing`).toEqual([]);
  const hz = await hazbot(page);
  const gap = handGap(hz, pin!.point);
  notes[`${label}:${name}`] = { pin: pin!.point, resolved: at, projectionErrorPx: r1(dist(at!, pin!.point)), handGapPx: r1(gap), handL: hz.handL, handR: hz.handR };
  await act(page, { type: "goHome" });
  return gap;
}

// ---- a4p5 (present, view3d) ---------------------------------------------------

let context: BrowserContext;
let page: Page;
let guard: NetworkGuard;

test.describe("flood a4p5 (present): pointing at places on the map", () => {
  test.beforeAll(async ({ browser }, info) => {
    info.setTimeout(LOAD_MS + 120_000);
    context = await browser.newContext({ baseURL: info.project.use.baseURL, viewport: { width: 1440, height: 900 } });
    guard = await installNetworkGuard(context);
    page = await context.newPage();
    await boot(page, "a4p5");
    const names = (await h<any[]>(page, "bridge.regions")).map((r) => r.name);
    notes.a4p5Regions = names;
  });
  test.afterAll(async () => {
    await context?.close();
  });

  test("(i) at the default camera, a pixel of the pin colour lies within 40 px of each place the bridge resolves", async () => {
    test.setTimeout(180_000);
    const canvas = await mapBox(page);
    for (const name of ON_VIEW) {
      const at = await resolved(page, name);
      expect(at, `${name} resolves`).not.toBeNull();
      const teal = await nearestTeal(page, at!, canvas);
      notes[`teal:${name}`] = teal === null ? null : r1(teal);
      expect(teal, `${name}: a pin-coloured pixel near the resolved point`).not.toBeNull();
      expect(teal!, `${name}: nearest pin-coloured pixel`).toBeLessThanOrEqual(LIMIT_PX);
    }
  });

  test("(ii, iii) moveTo then pointAt ends with the hand within 40 px of the pin, before and after the student drags the camera 350 px", async () => {
    test.setTimeout(600_000);
    const before: Record<string, number> = {};
    for (const name of ON_VIEW) before[name] = await pointAndMeasure(page, name, "before");
    await dragUp(page, 350); // the student tilts the map (flood-actions.spec.ts's drag)
    const after: Record<string, number> = {};
    for (const name of ON_VIEW) after[name] = await pointAndMeasure(page, name, "after");
    await press(page, "reset-camera"); // the student puts the view back
    for (const name of ON_VIEW) {
      expect(before[name]!, `${name} before the drag`).toBeLessThanOrEqual(LIMIT_PX);
      expect(after[name]!, `${name} after the drag`).toBeLessThanOrEqual(LIMIT_PX);
    }
  });

  test("(m3) after one zoom-in, a place under flood's own controls is refused like one off the view; a shown place resolves", async () => {
    test.setTimeout(300_000);
    await press(page, "zoom-in");
    notes.m3Distance = r1(await cameraDistance(page));
    const rows: Record<string, unknown> = {};
    const covered: string[] = [];
    for (const name of PRESENT) {
      const r = (await h<any[]>(page, "bridge.regions")).find((x) => x.name === name);
      expect(r, `${name} is a region on a4p5`).toBeTruthy();
      const p = await h<{ x: number; y: number; visible: boolean } | null>(page, "bridge.projectCell", r.centroid);
      const shown = p && p.visible ? await canvasShownAt(page, p) : null;
      const at = await resolved(page, name);
      rows[name] = { projected: p, shown, resolved: at };
      if (p && p.visible) {
        expect(at === null, `${name}: refused exactly when covered (shown ${shown})`).toBe(!shown);
        if (!shown) covered.push(name);
      } else {
        expect(at, `${name}: off the view, refused`).toBeNull();
      }
    }
    notes.m3 = rows;
    // N0 item 4 (a3p4, present): Brookside University and Airport are under flood's controls at this zoom.
    expect(covered.length, "at least one place is inside the canvas but under flood's controls (N0 item 4)").toBeGreaterThan(0);
    const out = await act(page, { type: "pointAt", target: region(covered[0]!) });
    notes.m3Refused = out.accepted;
    expect(out.accepted.ok).toBe(false);
    expect(out.accepted.reason).toContain(`region ${covered[0]} does not currently exist`);
    expect(out.entries.filter((e) => e.kind === "action-rejected")).toHaveLength(1);
    expect(out.events, "Hazbot pressed nothing").toEqual([]);
    await press(page, "reset-camera");
  });

  test("(iv) after the student zooms in to the closest view, pointAt poi-airport is refused 'does not currently exist'", async () => {
    test.setTimeout(300_000);
    await press(page, "zoom-in");
    await press(page, "zoom-in");
    const distance = await cameraDistance(page);
    notes.zoom2Distance = r1(distance);
    expect(distance, "the closest zoom (N0: 2 -> 1.5 -> 1.0)").toBeLessThan(1.05);
    const r = (await h<any[]>(page, "bridge.regions")).find((x) => x.name === "poi-airport");
    const p = await h<{ visible: boolean } | null>(page, "bridge.projectCell", r.centroid);
    notes.zoom2Airport = p;
    expect(p?.visible, "precondition: the airport projects outside the canvas (N0 item 4)").toBe(false);
    const out = await act(page, { type: "pointAt", target: region("poi-airport") });
    notes.zoom2Refused = out.accepted;
    expect(out.accepted.ok).toBe(false);
    expect(out.accepted.reason).toContain("region poi-airport does not currently exist");
    expect(out.entries.filter((e) => e.kind === "action-rejected")).toHaveLength(1);
    expect(out.events, "Hazbot pressed nothing").toEqual([]);
    // The hospital is still in view there (N0 item 4) and still resolves.
    expect(await resolved(page, "poi-hospital")).not.toBeNull();
    await press(page, "reset-camera");
  });

  test("(vi) nothing of tier operate was dispatched, and every student event is the student's", async () => {
    const entries = await record(page);
    const tiers = entries.filter((e) => e.kind === "action-dispatched").map((e) => ACTION_SPECS[e.action.type as ActionType].tier);
    notes.a4p5Tiers = [...new Set(tiers)];
    expect(tiers).not.toContain("operate");
    expect(entries.filter((e) => e.kind === "student-event" && e.actor !== "student")).toEqual([]);
  });
});

// ---- a1p7 (past) ------------------------------------------------------------------

test("(v) on a past page, pointAt poi-hospital is refused (not drawn); the General Store and the river at gauge 1 resolve", async ({ page }) => {
  test.setTimeout(LOAD_MS + 300_000);
  await boot(page, "a1p7");
  const names = (await h<any[]>(page, "bridge.regions")).map((r) => r.name);
  notes.a1p7Regions = names;
  expect(names).not.toContain("poi-hospital");
  expect(names).toContain("poi-general-store");
  expect(await resolved(page, "poi-general-store")).not.toBeNull();
  expect(await resolved(page, "river-at-gauge-1")).not.toBeNull();
  const out = await act(page, { type: "pointAt", target: region("poi-hospital") });
  notes.a1p7Refused = out.accepted;
  expect(out.accepted.ok).toBe(false);
  expect(out.accepted.reason).toContain("region poi-hospital does not currently exist");
  expect(out.entries.filter((e) => e.kind === "action-rejected")).toHaveLength(1);
  expect(out.events).toEqual([]);
  const tiers = (await record(page)).filter((e) => e.kind === "action-dispatched").map((e) => ACTION_SPECS[e.action.type as ActionType].tier);
  expect(tiers).not.toContain("operate");
});

test.afterEach(({}, info) => {
  console.log(`N2-NOTES ${JSON.stringify({ test: info.title, status: info.status, notes })}`);
});
