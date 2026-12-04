// Design pass screenshots for the saved-runs panel and the attach controls
// (docs/completion/DESIGN-saved-runs.md). NOT part of the default run: the
// file name does not match Playwright's default `*.spec.ts` / `*.test.ts`, so
// `npx playwright test` ignores it. To run it, from apps/activity, with a
// config whose `testMatch` is this file (the note gives one):
//   HAZBOT_PORT=5331 npx playwright test --config=<that config> --workers=1
// Shots go to $DESIGN_SHOTS (default ../../docs/completion/DESIGN-shots).
//
// One session on A2P3 with engine=causal: the empty shelf and the box with no
// idea saved; a run (start, pause): the save control offered, saving (the
// IndexedDB transaction's completion delayed 4 s), saved, a failed save (the
// transaction aborted, as saved-runs.spec.ts does); then more items are SEEDED
// (copies of the real run's start/end entries and `saved` entries written to
// localStorage, the real pictures copied in IndexedDB, then a reload) to show
// 4 and 10 cards and the attach controls. Seeding is for pictures only; it
// asserts nothing about the product.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { FrameLocator, Page } from "@playwright/test";
import { expect, test } from "../../../tools/e2e/fixtures";

interface Point { x: number; y: number }
interface CellState { grid: { gridWidth: number; gridHeight: number }; zoneIndex: number[]; elevation: number[]; sparks: Point[] }
const SIM = '[data-testid="sim-frame"]';
const BANDS = [3, 8, 15];
const DIR = process.env.DESIGN_SHOTS ?? join(process.cwd(), "../../docs/completion/DESIGN-shots");
const SIZES = { s1280: { width: 1280, height: 800 }, s1440: { width: 1440, height: 900 }, s1024: { width: 1024, height: 768 } } as const;
const PREFIX = "hazbot.evidence.v1.";
// DESIGN_PREFIX=<p> prefixes every file name (Layout A used "layoutA-before-" and "layoutA-");
// DESIGN_ONLY=<a,b,...> writes only those files (full names without ".jpg"); the session runs the same.
const NAME_PREFIX = process.env.DESIGN_PREFIX ?? "";
const ONLY = process.env.DESIGN_ONLY ? new Set(process.env.DESIGN_ONLY.split(",")) : null;
const wanted = (name: string): boolean => !ONLY || ONLY.has(name);

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const cellState = (page: Page): Promise<CellState> => h<CellState>(page, "bridge.readCellState");
const lastEvent = async (page: Page, name: string): Promise<any> => (await record(page)).filter((e) => e.kind === "student-event" && e.name === name).at(-1);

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
const project = (page: Page, cell: Point): Promise<{ x: number; y: number; visible: boolean } | null> => h(page, "bridge.projectCell", { x: cell.x, y: cell.y });
const simFrame = (page: Page) => page.frames().find((x) => x.url().includes("/sim/wildfire-model/index.html"))!;
const simModel = (page: Page): Promise<{ started: boolean; sparks: number; burned: number }> =>
  simFrame(page).evaluate(() => {
    const s = (window as any).sim;
    return { started: !!s.simulationStarted, sparks: s.sparks.length, burned: ((s.cells ?? []) as { fireState: number }[]).filter((c) => c.fireState !== 0).length };
  });
