// @vitest-environment jsdom
// Plan 025, unit RP6: the Evolution Readiness saved-runs member (./run-record.ts) and its replay view
// (./replay-view.ts). jsdom: `@hazbot/sim-host`'s bridge index reads `window` when it is imported.
//
//  - the member's shape (`isRunRecordMember`, the check the bridge applies);
//  - a piece built from the runs of plan 022's three captured streams (fixtures/evolution-readiness/log-stream-*.jsonl,
//    read unedited): each run's stop point paired with the episode record the shell would hold for it (the stream's
//    model, seed 7, ticks from the wall-clock span at K13's 54.5 ms a step, the student's inputs before the Start at
//    tick 0), packed and unpacked deep-equal;
//  - reproducibility: K11 (incarnations.json `replay`), BG8 (`replayAfterReset` for an episode begun at a Reset) and the
//    Lab's checks adapted;
//  - the replay query (the record's seed), the digest (without `running`), continuation, model time (K13), the
//    replay instance's own record, and the card's lines (BG2; draft rows, K14).
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { EVO_SCAFFOLD_WORDS, type EvidenceEntry } from "@hazbot/contracts";
import { isRunRecordMember } from "@hazbot/sim-host";
import { ER_RECORD_FORMAT, type ErModelState, type ErRunRead, type ErRunRecord } from "@hazbot/sim-host/sims/evolution-readiness";
import { describe, expect, it } from "vitest";
import { NOT_REPRODUCIBLE, REPLAY_PIECE_FORMAT, itemOf } from "../../evidence/saved";
import { stopPointTime } from "../../features/flood-statement";
import { cardModel, momentStateOf } from "../../features/saved-runs";
import type { RunFacts, RunPieceCommon } from "../../evidence/run-record";
import { erStreamRecord } from "../../curricula/evolution-readiness/streams.testkit";
import incarnations from "./incarnations.json";
import { ER_ANCHORS_BY_MODEL } from "./layout";
import { createErPhase } from "./run-phase";
import {
  ER_MS_PER_TICK,
  ER_NOT_REPRODUCIBLE,
  erCardSetup,
  erCardTitle,
  erClock,
  erPositionWords,
  erSecondOfTick,
  erContinues,
  erDigestOf,
  erOutcomeWords,
  erReadingOf,
  erReplayQuery,
  erReplayStatus,
  erReproducibility,
  erRunRecord,
  erSameRecord,
  erStateText,
  isErReplayPiece,
  type ErReplayPiece,
  type ErReplayStatus,
} from "./run-record";
import { ER_REPLAY_MODE, ER_RUN_CHANGING, ER_VIEWING, erReplayView } from "./replay-view";

// The repository root, five folders up (jsdom's URL is not a file URL, so a path is built, as ./adapter.test.ts does).
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../..");
const fixture = (name: string): string => readFileSync(path.join(REPO, "fixtures/evolution-readiness", name), "utf8");
const BUILD = "er/867018e+5+022-ER2";
const EXACT: () => ErReplayStatus = () => ({ replay: "exact", afterReset: "exact" });
const common = (digest: string): RunPieceCommon => ({ pieceFormat: REPLAY_PIECE_FORMAT, params: "", build: BUILD, digest, engine: { family: "chromium", major: 130 } });

const stateOf = (model: string, counts: Record<string, number>, running = false): ErModelState => ({
  model,
  date: 0,
  season: null,
  running,
  counts: Object.fromEntries(Object.entries(counts).map(([k, n]) => [k, { total: n, by: {} }])),
  settings: {},
});

// The runs of a stream as the adapter's phase sees them: each run's start entry and its first stop (the stop point).
function stopPoints(entries: readonly EvidenceEntry[]): { start: EvidenceEntry; stop: EvidenceEntry }[] {
  const phase = createErPhase();
  const out: { start: EvidenceEntry; stop: EvidenceEntry }[] = [];
  for (const e of entries) {
    if (e.kind !== "student-event") continue;
    const before = phase.current;
    const after = phase.observe(e.name, e.data, e.seq);
    const stopped = (after.phase === "paused" && before.phase === "running") || (after.phase === "ended" && before.phase !== "ended");
    if (stopped && after.startedSeq !== null) out.push({ start: entries.find((x) => x.seq === after.startedSeq)!, stop: e });
  }
  return out;
}

