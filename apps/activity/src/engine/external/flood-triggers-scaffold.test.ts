// Plan 018, unit T1: the scaffolding's triggers (contracts FLOOD_SCAFFOLD_TRIGGERS),
// fired by createFloodTriggerReader({ scaffold: true }) (flood-triggers.ts, whose
// header gives every rule). Plan 014's own table (flood-triggers.test.ts) passes
// unedited beside this file. Here: the literal counts and the literal fired
// sequence on unit F2's two synthetic fixtures; that the option adds triggers and
// changes none of plan 014's on every flood fixture; that a recorded file still
// may not name the new triggers; and hand-built cases for what the F2 fixtures do
// not hold (stances).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  FLOOD_PROPOSAL_TRIGGERS,
  FLOOD_SCAFFOLD_TRIGGERS,
  type EvidenceEntry,
  type FloodProposalTrigger,
  type FloodScaffoldTrigger,
  type StreamEvent,
} from "@hazbot/contracts";
import { createRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { floodRunLifecycle } from "../../sims/flooding-model/run-lifecycle";
import { buildFloodSnapshot } from "../../sims/flooding-model/facts/snapshot";
import { createFloodTriggerReader, type FloodTriggerFired } from "./flood-triggers";
import { parseRecordedFile } from "./recorded";

const FLOOD = new URL("../../../../../fixtures/flooding-model/", import.meta.url);
const CLAIMS = new URL("../../../../../fixtures/claims-map/", import.meta.url);
const lines = (url: URL): unknown[] =>
  readFileSync(url, "utf8")
    .split("\n")
    .filter((l) => l.trim() !== "")
    .map((l) => JSON.parse(l) as unknown);
const entriesOf = (name: string): EvidenceEntry[] => JSON.parse(readFileSync(new URL(`${name}.entries.json`, FLOOD), "utf8")) as EvidenceEntry[];

// As flood-triggers.test.ts replays a stream fixture.
function replay(file: string, page: string): readonly EvidenceEntry[] {
  let t = 0;
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "t1", runLifecycle: floodRunLifecycle });
  r.setRung(page);
  for (const e of lines(new URL(file, FLOOD)) as StreamEvent[]) r.appendStreamEvent(e);
  return r.entries();
}

const ALL = [...FLOOD_PROPOSAL_TRIGGERS, ...FLOOD_SCAFFOLD_TRIGGERS] as const;
type AnyTrigger = FloodProposalTrigger | FloodScaffoldTrigger;

function fire(entries: readonly EvidenceEntry[]): FloodTriggerFired[] {
  const r = createFloodTriggerReader({ scaffold: true });
  return entries.flatMap((e) => r.readAll(e));
}
function counts(fired: readonly FloodTriggerFired[]): Record<AnyTrigger, number> {
  const out = Object.fromEntries(ALL.map((t) => [t, 0])) as Record<AnyTrigger, number>;
  for (const f of fired) out[f.trigger] += 1;
  return out;
}
// One line per trigger: seq, name and the part of its load that says which.
function brief(f: FloodTriggerFired): string {
  switch (f.trigger) {
    case "seen-enough":
      return `${f.seq} seen-enough ${f.moment.claim} ${f.moment.condition} ${f.moment.how} started ${f.moment.startedSeq} run ${f.moment.run} hour ${f.moment.hour} stale ${f.moment.staleHours} with [${f.moment.with.join(",")}]`;
    case "run-cut":
      return `${f.seq} run-cut started ${f.startedSeq} met [${f.conditionsMet.join(",")}]`;
    case "paused-past-peak":
      return `${f.seq} paused-past-peak pause ${f.pauseSeq} started ${f.startedSeq} hour ${f.hour} [${f.conditions.join(",")}]`;
    case "stance-given":
      return f.source === "statement" ? `${f.seq} stance-given ${f.statementId} ${f.response} posed ${f.posedSeq}` : `${f.seq} stance-given opening ${f.questionId}`;
    case "page-entered":
      return `${f.seq} page-entered ${f.page} visit ${f.visit}`;
    case "page-left":
      return `${f.seq} page-left ${f.page} runs ${f.visit?.runsStarted ?? "?"} open ${f.leftOpen === null ? "none" : `${f.leftOpen.startedSeq}${f.leftOpen.paused ? " paused" : ""}`}`;
    case "returned":
      return `${f.seq} returned ${f.page} visit ${f.visit} open ${f.leftOpen === null ? "none" : f.leftOpen.startedSeq}`;
    default:
      return `${f.seq} ${f.trigger}`;
  }
}

