// Plan 013 (flood-map pointing), unit N0: a MEASUREMENT probe, not a test of
// product behaviour. It records, for docs/completion/013-N0.md, where the
// flood map's points-of-interest pins are drawn on screen and where the
// bridge's own projection (`__hazbot.bridge.projectCell`) puts the fractional
// cells that scripts/flood-places-measure.mjs computed from the pin images
// (docs/completion/013-N0-data/places.json), under both texture orientations;
// which places are inside the map's canvas at the default camera, at each
// zoom-in step and after a truck; whether the camera controls' `rest` event can
// be listened to from the host; whether the layer flags are readable; and the
// river-gauge cells (plan 013, N0 "To record" items 2-7).
//
// Hazbot does nothing here: no action is dispatched; the probe only READS the
// bridge's projection. The test itself acts as the student, and only to move
// the camera (as flood-actions.spec.ts does): it drags the map, right-drags it
// (truck), and clicks the map's own zoom-in and reset-camera buttons. It adds a
// listener to `window.hazbotCameraControls` and removes it again (no write to
// the camera, no patch).
//
// One page load per page (a flood load takes minutes): a3p4 (present, view3d),
// a5p2 (present, flat), a1p7 (past), a5p4 (future). At 1440x900. Each test
// writes its measurements to `<output>/fmap-<page>.json` and frame screenshots
// to `<output>/fmap-<page>-<view>.png`, and prints `FMAP-NOTES {...}` (a
// summary) to the log. Every measurement is recorded; the only assertions are
// that the page loaded and that Hazbot caused no student event.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Frame, Page, TestInfo } from "@playwright/test";
import { PNG } from "pngjs";
import { expect, test } from "../../../tools/e2e/fixtures";

interface Point { x: number; y: number }
interface Rect { x: number; y: number; width: number; height: number }

const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 600_000;
const PLACES = JSON.parse(
  readFileSync(fileURLToPath(new URL("../../../docs/completion/013-N0-data/places.json", import.meta.url)), "utf8"),
) as {
  periods: Record<string, { poiImage: { width: number; height: number }; pinColour: { rgba: number[] }; pins: { id: string; dot: Point; cell: Point }[] }>;
};

test.use({ viewport: { width: 1440, height: 900 } });

// ---- helpers -------------------------------------------------------------------

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;

const floodFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FRAME_PATH));
  if (!frame) throw new Error("flood frame not found");
  return frame;
};

const r1 = (n: number): number => Math.round(n * 10) / 10;
const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

async function boot(page: Page, pageId: string): Promise<void> {
  await page.goto(`/?sim=flooding-model&page=${pageId}`, { waitUntil: "commit" });
  const sim = page.frameLocator('[data-testid="sim-frame"]');
  await expect(sim.locator('[data-testid="start-stop-button"]')).toBeVisible({ timeout: LOAD_MS });
  await page.waitForFunction(() => (window as any).__hazbot?.bridge?.ready(), undefined, { timeout: LOAD_MS, polling: 1000 });
}

// A screen pixel "of the pin colour": the pin is (53,144,146) in the image;
// on screen it is lit (view3d uses meshStandardMaterial and two lights) and
// blended, so the test is the colour family, not the exact value.
const isTeal = (r: number, g: number, b: number): boolean => g - r > 45 && b - r > 45 && Math.abs(g - b) < 30 && g > 80;

interface Shot { png: PNG; scale: number }
async function shot(page: Page): Promise<Shot> {
  const png = PNG.sync.read(await page.screenshot());
  return { png, scale: png.width / page.viewportSize()!.width };
}

