// @vitest-environment jsdom
// Plan 030 WP (docs/completion/030-WP.md; the owner's round-9 answers, docs/pedagogy/review/answers-2026-12-12-intro-round-9/
// responses.json): wildfire's intro sequence through the REAL mounts, as main.ts mounts them on a wildfire page: the
// engine card and the family's posers (features/statement.ts mountStatement), the causal engine (features/engine.ts
// mountEngine, which mounts the intro sequence, mountEngineIntro, only with intro=1), the shared presenter
// (features/intro-sequence.ts) and the shared raiser (engine/external/intro-situations.ts, scheduled by
// engine/external/engine-intro.ts), driven LIVE on a record that grows after the mount (stream events as the bridge
// appends them; window timers under vi's fake clock). A gate records every action as the page's dispatcher does. The
// shelf is not mounted (main.ts mounts it); its "Save this run" control is stood in for by one enabled button with the
// shelf's test id, and a save is the `saved` entry the shelf appends.
//
// The walk on a2p3 (IW-6 = ST-W-001 / ST-WI-005 / ST-WI-006): run 1 (zone 2 Medium Drought, both burn out) closes ->
// the runs point at Start; run 2 (the same) closes -> the save point at "Save this run" (the run supports ST-W-001, a
// TRUE sign); the save -> at the next quiet moment with no run open, ONE showSigns with IW-6's ideas, its support keyed
// "intro:IW-6:<saved item>"; the engine's statement row poses nothing while the sequence is live; the pick opens the card;
// the answer cites the saved run; the next Start sends the family away.
import { INTRO_STATEMENTS, WILDFIRE_STATEMENTS, type ActionRequest, type EvidenceEntry } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { recordSignPick } from "../evidence/sign-pick";
import { wildfireAdapter } from "../sims/wildfire-model/adapter";
import { createSurface } from "../surface";
import type { Actions } from "./actions";
import { introFlowPending, mountEngine } from "./engine";
import { mountStatement, type StatementFamily } from "./statement";

const IW6 = ["ST-W-001", "ST-WI-005", "ST-WI-006"];
// The simulation's logged payloads, in its own shape (as fixtures/wildfire-model/engine/generate.ts writes them; that
// module reads capture files from disk, which jsdom's URL cannot): two Plains / Shrub zones, a spark in the middle of
// each (flat ground), calm.
type Zone = readonly [string, string, string];
const DEFAULT_ZONE: Zone = ["Plains", "Shrub", "Mild Drought"];
const MEDIUM_ZONE: Zone = ["Plains", "Shrub", "Medium Drought"];
const SPARK_A = { x: 0.25, y: 0.5, zoneIdx: 0, tpi: [-3.25, -1.5, 0.75] };
const SPARK_B = { x: 0.75, y: 0.5, zoneIdx: 1, tpi: [2.5, 1.25, -0.5] };
const startPayload = (o: { zones: readonly Zone[]; sparks: readonly unknown[] }) => ({
  zones: o.zones.map(([terrainType, vegetation, droughtLevel]) => ({ terrainType, vegetation, droughtLevel })),
  zonesCount: o.zones.length,
  sparks: o.sparks,
  heightmapMaxElevation: 20000,
  tpiMarginFraction: 0.02,
  windSpeed: 0,
  windDirection: 0,
  wind: { speed: 0, direction: 0, scaleFactor: 0.2 },
});
const zoneOut = (zoneIndex: number, burnRates: number[], burnPercentage: number) => ({ zoneIndex, burnPercentage, burnedAcres: burnPercentage * 1100, burnRates, maxBurnRate: Math.max(...burnRates), timeOfMaxBurnRate: 2 });
// Both zones burn out, most of each unburned; zone 2 (Medium Drought) the steeper line. FLAT: two twin zones' lines.
const RESULTS = {
  MEDIUM: [zoneOut(0, [0.0114, 0.06, 0.13, 0.05, 0], 3.1), zoneOut(1, [0.0116, 0.2, 0.5, 0.2, 0], 9.4)],
  FLAT_1: [zoneOut(0, [0.0114, 0.06, 0.13, 0.05, 0], 3.1), zoneOut(1, [0.0116, 0.07, 0.12, 0.05, 0], 3.0)],
};
const endPayload = (zones: ReturnType<typeof zoneOut>[]) => ({ reason: "ByItself", outcome: { durationMinutes: 3000, durationHours: 50, zones, towns: [] } });
const BASE = "?sim=wildfire-model&engine=causal&claims=1&triads=1&family=1&ask=1";
const words = (id: string) => INTRO_STATEMENTS.find((s) => s.id === id)?.words ?? WILDFIRE_STATEMENTS.find((s) => s.id === id)!.words;
const flush = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
  const save = document.createElement("button");
  save.dataset.testid = "saved-runs-save-run";
  // Plan 031 iteration 3 (named edit): the stable anchor unit N gives it (features/saved-runs.ts).
  save.dataset.anchor = "runs:save";
  document.body.append(save);
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  vi.setSystemTime(1_795_154_100_000);
});
afterEach(() => vi.useRealTimers());