// The record the shell would hold at a stop point of a captured stream (see the header).
function recordAt(entries: readonly EvidenceEntry[], p: { start: EvidenceEntry; stop: EvidenceEntry }): ErRunRecord {
  const loaded = entries.find((e) => e.kind === "student-event" && e.name === "ModelLoaded") as { data: { model: string } };
  const ticks = Math.floor((p.stop.at - p.start.at) / ER_MS_PER_TICK);
  const before = entries.filter((e) => e.kind === "student-event" && e.seq < p.start.seq && e.name !== "ModelLoaded");
  return {
    format: ER_RECORD_FORMAT,
    model: loaded.data.model,
    seed: 7,
    build: BUILD,
    episode: 0,
    start: { via: "load", rng: { model: 7, input: 7 ^ 0x9e3779b9 }, settings: {} },
    inputs: [
      ...before.map(() => ({ tick: 0, type: "click", target: '[data-testid="add-seeds"]', x: 0.5, y: 0.5, running: false })),
      { tick: 0, type: "click", target: '[data-testid="play"]', x: 0.5, y: 0.5, running: false },
      { tick: ticks, type: "click", target: '[data-testid="pause"]', x: 0.5, y: 0.5, running: true },
    ],
    ticks,
    hashEvery: 10,
    hashes: Array.from({ length: Math.floor(ticks / 10) }, (_, i) => (Math.imul(i + 1, 2654435761) >>> 0)),
    startHash: 2166136261,
    running: false,
    speed: 50,
  };
}

describe("the member's shape", () => {
  it("is a saved-runs member with a replay view, as the bridge checks it", () => {
    expect(isRunRecordMember(erRunRecord)).toBe(true);
    expect(erRunRecord.replayView).toBe(erReplayView);
    expect(erRunRecord.card.outcome).toBeDefined();
  });
});

describe("plan 022's three captured streams: a piece from each run's stop point", () => {
  const streams = [
    ["log-stream-hawk-rabbit-evolution.jsonl", "hawk-rabbit-evolution", 1],
    ["log-stream-five-sunlight-one-plant.jsonl", "five-sunlight-one-plant", 1],
    ["log-stream-dam-plants-rabbits.jsonl", "dam-plants-rabbits", 0],
  ] as const;
  for (const [file, model, runs] of streams) {
    it(`${file}: ${runs} run(s); each stop point's record packs into a piece that unpacks deep-equal`, async () => {
      const entries = erStreamRecord(fixture(file), model);
      const points = stopPoints(entries);
      expect(points.length).toBe(runs);
      for (const p of points) {
        const record = recordAt(entries, p);
        const read: ErRunRead = { ...record, state: stateOf(model, { "varied plants": 3 }) };
        const digest = await erDigestOf(read.state);
        const params = `model=${model}`;
        const facts: RunFacts<ErRunRead> = { run: read, started: (p.start as { data?: unknown }).data, params, build: BUILD, digest };
        expect(erReproducibility(facts, EXACT)).toEqual({ reproducible: true, reason: null });
        const piece = erRunRecord.piece(read, { ...common(digest), params });
        expect(isErReplayPiece(piece)).toBe(true);
        expect(erRunRecord.isPiece(piece)).toBe(true);
        expect(typeof piece.hashes).toBe("string");
        expect(erRunRecord.unpack(piece)).toEqual(record);
        expect(erRunRecord.unpack(JSON.parse(JSON.stringify(piece)) as ErReplayPiece)).toEqual(record);
        expect(erRunRecord.replayQuery(piece.params, piece)).toBe(`model=${model}&seed=7`);
        expect(erRunRecord.continues(piece, piece)).toBe(true);
        expect(erRunRecord.tickMinutes(record)).toHaveLength(record.ticks + 1);
      }
    });
  }
  it("the hawk run's stop point is 555 ticks after its start (30283 ms at 54.5 ms a step)", () => {
    const entries = erStreamRecord(fixture("log-stream-hawk-rabbit-evolution.jsonl"), "hawk-rabbit-evolution");
    expect(recordAt(entries, stopPoints(entries)[0]!).ticks).toBe(555);
  });
});

