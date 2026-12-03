// Plan 005, unit V0 (a probe, not product code): can OUR page take a picture
// of the wildfire simulation's canvas without patching the simulation? (K7)
//
// Method (K7, followed exactly):
//  - The simulation's three.js canvas (`canvas[data-engine]`, react-three-fiber,
//    `frameloop: "always"`, WebGL with `preserveDrawingBuffer: false`) is
//    same-origin. Its buffer is cleared after it is presented, so the copy must
//    happen in the same frame as a draw. The copy is made from a frame callback
//    registered with the IFRAME's `requestAnimationFrame`. r3f's loop asks for
//    its next frame at the start of its own callback, so a callback we ask for
//    from outside any frame callback is queued after r3f's and runs right after
//    r3f has drawn, before the frame is presented.
//  - The callback draws the canvas into a 2D canvas of OUR document, 480 px
//    wide (height by aspect), and encodes it there as a JPEG at quality 0.8.
//  - Registration: our page listens for the simulation's iframe-phone `hello`
//    (window `message` from the frame's contentWindow). On each `hello` it puts
//    the capture function on the frame's current window, only if that window
//    has none yet (`hello` arrives twice per load, so registration is
//    idempotent; the simulation's own Reload and a page change replace the
//    document and so the window object, which then has none). Nothing in the
//    simulation is changed and nothing of ours is drawn over it.
//  - Blank (the plan's definition): fewer than 1% of the image's pixels differ
//    from its first pixel ("differ": any of R, G, B not equal). Computed on the
//    JPEG as decoded back in the page, and printed for every capture (also the
//    fraction before JPEG encoding, for reference).
//
// Scenarios, on A2P3 (drought) with `engine=causal`:
//  1. before Start; paused mid-run; after the run ends by itself;
//  2. after the simulation's own Reload (top bar);
//  3. after "Next page" (A2P3 -> A2P4, same iframe, new src): before Start and
//     after a run that ended by itself there;
//  4. ten captures, each with the main thread kept busy for two seconds
//     (during the A2P3 run): the number blank is recorded, not asserted;
//  5. one capture taken outside a frame callback: recorded, not asserted.
// Scenarios 1-3 are asserted (soft): non-blank and at most 60 KB.
//
// HAZBOT_V0_SHOTS=<dir> writes the JPEGs there (V0 used docs/completion/V0-shots);
// otherwise they go to the test's output directory.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { FrameLocator, Page } from "@playwright/test";
import { WILDFIRE_STATEMENTS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

interface Point { x: number; y: number }
interface CellState {
  grid: { gridWidth: number; gridHeight: number };
  zoneIndex: number[];
  elevation: number[];
  sparks: Point[];
}
interface Shot {
  name: string;
  scenario: number;
  inFrame: boolean;
  blank: number; // fraction of the decoded JPEG's pixels that differ from its first pixel
  blankRaw: number; // the same, before JPEG encoding
  bytes: number;
  width: number;
  height: number;
  canvas: { width: number; height: number; engine: string | null };
  busyMs?: number;
  file?: string;
  jpeg?: string;
}

const SIM = '[data-testid="sim-frame"]';
const RUN_LIMIT_MS = 40 * 60_000;
const BANDS = [3, 8, 15];
const WIDTH = 480;
const QUALITY = 0.8;
const MAX_BYTES = 60 * 1024;
const shots: Shot[] = [];
const notes: Record<string, unknown> = {};

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const cellState = (page: Page): Promise<CellState> => h<CellState>(page, "bridge.readCellState");
const status = (page: Page): Promise<any> => h<any>(page, "pageChange.status");
const nextButton = (page: Page) => page.getByRole("button", { name: "Next page" });
const probe = (page: Page): Promise<{ hellos: number; installs: number; docs: string[] }> =>
  page.evaluate(() => {
    const v = (window as any).__v0;
    return { hellos: v.hellos, installs: v.installs, docs: [...v.docs] };
  });

// Our page's side of the probe, installed before the page's own scripts. It
// runs in the top document only (Playwright also runs init scripts in frames).
function installProbe({ width, quality }: { width: number; quality: number }) {
  if (window !== window.top) return;
  const v: any = ((window as any).__v0 = { hellos: 0, installs: 0, docs: [] as string[] });
  const frameEl = () => document.querySelector('[data-testid="sim-frame"]') as HTMLIFrameElement | null;
  const glCanvas = (doc: Document): HTMLCanvasElement | null => {
    const tagged = doc.querySelector("canvas[data-engine]") as HTMLCanvasElement | null;
    if (tagged) return tagged;
    const all = [...doc.querySelectorAll("canvas")] as HTMLCanvasElement[];
    return all.sort((a, b) => b.width * b.height - a.width * a.height)[0] ?? null;
  };
  const differing = (data: Uint8ClampedArray): number => {
    const r = data[0], g = data[1], b = data[2];
    let n = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] !== r || data[i + 1] !== g || data[i + 2] !== b) n++;
    return n / (data.length / 4);
  };
  // The copy itself: canvas -> our 2D canvas, 480 px wide, JPEG. Synchronous.
  const take = (win: Window) => {
    const src = glCanvas(win.document);
    if (!src) throw new Error("no canvas in the simulation");
    const out = document.createElement("canvas");
    out.width = width;
    out.height = Math.max(1, Math.round((src.height / src.width) * width));
    const ctx = out.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(src, 0, 0, out.width, out.height);
    const blankRaw = differing(ctx.getImageData(0, 0, out.width, out.height).data);
    const jpeg = out.toDataURL("image/jpeg", quality);
    return { jpeg, blankRaw, width: out.width, height: out.height, canvas: { width: src.width, height: src.height, engine: src.getAttribute("data-engine") } };
  };
  const decodeBlank = (jpeg: string): Promise<number> =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const ctx = c.getContext("2d", { willReadFrequently: true })!;
        ctx.drawImage(img, 0, 0);
        resolve(differing(ctx.getImageData(0, 0, c.width, c.height).data));
      };
      img.onerror = () => reject(new Error("the JPEG did not decode"));
      img.src = jpeg;
    });
  // Registration on the frame's current window; idempotent per document.
  const register = () => {
    const win = frameEl()?.contentWindow as any;
    if (!win) return;
    try {
      if (win.__v0Capture) return;
      win.__v0Capture = {
        at: performance.now(),
        url: win.document.URL,
        // inFrame: copy from a callback of the frame's own requestAnimationFrame.
        capture(inFrame: boolean): Promise<ReturnType<typeof take>> {
          if (!inFrame) return Promise.resolve(take(win));
          return new Promise((resolve, reject) => win.requestAnimationFrame(() => { try { resolve(take(win)); } catch (e) { reject(e); } }));
        },
      };
      v.installs++;
      v.docs.push(win.document.URL);
    } catch {
      // not same-origin yet (about:blank of another origin cannot occur here); ignore
    }
  };
  window.addEventListener("message", (e) => {
    const f = frameEl();
    if (!f || e.source !== f.contentWindow) return;
    let d: any = e.data;
    if (typeof d === "string") { try { d = JSON.parse(d); } catch { return; } }
    if (d?.type !== "hello") return;
    v.hellos++;
    register();
  });
  // Called by the spec: one capture, optionally with the main thread busy.
  v.shoot = async (inFrame: boolean, busyMs = 0, busyBefore = false) => {
    const win = frameEl()?.contentWindow as any;
    const reg = win?.__v0Capture;
    if (!reg) throw new Error("no capture registered on the frame's current window");
    const busy = () => { const t0 = performance.now(); while (performance.now() - t0 < busyMs) { /* keep the main thread busy */ } };
    if (busyMs && busyBefore) busy();
    const pending = reg.capture(inFrame);
    if (busyMs && !busyBefore) busy();
    const r = await pending;
    const blank = await decodeBlank(r.jpeg);
    const bytes = Math.floor(((r.jpeg.length - r.jpeg.indexOf(",") - 1) * 3) / 4) - (r.jpeg.endsWith("==") ? 2 : r.jpeg.endsWith("=") ? 1 : 0);
    return { ...r, blank, bytes };
  };
}

