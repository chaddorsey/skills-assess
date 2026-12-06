// Plan 014, unit X1: the flood external (createFloodExternal) on records built
// from the synthetic A2P1 moment, fixtures/claims-map/flood-chooser-a2p1.jsonl
// (unit M1), with a fake record (entries, append, subscribe), a fake
// dispatcher that accepts everything and records it as the real one does, and
// a fake card (the poser) that records its calls and appends its posing as the
// real card does. The proposals are the two bundled flood files,
// fixtures/claims-map/proposals/flood-demo-a2p1.json and flood-rejections.json.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  FLOOD_PROPOSAL_TRIGGERS,
  FLOOD_STATEMENTS,
  PROPOSAL_REJECTIONS,
  type ActionRequest,
  type EvidenceDraft,
  type EvidenceEntry,
} from "@hazbot/contracts";
import { parseJsonl } from "../../evidence/export";
import { floodPoseProblem } from "../../features/flood-statement";
import { posingDraft } from "../../features/statement";
import { floodAdapter } from "../../sims/flooding-model/adapter";
import { deriveFloodFacts } from "../../sims/flooding-model/facts/fold";
import { createFloodExternal, type FloodPoser } from "./flood";
import { parseRecordedFile, type RecordedProposal } from "./recorded";

const ROOT = new URL("../../../../../fixtures/claims-map/", import.meta.url);
const FIXTURE = parseJsonl(readFileSync(new URL("flood-chooser-a2p1.jsonl", ROOT), "utf8"));
const itemsOf = (name: string): readonly RecordedProposal[] => {
  const f = parseRecordedFile(JSON.parse(readFileSync(new URL(`proposals/${name}.json`, ROOT), "utf8")), FLOOD_PROPOSAL_TRIGGERS);
  if (!f.ok) throw new Error(f.error);
  return f.items;
};
const DEMO = itemsOf("flood-demo-a2p1");
const REJECTIONS = itemsOf("flood-rejections");
// Prefixes of the fixture: after the RainIntensityUpdated entry; after the Start; the whole file.
const AFTER_RAIN = 3;
const AFTER_START = 4;
const END = FIXTURE.length;

// A world: a fake record holding a prefix of the fixture, the fake gate and the fake card.
function world(prefix: number, opts: { statements?: boolean } = {}) {
  const entries: EvidenceEntry[] = FIXTURE.slice(0, prefix).map((e) => ({ ...e }));
  const listeners = new Set<(e: EvidenceEntry) => void>();
  let t = 1796100100000;
  const append = (draft: EvidenceDraft): EvidenceEntry => {
    const entry = { seq: entries.length + 1, at: ++t, rung: "a2p1", ...draft } as EvidenceEntry;
    entries.push(entry);
    for (const l of [...listeners]) l(entry);
    return entry;
  };
  const record = { entries: () => entries, append, subscribe: (l: (e: EvidenceEntry) => void) => (listeners.add(l), () => void listeners.delete(l)) };
  const requests: ActionRequest[] = [];
  const dispatch = (request: ActionRequest) => {
    requests.push(request);
    const e = append({ kind: "action-dispatched", source: request.source, action: request.action } as EvidenceDraft);
    const out = Promise.resolve({ ok: true as const, seq: e.seq });
    return { accepted: out, completed: out };
  };
  const calls: [string, number][] = [];
  const poser: FloodPoser = {
    whyNot: (id) => floodPoseProblem(entries, id, "a2p1", { beforeFirstRun: false }),
    pose(id, supportSeq) {
      calls.push([id, supportSeq]);
      const row = FLOOD_STATEMENTS.find((r) => r.id === id)!;
      const posing = append(posingDraft(row, supportSeq) as EvidenceDraft);
      return { statementId: id, posedSeq: posing.seq };
    },
  };
  const external = createFloodExternal({ record, dispatch, page: "a2p1", vocabulary: floodAdapter.vocabulary, switches: { "statements=1": opts.statements !== false }, ...(opts.statements === false ? {} : { poser }) });
  return { entries, append, requests, calls, external, from: entries.length };
}
const added = (w: { entries: EvidenceEntry[]; from: number }) => w.entries.slice(w.from);
const answer = (posedSeq: number, statementId = "ST-F-005"): EvidenceDraft =>
  ({ kind: "statement", statementId, posedSeq, response: "disagree", evidence: [{ kind: "run", run: 1 }], prediction: null, assistance: "prompted-content", supportSeq: null }) as unknown as EvidenceDraft;

