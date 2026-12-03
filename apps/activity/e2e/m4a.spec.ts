// Plan 005, unit V5 (milestone M4a): slice 1 end to end on the wildfire pages,
// `engine=causal&inspect=1`, 1440 x 900 (as inspector.spec.ts), against the
// real record, the real content store (the browser's IndexedDB), the real
// capture, the real engine and the real inspector. One student session, then a
// fresh browser profile:
//
//  1. A2P3: run 1 to its end; "Save this run". Restart; run 2; pause once a
//     burn shows; "Save this moment". Restart (closes run 2 in the record, so
//     the page control is not refused for an open run). Reload the browser
//     page: both cards are there, each with its picture (the same data as
//     before the reload, non-blank, at most 60 KB).
//  4. (Scenario 4, here because A2P3 has a completed run to count.) The
//     inspector's Runs tab lists 1 run; opening and closing each card on the
//     shelf leaves it at 1, and appends no saved, unsaved, attachment or run
//     entry.
//  1. (cont.) Next page, pressed once (after any waiting statement is answered,
//     as page-change.spec.ts does): on A2P4 both cards are there with their
//     pictures, each labelled with the page its run happened on (A2P3). Then,
//     separately, a direct load of `/?page=a2p4&…`: the same. Both were done:
//     the button is how a student reaches the page (same document, iframe
//     reloaded); a direct load is a fresh document that must rebuild the shelf
//     from the record and IndexedDB alone.
//  2. A2P4: the idea is written and saved in the think box; the picker attaches
//     the moment as "goes against it" and run 1 as "supports it". The
//     inspector's saved section (foot of its Runs tab) shows both items, the
//     wording (the current idea) and each attachment with its stance. The
//     thinking-version count is the same before and after the attaching;
//     attaching wrote no `support` and no `thinking` entry.
//  3. Export from the inspector. In a FRESH browser context (new profile: no
//     localStorage, no IndexedDB carried over; the network guard installed on
//     it too), the shelf is empty; the exported file is loaded in the
//     inspector; its loaded view's saved section equals the live one exactly
//     (items, on-shelf, reproducibility, wording, attachments with stance and
//     bearing, the current-idea line), and its entry and content-line counts
//     are the file's. Nothing is restored into the fresh profile's live page.
//     NOT BUILT (V4's note): the inspector shows no card and no picture of a
//     saved item; the spec asserts instead that the file's content lines carry
//     every piece each `saved` entry names, and that each picture equals the
//     card picture shown live.
//  5. No request leaves localhost and Google Fonts (the fixture's guard on the
//     test's context; the same guard installed on the fresh context).
// Throughout: no `action-dispatched` of tier `operate`; every `saved` and
// `attachment` entry follows a press of the student's in this spec (matched
// press by press: none appears that no press made).
import { readFileSync } from "node:fs";
import type { Browser, BrowserContext, FrameLocator, Page } from "@playwright/test";
import { ACTION_SPECS, WILDFIRE_STATEMENTS, type ActionType } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";
import { installNetworkGuard } from "../../../tools/e2e/network-guard";

interface Point { x: number; y: number }
interface CellState {
  grid: { gridWidth: number; gridHeight: number };
  zoneIndex: number[];
  elevation: number[];
  sparks: Point[];
}
const SIM = '[data-testid="sim-frame"]';
const Q = "engine=causal&inspect=1";
const RUN_LIMIT_MS = 40 * 60_000;
const BANDS = [3, 8, 15];
const MAX_BYTES = 60 * 1024;
const VIEWPORT = { width: 1440, height: 900 };
const AWAY = { x: 700, y: 885 };
const notes: Record<string, unknown> = {};

test.use({ viewport: VIEWPORT });

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const lastSeq = async (page: Page): Promise<number> => (await record(page)).at(-1)?.seq ?? 0;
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
const thinkVersions = async (page: Page): Promise<any[]> => (await record(page)).filter((e) => e.kind === "thinking" && e.box === "think");

