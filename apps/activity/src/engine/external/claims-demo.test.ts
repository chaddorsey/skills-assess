// Plan 012, unit G12: the worked demonstration's recorded file,
// fixtures/claims-map/proposals/claims-demo.json, the one pick file bundled into
// the page (library.ts; the owner's leave of 2026-12-03). Replayed here as the
// page replays it (`model=recorded:claims-demo`, policy off, the statement
// table, and with `claims=1` wildfire's claim table), on a2p3 in the external's
// test world, before the e2e spec (e2e/claims-demo.spec.ts) plays it live:
//  - moment 1, the first run's end: ST-W-001 is within reach and its menu
//    offers ladder:graph-tab, usable now; the pick is carried out as a notice on
//    the graph tab at rung 1, source model; the student then opens the graph,
//    and ST-W-001's consulted heading gains a piece stamped `cued`;
//  - moment 2, the second run's end, which is the second NATURAL end of the
//    page visit (Restart ends the finished run again, with reason
//    SimulationRestarted, which the recorded trigger does not count since the owner's ruling of 2026-12-04, "natural ends only"): ST-W-003 is within reach and its menu
//    offers pose:card, usable now; the pick poses ST-W-003 by id (intent rival,
//    rung 6, source model; the card's words are the table's). The student's
//    answer then evidences ST-W-003, which leaves the claims within reach.
// The snapshot the proposer is shown names no menu, so carries none; each
// pick is checked against its own claim's menu computed at that moment.
// Without the claim table (`claims=1` off) both picks are unknown keys, as
// before G11, and nothing is carried out. No model, no network.
import { describe, expect, it } from "vitest";
import { ENGINE_TIMING, WILDFIRE_CLAIM_MAP, WILDFIRE_CLAIM_PATHS } from "@hazbot/contracts";
import { checkPick } from "../../claims/pick";
import { buildClaimsPart } from "../../claims/snapshot-part";
import { RECORDED_PROPOSALS } from "./library";
import { createRecordedProposer, parseRecordedFile } from "./recorded";
import { DEFAULTS, FLAT_1_RESULT, endPayload, guardNetwork, load, runFor, sparks, type World } from "./world.testkit";

guardNetwork();

const DEBOUNCE = ENGINE_TIMING.debounceMs;
const CLAIMS = { map: WILDFIRE_CLAIM_MAP, paths: WILDFIRE_CLAIM_PATHS, switches: { "engine=causal": true, family: false, "model=recorded": true } };

// The student presses Restart: the simulation ends the finished run again (reason
// SimulationRestarted), as the live page records it (e2e/claims-demo.spec.ts).
const restart = (w: World) => {
  w.ev("SimulationEnded", endPayload(FLAT_1_RESULT, "SimulationRestarted"));
  w.ev("SimulationRestarted");
};

const items = () => {
  const f = parseRecordedFile(RECORDED_PROPOSALS["claims-demo"]);
  if (!f.ok) throw new Error(f.error);
  return f.items;
};

describe("claims-demo.json, bundled", () => {
  it("is two picks: ladder:graph-tab for ST-W-001 at the first run's end, pose:card for ST-W-003 at the second natural end", () => {
    expect(items()).toEqual([
      { when: "run-ended", index: 1, proposal: { pick: { claim: "ST-W-001", move: "ladder:graph-tab" }, intent: { name: "notice", target: "graph-tab", rung: 1 } } },
      { when: "run-ended", index: 2, proposal: { pick: { claim: "ST-W-003", move: "pose:card" }, intent: { name: "rival", target: "ST-W-003", rung: 6 } } },
    ]);
  });
});