async function steadyPoint(page: Page, cell: Point) {
  let prev = await project(page, cell);
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(300);
    const cur = await project(page, cell);
    if (prev && cur && Math.hypot(cur.x - prev.x, cur.y - prev.y) < 0.5) return cur;
    prev = cur;
  }
  throw new Error("the camera did not settle");
}
async function placeSpark(page: Page, sim: FrameLocator, zone: number): Promise<void> {
  const button = sim.locator('[data-testid="spark-button"]');
  for (const target of candidates(await cellState(page), zone).slice(0, 40)) {
    for (let tries = 1; tries <= 4; tries++) {
      const before = await simModel(page);
      if (!(await button.isDisabled())) {
        await button.click();
        await expect(button).toBeDisabled();
      }
      const at = await steadyPoint(page, target);
      if (!at?.visible) break;
      await page.mouse.click(at.x, at.y);
      try {
        await expect.poll(async () => (await simModel(page)).sparks, { timeout: 15_000 }).toBe(before.sparks + 1);
        return;
      } catch {
        /* next try */
      }
    }
  }
  throw new Error(`no spark in zone ${zone}`);
}
async function ready(page: Page): Promise<FrameLocator> {
  await page.waitForFunction(() => !!(window as any).__hazbot?.savedRuns && !!(window as any).__hazbot?.thinking && !!(window as any).__hazbot?.engine, undefined, { timeout: 600_000 });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 600_000 });
  await expect.poll(async () => !!(await cellState(page))?.grid, { timeout: 120_000 }).toBe(true);
  await h(page, "hazbotReady");
  await page.waitForTimeout(3000);
  return sim;
}
// A statement waiting on the card: answered Wonder, as the specs do, so the card is quiet.
async function clearCard(page: Page): Promise<void> {
  const c = page.getByTestId("statement-card");
  if ((await c.count()) && (await page.getByTestId("statement-wonder").isVisible().catch(() => false))) {
    await page.getByTestId("statement-wonder").click();
    await c.getByRole("textbox", { name: "If I", exact: true }).fill("put the spark at the edge");
    await c.getByRole("textbox", { name: "then", exact: true }).fill("the fire");
    await c.getByRole("textbox", { name: "will", exact: true }).fill("spread the same way");
    await c.getByRole("textbox", { name: "because", exact: true }).fill("the grass is the same");
    await page.getByTestId("statement-save-prediction").click();
  }
  const option = page.getByTestId("engine-card-option-find-out");
  if (await option.isVisible().catch(() => false)) await option.click();
}

async function shot(page: Page, name: string, sizes: (keyof typeof SIZES)[] = ["s1280"]): Promise<void> {
  mkdirSync(DIR, { recursive: true });
  sizes = sizes.filter((s) => wanted(`${name}-${s.slice(1)}`));
  for (const s of sizes) {
    await page.setViewportSize(SIZES[s]);
    await page.waitForTimeout(400);
    await page.mouse.move(5, SIZES[s].height - 5);
    await page.screenshot({ path: join(DIR, `${NAME_PREFIX}${name}-${s.slice(1)}.jpg`), type: "jpeg", quality: 62, timeout: 180_000 });
  }
  if (sizes.some((s) => s !== "s1280")) await page.setViewportSize(SIZES.s1280);
}
// The thinking region alone, scrolled so `testid` is in view.
async function regionShot(page: Page, name: string, testid: string): Promise<void> {
  if (!wanted(name)) return;
  mkdirSync(DIR, { recursive: true });
  await page.getByTestId(testid).scrollIntoViewIfNeeded();
  await page.mouse.move(5, 795);
  await page.getByTestId("thinking-region").screenshot({ path: join(DIR, `${NAME_PREFIX}${name}.jpg`), type: "jpeg", quality: 70, timeout: 180_000 });
}
// The panel alone (a close-up), with a margin.
async function panelShot(page: Page, name: string): Promise<void> {
  await measureShelf(page, name);
  if (!wanted(name)) return;
  const b = (await page.getByTestId("saved-runs").boundingBox())!;
  await page.mouse.move(5, 795);
  await page.screenshot({ path: join(DIR, `${NAME_PREFIX}${name}.jpg`), type: "jpeg", quality: 75, clip: { x: Math.max(0, b.x - 180), y: b.y - 20, width: b.x + b.width + 10 - Math.max(0, b.x - 180), height: b.height + 30 }, timeout: 180_000 });
}

