import { readFileSync } from "node:fs";
import type { EvidenceEntry, LearnerState, StatementRow } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { RUNG_1, RUNG_3 } from "../../../../../fixtures/wildfire-model/engine/generate";
import { loadFixture } from "../../../../../fixtures/wildfire-model/engine/load";
import { parseJsonl } from "../../evidence/export";
import { snapshotState } from "../external/snapshot";
import { deriveFacts } from "../facts/index";
import { deriveState, mergeAcrossPages } from "./index";

// Plan 007, unit T4 (amendments 12 and 13): idea-level state, derived from
// T2's fixture with a one-row test table. The ids here are test-only.

const FIXTURE = new URL("../../../../../fixtures/wildfire-model/evidence-statement.jsonl", import.meta.url);
const entries: readonly EvidenceEntry[] = parseJsonl(readFileSync(FIXTURE, "utf8"));

const ROW: StatementRow = {
  id: "ST-TEST-1",
  words: "Test wording, never shown to a student.",
  nodeId: "TEST-NODE-A",
  nodeKind: "misconception",
  pages: [RUNG_3],
  responses: ["agree", "disagree", "wonder"],
};
const OTHER: StatementRow = { id: "ST-TEST-2", words: "Other test wording.", nodeId: "TEST-NODE-B", nodeKind: "knowledge", pages: [RUNG_3], responses: ["agree"] };

const derive = (es: readonly EvidenceEntry[], rung: string, table?: readonly StatementRow[]): LearnerState =>
  deriveState(es, deriveFacts(es, rung), rung, table);

describe("ideas: derived from the statement fixture with a one-row table", () => {
  it("the answers become items under the row's node, in seq order, and the posing adds none", () => {
    expect(derive(entries, RUNG_3, [ROW]).ideas).toStrictEqual({
      "TEST-NODE-A": {
        status: "observed",
        items: [
          { seq: 4, page: "a2p5", assistance: "prompted-content", kind: "response", polarity: "prediction", statementId: "ST-TEST-1" },
          { seq: 11, page: "a2p5", assistance: "prompted-content", kind: "response", polarity: "supports", statementId: "ST-TEST-1" },
          { seq: 12, page: "a2p5", assistance: "prompted-content", kind: "response", polarity: "refutes", statementId: "ST-TEST-1" },
        ],
      },
    });
  });

  it("a second node with no answers is not observed: a status, not an empty list", () => {
    const ideas = derive(entries, RUNG_3, [ROW, OTHER]).ideas!;
    expect(Object.keys(ideas)).toEqual(["TEST-NODE-A", "TEST-NODE-B"]);
    expect(ideas["TEST-NODE-B"]).toStrictEqual({ status: "not-observed" });
  });

  it("two statements on one node file their items under it, sorted by seq", () => {
    const sameNode: StatementRow = { ...OTHER, nodeId: "TEST-NODE-A" };
    const posed = entries.find((e) => e.kind === "statement")!;
    const extra: EvidenceEntry = {
      seq: 13,
      at: 0,
      rung: RUNG_3,
      kind: "statement",
      statementId: "ST-TEST-2",
      posedSeq: posed.seq,
      response: "agree",
      evidence: [{ kind: "run", run: 1 }],
      prediction: null,
      assistance: "unaided",
      supportSeq: null,
    };
    const node = derive([...entries, extra], RUNG_3, [ROW, sameNode]).ideas!["TEST-NODE-A"]!;
    expect(node.status).toBe("observed");
    if (node.status !== "observed") return;
    expect(node.items.map((i) => [i.seq, i.kind === "response" ? i.statementId : null])).toStrictEqual([
      [4, "ST-TEST-1"],
      [11, "ST-TEST-1"],
      [12, "ST-TEST-1"],
      [13, "ST-TEST-2"],
    ]);
  });

  it("an answer whose statement is not in the table is ignored", () => {
    const stranger: StatementRow = { ...ROW, id: "ST-TEST-9" };
    expect(derive(entries, RUNG_3, [stranger, OTHER]).ideas).toStrictEqual({
      "TEST-NODE-A": { status: "not-observed" },
      "TEST-NODE-B": { status: "not-observed" },
    });
  });

  it("a posing with no answer adds no item", () => {
    const posingOnly = entries.filter((e) => e.kind !== "statement" || e.response === null);
    expect(derive(posingOnly, RUNG_3, [ROW]).ideas).toStrictEqual({ "TEST-NODE-A": { status: "not-observed" } });
  });

  it("only the page's own entries count: the same record on another page has no items", () => {
    expect(derive(entries, RUNG_1, [ROW]).ideas).toStrictEqual({ "TEST-NODE-A": { status: "not-observed" } });
  });

  it("is identical on two derivations and survives JSON", () => {
    const a = derive(entries, RUNG_3, [ROW, OTHER]);
    expect(JSON.stringify(derive(entries, RUNG_3, [ROW, OTHER]))).toBe(JSON.stringify(a));
    expect(JSON.parse(JSON.stringify(a))).toStrictEqual(a);
  });

  it("the table does not change any other part of the state", () => {
    const { ideas: _ideas, ...rest } = derive(entries, RUNG_3, [ROW]);
    expect(rest).toStrictEqual(derive(entries, RUNG_3));
  });
});

