// Plan 010, unit C10: citing two runs in one answer, and (behind the page
// switch `certainty=1`, off by default) the certainty question, on A2P5 ("The
// lay of the land", preset mountainTwoZoneFixedTerrain), `engine=causal`.
// Modelled on statement.spec.ts (plan 007, T3), whose helpers are copied here
// unchanged except that `boot` takes the query string: a spec file cannot be
// imported without registering its test, and statement.spec.ts stays
// unedited.
//
// Test 1, switch off: run 1 (top in zone 1, base in zone 2), ST-W-012 posed
// through the debug handle, run 2 (base in zone 1, top in zone 2: the two runs
// differ in where the sparks stand on the slope, the set-up ST-W-012 is
// about), then Disagree citing run 2 and run 1, in that order. The record's
// answer holds both run refs in the order chosen and no certainty; the idea
// state files one `refutes` item for it under ST-W-012's node; no certainty
// control is on the card.
// Test 2, switch on: the same runs; Wonder before run 2 with "A little sure";
// after run 2 Disagree citing both with "Fairly sure"; then Agree citing run 2
// with the question skipped. The first two entries carry their certainty; the
// skipped one has no `certainty` key.
//
// Nothing is pressed for the student by Hazbot or the page; sparks and Start
// are the student's, through the simulation's own controls.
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

async function boot(page: Page, search = "?page=a2p5&engine=causal"): Promise<FrameLocator> {
  await page.goto(`/${search}`, { waitUntil: "commit" });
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
  console.log(`STATEMENT-TWO-RUNS-NOTES ${JSON.stringify(notes)}`);
});

const NODE = WILDFIRE_STATEMENTS.find((r) => r.id === ST)!.nodeId;
const ANSWER_KEYS = ["seq", "at", "rung", "kind", "statementId", "posedSeq", "response", "evidence", "prediction", "assistance", "supportSeq"];

// Boot, run 1 as a student would, and pose ST-W-012; returns the posing.
async function runOneThenPose(page: Page, sim: FrameLocator, label: string) {
  const terrain = await cellState(page);
  const lists = {
    base0: candidates(terrain, 0, "bottom"),
    top1: candidates(terrain, 1, "top"),
    top0: candidates(terrain, 0, "top"),
    base1: candidates(terrain, 1, "bottom"),
  };
  notes[`${label}.run1Sparks`] = await placeSparks(page, sim, [lists.top0, lists.base1], `${label}.run1`);
  await runToEnd(page, sim);
  expect((await h<any>(page, "engine.facts")).runs).toHaveLength(1);
  expect((await record(page)).filter((e) => e.kind === "statement"), "nothing posed before the debug posing").toEqual([]);
  const posed = await h<{ statementId: string; posedSeq: number }>(page, "statement.pose", ST);
  expect(posed.statementId).toBe(ST);
  await expect(page.getByTestId("statement-card")).toBeVisible();
  await expect(page.getByTestId("statement-card-text")).toHaveText(WORDS);
  return { posed, lists };
}

// Run 2: base in zone 1, top in zone 2; checks the engine's own facts.
async function runTwo(page: Page, sim: FrameLocator, lists: Awaited<ReturnType<typeof runOneThenPose>>["lists"], label: string) {
  await clearForNextRun(page, sim);
  notes[`${label}.run2Sparks`] = await placeSparks(page, sim, [lists.base0, lists.top1], `${label}.run2`);
  await runToEnd(page, sim);
  const facts = await h<any>(page, "engine.facts");
  expect(facts.runs).toHaveLength(2);
  const [run1, run2] = facts.runs;
  notes[`${label}.positions`] = facts.runs.map((r: any) => r.setup.sparks.map((s: any) => [s.zoneIndex, s.position]));
  // The two runs differ in the set-up: where the sparks stand on the slope.
  expect(run2.setup.sparks.map((s: any) => [s.zoneIndex, s.position])).toEqual([
    [0, "bottom"],
    [1, "top"],
  ]);
  expect(run1.setup.sparks.map((s: any) => [s.zoneIndex, s.position])).not.toEqual(run2.setup.sparks.map((s: any) => [s.zoneIndex, s.position]));
  return { run1, run2 };
}

// Disagree or agree, citing the runs given (one or two), in that order.
async function cite(page: Page, response: "agree" | "disagree", runs: readonly number[], certaintyTestId: string | null) {
  const card = page.getByTestId("statement-card");
  await page.getByTestId(`statement-${response}`).click();
  await expect(page.getByTestId("statement-run")).toBeFocused();
  await card.getByRole("combobox", { name: "Which run is your evidence?" }).selectOption(String(runs[0]));
  if (runs.length > 1) {
    await card.getByRole("combobox", { name: "A second run, if you want to use two" }).selectOption(String(runs[1]));
    await expect(page.getByTestId("statement-use-run")).toHaveText("Use these runs");
  }
  if (certaintyTestId) await page.getByTestId(certaintyTestId).check();
  await page.getByTestId("statement-use-run").click();
  await expect(page.getByTestId("statement-status")).toHaveText("Saved. You can answer again.");
}

// No action of tier `operate`; every run event the student's.
function noOperate(rec: any[]) {
  const tiers = rec.filter((e) => e.kind === "action-dispatched").map((e) => ACTION_SPECS[e.action.type as ActionType].tier);
  expect(tiers).not.toContain("operate");
  expect(rec.filter((e) => e.kind === "action-rejected" && e.action?.type === "operate")).toEqual([]);
  expect(rec.filter((e) => e.kind === "student-event" && e.actor !== "student" && /^Simulation|^Spark/.test(e.name))).toEqual([]);
}