describe("the two bundled flood files parse with flood's triggers", () => {
  it("flood-demo-a2p1.json is the plan's file, exactly", () => {
    expect(DEMO.map((i) => [i.when, i.index])).toEqual([
      ["setting-changed", 1],
      ["run-started", 1],
      ["run-ended", 1],
      ["run-ended", 1],
    ]);
    expect(DEMO[0]!.proposal).toEqual({
      pick: { claim: "ST-F-008", move: "attend:hazbot" },
      actions: [
        { type: "lookAt", target: { kind: "anchor", id: "rain-duration" } },
        { type: "pointAt", target: { kind: "anchor", id: "rain-duration" } },
      ],
    });
    expect(DEMO[1]!.proposal).toEqual({ pick: { claim: "ST-F-008", move: "attend:hazbot" }, actions: [{ type: "goHome" }] });
    expect(DEMO[2]!.proposal).toEqual({ pick: { claim: "ST-F-005", move: "pose:flood-card" }, intent: { name: "rival", target: "ST-F-005", rung: 6 } });
    expect(DEMO[3]!.proposal).toEqual({ pick: { claim: "ST-F-019", move: "pose:flood-card" }, intent: { name: "compare", target: "ST-F-019", rung: 6 } });
  });
  it("no flood proposal file carries words (the words-path item carries an empty string)", () => {
    for (const i of [...DEMO, ...REJECTIONS]) {
      const p = i.proposal as { words?: unknown; actions?: { text?: unknown }[] };
      expect(p.words === undefined || p.words === "").toBe(true);
      for (const a of p.actions ?? []) expect(a.text).toBeUndefined();
    }
  });
});

describe("(1) the pointing pick at the RainIntensityUpdated prefix", () => {
  it("dispatches lookAt and pointAt at rain-duration as source model; no support", async () => {
    const w = world(AFTER_RAIN);
    const r = await w.external.propose(DEMO[0]!.proposal);
    expect(r).toEqual({ ok: true, form: "actions", seqs: [4, 5], pick: { claim: "ST-F-008", move: "attend:hazbot" } });
    expect(w.requests).toEqual([
      { source: "model", action: { type: "lookAt", target: { kind: "anchor", id: "rain-duration" } } },
      { source: "model", action: { type: "pointAt", target: { kind: "anchor", id: "rain-duration" } } },
    ]);
    expect(added(w).map((e) => e.kind)).toEqual(["action-dispatched", "action-dispatched"]);
    expect(w.calls).toEqual([]);
  });
  it("the goHome pick at the Start prefix: one goHome, source model", async () => {
    const w = world(AFTER_START);
    expect(await w.external.propose(DEMO[1]!.proposal)).toMatchObject({ ok: true, form: "actions" });
    expect(w.requests).toEqual([{ source: "model", action: { type: "goHome" } }]);
    expect(added(w).filter((e) => e.kind === "support")).toEqual([]);
  });
});

describe("(2)-(4) the posing at the end of the file, and its uptake", () => {
  it("(2) appends exactly one support, then the card poses ST-F-005 with that support's seq", async () => {
    const w = world(END);
    const r = await w.external.propose(DEMO[2]!.proposal);
    const [support, posing] = added(w);
    expect(added(w)).toHaveLength(2);
    expect(support).toEqual({ seq: 6, at: expect.any(Number), rung: "a2p1", kind: "support", intent: "rival", target: "ST-F-005", ladderRung: 6, source: "model", presenter: "activity" });
    // The posing is the (fake) card's, as the real card appends it.
    expect(posing).toMatchObject({ seq: 7, kind: "statement", statementId: "ST-F-005", presenter: "activity", response: null, supportSeq: 6 });
    expect(w.calls).toEqual([["ST-F-005", 6]]);
    expect(r).toEqual({ ok: true, form: "intent", statementId: "ST-F-005", supportSeq: 6, posedSeq: 7, rung: 6, pick: { claim: "ST-F-005", move: "pose:flood-card" } });
  });
  it("(3) an answer to that posing appends exactly one uptake taken; a second answer appends nothing", async () => {
    const w = world(END);
    await w.external.propose(DEMO[2]!.proposal);
    w.append(answer(7));
    expect(added(w).slice(2).map((e) => e.kind)).toEqual(["statement", "uptake"]);
    expect(added(w)[3]).toEqual({ seq: 9, at: expect.any(Number), rung: "a2p1", kind: "uptake", supportSeq: 6, outcome: "taken" });
    w.append(answer(7));
    expect(added(w).slice(4).map((e) => e.kind)).toEqual(["statement"]);
  });
  it("(4) a rung entry before any answer appends uptake superseded, once", async () => {
    const w = world(END);
    await w.external.propose(DEMO[2]!.proposal);
    w.append({ kind: "rung", enteredRung: "a2p6" } as EvidenceDraft);
    expect(added(w).slice(2).map((e) => (e.kind === "uptake" ? `uptake ${e.supportSeq} ${e.outcome}` : e.kind))).toEqual(["rung", "uptake 6 superseded"]);
    w.append(answer(7));
    expect(added(w).filter((e) => e.kind === "uptake")).toHaveLength(1);
  });
  it("another posing before any answer supersedes it", async () => {
    const w = world(END);
    await w.external.propose(DEMO[2]!.proposal);
    w.append(posingDraft(FLOOD_STATEMENTS.find((r) => r.id === "ST-F-008")!) as EvidenceDraft);
    expect(added(w).filter((e) => e.kind === "uptake")).toEqual([{ seq: 9, at: expect.any(Number), rung: "a2p1", kind: "uptake", supportSeq: 6, outcome: "superseded" }]);
  });
  it("a card that does not pose: the support is followed at once by uptake superseded", async () => {
    const w = world(END);
    const ext = createFloodExternal({
      record: { entries: () => w.entries, append: w.append, subscribe: () => () => {} },
      dispatch: () => {
        throw new Error("no dispatch");
      },
      page: "a2p1",
      vocabulary: floodAdapter.vocabulary,
      switches: { "statements=1": true },
      poser: { whyNot: () => null, pose: () => null },
    });
    const r = await ext.propose(DEMO[2]!.proposal);
    expect(r).toMatchObject({ ok: false, stage: "statement" });
    expect(added(w).map((e) => (e.kind === "uptake" ? `uptake ${e.supportSeq} ${e.outcome}` : e.kind))).toEqual(["support", "uptake 6 superseded"]);
  });
});

