// Plan 030 BR2 (docs/completion/030-BR2.md; the owner on the first browser run, 2026-12-11: BR-cmm-clash "Yes", and
// "on those same pages ordinary statement cards wait until the intro triad is answered"): while the intro sequence is
// live on a page (the intro option given, the page offers intro rows, no intro triad answered there, not faded), the
// flood situations raise no ordinary statement card (R-card, R-revisit, R-triad) and no counterclaim (R-prove, which
// "Change my mind" presents). Without the intro option every candidate is exactly as before. On SYNTHETIC records
// (flood-situations.testkit.ts): a1p7's Heavy, 3-day run paused past the peak raises R-card ST-F-001 and R-prove
// ST-F-002 (flood-prove.test.ts "a1p7, the pair ...").
import type { EvidenceEntry, IntroTriadRow } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { introTriadAnswered } from "../../evidence/intro-sequence";
import { replayFloodScaffold, type FloodScaffoldDriverOptions } from "./flood-scheduler";
import { INTRO_LIVE_HOLDS, type FloodCandidate } from "./flood-situations";
import { HEAVY_LONG, LiveRecord, curveSeries, idle, prefixOf } from "./flood-situations.testkit";

const LONG = curveSeries(HEAVY_LONG, 337);
const ORDER = ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a5p2", "a5p5"];
const ROW_A1: IntroTriadRow = { id: "IF-X1", curriculum: "geo-flood-678", activity: "a1", signs: ["ST-F-002", "ST-F-009", "ST-F-032"], status: "PROPOSED", pages: ["a1p7"], truths: [false, false, true] };
const PROVE = { provePoseable: () => true } as const;
const INTRO: FloodScaffoldDriverOptions = { ...PROVE, intro: { rows: [ROW_A1], pageOrder: ORDER } };
const rows = (c: readonly FloodCandidate[]) => c.map((x) => `${x.row} ${x.claim ?? "-"}`);

// a1p7: one Heavy, 3-day run paused past the peak, cut, then a quiet minute and a look at the Maps tab.
function pairRun(page = "a1p7"): LiveRecord {
  const r = new LiveRecord(page, "br2");
  r.tab("graph");
  r.start({ rain: "heavy", storm: 3 }).pause(104, LONG);
  idle(r, 30_000).cut("restart", 110, prefixOf(LONG, 104));
  idle(r, 60_000).tab("maps");
  return r;
}
// The intro triad answered: its support (as the presenter records it) and the card's answer naming it.
function answerIntro(r: LiveRecord, rowId = "IF-X1"): void {
  const s = r.record.append({ kind: "support", decisionKey: `intro:${rowId}:run:br2:1`, target: "ST-F-032", intent: "compare", ladderRung: 6, source: "rules", presenter: "sibling" } as never);
  const p = r.record.append({ kind: "statement", statementId: "ST-F-032", presenter: "activity", words: "w", response: null, supportSeq: s.seq } as never);
  r.record.append({ kind: "statement", statementId: "ST-F-032", posedSeq: p.seq, response: "agree", evidence: [], noEvidence: "not-seen-yet", prediction: null, assistance: "prompted-content", supportSeq: s.seq } as never);
}

describe("plan 030 BR2: ordinary cards and the counterclaim wait while the intro sequence is live", () => {
  it("the held rows are the ordinary statement cards and the counterclaim", () => {
    expect([...INTRO_LIVE_HOLDS].sort()).toEqual(["R-card", "R-prove", "R-revisit", "R-triad"]);
  });

  it("intro off: the run raises R-card ST-F-001 and R-prove ST-F-002 (as before); intro live: neither", () => {
    const r = pairRun();
    expect(rows(replayFloodScaffold(r.entries(), PROVE).candidates)).toEqual(expect.arrayContaining(["R-card ST-F-001", "R-prove ST-F-002"]));
    const on = rows(replayFloodScaffold(r.entries(), INTRO).candidates);
    expect(on.filter((x) => /^R-(card|revisit|triad|prove) /.test(x))).toEqual([]);
  });

  it("after the intro triad is answered, the next run's moment raises them again (the prior paradigm resumes)", () => {
    const r = new LiveRecord("a1p7", "br2");
    answerIntro(r);
    r.tab("graph");
    r.start({ rain: "heavy", storm: 3 }).pause(104, LONG);
    idle(r, 30_000).cut("restart", 110, prefixOf(LONG, 104));
    idle(r, 60_000).tab("maps");
    expect(introTriadAnswered(r.entries(), [ROW_A1])).toBe(true);
    expect(rows(replayFloodScaffold(r.entries(), INTRO).candidates)).toEqual(expect.arrayContaining(["R-card ST-F-001", "R-prove ST-F-002"]));
  });

  it("only the page that offers intro rows: on a2p6 (past the scope) the same run raises them with the intro option", () => {
    const r = pairRun("a2p6");
    const off = rows(replayFloodScaffold(r.entries(), PROVE).candidates);
    const on = rows(replayFloodScaffold(r.entries(), INTRO).candidates);
    expect(on.filter((x) => /^R-(card|revisit|triad|prove) /.test(x))).toEqual(off.filter((x) => /^R-(card|revisit|triad|prove) /.test(x)));
  });

  it("an answer whose support is not an intro row's does not count as the intro triad answered", () => {
    const es: EvidenceEntry[] = [
      { seq: 1, kind: "support", decisionKey: "R-card:6", target: "ST-F-001" } as never,
      { seq: 2, kind: "statement", statementId: "ST-F-001", response: "agree", supportSeq: 1 } as never,
    ];
    expect(introTriadAnswered(es, [ROW_A1])).toBe(false);
    expect(introTriadAnswered([{ seq: 1, kind: "support", decisionKey: "intro:IF-X1:run:s:1" } as never, { seq: 2, kind: "statement", statementId: "ST-F-032", response: null, supportSeq: 1 } as never], [ROW_A1])).toBe(false);
  });
});
