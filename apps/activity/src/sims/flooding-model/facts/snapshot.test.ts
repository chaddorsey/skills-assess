// Plan 011, unit F4: flood's snapshot. The schema is generated from the table in
// snapshot-schema.ts and its bytes are pinned (HAZBOT_WRITE_SCHEMA=1 rewrites
// snapshot.schema.json); every built snapshot validates against it with
// wildfire's own checker; the schema is exact, so a typed-text field or a
// session id added anywhere fails it. The builder is run over every F5
// fixture and every captured flood stream, with statement entries appended as
// the page's card appends them (features/statement.ts drafts).
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import {
  FLOOD_SNAPSHOT_SCHEMA_ID,
  FLOOD_SNAPSHOT_VERSION,
  FLOOD_STATEMENTS,
  SNAPSHOT_TEXT_MAX,
  type EvidenceEntry,
  type FloodSnapshot,
  type StreamEvent,
} from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { checkSchema } from "../../../engine/external/schema-check";
import { createRecord, type EvidenceRecord } from "../../../evidence/record";
import { createMemoryStore } from "../../../evidence/store";
import { deriveRunCores } from "../../../evidence/runs";
import { floodIdeas, floodRunOpen } from "../../../features/flood-statement";
import { citedDraft, posingDraft, restorablePosing, wonderDraft } from "../../../features/statement";
import { FACTS_FIXTURE_NAMES, pageOf, streamOf } from "../facts-fixtures.testkit";
import { floodRunLifecycle } from "../run-lifecycle";
import { deriveFloodFacts } from "./fold";
import schema from "./snapshot.schema.json";
import { buildFloodSnapshot } from "./snapshot";
import { FLOOD_SNAPSHOT_FIELDS, buildFloodSnapshotSchema } from "./snapshot-schema";

const SCHEMA_PATH = new URL("./snapshot.schema.json", import.meta.url);
const DIR = new URL("../../../../../../fixtures/flooding-model/", import.meta.url);
const PREDICTION = "PREDICTION-TEXT-" + "the river rises over the bank ".repeat(14);
const row = (id: string) => FLOOD_STATEMENTS.find((s) => s.id === id)!;

// ---- Records

const recordOf = (stream: readonly StreamEvent[], page: string): EvidenceRecord => {
  let t = 1796084130000;
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "f4-session-id-must-not-appear", runLifecycle: floodRunLifecycle });
  r.setRung(page);
  for (const e of stream) r.appendStreamEvent(e);
  return r;
};

type Posing = Extract<EvidenceEntry, { kind: "statement"; response: null }>;
const pose = (r: EvidenceRecord, id: string) => r.append(posingDraft(row(id))) as Posing;

// The page's first two statements: the first posed and answered (disagree
// citing the completed runs, then a Wonder with a prediction); the second posed
// and left unanswered. A page with no completed run gets a Wonder only.
function withStatements(r: EvidenceRecord, page: string): void {
  const ids = FLOOD_STATEMENTS.filter((s) => (s.pages as readonly string[]).includes(page)).map((s) => s.id);
  const runs = deriveRunCores(r.entries(), floodRunLifecycle).map((c) => c.core.run);
  const first = pose(r, ids[0]!);
  if (runs.length > 0) r.append(citedDraft(first, "disagree", runs.slice(0, 2)));
  r.append(wonderDraft(first, PREDICTION));
  if (ids[1] !== undefined) pose(r, ids[1]);
}

interface Case {
  readonly name: string;
  readonly page: string;
  readonly entries: readonly EvidenceEntry[];
}

function cases(): Case[] {
  const out: Case[] = [];
  for (const f of readdirSync(DIR).filter((n) => n.endsWith(".jsonl")).sort()) {
    const page = f.startsWith("facts-") ? pageOf(f) : f === "runs-levee-mid-run.jsonl" ? "a4p5" : "a2p1";
    const stream = streamOf(readFileSync(new URL(f, DIR), "utf8"));
    out.push({ name: f, page, entries: recordOf(stream, page).entries() });
    const r = recordOf(stream, page);
    withStatements(r, page);
    out.push({ name: `${f} + statements`, page, entries: r.entries() });
  }
  return out;
}