test("A2P5: two runs, then Disagree citing both in the order chosen; the idea state files it (certainty switch off)", async ({ page }) => {
  test.setTimeout(3 * RUN_LIMIT_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page);
  const { posed, lists } = await runOneThenPose(page, sim, "off");
  const card = page.getByTestId("statement-card");
  const { run1, run2 } = await runTwo(page, sim, lists, "off");

  await page.getByTestId("statement-disagree").click();
  // Switch off: no certainty control anywhere on the card.
  await expect(card.locator(".statement-card-certainty")).toHaveCount(0);
  await expect(card.locator("input[type=radio]")).toHaveCount(0);
  await page.getByTestId("statement-cite-back").click();
  await cite(page, "disagree", [run2.run, run1.run], null);

  const rec = await record(page);
  const statements = rec.filter((e) => e.kind === "statement");
  notes.offStatements = statements.map((e) => ({ seq: e.seq, response: e.response, evidence: e.evidence }));
  expect(statements).toHaveLength(2);
  const [posing, disagree] = statements;
  expect(posing.seq).toBe(posed.posedSeq);
  expect(disagree).toEqual({
    seq: expect.any(Number),
    at: expect.any(Number),
    rung: "a2p5",
    kind: "statement",
    statementId: ST,
    posedSeq: posed.posedSeq,
    response: "disagree",
    evidence: [
      { kind: "run", run: 2 },
      { kind: "run", run: 1 },
    ],
    prediction: null,
    assistance: "prompted-content",
    supportSeq: null,
  });
  expect(Object.keys(disagree)).toEqual(ANSWER_KEYS);
  expect(run2.endedSeq).toBeLessThan(disagree.seq);

  // The idea state: one `refutes` item for that answer under ST-W-012's node.
  const state = await h<any>(page, "engine.state");
  notes.offIdeas = state.ideas?.[NODE];
  expect(state.ideas[NODE].status).toBe("observed");
  expect(state.ideas[NODE].items.filter((i: any) => i.kind === "response")).toEqual([
    { seq: disagree.seq, page: "a2p5", assistance: "prompted-content", kind: "response", polarity: "refutes", statementId: ST },
  ]);

  noOperate(rec);
  expect(errors).toEqual([]);
});

// Plan 020, unit PA2 (named edit): certainty=1 is RETIRED (the owner's fix 5, "And do 5's suggestions."; docs/completion/020-PA2.md): the switch is an inert no-op, so this path cannot be reached from a page's URL. Skipped; its code is kept for a later removal.
test.skip("A2P5 with certainty=1: a certainty is recorded on the entry it qualifies; skipping it leaves the field absent", async ({ page }) => {
  test.setTimeout(3 * RUN_LIMIT_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page, "?page=a2p5&engine=causal&certainty=1");
  const { posed, lists } = await runOneThenPose(page, sim, "on");
  const card = page.getByTestId("statement-card");

  // Before run 2: Wonder, with "A little sure".
  await page.getByTestId("statement-wonder").click();
  await expect(page.getByTestId("statement-frame-if")).toBeFocused();
  const frameCertainty = page.getByTestId("statement-frame-certainty");
  await expect(frameCertainty).toBeVisible();
  await expect(frameCertainty.getByRole("radio")).toHaveCount(4);
  await card.getByRole("textbox", { name: "If I", exact: true }).fill(PREDICTION.if);
  await card.getByRole("textbox", { name: "then", exact: true }).fill(PREDICTION.then);
  await card.getByRole("textbox", { name: "will", exact: true }).fill(PREDICTION.will);
  await card.getByRole("textbox", { name: "because", exact: true }).fill(PREDICTION.because);
  await frameCertainty.getByRole("radio", { name: "A little sure" }).check();
  await page.getByTestId("statement-save-prediction").click();
  await expect(page.getByTestId("statement-status")).toHaveText("Saved. You can answer again.");

  const { run1, run2 } = await runTwo(page, sim, lists, "on");

  // After run 2: Disagree citing both, "Fairly sure"; then Agree citing run 2, skipped.
  await cite(page, "disagree", [run2.run, run1.run], "statement-cite-certainty-fairly-sure");
  await cite(page, "agree", [run2.run], null);

  const rec = await record(page);
  const statements = rec.filter((e) => e.kind === "statement");
  notes.onStatements = statements.map((e) => ({ seq: e.seq, response: e.response, evidence: e.evidence, certainty: e.certainty }));
  expect(statements).toHaveLength(4);
  const [posing, wonder, disagree, agree] = statements;
  expect(posing.seq).toBe(posed.posedSeq);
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
    certainty: "a-little-sure",
  });
  expect(wonder.seq).toBeLessThan(run2.startedSeq);
  expect(disagree).toEqual({
    seq: expect.any(Number),
    at: expect.any(Number),
    rung: "a2p5",
    kind: "statement",
    statementId: ST,
    posedSeq: posed.posedSeq,
    response: "disagree",
    evidence: [
      { kind: "run", run: 2 },
      { kind: "run", run: 1 },
    ],
    prediction: null,
    assistance: "prompted-content",
    supportSeq: null,
    certainty: "fairly-sure",
  });
  expect(run2.endedSeq).toBeLessThan(disagree.seq);
  // Skipped: no certainty key at all.
  expect(Object.keys(agree)).toEqual(ANSWER_KEYS);
  expect(agree).toMatchObject({ response: "agree", evidence: [{ kind: "run", run: 2 }] });
  expect("certainty" in agree).toBe(false);

  noOperate(rec);
  expect(errors).toEqual([]);
});
