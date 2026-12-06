// Plan 018, unit SC1, G1-13 (the owner: "yes" to docs/completion/018-G1.md item 13: "hold the proposal until the
// interval ends, as the scheduler does"; the plan's amendment "(triad timing; unit SC1: ...)";
// docs/completion/018-SC1.md). A recorded or model proposer's proposal that arrives inside the 20 s quiet interval is
// HELD until the interval ends, not refused and lost; when released it is still subject to the budget and the run
// rules. SYNTHETIC records only, fake clocks, no network:
//  - the ladder's quiet-interval refusal says when the interval ends (`until`);
//  - the wildfire external's `proposeOrHold`: an intent and a statement stopped only by the quiet interval are held,
//    nothing recorded; `propose` still records the refusal (unchanged);
//  - the flood external's `proposeOrHold`: a ladder pick (flood-ladder=1) likewise;
//  - the recorded proposer with `hold`: the proposal is handed again at `until` and carried out; released into a spent
//    budget it is refused and recorded as any refusal; a page change drops it; without `hold` it is refused as before.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ENGINE_BUDGET, ENGINE_TIMING, LADDER_WAIT_MS, type ActionRequest } from "@hazbot/contracts";
import { parseJsonl } from "../../evidence/export";
import { createRecord, type EvidenceRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { floodAdapter } from "../../sims/flooding-model/adapter";
import { floodRunLifecycle } from "../../sims/flooding-model/run-lifecycle";
import { createFloodExternal } from "./flood";
import { isProposalHeld } from "./propose";
import { createRecordedProposer, type RecordedProposal } from "./recorded";
import { FAIR, FLAT_1_RESULT, guardNetwork, load, runFor, sparks, type World } from "./world.testkit";

guardNetwork();

const QUIET = ENGINE_BUDGET.minQuietIntervalMs;
const DEBOUNCE = ENGINE_TIMING.debounceMs;
const NOTICE_SETUP = { intent: { name: "notice", target: "setup-button", rung: 1 } };
const NOTICE_GRAPH = { intent: { name: "notice", target: "graph-tab", rung: 1 } };
const RIVAL_13 = { intent: { name: "rival", target: "ST-W-013", rung: 6 } } as const;
// notice on Setup: rungs 1, 2, 3, no more; then the episode ends timed out (propose.test.ts waits the same).
const climbAndWait = (w: World) => w.clock.advance(LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2] + LADDER_WAIT_MS[3] + 1_000);
const lastEnded = (w: World) => w.engine.ladder().budget.lastEndedAt!;

describe("the ladder's quiet-interval refusal carries `until`", () => {
  it("until = the last episode's end + minQuietIntervalMs; other refusals carry none", async () => {
    const w = load({ policy: false });
    await w.external.propose(NOTICE_SETUP);
    expect(w.engine.startIntent({ name: "notice", target: "graph-tab", rung: 1 }, { source: "model" })).toMatchObject({ ok: false, reason: "episode-open" });
    expect(w.engine.startIntent({ name: "notice", target: "graph-tab", rung: 1 }, { source: "model" })).not.toHaveProperty("until");
    await climbAndWait(w);
    expect(w.engine.startIntent({ name: "notice", target: "graph-tab", rung: 1 }, { source: "model" })).toMatchObject({ ok: false, reason: "quiet-interval", until: lastEnded(w) + QUIET });
  });
});

