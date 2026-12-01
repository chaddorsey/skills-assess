// Plan 007, unit T3: the statement card on A2P5 ("The lay of the land",
// preset mountainTwoZoneFixedTerrain), `engine=causal`. Amendment 11's
// sequence with amendment 12's statement (ST-W-012):
//  1. one run completed as a student would (a spark in each zone through the
//     simulation's own Spark button and a click on the terrain, then Start);
//  2. ST-W-012 posed through the debug handle (until T5's policy row exists);
//  3. Wonder answered with a prediction in the plan's frame;
//  4. a second run with the spark at the BASE of the mountain in zone 1 and at
//     the TOP in zone 2 (Restart, Clear All, two sparks, Start; the engine's
//     own facts confirm the two positions);
//  5. Disagree answered citing that run (run 2).
// Then the record holds the posing and the two answers in that order with the
// expected fields, and no `action-dispatched` entry is of tier `operate`.
//
// Where the sparks go: the spec READS the terrain (the bridge's cell state:
// each cell's zone and elevation) and computes, for each cell away from the
// edges, how far it stands above or below the land around it, as the
// simulation's own topographic position index does (bands of 3, 8 and 15
// cells). It places the base spark on the lowest-standing cell of zone 1 and
// the top spark on the highest-standing cell of zone 2 that the camera shows,
// by clicking the projected pixel as a student would. Nothing is pressed for
// the student by Hazbot or the page.
import type { FrameLocator, Page } from "@playwright/test";
import { ACTION_SPECS, WILDFIRE_STATEMENTS, type ActionType } from "@hazbot/contracts";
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
const WORDS = WILDFIRE_STATEMENTS.find((r) => r.id === ST)!.words;
const RUN_LIMIT_MS = 40 * 60_000;
const BANDS = [3, 8, 15];
const PREDICTION = {
  if: "put the spark at the bottom of the slope",
  then: "the fire",
  will: "spread faster up the hill",
  because: "the flames are close to the plants above them",
};
const SENTENCE =
  "If I put the spark at the bottom of the slope, then the fire will spread faster up the hill because the flames are close to the plants above them.";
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
  await page.goto("/?page=a2p5&engine=causal", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.statement && !!(window as any).__hazbot?.engine, undefined, { timeout: 600_000 });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 600_000 });
  await h(page, "hazbotReady");
  expect(await h<any>(page, "engine.status")).toMatchObject({ page: "a2p5", active: true });
  // Nothing is posed at start.
  expect(await page.getByTestId("statement-card").count()).toBe(0);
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

// Restart and Clear All: a fresh terrain with no sparks, for the next run.
async function clearForNextRun(page: Page, sim: FrameLocator): Promise<void> {
  const restarts = (await h<any[]>(page, "events")).filter((e) => e.name === "SimulationRestarted").length;
  await sim.locator('[data-testid="restart-button"]').click();
  await expect
    .poll(async () => (await h<any[]>(page, "events")).filter((e) => e.name === "SimulationRestarted").length, { timeout: 60_000 })
    .toBeGreaterThan(restarts);
  await expect.poll(async () => (await sparkModel(page)).started, { timeout: 60_000 }).toBe(false);
  await clearAll(page, sim);
}

test.afterAll(() => {
  console.log(`STATEMENT-NOTES ${JSON.stringify(notes)}`);
});