// The nearest pin-coloured pixel to a point (page px) within `radius`, inside
// `clip`; and the centroid of the pin-coloured pixels within 30 px of it.
function nearestTeal(s: Shot, p: Point, clip: Rect, radius = 120): { nearestPx: number | null; nearest: Point | null; blobCentroid: Point | null; blobPx: number | null; colourAtPoint: number[] | null } {
  const { png, scale } = s;
  const at = (x: number, y: number): number[] => { const i = (y * png.width + x) * 4; return [png.data[i]!, png.data[i + 1]!, png.data[i + 2]!]; };
  const cx = Math.round(p.x * scale), cy = Math.round(p.y * scale);
  const inClip = (x: number, y: number): boolean =>
    x >= clip.x * scale && y >= clip.y * scale && x < (clip.x + clip.width) * scale && y < (clip.y + clip.height) * scale && x >= 0 && y >= 0 && x < png.width && y < png.height;
  let best: Point | null = null, bestD = Infinity;
  const R = Math.round(radius * scale);
  for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) {
    if (!inClip(x, y)) continue;
    const [r, g, b] = at(x, y);
    if (!isTeal(r!, g!, b!)) continue;
    const d = Math.hypot(x - cx, y - cy);
    if (d < bestD) { bestD = d; best = { x, y }; }
  }
  const colourAtPoint = inClip(cx, cy) ? at(cx, cy) : null;
  if (!best) return { nearestPx: null, nearest: null, blobCentroid: null, blobPx: null, colourAtPoint };
  let sx = 0, sy = 0, n = 0;
  const B = Math.round(30 * scale);
  for (let y = best.y - B; y <= best.y + B; y++) for (let x = best.x - B; x <= best.x + B; x++) {
    if (!inClip(x, y) || Math.hypot(x - best.x, y - best.y) > B) continue;
    const [r, g, b] = at(x, y);
    if (isTeal(r!, g!, b!)) { sx += x + 0.5; sy += y + 0.5; n++; }
  }
  const blob = { x: sx / n / scale, y: sy / n / scale };
  return { nearestPx: r1(bestD / scale), nearest: { x: best.x / scale, y: best.y / scale }, blobCentroid: { x: r1(blob.x), y: r1(blob.y) }, blobPx: r1(dist(blob, p)), colourAtPoint };
}

function tealCount(s: Shot, clip: Rect): number {
  const { png, scale } = s;
  let n = 0;
  for (let y = Math.max(0, Math.floor(clip.y * scale)); y < Math.min(png.height, (clip.y + clip.height) * scale); y++) {
    for (let x = Math.max(0, Math.floor(clip.x * scale)); x < Math.min(png.width, (clip.x + clip.width) * scale); x++) {
      const i = (y * png.width + x) * 4;
      if (isTeal(png.data[i]!, png.data[i + 1]!, png.data[i + 2]!)) n++;
    }
  }
  return n;
}