// Layout A: the shelf's geometry, logged with each panel shot (asserts nothing): the panel,
// its list, Hazbot's home and points, every visible card and picture, and for an opened card
// whether its outcome line lies wholly inside the list's visible box.
async function measureShelf(page: Page, label: string): Promise<void> {
  const m = await page.evaluate(() => {
    const r = (e: Element | null) => {
      if (!e) return null;
      const b = e.getBoundingClientRect();
      return { x: +b.x.toFixed(1), y: +b.y.toFixed(1), width: +b.width.toFixed(1), height: +b.height.toFixed(1) };
    };
    const list = document.querySelector('[data-testid="saved-runs-shelf"]');
    const lb = list!.getBoundingClientRect();
    const open = [...document.querySelectorAll('[data-testid="saved-card"]')].filter((c) => (c.querySelector("details") as HTMLDetailsElement).open);
    const hz = (window as any).__hazbot.hazbot();
    return {
      panel: r(document.querySelector('[data-testid="saved-runs"]')),
      list: r(list),
      home: (window as any).__hazbot.rectOf("home"),
      thinking: (window as any).__hazbot.rectOf("thinking"),
      hazbot: { foot: hz.foot, head: hz.head, handL: hz.handL, handR: hz.handR },
      cards: [...document.querySelectorAll('[data-testid="saved-card"]')].map((c) => r(c)),
      pictures: [...document.querySelectorAll('[data-testid="saved-runs"] [data-testid="saved-card-picture"]')].map((c) => r(c)),
      opened: open.map((c) => {
        const burned = c.querySelector('[data-testid="saved-card-burned"]');
        const bb = burned?.getBoundingClientRect();
        return {
          card: r(c),
          picture: r(c.querySelector('[data-testid="saved-card-picture"]')),
          burned: r(burned),
          burnedText: burned?.textContent ?? null,
          burnedFullyVisible: bb ? bb.top >= lb.top - 0.5 && bb.bottom <= lb.bottom + 0.5 : null,
        };
      }),
    };
  });
  console.log(`MEASURE ${label} ${JSON.stringify(m)}`);
}

// Seed `n` more finished runs, each saved, copying the real run's start entry,
// an end with the real pause's outcome scaled, and the real pictures.
async function seed(page: Page, n: number, opts: { citeRun?: boolean } = {}): Promise<void> {
  const rec = await record(page);
  const start = rec.filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").at(0);
  const stop = rec.filter((e) => e.kind === "student-event" && e.name === "SimulationStopped").at(0);
  const savedRun = rec.find((e) => e.kind === "saved" && e.itemKind === "run");
  const pictures: string[] = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const open = indexedDB.open("hazbot.content.v1");
        open.onsuccess = () => {
          const all = open.result.transaction("pieces", "readonly").objectStore("pieces").getAll();
          all.onsuccess = () => {
            resolve(all.result.filter((x: any) => x.piece === "picture").map((x: any) => x.value));
            open.result.close();
          };
        };
      }),
  );
  const DROUGHT = ["No Drought", "Mild Drought", "Medium Drought", "Severe Drought"];
  let seq = rec.at(-1).seq;
  let at = rec.at(-1).at;
  const writes: [string, unknown][] = [];
  const pieces: { content: string; piece: string; value: string }[] = [];
  for (let k = 0; k < n; k++) {
    at += 7 * 60_000;
    const s = { ...structuredClone(start), seq: ++seq, at };
    s.data.zones = s.data.zones.map((z: any, i: number) => ({ ...z, droughtLevel: DROUGHT[(k + i * 2) % 4] }));
    const outcome = structuredClone(stop.data.outcome);
    for (const z of outcome.zones) z.burnedAcres = Math.round(z.burnedAcres * (1.5 + k * 0.7));
    const e = { ...structuredClone(stop), seq: ++seq, at: at + 60_000, name: "SimulationEnded", data: { reason: "ByItself", outcome } };
    const item = `run:${savedRun.sessionId}:${s.seq}`;
    const sv = { ...structuredClone(savedRun), seq: ++seq, at: at + 90_000, item, startedSeq: s.seq, pausedSeq: null, pieces: ["picture"] };
    writes.push([PREFIX + String(s.seq).padStart(10, "0"), s], [PREFIX + String(e.seq).padStart(10, "0"), e], [PREFIX + String(sv.seq).padStart(10, "0"), sv]);
    pieces.push({ content: item, piece: "picture", value: pictures[k % pictures.length]! });
  }
  if (opts.citeRun) {
    const think = rec.filter((e) => e.kind === "thinking" && e.box === "think").at(-1);
    const v = { ...structuredClone(think), seq: ++seq, at: at + 120_000, version: think.version + 1, previousSeq: think.seq, evidence: [{ kind: "run", run: 1 }] };
    writes.push([PREFIX + String(v.seq).padStart(10, "0"), v]);
  }
  await page.evaluate(
    ([w, p]) =>
      new Promise<void>((resolve, reject) => {
        for (const [k, v] of w as [string, unknown][]) localStorage.setItem(k, JSON.stringify(v));
        const open = indexedDB.open("hazbot.content.v1");
        open.onsuccess = () => {
          const tx = open.result.transaction("pieces", "readwrite");
          for (const x of p as unknown[]) tx.objectStore("pieces").put(x);
          tx.oncomplete = () => {
            open.result.close();
            resolve();
          };
          tx.onabort = () => reject(tx.error);
        };
      }),
    [writes, pieces] as const,
  );
  await page.reload({ waitUntil: "commit" });
  await ready(page);
}

