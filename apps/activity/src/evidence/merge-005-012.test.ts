// The merge of branch `saved-runs` (plan 005) into `claims-map` (plans 010-012),
// docs/completion/MERGE-005-012.md, "Cross-checks". Each branch added record
// entry kinds the other's readers never saw: saved-runs `saved`, `unsaved`,
// `attachment`, `replay`; claims-map `opening`, `time-course` and the
// statement response `opinion`. One record holding all of them (plan 005's
// fixture engine/saved-and-attached.jsonl, then an opening, a statement
// answered `opinion`, and a replay opened and closed) is read by each side's
// readers: each must read it without error, and plan 005's folds must give
// the same result with claims-map's entries added.
import { readFileSync } from "node:fs";
import { WILDFIRE_CLAIM_MAP, WILDFIRE_CLAIM_PATHS, WILDFIRE_OPENING, WILDFIRE_STATEMENTS, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { buildClaimsPart } from "../claims/snapshot-part";
import { deriveExperiences } from "../claims/experiences";
import { deriveClaimStates } from "../claims/state";
import { deriveFacts } from "../engine/facts/index";
import { deriveSavedFacts } from "../engine/facts/saved";
import { deriveState } from "../engine/state/index";
import { actorOf, assistanceOf, derive, ideasView, recordRow, savedView, sourceOf, summaryOf } from "../features/inspector/model";
import { pauseForViewer } from "../features/replay";
import { exportJsonl, parseExport, parseJsonl } from "./export";

const FIX = new URL("../../../../fixtures/wildfire-model/engine/saved-and-attached.jsonl", import.meta.url);
const base = parseJsonl(readFileSync(FIX, "utf8"));
const last = base.at(-1)!;
const item = (base.find((e) => e.kind === "saved") as { item: string }).item;
let seq = last.seq;
let at = last.at;
const next = <T extends object>(x: T) => ({ seq: ++seq, at: (at += 1000), rung: last.rung, ...x });
const shown = next({ kind: "opening", openingId: "wildfire-opening", phase: "shown", form: "modal" });
const extra: object[] = [
  shown,
  next({ kind: "opening", openingId: "wildfire-opening", phase: "answer", shownSeq: shown.seq, questionId: "know", question: WILDFIRE_OPENING.questions[0].text, text: "Dry grass burns fast.", version: 1, previousSeq: null, assistance: "prompted-neutral", supportSeq: null }),
  next({ kind: "opening", openingId: "wildfire-opening", phase: "dismissed", shownSeq: shown.seq }),
];
const posed = next({ kind: "statement", statementId: "ST-W-046", presenter: "activity", words: WILDFIRE_STATEMENTS.find((r) => r.id === "ST-W-046")!.words, response: null, supportSeq: null });
extra.push(posed);
extra.push(next({ kind: "statement", statementId: "ST-W-046", posedSeq: posed.seq, response: "opinion", assistance: "prompted-content", supportSeq: null }));
extra.push(next({ kind: "replay", item, op: "opened", tick: 0 }));
extra.push(next({ kind: "replay", item, op: "closed", tick: 12 }));
const all = [...base, ...(extra as unknown as EvidenceEntry[])];
const kinds = new Set(all.map((e) => e.kind));

describe("one record with both branches' entry kinds", () => {
  it("holds saved, unsaved, attachment, replay, opening and an opinion answer", () => {
    for (const k of ["saved", "unsaved", "attachment", "replay", "opening", "statement"]) expect(kinds.has(k as EvidenceEntry["kind"]), k).toBe(true);
    expect(all.some((e) => e.kind === "statement" && e.response === "opinion")).toBe(true);
  });

  it("saved-runs' export and import: the file round-trips, every entry checked (saved/attachment links, opening links, statement links)", () => {
    const text = exportJsonl(all);
    expect(parseExport(text)).toEqual({ entries: all, content: [] });
  });

  it("saved-runs' inspector model reads every entry (actor, source, stamp, summary, row) and its saved and ideas views", () => {
    for (const e of all) {
      expect(() => [actorOf(e), sourceOf(e), assistanceOf(e), recordRow(e, all[0]!.at)]).not.toThrow();
      expect(typeof summaryOf(e)).toBe("string");
    }
    expect(summaryOf(extra[1] as unknown as EvidenceEntry)).toBe('opening know v1: "Dry grass burns fast."');
    expect(actorOf(extra.at(-1) as unknown as EvidenceEntry)).toBe("student");
    expect(savedView(all)).toEqual(savedView(base));
    const ideas = ideasView(all, WILDFIRE_STATEMENTS);
    expect(ideas.posings.find((p) => p.statementId === "ST-W-046")!.answers.map((a) => a.response)).toEqual(["opinion"]);
    expect(() => derive(all)).not.toThrow();
  });

  it("saved-runs' saved facts are unchanged by claims-map's entries", () => {
    expect(deriveSavedFacts(all)).toEqual(deriveSavedFacts(base));
  });

  it("saved-runs' pause for the viewer reads the record with claims-map's entries, and leaves them as they are when no viewer is open at their time", () => {
    const paused = pauseForViewer({ record: { entries: () => all, append: () => { throw new Error("no append"); }, subscribe: () => () => {} }, now: () => at + 5000, schedule: () => () => {} });
    expect(paused.open()).toBe(false);
    const read = paused.record.entries();
    expect(read.map((e) => e.seq)).toEqual(all.map((e) => e.seq));
    expect(read.map((e) => e.kind)).toEqual(all.map((e) => e.kind));
  });

  it("claims-map's folds (claim states, experiences, the claims part) and the engine's facts and state read it", () => {
    expect(() => deriveClaimStates(all, WILDFIRE_CLAIM_MAP)).not.toThrow();
    expect(() => deriveExperiences(all, WILDFIRE_CLAIM_MAP)).not.toThrow();
    expect(() => buildClaimsPart(all, "a2p3", { map: WILDFIRE_CLAIM_MAP, paths: WILDFIRE_CLAIM_PATHS })).not.toThrow();
    // Plan 005's kinds are not read by the claim folds: the base record's states
    // equal those of the base record with its saved, unsaved and attachment
    // entries turned into nothing the folds read (their seqs kept).
    const p005 = new Set(["saved", "unsaved", "attachment", "replay"]);
    const blanked = base.map((e) => (p005.has(e.kind) ? ({ seq: e.seq, at: e.at, rung: e.rung, kind: "replay", item: "none", op: "closed", tick: null } as unknown as EvidenceEntry) : e));
    expect(deriveClaimStates(base, WILDFIRE_CLAIM_MAP)).toEqual(deriveClaimStates(blanked, WILDFIRE_CLAIM_MAP));
    expect(deriveExperiences(base, WILDFIRE_CLAIM_MAP)).toEqual(deriveExperiences(blanked, WILDFIRE_CLAIM_MAP));
    const facts = deriveFacts(all, "a2p3");
    expect(() => deriveState(all, facts, "a2p3")).not.toThrow();
  });
});
