// Plan 030, unit U6 (docs/plans/2026-12-10-030-intro-triads-investigation.md B7, U6 "Done when": "pure tests on
// recorded fixtures: `closedRunsOn` counts closed runs per page; `savedFrom` returns the page's `saved` items minus
// `unsaved`; flood `supportsOf(entries, startedSeq)` returns ST-F-032 for a fixture run that passed condition C and []
// for a run cut before the rain ended; for a saved *moment* only reads <= `pausedSeq` count; `selectIntroTriad` returns
// the first approved row holding a supported true sign, else (fallback i) the first row, and never a row already shown").
// The records are SYNTHETIC flood records built by unit F2's LiveRecord (sims/flooding-model/seen-enough.testkit.ts),
// as every flood situations test's are: the committed flood fixtures hold no `time-course` series, so no seen-enough
// moment can be read from them.
import type { EvidenceEntry, IntroTriadRow } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { HEAVY_LONG, LiveRecord, curveSeries, prefixOf } from "../sims/flooding-model/seen-enough.testkit";
import { floodIntroReader } from "../sims/flooding-model/facts/intro-reader";
import {
  INTRO_RUNS_N,
  closedRunsOn,
  introAnchorPage,
  introEligibleRows,
  introFaded,
  introNudgeAtClose,
  introRowsOn,
  introShown,
  savedFrom,
  selectIntroTriad,
  settledSigns,
} from "./intro-sequence";

const LONG = curveSeries(HEAVY_LONG, 337);
const ORDER = ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a5p2", "a5p5"];
const IF1: IntroTriadRow = { id: "IF-1", curriculum: "geo-flood-678", activity: "a1", signs: ["ST-F-001", "ST-F-002", "ST-F-032"], status: "PROPOSED", pages: ["a1p7"], truths: [true, false, true] };
// A fixture row for selection order: no sign a heavy/long run shows first, then one that holds ST-F-032 only as false.
const ROW_NONE: IntroTriadRow = { id: "IF-8", curriculum: "geo-flood-678", activity: "a1", signs: ["ST-F-013", "ST-F-012", "ST-F-033"], status: "APPROVED", pages: ["a1p7"], truths: [true, false, true] };

const save = (r: LiveRecord, startedSeq: number, pausedSeq: number | null = null): EvidenceEntry =>
  r.record.append({
    kind: "saved",
    item: pausedSeq === null ? `run:u6:${startedSeq}` : `moment:u6:${startedSeq}:${pausedSeq}`,
    itemKind: pausedSeq === null ? "run" : "moment",
    sessionId: "u6",
    startedSeq,
    pausedSeq,
    page: "a1p7",
    pieces: ["picture"],
    reproducible: false,
    reason: "fixture",
    assistance: "unaided",
    supportSeq: null,
  } as never);
const starts = (r: LiveRecord) => r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").map((e) => e.seq);

// a1p7: run 1, heavy rain for ONE day, to its natural end (condition C met: the flood goes on after the rain; ST-F-032's
// G3 entry holds a short storm, so a one-day storm is the run that reveals it, and a three-day storm reveals ST-F-001
// and ST-F-002 instead); run 2 the same, cut at hour 12, before the rain ended (hour 24); run 3 the same, paused at
// hour 12 and then ended.
function threeRuns(): LiveRecord {
  const r = new LiveRecord("a1p7", "u6");
  r.start({ storm: 1 }).end(LONG).restart();
  r.start({ storm: 1 }).cut("restart", 12, prefixOf(LONG, 13));
  r.start({ storm: 1 }).pause(12, LONG).resume().end(LONG).restart();
  return r;
}

