// Plan 012, unit G12: a worked demonstration. A recorded sitting on one
// wildfire page (A2P3) and one flood page (A2P1) in which a script picks from
// the claims menu at three moments, end to end on the real surface.
//
// Wildfire, `engine=causal&model=recorded:claims-demo&claims=1`: the bundled
// recorded file fixtures/claims-map/proposals/claims-demo.json is the chooser
// (the built-in policy is off in recorded mode), and `claims=1` (new, off by
// default) gives the external wildfire's claim table, so each pick is checked
// against the menu derived from the record at that moment.
//  Moment 1, the first run's end: pick ladder:graph-tab for ST-W-001; carried
//   out as a notice on the graph tab at rung 1 (Hazbot glances at it), source
//   model. The student then opens the graph: ST-W-001's consulted heading gains
//   a piece stamped `cued`.
//  Moment 2, the second run's natural end (the page visit's third SimulationEnded:
//   Restart ends the finished run again, reason SimulationRestarted, which the
//   recorded trigger does not count: natural ends only, the owner's ruling of 2026-12-04): pick pose:card for ST-W-003; the page's card
//   shows ST-W-003's approved words (intent rival, rung 6, source model). The
//   student answers Disagree citing run 2; ST-W-003 then has a stated piece and
//   leaves the claims within reach.
// Flood, `sim=flooding-model&page=a2p1&facts=1&script=claims-demo`: flood has
// no proposal path (the owner's decision of 2026-12-03), so its chooser is a
// script chosen at page load, whose pick is declared beside it
// (FLOOD_SCRIPT_PICKS).
//  Moment 3, when the script acts (after its fixed wait; a flood script cannot
//   wait for the simulation to load): pick attend:hazbot for ST-F-008, checked
//   here against the menu derived from the record at that moment, on the
//   script channel; Hazbot rings and points at the rain-intensity and
//   rain-duration controls and looks at the Graph tab, source script.
// Switch off: with `claims=1` absent the wildfire snapshot has no `claims` and a
// pick is an unknown key, as before G11.
//
// THE TEST acts as the student (sparks, Start, Restart, the graph tab, the
// answer). Nothing of ours presses a control in the simulation: every
// dispatched action is checked to be of a tier other than `operate`. No new
// student-facing string: the card shows an approved statement's table words.
// Screenshots: docs/completion/012-G12-shots/.
import { mkdirSync, readFileSync } from "node:fs";
import { loadavg } from "node:os";
import type { FrameLocator, Page } from "@playwright/test";
import { ACTION_SPECS, ENGINE_BUDGET, FLOOD_ANCHORS, FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, FLOOD_GRAPH_SERIES, FLOOD_REGION_NAMES, MOVES, WILDFIRE_CLAIM_MAP, WILDFIRE_CLAIM_PATHS, WILDFIRE_STATEMENTS, type ActionType, type EvidenceEntry } from "@hazbot/contracts";
import { expect, test } from "../../../tools/e2e/fixtures";
import { clickAsStudent } from "../../../tools/e2e/pointer";
import { checkPick } from "../src/claims/pick";
import { buildClaimsPart } from "../src/claims/snapshot-part";
import { checkSchema } from "../src/engine/external/schema-check";
import { parseScript } from "../src/sources/script/language";
import { FLOOD_SCRIPT_PICKS, floodScripts } from "../src/sims/flooding-model/scripts";

interface Point { x: number; y: number }
const SIM = '[data-testid="sim-frame"]';
const SPARKS: Point[] = [{ x: 60, y: 80 }, { x: 180, y: 80 }];
const RUN_LIMIT_MS = 40 * 60_000;
const FLOOD_LOAD_MS = 900_000;
const SHOTS = new URL("../../../docs/completion/012-G12-shots/", import.meta.url);
const WILDFIRE_SCHEMA = JSON.parse(readFileSync(new URL("../src/engine/external/snapshot.schema.json", import.meta.url), "utf8")) as Record<string, unknown>;
const FLOOD_SCHEMA = JSON.parse(readFileSync(new URL("../src/sims/flooding-model/facts/snapshot.schema.json", import.meta.url), "utf8")) as Record<string, unknown>;
const WF = { map: WILDFIRE_CLAIM_MAP, paths: WILDFIRE_CLAIM_PATHS, switches: { "engine=causal": true, family: false, "model=recorded": true } };
const FL = { map: FLOOD_CLAIM_MAP, paths: FLOOD_CLAIM_PATHS };
const ST_W_003 = WILDFIRE_STATEMENTS.find((r) => r.id === "ST-W-003")!;
const notes: Record<string, unknown> = {};