test("A2P5: pose ST-W-012 after a run, wonder, run base and top, disagree citing that run", async ({ page }) => {
  test.setTimeout(3 * RUN_LIMIT_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page);
  const ref0 = await project(page, { x: 120, y: 80 });
  notes.refAtBoot = ref0 && { x: +ref0.x.toFixed(1), y: +ref0.y.toFixed(1) };

  // ---- where the base and the top are, read from the terrain
  const terrain = await cellState(page);
  const base0 = candidates(terrain, 0, "bottom");
  const top1 = candidates(terrain, 1, "top");
  const top0 = candidates(terrain, 0, "top");
  const base1 = candidates(terrain, 1, "bottom");
  notes.grid = terrain.grid;
  notes.zone0Base = base0.slice(0, 3);
  notes.zone1Top = top1.slice(0, 3);

  // ---- 1. a first run, as a student would (top in zone 1, base in zone 2)
  notes.run1Sparks = await placeSparks(page, sim, [top0, base1], "run1");
  await runToEnd(page, sim);
  expect((await h<any>(page, "engine.facts")).runs).toHaveLength(1);
  // What the engine's own statement row (T5) had done by now (diagnosis).
  notes.atPosing = (await record(page)).filter((e) => e.kind === "statement" || e.kind === "support").map((e) => ({ seq: e.seq, kind: e.kind, statementId: e.statementId, intent: e.intent, target: e.target, rung: e.ladderRung }));

  // ---- 2. the page poses the statement
  // T5's statement row has not posed by itself: it waits until no causal row
  // has anything to do, no episode is open and the quiet interval is over, and
  // run 1 is a fair test of spark position, so at its end row 4 (a fire of
  // 6,000 acres or more: the graph-tab episode) or row 8 (a smaller fire: the
  // seek-evidence ask) opens an episode first; the debug posing a few seconds
  // after the run ends is therefore the visit's one posing.
  expect((await record(page)).filter((e) => e.kind === "statement"), "nothing posed before the debug posing").toEqual([]);
  const posed = await h<{ statementId: string; posedSeq: number }>(page, "statement.pose", ST);
  expect(posed.statementId).toBe(ST);
  const card = page.getByTestId("statement-card");
  await expect(card).toBeVisible();
  await expect(page.getByTestId("statement-card-text")).toHaveText(WORDS);
  await expect(card.getByRole("group", { name: "Agree, disagree or wonder" }).getByRole("button")).toHaveText(["Agree", "Disagree", "Wonder"]);
  // A run is complete, so all three are offered.
  for (const b of ["agree", "disagree", "wonder"]) await expect(page.getByTestId(`statement-${b}`)).toBeEnabled();
  await expect(page.getByTestId("statement-no-run")).toBeHidden();

  // ---- 3. Wonder, by keyboard into the frame
  await page.getByTestId("statement-wonder").click();
  await expect(page.getByTestId("statement-frame-if")).toBeFocused();
  await expect(card.getByRole("group", { name: "If I ____, then ____ will ____ because ____" })).toBeVisible();
  await card.getByRole("textbox", { name: "If I", exact: true }).fill(PREDICTION.if);
  await card.getByRole("textbox", { name: "then", exact: true }).fill(PREDICTION.then);
  await card.getByRole("textbox", { name: "will", exact: true }).fill(PREDICTION.will);
  await card.getByRole("textbox", { name: "because", exact: true }).fill(PREDICTION.because);
  await page.getByTestId("statement-save-prediction").click();
  await expect(page.getByTestId("statement-status")).toHaveText("Saved. You can answer again.");
  await expect(card).toHaveClass(/statement-card-quiet/);

  // ---- 4. the base-and-top run
  await clearForNextRun(page, sim);
  notes.run2Sparks = await placeSparks(page, sim, [base0, top1], "run2");
  await runToEnd(page, sim);
  const facts = await h<any>(page, "engine.facts");
  expect(facts.runs).toHaveLength(2);
  const run2 = facts.runs[1];
  notes.run2Positions = run2.setup.sparks.map((s: any) => ({ zone: s.zoneIndex, position: s.position }));
  expect(run2.setup.sparks.map((s: any) => [s.zoneIndex, s.position])).toEqual([
    [0, "bottom"],
    [1, "top"],
  ]);

  // ---- 5. Disagree, citing that run
  await page.getByTestId("statement-disagree").click();
  await expect(page.getByTestId("statement-run")).toBeFocused();
  await card.getByRole("combobox", { name: "Which run is your evidence?" }).selectOption(String(run2.run));
  await page.getByTestId("statement-use-run").click();
  await expect(page.getByTestId("statement-status")).toHaveText("Saved. You can answer again.");

  // ---- the record
  const rec = await record(page);
  notes.timeline = rec
    .filter((e) => (e.kind === "student-event" && /^(Spark|Simulation|ChartTab)/.test(e.name)) || (e.kind === "action-dispatched" && ["openGraph", "view", "closeGraph", "restoreView"].includes(e.action.type)) || e.kind === "statement")
    .map((e) => `${e.seq} ${e.kind === "student-event" ? e.name : e.kind === "statement" ? `statement:${e.response ?? "posed"}` : e.action.type}`);
  notes.statementsAndSupports = rec.filter((e) => e.kind === "statement" || e.kind === "support").map((e) => ({ seq: e.seq, kind: e.kind, statementId: e.statementId, response: e.response, intent: e.intent, target: e.target, rung: e.ladderRung }));
  const statements = rec.filter((e) => e.kind === "statement");
  expect(statements).toHaveLength(3);
  const [posing, wonder, disagree] = statements;
  expect(posing).toEqual({
    seq: posed.posedSeq,
    at: expect.any(Number),
    rung: "a2p5",
    kind: "statement",
    statementId: ST,
    presenter: "activity",
    words: WORDS,
    response: null,
    supportSeq: null,
  });
  expect(wonder).toEqual({
    seq: expect.any(Number),
    at: expect.any(Number),
    rung: "a2p5",
    kind: "statement",
    statementId: ST,
    posedSeq: posed.posedSeq,
    response: "wonder",
    evidence: [],
    prediction: { text: SENTENCE, frame: null },
    assistance: "prompted-content",
    supportSeq: null,
  });
  expect(disagree).toEqual({
    seq: expect.any(Number),
    at: expect.any(Number),
    rung: "a2p5",
    kind: "statement",
    statementId: ST,
    posedSeq: posed.posedSeq,
    response: "disagree",
    evidence: [{ kind: "run", run: 2 }],
    prediction: null,
    assistance: "prompted-content",
    supportSeq: null,
  });
  // In order, around the runs: run 1 ended before the posing; the wonder came
  // before run 2 started; the disagree after run 2 ended.
  const ends = rec.filter((e) => e.kind === "student-event" && e.name === "SimulationEnded" && e.data?.reason === "ByItself");
  expect(run2.endedSeq).toBe(ends.at(-1).seq);
  expect(facts.runs[0].endedSeq).toBeLessThan(posing.seq);
  expect(posing.seq).toBeLessThan(wonder.seq);
  expect(wonder.seq).toBeLessThan(run2.startedSeq);
  expect(run2.endedSeq).toBeLessThan(disagree.seq);

  // The visit's one posing is the debug posing, so T5's statement row
  // started no episode on a statement (no support targets an idea).
  expect(rec.filter((e) => e.kind === "support" && /^ST-/.test(String(e.target)))).toEqual([]);
  // No action of tier `operate` was dispatched; none was even asked for.
  const dispatched = rec.filter((e) => e.kind === "action-dispatched");
  const tiers = dispatched.map((e) => ACTION_SPECS[e.action.type as ActionType].tier);
  notes.dispatchedTiers = [...new Set(tiers)];
  expect(tiers).not.toContain("operate");
  expect(rec.filter((e) => e.kind === "action-rejected" && e.action?.type === "operate")).toEqual([]);
  // Every stream event of the two runs is the student's.
  expect(rec.filter((e) => e.kind === "student-event" && e.actor !== "student" && /^Simulation|^Spark/.test(e.name))).toEqual([]);
  expect(errors).toEqual([]);
});