// ---- Invariants

const keysContaining = (x: unknown, re: RegExp, at = "$"): string[] => {
  if (Array.isArray(x)) return x.flatMap((v, i) => keysContaining(v, re, `${at}[${i}]`));
  if (x !== null && typeof x === "object") {
    return Object.entries(x).flatMap(([k, v]) => [...(re.test(k) ? [`${at}.${k}`] : []), ...keysContaining(v, re, `${at}.${k}`)]);
  }
  return [];
};
const longStrings = (x: unknown, at = "$"): string[] => {
  if (typeof x === "string") return x.length > SNAPSHOT_TEXT_MAX ? [at] : [];
  if (Array.isArray(x)) return x.flatMap((v, i) => longStrings(v, `${at}[${i}]`));
  if (x !== null && typeof x === "object") return Object.entries(x).flatMap(([k, v]) => longStrings(v, `${at}.${k}`));
  return [];
};
const predictionObjects = (x: unknown, at = "$"): string[] => {
  if (Array.isArray(x)) return x.flatMap((v, i) => predictionObjects(v, `${at}[${i}]`));
  if (x !== null && typeof x === "object") {
    return Object.entries(x).flatMap(([k, v]) => [...(k === "prediction" && typeof v !== "boolean" ? [`${at}.${k}`] : []), ...predictionObjects(v, `${at}.${k}`)]);
  }
  return [];
};

describe("the flood snapshot's schema", () => {
  it("is generated from the table, and the checked-in file is exactly that (regenerate with HAZBOT_WRITE_SCHEMA=1)", () => {
    const built = JSON.parse(JSON.stringify(buildFloodSnapshotSchema()));
    const text = JSON.stringify(built, null, 2) + "\n";
    if (process.env.HAZBOT_WRITE_SCHEMA === "1") writeFileSync(SCHEMA_PATH, text);
    expect(readFileSync(SCHEMA_PATH, "utf8")).toBe(text);
    expect(schema).toEqual(built);
    expect(schema.$id).toBe(FLOOD_SNAPSHOT_SCHEMA_ID);
    expect(schema.required).toEqual(FLOOD_SNAPSHOT_FIELDS.map((f) => f.key));
    expect(schema.additionalProperties).toBe(false);
  });

  it("is exact: a typed-text field or a session id added anywhere, an extra or missing key, a long string all fail", () => {
    const r = recordOf(streamOf(readFileSync(new URL("facts-synthetic-a2p1-exact-repeat.jsonl", DIR), "utf8")), "a2p1");
    withStatements(r, "a2p1");
    const good = buildFloodSnapshot(r.entries(), "a2p1") as unknown as Record<string, any>;
    expect(checkSchema(schema, good)).toEqual([]);
    const fail = (bad: unknown, needle: string) => expect(checkSchema(schema, bad).join(" | ")).toContain(needle);
    fail({ ...good, sessionId: "s" }, "unknown key sessionId");
    fail({ ...good, text: "typed" }, "unknown key text");
    const st = good.statements as any[];
    fail({ ...good, statements: [{ ...st[0], answers: [{ ...st[0].answers[1], text: PREDICTION.slice(0, 50) }] }, ...st.slice(1)] }, "unknown key text");
    fail({ ...good, statements: [{ ...st[0], answers: [{ ...st[0].answers[1], prediction: { text: "x", frame: null } }] }, ...st.slice(1)] }, "statements[0].answers[0].prediction");
    fail({ ...good, statements: [{ ...st[0], words: row(st[0].id).words }, ...st.slice(1)] }, "unknown key words");
    const runs = good.facts.runs as any[];
    fail({ ...good, facts: { ...good.facts, runs: [{ ...runs[0], sessionId: "s" }, ...runs.slice(1)] } }, "unknown key sessionId");
    // Plan 011, F8 (the owner's amendment): `facts.thinking` is the seqs and a version
    // number of the versions written. Any key carrying the student's words still fails.
    expect(checkSchema(schema, good)).toEqual([]);
    fail({ ...good, facts: { ...good.facts, thinking: { ...good.facts.thinking, text: "t" } } }, "unknown key text");
    fail({ ...good, facts: { ...good.facts, thinking: { ...good.facts.thinking, words: "t" } } }, "unknown key words");
    fail({ ...good, facts: { ...good.facts, thinking: { ...good.facts.thinking, latestSeq: "a thought" } } }, "latestSeq");
    fail({ ...good, facts: { ...good.facts, thinkingText: "t" } }, "unknown key thinkingText");
    fail({ ...good, conditions: { ...good.conditions, thinkingText: "t" } }, "unknown key thinkingText");
    fail({ ...good, pageRow: { ...good.pageRow, askSources: [] } }, "unknown key askSources");
    const node = Object.keys(good.ideas).find((k) => good.ideas[k].status === "observed")!;
    const items = good.ideas[node].items as any[];
    fail({ ...good, ideas: { ...good.ideas, [node]: { status: "observed", items: [{ ...items[0], text: "t" }] } } }, "matches none of the alternatives");
    const { conditions: _c, ...missing } = good;
    fail(missing, "missing conditions");
    fail({ ...good, page: "x".repeat(SNAPSHOT_TEXT_MAX + 1) }, `${SNAPSHOT_TEXT_MAX + 1} characters`);
    fail({ ...good, schemaVersion: 2 }, "must be 1");
  });
});

