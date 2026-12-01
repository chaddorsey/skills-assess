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

// One spark per target, in order, through the simulation's own Spark button
// and a click on the terrain. A click that lands more than two cells from its
// target (the cell hidden behind a ridge, say) is undone with Clear All and
// the next candidate is tried. Returns the cells the sparks landed on.
async function placeSparks(page: Page, sim: FrameLocator, lists: (Point & { standing: number })[][]): Promise<Point[]> {
  const next = lists.map(() => 0);
  for (let attempt = 1; attempt <= 8; attempt++) {
    const placed: Point[] = [];
    let missed = -1;
    for (let i = 0; i < lists.length; i++) {
      let target = lists[i]![next[i]!]!;
      let at = await h<{ x: number; y: number; visible: boolean } | null>(page, "bridge.projectCell", { x: target.x, y: target.y });
      while (!at?.visible) {
        next[i]!++;
        target = lists[i]![next[i]!]!;
        at = await h(page, "bridge.projectCell", { x: target.x, y: target.y });
      }
      const before = (await cellState(page)).sparks.length;
      await sim.locator('[data-testid="spark-button"]').click();
      await expect(sim.locator('[data-testid="spark-button"]')).toBeDisabled();
      await page.mouse.click(at.x, at.y);
      await expect.poll(async () => (await cellState(page)).sparks.length, { timeout: 60_000 }).toBe(before + 1);
      const spark = (await cellState(page)).sparks.at(-1)!;
      if (Math.abs(spark.x - target.x) > 2 || Math.abs(spark.y - target.y) > 2) {
        missed = i;
        break;
      }
      placed.push(spark);
    }
    if (missed < 0) return placed;
    next[missed]!++;
    await sim.locator('[data-testid="clear-all-button"]').click();
    await expect
      .poll(async () => ((await h<boolean>(page, "bridge.ready")) ? (await cellState(page)).sparks.length : -1), { timeout: 60_000 })
      .toBe(0);
  }
  throw new Error("could not place the sparks on their cells in eight tries");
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
  await sim.locator('[data-testid="restart-button"]').click();
  await expect.poll(async () => (await h<any[]>(page, "events")).map((e) => e.name), { timeout: 60_000 }).toContain("SimulationRestarted");
  await sim.locator('[data-testid="clear-all-button"]').click();
  await expect
    .poll(async () => ((await h<boolean>(page, "bridge.ready")) ? (await cellState(page)).sparks.length : -1), { timeout: 60_000 })
    .toBe(0);
}

test.afterAll(() => {
  console.log(`STATEMENT-NOTES ${JSON.stringify(notes)}`);
});

test("A2P5: pose ST-W-012 after a run, wonder, run base and top, disagree citing that run", async ({ page }) => {
  test.setTimeout(3 * RUN_LIMIT_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page);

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
  notes.run1Sparks = await placeSparks(page, sim, [top0, base1]);
  await runToEnd(page, sim);
  expect((await h<any>(page, "engine.facts")).runs).toHaveLength(1);

  // ---- 2. the page poses the statement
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
  notes.run2Sparks = await placeSparks(page, sim, [base0, top1]);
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