describe("the wildfire external: proposeOrHold", () => {
  it("an intent inside the quiet interval is held (nothing recorded); propose still refuses and records it; at `until` it starts", async () => {
    const w = load({ policy: false });
    await w.external.propose(NOTICE_SETUP);
    await climbAndWait(w);
    const before = w.record.entries().length;
    const held = await w.external.proposeOrHold!(NOTICE_GRAPH);
    expect(held).toMatchObject({ ok: false, held: true, until: lastEnded(w) + QUIET, form: "intent", stage: "ladder", code: "quiet-interval" });
    expect(isProposalHeld(held)).toBe(true);
    expect(w.record.entries().length).toBe(before);
    expect(await w.external.propose(NOTICE_GRAPH)).toMatchObject({ ok: false, code: "quiet-interval" });
    expect(w.of("intent-refused").map((e) => e.reason)).toEqual(["quiet-interval"]);
    await w.clock.advance(QUIET);
    expect(await w.external.proposeOrHold!(NOTICE_GRAPH)).toMatchObject({ ok: true, form: "intent" });
  });

  it("a statement inside the quiet interval is held (no action-rejected); at `until` it is posed", async () => {
    const w = load({ page: "a2p5", policy: false, statements: true });
    sparks(w);
    await runFor(w, FAIR, FLAT_1_RESULT);
    await w.clock.advance(DEBOUNCE);
    expect(await w.external.propose(NOTICE_SETUP)).toMatchObject({ ok: true });
    await climbAndWait(w);
    const held = await w.external.proposeOrHold!(RIVAL_13);
    expect(held).toMatchObject({ ok: false, held: true, stage: "statement", code: "quiet-interval" });
    expect(isProposalHeld(held) && held.until).toBe(lastEnded(w) + QUIET);
    expect(w.of("action-rejected")).toEqual([]);
    await w.clock.advance(QUIET);
    expect(await w.external.proposeOrHold!(RIVAL_13)).toMatchObject({ ok: true, statementId: "ST-W-013" });
  });

  it("anything else is not held: an open episode is refused and recorded as before", async () => {
    const w = load({ policy: false });
    await w.external.propose(NOTICE_SETUP);
    expect(await w.external.proposeOrHold!(NOTICE_GRAPH)).toMatchObject({ ok: false, code: "episode-open" });
    expect(w.of("intent-refused").map((e) => e.reason)).toEqual(["episode-open"]);
  });
});

// ---- The recorded proposer, on the real wildfire external.
// Moment 1: the proposal is made by hand (a first episode); it climbs and ends. Then a run-ended trigger fires the
// recorded item inside the quiet interval.
const ITEM: RecordedProposal[] = [{ when: "run-ended", index: 1, proposal: NOTICE_GRAPH }];
async function insideTheInterval(o: { hold: boolean; extra?: Parameters<typeof load>[0]["extra"] }) {
  const w = load({ policy: false, ...(o.extra ? { extra: o.extra } : {}) });
  const p = createRecordedProposer({ record: w.record, external: w.external, items: ITEM, schedule: w.clock.schedule, debounceMs: DEBOUNCE, ...(o.hold ? { hold: { now: w.clock.now } } : {}) });
  await w.external.propose(NOTICE_SETUP);
  await climbAndWait(w);
  const ended = lastEnded(w);
  w.ev("SimulationEnded", { reason: "ByItself" });
  await w.clock.advance(DEBOUNCE);
  return { w, p, ended };
}

describe("the recorded proposer with `hold`", () => {
  it("a proposal fired inside the quiet interval is held, nothing recorded; at the interval's end it is carried out (source model)", async () => {
    const { w, p, ended } = await insideTheInterval({ hold: true });
    expect(p.status()).toMatchObject({ fired: 1, results: [] });
    expect(w.of("intent-refused")).toEqual([]);
    const supports = () => w.supports("graph-tab");
    expect(supports()).toEqual([]);
    await w.clock.advance(ended + QUIET - w.clock.now() - 1);
    expect(supports()).toEqual([]);
    await w.clock.advance(1);
    expect(supports().map((s) => [s.source, s.ladderRung])).toEqual([["model", 1]]);
    expect(p.status().results).toMatchObject([{ when: "run-ended", index: 1, result: { ok: true, form: "intent" } }]);
    expect(w.of("intent-refused")).toEqual([]);
  });

  it("released while a run is in progress, a statement is refused by the run rules and recorded as any refusal", async () => {
    // a2p5 after a completed run (a statement may be posed), one episode ended; a recorded statement fires at the
    // third spark inside the interval, is held, and the student starts a run before the interval ends.
    const w = load({ page: "a2p5", policy: false, statements: true });
    const items: RecordedProposal[] = [{ when: "spark-placed", index: 3, proposal: RIVAL_13 }];
    const p = createRecordedProposer({ record: w.record, external: w.external, items, schedule: w.clock.schedule, debounceMs: DEBOUNCE, hold: { now: w.clock.now } });
    sparks(w);
    await runFor(w, FAIR, FLAT_1_RESULT);
    await w.clock.advance(DEBOUNCE);
    await w.external.propose(NOTICE_SETUP);
    await climbAndWait(w);
    w.ev("SparkPlaced", { x: 1, y: 1, elevation: 600 });
    await w.clock.advance(DEBOUNCE);
    expect(w.of("action-rejected")).toEqual([]);
    w.ev("SimulationStarted", {});
    await w.clock.advance(QUIET);
    expect(w.of("action-rejected").map((e) => e.reason.split(":").slice(0, 2).join(":"))).toEqual(["statement-refused: not-poseable"]);
    expect(p.status().results).toMatchObject([{ result: { ok: false, stage: "statement", code: "not-poseable" } }]);
    expect(w.of("statement").filter((e) => e.response === null)).toEqual([]);
  });

  it("a page change drops it", async () => {
    const { w, p } = await insideTheInterval({ hold: true });
    w.record.setRung("a2p4");
    await w.clock.advance(QUIET);
    expect(w.supports("graph-tab")).toEqual([]);
    expect(w.of("intent-refused")).toEqual([]);
    expect(p.status().results).toEqual([]);
  });

  it("without `hold` (as before SC1): refused quiet-interval at once and lost", async () => {
    const { w, p } = await insideTheInterval({ hold: false });
    expect(w.of("intent-refused").map((e) => e.reason)).toEqual(["quiet-interval"]);
    await w.clock.advance(QUIET);
    expect(w.supports("graph-tab")).toEqual([]);
    expect(p.status().results).toMatchObject([{ result: { ok: false, code: "quiet-interval" } }]);
  });
});

