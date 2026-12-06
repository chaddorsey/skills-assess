// Test helper (plan 018, unit F3): the SYNTHETIC record of the tiers fixture
// fixtures/claims-map/tiers-a2p1.entries.json, written by us (not captured
// from a student or the simulation), built through the app's own evidence
// record with flood's lifecycle (unit F2's LiveRecord, which appends the
// `time-course` entries the page writes with tiers=1). Committed as a JSON
// array of record entries, not as .jsonl: every `.jsonl` under fixtures/ is
// counted by evidence/stance-uncited.test.ts ("there are 29 of them"), as unit
// F2 found (docs/completion/018-F2.md). Imported by tests only.
import type { EvidenceEntry } from "@hazbot/contracts";
import { HEAVY_LONG, HEAVY_MEDIUM, LiveRecord, curveSeries, prefixOf } from "../sims/flooding-model/seen-enough.testkit";

const posed = (r: LiveRecord, statementId: string): number =>
  r.record.append({ kind: "statement", statementId, presenter: "activity", words: "w", response: null, supportSeq: null } as never).seq;

export const cited = (r: LiveRecord, statementId: string, response: "agree" | "disagree", runs: readonly number[]): void => {
  const p = posed(r, statementId);
  r.record.append({ kind: "statement", statementId, posedSeq: p, response, evidence: runs.map((run) => ({ kind: "run", run })), prediction: null, assistance: "prompted-content", supportSeq: null } as never);
};

const uncited = (r: LiveRecord, statementId: string, response: "agree" | "disagree", noEvidence: "not-seen-yet" | "none-of-these"): void => {
  const p = posed(r, statementId);
  r.record.append({ kind: "statement", statementId, posedSeq: p, response, evidence: [], noEvidence, prediction: null, assistance: "prompted-content", supportSeq: null } as never);
};

// a2p1, one visit and a return:
//  - run 1, Heavy / Medium (2 days), to its natural end; during it the
//    student's SidePanelTabChanged "graph" while the graph shows on load (TD7:
//    not attention); ST-F-042 agreed citing run 1; Restart; then the gauge 1
//    tab and the graph tab opened (after the reset: not about run 1);
//  - run 2, Heavy / Long (3 days), paused at hour 101 (a pause read), the
//    gauge 1 tab then the graph tab opened, resumed, to its natural end; the
//    time slider moved after the end; ST-F-001 agreed citing run 2, ST-F-005
//    disagreed citing run 1, ST-F-032 agreed citing run 1, ST-F-009 disagreed
//    with "I haven't seen it yet"; Restart;
//  - run 3, Heavy / Long, cut by Restart at hour 120 with the series kept to
//    hour 110; the time slider moved after the cut; the page left for a2p6 and
//    entered again; "graph" chosen again (showing on load: not attention).
export function tiersA2p1(): EvidenceEntry[] {
  const medium = curveSeries(HEAVY_MEDIUM, 337);
  const long = curveSeries(HEAVY_LONG, 337);
  const r = new LiveRecord("a2p1", "fixture-f3-tiers-a2p1");
  r.start({ storm: 2 }).tab("graph").end(medium);
  cited(r, "ST-F-042", "agree", [1]);
  r.restart().tab("gauge1").tab("graph");
  r.start({ storm: 3 }).pause(101, long).tab("gauge1").tab("graph").resume().end(long);
  r.ev("TimeSliderChanged", { day: 6 });
  cited(r, "ST-F-001", "agree", [2]);
  cited(r, "ST-F-005", "disagree", [1]);
  cited(r, "ST-F-032", "agree", [1]);
  uncited(r, "ST-F-009", "disagree", "not-seen-yet");
  r.restart();
  r.start({ storm: 3 }).cut("restart", 120, prefixOf(long, 111));
  r.ev("TimeSliderChanged", { day: 3 });
  r.rung("a2p6").rung("a2p1").tab("graph");
  return r.entries();
}