const h = <T>(page: Page, fn: string, ...args: unknown[]): Promise<T> =>
  page.evaluate(([f, a]) => {
    const path = (f as string).split(".");
    let target: any = (window as any).__hazbot;
    for (const p of path.slice(0, -1)) target = target[p];
    return target[path.at(-1)!](...(a as unknown[]));
  }, [fn, args] as const) as Promise<T>;
const record = (page: Page): Promise<any[]> => h<any[]>(page, "record");
const before = (rec: readonly any[], seq: number): EvidenceEntry[] => rec.filter((e) => e.seq < seq) as EvidenceEntry[];
const shot = async (page: Page, name: string) => {
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: new URL(`${name}.png`, SHOTS).pathname });
};
const noOperate = (rec: readonly any[]) => {
  const tiers = rec.filter((e) => e.kind === "action-dispatched").map((e) => ACTION_SPECS[e.action.type as ActionType].tier);
  expect(tiers, "no action of tier operate was dispatched").not.toContain("operate");
};
const stateOf = (part: ReturnType<typeof buildClaimsPart>, id: string) => {
  const s = part.states.find((x) => x.id === id)!;
  const show = (x: { derivable: boolean; pieces?: readonly unknown[] }) => (x.derivable ? (x.pieces ?? []).length : "not derivable");
  return { predicted: show(s.predicted), produced: show(s.produced), consulted: show(s.consulted), stated: show(s.stated) };
};

test.afterAll(() => {
  console.log(`G12-NOTES ${JSON.stringify(notes)}`);
});

// ---- wildfire -------------------------------------------------------------------------

async function bootWildfire(page: Page, query: string): Promise<FrameLocator> {
  await page.goto(`/?page=a2p3&engine=causal${query}`, { waitUntil: "commit" });
  await page.waitForFunction(() => !!(window as any).__hazbot?.engine && !!(window as any).__hazbot?.statement, undefined, { timeout: 600_000 });
  const sim = page.frameLocator(SIM);
  await expect(sim.locator('[data-testid="start-button"]')).toBeVisible({ timeout: 600_000 });
  await page.waitForFunction(() => (window as any).__hazbot.bridge.ready(), undefined, { timeout: 600_000 });
  await h(page, "hazbotReady");
  expect(await h<any>(page, "engine.status")).toMatchObject({ page: "a2p3", active: true });
  return sim;
}

// One spark per zone, through the simulation's own Spark button; sparks already placed are left alone.
async function placeSparks(page: Page, sim: FrameLocator): Promise<void> {
  for (const spark of SPARKS) {
    const has = async (): Promise<boolean> =>
      ((await h<any>(page, "bridge.readCellState"))?.sparks ?? []).some((s: Point) => Math.abs(s.x - spark.x) <= 1 && Math.abs(s.y - spark.y) <= 1);
    if (await has()) continue;
    await sim.locator('[data-testid="spark-button"]').click();
    await expect(sim.locator('[data-testid="spark-button"]')).toBeDisabled();
    const at = await h<Point>(page, "bridge.projectCell", spark);
    await clickAsStudent(page, at.x, at.y);
    await expect.poll(has, { timeout: 60_000 }).toBe(true);
  }
}

async function runToEnd(page: Page, sim: FrameLocator): Promise<void> {
  const ended = async () => (await h<any[]>(page, "events")).filter((e) => e.name === "SimulationEnded").length;
  const n = await ended();
  await sim.locator('[data-testid="start-button"]').click();
  await page.mouse.move(640, 780); // parked on the page margin, off every control
  await expect.poll(ended, { timeout: RUN_LIMIT_MS, intervals: [2000] }).toBeGreaterThan(n);
  const last = (await h<any[]>(page, "events")).filter((e) => e.name === "SimulationEnded").at(-1);
  expect(last.data.reason).toBe("ByItself");
}