describe("reproducibility (K11, BG8, then the Lab's checks adapted)", () => {
  const model = "super-model-no-foxes";
  const base: ErRunRecord = {
    format: ER_RECORD_FORMAT,
    model,
    seed: 7,
    build: BUILD,
    episode: 0,
    start: { via: "load", rng: { model: 7, input: 1 }, settings: {} },
    inputs: [{ tick: 0, type: "click", target: '[data-testid="play"]', running: false }],
    ticks: 25,
    hashEvery: 10,
    hashes: [1, 2],
    startHash: 3,
    running: false,
    speed: null,
  };
  const read: ErRunRead = { ...base, state: stateOf(model, { rabbits: 4 }) };
  const DIGEST = "a".repeat(64);
  const f = (over: Partial<RunFacts<ErRunRead>> = {}, run: Partial<ErRunRead> = {}): RunFacts<ErRunRead> => ({
    run: { ...read, ...run },
    started: { tick: 0, phase: "setup" },
    params: `model=${model}`,
    build: BUILD,
    digest: DIGEST,
    ...over,
  });
  const r = (facts: RunFacts<ErRunRead>, status: () => ErReplayStatus = EXACT) => erReproducibility(facts, status).reason;

  it("no hook, no run", () => {
    expect(r(f({ run: "no-hook" }))).toBe(NOT_REPRODUCIBLE.noHook);
    expect(r(f({ run: null }))).toBe(NOT_REPRODUCIBLE.noRecord);
  });

  it("K11: the incarnation's replay must be exact; not measured and none are told apart", () => {
    expect(r(f(), () => ({ replay: null, afterReset: null }))).toBe(ER_NOT_REPRODUCIBLE.notMeasured);
    expect(r(f(), () => ({ replay: "none", afterReset: null }))).toBe(ER_NOT_REPRODUCIBLE.none);
    expect(r(f(), () => ({ replay: "exact", afterReset: null }))).toBeNull();
  });

  it("BG8: an episode begun at a Reset also needs replayAfterReset exact", () => {
    const reset = { start: { via: "reset" as const, rng: { model: 1, input: 2 }, settings: {} }, episode: 1 };
    expect(r(f({}, reset), () => ({ replay: "exact", afterReset: null }))).toBe(ER_NOT_REPRODUCIBLE.afterResetNotMeasured);
    expect(r(f({}, reset), () => ({ replay: "exact", afterReset: "none" }))).toBe(ER_NOT_REPRODUCIBLE.afterResetNone);
    expect(r(f({}, reset), EXACT)).toBeNull();
  });

  it("the live manifest: what incarnations.json says today, read by the member with no change when RP4 adds `replay`", () => {
    const manifest = (incarnations as unknown as { incarnations: Record<string, unknown>[] }).incarnations;
    for (const i of manifest) {
      const id = i.id as string;
      const status = erReplayStatus(id);
      const want = i.replay === "exact" ? null : i.replay === "none" ? ER_NOT_REPRODUCIBLE.none : ER_NOT_REPRODUCIBLE.notMeasured;
      expect([id, status.replay === null ? undefined : status.replay]).toEqual([id, i.replay === "exact" || i.replay === "none" ? i.replay : undefined]);
      expect([id, erRunRecord.reproducibility(f({ params: `model=${id}` }, { model: id })).reason]).toEqual([id, want]);
    }
    expect(erReplayStatus("no-such-model")).toEqual({ replay: null, afterReset: null });
  });

  it("seed, other run, steps, inputs, params, build, digest: the first that applies", () => {
    expect(r(f({}, { seed: null }))).toBe(NOT_REPRODUCIBLE.seeds);
    expect(r(f({ params: "model=grass-variation" }))).toBe(NOT_REPRODUCIBLE.otherRun);
    expect(r(f({ started: { tick: 26, phase: "setup" } }))).toBe(NOT_REPRODUCIBLE.otherRun);
    expect(r(f({ started: {} }))).toBeNull();
    expect(r(f({}, { hashes: [1] }))).toBe(NOT_REPRODUCIBLE.steps);
    expect(r(f({}, { hashes: [1, 2, 3] }))).toBe(NOT_REPRODUCIBLE.steps);
    expect(r(f({}, { ticks: 29 }))).toBeNull();
    expect(r(f({}, { ticks: 30 }))).toBe(NOT_REPRODUCIBLE.steps);
    expect(r(f({}, { start: null }))).toBe(NOT_REPRODUCIBLE.steps);
    expect(r(f({}, { startHash: null }))).toBe(NOT_REPRODUCIBLE.steps);
    expect(r(f({}, { inputs: [{ tick: 26, type: "click", target: "field", running: true }] }))).toBe(NOT_REPRODUCIBLE.inputs);
    expect(r(f({}, { inputs: [{ tick: 25, type: "click", target: "field", running: true }] }))).toBeNull();
    expect(r(f({ params: null }))).toBe(NOT_REPRODUCIBLE.params);
    expect(r(f({ build: null }))).toBe(NOT_REPRODUCIBLE.build);
    expect(r(f({ digest: null }))).toBe(NOT_REPRODUCIBLE.state);
    expect(r(f({ digest: "xyz" }))).toBe(NOT_REPRODUCIBLE.state);
  });
});