async function shoot(page: Page, name: string, scenario: number, inFrame = true, busyMs = 0, busyBefore = false): Promise<Shot> {
  const r = await page.evaluate(([i, b, bb]) => (window as any).__v0.shoot(i, b, bb), [inFrame, busyMs, busyBefore] as const);
  const shot: Shot = { name, scenario, inFrame, blank: r.blank, blankRaw: r.blankRaw, bytes: r.bytes, width: r.width, height: r.height, canvas: r.canvas, jpeg: r.jpeg };
  if (busyMs) shot.busyMs = busyMs;
  shots.push(shot);
  console.log(`V0-CAPTURE ${name} scenario=${scenario} inFrame=${inFrame}${busyMs ? ` busy=${busyMs}ms(${busyBefore ? "before" : "after"} request)` : ""} blank=${r.blank.toFixed(5)} blankRaw=${r.blankRaw.toFixed(5)} bytes=${r.bytes} size=${r.width}x${r.height} canvas=${r.canvas.width}x${r.canvas.height}`);
  return shot;
}

// Cells of `zone` away from its edges, the highest-standing first (as page-change.spec.ts).
function candidates(s: CellState, zone: number): Point[] {
  const { gridWidth: W, gridHeight: H } = s.grid;
  const at = (x: number, y: number) => s.elevation[y * W + x]!;
  const R = Math.max(...BANDS);
  const out: (Point & { standing: number })[] = [];
  for (let y = R + 1; y < H - R - 1; y += 2) {
    for (let x = R + 1; x < W - R - 1; x += 2) {
      let inside = true;
      for (let dy = -4; dy <= 4 && inside; dy++) for (let dx = -4; dx <= 4 && inside; dx++) inside = s.zoneIndex[(y + dy) * W + x + dx] === zone;
      if (!inside) continue;
      const e = at(x, y);
      const tpi = BANDS.map((b) => {
        let sum = 0;
        let n = 0;
        for (let dy = -b; dy <= b; dy++) for (let dx = -b; dx <= b; dx++) if (dx * dx + dy * dy <= b * b) { sum += at(x + dx, y + dy); n++; }
        return e - sum / n;
      });
      out.push({ x, y, standing: tpi.reduce((a, b) => a + b, 0) / tpi.length });
    }
  }
  return out.sort((a, b) => b.standing - a.standing);
}

