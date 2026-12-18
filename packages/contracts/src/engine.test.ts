import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as engine from "./engine";
import {
  ACTORS,
  ASSISTANCE_STATES,
  ELICITATION_FORMATS,
  ENGINE_BUDGET,
  ENGINE_TARGETS,
  ENGINE_TARGET_IDS,
  ENGINE_TARGET_KINDS,
  EVIDENCE_KINDS,
  EVIDENCE_REF_KINDS,
  FRAME_DIRECTIONS,
  FRAME_OUTCOMES,
  FRAME_VARIABLES,
  IDEA_SOURCES,
  INQUIRY_TYPES,
  INTENT_NAMES,
  LADDER_RUNGS,
  LADDER_TOP_RUNG,
  THINKING_BOXES,
  UPTAKE_OUTCOMES,
  type EngineSnapshot,
  type EvidenceDraft,
  type EvidenceEntry,
  type EvidenceRef,
  type Intent,
  type LadderRung,
} from "./index";

const text = readFileSync(fileURLToPath(new URL("./engine.ts", import.meta.url)), "utf8");

describe("engine.ts is types and tables only", () => {
  it("exports no function at runtime", () => {
    expect(Object.keys(engine).length).toBeGreaterThan(0);
    for (const [name, value] of Object.entries(engine)) {
      expect(typeof value, name).not.toBe("function");
    }
  });

  it("declares no exported function, class or arrow function", () => {
    expect(text).not.toMatch(/export\s+(default\s+)?(async\s+)?(function|class)\b/);
    expect(text).not.toMatch(/export\s+const\s+\w+\s*(:[^=]+)?=\s*(async\s*)?(\([^)]*\)|\w+)\s*=>/);
    expect(text).not.toMatch(/=>\s*[{(]/);
  });
});

describe("assistance states", () => {
  it("are exactly seven, as REQ §7.1 rule 6 amends REQ §4.1", () => {
    expect(ASSISTANCE_STATES).toEqual([
      "unaided",
      "cued",
      "revealed",
      "prompted-neutral",
      "prompted-content",
      "told",
      "unaided-after-support",
    ]);
    expect(ASSISTANCE_STATES).toHaveLength(7);
    expect(new Set(ASSISTANCE_STATES).size).toBe(7);
  });

  it("have no value meaning not observed", () => {
    for (const s of ASSISTANCE_STATES) expect(s).not.toMatch(/observed|none|unknown/);
  });
});

describe("the support ladder", () => {
  it("has exactly eight rungs, 0–7, in order, each with the state it records", () => {
    expect(LADDER_RUNGS.map((r) => [r.rung, r.name, r.records])).toEqual([
      [0, "wait", "unaided"],
      [1, "glance", "cued"],
      [2, "indicate", "cued"],
      [3, "emphasise", "cued"],
      [4, "reveal", "revealed"],
      [5, "focus", "revealed"],
      [6, "ask", "prompted-content"],
      [7, "tell", "told"],
    ]);
    expect(LADDER_RUNGS).toHaveLength(8);
    LADDER_RUNGS.forEach((r, i) => expect(r.rung).toBe(i));
    for (const r of LADDER_RUNGS) expect(ASSISTANCE_STATES).toContain(r.records);
  });

  it("has no rung 8: show is on hold and deliberately absent", () => {
    expect(LADDER_TOP_RUNG).toBe(7);
    expect(LADDER_RUNGS.map((r) => r.name as string)).not.toContain("show");
    expect(LADDER_RUNGS.some((r) => (r.rung as number) > 7)).toBe(false);
    // The absence is stated where the table is, not left to be inferred.
    expect(text).toMatch(/Rung 8[^]*ON HOLD[^]*DELIBERATELY ABSENT/);
  });

  it("rungs 1–3 are wordless; ask and tell are not", () => {
    expect(LADDER_RUNGS.filter((r) => !r.wordless).map((r) => r.rung)).toEqual([6, 7]);
  });
});

describe("intents", () => {
  it("are exactly the fifteen of REQ §4.4's table, in its order", () => {
    expect(INTENT_NAMES).toEqual([
      "elicit",
      "predict",
      "notice",
      "orient",
      "compare",
      "nameGap",
      "reason",
      "returnToSim",
      "seekEvidence",
      "rival",
      "backFromOutcome",
      "limits",
      "affirm",
      "encourage",
      "holdBack",
    ]);
    expect(INTENT_NAMES).toHaveLength(15);
    expect(new Set(INTENT_NAMES).size).toBe(15);
  });

  it("equal the intent column of the requirements document itself", () => {
    const req = readFileSync(
      fileURLToPath(new URL("../../../docs/brainstorms/2026-11-20-pedagogical-engine-requirements.md", import.meta.url)),
      "utf8",
    );
    const start = req.indexOf("| Intent | Purpose |");
    expect(start).toBeGreaterThan(0);
    const names: string[] = [];
    for (const line of req.slice(start).split("\n").slice(2)) {
      const m = /^\| `(\w+)` \|/.exec(line);
      if (!m) break;
      names.push(m[1]!);
    }
    expect(names).toEqual([...INTENT_NAMES]);
  });
});

describe("the other closed lists", () => {
  it("actors, idea sources, inquiry types", () => {
    expect(ACTORS).toEqual(["student", "hazbot", "activity"]);
    expect(IDEA_SOURCES).toEqual(["student", "sibling", "student-edited"]);
    expect(INQUIRY_TYPES).toEqual(["causal", "forecasting", "mitigation"]);
  });

  it("engine target kinds and the first target ids, each with a kind", () => {
    expect(ENGINE_TARGET_KINDS).toEqual(["control", "phenomenon", "representation", "page-element", "idea"]);
    expect(ENGINE_TARGET_IDS).toEqual([
      "graph-tab",
      "graph-line",
      "thinking-box",
      "setup-button",
      "burned-region",
      "instructions",
    ]);
    expect(Object.keys(ENGINE_TARGETS).sort()).toEqual([...ENGINE_TARGET_IDS].sort());
    for (const id of ENGINE_TARGET_IDS) expect(ENGINE_TARGET_KINDS).toContain(ENGINE_TARGETS[id].kind);
  });

  it("the budget of KE9", () => {
    expect(ENGINE_BUDGET).toEqual({
      maxInterventionsPerPageVisit: 6,
      minQuietIntervalMs: 20_000,
      maxRungDuringRun: 2,
    });
    // Whatever may run during a run is wordless.
    for (const r of LADDER_RUNGS) if (r.rung <= ENGINE_BUDGET.maxRungDuringRun) expect(r.wordless).toBe(true);
  });

  it("the thinking box: boxes and the frame's three closed enums", () => {
    expect(THINKING_BOXES).toEqual(["think", "maybe"]);
    expect(FRAME_VARIABLES).toEqual(["drought", "wind-speed", "wind-direction", "terrain", "vegetation", "spark-position"]);
    expect(FRAME_OUTCOMES).toEqual(["spread", "burned-area", "intensity"]);
    expect(FRAME_DIRECTIONS).toEqual(["increase", "decrease", "stay-the-same"]);
  });

  it("evidence reference kinds, elicitation formats, uptake outcomes", () => {
    // Plan 016, unit L6c (b), owner 2026-12-07 (named edit). Was: ["run", "runPoint", "graph", "snapshot"].
    expect(EVIDENCE_REF_KINDS).toEqual(["run", "runPoint", "graph", "snapshot", "item"]);
    expect(ELICITATION_FORMATS).toHaveLength(6);
    expect(UPTAKE_OUTCOMES).toEqual(["taken", "timed-out", "superseded"]);
  });

  it("the four new evidence kinds are in EVIDENCE_KINDS", () => {
    for (const kind of ["thinking", "elicitation", "support", "uptake"]) expect(EVIDENCE_KINDS).toContain(kind);
    expect(new Set(EVIDENCE_KINDS).size).toBe(EVIDENCE_KINDS.length);
  });

  // Unit E7 (plan amendments 29, 33). Later plans each appended kinds after
  // `intent-refused`: plan 008 unit A3 appended `sign-pick` (it reached `main`
  // first), plan 007 unit T2 appended `statement` (amendment 9), and plan 010
  // unit C11 appended `opening` (the owner's Q6: an opening answer is its own
  // kind of entry). Plan 011 unit F7 (decision D8) added `time-course` before
  // `opening`. Plan 005 (branch saved-runs) appended `saved`, `unsaved`,
  // `attachment` (V1) and `replay` (V8). The merge of the two branches
  // (docs/completion/MERGE-005-012.md) kept each branch's kinds in its own
  // order, claims-map's first: twenty-two in all, `opening` eighteenth,
  // `replay` last.
  it("Unit E7: intent-refused is an evidence kind (fourteenth; sign-pick, statement, time-course, opening, saved, unsaved, attachment and replay follow, twenty-two in all); the engine's timing and the graph threshold", () => {
    expect(EVIDENCE_KINDS.indexOf("intent-refused")).toBe(13);
    expect(EVIDENCE_KINDS.indexOf("sign-pick")).toBe(14);
    expect(EVIDENCE_KINDS.indexOf("statement")).toBe(15);
    expect(EVIDENCE_KINDS.indexOf("time-course")).toBe(16);
    expect(EVIDENCE_KINDS.indexOf("opening")).toBe(17);
    // Plan 018 unit I1 (2026-12-05): + `rationale` (a reply to "Why?", TD3), appended after `replay`: 22 -> 23 kinds,
    // `replay` no longer last. Every index above is unchanged.
    // Plan 019 unit N1 (2026-12-06): + `note` (a note on a saved item), before `rationale`, which stays last: 23 -> 24
    // kinds. Every index above is unchanged.
    // Plan 020, the merge of units CQ1, CX1 and CL1 (2026-12-08; one named edit): + `question-set` (CQ1, the central
    // question), + `claim-attached`, `claim-detached`, `sub-question` (CL1, claims as cards) and + `context` (CX1, the
    // context slides), all before `note`, so `note` stays just before `rationale`, which stays last: 24 -> 29 kinds.
    // Every index above is unchanged. Was, on flood-engine (CQ1 + CX1): [..., "replay", "question-set", "context",
    // "note", "rationale"] and length 26; on cl1 (CQ1 + CL1): [..., "replay", "question-set", "claim-attached",
    // "claim-detached", "sub-question", "note", "rationale"] and length 28.
    // Plan 024, unit CM1 (CM-D8; a named edit): + `cmm-turn` (one turn of a "Change my mind" session), after
    // `replay` and before `question-set`, so the run from `question-set` to `rationale` is unbroken: 29 -> 30 kinds.
    // Every index above is unchanged. Was: [..., "replay", "question-set", ...] and length 29.
    // Plan 025, round 5, SB-record (unit SB-R; a named edit): + `storyboard` (one edit op of the storyboard), after
    // `attachment` and before `replay`, so `cmm-turn` stays right after `replay`: 30 -> 31 kinds. Every index above is
    // unchanged. Was: [..., "attachment", "replay", "cmm-turn", ...] and length 30.
    // Plan 031, unit Q (Q1; a named edit): + `tour-words` (words a page tour showed beside a control), right after
    // `opening` and before `saved`: 31 -> 32 kinds. Every index above is unchanged. Was: ["saved", ...] and length 31.
    // The owl (docs/completion/034-OWL.md, ported in 033-O1; a named edit): + `owl-response` (the student's response to a
    // question the owl held), right after `tour-words` and before `saved`: 32 -> 33 kinds. Every index above is unchanged.
    // Was: ["tour-words", "saved", ...] and length 32.
    expect(EVIDENCE_KINDS.slice(18)).toEqual(["tour-words", "owl-response", "saved", "unsaved", "attachment", "storyboard", "replay", "cmm-turn", "question-set", "claim-attached", "claim-detached", "sub-question", "context", "note", "rationale"]);
    expect(EVIDENCE_KINDS.at(-1)).toBe("rationale");
    expect(EVIDENCE_KINDS).toHaveLength(33);
    expect(engine.ENGINE_TIMING).toEqual({ debounceMs: 250, elicitTimeoutMs: 45_000 });
    expect(engine.GRAPH_WORTH_SHOWING_ACRES).toBe(6000);
  });
});

// Type-level: checked by `tsc --noEmit`, not at runtime.
const _runRef: EvidenceRef = { kind: "run", run: 2 };
// @ts-expect-error a run reference carries its run number
const _runRefNoNumber: EvidenceRef = { kind: "run" };
const _intent: Intent = { name: "notice", target: "graph-tab", rung: 1 };
// @ts-expect-error rung 8 (show) is not a ladder rung
const _rung8: LadderRung = 8;
// @ts-expect-error an intent's target is one of the closed list
const _badTarget: Intent = { name: "notice", target: "moon", rung: 1 };
// A stream event may be drafted bare; the record fills in the rest.
const _bareEvent: EvidenceDraft = { kind: "student-event", name: "ChartTabShown", data: undefined };
// A thinking entry may be drafted without its assistance stamp.
const _thinking: EvidenceDraft = {
  kind: "thinking",
  box: "think",
  version: 1,
  previousSeq: null,
  text: "If I increase drought, then spread will increase",
  because: "",
  frame: { variable: "drought", outcome: "spread", direction: "increase" },
  evidence: [_runRef],
  ideaSource: "student",
};
// The ladder's rung on a support entry is `ladderRung`; `rung` is the page.
const _support: EvidenceDraft = { kind: "support", intent: "notice", target: "graph-tab", ladderRung: 2, source: "rules" };
// @ts-expect-error an elicitation's assistance is supplied by whoever appends it
const _elicitationNoStamp: EvidenceDraft = { kind: "elicitation", questionId: "q", format: "short-question", question: "?", response: null };
type StudentEvent = Extract<EvidenceEntry, { kind: "student-event" }>;
// A stored stream event always carries who did it and under what help.
const _stamped: StudentEvent extends { actor: string; causeSeq: number | null; assistance: string; supportSeq: number | null }
  ? true
  : false = true;
const _snapshotBudget: EngineSnapshot["budget"]["interventionsRemaining"] = 6;
void [_runRef, _runRefNoNumber, _intent, _rung8, _badTarget, _bareEvent, _thinking, _support, _elicitationNoStamp, _stamped, _snapshotBudget];