describe("the replay query, the digest, continuation, model time, the instance's own record", () => {
  it("the frame opens with the record's seed: set, or replaced, never doubled; the view appends replayMode=true", () => {
    expect(erReplayQuery("model=grass-variation", { seed: 7 })).toBe("model=grass-variation&seed=7");
    expect(erReplayQuery("model=grass-variation&seed=99", { seed: 4294967295 })).toBe("model=grass-variation&seed=4294967295");
    expect(erReplayView.query(erReplayQuery("model=grass-variation", { seed: 7 }))).toBe(`model=grass-variation&seed=7&${ER_REPLAY_MODE}`);
    expect(erReplayView.query("")).toBe(ER_REPLAY_MODE);
  });

  it("the digest is sha-256 of the canonical state without `running`; any count, setting or date changes it", async () => {
    const s = stateOf("grass-variation", { grass: 10, rabbits: 2 });
    const d = await erDigestOf(s);
    expect(d).toMatch(/^[0-9a-f]{64}$/);
    expect(await erDigestOf({ ...s, running: true })).toBe(d);
    expect(await erDigestOf({ ...s, counts: { ...s.counts, rabbits: { total: 3, by: {} } } })).not.toBe(d);
    expect(await erDigestOf({ ...s, settings: { "water-level-select": "Most" } })).not.toBe(d);
    expect(await erDigestOf({ ...s, date: 1 })).not.toBe(d);
    // Key order does not matter (canonical JSON).
    expect(await erDigestOf({ settings: {}, counts: { rabbits: { by: {}, total: 2 }, grass: { total: 10, by: {} } }, season: null, date: 0, running: false, model: "grass-variation" })).toBe(d);
    expect(erStateText(s)).not.toContain("running");
    await expect(erDigestOf({})).rejects.toThrow();
    expect(await erRunRecord.digest(s)).toBe(d);
  });

  const rec = (ticks: number, inputs: ErRunRecord["inputs"]): ErRunRecord => ({
    format: ER_RECORD_FORMAT,
    model: "hawk-controllable",
    seed: 7,
    build: BUILD,
    episode: 0,
    start: { via: "load", rng: null, settings: {} },
    inputs,
    ticks,
    hashEvery: 10,
    hashes: Array.from({ length: Math.floor(ticks / 10) }, (_, i) => i + 1),
    startHash: 5,
    running: true,
    speed: null,
  });
  const pieceOf = (r: ErRunRecord): ErReplayPiece => erRunRecord.piece({ ...r, state: stateOf(r.model, {}) }, { ...common("b".repeat(64)), params: `model=${r.model}` });
  const move = (tick: number, x: number) => ({ tick, type: "mousemove", target: "field", x, y: 1, running: true });

  it("continues: the same start and a prefix of inputs and hashes; a move of the last tick may be replaced (K7)", () => {
    const was = pieceOf(rec(30, [move(30, 1)]));
    expect(erContinues(was, pieceOf(rec(45, [move(30, 1), move(44, 2)])))).toBe(true);
    expect(erContinues(was, pieceOf(rec(45, [move(30, 9), move(44, 2)])))).toBe(true);
    expect(erContinues(pieceOf(rec(30, [move(29, 1), move(30, 1)])), pieceOf(rec(45, [move(29, 9), move(30, 1)])))).toBe(false);
    expect(erContinues(was, pieceOf({ ...rec(45, [move(30, 1)]), hashes: [1, 2, 9, 4] }))).toBe(false);
    expect(erContinues(was, pieceOf({ ...rec(45, [move(30, 1)]), startHash: 6 }))).toBe(false);
    expect(erContinues(was, pieceOf({ ...rec(45, [move(30, 1)]), episode: 1 }))).toBe(false);
    expect(erContinues(was, pieceOf({ ...rec(45, [move(30, 1)]), seed: 8 }))).toBe(false);
    expect(erContinues(pieceOf(rec(45, [])), pieceOf(rec(30, [])))).toBe(false);
  });

  // Plan 028, unit SB (named edit; was "K13: model time is 54.5 ms a tick, in minutes": t[1] = 54.5 / 60000,
  // t[1100] = 0.999166): the member reads one model second as one hour of the shared viewer, so the storyboard's moment
  // (features/replay.ts `hourOf`) is the model second (docs/completion/028-SB.md).
  it("K13 and SB: model time is 54.5 ms a tick; tickMinutes reads one model second as 60 (an hour of the viewer)", () => {
    const t = erRunRecord.tickMinutes(rec(1100, []));
    expect(t).toHaveLength(1101);
    expect(t[0]).toBe(0);
    expect(t[1]).toBeCloseTo((54.5 / 1000) * 60, 9);
    expect(t[1100]).toBeCloseTo((1100 * 54.5 / 1000) * 60, 6);
    // The viewer's hour of each tick is the model second, equal to the shell's (log.js secondOfTick) for every tick.
    for (let i = 0; i <= 1100; i++) expect(Math.floor(t[i]! / 60), String(i)).toBe(erSecondOfTick(i));
    expect([0, 18, 19, 1100].map(erSecondOfTick)).toEqual([0, 0, 1, 59]);
  });

  it("sameRecord: the replay instance's own read (hazbotReplay.read) did what the record says", () => {
    const r = rec(30, [{ tick: 0, type: "click", target: '[data-testid="mountains5"]', running: false }, { tick: 0, type: "change", target: '[data-testid="mountains5"]', value: true, running: false }]);
    const own = { format: ER_RECORD_FORMAT, model: r.model, seed: 7, build: BUILD, ticks: 30, hashEvery: 10, hashes: [1, 2, 3], startHash: 5, inputs: [r.inputs[0], { ...r.inputs[1], skipped: true }], firstDifference: null, reason: null, state: {} };
    expect(erSameRecord(own, r)).toBe(true);
    expect(erRunRecord.sameRecord(own, r)).toBe(true);
    expect(erSameRecord({ ...own, ticks: 29 }, r)).toBe(false);
    expect(erSameRecord({ ...own, hashes: [1, 2, 4] }, r)).toBe(false);
    expect(erSameRecord({ ...own, firstDifference: { tick: 20, recorded: 2, replayed: 4 } }, r)).toBe(false);
    expect(erSameRecord({ ...own, reason: "a target did not resolve" }, r)).toBe(false);
    expect(erSameRecord({ ...own, inputs: [] }, r)).toBe(false);
    expect(erSameRecord(null, r)).toBe(false);
  });

  it("checkFacts: the model, the date and the counts by species", () => {
    expect(erRunRecord.checkFacts(stateOf("grass-variation", { grass: 10 }))).toEqual({ model: "grass-variation", date: 0, counts: { grass: 10 } });
    expect(erRunRecord.checkFacts(null)).toEqual({ model: null, date: null, counts: null });
  });
});

