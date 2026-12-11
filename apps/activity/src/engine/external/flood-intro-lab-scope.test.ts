// Plan 030 round 3 (docs/completion/030-R3.md Q4; the owner's R2-Q4, 2026-12-11, "later"): the Lab face's pages count as
// later pages of the flood sequence, so the two-page intro scope never includes them. Resolved by how the Lab face
// relates to the flood curriculum in the code (curricula/index.ts introScopeListOf: a face sharing its curriculum's id
// counts that curriculum's page order), not by a page id. SYNTHETIC flood records, the real situations and scheduler.
import type { EvidenceEntry, IntroTriadRow } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { introScopeListOf } from "../../curricula/index";
import { floodCurriculum } from "../../curricula/geo-flood-678/index";
import { labFace } from "../../curricula/geo-flood-678/lab";
import { introRowsOn, introScopePages } from "../../evidence/intro-sequence";
import { replayFloodScaffold } from "./flood-scheduler";
import { HEAVY_LONG, LiveRecord, curveSeries, idle } from "./flood-situations.testkit";

const LONG = curveSeries(HEAVY_LONG, 337);
const LAB_PAGES = labFace.pages!.ids;
// Fixture rows offered on the Lab's two pages (its activities a2 and a3), so that only the scope decides.
const rowOn = (id: string, activity: string, page: string): IntroTriadRow => ({ id, curriculum: "geo-flood-678", activity, signs: ["ST-F-002", "ST-F-009", "ST-F-032"], status: "PROPOSED", pages: [page], truths: [false, false, true] });
const ROWS = [rowOn("IF-L2", "a2", "a2p5"), rowOn("IF-L3", "a3", "a3p2")];

function visit(page: string): readonly EvidenceEntry[] {
  const r = new LiveRecord(page, "r3-lab");
  r.start({ storm: 3 }).end(LONG);
  idle(r, 30_000).tab("graph");
  r.restart().start({ storm: 3 }).end(LONG);
  idle(r, 30_000).tab("graph");
  return r.entries();
}

describe("plan 030 R3 (Q4): the Lab face's scope is the flood sequence's", () => {
  it("the Lab face (same curriculum id, no page order of its own) counts flood's page order; its pages are not in the first two", () => {
    expect(labFace.id).toBe(floodCurriculum.id);
    expect(labFace.pageOrder).toBeUndefined();
    expect(introScopeListOf(labFace)).toBe(floodCurriculum.pageOrder);
    expect(introScopeListOf(floodCurriculum)).toBe(floodCurriculum.pageOrder);
    expect(introScopePages(introScopeListOf(labFace)!)).toEqual(["a1p7", "a2p1"]);
    for (const p of LAB_PAGES) expect(introRowsOn(ROWS, p, introScopeListOf(labFace)!), p).toEqual([]);
  });

  it("intro=1 on the Lab's pages equals intro off (the scheduler's whole output); round 2's own-pages rule would have fired", () => {
    for (const page of LAB_PAGES) {
      const es = visit(page);
      expect(replayFloodScaffold(es, { intro: { rows: ROWS, pageOrder: introScopeListOf(labFace)! } }), page).toEqual(replayFloodScaffold(es));
      // Not vacuous: counting the Lab's own K1 pages (round 2) the sequence fires there.
      const own = replayFloodScaffold(es, { intro: { rows: ROWS, pageOrder: LAB_PAGES } });
      expect(own.decisions.some((d) => d.candidate.row.startsWith("R-intro")), page).toBe(true);
    }
  });
});
