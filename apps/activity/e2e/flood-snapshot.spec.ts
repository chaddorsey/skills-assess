// Plan 011, unit F4: flood's facts and snapshot on the page's debug handle,
// behind the page switch `facts=1` (with C13's `statements=1` for the card).
//
// Switch on, on A2P1: before any run the snapshot has no run and every A2P1
// statement unposed. The test, as the student, presses Start and lets the run
// end by itself (nothing of ours presses anything in the simulation). The
// snapshot's run count, the run's five settings and its flooded area at the
// end then equal what the record's own entries hold: the expectation is
// derived in this spec from the record read through `__hazbot.record()`, not
// from constants. Then an approved A2P1 statement (ST-F-005) is posed through
// C13's debug handle and answered Disagree on the card citing run 1, and the
// snapshot marks it posed and answered, with its idea item.
//
// Switch off: no `flood` debug entry.
//
// Timeouts follow flood-statement.spec.ts (S3's measurements: a load 75-261 s,
// a whole run 821-930 s headless on a loaded machine).
import type { Frame, Page } from "@playwright/test";
import { ACTION_SPECS, FLOOD_STATEMENTS, type ActionType } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";

const SIM = '[data-testid="sim-frame"]';
const FRAME_PATH = "/sim/flooding-model/index.html";
const LOAD_MS = 900_000;
const RUN_MS = 2 * 930_000;
const PAGE = "a2p1";
const ST = "ST-F-005";
const ROW = FLOOD_STATEMENTS.find((r) => r.id === ST)!;
const PAGE_STATEMENTS = FLOOD_STATEMENTS.filter((r) => (r.pages as readonly string[]).includes(PAGE)).map((r) => r.id);

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const snapshot = (page: Page): Promise<any> => h<any>(page, "flood.snapshot");
const floodFrame = (page: Page): Frame => {
  const frame = page.frames().find((f) => f.url().includes(FRAME_PATH));
  if (!frame) throw new Error("flood frame not found");
  return frame;
};

async function boot(page: Page, query: string) {
  await page.goto(`/?sim=flooding-model&page=${PAGE}${query}`);
  const sim = page.frameLocator(SIM);
  const start = sim.locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: LOAD_MS });
  await expect
    .poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: LOAD_MS, intervals: [1000] })
    .toBe(true);
  await expect(start).toBeEnabled({ timeout: 300_000 });
  return start;
}

// D3's levee set as the record holds it: the Start list plus every levee in the
// end payload, by [x, y], sorted.
const leveeKeys = (start: any, end: any): string[] =>
  [...new Set([...(start.data.levees ?? []), ...(end.data.outcome?.leveeWaterLevels ?? [])].map((l: any) => JSON.stringify([l.x ?? null, l.y ?? null])))].sort();

test.use({ viewport: { width: 1440, height: 900 } });

