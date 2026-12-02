// Plan 007, unit T7: the inspector's Ideas tab on A2P5 ("The lay of the
// land"), `engine=causal&inspect=1`. One completed run (a spark in each zone
// through the simulation's own Spark button and a click on the terrain, then
// Start), ST-W-012 posed through the debug handle, Wonder answered with a
// prediction; then the Ideas tab shows node MC-W-gravity with one item
// (response, prediction) whose seq is the answer's seq in the record, and the
// posing with its answer. Helpers are copied from statement.spec.ts (a spec
// file cannot be imported without registering its test).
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
const SIM = '[data-testid="sim-frame"]';
const ST = "ST-W-012";
const NODE = "MC-W-gravity";
const WORDS = WILDFIRE_STATEMENTS.find((r) => r.id === ST)!.words;
const RUN_LIMIT_MS = 40 * 60_000;
const BANDS = [3, 8, 15];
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

// Each candidate cell of `zone`, with its standing (elevation minus the mean
// elevation within each band, averaged over the bands), most extreme first.
function candidates(s: CellState, zone: number, want: "top" | "bottom"): (Point & { standing: number })[] {
  const { gridWidth: W, gridHeight: H } = s.grid;
  const at = (x: number, y: number) => s.elevation[y * W + x]!;
  const R = Math.max(...BANDS);
  const out: (Point & { standing: number })[] = [];
  for (let y = R + 1; y < H - R - 1; y += 2) {
    for (let x = R + 1; x < W - R - 1; x += 2) {
      // Away from the zone's edge: every cell within 4 is the same zone.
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
  return out.sort((a, b) => (want === "top" ? b.standing - a.standing : a.standing - b.standing));
}

async function boot(page: Page): Promise<FrameLocator> {
  await page.goto("/?page=a2p5&engine=causal&inspect=1", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.statement && !!(window as any).__hazbot?.engine, undefined, { timeout: 600_000 });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 600_000 });
  await h(page, "hazbotReady");
  expect(await h<any>(page, "engine.status")).toMatchObject({ page: "a2p5", active: true });
  return sim;
}

interface Projected { x: number; y: number; visible: boolean }
const project = (page: Page, cell: Point): Promise<Projected | null> => h<Projected | null>(page, "bridge.projectCell", { x: cell.x, y: cell.y });
const simFrame = (page: Page) => {
  const f = page.frames().find((x) => x.url().includes("/sim/wildfire-model/index.html"));
  if (!f) throw new Error("simulation frame not found");
  return f;
};
// The simulation's own model, read only: whether a spark can be added now.
const sparkModel = (page: Page): Promise<{ started: boolean; sparks: number; remaining: number }> =>
  simFrame(page).evaluate(() => {
    const s = (window as any).sim;
    return { started: !!s.simulationStarted, sparks: s.sparks.length, remaining: s.remainingSparks };
  });

// What sits under a page point: on our page (it must be the simulation's
// iframe, nothing of ours over it) and inside the simulation (its canvas).
async function under(page: Page, p: Point): Promise<{ page: string; sim: string }> {
  const onPage = await page.evaluate(([x, y]) => {
    const e = document.elementFromPoint(x!, y!) as HTMLElement | null;
    return e ? `${e.tagName}${e.dataset?.testid ? `[${e.dataset.testid}]` : ""}` : "none";
  }, [p.x, p.y]);
  const box = (await page.locator(SIM).boundingBox())!;
  const inSim = await simFrame(page).evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.tagName ?? "none", [p.x - box.x, p.y - box.y]);
  return { page: onPage, sim: inSim };
}

// The cell's pixel once the camera has stopped moving: two readings 300 ms
// apart within half a pixel (an engine `view` may be flying the camera).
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

// Whether the simulation's graph panel is open (ChartTabShown is the last of
// the two panel events in the stream).
const graphOpen = async (page: Page): Promise<boolean> => {
  const names = (await h<any[]>(page, "events")).map((e) => e.name).filter((n: string) => n === "ChartTabShown" || n === "ChartTabHidden");
  return names.at(-1) === "ChartTabShown";
};

// Recent record entries, compactly, for a diagnosis.
const recent = async (page: Page, sinceAt: number): Promise<string[]> =>
  (await record(page))
    .filter((e) => e.at >= sinceAt)
    .map((e) => `${e.seq}@${e.at - sinceAt}ms ${e.kind}${e.name ? `:${e.name}` : ""}${e.action ? `:${e.action.type}` : ""}${e.intent ? `:${e.intent}/${e.target}/r${e.ladderRung}` : ""}`);