// In the frame: where flood ITSELF draws each pin's dot (upstream
// components/view-3d/terrain.tsx, use-elevation.tsx, helpers.ts at 083868b):
// the label quad is a Terrain mesh at z offset 0.002 whose vertices, on a
// view3d page, carry the terrain's elevation (mToViewElevationUnit of
// baseElevation, 0 on edge cells), and whose texture maps image (x, y) to
// u = x / W and v = 1 - y / H if three.js flips the image (flipY, the
// default), v = y / H if not. Projected with the live camera (patch 0001).
// Plus the canvas rectangle and the camera's pose. All in frame pixels.
async function drawnInFrame(page: Page, places: { id: string; dot: Point }[], W: number, H: number): Promise<any> {
  return floodFrame(page).evaluate(([ps, w, hgt]) => {
    const win = window as any;
    const s = win.sim, c = s.config, cam = win.hazbotCamera, cc = win.hazbotCameraControls;
    const gw = s.gridWidth as number, gh = s.gridHeight as number;
    const ratio = 1 / c.modelWidth;
    const planeHeight = c.modelHeight / c.modelWidth;
    const vz = (x: number, y: number): number => {
      const cell = s.cells[y * gw + x];
      if (!c.view3d || !cell || cell.isEdge) return 0;
      const e = cell.baseElevation;
      return e === 0 ? 0 : (e - c.minElevation) * ratio * c.view3dElevationMult;
    };
    const zAt = (fx: number, fy: number): number => {
      const x0 = Math.max(0, Math.min(gw - 1, Math.floor(fx))), y0 = Math.max(0, Math.min(gh - 1, Math.floor(fy)));
      const x1 = Math.min(gw - 1, x0 + 1), y1 = Math.min(gh - 1, y0 + 1);
      const tx = fx - x0, ty = fy - y0;
      return (vz(x0, y0) * (1 - tx) + vz(x1, y0) * tx) * (1 - ty) + (vz(x0, y1) * (1 - tx) + vz(x1, y1) * tx) * ty;
    };
    cam.updateMatrixWorld(true);
    const canvas = document.querySelector('canvas[data-engine^="three.js"]') ?? document.querySelector("canvas");
    const r = canvas!.getBoundingClientRect();
    const project = (x: number, y: number, z: number) => {
      const v = cam.position.clone().set(x, y, z).project(cam);
      const px = r.left + ((v.x + 1) / 2) * r.width, py = r.top + ((1 - v.y) / 2) * r.height;
      // What the student sees at that point: the topmost element there (the
      // map's canvas, or one of flood's own controls drawn over the map).
      const hit = document.elementFromPoint(px, py) as HTMLElement | null;
      const shown = hit === canvas;
      const by = hit && !shown ? (hit.closest("[data-testid]")?.getAttribute("data-testid") ?? `${hit.tagName.toLowerCase()}.${String(hit.className).split(" ")[0]}`) : null;
      return { x: px, y: py, inCanvas: Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1 && v.z >= -1 && v.z <= 1, shown, coveredBy: by };
    };
    const out: Record<string, unknown> = {};
    for (const p of ps as { id: string; dot: { x: number; y: number } }[]) {
      const u = p.dot.x / (w as number);
      const row: Record<string, unknown> = {};
      for (const flip of [true, false]) {
        const v = flip ? 1 - p.dot.y / (hgt as number) : p.dot.y / (hgt as number);
        const fx = u * (gw - 1), fy = v * (gh - 1);
        const z = zAt(fx, fy) + 0.002;
        const cell = s.cells[Math.round(fy) * gw + Math.round(fx)];
        row[flip ? "flipY" : "noFlipY"] = { ...project(u, v * planeHeight, z), world: [u, v * planeHeight, z], cell: { x: fx, y: fy }, bridgeElevation: cell?.elevation ?? null };
      }
      out[p.id] = row;
    }
    const t = cc.getTarget(cam.position.clone(), false);
    const d = cam.position.clone().sub(t);
    return {
      canvas: { x: r.left, y: r.top, width: r.width, height: r.height },
      camera: { position: cam.position.toArray(), target: [t.x, t.y, t.z], distance: d.length(), polarDeg: (Math.acos(d.z / d.length()) * 180) / Math.PI, azimuthDeg: (Math.atan2(d.x, -d.y) * 180) / Math.PI },
      grid: { gw, gh, planeHeight, view3d: !!c.view3d, minElevation: c.minElevation, mult: c.view3dElevationMult },
      places: out,
    };
  }, [places, W, H] as const);
}

