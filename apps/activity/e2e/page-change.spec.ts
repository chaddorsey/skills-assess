// Plan 009, units M4 and M5: the student's "Next page" control and the page
// change as the action `nextPage`, `engine=causal`. Page order: Concord's own,
// A2P3 then A2P4 then A2P5 (plan 009 amendment 10); the control is absent on
// A2P5.
//
// (a) On A2P3 (the first page in the order): one run completed as a student
//     would (amendment 11: nothing is posed before the session's first
//     completed run); then an approved A2P3 statement on the card, answered
//     Wonder. Which statement: if the engine's own statement row has posed one
//     by the time the run has ended, that one; otherwise ST-W-003 posed through
//     the debug handle (as statement.spec.ts poses on A2P5). The test asserts
//     the exact account of every posing in the record (ids and seqs). If the
//     engine's question ("What were you trying to find out?") is on its card,
//     it is answered as m2.spec.ts answers it. Then the student presses "Next
//     page". The simulation reloads with A2P4's parameters in the same iframe,
//     the LARA host answers the new document's hello again, and the record
//     carries on:
//      - the press appends the `rung` entry for A2P4, at a higher seq than
//        the answer, then one `uptake` of `superseded` (stamped A2P4) for each
//        engine support open at the press, named by `supportSeq`, and nothing
//        else: no `action-dispatched` entry; the only action type about pages
//        is `nextPage` (M5), and none is recorded;
//      - seq strictly increasing (each the last + 1) across the change;
//      - the learner state across pages (the inspector's derivation, on the
//        debug handle) still holds the earlier `ideas` items, unchanged;
//      - a press of the reloaded simulation's own Spark button arrives in the
//        record stamped A2P4 (the stream flows after the reload).
// (b) On A2P3: the control is disabled while a run is open and enabled after
//     it ends.
// (c) M5, on A2P3 with `nextbutton=0`: the button is not in the page; after a
//     completed run and an answered statement, the action `nextPage` is
//     dispatched as source `script` through the page's debug dispatch handle
//     (as the other specs dispatch actions); the record holds one
//     `action-dispatched` for it followed at once by the one `rung` entry for
//     A2P4 and then, as in (a), one `uptake` of `superseded` per engine
//     support open at the change and nothing else; seq keeps increasing, the earlier `ideas` items are still in the
//     learner state, and the button is still not in the page.
//
// Sparks are placed as statement.spec.ts places them: the spec reads the
// terrain through the bridge and clicks a cell's projected pixel after the
// simulation's own Spark button, as a student does. Nothing of ours presses
// anything for the student.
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
// The statement posed through the debug handle when the engine has posed none:
// an approved A2P3 statement (the one the statement row ranks first there).
const ST = "ST-W-003";
const A2P3_IDS = WILDFIRE_STATEMENTS.filter((r) => (r.pages as readonly string[]).includes("a2p3")).map((r) => r.id);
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
const status = (page: Page): Promise<any> => h<any>(page, "pageChange.status");
const nextButton = (page: Page) => page.getByRole("button", { name: "Next page" });

// Cells of `zone` away from its edges, the highest-standing first (as statement.spec.ts).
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

async function boot(page: Page, url = "/?page=a2p3&engine=causal", button = true): Promise<FrameLocator> {
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.statement && !!(window as any).__hazbot?.engine && !!(window as any).__hazbot?.pageChange, undefined, { timeout: 600_000 });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 600_000 });
  await h(page, "hazbotReady");
  expect(await h<any>(page, "engine.status")).toMatchObject({ page: "a2p3", active: true });
  if (button) {
    // The control is there, between runs, and enabled; outside the thinking region (M5).
    await expect(nextButton(page)).toBeVisible();
    await expect(nextButton(page)).toBeEnabled();
    expect(await page.locator('[data-testid="thinking-region"] [data-testid^="page-change"]').count()).toBe(0);
    expect(await status(page)).toMatchObject({ page: "a2p3", next: "a2p4", shown: true, enabled: true, loading: false, changes: 0 });
  } else {
    // `nextbutton=0`: no button, nothing of the control in the page; the change is there.
    expect(await page.locator('[data-testid^="page-change"]').count()).toBe(0);
    expect(await nextButton(page).count()).toBe(0);
    expect(await status(page)).toMatchObject({ page: "a2p3", next: "a2p4", shown: false, enabled: true, loading: false, changes: 0 });
  }
  return sim;
}

