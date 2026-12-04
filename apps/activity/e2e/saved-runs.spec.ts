// Plan 005, unit V2: save a run or a paused moment, the shelf and its cards,
// on A2P3 then A2P4 with `engine=causal` (B7), against the REAL content store
// (the browser's IndexedDB) and the real capture (V0's method, through the
// bridge). One student session, in order:
//
//  1. Idle before any run: no save control; the shelf says it is empty. No
//     text input of ours anywhere.
//  2. Run 1: Start; while running "Save this run" is offered and "Save this
//     moment" is not. Pause once a burn shows: save the moment. Its card is a
//     moment whose graph ends at the pause.
//  3. Run 1 ends by itself. The page control's status line says the run can
//     no longer be saved once the student moves on (B5), and the control is
//     enabled. Restart, open Setup, change a zone: the run can still be saved
//     (amendment 74); saved, its card shows the picture taken when it ended
//     (non-blank, at most 60 KB), the setup from the run's own entries and the
//     burned acres. The status line is empty again. Layout and screenshots
//     (two cards).
//  4. Run 2: Start. Run 1 can no longer be saved (the window is run 2's) and
//     the record still holds run 1's events. Save run 2 while running, then
//     Restart: its card says it stopped early.
//  5. Run 3: Start, save while running, reload the browser page before it
//     ends: every card is still there with its picture (read back from
//     IndexedDB); run 3's card says stopped early and has no end state.
//  6. Remove the moment: it leaves the shelf; the record has `saved` then
//     `unsaved`; its content is still in IndexedDB.
//  7. A failed write: Clear All (closes run 3 in the record), run 4 started,
//     and every IndexedDB transaction made to abort as it writes (injected at
//     the browser's own `IDBObjectStore.prototype.put`, so the real store's
//     real transaction fails). "Save this run": the student is told it was
//     not saved; no entry, no card, no piece. Restored; Restart.
//  8. Next page (after any waiting statement is answered, as
//     page-change.spec.ts does): the status line says the unsaved run 4
//     cannot be saved after the change; the change happens; on A2P4 nothing
//     is offered (the window closed at the page change), and every card is
//     still there, labelled with the page its run happened on (A2P3). Run 5
//     on A2P4, saved while running: its card says A2P4.
// Layout, asserted at 3 and 8: the panel and its controls do not intersect
// the simulation's frame, Hazbot's home, the thinking region (and so none of
// its controls), the "Next page" control or "Back to my view" (shown by a
// `view` dispatched through the debug handle, then pressed away).
//
// V2_SHOTS=<dir> writes the screenshots there (V2 used docs/completion/V2-shots);
// otherwise they go to the test's output directory.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { FrameLocator, Page } from "@playwright/test";
import { WILDFIRE_STATEMENTS } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

interface Point { x: number; y: number }
interface Rect { x: number; y: number; width: number; height: number }
interface CellState {
  grid: { gridWidth: number; gridHeight: number };
  zoneIndex: number[];
  elevation: number[];
  sparks: Point[];
}
const SIM = '[data-testid="sim-frame"]';
const RUN_LIMIT_MS = 40 * 60_000;
const BANDS = [3, 8, 15];
const MAX_BYTES = 60 * 1024;
const UNSAVED_LINE = "Once you go to the next page, this run can no longer be saved.";
const W = {
  empty: "Nothing saved yet.",
  saved: "Saved.",
  notSavedRun: "This run was not saved. The browser could not store it.",
  noEndState: "No end state was kept.",
};
const notes: Record<string, unknown> = {};

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const cellState = (page: Page): Promise<CellState> => h<CellState>(page, "bridge.readCellState");
const pcStatus = (page: Page): Promise<any> => h<any>(page, "pageChange.status");
const srStatus = (page: Page): Promise<any> => h<any>(page, "savedRuns.status");
const nextButton = (page: Page) => page.getByRole("button", { name: "Next page" });
const saveRun = (page: Page) => page.getByTestId("saved-runs-save-run");
const saveMoment = (page: Page) => page.getByTestId("saved-runs-save-moment");
const cards = (page: Page) => page.getByTestId("saved-card");
const card = (page: Page, item: string) => page.locator(`[data-testid="saved-card"][data-item="${item}"]`);
const shelfItems = async (page: Page): Promise<string[]> => cards(page).evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.item!));
const lastEvent = async (page: Page, name: string): Promise<any> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name).at(-1);