describe("replayed with the claim table (claims=1), policy off, a2p3", () => {
  it("moment 1 and moment 2 are on their claims' menus, usable, and carried out by the existing path", async () => {
    const w = load({ policy: false, statements: true, claims: CLAIMS });
    const p = createRecordedProposer({ record: w.record, external: w.external, items: items(), schedule: w.clock.schedule, debounceMs: DEBOUNCE });
    sparks(w);
    await runFor(w, DEFAULTS, FLAT_1_RESULT);

    // ---- moment 1: the state, the menu, the pick
    const at1 = w.external.snapshot().claims!;
    expect(at1.menusFor).toEqual([]);
    expect(at1.menus).toEqual([]);
    expect(at1.reach.withinReach).toContain("ST-W-001");
    const st1 = at1.states.find((s) => s.id === "ST-W-001")!;
    expect(st1.consulted).toMatchObject({ derivable: true, pieces: [] });
    const part1 = buildClaimsPart(w.record.entries(), "a2p3", { ...CLAIMS, menusFor: ["ST-W-001"] });
    const item1 = part1.menus[0]!.items.find((i) => i.move === "ladder:graph-tab")!;
    expect(item1).toMatchObject({ rung: 1, notNow: [], about: ["graph"] });
    expect(item1.channels).toContain("proposal");
    expect(checkPick(part1, { claim: "ST-W-001", move: "ladder:graph-tab" }, { form: "intent", target: "graph-tab" })).toEqual({ ok: true, pick: { claim: "ST-W-001", move: "ladder:graph-tab" } });

    await w.clock.advance(DEBOUNCE + 1);
    expect(p.status().results.map((r) => r.result)).toEqual([{ ok: true, form: "intent", episode: expect.any(Number), rung: 1, pick: { claim: "ST-W-001", move: "ladder:graph-tab" } }]);
    const notice = w.supports("graph-tab");
    expect(notice.map((s) => [s.intent, s.ladderRung, s.source])).toEqual([["notice", 1, "model"]]);
    expect(w.requests.map((r) => [r.source, r.action.type])).toEqual([["model", "lookAt"]]);

    // The student opens the graph: consulted, stamped cued.
    await w.clock.advance(2_000);
    const shown = w.ev("ChartTabShown");
    expect(shown).toMatchObject({ assistance: "cued", supportSeq: notice[0]!.seq });
    const consulted = w.external.snapshot().claims!.states.find((s) => s.id === "ST-W-001")!.consulted;
    expect(consulted).toMatchObject({ derivable: true, pieces: [{ seq: shown.seq, display: "graph", assistance: "cued" }] });

    // ---- moment 2, after the second run (Restart fires nothing: its end is not a natural end)
    await w.clock.advance(30_000);
    restart(w);
    await w.clock.advance(DEBOUNCE + 1);
    expect(p.status().fired).toBe(1);
    expect(w.of("statement")).toEqual([]);
    await runFor(w, DEFAULTS, FLAT_1_RESULT);
    const at2 = w.external.snapshot().claims!;
    expect(at2.reach.withinReach).toContain("ST-W-003");
    const part2 = buildClaimsPart(w.record.entries(), "a2p3", { ...CLAIMS, menusFor: ["ST-W-003"] });
    const item2 = part2.menus[0]!.items.find((i) => i.move === "pose:card")!;
    expect(item2).toMatchObject({ rung: 6, notNow: [], about: ["ST-W-003"] });
    // The family is off: the sibling's sign is marked so, the card is not.
    expect(part2.menus[0]!.items.find((i) => i.move === "pose:sibling-sign")!.notNow).toContainEqual({ kind: "switch-off", switch: "family" });
    await w.clock.advance(DEBOUNCE + 1);
    expect(p.status().results.map((r) => r.result).at(-1)).toEqual({ ok: true, form: "intent", statementId: "ST-W-003", episode: expect.any(Number), rung: 6, pick: { claim: "ST-W-003", move: "pose:card" } });
    const posing = w.of("statement").filter((e) => e.response === null);
    expect(posing.map((e) => e.statementId)).toEqual(["ST-W-003"]);
    expect(w.of("support").find((s) => s.seq === posing[0]!.supportSeq)).toMatchObject({ intent: "rival", target: "ST-W-003", ladderRung: 6, source: "model" });
    expect(w.of("action-rejected")).toEqual([]);
    expect(w.requests.every((r) => r.source === "model")).toBe(true);
  });
});

describe("without the claim table (claims=1 off) nothing changes", () => {
  it("both picks are unknown keys, as before G11; nothing is carried out; the snapshot has no claims", async () => {
    const w = load({ policy: false, statements: true });
    const p = createRecordedProposer({ record: w.record, external: w.external, items: items(), schedule: w.clock.schedule, debounceMs: DEBOUNCE });
    sparks(w);
    await runFor(w, DEFAULTS, FLAT_1_RESULT);
    await w.clock.advance(30_000);
    restart(w);
    await runFor(w, DEFAULTS, FLAT_1_RESULT);
    await w.clock.advance(DEBOUNCE + 1);
    expect("claims" in w.external.snapshot()).toBe(false);
    const unknown = { ok: false, form: null, stage: "proposal", code: "unknown-key", reason: 'unknown-key: unknown key(s): "pick"' };
    expect(p.status().results.map((r) => r.result)).toEqual([unknown, unknown]);
    expect(w.supports()).toEqual([]);
    expect(w.of("statement")).toEqual([]);
  });
});