describe("(5) the ST-F-019 item at the end of the file", () => {
  const PINNED = {
    ok: false,
    form: "intent",
    stage: "proposal",
    code: "pick-not-within-reach",
    reason: "pick-not-within-reach: ST-F-019 is not within reach on page a2p1: page in-part-only",
  };
  for (const after of [false, true]) {
    it(after ? "after the ST-F-005 posing (file order, as on the page)" : "alone", async () => {
      const w = world(END);
      if (after) await w.external.propose(DEMO[2]!.proposal);
      const before = w.entries.length;
      expect(await w.external.propose(DEMO[3]!.proposal)).toEqual(PINNED);
      const rejected = w.entries.slice(before);
      expect(rejected).toEqual([
        {
          seq: before + 1,
          at: expect.any(Number),
          rung: "a2p1",
          kind: "action-rejected",
          source: "model",
          action: { proposal: DEMO[3]!.proposal },
          code: PROPOSAL_REJECTIONS["pick-not-within-reach"],
          reason: PINNED.reason,
        },
      ]);
      expect(rejected[0]).toMatchObject({ code: "refused" });
      expect(w.calls).toHaveLength(after ? 1 : 0);
    });
  }
});

describe("(6) each flood-rejections.json item: one action-rejected, nothing dispatched, no support, no poser call", () => {
  // At the trigger every item names (setting-changed index 1: the RainIntensityUpdated prefix).
  const EXPECTED: readonly [string, string, string][] = [
    ["no pick", "invalid-pick", "invalid-pick: a flood proposal must carry pick {claim, move}"],
    ["pick with words", "statement-words", 'statement-words: "ST-F-005" is an approved statement: the page shows its approved words, and a proposal may not carry words for it'],
    ["pick not within reach", "pick-not-within-reach", "pick-not-within-reach: ST-F-020 is not within reach on page a2p1: requires ST-F-019 (DE-F-12, not-observed); page not-offered"],
    [
      "pick-mismatch: pointing at the levees button for ST-F-008",
      "pick-mismatch",
      'pick-mismatch: action 0 points at {"kind":"anchor","id":"levees-button"}: not a target of the affordances ST-F-008\'s path needs (rain-amount, storm-length, starting-water-level, graph: anchor:rain-intensity, anchor:rain-duration, anchor:starting-water-level, anchor:graph-tab, graph)',
    ],
    ["a say action", "pick-mismatch", 'pick-mismatch: action 0 "say" (tier indicate) is not attend:hazbot\'s (its actions: lookAt, moveTo, stepTo, pointAt, pulse, clearPulse, goHome)'],
    ["wrong intent name", "invalid-intent", 'invalid-intent: ST-F-005 is posed with intent rival, not "compare"'],
    ["rung 5", "invalid-intent", "invalid-intent: a statement is posed at the ask rung (6) only, got 5"],
    ["posing before any run", "statement-refused", "statement-refused: no run has been completed yet (plan 007 amendment 11)"],
  ];
  it("the file has one item per refusal path, in this order, each at setting-changed index 1", () => {
    expect(REJECTIONS).toHaveLength(EXPECTED.length);
    for (const i of REJECTIONS) expect([i.when, i.index]).toEqual(["setting-changed", 1]);
  });
  REJECTIONS.forEach((item, n) => {
    const [name, code, reason] = EXPECTED[n]!;
    it(`${n}: ${name}`, async () => {
      const w = world(AFTER_RAIN);
      const r = await w.external.propose(item.proposal);
      expect(r).toMatchObject({ ok: false, code, reason });
      expect(added(w)).toEqual([
        { seq: AFTER_RAIN + 1, at: expect.any(Number), rung: "a2p1", kind: "action-rejected", source: "model", action: { proposal: item.proposal }, code: PROPOSAL_REJECTIONS[code as keyof typeof PROPOSAL_REJECTIONS], reason },
      ]);
      expect(w.requests).toEqual([]);
      expect(w.calls).toEqual([]);
    });
  });
});