// What IndexedDB holds for this simulation, read directly (not through our store).
const idbPieces = (page: Page): Promise<{ item: string; piece: string; size: number }[]> =>
  page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open("hazbot.content.v1");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          if (!db.objectStoreNames.contains("pieces")) {
            db.close();
            resolve([]);
            return;
          }
          const all = db.transaction("pieces", "readonly").objectStore("pieces").getAll();
          all.onsuccess = () => {
            resolve(all.result.map((x: any) => ({ item: x.content, piece: x.piece, size: typeof x.value === "string" ? x.value.length : JSON.stringify(x.value).length })));
            db.close();
          };
          all.onerror = () => reject(all.error);
        };
      }),
  );

// A picture as the page decodes it: V0's blank measure and its bytes.
const measure = (page: Page, src: string): Promise<{ width: number; height: number; differing: number; bytes: number }> =>
  page.evaluate(async (s) => {
    const img = new Image();
    img.src = s;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext("2d", { willReadFrequently: true })!;
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] !== d[0] || d[i + 1] !== d[1] || d[i + 2] !== d[2]) n++;
    const b64 = s.slice(s.indexOf(",") + 1);
    return { width: c.width, height: c.height, differing: n / (d.length / 4), bytes: Math.floor((b64.length * 3) / 4) - (b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0) };
  }, src);
async function cardPicture(page: Page, item: string): Promise<string> {
  const src = await card(page, item).getByTestId("saved-card-picture").getAttribute("src");
  expect(src, `${item}: a picture`).toMatch(/^data:image\/jpeg;base64,/);
  return src!;
}
async function expectGoodPicture(page: Page, item: string, label: string): Promise<string> {
  const src = await cardPicture(page, item);
  const m = await measure(page, src);
  notes[`${label}.picture`] = m;
  expect(m.width, `${label}: 480 px wide`).toBe(480);
  expect(m.differing, `${label}: not blank`).toBeGreaterThanOrEqual(0.01);
  expect(m.bytes, `${label}: at most 60 KB`).toBeLessThanOrEqual(MAX_BYTES);
  return src;
}

// No text input of ours: every text field on the page is inside the thinking
// region (the thinking box and the statement card's frame).
const strayTextInputs = (page: Page): Promise<string[]> =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('textarea, input:not([type]), input[type="text"], input[type="search"], [contenteditable=""], [contenteditable="true"]')]
      .filter((e) => !e.closest('[data-testid="thinking-region"]'))
      .map((e) => e.outerHTML.slice(0, 80)),
  );