describe("the card's lines (BG2) and the replay view", () => {
  const reading = { counts: { rabbits: { total: 12, by: {} }, hawks: { total: 2, by: {} } }, settings: { mountains1: true, mountains5: false, "water-level-select": "Most" } };

  // Plan 028, unit AP (named edits; was: the rows drafts, and the lines "[draft]" with drafts=1, none without): the
  // owner approved the W16 rows (docs/completion/EVO-OWNER-ANSWERS-2026-12-10.md), so the lines show unmarked, with and
  // without drafts=1.
  it("the rows are this curriculum's, approved by the owner (K14)", () => {
    for (const id of ["W16-start-field", "W16-start-settings", "W16-stop-counts", "W16-title-stopped", "W16-title-run"]) {
      expect([id, EVO_SCAFFOLD_WORDS.find((r) => r.id === id)?.status]).toEqual([id, "approved"]);
    }
  });

  it("a reading in the data gives the setup and outcome lines, unmarked, with and without drafts=1", () => {
    for (const search of ["?drafts=1", ""]) {
      expect(erCardSetup({ tick: 0, phase: "setup", state: reading }, search)).toEqual([
        "At the start: 2 hawks, 12 rabbits",
        "Settings at the start: mountains1, water-level-select Most",
      ]);
    }
    expect(erCardSetup({ tick: 0, phase: "setup" }, "?drafts=1")).toEqual([]);
    const o = erReadingOf({ by: "student", tick: 40, phase: "running", ...reading });
    expect(o).not.toBeNull();
    expect(erOutcomeWords(o!, "?drafts=1")).toBe("At the stop: 2 hawks, 12 rabbits");
    expect(erOutcomeWords(o!, "")).toBe("At the stop: 2 hawks, 12 rabbits");
    // A saved `state` piece (the model state itself) is a reading too.
    expect(erReadingOf(stateOf("grass-variation", { grass: 3 }))?.counts).toEqual([["grass", 3]]);
    // Today's stop data carries none.
    expect(erReadingOf({ by: "student", tick: 40, phase: "running" })).toBeNull();
    expect(erRunRecord.card.outcome!.graph(o)).toBeNull();
  });

  it("the replay view: viewing and run-changing controls by the page's test ids; the display is the model's anchors", () => {
    expect(ER_VIEWING.map((c) => c.id)).toEqual(["chart-visibility", "fullscreen-button"]);
    const changing = ER_RUN_CHANGING.map((c) => c.id);
    for (const id of ["play", "pause", "reset", "add-rabbits", "info", "carry", "up", "mountains1", "make-graph", "speed-slider", "field"]) expect(changing).toContain(id);
    for (const c of ER_VIEWING) expect(changing).not.toContain(c.id);
    const d = erReplayView.display({ model: "dam-plants-rabbits" } as ErRunRead, null);
    expect(d?.controls.shown).toEqual([...ER_ANCHORS_BY_MODEL["dam-plants-rabbits"]]);
    expect(d?.settings).toEqual({ model: "dam-plants-rabbits" });
  });
  // Unit RP8, the owner's two decisions of 2026-12-10 (docs/completion/025-RP8.md).
  it("RP8: the shelf identifies a run by ModelStarted and a moment by ModelStopped; a moment's state is the stop entry's reading", () => {
    const at = { at: 0, rung: "a10p5" };
    const entries = [
      { kind: "session", seq: 1, sessionId: "s1", ...at },
      { kind: "student-event", seq: 2, name: "ModelStarted", data: {}, ...at },
      { kind: "student-event", seq: 3, name: "ModelStopped", data: { by: "student", state: stateOf("super-model-no-foxes", { rabbits: 86 }) }, ...at },
      { kind: "student-event", seq: 4, name: "ModelReset", data: {}, ...at },
    ] as unknown as EvidenceEntry[];
    expect(itemOf(entries, 2)).toMatchObject({ item: "run:s1:2", itemKind: "run", page: "a10p5" });
    expect(itemOf(entries, 2, 3)).toMatchObject({ item: "moment:s1:2:3", itemKind: "moment" });
    expect(itemOf(entries, 2, 4)).toBeNull();
    expect(itemOf(entries, 3)).toBeNull();
    const state = momentStateOf(erRunRecord, (entries[2] as { data?: unknown }).data);
    expect(state).toEqual(stateOf("super-model-no-foxes", { rabbits: 86 }));
    expect(erReadingOf(state)?.counts).toEqual([["rabbits", 86]]);
    // A stop logged before BG3 carries no reading; a member without `momentState` (every other simulation's) gives none.
    expect(momentStateOf(erRunRecord, { by: "student" })).toBeNull();
    const { momentState: _m, ...other } = erRunRecord;
    expect(momentStateOf(other, (entries[2] as { data?: unknown }).data)).toBeNull();
    expect(momentStateOf(null, {})).toBeNull();
  });
  // Plan 026, units S1 and S2 (docs/completion/026-S0.md corrects two example figures of the plan: tick 55 reads "0:02"
  // and 0.545 minutes reads "0:32" by the rule; tick 56 and 0.55 minutes give the strings the plan quotes).
  describe("plan 026: the card's own title (S1) and the film's clock (S2)", () => {
    const at = { at: 0, rung: "a10p5" };
    const stream = (stopData: unknown): EvidenceEntry[] =>
      [
        { kind: "session", seq: 1, sessionId: "s1", ...at },
        { kind: "student-event", seq: 2, name: "ModelStarted", data: { tick: 0, phase: "setup" }, ...at },
        { kind: "student-event", seq: 3, name: "ModelStopped", data: stopData, ...at },
      ] as unknown as EvidenceEntry[];
    const moment = { kind: "saved", seq: 4, item: "moment:s1:2:3", itemKind: "moment", sessionId: "s1", startedSeq: 2, pausedSeq: 3, page: "a10p5", pieces: ["picture"], reproducible: true, reason: null, ...at } as never;
    const context = (sim: unknown) => ({ loadSeq: 1, liveStartedSeq: 2, pageLabel: () => "", timeOf: () => "10:42", sim: sim as never });
    const withSearch = <T>(search: string, f: () => T): T => {
      const was = window.location.search;
      window.history.replaceState(null, "", `${window.location.pathname}${search}`);
      try {
        return f();
      } finally {
        window.history.replaceState(null, "", `${window.location.pathname}${was}`);
      }
    };
    const titleOf = (search: string, stopData: unknown, sim: unknown = { key: "evolution-readiness" }): string =>
      withSearch(search, () => cardModel(stream(stopData), moment, null, context(sim)).title);

    // Plan 028, unit AP (named edit; was "… titled by the member with drafts=1 ([draft]), and by the shared words
    // without"): W16-title-stopped and W16-stopped-no-time are approved, so the member titles it, unmarked, either way.
    it("S1: through cardModel, a paused save is titled by the member, unmarked, with and without drafts=1", () => {
      for (const search of ["?drafts=1", ""]) {
        expect(titleOf(search, { by: "student", tick: 56, phase: "running" })).toBe("Run 1, stopped at 0:03");
        // The plan's own example tick: 55 x 54.5 ms = 2997.5 ms, whole seconds rounded down.
        expect(titleOf(search, { by: "student", tick: 55, phase: "running" })).toBe("Run 1, stopped at 0:02");
        // A stop with no tick (a stream logged before plan 025 RP1).
        expect(titleOf(search, { by: "student" })).toBe("Run 1, stopped");
      }
    });

    it("S1: the time is the statement card's for the same stop; a member with no `title` keeps the shared title", () => {
      for (let tick = 0; tick <= 2000; tick++) expect([tick, erClock(tick * ER_MS_PER_TICK)]).toEqual([tick, stopPointTime(tick, ER_MS_PER_TICK)]);
      // Plan 028 AP (was "… [draft]", and null without drafts=1): the W16 titles are approved.
      expect(erCardTitle({ n: 1, kind: "moment", stopData: { tick: 1200 } }, "?drafts=1")).toBe("Run 1, stopped at 1:05");
      expect(erCardTitle({ n: 2, kind: "run", stopData: null }, "?drafts=1")).toBe("Run 2");
      expect(erCardTitle({ n: null, kind: "moment", stopData: { tick: 56 } }, "?drafts=1")).toBeNull();
      expect(erCardTitle({ n: 1, kind: "moment", stopData: { tick: 56 } }, "")).toBe("Run 1, stopped at 0:03");
      // Flood's member has no `title` (the default simulation here): the shared words, with drafts=1 too.
      const flood = cardModel(
        [
          { kind: "session", seq: 1, sessionId: "s1", ...at },
          { kind: "student-event", seq: 2, name: "SimulationStarted", data: {}, ...at },
          { kind: "student-event", seq: 3, name: "SimulationStopped", data: {}, ...at },
        ] as unknown as EvidenceEntry[],
        moment,
        null,
        context({ key: "flooding-model" }),
      );
      expect(flood.title).toBe("Moment in run 1");
    });

    it("S2: the film's position is minutes and seconds, an approved row: shown with and without drafts=1", () => {
      expect(EVO_SCAFFOLD_WORDS.find((w) => w.id === "W16-film-time")?.status).toBe("approved");
      for (const search of ["?drafts=1", ""]) {
        expect(erPositionWords(0.2, 0.55, search)).toBe("0:12 of 0:33");
        // The plan's own example: 0.545 minutes is 32.7 s, rounded down (docs/completion/026-S0.md).
        expect(erPositionWords(0.2, 0.545, search)).toBe("0:12 of 0:32");
        expect(erPositionWords(0, 0, search)).toBe("0:00 of 0:00");
        expect(erPositionWords(1.5, 10, search)).toBe("1:30 of 10:00");
      }
      // Plan 028, unit SB (named edit; was `positionWords!(0.2, 0.55)`, real minutes): the member is handed
      // tickMinutes's values (a model second as 60), so 12 s and 33 s are 720 and 1980.
      expect(erRunRecord.positionWords!(720, 1980)).toBe("0:12 of 0:33");
      const t = erRunRecord.tickMinutes({ ticks: 605 } as never);
      expect(erRunRecord.positionWords!(t[220]!, t[605]!)).toBe(erPositionWords((220 * 54.5) / 60000, (605 * 54.5) / 60000, ""));
      // Plan 028, unit AP (was: only W16-film-time not a draft): every W15 and W16 row is approved now; the curriculum's
      // other rows (W5, W6, W17: new since the owner's review) are drafts.
      // Plan 028, unit AP2 (named edit; was the nine W15 and W16 rows): round 2 approved the rest (W5, W6, W17), so no
      // row of the curriculum's own table is a draft.
      expect(EVO_SCAFFOLD_WORDS.filter((w) => w.status !== "approved").map((w) => w.id)).toEqual([]);
    });
  });
});