// One view of the map: for every place of the page's period, flood's drawn
// point (both orientations), the bridge's projection of the fractional cell
// (both orientations), the nearest pin-coloured screen pixel to each, and
// whether each is inside the canvas. Saves the frame's screenshot.
async function view(page: Page, info: TestInfo, pageId: string, period: string, label: string): Promise<any> {
  const P = PLACES.periods[period]!;
  const frameBox = (await page.locator('[data-testid="sim-frame"]').boundingBox())!;
  const drawn = await drawnInFrame(page, P.pins, P.poiImage.width, P.poiImage.height);
  const canvas: Rect = { x: frameBox.x + drawn.canvas.x, y: frameBox.y + drawn.canvas.y, width: drawn.canvas.width, height: drawn.canvas.height };
  const s = await shot(page);
  writeFileSync(info.outputPath(`fmap-${pageId}-${label}.png`), PNG.sync.write(cropPng(s, canvas)));
  const places: Record<string, unknown> = {};
  for (const pin of P.pins) {
    const d = drawn.places[pin.id];
    const row: Record<string, unknown> = {};
    for (const key of ["flipY", "noFlipY"] as const) {
      const dr = d[key];
      const drawnPt = { x: frameBox.x + dr.x, y: frameBox.y + dr.y };
      const bridge = await h<{ x: number; y: number; visible: boolean } | null>(page, "bridge.projectCell", { x: dr.cell.x, y: dr.cell.y });
      row[key] = {
        drawn: { x: r1(drawnPt.x), y: r1(drawnPt.y), inCanvas: dr.inCanvas, shown: dr.shown, coveredBy: dr.coveredBy },
        world: dr.world,
        cell: dr.cell,
        bridge: bridge ? { x: r1(bridge.x), y: r1(bridge.y), visible: bridge.visible } : null,
        projectionErrorPx: bridge ? r1(dist(bridge, drawnPt)) : null,
        tealNearDrawn: nearestTeal(s, drawnPt, canvas),
        tealNearBridge: bridge ? nearestTeal(s, bridge, canvas) : null,
      };
    }
    places[pin.id] = row;
  }
  return { label, frame: frameBox, canvas, camera: drawn.camera, grid: drawn.grid, tealPixelsInCanvas: tealCount(s, canvas), places };
}

function cropPng(s: Shot, r: Rect): PNG {
  const x0 = Math.max(0, Math.round(r.x * s.scale)), y0 = Math.max(0, Math.round(r.y * s.scale));
  const w = Math.min(s.png.width - x0, Math.round(r.width * s.scale)), hh = Math.min(s.png.height - y0, Math.round(r.height * s.scale));
  const out = new PNG({ width: w, height: hh });
  PNG.bitblt(s.png, out, x0, y0, w, hh, 0, 0);
  return out;
}

// A compact line per place for the log.
function summary(v: any): Record<string, unknown> {
  const out: Record<string, unknown> = { camera: { distance: r1(v.camera.distance * 100) / 100, polarDeg: r1(v.camera.polarDeg) }, teal: v.tealPixelsInCanvas };
  for (const [id, row] of Object.entries<any>(v.places)) {
    out[id] = {
      in: row.flipY.bridge?.visible,
      shown: row.flipY.drawn.shown,
      cover: row.flipY.drawn.coveredBy ?? undefined,
      err: row.flipY.projectionErrorPx,
      tealDrawn: row.flipY.tealNearDrawn.nearestPx,
      tealBridge: row.flipY.tealNearBridge?.nearestPx,
      tealNoFlip: row.noFlipY.tealNearDrawn.nearestPx,
    };
  }
  return out;
}

// ---- the student's camera moves -----------------------------------------------

async function mapBox(page: Page): Promise<Rect> {
  const b = await page.frameLocator('[data-testid="sim-frame"]').locator('canvas[data-engine^="three.js"]').boundingBox();
  return b!;
}

// The student drags the map up 350 px with the left button (rotates/tilts), as flood-actions.spec.ts does.
async function dragUp(page: Page, by = 350): Promise<void> {
  const map = await mapBox(page);
  const from = { x: map.x + map.width / 2, y: map.y + map.height * 0.8 };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x, from.y - by, { steps: 25 });
  await page.mouse.up();
  await page.waitForTimeout(3000);
}

// The student right-drags the map 200 px to the right (camera-controls: truck).
async function truck(page: Page, by = 200): Promise<void> {
  const map = await mapBox(page);
  const from = { x: map.x + map.width / 2, y: map.y + map.height / 2 };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down({ button: "right" });
  await page.mouse.move(from.x + by, from.y, { steps: 25 });
  await page.mouse.up({ button: "right" });
  await page.waitForTimeout(3000);
}