interface Projected { x: number; y: number; visible: boolean }
const project = (page: Page, cell: Point): Promise<Projected | null> => h<Projected | null>(page, "bridge.projectCell", { x: cell.x, y: cell.y });
const simFrame = (page: Page) => {
  const f = page.frames().find((x) => x.url().includes("/sim/wildfire-model/index.html"));
  if (!f) throw new Error("simulation frame not found");
  return f;
};
const simModel = (page: Page): Promise<{ started: boolean; running: boolean; sparks: number; remaining: number; time: number; burned: number }> =>
  simFrame(page).evaluate(() => {
    const s = (window as any).sim;
    // Cells burning or burnt (FireState: Unburnt 0, Burning 1, Burnt 2).
    const burned = ((s.cells ?? []) as { fireState: number }[]).filter((c) => c.fireState !== 0).length;
    return { started: !!s.simulationStarted, running: !!s.simulationRunning, sparks: s.sparks.length, remaining: s.remainingSparks, time: Number(s.time), burned };
  });
async function under(page: Page, p: Point): Promise<{ page: string; sim: string }> {
  const onPage = await page.evaluate(([x, y]) => {
    const e = document.elementFromPoint(x!, y!) as HTMLElement | null;
    return e ? `${e.tagName}${e.dataset?.testid ? `[${e.dataset.testid}]` : ""}` : "none";
  }, [p.x, p.y]);
  const box = (await page.locator(SIM).boundingBox())!;
  const inSim = await simFrame(page).evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.tagName ?? "none", [p.x - box.x, p.y - box.y]);
  return { page: onPage, sim: inSim };
}
async function steadyPoint(page: Page, cell: Point): Promise<Projected | null> {
  let prev = await project(page, cell);
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(300);
    const cur = await project(page, cell);
    if (prev && cur && Math.hypot(cur.x - prev.x, cur.y - prev.y) < 0.5) return cur;
    prev = cur;
  }
  throw new Error(`the camera did not settle over cell ${cell.x},${cell.y}`);
}