// One spark on `target`, as a student places it: press Spark when the
// simulation can take a spark, wait until it is in spark mode, then click the
// cell's pixel once the camera is still and nothing covers it. If no spark
// appears, the same student action is taken again (press Spark again if the
// simulation left spark mode, else click again), at most four times; every
// miss is written to the notes with what was under the point and what the
// record shows. Returns the spark, or null when the cell is not on screen.
async function placeOne(page: Page, sim: FrameLocator, target: Point, label: string): Promise<Point | null> {
  const button = sim.locator('[data-testid="spark-button"]');
  const misses: unknown[] = [];
  for (let tries = 1; tries <= 4; tries++) {
    const before = await sparkModel(page);
    expect(before.started, "no run is open while sparks are placed").toBe(false);
    expect(before.remaining, "the simulation can take another spark").toBeGreaterThan(0);
    // Spark mode: press the button only when it is really enabled (a disabled
    // button ignores the press, and then "disabled" proves nothing).
    if (!(await button.isDisabled())) {
      await button.click();
      await expect(button).toBeDisabled();
    } else {
      // Disabled with sparks to spare and no run open: still in spark mode
      // from the previous try (a click that placed nothing leaves it on).
      await expect.poll(async () => (await button.isDisabled()) && !(await sparkModel(page)).started).toBe(true);
    }
    const at = await steadyPoint(page, target);
    if (!at?.visible) {
      notes[`${label}.offscreen`] = target;
      return null;
    }
    // Something over the cell's pixel (the simulation's own graph panel, which
    // the engine's graph-tab ladder opens at rung 4, slides over the right of
    // the terrain): a student would not click there; the next candidate is used.
    const what = await under(page, at);
    // Evidence for the diagnosis (T3.md): where a fixed cell in the middle of
    // the terrain projects now, and whether the graph panel is open.
    const ref = await project(page, { x: 120, y: 80 });
    notes[`${label}.clickedAt`] = { target, at: { x: +at.x.toFixed(1), y: +at.y.toFixed(1) }, under: what, ref: ref && { x: +ref.x.toFixed(1), y: +ref.y.toFixed(1) }, graphOpen: await graphOpen(page) };
    if (what.sim !== "CANVAS" || !what.page.startsWith("IFRAME")) {
      notes[`${label}.covered`] = { target, at, under: what };
      return null;
    }
    const t0 = Date.now();
    const clickedAt = (await record(page)).at(-1)?.at ?? 0;
    await page.mouse.click(at.x, at.y);
    try {
      await expect.poll(async () => (await sparkModel(page)).sparks, { timeout: 15_000 }).toBe(before.sparks + 1);
      if (misses.length) notes[`${label}.misses`] = misses;
      return (await cellState(page)).sparks.at(-1)!;
    } catch {
      misses.push({
        try: tries,
        clicked: at,
        under: what,
        afterMs: Date.now() - t0,
        buttonDisabled: await button.isDisabled(),
        model: await sparkModel(page),
        nowAt: await project(page, target),
        record: await recent(page, clickedAt),
      });
      notes[`${label}.misses`] = misses;
    }
  }
  throw new Error(`${label}: no spark appeared after four tries: ${JSON.stringify(misses)}`);
}

// One spark per target list, in order. A spark that lands more than two cells
// from its target (the cell hidden behind a ridge, say) is undone with Clear
// All and the next candidate is tried; so is a cell the camera does not show.
// Returns the cells the sparks landed on.
async function placeSparks(page: Page, sim: FrameLocator, lists: (Point & { standing: number })[][], label: string): Promise<Point[]> {
  const next = lists.map(() => 0);
  for (let attempt = 1; attempt <= 8; attempt++) {
    const placed: Point[] = [];
    let missed = -1;
    for (let i = 0; i < lists.length && missed < 0; i++) {
      for (;;) {
        const target = lists[i]![next[i]!]!;
        const spark = await placeOne(page, sim, target, `${label}.zone${i}.attempt${attempt}.c${next[i]}`);
        if (spark === null) {
          // Not on screen, or covered: nothing was placed; try the zone's next candidate.
          notes[`${label}.zone${i}.skipped`] = [...((notes[`${label}.zone${i}.skipped`] as unknown[]) ?? []), { target, landed: null }];
          next[i]!++;
          if (next[i]! >= 40) throw new Error(`${label}: no usable candidate cell in zone ${i}`);
          continue;
        }
        if (Math.abs(spark.x - target.x) > 2 || Math.abs(spark.y - target.y) > 2) {
          notes[`${label}.zone${i}.skipped`] = [...((notes[`${label}.zone${i}.skipped`] as unknown[]) ?? []), { target, landed: spark }];
          missed = i;
        } else placed.push(spark);
        break;
      }
    }
    if (missed < 0) return placed;
    next[missed]!++;
    if ((await sparkModel(page)).sparks > 0) await clearAll(page, sim);
  }
  throw new Error("could not place the sparks on their cells in eight tries");
}