test("design shots", async ({ page }) => {
  test.setTimeout(60 * 60_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/?page=a2p3&engine=causal", { waitUntil: "commit" });
  let sim = await ready(page);
  await clearCard(page);

  // ---- empty shelf; the box with no idea saved (the disabled hint)
  await shot(page, "01-empty", ["s1280", "s1440", "s1024"]);
  await panelShot(page, "01-empty-panel");
  await regionShot(page, "02-box-no-idea", "thinking-attach-open");

  // ---- the idea (for attaching later)
  await page.getByTestId("thinking-text").fill("Drier land makes the fire burn more of it.");
  await page.getByTestId("thinking-save-think").click();
  await expect(page.getByTestId("thinking-think-status")).toHaveText("Saved.");

  // ---- a run: offered while running, both while paused
  await placeSpark(page, sim, 0);
  await placeSpark(page, sim, 1);
  const startButton = sim.locator('[data-testid="start-button"]');
  await startButton.click();
  await page.mouse.move(5, 795);
  await expect(page.getByTestId("saved-runs-save-run")).toBeVisible({ timeout: 60_000 });
  await expect.poll(async () => (await simModel(page)).burned, { timeout: 300_000, intervals: [200] }).toBeGreaterThanOrEqual(60);
  await panelShot(page, "03-offered-running-panel");
  await startButton.click();
  await expect(page.getByTestId("saved-runs-save-moment")).toBeVisible({ timeout: 60_000 });
  await expect.poll(async () => (await h<any>(page, "savedRuns.status")).heldMoment?.picture ?? false, { timeout: 30_000 }).toBe(true);
  await clearCard(page);
  await shot(page, "04-offered-paused", ["s1280", "s1440", "s1024"]);
  await panelShot(page, "04-offered-paused-panel");

  // ---- saving (disabled): the transaction's completion is delayed 4 s
  await page.evaluate(() => {
    const d = Object.getOwnPropertyDescriptor(IDBTransaction.prototype, "oncomplete")!;
    (window as any).__dsOncomplete = d;
    Object.defineProperty(IDBTransaction.prototype, "oncomplete", {
      configurable: true,
      get() { return d.get!.call(this); },
      set(fn) { d.set!.call(this, fn ? (ev: Event) => setTimeout(() => fn.call(this, ev), 4000) : fn); },
    });
  });
  await page.getByTestId("saved-runs-save-moment").click();
  await expect(page.getByTestId("saved-runs-status")).toHaveText("Saving…");
  await panelShot(page, "05-saving-disabled-panel");
  await expect(page.getByTestId("saved-runs-status")).toHaveText("Saved.", { timeout: 30_000 });
  await page.evaluate(() => Object.defineProperty(IDBTransaction.prototype, "oncomplete", (window as any).__dsOncomplete));
  await shot(page, "06-one-card");
  await panelShot(page, "06-one-card-panel");

  // ---- a failed save (saved-runs.spec.ts's injection)
  await page.evaluate(() => {
    const P = IDBObjectStore.prototype as any;
    (window as any).__dsPut = P.put;
    P.put = function (this: IDBObjectStore, ...a: unknown[]) {
      const req = (window as any).__dsPut.apply(this, a);
      this.transaction.abort();
      return req;
    };
  });
  await page.getByTestId("saved-runs-save-run").click();
  await expect(page.getByTestId("saved-runs-status")).toHaveText("This run was not saved. The browser could not store it.", { timeout: 30_000 });
  await panelShot(page, "07-save-failed-panel");
  await shot(page, "07-save-failed");
  await page.evaluate(() => {
    (IDBObjectStore.prototype as any).put = (window as any).__dsPut;
  });
  await page.getByTestId("saved-runs-save-run").click();
  await expect(page.getByTestId("saved-runs-status")).toHaveText("Saved.", { timeout: 30_000 });
  await panelShot(page, "08-two-cards-panel");
  // Restart: closes the run in the record (nothing is offered then).
  await sim.locator('[data-testid="restart-button"]').click();
  await expect(page.getByTestId("saved-runs-save-run")).toBeHidden({ timeout: 60_000 });
  const first = page.getByTestId("saved-card").first();
  await first.locator("summary").click();
  await shot(page, "09-card-open", ["s1280", "s1440", "s1024"]);
  await panelShot(page, "09-card-open-panel");
  await page.getByTestId("saved-runs").getByTestId("saved-card-remove").first().scrollIntoViewIfNeeded();
  await panelShot(page, "09-card-open-scrolled-panel");
  await first.locator("summary").click();

  // ---- four cards (two seeded), and the attach controls
  await seed(page, 2);
  await clearCard(page);
  await expect(page.getByTestId("saved-card")).toHaveCount(4);
  await shot(page, "10-four-cards", ["s1280", "s1440", "s1024"]);
  await panelShot(page, "10-four-cards-panel");
  await page.getByTestId("thinking-attach-open").click();
  const picker = page.getByTestId("thinking-picker");
  const pick = (i: number) => picker.getByTestId("thinking-picker-item").nth(i);
  // Attach one first, so the picker then lists three.
  await pick(3).getByRole("checkbox").check();
  await pick(3).getByRole("combobox").selectOption("supports");
  await page.getByTestId("thinking-picker-attach").click();
  await page.getByTestId("thinking-attach-open").click();
  await expect(picker.getByTestId("thinking-picker-item")).toHaveCount(3);
  await pick(0).getByRole("checkbox").check();
  await pick(0).getByRole("combobox").selectOption("against");
  await pick(1).getByRole("checkbox").check();
  await regionShot(page, "11-picker-three", "thinking-picker-attach");
  await shot(page, "11-picker-three", ["s1280", "s1440", "s1024"]);
  await pick(1).getByRole("checkbox").uncheck();
  await page.getByTestId("thinking-picker-attach").click();
  await expect(page.getByTestId("thinking-attached-item")).toHaveCount(2);
  await regionShot(page, "12-attached-two", "thinking-attach-open");
  await shot(page, "12-attached-two", ["s1280", "s1440", "s1024"]);
  // The ask.
  await page.getByTestId("thinking-text").fill("Drier land makes the fire burn more of it, faster.");
  await page.getByTestId("thinking-save-think").click();
  await expect(page.getByTestId("thinking-ask")).toBeVisible();
  await regionShot(page, "13-ask", "thinking-ask");
  await page.getByTestId("thinking-ask-leave").click();
  await expect(page.getByTestId("thinking-ask")).toBeHidden();
  await page.locator('[data-testid="thinking-history"] summary').click();
  await regionShot(page, "14-history", "thinking-history-attached");
  await page.locator('[data-testid="thinking-history"] summary').click();

  // ---- ten cards (six more seeded) and a version citing run 1 by the old slot
  await seed(page, 6, { citeRun: true });
  await clearCard(page);
  await expect(page.getByTestId("saved-card")).toHaveCount(10);
  await shot(page, "15-ten-cards", ["s1280", "s1440", "s1024"]);
  await panelShot(page, "15-ten-cards-panel");
  await page.getByTestId("saved-runs-shelf").evaluate((l) => (l.scrollTop = l.scrollHeight));
  await panelShot(page, "15-ten-cards-scrolled-panel");
  const longOne = page.locator('[data-testid="saved-card"][data-status="moment"]');
  await longOne.locator("summary").click();
  await panelShot(page, "16-moment-open-panel");
  await longOne.locator("summary").click();
  await regionShot(page, "17-chosen-earlier", "thinking-old-citations");
  // Focus rings: a card's summary and the attach button, by keyboard.
  await page.getByTestId("saved-card").first().locator("summary").focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await panelShot(page, "18-focus-card-panel");
  expect(errors).toEqual([]);
});