// One spark on a visible, uncovered candidate cell of `zone`, placed as a
// student places it (page-change.spec.ts's placeSpark).
async function placeSpark(page: Page, sim: FrameLocator, zone: number, label: string): Promise<Point> {
  const button = sim.locator('[data-testid="spark-button"]');
  const cells = candidates(await cellState(page), zone);
  for (const target of cells.slice(0, 40)) {
    for (let tries = 1; tries <= 4; tries++) {
      const before = await simModel(page);
      expect(before.started, "no run is open while sparks are placed").toBe(false);
      expect(before.remaining, "the simulation can take another spark").toBeGreaterThan(0);
      if (!(await button.isDisabled())) {
        await button.click();
        await expect(button).toBeDisabled();
      } else {
        await expect.poll(async () => (await button.isDisabled()) && !(await simModel(page)).started).toBe(true);
      }
      const at = await steadyPoint(page, target);
      if (!at?.visible) break;
      const what = await under(page, at);
      if (what.sim !== "CANVAS" || !what.page.startsWith("IFRAME")) break;
      await page.mouse.click(at.x, at.y);
      try {
        await expect.poll(async () => (await simModel(page)).sparks, { timeout: 15_000 }).toBe(before.sparks + 1);
        const spark = (await cellState(page)).sparks.at(-1)!;
        notes[`${label}.spark`] = { target, landed: spark, tries };
        return spark;
      } catch {
        notes[`${label}.misses`] = [...((notes[`${label}.misses`] as unknown[]) ?? []), { target, tries }];
      }
    }
  }
  throw new Error(`${label}: no spark could be placed in zone ${zone}`);
}

const ends = async (page: Page): Promise<number> => (await h<any[]>(page, "events")).filter((e) => e.name === "SimulationEnded").length;
async function waitForEnd(page: Page, before: number): Promise<void> {
  await expect.poll(() => ends(page), { timeout: RUN_LIMIT_MS, intervals: [2000] }).toBeGreaterThan(before);
  const ended = (await h<any[]>(page, "events")).filter((e) => e.name === "SimulationEnded").at(-1);
  expect(ended.data.reason).toBe("ByItself");
}

// The simulation is loaded, the bridge is ready and the terrain is in the model.
async function simReady(page: Page, sim: FrameLocator, installs: number): Promise<void> {
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 600_000 });
  await expect.poll(async () => (await probe(page)).installs, { timeout: 120_000 }).toBe(installs);
  await expect.poll(async () => !!(await cellState(page))?.grid, { timeout: 120_000 }).toBe(true);
  // Let the terrain's textures arrive and the camera settle before the first picture.
  await page.waitForTimeout(3000);
}