// The simulation's own Clear All; then wait until its model holds no spark
// and the bridge reads it again.
async function clearAll(page: Page, sim: FrameLocator): Promise<void> {
  await sim.locator('[data-testid="clear-all-button"]').click();
  await expect
    .poll(async () => ((await h<boolean>(page, "bridge.ready")) ? (await cellState(page)).sparks.length : -1), { timeout: 60_000 })
    .toBe(0);
  await expect.poll(async () => (await sparkModel(page)).sparks).toBe(0);
}

// Start, and wait for the run to burn out by itself.
async function runToEnd(page: Page, sim: FrameLocator): Promise<void> {
  const before = (await h<any[]>(page, "events")).filter((e) => e.name === "SimulationEnded").length;
  await sim.locator('[data-testid="start-button"]').click();
  await page.mouse.move(640, 780); // parked on the page margin, off every control
  await expect
    .poll(async () => (await h<any[]>(page, "events")).filter((e) => e.name === "SimulationEnded").length, { timeout: RUN_LIMIT_MS, intervals: [2000] })
    .toBeGreaterThan(before);
  const ended = (await h<any[]>(page, "events")).filter((e) => e.name === "SimulationEnded").at(-1);
  expect(ended.data.reason).toBe("ByItself");
}

test("A2P5: the Ideas tab shows MC-W-gravity with the Wonder answer's seq, and the posing with its answer", async ({ page }) => {
  test.setTimeout(2 * RUN_LIMIT_MS);
  const sim = await boot(page);
  const terrain = await cellState(page);
  await placeSparks(page, sim, [candidates(terrain, 0, "top"), candidates(terrain, 1, "bottom")], "run1");
  await runToEnd(page, sim);
  expect((await h<any>(page, "engine.facts")).runs).toHaveLength(1);

  const posed = await h<{ statementId: string; posedSeq: number }>(page, "statement.pose", ST);
  expect(posed.statementId).toBe(ST);
  const card = page.getByTestId("statement-card");
  await expect(card).toBeVisible();
  await page.getByTestId("statement-wonder").click();
  await expect(page.getByTestId("statement-frame-if")).toBeFocused();
  await card.getByRole("textbox", { name: "If I", exact: true }).fill("put the spark at the bottom of the slope");
  await card.getByRole("textbox", { name: "then", exact: true }).fill("the fire");
  await card.getByRole("textbox", { name: "will", exact: true }).fill("spread faster up the hill");
  await card.getByRole("textbox", { name: "because", exact: true }).fill("the flames are close to the plants above them");
  await page.getByTestId("statement-save-prediction").click();
  await expect(page.getByTestId("statement-status")).toHaveText("Saved. You can answer again.");

  const answer = (await record(page)).filter((e) => e.kind === "statement" && e.response === "wonder");
  expect(answer).toHaveLength(1);
  const answerSeq: number = answer[0].seq;

  await page.getByTestId("inspector-tab-ideas").click();
  const panel = page.getByTestId("inspector-panel-ideas");
  const node = panel.locator(`[data-testid="inspector-ideas-node"][data-node="${NODE}"]`);
  await expect(node).toHaveAttribute("data-observed", "true");
  await expect(node).toContainText("misconception");
  const items = node.getByTestId("inspector-ideas-item");
  await expect(items).toHaveCount(1);
  await expect(items.first()).toHaveAttribute("data-seq", String(answerSeq));
  await expect(items.first()).toContainText(`#${answerSeq} page a2p5; response; prediction; ${ST}`);

  const posing = panel.locator(`[data-testid="inspector-ideas-posing"][data-seq="${posed.posedSeq}"]`);
  await expect(posing).toContainText(ST);
  await expect(posing).toContainText(WORDS);
  await expect(posing).toContainText("activity");
  const answers = posing.getByTestId("inspector-ideas-answer");
  await expect(answers).toHaveCount(1);
  await expect(answers.first()).toHaveAttribute("data-seq", String(answerSeq));
  await expect(answers.first()).toContainText("wonder; runs cited: none; prediction given");
  // Clicking the item's seq goes to that entry in the record.
  await items.first().getByRole("button").click();
  await expect(page.getByTestId("inspector-panel-record").locator(`tr[data-seq="${answerSeq}"]`)).toBeVisible();
});