// ---- pictures (saved-runs.spec.ts's measure) -----------------------------------------------------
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
async function goodPicture(page: Page, item: string, label: string): Promise<string> {
  await expect(card(page, item).getByTestId("saved-card-picture"), `${label}: a picture`).toHaveCount(1, { timeout: 30_000 });
  const src = await card(page, item).getByTestId("saved-card-picture").getAttribute("src");
  expect(src, `${label}: a picture`).toMatch(/^data:image\/jpeg;base64,/);
  const m = await measure(page, src!);
  notes[`${label}.picture`] = m;
  expect(m.width, `${label}: 480 px wide`).toBe(480);
  expect(m.differing, `${label}: not blank`).toBeGreaterThanOrEqual(0.01);
  expect(m.bytes, `${label}: at most 60 KB`).toBeLessThanOrEqual(MAX_BYTES);
  return src!;
}
// IndexedDB for this origin, read directly (not through our store).
const idbPieces = (page: Page): Promise<{ item: string; piece: string }[]> =>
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
            resolve(all.result.map((x: any) => ({ item: x.content, piece: x.piece })));
            db.close();
          };
          all.onerror = () => reject(all.error);
        };
      }),
  );

// ---- the inspector ---------------------------------------------------------------------------------
async function collapse(page: Page): Promise<void> {
  if (await page.getByTestId("inspector-collapse").isVisible()) await page.getByTestId("inspector-collapse").click();
  await expect(page.getByTestId("inspector-expand")).toBeVisible();
}
async function expand(page: Page): Promise<void> {
  if (await page.getByTestId("inspector-expand").isVisible()) await page.getByTestId("inspector-expand").click();
  await expect(page.getByTestId("inspector-tab-runs")).toBeVisible();
}
async function runsTab(page: Page): Promise<void> {
  await expand(page);
  await page.getByTestId("inspector-tab-runs").click();
  await expect(page.getByTestId("inspector-panel-runs")).toBeVisible();
}
// The inspector's saved section (V4), as plain data from its DOM.
interface SavedSectionDom {
  none: string | null;
  items: { item: string; onShelf: string; cells: (string | null)[] }[];
  current: string | null;
  wordings: { seq: string; current: string; heading: string | null; text: string | null; attachments: { item: string; stance: string; bears: string; text: string | null }[] }[];
}
const savedSection = (page: Page): Promise<SavedSectionDom> =>
  page.getByTestId("inspector-panel-runs").evaluate((panel) => {
    const t = (e: Element | null) => (e ? (e as HTMLElement).innerText.replace(/\s+/g, " ").trim() : null);
    const d = (e: Element, k: string): string => (e as HTMLElement).dataset[k] ?? "(none)";
    return {
      none: t(panel.querySelector('[data-testid="inspector-saved-none"]')),
      items: [...panel.querySelectorAll('[data-testid="inspector-saved-item"]')].map((e) => ({ item: d(e, "item"), onShelf: d(e, "onShelf"), cells: [...e.querySelectorAll("td")].map((c) => t(c)) })),
      current: t(panel.querySelector('[data-testid="inspector-saved-current"]')),
      wordings: [...panel.querySelectorAll('[data-testid="inspector-saved-wording"]')].map((w) => ({
        seq: d(w, "seq"),
        current: d(w, "current"),
        heading: t(w.querySelector("h4")),
        text: t(w),
        attachments: [...w.querySelectorAll('[data-testid="inspector-saved-attachment"]')].map((a) => ({ item: d(a, "item"), stance: d(a, "stance"), bears: d(a, "bears"), text: t(a) })),
      })),
    };
  });
const inspectorRuns = (page: Page): Promise<number> => page.locator('[data-testid="inspector-panel-runs"] [data-testid="inspector-run"]').count();