describe("ideas: absent with no table", () => {
  it("the statement fixture's state has no `ideas` key at all", () => {
    const state = derive(entries, RUNG_3);
    expect("ideas" in state).toBe(false);
    expect(Object.keys(state)).not.toContain("ideas");
  });
  it("an existing engine fixture's state has no `ideas` key, however it is derived", () => {
    const { state } = loadFixture("fair-test-drought");
    expect("ideas" in state).toBe(false);
    const entries2 = parseJsonl(readFileSync(new URL("../../../../../fixtures/wildfire-model/engine/fair-test-drought.jsonl", import.meta.url), "utf8"));
    expect("ideas" in derive(entries2, RUNG_1)).toBe(false);
  });
});

describe("ideas: merged across pages", () => {
  const pageA = (): LearnerState => ({ ...derive(entries, RUNG_3, [ROW, OTHER]), rung: "page-a" });
  const early = { seq: 2, page: "page-b", assistance: "unaided", kind: "response", polarity: "supports", statementId: "ST-TEST-1" } as const;
  const shown = { seq: 20, page: "page-b", assistance: "revealed", kind: "shown-by", polarity: "neither" } as const;
  const pageB = (): LearnerState => ({
    ...derive(entries, RUNG_3, [ROW, OTHER]),
    rung: "page-b",
    ideas: {
      "TEST-NODE-A": { status: "observed", items: [early, shown] },
      "TEST-NODE-B": { status: "not-observed" },
    },
  });

  it("keeps every page's items for a node, sorted by seq, shown-by items included", () => {
    const merged = mergeAcrossPages([pageA(), pageB()]).ideas!;
    const a = merged["TEST-NODE-A"]!;
    expect(a.status).toBe("observed");
    if (a.status !== "observed") return;
    expect(a.items.map((i) => [i.seq, i.page, i.kind])).toStrictEqual([
      [2, "page-b", "response"],
      [4, "a2p5", "response"],
      [11, "a2p5", "response"],
      [12, "a2p5", "response"],
      [20, "page-b", "shown-by"],
    ]);
  });

  it("a node is not observed only if it is not observed on every page", () => {
    const merged = mergeAcrossPages([pageA(), pageB()]).ideas!;
    expect(merged["TEST-NODE-B"]).toStrictEqual({ status: "not-observed" });
  });

  it("a node observed on only one page is observed", () => {
    const onlyB: LearnerState = { ...pageA(), rung: "page-c", ideas: { "TEST-NODE-A": { status: "not-observed" }, "TEST-NODE-B": { status: "observed", items: [early] } } };
    const merged = mergeAcrossPages([pageA(), onlyB]).ideas!;
    expect(merged["TEST-NODE-B"]).toStrictEqual({ status: "observed", items: [early] });
  });

  it("has no `ideas` key when no input has one, and has it when any does", () => {
    const plain = (rung: string): LearnerState => ({ ...derive(entries, RUNG_3), rung });
    expect("ideas" in mergeAcrossPages([plain("x"), plain("y")])).toBe(false);
    expect("ideas" in mergeAcrossPages([plain("x"), pageA()])).toBe(true);
  });
});

describe("ideas: the external snapshot does not emit them", () => {
  it("snapshotState drops `ideas` and is otherwise what it was", () => {
    const withTable = derive(entries, RUNG_3, [ROW]);
    const snap = snapshotState(withTable);
    expect("ideas" in snap).toBe(false);
    expect(JSON.stringify(snap)).toBe(JSON.stringify(snapshotState(derive(entries, RUNG_3))));
  });
});

// Plan 010, unit C10: an answer may cite two runs, and (behind the page switch
// `certainty=1`) carry the student's certainty. An idea item is one per answer
// (plan 007 amendment 13's item shape: seq, page, assistance, kind, polarity,
// statementId; no run numbers), so a two-run disagree is ONE `refutes` item at
// the answer's seq, exactly as a one-run disagree. The certainty is not
// carried into the idea state (docs/completion/C10.md says why): the learner
// state derived from a record whose answer cites two runs and carries a
// certainty is identical to the one derived from the record as it was.
describe("C10: two cited runs and a certainty in the idea state", () => {
  const variant = entries.map((e) =>
    e.seq === 12 ? ({ ...e, evidence: [{ kind: "run", run: 2 }, { kind: "run", run: 1 }], certainty: "fairly-sure" } as unknown as EvidenceEntry) : e,
  );

  it("a disagree citing two runs is one refutes item at its seq; the certainty adds no field", () => {
    const items = derive(variant, RUNG_3, [ROW]).ideas!["TEST-NODE-A"];
    expect(items).toStrictEqual(derive(entries, RUNG_3, [ROW]).ideas!["TEST-NODE-A"]);
    expect(items).toMatchObject({ status: "observed" });
    const refutes = (items as unknown as { items: readonly { seq: number; polarity: string }[] }).items.filter((i) => i.polarity === "refutes");
    expect(refutes).toStrictEqual([{ seq: 12, page: "a2p5", assistance: "prompted-content", kind: "response", polarity: "refutes", statementId: "ST-TEST-1" }]);
  });

  it("the whole learner state, with and without a table, is the same as for the record as it was", () => {
    expect(derive(variant, RUNG_3, [ROW])).toStrictEqual(derive(entries, RUNG_3, [ROW]));
    expect(derive(variant, RUNG_3)).toStrictEqual(derive(entries, RUNG_3));
  });
});