test("switch off: without claims=1 the wildfire snapshot has no claims and a pick is an unknown key, as before G11", async ({ page }) => {
  test.setTimeout(900_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await bootWildfire(page, "&model=recorded:claims-demo");
  expect(await h<any>(page, "engine.proposer")).toMatchObject({ policy: "off", note: "replaying recorded proposals claims-demo", total: 2, fired: 0 });
  const snap = await h<Record<string, unknown>>(page, "engine.snapshot");
  expect("claims" in snap).toBe(false);
  expect(checkSchema(WILDFIRE_SCHEMA, snap)).toEqual([]);
  const r = await h<any>(page, "engine.propose", { pick: { claim: "ST-W-001", move: "ladder:graph-tab" }, intent: { name: "notice", target: "graph-tab", rung: 1 } });
  expect(r).toEqual({ ok: false, form: null, stage: "proposal", code: "unknown-key", reason: 'unknown-key: unknown key(s): "pick"' });
  const rec = await record(page);
  expect(rec.filter((e) => e.kind === "support")).toEqual([]);
  expect(rec.filter((e) => e.kind === "action-rejected").map((e) => [e.source, e.reason])).toEqual([["model", 'unknown-key: unknown key(s): "pick"']]);
  notes.offSnapshotBytes = JSON.stringify(snap).length;
  expect(errors).toEqual([]);
});

test("wildfire A2P3 with claims=1: two picks from the menu, at the first and the second run's end", async ({ page }) => {
  test.setTimeout(3 * RUN_LIMIT_MS);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  notes.wildfireLoadAtStart = loadavg()[0]!.toFixed(2);
  const sim = await bootWildfire(page, "&model=recorded:claims-demo&claims=1");
  expect(await h<any>(page, "engine.proposer")).toMatchObject({ policy: "off", note: "replaying recorded proposals claims-demo", total: 2, fired: 0 });

  // The snapshot carries the claims part, with no menu (none named), and validates.
  const snap0 = await h<any>(page, "engine.snapshot");
  expect(checkSchema(WILDFIRE_SCHEMA, snap0)).toEqual([]);
  expect(Object.keys(snap0).at(-1)).toBe("claims");
  expect(snap0.claims).toMatchObject({ sim: "wildfire-model", page: "a2p3", interest: null, menusFor: [], menus: [] });
  notes.snapshotBytesAtStart = { whole: JSON.stringify(snap0).length, claims: JSON.stringify(snap0.claims).length };
  notes.withinReachAtStart = snap0.claims.reach.withinReach;

  // ---- the student's first run: a spark in each zone, Start
  await placeSparks(page, sim);
  await runToEnd(page, sim);

  // ---- moment 1
  await expect.poll(async () => (await h<any>(page, "engine.proposer")).fired, { timeout: 60_000 }).toBe(1);
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "support").length, { timeout: 60_000 }).toBe(1);
  let rec = await record(page);
  const notice = rec.find((e) => e.kind === "support")!;
  expect(notice).toMatchObject({ intent: "notice", target: "graph-tab", ladderRung: 1, source: "model" });
  // The state when the pick was checked: the record before the support.
  const part1 = buildClaimsPart(before(rec, notice.seq), "a2p3", { ...WF, menusFor: ["ST-W-001"] });
  expect(part1.reach.withinReach).toContain("ST-W-001");
  const st1 = part1.states.find((s) => s.id === "ST-W-001")!;
  expect(st1.consulted).toMatchObject({ derivable: true, pieces: [] });
  expect(st1.stated).toMatchObject({ derivable: true, pieces: [] });
  const item1 = part1.menus[0]!.items.find((i) => i.move === "ladder:graph-tab")!;
  expect(item1).toMatchObject({ rung: 1, notNow: [], about: ["graph"], feeds: [{ heading: "consulted", now: "empty" }] });
  expect(item1.channels).toContain("proposal");
  expect(checkPick(part1, { claim: "ST-W-001", move: "ladder:graph-tab" }, { form: "intent", target: "graph-tab" })).toEqual({ ok: true, pick: { claim: "ST-W-001", move: "ladder:graph-tab" } });
  expect((await h<any>(page, "engine.proposer")).results).toEqual([
    { when: "run-ended", index: 1, result: { ok: true, form: "intent", episode: expect.any(Number), rung: 1, pick: { claim: "ST-W-001", move: "ladder:graph-tab" } } },
  ]);
  // What was carried out: the ladder's rung-1 action, source model, after the support.
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "action-dispatched" && e.seq > notice.seq).length, { timeout: 30_000 }).toBeGreaterThan(0);
  rec = await record(page);
  const glance = rec.filter((e) => e.kind === "action-dispatched" && e.seq > notice.seq);
  expect(glance.map((e) => [e.source, e.action.type])).toContainEqual(["model", "lookAt"]);
  notes.moment1 = {
    withinReach: part1.reach.withinReach,
    stateST_W_001: stateOf(part1, "ST-W-001"),
    menuST_W_001: part1.menus[0]!.items.map((i) => ({ move: i.move, rung: i.rung, usable: i.notNow.length === 0 && i.channels.includes("proposal"), notNow: i.notNow.map((n) => n.kind), feeds: i.feeds.map((f) => `${f.heading}:${f.now}`) })),
    support: { seq: notice.seq, intent: notice.intent, target: notice.target, rung: notice.ladderRung, source: notice.source },
    actions: glance.map((e) => ({ seq: e.seq, source: e.source, action: e.action })),
  };
  // What the student could see: Hazbot's glance, and no words anywhere.
  await page.waitForTimeout(1500);
  await shot(page, "moment-1-wildfire-glance-at-graph-tab");
  expect(await page.locator('[data-testid="prompt-area"] > *').count()).toBe(0);
  expect(await page.getByTestId("statement-card").count()).toBe(0);

  // The student opens the graph (the simulation's own tab), stamped cued.
  const mark = rec.at(-1).seq;
  await sim.locator('[data-testid="right-panel"] #base').click();
  await expect
    .poll(async () => (await record(page)).filter((e) => e.kind === "student-event" && e.name === "ChartTabShown" && e.seq > mark).length, { timeout: 30_000 })
    .toBe(1);
  rec = await record(page);
  const shown = rec.find((e) => e.kind === "student-event" && e.name === "ChartTabShown" && e.seq > mark);
  expect(shown).toMatchObject({ actor: "student", assistance: "cued", supportSeq: notice.seq });
  const after1 = (await h<any>(page, "engine.snapshot")).claims;
  expect(after1.states.find((s: any) => s.id === "ST-W-001").consulted).toMatchObject({ derivable: true, pieces: [{ seq: shown.seq, display: "graph", assistance: "cued", supportSeq: notice.seq }] });
  notes.moment1After = { chartTabShown: { seq: shown.seq, actor: shown.actor, assistance: shown.assistance, supportSeq: shown.supportSeq }, consultedST_W_001: after1.states.find((s: any) => s.id === "ST-W-001").consulted };

  // ---- the student's second run: Restart (the sparks stay), Start
  const restarts = async () => (await h<any[]>(page, "events")).filter((e) => e.name === "SimulationRestarted").length;
  const r0 = await restarts();
  await sim.locator('[data-testid="restart-button"]').click();
  await expect.poll(restarts, { timeout: 60_000 }).toBeGreaterThan(r0);
  // Restart ends the finished run again (reason SimulationRestarted); that is not a natural end, so nothing fires.
  await page.waitForTimeout(2000);
  expect((await h<any>(page, "engine.proposer")).fired).toBe(1);
  expect((await record(page)).filter((e) => e.kind === "statement")).toEqual([]);
  // The student waits out the ladder's quiet interval (ENGINE_BUDGET.
  // minQuietIntervalMs after episode 1 ended) before starting the second run.
  // A model proposal inside the interval is refused by design ("statement-
  // refused: quiet-interval", recorded as action-rejected) and the recorded
  // proposer does not try again. With Chrome running natively the second run
  // lasted 14.2 s and ended 17.0 s after episode 1's uptake, inside the
  // interval (2026-12-05,
  // run gfcdiag1; docs/completion/E2E-GATE-2026-12-05.md); translated, a run
  // took longer than the interval.
  await page.waitForFunction(
    (quietMs) => {
      const last = (window as any).__hazbot.engine.ladder().budget.lastEndedAt;
      return last !== null && Date.now() - last >= quietMs;
    },
    ENGINE_BUDGET.minQuietIntervalMs,
    { timeout: 60_000, polling: 250 },
  );
  await placeSparks(page, sim);
  await runToEnd(page, sim);

  // ---- moment 2
  await expect.poll(async () => (await h<any>(page, "engine.proposer")).fired, { timeout: 60_000 }).toBe(2);
  await expect.poll(async () => (await record(page)).filter((e) => e.kind === "statement").length, { timeout: 60_000 }).toBe(1);
  rec = await record(page);
  const posing = rec.find((e) => e.kind === "statement")!;
  const rival = rec.find((e) => e.kind === "support" && e.seq === posing.supportSeq)!;
  expect(rival).toMatchObject({ intent: "rival", target: "ST-W-003", ladderRung: 6, source: "model" });
  expect(posing).toMatchObject({ statementId: "ST-W-003", presenter: "activity", words: ST_W_003.words, response: null, supportSeq: rival.seq });
  // After the second run's natural end.
  const naturalEnds = rec.filter((e) => e.kind === "student-event" && e.name === "SimulationEnded" && e.data?.reason === "ByItself");
  expect(naturalEnds).toHaveLength(2);
  expect(rival.seq).toBeGreaterThan(naturalEnds[1].seq);
  const part2 = buildClaimsPart(before(rec, rival.seq), "a2p3", { ...WF, menusFor: ["ST-W-003"] });
  expect(part2.reach.withinReach).toContain("ST-W-003");
  expect(part2.states.find((s) => s.id === "ST-W-003")!.stated).toMatchObject({ derivable: true, pieces: [] });
  const item2 = part2.menus[0]!.items.find((i) => i.move === "pose:card")!;
  expect(item2).toMatchObject({ rung: 6, notNow: [], about: ["ST-W-003"] });
  expect(part2.menus[0]!.items.find((i) => i.move === "pose:sibling-sign")!.notNow).toContainEqual({ kind: "switch-off", switch: "family" });
  expect(checkPick(part2, { claim: "ST-W-003", move: "pose:card" }, { form: "intent", target: "ST-W-003" })).toEqual({ ok: true, pick: { claim: "ST-W-003", move: "pose:card" } });
  expect((await h<any>(page, "engine.proposer")).results.at(-1)).toEqual({
    when: "run-ended",
    index: 2,
    result: { ok: true, form: "intent", statementId: "ST-W-003", episode: expect.any(Number), rung: 6, pick: { claim: "ST-W-003", move: "pose:card" } },
  });
  // What the student could see: the card with the approved words.
  const card = page.getByTestId("statement-card");
  await expect(card).toBeVisible();
  await expect(page.getByTestId("statement-card-text")).toHaveText(ST_W_003.words);
  await expect(card.getByRole("group", { name: "Agree, disagree or wonder" }).getByRole("button")).toHaveText(["Agree", "Disagree", "Wonder"]);
  await shot(page, "moment-2-wildfire-statement-card");
  notes.moment2 = {
    withinReach: part2.reach.withinReach,
    stateST_W_003: stateOf(part2, "ST-W-003"),
    menuST_W_003: part2.menus[0]!.items.map((i) => ({ move: i.move, rung: i.rung, usable: i.notNow.length === 0 && i.channels.includes("proposal"), notNow: i.notNow.map((n) => n.kind), feeds: i.feeds.map((f) => `${f.heading}:${f.now}`) })),
    support: { seq: rival.seq, intent: rival.intent, target: rival.target, rung: rival.ladderRung, source: rival.source },
    posing: { seq: posing.seq, statementId: posing.statementId, presenter: posing.presenter, supportSeq: posing.supportSeq },
  };

  // The student answers: Disagree, citing run 2.
  await page.getByTestId("statement-disagree").click();
  await card.getByRole("combobox", { name: "Which run is your evidence?" }).selectOption("2");
  await page.getByTestId("statement-use-run").click();
  await expect(page.getByTestId("statement-status")).toHaveText("Saved. You can answer again.");
  rec = await record(page);
  const answer = rec.filter((e) => e.kind === "statement").at(-1);
  expect(answer).toMatchObject({ statementId: "ST-W-003", posedSeq: posing.seq, response: "disagree", evidence: [{ kind: "run", run: 2 }], assistance: "prompted-content" });
  const after2 = (await h<any>(page, "engine.snapshot")).claims;
  expect(after2.states.find((s: any) => s.id === "ST-W-003").stated).toMatchObject({ derivable: true, pieces: [{ seq: answer.seq, response: "disagree", citedRuns: [2], assistance: "prompted-content" }] });
  expect(after2.reach.withinReach).not.toContain("ST-W-003");
  notes.moment2After = { answer: { seq: answer.seq, response: answer.response, evidence: answer.evidence, assistance: answer.assistance, supportSeq: answer.supportSeq }, withinReach: after2.reach.withinReach };
  notes.snapshotBytesAtEnd = { whole: JSON.stringify(await h<any>(page, "engine.snapshot")).length, claims: JSON.stringify(after2).length };

  // Throughout: only the recorded file acted (no rules source), nothing was operated, every run was the student's.
  rec = await record(page);
  const supports = rec.filter((e) => e.kind === "support");
  notes.wildfireSupports = supports.map((e) => `${e.seq} ${e.intent}/${e.target}/r${e.ladderRung}/${e.source}`);
  expect(supports.every((e) => e.source === "model")).toBe(true);
  expect(supports.filter((e) => e.ladderRung === 1 || e.ladderRung === 6).map((e) => `${e.intent}/${e.target}`)).toEqual(["notice/graph-tab", "rival/ST-W-003"]);
  expect(rec.filter((e) => e.kind === "action-dispatched").every((e) => e.source === "model")).toBe(true);
  expect(rec.filter((e) => e.kind === "action-rejected")).toEqual([]);
  expect(rec.filter((e) => e.kind === "student-event" && /^Simulation|^Spark/.test(e.name) && e.actor !== "student")).toEqual([]);
  noOperate(rec);
  notes.wildfireTimeline = rec
    .filter((e) => (e.kind === "student-event" && /^(Simulation|ChartTab)/.test(e.name)) || ["support", "statement", "action-dispatched", "uptake"].includes(e.kind))
    .map((e) => `${e.seq} ${e.kind === "student-event" ? `${e.name}${e.assistance ? `(${e.assistance})` : ""}` : e.kind === "support" ? `support:${e.intent}/${e.target}/r${e.ladderRung}/${e.source}` : e.kind === "statement" ? `statement:${e.statementId}:${e.response ?? "posed"}` : e.kind === "uptake" ? `uptake:${e.outcome}` : `${e.action.type}/${e.source}`}`);
  notes.wildfireLoadAtEnd = loadavg()[0]!.toFixed(2);
  expect(errors).toEqual([]);
});