describe("buildFloodSnapshot over every F5 fixture and every captured flood stream", () => {
  const all = cases();

  it("walked every F5 fixture and the seven captured streams, each with and without statements", () => {
    for (const n of FACTS_FIXTURE_NAMES) expect(all.map((c) => c.name)).toContain(`${n}.jsonl + statements`);
    expect(all.filter((c) => !c.name.startsWith("facts-")).length).toBe(14);
  });

  for (const c of all) {
    it(`${c.name}: validates, is plain JSON, the same twice, and keeps the invariants`, () => {
      const s = buildFloodSnapshot(c.entries, c.page);
      expect(checkSchema(schema, s)).toEqual([]);
      expect(JSON.parse(JSON.stringify(s))).toEqual(s);
      expect(JSON.stringify(buildFloodSnapshot(c.entries, c.page))).toBe(JSON.stringify(s));
      expect(Object.keys(s)).toEqual(FLOOD_SNAPSHOT_FIELDS.map((f) => f.key));
      // No session id: no key named or containing it, and its value nowhere.
      expect(keysContaining(s, /session/i)).toEqual([]);
      expect(JSON.stringify(s)).not.toContain("f4-session-id-must-not-appear");
      // No name-like key (wildfire's list).
      expect(keysContaining(s, /^(name|first_?name|last_?name|full_?name|display_?name|user_?name|username|e-?mail|student_?id|user_?id|account_?id|login|phone|address)$/i)).toEqual([]);
      // No string over the limit.
      expect(longStrings(s)).toEqual([]);
      // No prediction text: only `prediction: true|false`.
      expect(JSON.stringify(s)).not.toContain("PREDICTION-TEXT");
      expect(predictionObjects(s)).toEqual([]);
      // No statement words.
      for (const st of FLOOD_STATEMENTS) expect(JSON.stringify(s)).not.toContain(st.words);
      // The facts are deriveFloodFacts' (no fact text reaches the limit).
      expect(s.facts).toEqual(deriveFloodFacts(c.entries, c.page));
      // The ideas are C13's floodIdeas.
      expect(s.ideas).toEqual(floodIdeas(c.entries, c.page));
      // The conditions read as the page's posing rules read the record.
      expect(s.conditions.runOpen).toBe(floodRunOpen(c.entries));
      expect(s.conditions.runCompletedInRecord).toBe(deriveRunCores(c.entries, floodRunLifecycle).length > 0);
      const restorable = restorablePosing(c.entries, FLOOD_STATEMENTS);
      expect(s.conditions.posingAwaitingAnswer).toEqual(restorable === null ? null : { statementId: restorable.statementId, posedSeq: restorable.seq });
      // D11: every approved statement of the page, in table order.
      expect(s.statements.map((x) => x.id)).toEqual(FLOOD_STATEMENTS.filter((x) => (x.pages as readonly string[]).includes(c.page)).map((x) => x.id));
      expect(s.throughSeq).toBe(c.entries.at(-1)!.seq);
    });
  }
});