// ---- driving the simulation as a student (saved-runs.spec.ts's helpers, copied) --------------------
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
const countEvents = async (page: Page, name: string): Promise<number> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name).length;
async function start(page: Page, sim: FrameLocator): Promise<any> {
  const before = await countEvents(page, "SimulationStarted");
  await sim.locator('[data-testid="start-button"]').click();
  await page.mouse.move(AWAY.x, AWAY.y);
  await expect.poll(() => countEvents(page, "SimulationStarted"), { timeout: 60_000 }).toBe(before + 1);
  return lastEvent(page, "SimulationStarted");
}
async function restart(page: Page, sim: FrameLocator): Promise<void> {
  const before = await countEvents(page, "SimulationRestarted");
  await sim.locator('[data-testid="restart-button"]').click();
  await page.mouse.move(AWAY.x, AWAY.y);
  await expect.poll(() => countEvents(page, "SimulationRestarted"), { timeout: 60_000 }).toBe(before + 1);
}
// A statement or the engine's question waiting on a card: answered so it
// blocks no control (saved-runs.spec.ts's clearCard), whichever appears.
async function clearCard(page: Page): Promise<void> {
  if ((await pcStatus(page)).blocked === "statement-open") {
    const c = page.getByTestId("statement-card");
    await expect(c).toBeVisible();
    const posed = (await record(page)).filter((e) => e.kind === "statement" && e.response === null).at(-1);
    notes.statementsPosed = [...((notes.statementsPosed as unknown[]) ?? []), posed ? [posed.statementId, posed.seq, posed.rung] : null];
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
async function ready(page: Page): Promise<FrameLocator> {
  await page.waitForFunction(() => !!(window as any).__hazbot?.savedRuns && !!(window as any).__hazbot?.pageChange && !!(window as any).__hazbot?.engine && !!(window as any).__hazbot?.thinking, undefined, { timeout: 600_000 });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 600_000 });
  await expect.poll(async () => !!(await cellState(page))?.grid, { timeout: 120_000 }).toBe(true);
  await h(page, "hazbotReady");
  await page.waitForFunction(() => typeof (window as any).__hazbot?.inspector === "function", undefined, { timeout: 120_000 });
  // Let the terrain's textures arrive and the camera settle before any picture.
  await page.waitForTimeout(3000);
  return sim;
}
async function boot(page: Page, url: string): Promise<FrameLocator> {
  await page.goto(url, { waitUntil: "commit" });
  const sim = await ready(page);
  // The student's controls with the inspector collapsed to its strip.
  await collapse(page);
  return sim;
}

// Every `saved` and `attachment` entry must come from a press of this spec's:
// the entries each press appended (seq above the last seq before the press).
const pressed: { saved: any[]; attachment: any[] } = { saved: [], attachment: [] };
async function pressSave(page: Page, which: "run" | "moment", item: string): Promise<any> {
  const before = await lastSeq(page);
  await (which === "run" ? saveRun(page) : saveMoment(page)).click();
  await expect(page.getByTestId("saved-runs-status")).toHaveText("Saved.", { timeout: 30_000 });
  const made = (await record(page)).filter((e) => e.kind === "saved" && e.seq > before);
  expect(made.map((e) => e.item), `the ${which} press saved exactly ${item}`).toEqual([item]);
  pressed.saved.push(made[0]);
  return made[0];
}
function noOperate(rec: any[]): void {
  const tiers = rec.filter((e) => e.kind === "action-dispatched").map((e) => ACTION_SPECS[e.action.type as ActionType].tier);
  expect(tiers, "no action of tier operate").not.toContain("operate");
}
async function freshContext(browser: Browser): Promise<{ ctx: BrowserContext; guard: { violations: string[] } }> {
  const baseURL = test.info().project.use.baseURL;
  const ctx = await browser.newContext({ baseURL, viewport: VIEWPORT, acceptDownloads: true });
  const guard = await installNetworkGuard(ctx);
  return { ctx, guard };
}

test.afterAll(() => {
  console.log(`M4A-NOTES ${JSON.stringify(notes)}`);
});