describe("FLOOD_SCAFFOLD_TRIGGERS", () => {
  it("is the seven names of D11, and shares none with FLOOD_PROPOSAL_TRIGGERS, which is unchanged", () => {
    expect([...FLOOD_SCAFFOLD_TRIGGERS]).toEqual(["seen-enough", "run-cut", "paused-past-peak", "stance-given", "page-entered", "page-left", "returned"]);
    expect([...FLOOD_PROPOSAL_TRIGGERS]).toEqual(["run-started", "run-ended", "setting-changed", "graph-shown", "tab-shown", "map-layer-shown", "levee-added", "thinking-saved"]);
    expect(FLOOD_SCAFFOLD_TRIGGERS.filter((t) => (FLOOD_PROPOSAL_TRIGGERS as readonly string[]).includes(t))).toEqual([]);
  });
  it("parseRecordedFile with FLOOD_PROPOSAL_TRIGGERS rejects every new name (recorded files are unchanged)", () => {
    for (const when of FLOOD_SCAFFOLD_TRIGGERS) {
      expect(parseRecordedFile([{ when, proposal: {} }], FLOOD_PROPOSAL_TRIGGERS)).toEqual({ ok: false, error: `item 0: when must be one of ${FLOOD_PROPOSAL_TRIGGERS.join(", ")}` });
    }
  });
});

describe("the new triggers' literal counts on unit F2's fixtures", () => {
  it("facts-synthetic-a2p1-cut-past-peak.entries.json", () => {
    const fired = fire(entriesOf("facts-synthetic-a2p1-cut-past-peak"));
    expect(counts(fired)).toEqual({
      "run-started": 4,
      "run-ended": 1,
      "setting-changed": 0,
      "graph-shown": 0,
      "tab-shown": 0,
      "map-layer-shown": 0,
      "levee-added": 0,
      "thinking-saved": 0,
      // Unit CG2 (plan 020, 2026-12-09, CG1's best guesses CG-11/12; docs/completion/020-CG2.md; was 9): + ST-F-012 and
      // ST-F-013 at run 1's natural end (its set-up is ST-F-013's within-run hold).
      // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was 11; + ST-F-009 and
      // ST-F-032 at C beside ST-F-042 on runs 1 (Medium), 2 and 4 (Long), each flooded after its rain stopped.
      "seen-enough": 17,
      "run-cut": 3,
      "paused-past-peak": 1,
      "stance-given": 0,
      "page-entered": 3,
      "page-left": 2,
      returned: 1,
    });
    expect(fired.map(brief)).toEqual([
      "2 page-entered a2p1 visit 1",
      "3 run-started",
      "4 run-ended",
      // The natural end fires run-ended, then seen-enough on its time-course entry.
      // Unit CG2 (plan 020, 2026-12-09; was ST-F-042's line alone): ST-F-012 and ST-F-013 at E, hour 75.
      // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): ST-F-009 and ST-F-032 fire at C
      // beside ST-F-042 here and at seqs 10 and 19 (Medium and Long storms, flooded after the rain stopped).
      "5 seen-enough ST-F-009 C natural end started 3 run 1 hour 72 stale null with []",
      "5 seen-enough ST-F-012 E natural end started 3 run 1 hour 75 stale null with []",
      "5 seen-enough ST-F-013 E natural end started 3 run 1 hour 75 stale null with []",
      "5 seen-enough ST-F-032 C natural end started 3 run 1 hour 72 stale null with []",
      "5 seen-enough ST-F-042 C natural end started 3 run 1 hour 72 stale null with []",
      "7 run-started",
      // Nothing was read of run 7 before its cut; the kept series (seq 10) then meets B, A and C.
      "8 run-cut started 7 met []",
      "10 seen-enough ST-F-001 B cut started 7 run null hour 97 stale 10 with []",
      "10 seen-enough ST-F-002 B cut started 7 run null hour 97 stale 10 with []",
      "10 seen-enough ST-F-005 A cut started 7 run null hour 97 stale 10 with [3]",
      "10 seen-enough ST-F-009 C cut started 7 run null hour 96 stale 10 with []",
      "10 seen-enough ST-F-032 C cut started 7 run null hour 96 stale 10 with []",
      "10 seen-enough ST-F-042 C cut started 7 run null hour 96 stale 10 with []",
      "12 run-started",
      // Cut before the peak: no seen-enough follows.
      "13 run-cut started 12 met []",
      "17 run-started",
      "19 seen-enough ST-F-001 B pause started 17 run null hour 97 stale null with []",
      "19 seen-enough ST-F-002 B pause started 17 run null hour 97 stale null with []",
      "19 seen-enough ST-F-005 A pause started 17 run null hour 97 stale null with [3]",
      "19 seen-enough ST-F-009 C pause started 17 run null hour 96 stale null with []",
      "19 seen-enough ST-F-032 C pause started 17 run null hour 96 stale null with []",
      "19 seen-enough ST-F-042 C pause started 17 run null hour 96 stale null with []",
      "19 paused-past-peak pause 18 started 17 hour 101 [A,B,C,E,water-table-at-surface]",
      "20 page-left a2p1 runs 4 open 17 paused",
      "20 page-entered a2p6 visit 1",
      "21 page-left a2p6 runs 0 open none",
      "21 page-entered a2p1 visit 2",
      "21 returned a2p1 visit 2 open 17",
      // The resume at 22 is not a run (F2's visit rule); the cut names what the pause read met.
      "23 run-cut started 17 met [A,B,C,E,water-table-at-surface]",
    ]);
  });

  it("facts-synthetic-a2p6-water-table.entries.json", () => {
    const fired = fire(entriesOf("facts-synthetic-a2p6-water-table"));
    expect(counts(fired)).toEqual({
      "run-started": 2,
      "run-ended": 1,
      "setting-changed": 0,
      "graph-shown": 0,
      "tab-shown": 0,
      "map-layer-shown": 0,
      "levee-added": 0,
      "thinking-saved": 0,
      // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was 2; + ST-F-009 and
      // ST-F-032 at C beside ST-F-042 on the high-water run (Medium storm) at its natural end, hour 72.
      "seen-enough": 4,
      "run-cut": 1,
      "paused-past-peak": 0,
      "stance-given": 0,
      "page-entered": 1,
      "page-left": 0,
      returned: 0,
    });
    expect(fired.map(brief)).toEqual([
      "2 page-entered a2p6 visit 1",
      "3 run-started",
      "4 run-cut started 3 met []",
      "8 run-started",
      // The pause at hour 50 is before the peak (hour 74): seen-enough for the water table, no paused-past-peak.
      "10 seen-enough ST-F-034 water-table-at-surface pause started 8 run null hour 39 stale null with [3]",
      "12 run-ended",
      // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): ST-F-009 and ST-F-032 at C beside ST-F-042 (Medium storm).
      "13 seen-enough ST-F-009 C natural end started 8 run 1 hour 72 stale null with []",
      "13 seen-enough ST-F-032 C natural end started 8 run 1 hour 72 stale null with []",
      "13 seen-enough ST-F-042 C natural end started 8 run 1 hour 72 stale null with []",
    ]);
  });

  it("every seen-enough is a moment of the page's snapshot read at the end, the same but for a run's number known only later", () => {
    for (const [name, page] of [
      ["facts-synthetic-a2p1-cut-past-peak", "a2p1"],
      ["facts-synthetic-a2p6-water-table", "a2p6"],
    ] as const) {
      const entries = entriesOf(name);
      const moments = buildFloodSnapshot(entries, page, undefined, { tiers: true }).seenEnough!.moments;
      const fromTriggers = fire(entries).flatMap((f) => (f.trigger === "seen-enough" ? [f.moment] : []));
      expect(fromTriggers.map(({ run: _r, ...m }) => m)).toEqual(moments.map(({ run: _r, ...m }) => m));
    }
  });
});