describe("one fixture, literal values: facts-synthetic-a2p1-more-rain-then-two-changes with statements", () => {
  const name = "facts-synthetic-a2p1-more-rain-then-two-changes";
  const r = recordOf(streamOf(readFileSync(new URL(`${name}.jsonl`, DIR), "utf8")), "a2p1");
  const before = buildFloodSnapshot(r.entries(), "a2p1");
  withStatements(r, "a2p1");
  const s = buildFloodSnapshot(r.entries(), "a2p1");
  const committedFacts = JSON.parse(readFileSync(new URL(`${name}.facts.json`, DIR), "utf8"));

  it("before any statement: nothing posed, the facts are the committed facts", () => {
    expect(before.statements.every((x) => !x.posed && !x.answered && x.posedSeqs.length === 0 && x.answers.length === 0)).toBe(true);
    expect(before.facts).toEqual(committedFacts);
    expect(before.conditions).toEqual({ runOpen: false, runCompletedInRecord: true, posingAwaitingAnswer: null });
    expect(before.throughSeq).toBe(17);
  });

  it("the envelope, the page row, the statements, the conditions", () => {
    expect(s.schema).toBe("hazbot-flood-snapshot.schema.json");
    expect(s.schemaVersion).toBe(FLOOD_SNAPSHOT_VERSION);
    expect(s.sim).toBe("flooding-model");
    expect(s.page).toBe("a2p1");
    expect(s.throughSeq).toBe(21);
    expect(s.facts).toEqual(committedFacts);
    expect(s.facts.runs).toHaveLength(3);
    expect(s.pageRow).toMatchObject({
      id: "a2p1",
      title: "Let it Rain",
      targets: ["rain-amount", "storm-length"],
      prescribed: [{ setting: "starting-water-level", values: ["medium"], source: "docs/pedagogy/flooding-model/PAGES.md:567" }],
      offered: { "rain-amount": ["light", "medium", "heavy"], "storm-length": ["short", "medium", "long"], "starting-water-level": ["low", "medium", "high"], "time-period": ["past"] },
      leveesAvailable: false,
      leveesMax: 0,
      displays: ["maps", "graph"],
      comparesWith: "runs",
      inquiry: "causal",
    });
    expect("askSources" in s.pageRow!).toBe(false);
    // The one flag's text is 325 characters: cut to 280 and marked.
    expect((s.pageRow!.flags[0] as any).text).toHaveLength(SNAPSHOT_TEXT_MAX);
    expect((s.pageRow!.flags[0] as any).textTruncated).toBe(true);
    expect(s.truncatedPaths).toEqual(["$.pageRow.flags[0].text"]);
    expect(s.statements).toEqual([
      {
        id: "ST-F-005",
        nodeId: "MC-F-heavy-rain-always-floods",
        nodeKind: "misconception",
        claim: "condition",
        about: null,
        // Plan 012 G15b gave ST-F-005, 006 and 008 "opinion" (ruling 10); ruling 19 (2026-12-04) took it back.
        responses: ["agree", "disagree", "wonder"],
        posed: true,
        answered: true,
        posedSeqs: [18],
        answers: [
          { seq: 19, posedSeq: 18, response: "disagree", assistance: "prompted-content", citedRuns: [1, 2], prediction: false },
          { seq: 20, posedSeq: 18, response: "wonder", assistance: "prompted-content", citedRuns: [], prediction: true },
        ],
      },
      { id: "ST-F-006", nodeId: "MC-F-long-storm-always-floods", nodeKind: "misconception", claim: "condition", about: null, responses: ["agree", "disagree", "wonder"], posed: true, answered: false, posedSeqs: [21], answers: [] },
      { id: "ST-F-007", nodeId: "K-LP-F-R3", nodeKind: "knowledge", claim: null, about: "procedure", responses: ["agree", "disagree", "wonder"], posed: false, answered: false, posedSeqs: [], answers: [] },
      { id: "ST-F-008", nodeId: "K-LP-F-C4", nodeKind: "knowledge", claim: "interaction", about: null, responses: ["agree", "disagree", "wonder"], posed: false, answered: false, posedSeqs: [], answers: [] },
      { id: "ST-F-009", nodeId: row("ST-F-009").nodeId, nodeKind: row("ST-F-009").nodeKind, claim: "mechanism", about: null, responses: ["agree", "disagree", "wonder"], posed: false, answered: false, posedSeqs: [], answers: [] },
      // Added at the merge of flood-facts into claims-map: plan 012 G2b put ST-F-032 on a1p7, a2p1 and a5p2.
      { id: "ST-F-032", nodeId: "K-LP-F-C4", nodeKind: "knowledge", claim: "effect", about: null, responses: ["agree", "disagree", "wonder"], posed: false, answered: false, posedSeqs: [], answers: [] },
      // Plan 018 unit 015-F2 (2026-12-05): + ST-F-042, ST-F-032's reason (the owner's Draft A), on ST-F-032's pages a1p7, a2p1, a5p2.
      { id: "ST-F-042", nodeId: "K-LP-F-C4", nodeKind: "knowledge", claim: "mechanism", about: null, responses: ["agree", "disagree", "wonder"], posed: false, answered: false, posedSeqs: [], answers: [] },
    ]);
    expect(s.conditions).toEqual({ runOpen: false, runCompletedInRecord: true, posingAwaitingAnswer: { statementId: "ST-F-006", posedSeq: 21 } });
    expect(s.ideas["MC-F-heavy-rain-always-floods"]).toEqual({
      status: "observed",
      items: [
        { seq: 19, page: "a2p1", assistance: "prompted-content", kind: "response", polarity: "refutes", statementId: "ST-F-005" },
        { seq: 20, page: "a2p1", assistance: "prompted-content", kind: "response", polarity: "prediction", statementId: "ST-F-005" },
      ],
    });
    expect(s.ideas["MC-F-long-storm-always-floods"]).toEqual({ status: "not-observed" });
  });
});