test("M4a: save a run and a moment, reload, change page, attach with stances, inspect, export and load in a fresh profile", async ({ page, browser }) => {
  test.setTimeout(2 * RUN_LIMIT_MS + 30 * 60_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  let sim = await boot(page, `/?page=a2p3&${Q}`);
  await expect(page.getByTestId("saved-runs-empty")).toHaveText("Nothing saved yet.");
  expect((await record(page)).filter((e) => e.kind === "saved" || e.kind === "attachment")).toEqual([]);

  // =========================================================== 1. run, save the run, Restart, run, pause, save the moment
  await placeSpark(page, sim, 0, "run1.zone0");
  await placeSpark(page, sim, 1, "run1.zone1");
  const endsBefore = await ends(page);
  const run1 = await start(page, sim);
  expect(run1.rung).toBe("a2p3");
  await expect.poll(() => ends(page), { timeout: RUN_LIMIT_MS, intervals: [2000] }).toBeGreaterThan(endsBefore);
  const end1 = await lastEvent(page, "SimulationEnded");
  expect(end1.data.reason).toBe("ByItself");
  await expect.poll(async () => (await srStatus(page)).held, { timeout: 30_000 }).toMatchObject({ startedSeq: run1.seq, picture: true });
  await clearCard(page);
  await expect(saveRun(page)).toBeVisible();
  const sessionId = (await record(page)).filter((e) => e.kind === "session" && e.seq < run1.seq).at(-1).sessionId as string;
  const run1Item = `run:${sessionId}:${run1.seq}`;
  const run1Saved = await pressSave(page, "run", run1Item);
  expect(run1Saved).toMatchObject({ itemKind: "run", startedSeq: run1.seq, pausedSeq: null, page: "a2p3", reproducible: false, assistance: "unaided", supportSeq: null });
  await expect(card(page, run1Item)).toHaveAttribute("data-status", "finished");

  await clearCard(page);
  await restart(page, sim);
  await sparksIfNone(page, sim, "run2");
  const run2 = await start(page, sim);
  await expect.poll(async () => (await simModel(page)).burned, { timeout: 300_000, intervals: [200] }).toBeGreaterThanOrEqual(60);
  const startButton = sim.locator('[data-testid="start-button"]');
  await expect(startButton).toContainText("Pause");
  await startButton.click();
  await page.mouse.move(AWAY.x, AWAY.y);
  await expect.poll(async () => (await lastEvent(page, "SimulationStopped"))?.seq ?? 0, { timeout: 60_000 }).toBeGreaterThan(run2.seq);
  const stop = await lastEvent(page, "SimulationStopped");
  await expect(saveMoment(page)).toBeVisible();
  await expect.poll(async () => (await srStatus(page)).heldMoment, { timeout: 30_000 }).toEqual({ pausedSeq: stop.seq, picture: true });
  const momentItem = `moment:${sessionId}:${run2.seq}:${stop.seq}`;
  const momentSaved = await pressSave(page, "moment", momentItem);
  expect(momentSaved).toMatchObject({ itemKind: "moment", startedSeq: run2.seq, pausedSeq: stop.seq, page: "a2p3", reproducible: false, assistance: "unaided", supportSeq: null });
  await expect(card(page, momentItem)).toHaveAttribute("data-status", "moment");
  // Restart: run 2 is closed in the record (the moment stays saved).
  await clearCard(page);
  await restart(page, sim);
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "abandoned" && e.startedSeq === run2.seq), { timeout: 60_000 }).toBe(true);

  const items = [momentItem, run1Item]; // the shelf: newest first
  expect(await shelfItems(page)).toEqual(items);
  const pictures: Record<string, string> = {};
  for (const it of items) pictures[it] = await goodPicture(page, it, `a2p3.${it.split(":")[0]}`);

  // ---- reload the browser page
  await page.reload({ waitUntil: "commit" });
  sim = await ready(page);
  await collapse(page);
  await expect(cards(page)).toHaveCount(2);
  expect(await shelfItems(page)).toEqual(items);
  for (const it of items) expect(await goodPicture(page, it, `reload.${it.split(":")[0]}`), `${it}: the same picture after the reload`).toBe(pictures[it]);
  await expect(card(page, run1Item)).toHaveAttribute("data-status", "finished");
  await expect(card(page, momentItem)).toHaveAttribute("data-status", "moment");
  for (const it of items) {
    await expect(card(page, it)).toHaveAttribute("data-page", "a2p3");
    await expect(card(page, it).getByTestId("saved-card-page")).toHaveText("Activity 2, page 3");
  }

  // =========================================================== 4. opening and closing a card leaves the inspector's run count unchanged
  await runsTab(page);
  const runsBefore = await inspectorRuns(page);
  notes.inspectorRunsA2p3 = runsBefore;
  // One completed run on A2P3 (run 2 was cut short by Restart).
  expect(runsBefore).toBe(1);
  const quiet = (rec: any[], after: number) => rec.filter((e) => e.seq > after && (["saved", "unsaved", "attachment", "abandoned"].includes(e.kind) || (e.kind === "student-event" && /^Simulation(Started|Ended)$/.test(e.name))));
  const beforeCards = await lastSeq(page);
  for (const it of items) {
    const summary = card(page, it).locator("summary");
    await summary.click();
    await expect(card(page, it).locator("details")).toHaveJSProperty("open", true);
    await page.waitForTimeout(1500);
    await summary.click();
    await expect(card(page, it).locator("details")).toHaveJSProperty("open", false);
    await page.waitForTimeout(1500);
    expect(await inspectorRuns(page), `after opening and closing ${it}`).toBe(runsBefore);
  }
  expect(quiet(await record(page), beforeCards)).toEqual([]);
  await collapse(page);

  // =========================================================== 1 (cont.). the second wildfire page: Next page, once
  await clearCard(page);
  await expect(nextButton(page)).toBeEnabled({ timeout: 60_000 });
  expect((await pcStatus(page)).page).toBe("a2p3");
  await nextButton(page).click();
  await expect.poll(async () => (await pcStatus(page)).loading, { timeout: 600_000 }).toBe(false);
  sim = await ready(page);
  expect(await pcStatus(page)).toMatchObject({ page: "a2p4", changes: 1 });
  expect(new URL(page.url()).searchParams.get("page")).toBe("a2p4");
  await expect(cards(page)).toHaveCount(2);
  expect(await shelfItems(page)).toEqual(items);
  for (const it of items) {
    expect(await goodPicture(page, it, `nextPage.${it.split(":")[0]}`)).toBe(pictures[it]);
    await expect(card(page, it)).toHaveAttribute("data-page", "a2p3");
    await expect(card(page, it).getByTestId("saved-card-page")).toHaveText("Activity 2, page 3");
  }
  // ---- and, separately, a direct load of the second page
  sim = await boot(page, `/?page=a2p4&${Q}`);
  expect((await pcStatus(page)).page).toBe("a2p4");
  expect(await h<any>(page, "engine.status")).toMatchObject({ page: "a2p4" });
  await expect(cards(page)).toHaveCount(2);
  expect(await shelfItems(page)).toEqual(items);
  for (const it of items) {
    expect(await goodPicture(page, it, `directLoad.${it.split(":")[0]}`)).toBe(pictures[it]);
    await expect(card(page, it)).toHaveAttribute("data-page", "a2p3");
    await expect(card(page, it).getByTestId("saved-card-page")).toHaveText("Activity 2, page 3");
  }

  // =========================================================== 2. attach: one supports, one goes against
  await clearCard(page);
  const IDEA = "Dry grass makes the fire burn more land.";
  await page.getByTestId("thinking-text").fill(IDEA);
  await page.getByTestId("thinking-save-think").click();
  await expect(page.getByTestId("thinking-think-status")).toHaveText("Saved.");
  const idea = (await thinkVersions(page)).at(-1);
  expect(idea).toMatchObject({ text: IDEA, rung: "a2p4" });
  const versionsBefore = await thinkVersions(page);
  const thinkingBefore = (await record(page)).filter((e) => e.kind === "thinking").length;
  await clearCard(page);
  const beforeAttach = await lastSeq(page);
  await page.getByTestId("thinking-attach-open").click();
  const picker = page.getByTestId("thinking-picker");
  await expect(picker).toBeVisible();
  expect(await picker.getByTestId("thinking-picker-item").evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.item))).toEqual(items);
  const pick = (item: string) => picker.locator(`[data-testid="thinking-picker-item"][data-item="${item}"]`);
  await pick(run1Item).getByRole("checkbox").check();
  await pick(run1Item).getByRole("combobox").selectOption("supports");
  await pick(momentItem).getByRole("checkbox").check();
  await pick(momentItem).getByRole("combobox").selectOption("against");
  await expect(pick(run1Item).getByRole("combobox").locator("option:checked")).toHaveText("supports it");
  await expect(pick(momentItem).getByRole("combobox").locator("option:checked")).toHaveText("goes against it");
  await page.getByTestId("thinking-picker-attach").click();
  await expect(picker).toBeHidden();
  await expect(page.getByTestId("thinking-attached-item")).toHaveCount(2);
  const afterAttach = await record(page);
  const made = afterAttach.filter((e) => e.kind === "attachment" && e.seq > beforeAttach);
  pressed.attachment.push(...made);
  // In the picker's order (newest first): the moment, then run 1.
  expect(made.map((e) => [e.op, e.item, e.stance, e.thinkingSeq, e.assistance, e.supportSeq])).toEqual([
    ["attach", momentItem, "against", idea.seq, "unaided", null],
    ["attach", run1Item, "supports", idea.seq, "unaided", null],
  ]);
  // Attaching wrote no thinking version and no support.
  expect((await thinkVersions(page)).map((e) => e.seq)).toEqual(versionsBefore.map((e) => e.seq));
  expect(afterAttach.filter((e) => e.kind === "thinking").length).toBe(thinkingBefore);
  expect(afterAttach.filter((e) => e.seq > beforeAttach && (e.kind === "support" || e.kind === "thinking"))).toEqual([]);
  notes.afterAttachKinds = afterAttach.filter((e) => e.seq > beforeAttach).map((e) => `${e.seq} ${e.kind}${e.name ? `:${e.name}` : ""}`);
  expect(await h<any[]>(page, "thinking.attachments")).toEqual(made.map((e) => ({ item: e.item, stance: e.stance, seq: e.seq })));

  // ---- the inspector shows both: its saved section at the foot of the Runs tab
  await runsTab(page);
  const live = await savedSection(page);
  notes.liveSavedSection = live;
  expect(live.none).toBeNull();
  expect(live.items.map((i) => [i.item, i.onShelf])).toEqual([
    [run1Item, "true"],
    [momentItem, "true"],
  ]);
  expect(live.items.map((i) => i.cells.slice(1))).toEqual([
    ["run", "a2p3", `#${run1Saved.seq}`, "on the shelf", "not reproducible: saved before replay existed", "attached"],
    ["moment", "a2p3", `#${momentSaved.seq}`, "on the shelf", "not reproducible: saved before replay existed", "attached"],
  ]);
  expect(live.wordings).toHaveLength(1);
  expect(live.wordings[0]).toMatchObject({ seq: String(idea.seq), current: "true" });
  expect(live.wordings[0]!.heading).toBe(`Wording v${idea.version} #${idea.seq} (the current idea)`);
  expect(live.wordings[0]!.attachments.map((a) => [a.item, a.stance])).toEqual([
    [momentItem, "against"],
    [run1Item, "supports"],
  ]);
  for (const a of live.wordings[0]!.attachments) expect(a.text, `${a.item}: its page, from another page than the wording`).toContain("page a2p3 (another page)");
  // The moment's run was cut short by Restart: no bearing.
  expect(live.wordings[0]!.attachments.find((a) => a.item === momentItem)!.bears).toBe("absent");
  expect(live.current).toBe(`The current idea (#${idea.seq}, wording of #${idea.seq}): an item attached as supporting it: yes; an item attached as against it: yes.`);

  // =========================================================== 3. export; a fresh profile loads it
  expect((await h<any>(page, "inspector")).exported).toBeNull();
  const download = page.waitForEvent("download");
  await page.getByTestId("inspector-export").click();
  const file = test.info().outputPath("m4a-export.jsonl");
  await (await download).saveAs(file);
  await expect.poll(async () => (await h<any>(page, "inspector")).exported).not.toBeNull();
  const exported: number = (await h<any>(page, "inspector")).exported;
  const lines = readFileSync(file, "utf8").split("\n").filter((l) => l !== "").map((l) => JSON.parse(l));
  const fileEntries = lines.filter((x) => !(typeof x.content === "string" && !("kind" in x)));
  const fileContent = lines.filter((x) => typeof x.content === "string" && !("kind" in x));
  expect(fileEntries.length).toBe(exported);
  notes.exportFile = { entries: fileEntries.length, content: fileContent.map((c) => [c.content, c.piece]) };
  // The file's saved-run entries are the live record's.
  const liveRec = await record(page);
  const ofSaved = (es: any[]) => es.filter((e) => ["saved", "unsaved", "attachment"].includes(e.kind));
  expect(ofSaved(fileEntries)).toEqual(ofSaved(liveRec.filter((e) => e.seq <= fileEntries.at(-1).seq)));
  // Its content lines: every piece each `saved` entry names, and the pictures the cards showed.
  expect([...new Set(fileContent.map((c) => c.content))].sort()).toEqual([...items].sort());
  for (const s of [run1Saved, momentSaved]) for (const piece of s.pieces) expect(fileContent.some((c) => c.content === s.item && c.piece === piece), `${s.item}: ${piece} in the file`).toBe(true);
  for (const it of items) expect(fileContent.find((c) => c.content === it && c.piece === "picture")?.value, `${it}: the card's picture`).toBe(pictures[it]);

  const fresh = await freshContext(browser);
  const page2 = await fresh.ctx.newPage();
  page2.on("pageerror", (e) => errors.push(`fresh: ${String(e)}`));
  try {
    await boot(page2, `/?page=a2p3&${Q}`);
    // A new profile: nothing of the first one's.
    expect(await idbPieces(page2)).toEqual([]);
    await expect(page2.getByTestId("saved-runs-empty")).toHaveText("Nothing saved yet.");
    const rec2Before = await record(page2);
    expect(rec2Before.filter((e) => e.kind === "saved" || e.kind === "attachment" || e.kind === "thinking")).toEqual([]);
    expect(rec2Before.filter((e) => e.kind === "session").map((e) => e.sessionId)).not.toContain(sessionId);
    await expand(page2);
    await page2.getByTestId("inspector-load-input").setInputFiles(file);
    const banner = page2.getByTestId("inspector-loaded-banner");
    await expect(banner).toBeVisible();
    await expect(banner).toContainText(`(${fileEntries.length} entries, ${fileContent.length} content pieces)`);
    expect(await h<any>(page2, "inspector")).toMatchObject({ mode: "loaded", entries: fileEntries.length, loadedContent: fileContent.length });
    await runsTab(page2);
    const loaded = await savedSection(page2);
    notes.loadedSavedSection = loaded;
    // The loaded view lists the same items, attachments (ids and stances) and saved facts as the live one.
    expect(loaded).toEqual(live);
    // Nothing is restored into the fresh profile's live page.
    await expect(page2.getByTestId("saved-runs-empty")).toHaveText("Nothing saved yet.");
    expect(await page2.getByTestId("saved-card").count()).toBe(0);
    const rec2 = await record(page2);
    expect(rec2.filter((e) => e.kind === "saved" || e.kind === "unsaved" || e.kind === "attachment")).toEqual([]);
    expect(await idbPieces(page2)).toEqual([]);
    noOperate(rec2);
    // 5. The fresh context's own network guard.
    expect(fresh.guard.violations, "fresh profile: requests outside localhost and Google Fonts").toEqual([]);
  } finally {
    await fresh.ctx.close();
  }

  // =========================================================== throughout
  const rec = await record(page);
  noOperate(rec);
  // Every saved and attachment entry is one a press of the student's made; there are no others.
  expect(rec.filter((e) => e.kind === "saved")).toEqual(pressed.saved);
  expect(rec.filter((e) => e.kind === "attachment")).toEqual(pressed.attachment);
  expect(rec.filter((e) => e.kind === "unsaved")).toEqual([]);
  notes.savedRunEntries = rec.filter((e) => ["saved", "attachment"].includes(e.kind)).map((e) => `${e.seq} ${e.kind} ${e.op ?? ""} ${e.item} ${e.stance ?? ""}`);
  expect(errors).toEqual([]);
});