describe("the option adds triggers and changes none of plan 014's", () => {
  const TABLE: readonly (readonly [string, string])[] = [
    ["runs-start-end.jsonl", "a2p1"],
    ["runs-start-stop-start-end.jsonl", "a2p1"],
    ["runs-start-after-end.jsonl", "a2p1"],
    ["runs-start-restart.jsonl", "a2p1"],
    ["runs-restart-fresh.jsonl", "a2p1"],
    ["runs-levee-mid-run.jsonl", "a4p5"],
    ["log-stream-a2p1.jsonl", "a2p1"],
    ["facts-captured-a1p7-two-runs.jsonl", "a1p7"],
    ["facts-synthetic-a2p1-exact-repeat.jsonl", "a2p1"],
    ["facts-synthetic-a2p1-more-rain-then-two-changes.jsonl", "a2p1"],
    ["facts-synthetic-a2p6-prescribed-water-levels.jsonl", "a2p6"],
    ["facts-synthetic-a4p5-levee-mid-run.jsonl", "a4p5"],
    ["facts-synthetic-a5p2-unknown-days-open-run.jsonl", "a5p2"],
  ];
  const records: [string, readonly EvidenceEntry[]][] = [
    ...TABLE.map(([f, p]) => [f, replay(f, p)] as [string, readonly EvidenceEntry[]]),
    ["claims-flood-synthetic.jsonl", lines(new URL("claims-flood-synthetic.jsonl", CLAIMS)) as EvidenceEntry[]],
    ["facts-synthetic-a2p1-cut-past-peak.entries.json", entriesOf("facts-synthetic-a2p1-cut-past-peak")],
    ["facts-synthetic-a2p6-water-table.entries.json", entriesOf("facts-synthetic-a2p6-water-table")],
  ];
  for (const [name, entries] of records) {
    it(name, () => {
      const plain = createFloodTriggerReader();
      const expected = entries.flatMap((e) => {
        const t = plain.read(e);
        return t === null ? [] : [`${e.seq} ${t}`];
      });
      const proposal = new Set<string>(FLOOD_PROPOSAL_TRIGGERS);
      expect(
        fire(entries)
          .filter((f) => proposal.has(f.trigger))
          .map((f) => `${f.seq} ${f.trigger}`),
      ).toEqual(expected);
      // A plan 014 trigger and a new one never fire on the same entry.
      const bySeq = new Map<number, Set<boolean>>();
      for (const f of fire(entries)) (bySeq.get(f.seq) ?? bySeq.set(f.seq, new Set()).get(f.seq)!).add(proposal.has(f.trigger));
      for (const kinds of bySeq.values()) expect(kinds.size).toBe(1);
    });
  }
  it("the claims fixture: one stance-given per statement answer, none for a posing; read() gives readAll()'s first name", () => {
    const entries = lines(new URL("claims-flood-synthetic.jsonl", CLAIMS)) as EvidenceEntry[];
    const answers = entries.filter((e) => e.kind === "statement" && e.response !== null).map((e) => e.seq);
    expect(answers.length).toBeGreaterThan(0);
    expect(fire(entries).flatMap((f) => (f.trigger === "stance-given" ? [f.seq] : []))).toEqual(answers);
    const a = createFloodTriggerReader({ scaffold: true });
    const b = createFloodTriggerReader({ scaffold: true });
    for (const e of entries) expect(a.read(e)).toBe(b.readAll(e)[0]?.trigger ?? null);
  });
});