// ---- flood ----------------------------------------------------------------------------

const floodFrame = (page: Page) => {
  const frame = page.frames().find((f) => f.url().includes("/sim/flooding-model/index.html"));
  if (!frame) throw new Error("flood frame not found");
  return frame;
};

test("flood A2P1: a script chosen at page load picks attend:hazbot for ST-F-008 from the menu", async ({ page }) => {
  test.setTimeout(FLOOD_LOAD_MS + 600_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  notes.floodLoadAtStart = loadavg()[0]!.toFixed(2);
  const pick = FLOOD_SCRIPT_PICKS["claims-demo"]!;
  const parsed = parseScript(floodScripts["claims-demo"]!, { anchors: FLOOD_ANCHORS, regions: FLOOD_REGION_NAMES, graphSeries: FLOOD_GRAPH_SERIES });
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  const scripted = parsed.script.steps.flatMap((s) => (s.kind === "action" ? [s.action] : []));

  const t0 = Date.now();
  await page.goto("/?sim=flooding-model&page=a2p1&facts=1&script=claims-demo");
  expect(await h<any>(page, "script")).toMatchObject({ name: "claims-demo", running: true, errors: [] });
  const start = page.frameLocator(SIM).locator('[data-testid="start-stop-button"]');
  await expect(start).toBeVisible({ timeout: FLOOD_LOAD_MS });
  const visibleS = Math.round((Date.now() - t0) / 1000);
  await expect.poll(() => floodFrame(page).evaluate(() => !!(window as any).sim?.dataReady), { timeout: FLOOD_LOAD_MS, intervals: [1000] }).toBe(true);
  notes.floodLoad = { startVisibleS: visibleS, dataReadyS: Math.round((Date.now() - t0) / 1000) };

  // While the script waits: the state, read through the page's own handle.
  const scriptEntries = async () => (await record(page)).filter((e) => (e.kind === "action-dispatched" || e.kind === "action-rejected") && e.source === "script");
  expect(await scriptEntries(), "the page loaded before the script's wait ended").toEqual([]);
  const live = await h<any>(page, "flood.snapshot", { claims: true, menusFor: [pick.claim] });
  expect(checkSchema(FLOOD_SCHEMA, live)).toEqual([]);
  expect(live.claims).toMatchObject({ sim: "flooding-model", page: "a2p1", menusFor: [pick.claim] });
  expect((await h<any>(page, "flood.snapshot", { claims: true })).claims).toMatchObject({ menusFor: [], menus: [] });

  // ---- moment 3: the script acts
  await expect.poll(async () => (await scriptEntries()).length, { timeout: 300_000, intervals: [1000] }).toBeGreaterThan(0);
  notes.floodScriptActedS = Math.round((Date.now() - t0) / 1000);
  // The first picture is taken at once, before the checks below, so that it shows the first control (the script moves on after 6 s).
  // What the student could see: each control ringed and pointed at, then the Graph tab looked at.
  const dispatched = async () => (await scriptEntries()).filter((e) => e.kind === "action-dispatched");
  const waitFor = async (type: string, id: string) =>
    expect.poll(async () => (await dispatched()).some((e) => e.action.type === type && (e.action.anchor === id || e.action.target?.id === id)), { timeout: 60_000, intervals: [250] }).toBe(true);
  await waitFor("pointAt", "rain-intensity");
  await expect(page.locator(".pulse-ring")).toHaveCount(1);
  await shot(page, "moment-3-flood-rain-intensity");
  let rec = await record(page);
  const first = (await scriptEntries())[0];
  // The state when the script acts: the record before its first action.
  const part3 = buildClaimsPart(before(rec, first.seq), "a2p1", { ...FL, menusFor: [pick.claim] });
  expect(part3.reach.withinReach).toEqual(live.claims.reach.withinReach);
  expect(part3.menus).toEqual(live.claims.menus);
  expect(part3.reach.withinReach).toContain(pick.claim);
  const item3 = part3.menus[0]!.items.find((i) => i.move === pick.move)!;
  expect(item3).toMatchObject({ channels: ["script"], notNow: [], about: ["rain-amount", "storm-length", "graph"] });
  const carried = { form: "actions" as const, types: scripted.map((a) => a.type) };
  expect(checkPick(part3, pick, carried, MOVES, "script")).toEqual({ ok: true, pick });
  // A proposal could not have set it going: flood's menus offer no proposal.
  expect(checkPick(part3, pick, carried)).toMatchObject({ ok: false, code: "pick-not-available" });

  await waitFor("pointAt", "rain-duration");
  await expect(page.locator(".pulse-ring")).toHaveCount(1);
  await shot(page, "moment-3-flood-rain-duration");
  await waitFor("lookAt", "graph-tab");
  await expect(page.locator(".pulse-ring")).toHaveCount(1);
  await shot(page, "moment-3-flood-graph-tab");
  await expect.poll(async () => (await dispatched()).length, { timeout: 60_000 }).toBe(scripted.length);

  rec = await record(page);
  const ours = rec.filter((e) => (e.kind === "action-dispatched" || e.kind === "action-rejected") && e.seq >= first.seq);
  expect(ours.map((e) => [e.kind, e.source, e.action.type])).toEqual(scripted.map((a) => ["action-dispatched", "script", a.type]));
  // Flood has no engine and no ladder: no support entry, nothing stamped by one.
  expect(rec.filter((e) => e.kind === "support")).toEqual([]);
  expect(rec.filter((e) => e.kind === "student-event" && e.assistance !== undefined && e.assistance !== "unaided")).toEqual([]);
  // Wordless: nothing in the prompt area, no say.
  expect(await page.locator('[data-testid="prompt-area"] > *').count()).toBe(0);
  expect(rec.some((e) => e.kind === "action-dispatched" && e.action.type === "say")).toBe(false);
  noOperate(rec);
  notes.moment3 = {
    withinReach: part3.reach.withinReach,
    stateST_F_008: stateOf(part3, pick.claim),
    menuST_F_008: part3.menus[0]!.items.map((i) => ({ move: i.move, channels: i.channels, notNow: i.notNow.map((n) => n.kind), feeds: i.feeds.map((f) => `${f.heading}:${f.now}`) })),
    triads: part3.menus[0]!.triads.map((t) => ({ triad: t.triad, kind: t.kind, onPage: t.onPage, needs: t.needs })),
    actions: ours.map((e) => ({ seq: e.seq, source: e.source, action: e.action })),
    recordBefore: before(rec, first.seq).map((e: any) => `${e.seq} ${e.kind}${e.name ? `:${e.name}` : ""}`),
  };
  notes.floodSnapshotBytes = { whole: JSON.stringify(await h<any>(page, "flood.snapshot", { claims: true })).length, withMenu: JSON.stringify(live).length };
  notes.floodLoadAtEnd = loadavg()[0]!.toFixed(2);
  expect(errors).toEqual([]);
});
