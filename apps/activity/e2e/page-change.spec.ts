// Plan 009, unit M4: the student's "Next page" control, `engine=causal`.
//
// (a) On A2P5 (the first page in plan 007 E4's order: A2P5, A2P4, A2P3): one
//     run completed as a student would (amendment 11: nothing is posed before
//     the session's first completed run), ST-W-012 posed through the debug
//     handle (as statement.spec.ts poses it) and answered Wonder; then the
//     student presses "Next page". The simulation reloads with A2P4's
//     parameters in the same iframe, the LARA host answers the new document's
//     hello again, and the record carries on:
//      - the press appends exactly one entry, the `rung` entry for A2P4, at a
//        higher seq than the answer, and no `action-dispatched` entry;
//      - seq strictly increasing (each the last + 1) across the change;
//      - the learner state across pages (the inspector's derivation, on the
//        debug handle) still holds the earlier `ideas` items, unchanged;
//      - a press of the reloaded simulation's own Spark button arrives in the
//        record stamped A2P4 (the stream flows after the reload).
// (b) On A2P5: the control is disabled while a run is open and enabled after
//     it ends.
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
const ST = "ST-W-012";
const ROW = WILDFIRE_STATEMENTS.find((r) => r.id === ST)!;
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

async function boot(page: Page): Promise<FrameLocator> {
  await page.goto("/?page=a2p5&engine=causal", { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.statement && !!(window as any).__hazbot?.engine && !!(window as any).__hazbot?.pageChange, undefined, { timeout: 600_000 });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 600_000 });
  await h(page, "hazbotReady");
  expect(await h<any>(page, "engine.status")).toMatchObject({ page: "a2p5", active: true });
  // The control is there, between runs, and enabled.
  await expect(nextButton(page)).toBeVisible();
  await expect(nextButton(page)).toBeEnabled();
  expect(await status(page)).toMatchObject({ page: "a2p5", next: "a2p4", shown: true, enabled: true, loading: false, changes: 0 });
  return sim;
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

test.afterAll(() => {
  console.log(`PAGE-CHANGE-NOTES ${JSON.stringify(notes)}`);
});