// One completed run (amendment 11), then an approved A2P3 statement on the
// card, answered Wonder. Returns the posing, the answer and the row.
async function runAndAnswer(page: Page, sim: FrameLocator, label: string, button: boolean) {
  await placeSpark(page, sim, 0, `${label}.run1.zone0`);
  await placeSpark(page, sim, 1, `${label}.run1.zone1`);
  const before = await ends(page);
  await sim.locator('[data-testid="start-button"]').click();
  await page.mouse.move(640, 780);
  if (button) await expect(nextButton(page)).toBeDisabled({ timeout: 60_000 });
  else await expect.poll(async () => (await status(page)).blocked, { timeout: 60_000 }).toBe("run-open");
  await waitForEnd(page, before);
  if (button) await expect(nextButton(page)).toBeEnabled({ timeout: 60_000 });

  // ---- the statement: the engine's own, if it has posed one; else ST through the debug handle
  const runEnd = (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SimulationEnded").at(-1);
  const byEngine = (await record(page)).filter((e) => e.kind === "statement" && e.response === null);
  let posed: { statementId: string; posedSeq: number };
  if (byEngine.length === 0) {
    posed = await h<{ statementId: string; posedSeq: number }>(page, "statement.pose", ST);
    expect(posed.statementId).toBe(ST);
    notes[`${label}.posedBy`] = "debug";
  } else {
    expect(byEngine, "the engine poses at most one statement per page visit").toHaveLength(1);
    posed = { statementId: byEngine[0].statementId, posedSeq: byEngine[0].seq };
    notes[`${label}.posedBy`] = "engine";
  }
  expect(A2P3_IDS, "an approved A2P3 statement").toContain(posed.statementId);
  const row = WILDFIRE_STATEMENTS.find((r) => r.id === posed.statementId)!;
  const card = page.getByTestId("statement-card");
  await expect(card).toBeVisible();
  await expect(card).toContainText(row.words);
  // Awaiting an answer: the control is refused, and says why.
  if (button) {
    await expect(nextButton(page)).toBeDisabled();
    await expect(page.getByTestId("page-change-why")).toHaveText("Answer the statement above before going on.");
  }
  expect((await status(page)).blocked).toBe("statement-open");
  await page.getByTestId("statement-wonder").click();
  await card.getByRole("textbox", { name: "If I", exact: true }).fill("put the spark at the edge of the zone");
  await card.getByRole("textbox", { name: "then", exact: true }).fill("the fire");
  await card.getByRole("textbox", { name: "will", exact: true }).fill("spread the same way");
  await card.getByRole("textbox", { name: "because", exact: true }).fill("the grass is the same everywhere in the zone");
  await page.getByTestId("statement-save-prediction").click();
  await expect(page.getByTestId("statement-status")).toHaveText("Saved. You can answer again.");
  if (button) await expect(nextButton(page)).toBeEnabled();
  expect((await status(page)).blocked).toBeNull();

  // The engine's question, if it is on its card, answered as m2.spec.ts answers it.
  const option = page.getByTestId("engine-card-option-find-out");
  notes[`${label}.elicitationShown`] = await option.isVisible();
  if (notes[`${label}.elicitationShown`]) await option.click();

  const rec = await record(page);
  // The exact account of what was posed on this page: one posing, the one answered, after the run.
  expect(rec.filter((e) => e.kind === "statement" && e.response === null).map((e) => [e.statementId, e.seq])).toEqual([[posed.statementId, posed.posedSeq]]);
  expect(posed.posedSeq).toBeGreaterThan(runEnd.seq);
  const answer = rec.filter((e) => e.kind === "statement" && e.response === "wonder").at(-1);
  expect(answer).toMatchObject({ kind: "statement", statementId: posed.statementId, posedSeq: posed.posedSeq, response: "wonder", rung: "a2p3" });
  notes[`${label}.posed`] = [posed.statementId, posed.posedSeq];
  return { posed, answer, row, card };
}

interface Projected { x: number; y: number; visible: boolean }
const project = (page: Page, cell: Point): Promise<Projected | null> => h<Projected | null>(page, "bridge.projectCell", { x: cell.x, y: cell.y });
const simFrame = (page: Page) => {
  const f = page.frames().find((x) => x.url().includes("/sim/wildfire-model/index.html"));
  if (!f) throw new Error("simulation frame not found");
  return f;
};
const sparkModel = (page: Page): Promise<{ started: boolean; sparks: number; remaining: number }> =>
  simFrame(page).evaluate(() => {
    const s = (window as any).sim;
    return { started: !!s.simulationStarted, sparks: s.sparks.length, remaining: s.remainingSparks };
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

// One spark on some visible, uncovered candidate cell of `zone`, placed as a
// student places it (statement.spec.ts's placeOne, without its diagnosis notes).
async function placeSpark(page: Page, sim: FrameLocator, zone: number, label: string): Promise<Point> {
  const button = sim.locator('[data-testid="spark-button"]');
  const cells = candidates(await cellState(page), zone);
  for (const target of cells.slice(0, 40)) {
    for (let tries = 1; tries <= 4; tries++) {
      const before = await sparkModel(page);
      expect(before.started, "no run is open while sparks are placed").toBe(false);
      expect(before.remaining, "the simulation can take another spark").toBeGreaterThan(0);
      if (!(await button.isDisabled())) {
        await button.click();
        await expect(button).toBeDisabled();
      } else {
        await expect.poll(async () => (await button.isDisabled()) && !(await sparkModel(page)).started).toBe(true);
      }
      const at = await steadyPoint(page, target);
      if (!at?.visible) break;
      const what = await under(page, at);
      if (what.sim !== "CANVAS" || !what.page.startsWith("IFRAME")) break;
      await page.mouse.click(at.x, at.y);
      try {
        await expect.poll(async () => (await sparkModel(page)).sparks, { timeout: 15_000 }).toBe(before.sparks + 1);
        const spark = (await cellState(page)).sparks.at(-1)!;
        notes[`${label}.spark`] = { target: { x: target.x, y: target.y }, landed: spark, tries };
        return spark;
      } catch {
        notes[`${label}.misses`] = [...((notes[`${label}.misses`] as unknown[]) ?? []), { target: { x: target.x, y: target.y }, tries }];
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

// The engine's supports open at `seq`: a `support` entry at or before it with
// no `uptake` naming it at or before it (every support gets exactly one uptake:
// engine/ladder/episode.ts).
function openSupportsAt(rec: any[], seq: number): any[] {
  return rec.filter((e) => e.kind === "support" && e.seq <= seq && !rec.some((u) => u.kind === "uptake" && u.supportSeq === e.seq && u.seq <= seq));
}
// The uptake a page change appends for open support `s`, at `seq`.
const supersededBy = (s: any, seq: number) => ({ seq, at: expect.any(Number), rung: "a2p4", kind: "uptake", supportSeq: s.seq, outcome: "superseded" });
const supportNote = (s: any) => ({ seq: s.seq, rung: s.rung, intent: s.intent, target: s.target, ladderRung: s.ladderRung, presenter: s.presenter, source: s.source, words: s.words });

test.afterAll(() => {
  console.log(`PAGE-CHANGE-NOTES ${JSON.stringify(notes)}`);
});

test("(a) A2P3: answer a statement, press Next page; A2P4 loads in the same frame and the record and the idea state carry on", async ({ page }) => {
  test.setTimeout(2 * RUN_LIMIT_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page);
  const { answer, row, card } = await runAndAnswer(page, sim, "a", true);
  const stateBefore = await h<any>(page, "pageChange.learnerState");
  expect(stateBefore.ideas[row.nodeId]).toEqual({
    status: "observed",
    items: [{ seq: answer.seq, page: "a2p3", assistance: "prompted-content", kind: "response", polarity: "prediction", statementId: row.id }],
  });
  const srcBefore = await page.locator(SIM).getAttribute("src");
  const messagesBefore = await h<any[]>(page, "messages");
  const hellosBefore = messagesBefore.filter((m) => m.direction === "in" && m.type === "hello").length;
  const initsBefore = messagesBefore.filter((m) => m.direction === "out" && m.type === "initInteractive").length;
  notes.handshakeBefore = { hellos: hellosBefore, inits: initsBefore };

  // ---- the press: what it appends synchronously, read around the click itself
  await page.evaluate(() => {
    const w = window as any;
    const last = () => w.__hazbot.record().at(-1).seq;
    const isNext = (e: Event) => (e.target as HTMLElement | null)?.dataset?.testid === "page-change-next";
    w.__m4 = {};
    document.addEventListener("click", (e) => { if (isNext(e)) { w.__m4.before = last(); w.__m4.at = Date.now(); } }, true);
    document.addEventListener("click", (e) => { if (isNext(e)) w.__m4.after = last(); }, false);
  });
  await nextButton(page).click();
  const around = await page.evaluate(() => (window as any).__m4);
  notes.press = around;

  // ---- A2P4 loads in the same iframe
  await expect.poll(async () => (await status(page)).loading, { timeout: 600_000 }).toBe(false);
  // A2P4's parameters (A2P3 and A2P4 share the preset; the query differs).
  await expect.poll(() => page.locator(SIM).getAttribute("src")).not.toBe(srcBefore);
  expect(await page.locator(SIM).getAttribute("src")).toContain("preset=plainsTwoZone");
  expect(await page.locator(SIM).count()).toBe(1);
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 600_000 });
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  expect(simFrame(page).url()).toContain("preset=plainsTwoZone");
  expect(new URL(page.url()).searchParams.get("page")).toBe("a2p4");
  expect(await h<any>(page, "engine.status")).toMatchObject({ page: "a2p4" });
  expect(await status(page)).toMatchObject({ page: "a2p4", next: "a2p5", shown: true, enabled: true, loading: false, changes: 1 });
  // Leaving closed the card.
  await expect(card).toHaveCount(0);

  // ---- the host re-handshook with the new document: a new hello, answered with initInteractive
  await expect
    .poll(async () => (await h<any[]>(page, "messages")).filter((m) => m.direction === "in" && m.type === "hello" && m.at >= around.at).length, { timeout: 120_000 })
    .toBeGreaterThan(0);
  const messagesAfter = await h<any[]>(page, "messages");
  const newHellos = messagesAfter.filter((m) => m.direction === "in" && m.type === "hello" && m.at >= around.at);
  const newInits = messagesAfter.filter((m) => m.direction === "out" && m.type === "initInteractive" && m.at >= around.at);
  notes.handshakeAfter = { newHellos: newHellos.length, newInits: newInits.length, firstHelloMs: newHellos[0].at - around.at, stateTypes: [...new Set(messagesAfter.filter((m) => m.type === "interactiveState").map((m) => typeof m.content))] };
  expect(newInits.length).toBeGreaterThanOrEqual(newHellos.length);
  expect(newInits[0].content).toMatchObject({ mode: "runtime" });

  // ---- the stream flows after the reload: the student presses the new simulation's Spark button
  await sim.locator('[data-testid="spark-button"]').click();
  await expect
    .poll(async () => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "SparkButtonClicked" && e.rung === "a2p4").length, { timeout: 60_000 })
    .toBeGreaterThan(0);

  // ---- the record
  const rec = await record(page);
  // What the press appended, exactly: the rung entry for A2P4, then one
  // `uptake` of `superseded` for each engine support open at the press (a new
  // page visit ends the open ladder episode: engine/ladder/index.ts, the
  // `rung` case; "every support gets exactly one uptake"), each naming its
  // support by `supportSeq`, in the order the supports were given; nothing
  // else. The uptake is stamped A2P4: an entry carries the page current when
  // it is appended (contracts `EntryBase.rung`), and it is appended after the
  // rung entry; `supportSeq` ties it to its A2P3 support.
  const open = openSupportsAt(rec, around.before);
  notes.openAtPress = open.map(supportNote);
  const appended = rec.filter((e) => e.seq > around.before && e.seq <= around.after);
  expect(appended).toEqual([
    { seq: around.before + 1, at: expect.any(Number), rung: "a2p4", kind: "rung", enteredRung: "a2p4" },
    ...open.map((s, i) => supersededBy(s, around.before + 2 + i)),
  ]);
  for (const s of open) expect(rec.filter((e) => e.kind === "uptake" && e.supportSeq === s.seq), `support ${s.seq}: one uptake`).toHaveLength(1);
  const rung = appended[0];
  expect(rung.seq).toBeGreaterThan(answer.seq);
  expect(rec.filter((e) => e.kind === "rung" && e.seq > answer.seq)).toEqual([rung]);
  // No action-dispatched entry for the BUTTON's change: none appended by the
  // press; the only action type about pages is `nextPage` (M5), and the record
  // holds no entry of it (the button dispatches nothing).
  expect(appended.filter((e) => e.kind === "action-dispatched")).toEqual([]);
  expect(Object.keys(ACTION_SPECS).filter((t) => /page|rung|reload|navigat/i.test(t))).toEqual(["nextPage"]);
  expect(rec.filter((e) => (e.kind === "action-dispatched" || e.kind === "action-rejected") && e.action?.type === "nextPage")).toEqual([]);
  // seq strictly increasing across the change, without a gap; one session.
  for (let i = 1; i < rec.length; i++) expect(rec[i].seq, `entry ${i}`).toBe(rec[i - 1].seq + 1);
  expect(rec.filter((e) => e.kind === "session")).toHaveLength(1);
  // Everything after the rung entry is stamped A2P4.
  expect(rec.filter((e) => e.seq > rung.seq && e.rung !== "a2p4")).toEqual([]);
  const click = rec.find((e) => e.kind === "student-event" && e.name === "SparkButtonClicked" && e.seq > rung.seq);
  expect(click).toMatchObject({ actor: "student", rung: "a2p4" });

  // ---- the learner state afterwards still holds the earlier ideas items
  const stateAfter = await h<any>(page, "pageChange.learnerState");
  expect(stateAfter.pages).toEqual(["a2p3", "a2p4"]);
  expect(stateAfter.ideas[row.nodeId]).toEqual(stateBefore.ideas[row.nodeId]);
  for (const [node, st] of Object.entries(stateBefore.ideas)) expect(stateAfter.ideas[node], node).toEqual(st);

  // Nothing of tier `operate` was dispatched; every Simulation/Spark event is the student's.
  const tiers = rec.filter((e) => e.kind === "action-dispatched").map((e) => ACTION_SPECS[e.action.type as ActionType].tier);
  notes.dispatchedTiers = [...new Set(tiers)];
  expect(tiers).not.toContain("operate");
  expect(rec.filter((e) => e.kind === "student-event" && e.actor !== "student" && /^Simulation|^Spark/.test(e.name))).toEqual([]);
  notes.aroundChange = rec.filter((e) => e.seq >= answer.seq && e.seq <= rung.seq + 6).map((e) => `${e.seq} ${e.rung} ${e.kind}${e.name ? `:${e.name}` : ""}${e.action ? `:${e.action.type}` : ""}`);
  expect(errors).toEqual([]);
});

test("(b) A2P3: the control is disabled while a run is open and enabled after it ends", async ({ page }) => {
  test.setTimeout(2 * RUN_LIMIT_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page);
  await placeSpark(page, sim, 0, "b.run1.zone0");
  const before = await ends(page);
  await sim.locator('[data-testid="start-button"]').click();
  await page.mouse.move(640, 780);
  // The run is open in the record: the control is refused, and says why.
  await expect.poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "SimulationStarted"), { timeout: 60_000 }).toBe(true);
  await expect(nextButton(page)).toBeDisabled();
  await expect(page.getByTestId("page-change-why")).toHaveText("You can go to the next page when the run is over.");
  expect(await status(page)).toMatchObject({ page: "a2p3", blocked: "run-open", enabled: false });
  await waitForEnd(page, before);
  await expect(nextButton(page)).toBeEnabled();
  // Plan 005, V2 (B5): the run has ended and is not saved, so the status line
  // says it cannot be saved after the change; the control is enabled.
  await expect(page.getByTestId("page-change-why")).toHaveText("Once you go to the next page, this run can no longer be saved.");
  expect(await status(page)).toMatchObject({ page: "a2p3", next: "a2p4", blocked: null, enabled: true, changes: 0 });
  // Nothing changed page: one rung entry, A2P3.
  expect((await record(page)).filter((e) => e.kind === "rung").map((e) => e.enteredRung)).toEqual(["a2p3"]);
  expect(errors).toEqual([]);
});

test("(c) M5, A2P3 with nextbutton=0: no button; nextPage dispatched as source script moves to A2P4; the record and the idea state carry on", async ({ page }) => {
  test.setTimeout(2 * RUN_LIMIT_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page, "/?page=a2p3&engine=causal&nextbutton=0", false);
  const { answer, row } = await runAndAnswer(page, sim, "c", false);
  const stateBefore = await h<any>(page, "pageChange.learnerState");
  expect(stateBefore.ideas[row.nodeId]).toEqual({
    status: "observed",
    items: [{ seq: answer.seq, page: "a2p3", assistance: "prompted-content", kind: "response", polarity: "prediction", statementId: row.id }],
  });
  const srcBefore = await page.locator(SIM).getAttribute("src");

  // ---- the change, fired as a script fires it: source script, through the dispatcher
  const out = await h<{ accepted: any; completed: any }>(page, "dispatch", { source: "script", action: { type: "nextPage" } });
  notes.c = { out };
  expect(out.accepted).toMatchObject({ ok: true });
  expect(out.completed).toMatchObject({ ok: true, seq: out.accepted.seq });

  // ---- A2P4 loads in the same iframe; still no button
  await expect.poll(async () => (await status(page)).loading, { timeout: 600_000 }).toBe(false);
  await expect.poll(() => page.locator(SIM).getAttribute("src")).not.toBe(srcBefore);
  expect(await page.locator(SIM).count()).toBe(1);
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 600_000 });
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  expect(new URL(page.url()).searchParams.get("page")).toBe("a2p4");
  expect(await h<any>(page, "engine.status")).toMatchObject({ page: "a2p4" });
  expect(await status(page)).toMatchObject({ page: "a2p4", next: "a2p5", shown: false, loading: false, changes: 1 });
  expect(await page.locator('[data-testid^="page-change"]').count()).toBe(0);
  expect(await nextButton(page).count()).toBe(0);

  // ---- the record: one action-dispatched for nextPage, then at once the one rung entry for A2P4
  const rec = await record(page);
  const dispatched = rec.filter((e) => e.kind === "action-dispatched" && e.action.type === "nextPage");
  expect(dispatched).toEqual([{ seq: out.accepted.seq, at: expect.any(Number), rung: "a2p3", kind: "action-dispatched", source: "script", action: { type: "nextPage" } }]);
  expect(rec.filter((e) => e.kind === "action-rejected" && e.action?.type === "nextPage")).toEqual([]);
  const rungs = rec.filter((e) => e.kind === "rung" && e.seq > answer.seq);
  expect(rungs).toEqual([{ seq: out.accepted.seq + 1, at: expect.any(Number), rung: "a2p4", kind: "rung", enteredRung: "a2p4" }]);
  // What the change appended, exactly, as in (a): the action-dispatched entry,
  // the rung entry for A2P4, then one `uptake` of `superseded` for each engine
  // support open when the action was dispatched, each named by `supportSeq`
  // and stamped A2P4; nothing else in between (the realiser runs the change
  // synchronously once the action-dispatched entry is written).
  const openC = openSupportsAt(rec, out.accepted.seq - 1);
  notes.cOpenAtChange = openC.map(supportNote);
  expect(rec.filter((e) => e.seq >= out.accepted.seq && e.seq <= out.accepted.seq + 1 + openC.length)).toEqual([
    dispatched[0],
    rungs[0],
    ...openC.map((s, i) => supersededBy(s, out.accepted.seq + 2 + i)),
  ]);
  for (const s of openC) expect(rec.filter((e) => e.kind === "uptake" && e.supportSeq === s.seq), `support ${s.seq}: one uptake`).toHaveLength(1);
  expect(out.accepted.seq).toBeGreaterThan(answer.seq);
  for (let i = 1; i < rec.length; i++) expect(rec[i].seq, `entry ${i}`).toBe(rec[i - 1].seq + 1);
  expect(rec.filter((e) => e.kind === "session")).toHaveLength(1);
  expect(rec.filter((e) => e.seq > rungs[0].seq && e.rung !== "a2p4")).toEqual([]);

  // ---- the learner state afterwards still holds the earlier ideas items
  const stateAfter = await h<any>(page, "pageChange.learnerState");
  expect(stateAfter.pages).toEqual(["a2p3", "a2p4"]);
  expect(stateAfter.ideas[row.nodeId]).toEqual(stateBefore.ideas[row.nodeId]);
  for (const [node, st] of Object.entries(stateBefore.ideas)) expect(stateAfter.ideas[node], node).toEqual(st);

  // Nothing of tier operate; every Simulation/Spark event is the student's.
  const tiers = rec.filter((e) => e.kind === "action-dispatched").map((e) => ACTION_SPECS[e.action.type as ActionType].tier);
  notes.cDispatchedTiers = [...new Set(tiers)];
  expect(tiers).not.toContain("operate");
  expect(rec.filter((e) => e.kind === "student-event" && e.actor !== "student" && /^Simulation|^Spark/.test(e.name))).toEqual([]);
  notes.cAroundChange = rec.filter((e) => e.seq >= answer.seq && e.seq <= rungs[0].seq + 4).map((e) => `${e.seq} ${e.rung} ${e.kind}${e.name ? `:${e.name}` : ""}${e.action ? `:${e.action.type}` : ""}`);
  expect(errors).toEqual([]);
});