// ---- layout --------------------------------------------------------------------------------------
const meets = (a: Rect, b: Rect): boolean => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const clip = (a: Rect, b: Rect): Rect | null => {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const r = Math.min(a.x + a.width, b.x + b.width);
  const btm = Math.min(a.y + a.height, b.y + b.height);
  return r > x && btm > y ? { x, y, width: r - x, height: btm - y } : null;
};
async function checkLayout(page: Page, label: string): Promise<void> {
  const r = await page.evaluate(() => {
    const box = (sel: string) => {
      const e = document.querySelector(sel);
      if (!e) return null;
      const b = e.getBoundingClientRect();
      return { x: b.left, y: b.top, width: b.width, height: b.height };
    };
    const all = (sel: string) =>
      [...document.querySelectorAll(sel)]
        .filter((e) => (e as HTMLElement).offsetParent !== null)
        .map((e) => {
          const b = e.getBoundingClientRect();
          return { x: b.left, y: b.top, width: b.width, height: b.height };
        });
    return {
      sim: (window as any).__hazbot.rectOf("sim"),
      frame: box('[data-testid="sim-frame"]'),
      home: (window as any).__hazbot.rectOf("home"),
      thinking: (window as any).__hazbot.rectOf("thinking"),
      thinkingControls: all('[data-testid="thinking-region"] textarea, [data-testid="thinking-region"] select, [data-testid="thinking-region"] button, [data-testid="thinking-region"] summary, [data-testid="thinking-region"] input'),
      next: box('[data-testid="page-change"]'),
      restore: box('[data-testid="restore-view"]'),
      panel: box('[data-testid="saved-runs"]'),
      inside: all('[data-testid="saved-runs"] button, [data-testid="saved-runs"] summary, [data-testid="saved-runs"] img, [data-testid="saved-card"]'),
      viewport: { width: innerWidth, height: innerHeight },
    };
  });
  notes[`${label}.layout`] = { panel: r.panel, sim: r.sim, home: r.home, thinking: r.thinking, next: r.next, restore: r.restore, cards: r.inside.length };
  expect(r.panel, `${label}: the panel is on the page`).not.toBeNull();
  const panel = r.panel as Rect;
  // What is visible of each of our elements: clipped to the panel (it scrolls).
  const ours = [panel, ...r.inside.map((x: Rect) => clip(x, panel)).filter((x: Rect | null): x is Rect => x !== null)];
  const others: [string, Rect | null][] = [
    ["the simulation's frame", r.sim],
    ["the iframe", r.frame],
    ["Hazbot's home", r.home],
    ["the thinking region", r.thinking],
    // What is visible of each thinking control: clipped to the region, which scrolls.
    ...r.thinkingControls.map((c: Rect, i: number): [string, Rect | null] => [`thinking control ${i} (visible part)`, clip(c, r.thinking as Rect)]),
    ["Next page", r.next],
    ["Back to my view", r.restore],
  ];
  for (const [i, o] of ours.entries()) for (const [name, b] of others) if (b) expect(meets(o, b), `${label}: our element ${i} ${JSON.stringify(o)} and ${name} ${JSON.stringify(b)}`).toBe(false);
  // Inside the viewport, in our column (left of the simulation).
  expect(panel.x).toBeGreaterThanOrEqual(0);
  expect(panel.y).toBeGreaterThanOrEqual(0);
  expect(panel.x + panel.width).toBeLessThanOrEqual((r.sim as Rect).x);
  expect(panel.y + panel.height).toBeLessThanOrEqual(r.viewport.height);
  // The thinking box's metric is unchanged (thinking.spec.ts).
  expect((r.sim as Rect).width).toBeGreaterThanOrEqual(0.7 * 1280);
  expect((r.sim as Rect).height).toBeGreaterThanOrEqual(0.7 * 800);
}

