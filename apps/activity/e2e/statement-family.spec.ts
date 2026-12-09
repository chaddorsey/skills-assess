// Plan 007, unit T6: the T3 spec (statement.spec.ts, which this file does not
// change) with a FAMILY MEMBER as the poser. A2P5 ("The lay of the land"),
// `engine=causal`, the family on the page (`family=1`: chick, crocodile and
// rabbit), and (plan 018 FT2) the test switch `signs=1`: the single sign is
// retired from the product (the owner, 2026-12-06) and kept behind it. Amendment 11's sequence with amendment 12's statement (ST-W-012):
//  1. one run completed as a student would (a spark in each zone through the
//     simulation's own Spark button and a click on the terrain, then Start);
//  2. ST-W-012 posed THROUGH THE FAMILY with the debug handle's
//     `statement.poseByFamily(id)`: the page's real dispatcher, source
//     `rules`, `familyEnter` for the chick and then `showSigns` with one sign
//     (the chick, idea ST-W-012, the generated table's words). The posing is
//     appended once the sign's action is in the record. No card is shown yet;
//  3. the student PICKS the chick's sign (a click on its board's hit area);
//     the pick is recorded (`sign-pick`) and the statement card opens;
//  4. Wonder answered with a prediction in the plan's frame;
//  5. a second run with the spark at the BASE in zone 1 and the TOP in zone 2;
//  6. Disagree answered citing that run (run 2).
// The record then holds, in order: the sign's `action-dispatched` entry, the
// posing with `presenter: "sibling"` naming the chick and that entry, the
// `sign-pick` whose idea is ST-W-012, and the two answers tied to the posing;
// and no `action-dispatched` entry is of tier `operate`.
//
// What this spec does NOT exercise: the engine's own choice to pose (T5's
// statement row) and the ask-rung support it poses through, whose presenter
// is `sibling` with the family on. The debug posing has no support
// (`supportSeq: null`), as T3's debug posing has none. That path is covered by
// unit tests (src/engine/statements-family.engine.test.ts, with the real
// dispatcher and a fake family). It also does not assert a held pose
// (plan 007 amendments 5 and 10: not needed for T6).
//
// The spark-placement helpers are copied from statement.spec.ts (importing a
// spec file would register its tests); only `boot` differs (the URL and the
// family). Where the sparks go is explained there.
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
  // Plan 018 FT2 (changed in the open; the owner, 2026-12-06, "yes retire it"): wildfire's single sign is retired
  // from the product and kept behind the test switch `signs=1`; this spec exercises that path, so it passes it.
  await page.goto("/?page=a2p5&engine=causal&family=1&signs=1", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.statement && !!(window as any).__hazbot?.engine, undefined, { timeout: 600_000 });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 600_000 });
  await h(page, "hazbotReady");
  // The family is the page's (plan 008): loaded on demand, off stage until it enters.
  await page.waitForFunction(() => !!(window as any).__hazbot?.family, undefined, { timeout: 600_000 });
  expect(await h<boolean[]>(page, "family.offstage")).toEqual([true, true, true]);
  expect(await h<any>(page, "engine.status")).toMatchObject({ page: "a2p5", active: true });
  // With the family on the page, the statement handle can pose through it.
  expect(await page.evaluate(() => typeof (window as any).__hazbot.statement.poseByFamily)).toBe("function");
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
  console.log(`STATEMENT-FAMILY-NOTES ${JSON.stringify(notes)}`);
});