// If a statement is waiting on the card (it blocks the page change), answer it
// Wonder as page-change.spec.ts does; then the engine's question if shown.
async function clearCard(page: Page): Promise<void> {
  if ((await status(page)).blocked === "statement-open") {
    const card = page.getByTestId("statement-card");
    await expect(card).toBeVisible();
    const posed = (await h<any[]>(page, "record")).filter((e) => e.kind === "statement" && e.response === null).at(-1);
    notes.statementPosed = posed ? [posed.statementId, posed.seq] : null;
    expect(WILDFIRE_STATEMENTS.some((r) => r.id === posed?.statementId)).toBe(true);
    await page.getByTestId("statement-wonder").click();
    await card.getByRole("textbox", { name: "If I", exact: true }).fill("put the spark at the edge of the zone");
    await card.getByRole("textbox", { name: "then", exact: true }).fill("the fire");
    await card.getByRole("textbox", { name: "will", exact: true }).fill("spread the same way");
    await card.getByRole("textbox", { name: "because", exact: true }).fill("the grass is the same everywhere in the zone");
    await page.getByTestId("statement-save-prediction").click();
    await expect(page.getByTestId("statement-status")).toHaveText("Saved. You can answer again.");
  }
  const option = page.getByTestId("engine-card-option-find-out");
  if (await option.isVisible()) await option.click();
}

test.afterAll(() => {
  const dir = process.env.HAZBOT_V0_SHOTS;
  for (const s of shots) {
    if (!s.jpeg) continue;
    const target = dir ?? test.info().outputDir;
    mkdirSync(target, { recursive: true });
    s.file = `${s.name}.jpg`;
    writeFileSync(join(target, s.file), Buffer.from(s.jpeg.slice(s.jpeg.indexOf(",") + 1), "base64"));
    delete s.jpeg;
  }
  const busy = shots.filter((s) => s.scenario === 4);
  console.log(`V0-BUSY blank ${busy.filter((s) => s.blank < 0.01).length} of ${busy.length}`);
  console.log(`V0-SHOTS ${JSON.stringify(shots)}`);
  console.log(`V0-NOTES ${JSON.stringify(notes)}`);
});