test("(a) A2P5: answer a statement, press Next page; A2P4 loads in the same frame and the record and the idea state carry on", async ({ page }) => {
  test.setTimeout(2 * RUN_LIMIT_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const sim = await boot(page);

  // ---- one completed run (amendment 11)
  await placeSpark(page, sim, 0, "a.run1.zone0");
  await placeSpark(page, sim, 1, "a.run1.zone1");
  const before = await ends(page);
  await sim.locator('[data-testid="start-button"]').click();
  await page.mouse.move(640, 780);
  await expect(nextButton(page)).toBeDisabled({ timeout: 60_000 });
  await waitForEnd(page, before);
  await expect(nextButton(page)).toBeEnabled({ timeout: 60_000 });

  // ---- the statement, posed and answered (Wonder)
  expect((await record(page)).filter((e) => e.kind === "statement"), "nothing posed before the debug posing").toEqual([]);
  const posed = await h<{ statementId: string; posedSeq: number }>(page, "statement.pose", ST);
  expect(posed.statementId).toBe(ST);
  const card = page.getByTestId("statement-card");
  await expect(card).toBeVisible();
  // Awaiting an answer: the control is refused, and says why.
  await expect(nextButton(page)).toBeDisabled();
  await expect(page.getByTestId("page-change-why")).toHaveText("Answer the statement above before going on.");
  await page.getByTestId("statement-wonder").click();
  await card.getByRole("textbox", { name: "If I", exact: true }).fill("put the spark at the bottom of the slope");
  await card.getByRole("textbox", { name: "then", exact: true }).fill("the fire");
  await card.getByRole("textbox", { name: "will", exact: true }).fill("spread faster up the hill");
  await card.getByRole("textbox", { name: "because", exact: true }).fill("the flames are close to the plants above them");
  await page.getByTestId("statement-save-prediction").click();
  await expect(page.getByTestId("statement-status")).toHaveText("Saved. You can answer again.");
  await expect(nextButton(page)).toBeEnabled();

  const recBefore = await record(page);
  const answer = recBefore.filter((e) => e.kind === "statement" && e.response === "wonder").at(-1);
  expect(answer).toMatchObject({ kind: "statement", statementId: ST, posedSeq: posed.posedSeq, response: "wonder", rung: "a2p5" });
  const stateBefore = await h<any>(page, "pageChange.learnerState");
  expect(stateBefore.ideas[ROW.nodeId]).toEqual({
    status: "observed",
    items: [{ seq: answer.seq, page: "a2p5", assistance: "prompted-content", kind: "response", polarity: "prediction", statementId: ST }],
  });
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
  await expect.poll(() => page.locator(SIM).getAttribute("src")).toContain("preset=plainsTwoZone");
  expect(await page.locator(SIM).count()).toBe(1);
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 600_000 });
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  expect(simFrame(page).url()).toContain("preset=plainsTwoZone");
  expect(new URL(page.url()).searchParams.get("page")).toBe("a2p4");
  expect(await h<any>(page, "engine.status")).toMatchObject({ page: "a2p4" });
  expect(await status(page)).toMatchObject({ page: "a2p4", next: "a2p3", shown: true, enabled: true, loading: false, changes: 1 });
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
  // The press appended exactly one entry: the rung entry for A2P4.
  const appended = rec.filter((e) => e.seq > around.before && e.seq <= around.after);
  expect(appended).toEqual([{ seq: around.before + 1, at: expect.any(Number), rung: "a2p4", kind: "rung", enteredRung: "a2p4" }]);
  const rung = appended[0];
  expect(rung.seq).toBeGreaterThan(answer.seq);
  expect(rec.filter((e) => e.kind === "rung" && e.seq > answer.seq)).toEqual([rung]);
  // No action-dispatched entry for the change (none appended by the press, and
  // none of a type that could change a page: no action type is about pages).
  expect(appended.filter((e) => e.kind === "action-dispatched")).toEqual([]);
  expect(Object.keys(ACTION_SPECS).filter((t) => /page|rung|reload|navigat/i.test(t))).toEqual([]);
  // seq strictly increasing across the change, without a gap; one session.
  for (let i = 1; i < rec.length; i++) expect(rec[i].seq, `entry ${i}`).toBe(rec[i - 1].seq + 1);
  expect(rec.filter((e) => e.kind === "session")).toHaveLength(1);
  // Everything after the rung entry is stamped A2P4.
  expect(rec.filter((e) => e.seq > rung.seq && e.rung !== "a2p4")).toEqual([]);
  const click = rec.find((e) => e.kind === "student-event" && e.name === "SparkButtonClicked" && e.seq > rung.seq);
  expect(click).toMatchObject({ actor: "student", rung: "a2p4" });

  // ---- the learner state afterwards still holds the earlier ideas items
  const stateAfter = await h<any>(page, "pageChange.learnerState");
  expect(stateAfter.pages).toEqual(["a2p5", "a2p4"]);
  expect(stateAfter.ideas[ROW.nodeId]).toEqual(stateBefore.ideas[ROW.nodeId]);
  for (const [node, st] of Object.entries(stateBefore.ideas)) expect(stateAfter.ideas[node], node).toEqual(st);

  // Nothing of tier `operate` was dispatched; every Simulation/Spark event is the student's.
  const tiers = rec.filter((e) => e.kind === "action-dispatched").map((e) => ACTION_SPECS[e.action.type as ActionType].tier);
  notes.dispatchedTiers = [...new Set(tiers)];
  expect(tiers).not.toContain("operate");
  expect(rec.filter((e) => e.kind === "student-event" && e.actor !== "student" && /^Simulation|^Spark/.test(e.name))).toEqual([]);
  notes.aroundChange = rec.filter((e) => e.seq >= answer.seq && e.seq <= rung.seq + 6).map((e) => `${e.seq} ${e.rung} ${e.kind}${e.name ? `:${e.name}` : ""}${e.action ? `:${e.action.type}` : ""}`);
  expect(errors).toEqual([]);
});

test("(b) A2P5: the control is disabled while a run is open and enabled after it ends", async ({ page }) => {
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
  expect(await status(page)).toMatchObject({ page: "a2p5", blocked: "run-open", enabled: false });
  await waitForEnd(page, before);
  await expect(nextButton(page)).toBeEnabled();
  await expect(page.getByTestId("page-change-why")).toHaveText("");
  expect(await status(page)).toMatchObject({ page: "a2p5", next: "a2p4", blocked: null, enabled: true, changes: 0 });
  // Nothing changed page: one rung entry, A2P5.
  expect((await record(page)).filter((e) => e.kind === "rung").map((e) => e.enteredRung)).toEqual(["a2p5"]);
  expect(errors).toEqual([]);
});