// Plan 020, unit PA2 (named edit): signs=1 is RETIRED (the owner's fix 5, "And do 5's suggestions."; docs/completion/020-PA2.md): the switch is an inert no-op, so this path cannot be reached from a page's URL. Skipped; its code is kept for a later removal.
test.skip("A2P5 with the family: the chick poses ST-W-012 on a sign; the pick opens the card; wonder, run base and top, disagree citing that run", async ({ page }) => {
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

  // ---- 1. a first run, as a student would
  notes.run1Sparks = await placeSparks(page, sim, [top0, base1], "run1");
  await runToEnd(page, sim);
  expect((await h<any>(page, "engine.facts")).runs).toHaveLength(1);
  notes.atPosing = (await record(page)).filter((e) => e.kind === "statement" || e.kind === "support").map((e) => ({ seq: e.seq, kind: e.kind, statementId: e.statementId, intent: e.intent, target: e.target, rung: e.ladderRung, presenter: e.presenter }));

  // ---- 2. a sibling poses the statement, through the family
  // As in statement.spec.ts, T5's statement row has not posed by itself (an
  // episode on a causal row opens first at the end of run 1), so this posing
  // is the visit's one.
  expect((await record(page)).filter((e) => e.kind === "statement"), "nothing posed before the family's posing").toEqual([]);
  const t0 = Date.now();
  const posed = await h<{ statementId: string; posedSeq: number; sibling: string; shownSeq: number } | null>(page, "statement.poseByFamily", ST);
  notes.poseMs = Date.now() - t0;
  expect(posed).toMatchObject({ statementId: ST, sibling: "chick" });
  expect(await h<boolean[]>(page, "family.offstage")).toEqual([false, true, true]);
  // No card until the student picks the sign.
  expect(await page.getByTestId("statement-card").count()).toBe(0);

  // ---- 3. the student picks the chick's sign (slot 0)
  // The pick opens by itself when the sign is up (plan 008, A5). Click the
  // board's hit area at its live centre (the boards bob; family-actions.spec.ts).
  await page.waitForFunction(() => {
    const a = (window as any).__hazbot.family.hitAreas();
    return !!a && !!a[0];
  }, undefined, { timeout: 120_000 });
  await page.waitForTimeout(300);
  const centre = await page.evaluate(() => {
    const r = (window as any).__hazbot.family.hitAreas()[0];
    const x = r.x + r.w / 2;
    const y = r.y + r.h / 2;
    return { x, y, slot: (document.elementFromPoint(x, y) as HTMLElement | null)?.dataset.slot ?? null };
  });
  expect(centre.slot).toBe("0");
  await page.mouse.click(centre.x, centre.y);
  await page.waitForFunction(() => (window as any).__hazbot.family.picked() === 0, undefined, { timeout: 30_000 });
  await page.mouse.move(640, 780);
  const card = page.getByTestId("statement-card");
  await expect(card).toBeVisible();
  await expect(page.getByTestId("statement-card-text")).toHaveText(WORDS);
  await expect(card.getByRole("group", { name: "Agree, disagree or wonder" }).getByRole("button")).toHaveText(["Agree", "Disagree", "Wonder"]);
  for (const b of ["agree", "disagree", "wonder"]) await expect(page.getByTestId(`statement-${b}`)).toBeEnabled();
  // The pick is not an answer.
  expect((await record(page)).filter((e) => e.kind === "statement" && e.response !== null)).toEqual([]);

  // ---- 4. Wonder
  await page.getByTestId("statement-wonder").click();
  await expect(page.getByTestId("statement-frame-if")).toBeFocused();
  await card.getByRole("textbox", { name: "If I", exact: true }).fill(PREDICTION.if);
  await card.getByRole("textbox", { name: "then", exact: true }).fill(PREDICTION.then);
  await card.getByRole("textbox", { name: "will", exact: true }).fill(PREDICTION.will);
  await card.getByRole("textbox", { name: "because", exact: true }).fill(PREDICTION.because);
  await page.getByTestId("statement-save-prediction").click();
  await expect(page.getByTestId("statement-status")).toHaveText("Saved. You can answer again.");

  // ---- 5. the base-and-top run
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

  // ---- 6. Disagree, citing that run
  await page.getByTestId("statement-disagree").click();
  await card.getByRole("combobox", { name: "Which run is your evidence?" }).selectOption(String(run2.run));
  await page.getByTestId("statement-use-run").click();
  await expect(page.getByTestId("statement-status")).toHaveText("Saved. You can answer again.");

  // ---- the record
  const rec = await record(page);
  notes.timeline = rec
    .filter((e) => e.kind === "statement" || e.kind === "sign-pick" || e.kind === "support" || (e.kind === "action-dispatched" && ["familyEnter", "showSigns", "openGraph", "view", "closeGraph", "restoreView"].includes(e.action.type)) || (e.kind === "student-event" && /^Simulation/.test(e.name)))
    .map((e) => `${e.seq} ${e.kind === "student-event" ? e.name : e.kind === "statement" ? `statement:${e.response ?? `posed-by-${e.sibling ?? e.presenter}`}` : e.kind === "action-dispatched" ? `${e.action.type}/${e.source}` : e.kind === "support" ? `support:${e.intent}/${e.target}/r${e.ladderRung}` : e.kind}`);
  const enter = rec.filter((e) => e.kind === "action-dispatched" && e.action.type === "familyEnter");
  expect(enter).toHaveLength(1);
  expect(enter[0]).toMatchObject({ source: "rules", action: { type: "familyEnter", siblings: ["chick"] } });
  const shows = rec.filter((e) => e.kind === "action-dispatched" && e.action.type === "showSigns");
  expect(shows).toHaveLength(1);
  const show = shows[0];
  expect(show).toEqual({
    seq: posed!.shownSeq,
    at: expect.any(Number),
    rung: "a2p5",
    kind: "action-dispatched",
    source: "rules",
    action: { type: "showSigns", presenter: "sibling", signs: [{ sibling: "chick", idea: ST, text: WORDS }], layout: "stagger" },
  });
  const statements = rec.filter((e) => e.kind === "statement");
  expect(statements).toHaveLength(3);
  const [posing, wonder, disagree] = statements;
  expect(posing).toEqual({
    seq: posed!.posedSeq,
    at: expect.any(Number),
    rung: "a2p5",
    kind: "statement",
    statementId: ST,
    presenter: "sibling",
    sibling: "chick",
    words: WORDS,
    response: null,
    supportSeq: null,
    shownSeq: show.seq,
  });
  const picks = rec.filter((e) => e.kind === "sign-pick");
  expect(picks).toHaveLength(1);
  const pick = picks[0];
  // Its assistance stamp is the record's (whatever episode was open then).
  expect(Object.keys(pick)).toEqual(["seq", "at", "rung", "kind", "actor", "sibling", "slot", "idea", "text", "shownSeq", "assistance", "supportSeq"]);
  expect(pick).toMatchObject({ rung: "a2p5", kind: "sign-pick", actor: "student", sibling: "chick", slot: 0, idea: ST, text: WORDS, shownSeq: show.seq });
  expect(wonder).toEqual({
    seq: expect.any(Number),
    at: expect.any(Number),
    rung: "a2p5",
    kind: "statement",
    statementId: ST,
    posedSeq: posing.seq,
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
    posedSeq: posing.seq,
    response: "disagree",
    evidence: [{ kind: "run", run: 2 }],
    prediction: null,
    assistance: "prompted-content",
    supportSeq: null,
  });
  // In order: run 1 ended; the chick entered; the sign went up; the posing;
  // the pick; the wonder before run 2 started; the disagree after it ended.
  expect(facts.runs[0].endedSeq).toBeLessThan(enter[0].seq);
  expect(enter[0].seq).toBeLessThan(show.seq);
  expect(show.seq).toBeLessThan(posing.seq);
  expect(posing.seq).toBeLessThan(pick.seq);
  expect(pick.seq).toBeLessThan(wonder.seq);
  expect(wonder.seq).toBeLessThan(run2.startedSeq);
  expect(run2.endedSeq).toBeLessThan(disagree.seq);

  // The visit's one posing is the family's debug posing, so T5's statement
  // row started no episode on a statement (no support targets an idea).
  expect(rec.filter((e) => e.kind === "support" && /^ST-/.test(String(e.target)))).toEqual([]);
  // Every family action came from `rules` (the engine's path), none from a model.
  const family = rec.filter((e) => (e.kind === "action-dispatched" || e.kind === "action-rejected") && /^(family|showSigns|changeSign|lowerSigns|raiseSign|sibling)/.test(e.action?.type ?? ""));
  expect(family.map((e) => [e.kind, e.source, e.action.type])).toEqual([
    ["action-dispatched", "rules", "familyEnter"],
    ["action-dispatched", "rules", "showSigns"],
  ]);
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