// ---- The flood external (flood-ladder=1): plan 014's synthetic A2P1 record, a gate that records what it is given.
const FIXTURE = parseJsonl(readFileSync(new URL("../../../../../fixtures/claims-map/flood-chooser-a2p1.jsonl", import.meta.url), "utf8"));
const STORM = { pick: { claim: "ST-F-008", move: "ladder:flood-storm-length" }, intent: { name: "notice", target: "flood-storm-length", rung: 1 } };
const GRAPH = { pick: { claim: "ST-F-008", move: "ladder:flood-graph" }, intent: { name: "notice", target: "flood-graph", rung: 1 } };
const flush = () => new Promise<void>((r) => setImmediate(r));
function floodWorld() {
  let now = 1796100100000;
  let timers: { fn: () => void; due: number }[] = [];
  const c = {
    now: () => now,
    schedule(fn: () => void, ms: number) {
      const t = { fn, due: now + ms };
      timers.push(t);
      return () => {
        timers = timers.filter((x) => x !== t);
      };
    },
    async to(at: number) {
      for (;;) {
        const due = timers.filter((t) => t.due <= at).sort((a, b) => a.due - b.due)[0];
        if (!due) break;
        timers = timers.filter((x) => x !== due);
        now = Math.max(now, due.due);
        due.fn();
        await flush();
      }
      now = Math.max(now, at);
    },
  };
  const record: EvidenceRecord = createRecord({ store: createMemoryStore(FIXTURE.slice(0, 3).map((e) => ({ ...e }))), now: c.now, sessionId: "sc1-hold", runLifecycle: floodRunLifecycle });
  const requests: ActionRequest[] = [];
  const dispatch = (request: ActionRequest) => {
    requests.push(request);
    const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action } as never);
    const out = Promise.resolve({ ok: true as const, seq: e.seq });
    return { accepted: out, completed: out };
  };
  const external = createFloodExternal({ record, dispatch, page: "a2p1", vocabulary: floodAdapter.vocabulary, switches: { "statements=1": false }, ladder: { now: c.now, schedule: c.schedule } });
  const from = record.entries().length;
  return { c, record, external, of: (kind: string) => record.entries().slice(from).filter((e) => e.kind === kind) as any[] };
}

describe("the flood external: proposeOrHold (flood-ladder=1)", () => {
  it("a ladder pick inside the quiet interval is held (no action-rejected); propose still refuses it (`ladder quiet-interval`); at `until` it starts", async () => {
    const v = floodWorld();
    expect(await v.external.propose(STORM)).toMatchObject({ ok: true, form: "ladder" });
    // The episode climbs and times out; stop within a second of its end (inside the interval).
    let lastEnd: number | null = null;
    for (let i = 0; i < 200 && lastEnd === null; i++) {
      await v.c.to(v.c.now() + 1_000);
      lastEnd = v.external.ladder()!.budget.lastEndedAt;
    }
    expect(lastEnd).not.toBeNull();
    const held = await v.external.proposeOrHold(GRAPH);
    expect(held).toMatchObject({ ok: false, held: true, until: lastEnd! + QUIET, stage: "ladder", code: "quiet-interval" });
    expect(v.of("action-rejected")).toEqual([]);
    expect(await v.external.propose(GRAPH)).toMatchObject({ ok: false, code: "quiet-interval" });
    expect(v.of("action-rejected").map((e) => e.reason.split(":")[0])).toEqual(["ladder quiet-interval"]);
    await v.c.to(lastEnd! + QUIET);
    expect(await v.external.proposeOrHold(GRAPH)).toMatchObject({ ok: true, form: "ladder", target: "flood-graph" });
  });
});