async function press(page: Page, testId: string): Promise<void> {
  await page.frameLocator('[data-testid="sim-frame"]').locator(`[data-testid="${testId}"]`).click({ timeout: 10_000 });
  await page.waitForTimeout(3000); // camera-controls eases to the new pose
}

const cameraDistance = (page: Page): Promise<number> =>
  floodFrame(page).evaluate(() => {
    const w = window as any;
    const t = w.hazbotCameraControls.getTarget(w.hazbotCamera.position.clone(), false);
    return w.hazbotCamera.position.distanceTo(t);
  });

// ---- reads (items 5, 6, 7) -----------------------------------------------------

// Item 7: the preset's riverGauge points as the simulation's cells (upstream
// models/simulation.ts line 147: cellAtGrid(round(gridWidth * x), round(gridHeight * y))).
const riverGauges = (page: Page): Promise<any> =>
  floodFrame(page).evaluate(() => {
    const s = (window as any).sim;
    return (s.config.crossSections as any[]).slice(0, 3).map((cs, i) => {
      const gx = Math.round(s.config.gridWidth * cs.riverGauge.x), gy = Math.round(s.config.gridHeight * cs.riverGauge.y);
      const cell = s.cellAtGrid(gx, gy);
      let riverAround = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (s.cellAtGrid(gx + dx, gy + dy)?.isRiver) riverAround++;
      return {
        gauge: i + 1,
        riverGauge: cs.riverGauge,
        gridCell: { x: gx, y: gy },
        cell: cell ? { x: cell.x, y: cell.y, isRiver: cell.isRiver, isRiverBank: cell.isRiverBank, riverBankSegmentIdx: cell.riverBankSegmentIdx ?? null, baseElevation: cell.baseElevation } : null,
        riverCellsIn3x3: riverAround,
      };
    });
  });

// Item 6: the layer flags, read from the host through the same-origin frame.
const layers = (page: Page): Promise<any> =>
  floodFrame(page).evaluate(() => {
    const ui = (window as any).stores?.ui;
    return {
      storesReachable: !!ui,
      poiLayerEnabled: ui?.poiLayerEnabled,
      placesLayerEnabled: ui?.placesLayerEnabled,
      types: { poi: typeof ui?.poiLayerEnabled, places: typeof ui?.placesLayerEnabled },
      config: { pointsOfInterestImg: (window as any).sim?.config?.pointsOfInterestImg, placeLabelsImg: (window as any).sim?.config?.placeLabelsImg, timePeriod: (window as any).sim?.config?.timePeriod },
    };
  });

// Item 5: listen (only) to the controls' events; counts kept in the frame.
const listen = (page: Page): Promise<boolean> =>
  floodFrame(page).evaluate(() => {
    const w = window as any;
    const cc = w.hazbotCameraControls;
    if (!cc || typeof cc.addEventListener !== "function") return false;
    const counts: Record<string, number> = { rest: 0, update: 0, controlstart: 0, controlend: 0, sleep: 0, wake: 0 };
    const fns: Record<string, () => void> = {};
    for (const k of Object.keys(counts)) { fns[k] = () => { counts[k]!++; }; cc.addEventListener(k, fns[k]); }
    w.__fmapListen = { counts, fns, cc };
    return true;
  });
const listenCounts = (page: Page): Promise<Record<string, number>> =>
  floodFrame(page).evaluate(() => ({ ...(window as any).__fmapListen.counts }));
const unlisten = (page: Page): Promise<void> =>
  floodFrame(page).evaluate(() => {
    const l = (window as any).__fmapListen;
    for (const [k, f] of Object.entries(l.fns)) l.cc.removeEventListener(k, f);
    delete (window as any).__fmapListen;
  });

// ---- the probe -----------------------------------------------------------------