// ---- driving the simulation as a student (page-change.spec.ts's helpers) ----------------------
function candidates(s: CellState, zone: number): Point[] {
  const { gridWidth: Wd, gridHeight: Ht } = s.grid;
  const at = (x: number, y: number) => s.elevation[y * Wd + x]!;
  const R = Math.max(...BANDS);
  const out: (Point & { standing: number })[] = [];
  for (let y = R + 1; y < Ht - R - 1; y += 2) {
    for (let x = R + 1; x < Wd - R - 1; x += 2) {
      let inside = true;
      for (let dy = -4; dy <= 4 && inside; dy++) for (let dx = -4; dx <= 4 && inside; dx++) inside = s.zoneIndex[(y + dy) * Wd + x + dx] === zone;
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
const simModel = (page: Page): Promise<{ started: boolean; running: boolean; sparks: number; remaining: number; burned: number }> =>
  simFrame(page).evaluate(() => {
    const s = (window as any).sim;
    const burned = ((s.cells ?? []) as { fireState: number }[]).filter((c) => c.fireState !== 0).length;
    return { started: !!s.simulationStarted, running: !!s.simulationRunning, sparks: s.sparks.length, remaining: s.remainingSparks, burned };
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
async function placeSpark(page: Page, sim: FrameLocator, zone: number, label: string): Promise<void> {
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
        notes[`${label}.tries`] = tries;
        return;
      } catch {
        notes[`${label}.misses`] = ((notes[`${label}.misses`] as number) ?? 0) + 1;
      }
    }
  }
  throw new Error(`${label}: no spark could be placed in zone ${zone}`);
}
async function sparksIfNone(page: Page, sim: FrameLocator, label: string): Promise<void> {
  if ((await simModel(page)).sparks > 0) return;
  await placeSpark(page, sim, 0, `${label}.zone0`);
  await placeSpark(page, sim, 1, `${label}.zone1`);
}
const ends = async (page: Page): Promise<number> => (await h<any[]>(page, "events")).filter((e) => e.name === "SimulationEnded").length;
async function start(page: Page, sim: FrameLocator): Promise<any> {
  const before = (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").length;
  await sim.locator('[data-testid="start-button"]').click();
  await page.mouse.move(640, 780);
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").length, { timeout: 60_000 }).toBe(before + 1);
  return lastEvent(page, "SimulationStarted");
}
async function restart(page: Page, sim: FrameLocator): Promise<void> {
  const before = (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationRestarted").length;
  await sim.locator('[data-testid="restart-button"]').click();
  await page.mouse.move(640, 780);
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationRestarted").length, { timeout: 60_000 }).toBe(before + 1);
}
// Setup, as a student: zone 2 to Medium Drought, then OK (m2.spec.ts's steps, without the wind).
async function changeAZone(page: Page, sim: FrameLocator): Promise<void> {
  await sim.locator('[data-testid="terrain-button"]').click();
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toHaveCount(1);
  await sim.locator('[data-testid="zone-option"]').nth(1).locator("xpath=..").click();
  await expect(sim.locator('[data-testid="zone-option"]').nth(1)).toBeChecked();
  await sim.locator('[data-testid="terrain-panel-container"]').getByText("Medium Drought", { exact: true }).click();
  await sim.locator('[data-testid="terrain-next"]').click();
  await expect(sim.locator('[data-testid="terrain-wind"]')).toHaveCount(1);
  await sim.locator('[data-testid="terrain-panel-container"]').getByText("OK!", { exact: true }).click();
  await expect(sim.locator('[data-testid="terrain-panel-container"]')).toHaveCount(0);
  notes.zonesAfterSetup = await simFrame(page).evaluate(() => (window as any).sim.zones.map((z: any) => z.droughtLevel));
}
// A statement waiting on the card blocks the page change: answer it Wonder (page-change.spec.ts).
async function clearCard(page: Page): Promise<void> {
  if ((await pcStatus(page)).blocked === "statement-open") {
    const c = page.getByTestId("statement-card");
    await expect(c).toBeVisible();
    const posed = (await record(page)).filter((e) => e.kind === "statement" && e.response === null).at(-1);
    notes.statementPosed = posed ? [posed.statementId, posed.seq] : null;
    expect(WILDFIRE_STATEMENTS.some((r) => r.id === posed?.statementId)).toBe(true);
    await page.getByTestId("statement-wonder").click();
    await c.getByRole("textbox", { name: "If I", exact: true }).fill("put the spark at the edge of the zone");
    await c.getByRole("textbox", { name: "then", exact: true }).fill("the fire");
    await c.getByRole("textbox", { name: "will", exact: true }).fill("spread the same way");
    await c.getByRole("textbox", { name: "because", exact: true }).fill("the grass is the same everywhere in the zone");
    await page.getByTestId("statement-save-prediction").click();
    await expect(page.getByTestId("statement-status")).toHaveText("Saved. You can answer again.");
  }
  const option = page.getByTestId("engine-card-option-find-out");
  if (await option.isVisible()) await option.click();
}
async function boot(page: Page, url: string): Promise<FrameLocator> {
  await page.goto(url, { waitUntil: "commit" });
  return ready(page);
}
async function ready(page: Page): Promise<FrameLocator> {
  await page.waitForFunction(() => !!(window as any).__hazbot?.savedRuns && !!(window as any).__hazbot?.pageChange && !!(window as any).__hazbot?.engine, undefined, { timeout: 600_000 });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 600_000 });
  await expect.poll(async () => !!(await cellState(page))?.grid, { timeout: 120_000 }).toBe(true);
  await h(page, "hazbotReady");
  // Let the terrain's textures arrive and the camera settle before any picture.
  await page.waitForTimeout(3000);
  return sim;
}
async function shot(page: Page, name: string): Promise<void> {
  const dir = process.env.V2_SHOTS ?? test.info().outputDir;
  mkdirSync(dir, { recursive: true });
  await page.mouse.move(640, 790);
  await page.screenshot({ path: join(dir, `${name}.jpg`), type: "jpeg", quality: 70, timeout: 180_000 });
}
// The status line, once any statement the engine has posed meanwhile is
// answered (its refusal line wins over ours, and the engine poses at its own
// times): exactly `text`.
async function expectWhy(page: Page, text: string): Promise<void> {
  await expect
    .poll(async () => {
      await clearCard(page);
      return page.getByTestId("page-change-why").textContent();
    }, { timeout: 30_000 })
    .toBe(text);
}
async function expectSaved(page: Page): Promise<void> {
  await expect(page.getByTestId("saved-runs-status")).toHaveText(W.saved, { timeout: 30_000 });
}

test.afterAll(() => {
  console.log(`V2-NOTES ${JSON.stringify(notes)}`);
});

test("without engine=causal nothing of saved runs exists", async ({ page }) => {
  test.setTimeout(1_500_000);
  await page.goto("/?page=a2p3", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.bridge, undefined, { timeout: 600_000 });
  await expect(page.frameLocator(SIM).locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  expect(await page.locator('[data-testid="saved-runs"], [data-testid^="saved-runs-"], [data-testid="saved-card"]').count()).toBe(0);
  expect(await page.evaluate(() => (window as any).__hazbot.savedRuns)).toBeUndefined();
});

test("save a moment and a finished run, the shelf through Restart, Start, reload, a failed write and a page change", async ({ page }) => {
  test.setTimeout(2 * RUN_LIMIT_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  let sim = await boot(page, "/?page=a2p3&engine=causal");

  // ---- 1. idle before any run
  await expect(page.getByTestId("saved-runs")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Saved runs" })).toBeVisible();
  await expect(saveRun(page)).toBeHidden();
  await expect(saveMoment(page)).toBeHidden();
  await expect(page.getByTestId("saved-runs-empty")).toHaveText(W.empty);
  expect(await cards(page).count()).toBe(0);
  expect(await strayTextInputs(page)).toEqual([]);
  expect((await srStatus(page)).offer).toEqual({ run: null, moment: null });

  // ---- 2. run 1: running, then paused: the moment
  await placeSpark(page, sim, 0, "run1.zone0");
  await placeSpark(page, sim, 1, "run1.zone1");
  const endsBefore = await ends(page);
  const run1 = await start(page, sim);
  await expect(saveRun(page)).toBeVisible();
  await expect(saveMoment(page)).toBeHidden();
  await expect.poll(async () => (await simModel(page)).burned, { timeout: 300_000, intervals: [200] }).toBeGreaterThanOrEqual(60);
  const startButton = sim.locator('[data-testid="start-button"]');
  await expect(startButton).toContainText("Pause");
  await startButton.click();
  await page.mouse.move(640, 780);
  await expect.poll(async () => (await lastEvent(page, "SimulationStopped"))?.seq ?? 0, { timeout: 60_000 }).toBeGreaterThan(run1.seq);
  const stop = await lastEvent(page, "SimulationStopped");
  await expect(saveMoment(page)).toBeVisible();
  await expect.poll(async () => (await srStatus(page)).heldMoment, { timeout: 30_000 }).toEqual({ pausedSeq: stop.seq, picture: true });
  await saveMoment(page).click();
  await expectSaved(page);
  const sessionId = (await record(page)).filter((e) => e.kind === "session" && e.seq < run1.seq).at(-1).sessionId as string;
  const momentItem = `moment:${sessionId}:${run1.seq}:${stop.seq}`;
  const momentEntry = (await record(page)).find((e) => e.kind === "saved" && e.itemKind === "moment");
  expect(momentEntry).toMatchObject({ item: momentItem, startedSeq: run1.seq, pausedSeq: stop.seq, page: "a2p3", pieces: ["picture", "replay"], reproducible: true, assistance: "unaided", supportSeq: null });
  await expect(card(page, momentItem)).toHaveAttribute("data-status", "moment");
  await expect(card(page, momentItem).getByTestId("saved-card-kind")).toHaveText("Moment");
  await expectGoodPicture(page, momentItem, "moment");
  const stopOutcome = stop.data.outcome;
  const momentEnd = Number(await card(page, momentItem).getAttribute("data-graph-end"));
  notes.momentGraph = { end: momentEnd, rates: stopOutcome.zones[0].burnRates.length, hours: stopOutcome.durationHours };
  // The moment's graph ends at the pause: its last hour is the pause's logged hours.
  expect(momentEnd).toBe(Math.max(...stopOutcome.zones.map((z: any) => z.burnRates.length)));
  expect(momentEnd).toBeLessThanOrEqual(Math.ceil(stopOutcome.durationHours) + 1);
  await expect(saveMoment(page)).toBeHidden();

  // ---- 3. run 1 ends by itself; the status line (B5); Restart, Setup; still saveable
  await startButton.click();
  await page.mouse.move(640, 780);
  await expect.poll(() => ends(page), { timeout: RUN_LIMIT_MS, intervals: [2000] }).toBeGreaterThan(endsBefore);
  const end1 = await lastEvent(page, "SimulationEnded");
  expect(end1.data.reason).toBe("ByItself");
  await expect.poll(async () => (await srStatus(page)).held, { timeout: 30_000 }).toMatchObject({ startedSeq: run1.seq, picture: true });
  await clearCard(page);
  await expect(nextButton(page)).toBeEnabled({ timeout: 60_000 });
  await expectWhy(page, UNSAVED_LINE);
  expect((await pcStatus(page)).blocked).toBeNull();
  const endPicture = await h<string>(page, "savedRuns.heldPicture");
  await restart(page, sim);
  await changeAZone(page, sim);
  await expect(saveRun(page)).toBeVisible();
  expect((await srStatus(page)).offer.run.startedSeq).toBe(run1.seq);
  await expectWhy(page, UNSAVED_LINE);
  await saveRun(page).click();
  await expectSaved(page);
  const run1Item = `run:${sessionId}:${run1.seq}`;
  const run1Entry = (await record(page)).find((e) => e.kind === "saved" && e.item === run1Item);
  notes.run1Entry = run1Entry;
  expect(run1Entry).toMatchObject({ itemKind: "run", startedSeq: run1.seq, pausedSeq: null, page: "a2p3", reproducible: true });
  expect(run1Entry.pieces[0]).toBe("picture");
  // Its card: the picture taken when it ended, the setup from its own start entry, the burned acres.
  await expect(card(page, run1Item)).toHaveAttribute("data-status", "finished");
  await expect(card(page, run1Item).getByTestId("saved-card-kind")).toHaveText("Finished run");
  expect(await expectGoodPicture(page, run1Item, "run1")).toBe(endPicture);
  await card(page, run1Item).locator("summary").click();
  const zones = run1.data.zones.map((z: any, i: number) => `Zone ${i + 1}: ${z.terrainType}, ${z.vegetation}, ${z.droughtLevel}`);
  const wind = run1.data.wind?.speed ?? run1.data.windSpeed ?? 0;
  await expect(card(page, run1Item).getByTestId("saved-card-setup")).toHaveText(`${zones.join("")}Wind ${wind} mph`);
  const acres = Math.round(end1.data.outcome.zones.reduce((s: number, z: any) => s + z.burnedAcres, 0)).toLocaleString("en-US");
  await expect(card(page, run1Item).getByTestId("saved-card-burned")).toHaveText(`Burned ${acres} acres`);
  await expect(card(page, run1Item).getByTestId("saved-card-title")).toHaveText("Run 1");
  await expect(card(page, run1Item).getByTestId("saved-card-page")).toHaveText("Activity 2, page 3");
  // Saved: the unsaved-run line goes. (A statement the engine poses meanwhile
  // refuses the control and its line wins; it is answered first, as in 3.)
  await expectWhy(page, "");
  expect(await shelfItems(page)).toEqual([run1Item, momentItem]);
  // Layout with two cards, with "Back to my view" on the page.
  const view = await h<any>(page, "dispatch", { source: "script", action: { type: "view", region: { name: "zone", index: 0 } } });
  notes.view = view.accepted?.ok;
  await expect(page.getByRole("button", { name: "Back to my view" })).toBeVisible({ timeout: 60_000 });
  await checkLayout(page, "twoCards");
  await shot(page, "two-cards-run-open");
  await card(page, run1Item).locator("summary").click();
  await shot(page, "two-cards");
  await card(page, momentItem).locator("summary").click();
  await shot(page, "two-cards-moment-open");
  await card(page, momentItem).locator("summary").click();
  await page.getByRole("button", { name: "Back to my view" }).click();
  await expect(page.getByRole("button", { name: "Back to my view" })).toHaveCount(0, { timeout: 60_000 });

  // ---- 4. run 2: the window moves; save while running; Restart: stopped early
  await sparksIfNone(page, sim, "run2");
  const run2 = await start(page, sim);
  expect((await srStatus(page)).offer.run.startedSeq).toBe(run2.seq);
  expect((await srStatus(page)).unsavedEndedRun).toBe(false);
  const rec4 = await record(page);
  expect(rec4.some((e) => e.seq === run1.seq) && rec4.some((e) => e.seq === end1.seq)).toBe(true);
  await saveRun(page).click();
  await expectSaved(page);
  const run2Item = `run:${sessionId}:${run2.seq}`;
  await expect(card(page, run2Item)).toHaveAttribute("data-status", "running");
  await expectGoodPicture(page, run2Item, "run2");
  await restart(page, sim);
  await expect(card(page, run2Item)).toHaveAttribute("data-status", "stopped-early");
  await expect(card(page, run2Item).getByTestId("saved-card-kind")).toHaveText("Stopped early");
  await card(page, run2Item).locator("summary").click();
  await expect(card(page, run2Item).getByTestId("saved-card-burned")).toHaveText(/^Burned [\d,]+ acres before it stopped$/);
  await card(page, run2Item).locator("summary").click();
  notes.run2HasState = await card(page, run2Item).getAttribute("data-has-state");

  // ---- 5. run 3: save while running, reload the browser page before it ends
  await sparksIfNone(page, sim, "run3");
  const run3 = await start(page, sim);
  await saveRun(page).click();
  await expectSaved(page);
  const run3Item = `run:${sessionId}:${run3.seq}`;
  await expect(card(page, run3Item)).toHaveAttribute("data-status", "running");
  const before = { items: await shelfItems(page), pictures: {} as Record<string, string> };
  for (const item of before.items) before.pictures[item] = await cardPicture(page, item);
  await page.reload({ waitUntil: "commit" });
  sim = await ready(page);
  await expect(cards(page)).toHaveCount(4);
  expect(await shelfItems(page)).toEqual(before.items);
  for (const item of before.items) {
    await expect(card(page, item).getByTestId("saved-card-picture")).toHaveCount(1, { timeout: 30_000 });
    expect(await cardPicture(page, item), `${item}: the same picture after the reload`).toBe(before.pictures[item]);
    await expectGoodPicture(page, item, `afterReload.${item.split(":").at(-1)}`);
  }
  await expect(card(page, run3Item)).toHaveAttribute("data-status", "stopped-early");
  await expect(card(page, run3Item)).toHaveAttribute("data-has-state", "false");
  await card(page, run3Item).locator("summary").click();
  await expect(card(page, run3Item).getByTestId("saved-card-burned")).toHaveText(W.noEndState);
  await card(page, run3Item).locator("summary").click();
  await expect(card(page, run1Item)).toHaveAttribute("data-status", "finished");
  const piecesAfterReload = await idbPieces(page);
  notes.idbAfterReload = piecesAfterReload;
  expect(piecesAfterReload.filter((p) => p.piece === "picture").map((p) => p.item).sort()).toEqual([...before.items].sort());
  // Nothing is offered after the reload: the window closed with the load (K6).
  await expect(saveRun(page)).toBeHidden();

  // ---- 6. remove the moment
  await card(page, momentItem).locator("summary").click();
  await card(page, momentItem).getByTestId("saved-card-remove").click();
  await expect(card(page, momentItem)).toHaveCount(0);
  expect((await record(page)).filter((e) => (e.kind === "saved" || e.kind === "unsaved") && e.item === momentItem).map((e) => e.kind)).toEqual(["saved", "unsaved"]);
  expect((await idbPieces(page)).some((p) => p.item === momentItem && p.piece === "picture")).toBe(true);

  // ---- 7. a failed write
  await placeSpark(page, sim, 0, "clear.zone0");
  await sim.locator('[data-testid="clear-all-button"]').click();
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "abandoned" && e.startedSeq === run3.seq), { timeout: 60_000 }).toBe(true);
  await sparksIfNone(page, sim, "run4");
  const run4 = await start(page, sim);
  await expect(saveRun(page)).toBeVisible();
  const run4Item = (await srStatus(page)).offer.run.item as string;
  expect(run4Item.endsWith(`:${run4.seq}`)).toBe(true);
  const entriesBefore = (await record(page)).length;
  const shelfBefore = await shelfItems(page);
  await page.evaluate(() => {
    const P = IDBObjectStore.prototype as any;
    (window as any).__v2put = P.put;
    // The real write's transaction aborts as it writes: nothing is committed.
    P.put = function (this: IDBObjectStore, ...a: unknown[]) {
      const req = (window as any).__v2put.apply(this, a);
      this.transaction.abort();
      return req;
    };
  });
  await saveRun(page).click();
  await expect(page.getByTestId("saved-runs-status")).toHaveText(W.notSavedRun, { timeout: 30_000 });
  await page.evaluate(() => {
    (IDBObjectStore.prototype as any).put = (window as any).__v2put;
  });
  const failures = (await srStatus(page)).failures;
  notes.failures = failures;
  expect(failures.at(-1)).toMatchObject({ item: run4Item, reason: "content-write-failed" });
  const recAfterFail = await record(page);
  expect(recAfterFail.filter((e) => e.kind === "saved" && e.item === run4Item)).toEqual([]);
  // Only stream events of the open run may have arrived meanwhile.
  expect(recAfterFail.slice(entriesBefore).filter((e) => e.kind !== "student-event")).toEqual([]);
  expect(await shelfItems(page)).toEqual(shelfBefore);
  expect((await idbPieces(page)).filter((p) => p.item === run4Item)).toEqual([]);
  await restart(page, sim);

  // ---- 8. the page change closes the window; cards carry their page
  await clearCard(page);
  await expect(nextButton(page)).toBeEnabled({ timeout: 60_000 });
  // Run 4 ended (abandoned) and is not saved: the line says so; the change is not blocked.
  await expectWhy(page, UNSAVED_LINE);
  await nextButton(page).click();
  await expect.poll(async () => (await pcStatus(page)).loading, { timeout: 600_000 }).toBe(false);
  sim = await ready(page);
  expect(await pcStatus(page)).toMatchObject({ page: "a2p4" });
  expect((await srStatus(page)).offer).toEqual({ run: null, moment: null });
  await expect(saveRun(page)).toBeHidden();
  await expectWhy(page, "");
  expect(await shelfItems(page)).toEqual(shelfBefore);
  for (const item of shelfBefore) {
    await expect(card(page, item)).toHaveAttribute("data-page", "a2p3");
    await expect(card(page, item).getByTestId("saved-card-page")).toHaveText("Activity 2, page 3");
  }
  await sparksIfNone(page, sim, "run5");
  const run5 = await start(page, sim);
  expect(run5.rung).toBe("a2p4");
  await saveRun(page).click();
  await expectSaved(page);
  const run5Item = (await record(page)).filter((e) => e.kind === "saved").at(-1).item;
  expect(run5Item.endsWith(`:${run5.seq}`)).toBe(true);
  await expect(card(page, run5Item)).toHaveAttribute("data-page", "a2p4");
  await expect(card(page, run5Item).getByTestId("saved-card-page")).toHaveText("Activity 2, page 4");
  await restart(page, sim);
  await checkLayout(page, "afterPageChange");
  await shot(page, "a2p4-four-cards");

  // ---- throughout: no text input of ours; only the student's saves and the one removal
  expect(await strayTextInputs(page)).toEqual([]);
  const rec = await record(page);
  notes.savedRunEntries = rec.filter((e) => e.kind === "saved" || e.kind === "unsaved").map((e) => `${e.seq} ${e.kind} ${e.item}`);
  expect(rec.filter((e) => e.kind === "saved").map((e) => e.item)).toEqual([momentItem, run1Item, run2Item, run3Item, run5Item]);
  expect(rec.filter((e) => e.kind === "unsaved").map((e) => e.item)).toEqual([momentItem]);
  expect(rec.filter((e) => e.kind === "attachment")).toEqual([]);
  expect(errors).toEqual([]);
});