test("facts=1 on A2P1: the snapshot's runs and settings equal the record's after a real run, and a posed and answered statement is marked", async ({ page }) => {
  test.setTimeout(LOAD_MS + RUN_MS + 300_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const start = await boot(page, "&statements=1&facts=1");

  // Before any run.
  const s0 = await snapshot(page);
  expect(s0.schema).toBe("hazbot-flood-snapshot.schema.json");
  expect(s0.page).toBe(PAGE);
  expect(s0.facts.runs).toEqual([]);
  expect(s0.statements.map((s: any) => s.id)).toEqual(PAGE_STATEMENTS);
  expect(s0.statements.every((s: any) => s.posed === false && s.answered === false)).toBe(true);
  expect(s0.conditions).toEqual({ runOpen: false, runCompletedInRecord: false, posingAwaitingAnswer: null });
  expect(await h<any>(page, "flood.facts")).toEqual(s0.facts);

  // The student runs the model to its natural end.
  await start.click();
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "SimulationStarted"), { timeout: 300_000, intervals: [1000] })
    .toBe(true);
  expect((await snapshot(page)).conditions.runOpen).toBe(true);
  const runStart = Date.now();
  await expect
    .poll(async () => (await record(page)).some((e) => e.kind === "student-event" && e.name === "SimulationEnded" && e.data?.reason === "ByItself"), {
      timeout: RUN_MS,
      intervals: [5000],
    })
    .toBe(true);
  console.log(`F4-NOTES run took ${Math.round((Date.now() - runStart) / 1000)} s`);

  // The expectation, from the record's own entries.
  const rec = await record(page);
  const studentEvents = rec.filter((e) => e.kind === "student-event" && e.actor === "student" && e.rung === PAGE);
  const ends = studentEvents.filter((e) => e.name === "SimulationEnded" && e.data?.reason === "ByItself");
  const end = ends.at(-1);
  const startEntry = studentEvents.filter((e) => e.name === "SimulationStarted" && e.seq < end.seq).at(-1);
  const s1 = await snapshot(page);
  console.log(`F4-NOTES run ${JSON.stringify(s1.facts.runs[0])}`);
  expect(s1.facts.runs).toHaveLength(ends.length);
  expect(s1.facts.runs).toHaveLength((await h<any[]>(page, "statement.runs")).length);
  const run = s1.facts.runs.at(-1);
  expect(run.startedSeq).toBe(startEntry.seq);
  expect(run.endedSeq).toBe(end.seq);
  expect(run.settings["rain-amount"]).toBe(startEntry.data.rainIntensity);
  expect(run.settings["storm-length"]).toBe(startEntry.data.stormDuration);
  expect(run.settings["starting-water-level"]).toBe(startEntry.data.startingWaterLevel);
  expect(run.settings["time-period"]).toBe(startEntry.data.activeTimePeriod);
  expect(run.settings.levees.map((l: any) => JSON.stringify([l.x, l.y])).sort()).toEqual(leveeKeys(startEntry, end));
  expect(run.outcome.floodAreaAcresAtEnd).toBe(end.data.outcome.floodAreaAcres);
  expect(s1.conditions).toEqual({ runOpen: false, runCompletedInRecord: true, posingAwaitingAnswer: null });
  expect(s1.throughSeq).toBe(rec.at(-1).seq);
  expect(await h<any>(page, "flood.facts")).toEqual(s1.facts);

  // Posed through C13's debug handle: marked posed, awaiting an answer.
  const posed = await h<{ statementId: string; posedSeq: number }>(page, "statement.pose", ST);
  expect(posed.statementId).toBe(ST);
  const s2 = await snapshot(page);
  expect(s2.statements.find((s: any) => s.id === ST)).toMatchObject({ posed: true, answered: false, posedSeqs: [posed.posedSeq], answers: [] });
  expect(s2.conditions.posingAwaitingAnswer).toEqual({ statementId: ST, posedSeq: posed.posedSeq });

  // Answered on the card: Disagree, citing run 1.
  const card = page.getByTestId("statement-card");
  await expect(card).toBeVisible();
  await page.getByTestId("statement-disagree").click();
  await card.getByRole("combobox", { name: "Which run is your evidence?" }).selectOption("1");
  await page.getByTestId("statement-use-run").click();
  await expect(page.getByTestId("statement-status")).toHaveText("Saved. You can answer again.");

  const rec2 = await record(page);
  const answer = rec2.filter((e) => e.kind === "statement" && e.response !== null).at(-1);
  expect(answer).toMatchObject({ statementId: ST, posedSeq: posed.posedSeq, response: "disagree", evidence: [{ kind: "run", run: 1 }] });
  const s3 = await snapshot(page);
  expect(s3.statements.find((s: any) => s.id === ST)).toEqual({
    id: ST,
    nodeId: ROW.nodeId,
    nodeKind: ROW.nodeKind,
    claim: "condition",
    about: null,
    responses: [...ROW.responses],
    posed: true,
    answered: true,
    posedSeqs: [posed.posedSeq],
    answers: [{ seq: answer.seq, posedSeq: posed.posedSeq, response: "disagree", assistance: answer.assistance, citedRuns: [1], prediction: false }],
  });
  expect(s3.statements.filter((s: any) => s.id !== ST).every((s: any) => !s.posed && !s.answered)).toBe(true);
  expect(s3.conditions.posingAwaitingAnswer).toBeNull();
  expect(s3.ideas[ROW.nodeId]).toEqual({
    status: "observed",
    items: [{ seq: answer.seq, page: PAGE, assistance: answer.assistance, kind: "response", polarity: "refutes", statementId: ST }],
  });
  expect(s3.ideas).toEqual(await h<any>(page, "statement.ideas"));
  // No session id anywhere in it.
  const sessionId = rec2.find((e) => e.kind === "session")?.sessionId;
  expect(typeof sessionId).toBe("string");
  expect(JSON.stringify(s3)).not.toContain(sessionId);

  // Nothing operated the simulation; the snapshot wrote nothing.
  const tiers = rec2.filter((e) => e.kind === "action-dispatched").map((e) => ACTION_SPECS[e.action.type as ActionType].tier);
  expect(tiers).not.toContain("operate");
  expect(rec2.filter((e) => e.kind === "student-event" && e.actor !== "student")).toEqual([]);
  await snapshot(page);
  expect((await record(page)).length).toBe(rec2.length);
  expect(errors).toEqual([]);
});

test("without facts=1 a flood page has no flood debug entry", async ({ page }) => {
  test.setTimeout(LOAD_MS + 120_000);
  await boot(page, "&statements=1");
  expect(await page.evaluate(() => (window as any).__hazbot.flood)).toBeUndefined();
  expect(await page.evaluate(() => (window as any).__hazbot.factsRefused)).toBeUndefined();
  expect(await page.evaluate(() => typeof (window as any).__hazbot.statement)).toBe("object");
});