const PAGES: { id: string; period: string; drag: boolean; listen: boolean }[] = [
  { id: "a3p4", period: "present", drag: true, listen: true },
  { id: "a5p2", period: "present", drag: true, listen: false },
  { id: "a1p7", period: "past", drag: false, listen: false },
  { id: "a5p4", period: "future", drag: false, listen: false },
];

for (const pg of PAGES) {
  test(`N0 probe ${pg.id} (${pg.period})`, async ({ page }, info) => {
    test.setTimeout(LOAD_MS + 900_000);
    mkdirSync(info.outputDir, { recursive: true });
    const t0 = Date.now();
    await boot(page, pg.id);
    const notes: Record<string, unknown> = { page: pg.id, period: pg.period, loadMs: Date.now() - t0 };
    const before = (await h<any[]>(page, "record")).at(-1)?.seq ?? 0;
    // Wait until the label textures are drawn (pin-coloured pixels on the map), at most 60 s.
    const P = PLACES.periods[pg.period]!;
    let teal = 0;
    for (let waited = 0; waited < 60_000; waited += 2000) {
      const v = await view(page, info, pg.id, pg.period, "wait");
      teal = v.tealPixelsInCanvas;
      if (teal > 20 * P.pins.length) break;
      await page.waitForTimeout(2000);
    }
    notes.tealAtStart = teal;
    notes.layers = await layers(page);
    notes.riverGauges = await riverGauges(page);
    const views: any[] = [];
    const save = async (label: string): Promise<void> => {
      const v = await view(page, info, pg.id, pg.period, label);
      views.push(v);
      console.log(`FMAP-NOTES ${JSON.stringify({ page: pg.id, view: label, ...summary(v) })}`);
    };
    await save("default");
    if (pg.listen) notes.listening = await listen(page);
    if (pg.drag) {
      await dragUp(page);
      if (pg.listen) notes.eventsAfterDrag = await listenCounts(page);
      await save("drag350");
      await press(page, "reset-camera");
      await save("after-reset-1");
    }
    // Zoom in until the distance stops changing (the button disables at the minimum).
    let last = await cameraDistance(page);
    for (let step = 1; step <= 4; step++) {
      await press(page, "zoom-in").catch(() => undefined);
      const d = await cameraDistance(page);
      if (Math.abs(d - last) < 1e-3) break;
      last = d;
      await save(`zoom-in-${step}`);
    }
    if (pg.listen) notes.eventsAfterZoom = await listenCounts(page);
    await press(page, "reset-camera");
    await save("after-reset-2");
    await truck(page);
    await save("truck200");
    await press(page, "reset-camera");
    await save("after-truck-reset");
    if (pg.listen) {
      notes.eventsAtEnd = await listenCounts(page);
      await unlisten(page);
    }
    const events = (await h<any[]>(page, "record")).filter((e) => e.seq > before);
    notes.studentEvents = events.filter((e) => e.kind === "student-event").map((e) => `${e.name}:${e.actor}`);
    notes.hazbotActions = events.filter((e) => e.kind === "action-dispatched" || e.kind === "action-rejected").length;
    notes.views = views;
    writeFileSync(info.outputPath(`fmap-${pg.id}.json`), JSON.stringify(notes, null, 2));
    console.log(`FMAP-NOTES ${JSON.stringify({ page: pg.id, loadMs: notes.loadMs, tealAtStart: teal, layers: notes.layers, riverGauges: notes.riverGauges, listening: notes.listening ?? null, eventsAfterDrag: notes.eventsAfterDrag ?? null, eventsAfterZoom: notes.eventsAfterZoom ?? null, eventsAtEnd: notes.eventsAtEnd ?? null, studentEvents: notes.studentEvents, hazbotActions: notes.hazbotActions, out: info.outputPath(`fmap-${pg.id}.json`) })}`);
    expect(notes.hazbotActions, "the probe dispatched no Hazbot action").toBe(0);
    expect((notes.studentEvents as string[]).filter((e) => !e.endsWith(":student")), "every event is the student's").toEqual([]);
  });
}