describe("edges", () => {
  it("an empty record and a page outside flood's table", () => {
    const empty = buildFloodSnapshot([], "a2p1");
    expect(empty.throughSeq).toBeNull();
    expect(empty.facts.runs).toEqual([]);
    expect(empty.conditions).toEqual({ runOpen: false, runCompletedInRecord: false, posingAwaitingAnswer: null });
    expect(checkSchema(schema, empty)).toEqual([]);
    const off = buildFloodSnapshot(recordOf([], "a9p9").entries(), "a9p9");
    expect(off.pageRow).toBeNull();
    expect(off.statements).toEqual([]);
    expect(checkSchema(schema, off)).toEqual([]);
  });

  it("an open run is a condition; another page's answers are not this page's", () => {
    const r = recordOf(streamOf(readFileSync(new URL("facts-synthetic-a5p2-unknown-days-open-run.jsonl", DIR), "utf8")), "a5p2");
    const s = buildFloodSnapshot(r.entries(), "a5p2");
    expect(s.conditions.runOpen).toBe(true);
    expect(s.facts.inProgress).not.toBeNull();
    r.setRung("a1p7");
    const p = pose(r, "ST-F-009");
    r.append(wonderDraft(p, "x"));
    const a5 = buildFloodSnapshot(r.entries(), "a5p2");
    expect(a5.statements.find((x) => x.id === "ST-F-009")).toMatchObject({ posed: false, answered: false });
    const a1 = buildFloodSnapshot(r.entries(), "a1p7");
    expect(a1.statements.find((x) => x.id === "ST-F-009")).toMatchObject({ posed: true, answered: true });
    expect(a1.facts.runs).toEqual([]);
    expect(a1.conditions.runCompletedInRecord).toBe(true);
  });

  it("is typed as FloodSnapshot", () => {
    const s: FloodSnapshot = buildFloodSnapshot([], "a1p7");
    expect(s.page).toBe("a1p7");
  });
});