function page(pageId: string, search: string) {
  window.history.replaceState(null, "", `/${search}&page=${pageId}`);
  const record: EvidenceRecord = createRecord({ store: createMemoryStore(), now: () => Date.now(), sessionId: "wp" });
  record.setRung(pageId);
  const requests: ActionRequest[] = [];
  const dispatch = (request: ActionRequest) => {
    requests.push(request);
    const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action } as never);
    const out = Promise.resolve({ ok: true as const, seq: e.seq });
    return { accepted: out, completed: out };
  };
  const ctx = { sim: wildfireAdapter as never, surface: createSurface(app), debug: {} as Record<string, any> as never } as unknown as Parameters<typeof mountEngine>[0];
  const actions = { record, dispatcher: { dispatch }, bindAssist: () => {} } as unknown as Actions;
  const statements = mountStatement(ctx, record, { siblings: ["chick", "crocodile", "rabbit"], dispatch } as unknown as StatementFamily, `${search}&page=${pageId}`);
  const engine = mountEngine(ctx, actions, statements);
  const debug = ctx.debug as Record<string, any>;
  const ev = (name: string, data?: unknown) => record.appendStreamEvent({ name, data, at: Date.now() });
  const quiet = async (ms: number) => {
    for (let k = 0; k < ms / 500; k++) {
      vi.advanceTimersByTime(500);
      await flush();
    }
  };
  const starts = () => record.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").map((e) => e.seq);
  const closes = () => record.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationEnded").map((e) => e.seq);
  // A run: Start, then its natural end `ms` later (both zones burn out; zone 2 Medium Drought burns faster).
  const run = async (zones: readonly Zone[] = [DEFAULT_ZONE, MEDIUM_ZONE], ms = 40_000) => {
    if (starts().length > 0) ev("SimulationRestarted");
    ev("SimulationStarted", startPayload({ zones, sparks: [SPARK_A, SPARK_B] }));
    await quiet(ms);
    ev("SimulationEnded", endPayload(zones[1] === MEDIUM_ZONE ? RESULTS.MEDIUM : RESULTS.FLAT_1));
    await flush();
  };
  const save = (startedSeq: number) => record.append({ kind: "saved", item: `run:wp:${startedSeq}`, itemKind: "run", sessionId: "wp", startedSeq, pausedSeq: null, page: pageId, pieces: ["picture"], reproducible: false, reason: "fixture", assistance: "unaided", supportSeq: null } as never);
  const decisions = (): string[] => (debug.intro?.decisions() ?? []).map((d: { decisionKey: string; outcome: string; why?: string }) => `${d.decisionKey} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
  for (const s of [SPARK_A, SPARK_B]) {
    ev("SparkButtonClicked");
    ev("SparkPlaced", { x: s.x, y: s.y, elevation: 600 });
  }
  return { record, requests, ctx, debug, engine, statements, ev, quiet, run, save, starts, closes, decisions };
}
const pointsAt = (es: readonly EvidenceEntry[]) => es.filter((e) => e.kind === "action-dispatched" && e.action.type === "pointAt").map((e) => ((e as { action: unknown }).action as { target: { id: string } }).target.id);
const showSigns = (requests: readonly ActionRequest[]) => requests.filter((q) => q.action.type === "showSigns").map((q) => (q.action as unknown as { signs: { idea: string }[] }).signs.map((s) => s.idea));
// A posing the engine's statement row made (the page's card, or a triad's support from a rule), not the intro triad's.
const enginePosings = (es: readonly EvidenceEntry[]) => {
  const introSupports = new Set(es.filter((e) => e.kind === "support" && (e.decisionKey ?? "").startsWith("intro:")).map((e) => e.seq));
  return es.filter((e) => e.kind === "statement" && e.response === null && !introSupports.has(e.supportSeq ?? -1));
};

describe("plan 030 WP: wildfire's intro sequence on a2p3 through the real mounts (intro=1)", () => {
  // Plan 031 iteration 3, I3-F2 (named edit): the save point after run 1 and again after run 2 (was: the runs point at Start after run 1).
  // Plan 031, unit V (V5, the owner's amendment of 2026-12-16: "The second run should aim to trigger the run saving loop and
  // triad regardless."; named edit): no save point after run 1 (its close brings the Setup cue, a tour's, not mounted
  // here); the save point after run 2. Was: "save point after run 1 and run 2", with runs:save pointed at twice.
  it("V5: no save point after run 1; the save point after run 2; the save -> IW-6 put up, keyed by the saved run; the engine's statement row held; pick, answer citing the saved run; the family leaves at the next Start", async () => {
    const p = page("a2p3", `${BASE}&intro=1`);
    expect(p.debug.introRefused).toBeUndefined();
    expect(p.debug.intro.rows).toEqual(["IW-6"]);
    expect(p.debug.intro.hold()).toMatch(/intro sequence is live/);

    await p.run();
    await p.quiet(2_000);
    expect(p.decisions().filter((d) => d.startsWith("R-intro-save"))).toEqual([]);
    expect(pointsAt(p.record.entries())).not.toContain("runs:save");
    // The engine was busy while the point was held, and acts again after (its own moves are not starved).
    await p.quiet(60_000);

    await p.run();
    await p.quiet(90_000);
    expect(p.decisions()).toContain(`R-intro-save:${p.closes()[1]} delivered`);
    expect(pointsAt(p.record.entries()).filter((x) => x === "runs:save")).toHaveLength(1);
    // Nothing of the engine's statement row so far (held while the sequence is live).
    expect(enginePosings(p.record.entries())).toEqual([]);

    const run2 = p.starts()[1]!;
    p.save(run2);
    await p.quiet(60_000);
    expect(showSigns(p.requests)).toEqual([IW6]);
    const support = p.record.entries().find((e) => e.kind === "support" && (e.decisionKey ?? "").startsWith("intro:"))!;
    expect(support).toMatchObject({ decisionKey: `intro:IW-6:run:wp:${run2}`, target: "ST-W-001", intent: "compare", ladderRung: 6, source: "rules", presenter: "sibling" });
    const show = p.requests.find((q) => q.action.type === "showSigns")!.action as unknown as { signs: { idea: string; text: string }[] };
    // The signs in their approved words (ST-W-001's approved sign wording where it has one, else its words).
    expect(show.signs.map((s) => s.idea)).toEqual(IW6);
    expect(show.signs[1]!.text).toBe(words("ST-WI-005"));
    expect(show.signs[2]!.text).toBe(words("ST-WI-006"));
    expect(p.decisions().some((d) => /^R-intro-triad:\d+ delivered$/.test(d))).toBe(true);
    expect(p.debug.intro.hold()).toMatch(/signs are up/);

    // The pick of the intro-only sign ST-WI-005 opens the card in its approved words, with the intro support.
    const shownSeq = p.record.entries().filter((e) => e.kind === "action-dispatched" && e.action.type === "showSigns").at(-1)!.seq;
    recordSignPick(p.record, { sibling: "crocodile", slot: 1, idea: "ST-WI-005", text: words("ST-WI-005"), shownSeq });
    expect(p.record.entries().filter((e) => e.kind === "statement").at(-1)).toMatchObject({ statementId: "ST-WI-005", supportSeq: support.seq, response: null });
    const card = document.querySelector<HTMLElement>('[data-testid="statement-card"]')!;
    expect(card.querySelector('[data-testid="statement-card-text"]')!.textContent).toBe(words("ST-WI-005"));
    card.querySelector<HTMLButtonElement>('[data-testid="statement-disagree"]')!.click();
    const select = card.querySelector<HTMLSelectElement>('[data-testid="statement-run"]')!;
    const runs = [...select.options].map((o) => o.value).filter((v) => v !== "");
    expect(runs.length).toBeGreaterThan(0);
    // The saved run 2 is offered; the student cites it.
    const two = runs.find((v) => v.includes(String(run2))) ?? runs.at(-1)!;
    select.value = two;
    select.dispatchEvent(new Event("change"));
    card.querySelector<HTMLButtonElement>('[data-testid="statement-use-run"]')!.click();
    const answer = p.record.entries().filter((e) => e.kind === "statement" && e.statementId === "ST-WI-005" && e.response === "disagree").at(-1) as unknown as { evidence: unknown[]; supportSeq: number };
    expect(answer).toBeDefined();
    // The saved run is the student's run 2 (the picker's run ordinal).
    expect(answer.evidence).toEqual([{ kind: "run", run: 2 }]);
    // Plan 031 unit N (N8; named edit): the pick sent the three siblings away at once (ONE familyLeave), so no sign is up
    // and the statement row does not wait for a Start. Was: "the signs still up until the next Start, so the statement
    // row still waits", and the familyLeave at the next Start.
    expect(p.requests.filter((q) => q.action.type === "familyLeave")).toHaveLength(1);
    expect(p.debug.intro.hold()).toBeNull();
    expect(enginePosings(p.record.entries()).filter((e) => (e as { statementId: string }).statementId !== "ST-WI-005")).toEqual([]);

    // The next Start: no second familyLeave.
    p.ev("SimulationRestarted");
    p.ev("SimulationStarted", startPayload({ zones: [DEFAULT_ZONE, MEDIUM_ZONE], sparks: [SPARK_A, SPARK_B] }));
    await p.quiet(1_000);
    const leaves = p.requests.filter((q) => q.action.type === "familyLeave");
    expect(leaves).toHaveLength(1);
    expect(p.debug.intro.hold()).toBeNull();
    // Not twice.
    p.ev("SimulationEnded", endPayload(RESULTS.MEDIUM));
    p.save(p.starts().at(-1)!);
    await p.quiet(120_000);
    expect(showSigns(p.requests).filter((s) => s.join() === IW6.join())).toHaveLength(1);
    // The hold is over: the engine's statement row poses again at its own time (not starved), after its own other rows
    // (a question, the graph) and quiet intervals: an ordinary posing (BR3-budget = follow: the intro triad's posing is
    // not the visit's one posing, engine/facts/statements.ts).
    await p.quiet(240_000);
    expect(enginePosings(p.record.entries()).map((e) => (e as { statementId: string }).statementId).filter((id) => id !== "ST-WI-005").length).toBeGreaterThan(0);
  });

  // Plan 031 iteration 3, unit F (new case): the first-time flow is part of the engine page's intro presenter; F7's
  // pending is true from the first run until the save (the save point owed), and the flow's handle reads the record.
  it("I3-F7 / I3-F4: the flow is mounted on a2p3; pending after run 1 (save owed) until the save point's cap or a save", async () => {
    const p = page("a2p3", `${BASE}&intro=1`);
    expect(p.debug.intro.flow.status()).toMatchObject({ need: "done", celebrated: false });
    expect(introFlowPending(p.debug)).toBe(false);
    await p.run();
    expect(introFlowPending(p.debug)).toBe(true);
    await p.quiet(2_000);
    p.save(p.starts()[0]!);
    // Saved, no claim: the intro triad is owed (pending) until it is answered.
    expect(introFlowPending(p.debug)).toBe(true);
  });

  // Plan 031 iteration 3, I3-F2 (named edit): runs that support no true sign bring the save point all the same, after runs 1 and 2 (the
  // cap of two), with no runs point and no run-4 fallback. Was: three runs points, then the save point after run 4.
  // Plan 031, unit V (V5; named edit): the save points after runs 2 and 3 (was 1 and 2).
  it("I3-F2 / V5: runs at the page's defaults (both zones Mild, Setup never changed) support no true sign: the save point after runs 2 and 3 all the same; no runs point", async () => {
    const p = page("a2p3", `${BASE}&intro=1`);
    for (let i = 0; i < 4; i++) {
      await p.run([DEFAULT_ZONE, DEFAULT_ZONE]);
      await p.quiet(90_000);
    }
    const saves = p.decisions().filter((d) => d.startsWith("R-intro-save"));
    expect(saves.filter((d) => d.endsWith("delivered"))).toEqual([`R-intro-save:${p.closes()[1]} delivered`, `R-intro-save:${p.closes()[2]} delivered`]);
    expect(p.decisions().filter((d) => d.startsWith("R-intro-runs"))).toEqual([]);
    // The save of a twins run: the triad is chosen by what it settles (ST-WI-005 and 006: both discounted); the target is
    // the first settled sign the page may pose.
    p.save(p.starts()[3]!);
    await p.quiet(60_000);
    expect(showSigns(p.requests)).toEqual([IW6]);
    const support = p.record.entries().find((e) => e.kind === "support" && (e.decisionKey ?? "").startsWith("intro:"))!;
    // An intro-only statement's node kind is "intro" (as flood's), so the support's intent is "compare".
    expect(support).toMatchObject({ target: "ST-WI-005", intent: "compare" });
  });

  it("the save nudge is dropped when the student starts a run first; the triad waits while a run is open", async () => {
    const p = page("a2p3", `${BASE}&intro=1`);
    await p.run();
    await p.quiet(60_000);
    await p.run();
    // Start at once, before any quiet moment: the save point raised at run 2's close is dropped.
    p.ev("SimulationRestarted");
    p.ev("SimulationStarted", startPayload({ zones: [DEFAULT_ZONE, MEDIUM_ZONE], sparks: [SPARK_A, SPARK_B] }));
    await p.quiet(5_000);
    // Plan 031, unit V (V5; named edit, was toHaveLength(1): run 1's save point delivered): run 1 raises none, and run 2's
    // was dropped by the Start.
    expect(pointsAt(p.record.entries()).filter((x) => x === "runs:save")).toHaveLength(0);
    // A save of run 2 during run 3: the triad waits for the run's end.
    p.save(p.starts()[1]!);
    await p.quiet(20_000);
    expect(showSigns(p.requests)).toEqual([]);
    p.ev("SimulationEnded", endPayload(RESULTS.MEDIUM));
    // The engine's own graph prompt comes at the run's end; the triad waits for it and for the engine's quiet interval.
    await p.quiet(120_000);
    expect(showSigns(p.requests)).toEqual([IW6]);
  });
});

// Plan 031, unit V (V5): the fix's tests. Each fails with wildfire's intro port given no `saveFromRun` (sims/intro-ports.ts).
describe("plan 031 V5: wildfire's save point and intro triad wait for the second run", () => {
  it("run 1 raises no save point; a save of run 1 brings no triad; run 2's close brings the triad (by the saved run)", async () => {
    const p = page("a2p3", `${BASE}&intro=1`);
    await p.run();
    await p.quiet(30_000);
    expect(p.decisions().filter((d) => d.startsWith("R-intro-save"))).toEqual([]);
    const run1 = p.starts()[0]!;
    p.save(run1);
    await p.quiet(60_000);
    expect(showSigns(p.requests)).toEqual([]);
    expect(p.decisions().filter((d) => d.startsWith("R-intro-triad"))).toEqual([]);
    await p.run();
    await p.quiet(120_000);
    // Saved already: no save point at run 2, and the triad comes, keyed by the saved run 1.
    expect(p.decisions().filter((d) => d.startsWith("R-intro-save"))).toEqual([]);
    expect(showSigns(p.requests)).toEqual([IW6]);
    expect(p.record.entries().find((e) => e.kind === "support" && (e.decisionKey ?? "").startsWith("intro:"))).toMatchObject({ decisionKey: `intro:IW-6:run:wp:${run1}` });
  });
  it("whether or not Setup was changed: two runs at the page's own settings bring the save point at run 2", async () => {
    const p = page("a2p3", `${BASE}&intro=1`);
    await p.run([DEFAULT_ZONE, DEFAULT_ZONE]);
    await p.quiet(60_000);
    await p.run([DEFAULT_ZONE, DEFAULT_ZONE]);
    await p.quiet(60_000);
    expect(p.decisions().filter((d) => d.startsWith("R-intro-save") && d.endsWith("delivered"))).toEqual([`R-intro-save:${p.closes()[1]} delivered`]);
  });
});

// Plan 031, unit W (W3; plan "Iteration 10", "Unit W"; the owner, 2026-12-16, verbatim: "prompt for run saving after the first
// run following the Setup tour regardless of whether Setup was used."; docs/completion/031-W.md): the save point comes at the
// first a2p3 run that closes AFTER the Setup stop's words were shown (a `tour-words` entry at terrain-button; the tour is not
// mounted here, so the entry is written as features/tour-mount.ts writes it), with "the page's second closed run" (unit V)
// kept as the fall-back. In the ordinary walk the two are the same run (the Setup stop always comes after the first close).
// They differ when the record counted the first close on ANOTHER page: a run started on a2p4 and still open when the student
// came to a2p3 (the record's run tracker carries an open run across pages and loads; its first a2p3 Start is a resume, and
// its end closes a run of a2p4), while the tour's cue counted that end as a2p3's first close and showed Restart, then Setup.
describe("plan 031 W3: wildfire's save point at the first close after the Setup stop", () => {
  it("a run left open on a2p4 ends on a2p3 (an a2p4 close); Setup's words shown; the next a2p3 run, the page's FIRST closed run, brings the save point", async () => {
    const p = page("a2p3", `${BASE}&intro=1`);
    p.record.setRung("a2p4");
    p.ev("SimulationStarted", startPayload({ zones: [DEFAULT_ZONE, MEDIUM_ZONE], sparks: [SPARK_A, SPARK_B] }));
    await p.quiet(1_000);
    p.record.setRung("a2p3");
    await p.quiet(1_000);
    // On a2p3 the student's Start resumes the open run (for the record); its natural end closes it, a run of a2p4.
    p.ev("SimulationStarted", startPayload({ zones: [DEFAULT_ZONE, MEDIUM_ZONE], sparks: [SPARK_A, SPARK_B] }));
    await p.quiet(40_000);
    p.ev("SimulationEnded", endPayload(RESULTS.MEDIUM));
    await p.quiet(30_000);
    expect(p.decisions().filter((d) => d.startsWith("R-intro-save"))).toEqual([]);
    // The tour's Restart stop, then at the Restart its Setup stop: Setup's words recorded.
    p.record.append({ kind: "tour-words", anchor: "terrain-button", from: "gloss", rows: ["W-V-W-tour-setup"] } as never);
    // The next run: a2p3's first closed run, the first after the Setup stop.
    await p.run();
    await p.quiet(90_000);
    expect(p.decisions()).toContain(`R-intro-save:${p.closes().at(-1)} delivered`);
    expect(pointsAt(p.record.entries()).filter((x) => x === "runs:save")).toHaveLength(1);
  });
  it("without the Setup stop's words the same walk brings no save point at that run (the fall-back: a2p3's second closed run)", async () => {
    const p = page("a2p3", `${BASE}&intro=1`);
    p.record.setRung("a2p4");
    p.ev("SimulationStarted", startPayload({ zones: [DEFAULT_ZONE, MEDIUM_ZONE], sparks: [SPARK_A, SPARK_B] }));
    await p.quiet(1_000);
    p.record.setRung("a2p3");
    await p.quiet(1_000);
    p.ev("SimulationStarted", startPayload({ zones: [DEFAULT_ZONE, MEDIUM_ZONE], sparks: [SPARK_A, SPARK_B] }));
    await p.quiet(40_000);
    p.ev("SimulationEnded", endPayload(RESULTS.MEDIUM));
    await p.quiet(30_000);
    await p.run();
    await p.quiet(90_000);
    expect(p.decisions().filter((d) => d.startsWith("R-intro-save"))).toEqual([]);
    await p.run();
    await p.quiet(90_000);
    expect(p.decisions()).toContain(`R-intro-save:${p.closes().at(-1)} delivered`);
  });
  it("the ordinary walk: run 1, the Setup stop's words, run 2: the save point at run 2 (as unit V's second closed run)", async () => {
    const p = page("a2p3", `${BASE}&intro=1`);
    await p.run();
    await p.quiet(30_000);
    p.record.append({ kind: "tour-words", anchor: "terrain-button", from: "gloss", rows: ["W-V-W-tour-setup"] } as never);
    await p.run();
    await p.quiet(90_000);
    expect(p.decisions().filter((d) => d.startsWith("R-intro-save") && d.endsWith("delivered"))).toEqual([`R-intro-save:${p.closes()[1]} delivered`]);
  });
});

describe("plan 030 WP: nothing of it without intro=1, and nothing on a page with no intro row", () => {
  // The same walk: two runs, a save of run 2, quiet moments.
  // The walk's moves and posings are read at its end (each walk's engine stays mounted; a later walk's clock would run on).
  async function walk(pageId: string, search: string) {
    const p = page(pageId, search);
    await p.run();
    await p.quiet(60_000);
    await p.run();
    await p.quiet(60_000);
    p.save(p.starts()[1]!);
    await p.quiet(60_000);
    await p.run();
    await p.quiet(90_000);
    const moves = p.requests.map((q) => JSON.stringify(q.action));
    const posings = p.record.entries().filter((e) => e.kind === "statement" || e.kind === "support").map((e) => `${e.kind}:${(e as { statementId?: string }).statementId ?? (e as { target?: string }).target}:${(e as { decisionKey?: string }).decisionKey ?? ""}`);
    p.engine.dispose();
    return { ...p, moves, posings };
  }
  // What the engine did, without seqs and times.
  const moves = (p: Awaited<ReturnType<typeof walk>>) => p.moves;
  const posings = (p: Awaited<ReturnType<typeof walk>>) => p.posings;

  it("a2p3 without intro=1: no intro debug, no intro point, no intro signs; the engine's own moves as with intro=0", async () => {
    const off = await walk("a2p3", BASE);
    expect(off.debug.intro).toBeUndefined();
    expect(off.debug.introRefused).toBeUndefined();
    expect(pointsAt(off.record.entries())).not.toContain("runs:save");
    expect(showSigns(off.requests).filter((s) => s.join() === IW6.join())).toEqual([]);
    expect(off.record.entries().some((e) => e.kind === "support" && (e.decisionKey ?? "").startsWith("intro:"))).toBe(false);
    const zero = await walk("a2p3", `${BASE}&intro=0`);
    expect(moves(zero)).toEqual(moves(off));
    expect(posings(zero)).toEqual(posings(off));
  });

  it("a2p4 with intro=1 (IW-6 is a2p3 only): no intro row, no intro point, no hold; the engine's moves exactly as without intro=1", async () => {
    const on = await walk("a2p4", `${BASE}&intro=1`);
    expect(on.debug.intro.rows).toEqual(["IW-6"]);
    expect(on.debug.intro.hold()).toBeNull();
    expect(on.decisions()).toEqual([]);
    expect(showSigns(on.requests).filter((s) => s.join() === IW6.join())).toEqual([]);
    const off = await walk("a2p4", BASE);
    expect(moves(on)).toEqual(moves(off));
    expect(posings(on)).toEqual(posings(off));
  });
});