describe("other refusals of the flood external", () => {
  it("not an object; an unknown key; without the card (statements=1 off) a posing is refused at the pick (switch-off)", async () => {
    const w = world(END);
    expect(await w.external.propose("pose it")).toMatchObject({ ok: false, code: "not-an-object" });
    expect(await w.external.propose({ pick: { claim: "ST-F-008", move: "attend:hazbot" }, actions: [{ type: "goHome" }], extra: 1 })).toMatchObject({ ok: false, code: "unknown-key", reason: 'unknown-key: unknown key(s): "extra"' });
    const off = world(END, { statements: false });
    expect(await off.external.propose(DEMO[2]!.proposal)).toMatchObject({ ok: false, code: "pick-not-available", reason: "pick-not-available: pose:flood-card for ST-F-005 cannot be used now: switch-off" });
    expect(added(off).map((e) => e.kind)).toEqual(["action-rejected"]);
  });
  it("an operate-tier action is refused by permissions, all or nothing (handed to the gate, as on wildfire)", async () => {
    const w = world(AFTER_RAIN);
    // pressButton is not attend:hazbot's: the pick refuses it first, so nothing reaches the gate.
    const r = await w.external.propose({ pick: { claim: "ST-F-008", move: "attend:hazbot" }, actions: [{ type: "goHome" }, { type: "pressButton", target: { kind: "anchor", id: "start-stop-button" } }] });
    expect(r).toMatchObject({ ok: false, code: "pick-mismatch" });
    expect(w.requests).toEqual([]);
  });
});

describe("(7) the posing's support and uptake leave flood's facts as they were", () => {
  it("deriveFloodFacts on the end-of-file record with them equals it without them", async () => {
    const w = world(END);
    await w.external.propose(DEMO[2]!.proposal);
    w.append(answer(7));
    const withThem = w.entries;
    const without = withThem.filter((e) => e.kind !== "support" && e.kind !== "uptake");
    expect(withThem.some((e) => e.kind === "support") && withThem.some((e) => e.kind === "uptake")).toBe(true);
    expect(deriveFloodFacts(withThem, "a2p1")).toEqual(deriveFloodFacts(without, "a2p1"));
  });
});

describe("(8) the entries the external writes for a posing carry no words", () => {
  it("every string in its support and uptake entries is an id or a closed word (no space, at most 10 characters)", async () => {
    const w = world(END);
    await w.external.propose(DEMO[2]!.proposal);
    w.append(answer(7));
    const own = added(w).filter((e) => e.kind === "support" || e.kind === "uptake");
    expect(own.map((e) => e.kind)).toEqual(["support", "uptake"]);
    const strings: string[] = [];
    const walk = (x: unknown) => (typeof x === "string" ? strings.push(x) : x && typeof x === "object" ? Object.values(x).forEach(walk) : undefined);
    own.forEach(walk);
    expect(strings.sort()).toEqual(["a2p1", "a2p1", "activity", "model", "rival", "ST-F-005", "support", "taken", "uptake"].sort());
    for (const s of strings) expect(s.length <= 10 && !/\s/.test(s), s).toBe(true);
  });
  it("its refusals hold no statement's words: a reason is a code, ids and the rule", async () => {
    const w = world(END);
    await w.external.propose(DEMO[3]!.proposal);
    const text = JSON.stringify(added(w));
    for (const row of FLOOD_STATEMENTS) expect(text.includes(row.words), row.id).toBe(false);
  });
});

describe("snapshot(menusFor)", () => {
  it("is the flood snapshot with the claims part: the menus offer the proposal channel, and only for the named claims", () => {
    const w = world(END);
    const s = w.external.snapshot(["ST-F-005"]);
    expect(s.sim).toBe("flooding-model");
    expect(s.claims!.menus.map((m) => m.claim)).toEqual(["ST-F-005"]);
    expect(s.claims!.menus[0]!.items.find((i) => i.move === "pose:flood-card")).toMatchObject({ channels: ["proposal", "debug-handle"], notNow: [] });
    expect(w.external.snapshot().claims!.menus).toEqual([]);
  });
});