// Hand-built entries, as the record writes them.
let seq = 0;
const base = (page = "a2p1") => ({ seq: ++seq, at: seq, rung: page, supportSeq: null });
const posing = (id: string): EvidenceEntry => ({ ...base(), kind: "statement", statementId: id, words: "w", response: null, presenter: "activity" }) as unknown as EvidenceEntry;
const answer = (id: string, posedSeq: number, response: string, more: object): EvidenceEntry =>
  ({ ...base(), kind: "statement", statementId: id, posedSeq, response, assistance: "unaided", ...more }) as unknown as EvidenceEntry;
const opening = (questionId: string): EvidenceEntry =>
  ({ ...base(), kind: "opening", openingId: "flood", phase: "answer", shownSeq: 1, questionId, question: "q", text: "t", version: 1, previousSeq: null, assistance: "prompted-neutral" }) as unknown as EvidenceEntry;

describe("stance-given, hand-built", () => {
  it("fires on every answer (cited, uncited, wonder, opinion) and on the system-view opening answer; not on a posing or another opening answer", () => {
    const p = posing("ST-F-001");
    const entries = [
      p,
      answer("ST-F-001", p.seq, "agree", { evidence: [{ kind: "run", page: "a2p1", run: 1 }], prediction: null }),
      answer("ST-F-001", p.seq, "disagree", { evidence: [], noEvidence: "not-seen-yet", prediction: null }),
      answer("ST-F-001", p.seq, "wonder", { evidence: [], prediction: { text: "x" } }),
      answer("ST-F-001", p.seq, "opinion", {}),
      opening("know"),
      opening("connect"),
    ];
    const r = createFloodTriggerReader({ scaffold: true });
    expect(entries.flatMap((e) => r.readAll(e)).map(brief)).toEqual([
      `${entries[1]!.seq} stance-given ST-F-001 agree posed ${p.seq}`,
      `${entries[2]!.seq} stance-given ST-F-001 disagree posed ${p.seq}`,
      `${entries[3]!.seq} stance-given ST-F-001 wonder posed ${p.seq}`,
      `${entries[4]!.seq} stance-given ST-F-001 opinion posed ${p.seq}`,
      `${entries[6]!.seq} stance-given opening connect`,
    ]);
    // Without the option, none of these is a trigger.
    const plain = createFloodTriggerReader();
    expect(entries.map((e) => plain.read(e))).toEqual(entries.map(() => null));
  });
});

describe("pure", () => {
  it("the same entries give the same triggers, read twice by two readers", () => {
    const entries = entriesOf("facts-synthetic-a2p1-cut-past-peak");
    expect(JSON.stringify(fire(entries))).toBe(JSON.stringify(fire(entries)));
  });
  it("flood-triggers.ts uses no clock, timer or page object", () => {
    const text = readFileSync(new URL("./flood-triggers.ts", import.meta.url), "utf8")
      .split("\n")
      .filter((l) => !l.trimStart().startsWith("//"))
      .join("\n");
    expect(text).not.toMatch(/\b(Date|performance|setTimeout|setInterval|requestAnimationFrame|window|document)\b/);
  });
});