describe("plan 030 U6: the shared predicates", () => {
  it("closedRunsOn counts the runs closed on a page (completed or cut by the student), per page", () => {
    const r = threeRuns();
    expect(closedRunsOn(r.entries(), "a1p7", floodRunLifecycle).map((x) => x.startedSeq)).toEqual(starts(r).filter((_, i) => i !== 3)); // the 4th Started is run 3's resume
    // (LiveRecord: a run ended by itself is followed by Restart, as the model's page does, before another Start counts.)
    expect(closedRunsOn(r.entries(), "a2p1", floodRunLifecycle)).toEqual([]);
    r.rung("a2p1");
    r.start().end(LONG).restart();
    expect(closedRunsOn(r.entries(), "a2p1", floodRunLifecycle)).toHaveLength(1);
    expect(closedRunsOn(r.entries(), "a1p7", floodRunLifecycle)).toHaveLength(3);
  });

  it("savedFrom: the page's saved items minus the unsaved", () => {
    const r = threeRuns();
    const [s1, s2] = starts(r);
    save(r, s1!);
    save(r, s2!);
    r.record.append({ kind: "unsaved", item: `run:u6:${s1}`, assistance: "unaided", supportSeq: null } as never);
    expect(savedFrom(r.entries(), "a1p7").map((e) => e.item)).toEqual([`run:u6:${s2}`]);
    expect(savedFrom(r.entries(), "a2p1")).toEqual([]);
  });

  it("flood supportsOf: ST-F-032 for the run that met condition C; [] for the run cut before the rain ended", () => {
    const r = threeRuns();
    const [s1, s2] = starts(r);
    expect(floodIntroReader(r.entries(), "a1p7", s1!, null)).toEqual(["ST-F-009", "ST-F-032", "ST-F-042"]);
    expect(floodIntroReader(r.entries(), "a1p7", s2!, null)).toEqual([]);
  });

  it("a saved moment: only reads at or before its pause count", () => {
    const r = threeRuns();
    const s3 = starts(r)[2]!;
    const pause = r.entries().find((e) => e.kind === "student-event" && e.name === "SimulationStopped" && e.seq > s3)!.seq;
    // At the pause (hour 12) the rain has not ended: nothing; the whole run (its natural end) shows ST-F-032.
    expect(floodIntroReader(r.entries(), "a1p7", s3, pause)).toEqual([]);
    expect(floodIntroReader(r.entries(), "a1p7", s3, null)).toContain("ST-F-032");
  });

  it("selectIntroTriad: the first row holding a supported true sign, by the newest save; else (fallback i) the first row; never a row already shown", () => {
    const r = threeRuns();
    const [s1, s2] = starts(r);
    const base = { page: "a1p7", rows: [ROW_NONE, IF1], reader: floodIntroReader };
    // No save: nothing.
    expect(selectIntroTriad({ ...base, entries: r.entries() })).toBeNull();
    // Run 1 saved (it shows ST-F-009, ST-F-032, ST-F-042): ROW_NONE settles nothing, so IF-1, its target the shown true sign.
    save(r, s1!);
    expect(selectIntroTriad({ ...base, entries: r.entries() })).toMatchObject({ row: { id: "IF-1" }, target: "ST-F-032", item: `run:u6:${s1}`, supported: true, decisionKey: `intro:IF-1:run:u6:${s1}` });
    // targetOk refuses ST-F-032: no other settled sign, so the row's first sign the page may pose.
    expect(selectIntroTriad({ ...base, entries: r.entries(), targetOk: (s) => s !== "ST-F-032" })).toMatchObject({ target: "ST-F-001" });
    // Run 2 (cut early, shows nothing) saved later: the newest save first finds nothing, the older one IF-1.
    save(r, s2!);
    expect(selectIntroTriad({ ...base, entries: r.entries() })).toMatchObject({ row: { id: "IF-1" }, item: `run:u6:${s1}` });
    // Only the unhelpful save: fallback (i), the first row anyway, by the latest save.
    const r2 = threeRuns();
    save(r2, starts(r2)[1]!);
    expect(selectIntroTriad({ ...base, entries: r2.entries() })).toMatchObject({ row: { id: "IF-8" }, target: "ST-F-013", supported: false });
    // Never a row already shown (once per activity: any row of the page shown ends it).
    const shownEntry = { kind: "action-dispatched", seq: 9999, at: 0, rung: "a1p7", source: "rules", action: { type: "showSigns", presenter: "sibling", layout: "stagger", signs: IF1.signs.map((idea, i) => ({ sibling: ["chick", "crocodile", "rabbit"][i], idea, text: "t" })) } } as unknown as EvidenceEntry;
    expect(introShown([shownEntry], [IF1, ROW_NONE])).toEqual(new Set(["IF-1"]));
    expect(selectIntroTriad({ ...base, entries: [...r.entries(), shownEntry] })).toBeNull();
  });

  it("the rows of a page, the anchor, eligibility (APPROVED, or PROPOSED with drafts=1)", () => {
    const IF3: IntroTriadRow = { ...IF1, id: "IF-3", activity: "a3", pages: ["a3p4"] };
    expect(introAnchorPage([IF1, IF3], "a1", ORDER)).toBe("a1p7");
    // Plan 030 round 2 (named edit of this branch's own test; was: a3's anchor "a3p4"): a3p4 is the 4th model page, past
    // the intro scope (INTRO_SCOPE_MODEL_PAGES = 2), so activity a3 has no anchor and nothing is posed there.
    expect(introAnchorPage([IF1, IF3], "a3", ORDER)).toBeNull();
    expect(introAnchorPage([IF1, IF3], "a3", ORDER, undefined, 4)).toBe("a3p4");
    expect(introRowsOn([IF1, IF3], "a3p4", ORDER)).toEqual([]);
    expect(introRowsOn([IF1, IF3], "a1p7", ORDER).map((r) => r.id)).toEqual(["IF-1"]);
    expect(introRowsOn([IF1, IF3], "a2p1", ORDER)).toEqual([]);
    expect(introEligibleRows([IF1, ROW_NONE], { drafts: false }).map((r) => r.id)).toEqual(["IF-8"]);
    expect(introEligibleRows([IF1, ROW_NONE], { drafts: true }).map((r) => r.id)).toEqual(["IF-1", "IF-8"]);
    expect(introEligibleRows([IF1, ROW_NONE], { drafts: false, memberIsDraft: true })).toEqual([]);
    expect(settledSigns([IF1], ["ST-F-002", "ST-F-032"], "true-signs")).toEqual(["ST-F-032"]);
    expect(settledSigns([IF1], ["ST-F-002"], "any-sign")).toEqual(["ST-F-002"]);
  });

  // Plan 031 iteration 3, I3-F2 (named edit; docs/completion/031-F.md): the save nudge after the FIRST closed run,
  // whatever it shows, while nothing is saved from the page, at most twice; never R-intro-runs; `supports` and `done`
  // no longer read. Was: runs points to run N, the save from run 2 only when supported, the run-4 fallback.
  it("I3-F2: the nudge at a close: the save from run 1 whatever the run shows, at most twice, nothing once saved; never the runs point", () => {
    const at = (closed: number, supports: boolean, saveNudges = 0, saved = 0, done = false) => introNudgeAtClose({ closed, saved, done, saveNudges, supports });
    expect([at(1, false), at(1, true)]).toEqual(["R-intro-save", "R-intro-save"]);
    expect([at(2, false, 1), at(3, false, 2), at(4, true, 2)]).toEqual(["R-intro-save", null, null]);
    expect([at(2, true, 0, 1), at(2, true, 0, 0, true)]).toEqual([null, "R-intro-save"]);
    expect(at(0, true)).toBeNull();
    for (let c = 0; c < 8; c++) for (const sp of [true, false]) expect(at(c, sp)).not.toBe("R-intro-runs");
  });

  it("the fade: two unprompted Agree/Disagree answers citing a saved run", () => {
    const r = threeRuns();
    const [s1] = starts(r);
    const runs = [{ run: 1, startedSeq: s1! }];
    const answer = (supportSeq: number | null) => {
      const support = supportSeq === null ? null : r.record.append({ kind: "support", intent: "compare", target: "ST-F-001", ladderRung: 6, source: "rules", presenter: "activity", decisionKey: "fixture" } as never).seq;
      const posed = r.record.append({ kind: "statement", statementId: "ST-F-001", presenter: "activity", words: "w", response: null, supportSeq: support } as never).seq;
      return r.record.append({ kind: "statement", statementId: "ST-F-001", posedSeq: posed, response: "agree", evidence: [{ kind: "run", run: 1 }], prediction: null, assistance: "prompted-content", supportSeq: support } as never);
    };
    answer(null);
    answer(null);
    expect(introFaded(r.entries(), runs)).toBe(false); // run 1 is not saved yet
    save(r, s1!);
    answer(7); // prompted: not counted
    answer(null);
    expect(introFaded(r.entries(), runs)).toBe(false);
    answer(null);
    expect(introFaded(r.entries(), runs)).toBe(true);
  });
});