test("V0 probe: the wildfire canvas captured from our page, A2P3 (engine=causal) then A2P4", async ({ page }) => {
  test.setTimeout(2 * RUN_LIMIT_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.addInitScript(installProbe, { width: WIDTH, quality: QUALITY });

  // ---- boot A2P3
  await page.goto("/?page=a2p3&engine=causal", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.engine && !!(window as any).__hazbot?.pageChange, undefined, { timeout: 600_000 });
  const sim = page.frameLocator(SIM);
  await simReady(page, sim, 1);
  await h(page, "hazbotReady");
  expect(await h<any>(page, "engine.status")).toMatchObject({ page: "a2p3", active: true });
  notes.handshakeA2P3 = await probe(page);

  // ---- scenario 1: before Start
  await shoot(page, "s1-a2p3-before-start", 1);

  // ---- scenario 1: paused mid-run
  await placeSpark(page, sim, 0, "a2p3.zone0");
  await placeSpark(page, sim, 1, "a2p3.zone1");
  const endsBefore = await ends(page);
  const start = sim.locator('[data-testid="start-button"]');
  await start.click();
  await page.mouse.move(640, 780);
  await expect.poll(async () => (await simModel(page)).running, { timeout: 120_000 }).toBe(true);
  // Pause once a burn is visible: at least 60 cells burning or burnt.
  await expect.poll(async () => (await simModel(page)).burned, { timeout: 300_000, intervals: [200] }).toBeGreaterThanOrEqual(60);
  await expect(start).toContainText("Pause");
  await start.click();
  await page.mouse.move(640, 780);
  await expect.poll(async () => (await simModel(page)).running, { timeout: 30_000 }).toBe(false);
  notes.pausedAt = await simModel(page);
  await page.waitForTimeout(1000);
  await shoot(page, "s1-a2p3-paused", 1);

  // ---- scenario 5: outside a frame callback (same paused state)
  await shoot(page, "s5-a2p3-paused-outside-frame", 5, false);

  // ---- scenario 4: resume; ten captures with the main thread busy 2 s each
  await start.click();
  await page.mouse.move(640, 780);
  await expect.poll(async () => (await simModel(page)).running, { timeout: 30_000 }).toBe(true);
  for (let i = 0; i < 10; i++) {
    const running = (await simModel(page)).running;
    // Even i: the callback is requested, then the thread is held 2 s before the frame.
    // Odd i: the thread is held 2 s, then the callback is requested in the same task.
    const s = await shoot(page, `s4-busy-${String(i).padStart(2, "0")}`, 4, true, 2000, i % 2 === 1);
    (s as any).running = running;
    console.log(`V0-BUSY-STATE ${s.name} running=${running} after=${JSON.stringify(await simModel(page))}`);
    if (i > 0 && s.blank >= 0.01) delete s.jpeg; // on disk: the first busy picture and any blank one
  }

  // ---- scenario 1: after the run ends by itself
  await waitForEnd(page, endsBefore);
  await page.waitForTimeout(1000);
  await shoot(page, "s1-a2p3-ended", 1);

  // ---- scenario 2: after the simulation's own Reload (top bar)
  const beforeReload = await probe(page);
  await sim.locator('[data-testid="reload"]').click();
  await expect.poll(async () => (await probe(page)).hellos, { timeout: 600_000 }).toBeGreaterThanOrEqual(beforeReload.hellos + 1);
  await simReady(page, sim, beforeReload.installs + 1);
  notes.handshakeAfterReload = await probe(page);
  await shoot(page, "s2-a2p3-after-reload", 2);

  // ---- scenario 3: Next page (A2P3 -> A2P4), the same iframe gets a new src
  await clearCard(page);
  await expect(nextButton(page)).toBeEnabled({ timeout: 120_000 });
  const beforeChange = await probe(page);
  await nextButton(page).click();
  await expect.poll(async () => (await probe(page)).hellos, { timeout: 600_000 }).toBeGreaterThanOrEqual(beforeChange.hellos + 1);
  await expect.poll(() => page.locator(SIM).getAttribute("src"), { timeout: 60_000 }).toContain("plainsTwoZone");
  await simReady(page, sim, beforeChange.installs + 1);
  notes.handshakeAfterPageChange = await probe(page);
  expect(await status(page)).toMatchObject({ page: "a2p4" });
  await shoot(page, "s3-a2p4-before-start", 3);

  await placeSpark(page, sim, 0, "a2p4.zone0");
  await placeSpark(page, sim, 1, "a2p4.zone1");
  const endsA2P4 = await ends(page);
  await start.click();
  await page.mouse.move(640, 780);
  await waitForEnd(page, endsA2P4);
  await page.waitForTimeout(1000);
  await shoot(page, "s3-a2p4-ended", 3);

  // Hellos: two per load, one registration per document (idempotent).
  notes.handshakeEnd = await probe(page);
  const end = await probe(page);
  // One registration per document, however many `hello`s each document sent.
  expect(end.installs).toBe(3);
  expect(end.hellos).toBeGreaterThanOrEqual(end.installs);
  const hostHellos = (await h<any[]>(page, "messages")).filter((m) => m.direction === "in" && m.type === "hello").length;
  notes.hostHellos = hostHellos;
  console.log(`V0-HELLOS ours=${end.hellos} host=${hostHellos} registrations=${end.installs}`);
  notes.pageErrors = errors;

  // The bar for scenarios 1-3: non-blank and at most 60 KB, each.
  for (const s of shots.filter((x) => x.scenario <= 3)) {
    expect.soft(s.blank, `${s.name}: blank fraction`).toBeGreaterThanOrEqual(0.01);
    expect.soft(s.bytes, `${s.name}: bytes`).toBeLessThanOrEqual(MAX_BYTES);
    expect.soft(s.width, `${s.name}: width`).toBe(WIDTH);
  }
});
