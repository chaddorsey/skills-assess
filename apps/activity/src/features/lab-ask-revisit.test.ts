// @vitest-environment jsdom
// Plan 019, unit G2d (docs/completion/019-G2d.md, task 1): `ask=1` and `revisit=1` on the Lab face's card, before they
// join the Lab's defaults profile. The card's rules read the page's curriculum and simulation (the common-framework
// rule), not flood's:
//  - ask=1: whether a run can bear on a statement is read over the curriculum's claims map (`bearsOnRunsOf`). On flood's
//    map ST-F-035 is cannot-show (no Flood Explorer display shows it); on the Lab's map a Lab run reveals it. Flood's
//    curriculum answers exactly as `floodBearsOnRuns`.
//  - revisit=1: on a Lab page the card brings a claim back by the common rule (statement-mount.ts `revisitProblem`) over
//    the Lab's statements, map, `runOpen` and seen-enough moments (sims/lab/facts/fold.ts `labSeenEnoughMoments`). Before
//    G2d it read flood's rule, which refuses every Lab statement on a Lab page (asserted below as the old reading).
// Synthetic Lab records: every value invented; the reads have the shape of contracts LabTimeCourseEntry and meet (or
// miss) LAB_SEEN_ENOUGH_RULES' thresholds as claims/lab-situations.test.ts's do.
import { FLOOD_CLAIM_MAP, FLOOD_STATEMENTS, LAB_CLAIM_MAP, type StreamEvent } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { labRunLifecycle } from "../sims/lab/run-lifecycle";
import { labAdapter } from "../sims/lab/adapter";
import { labFacts } from "../sims/lab/facts/index";
import { labSeenEnoughMoments } from "../sims/lab/facts/fold";
import { createSurface } from "../surface";
import { floodCurriculum } from "../curricula/geo-flood-678/index";
import { labFace } from "../curricula/geo-flood-678/lab";
import { bearsOnRunsOf, floodBearsOnRuns, floodRevisitProblem, mountFloodStatement } from "./flood-statement";

const LOW = "state/low-res/water-table-low.json";
const HIGH = "state/low-res/water-table-high.json";
const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const read = (endedSeq: number, readAt: string, template: string, standing: number) =>
  ({
    kind: "time-course", sim: "lab", actor: "activity", endedSeq, readAt,
    ticks: 1000, template, bankColumns: 253, saturatedBankColumns: standing + 3, standingBankColumns: standing, riverTopY: -21, farmStanding: null, pavementStanding: null,
  }) as never;

function labRecord(page: string): EvidenceRecord {
  let t = 1796700000000;
  const r = createRecord({ store: createMemoryStore([], "lab"), now: () => ++t, sessionId: "lab-ask-revisit-test", runLifecycle: labRunLifecycle });
  r.setRung(page);
  return r;
}

describe("ask=1 on the Lab face's card reads the Lab's claims map (plan 019, unit G2d)", () => {
  it("the Lab face: ST-F-010, ST-F-034 and ST-F-035 can each be borne on by a Lab run; flood's map says ST-F-035 cannot", () => {
    const lab = bearsOnRunsOf(labFace);
    expect(["ST-F-010", "ST-F-034", "ST-F-035"].map(lab)).toEqual([true, true, true]);
    expect(floodBearsOnRuns("ST-F-035")).toBe(false);
  });

  it("flood's curriculum: the rule is floodBearsOnRuns itself, so every flood statement answers as before", () => {
    expect(floodCurriculum.claims!.map).toBe(FLOOD_CLAIM_MAP);
    expect(bearsOnRunsOf(floodCurriculum)).toBe(floodBearsOnRuns);
    expect(bearsOnRunsOf({})).toBe(floodBearsOnRuns);
    for (const s of FLOOD_STATEMENTS) expect(bearsOnRunsOf(floodCurriculum)(s.id)).toBe(floodBearsOnRuns(s.id));
  });
});

describe("revisit=1 on the Lab face's card (plan 019, unit G2d)", () => {
  let app: HTMLElement;
  beforeEach(() => {
    document.body.innerHTML = "";
    app = document.createElement("div");
    document.body.append(app);
  });
  const ctx = () => ({ sim: labAdapter as never, surface: createSurface(app), debug: {} as Record<string, unknown> });

  // a2p5: a Low span with no moment, Reset; ST-F-034 posed and answered agree citing run 1; a High span whose moment
  // read holds (ST-F-034), stopped, Reset.
  function a2p5(r: EvidenceRecord, card: NonNullable<ReturnType<typeof mountFloodStatement>>): { high: number } {
    r.appendStreamEvent(ev("StartedModel", { rainProbability: 0.5, template: LOW }));
    const stop = r.appendStreamEvent(ev("StoppedModel", { rainProbability: 0.5, template: LOW }))!;
    r.append(read(stop.seq, "pause", LOW, 0));
    r.appendStreamEvent(ev("ReloadedModel", { rainProbability: 0.5, template: LOW }));
    const posed = card.pose("ST-F-034")!;
    expect(posed).not.toBeNull();
    r.append({ kind: "statement", statementId: "ST-F-034", posedSeq: posed.posedSeq, response: "agree", evidence: [{ kind: "run", run: 1 }], prediction: null, assistance: "unaided", supportSeq: null } as never);
    const high = r.appendStreamEvent(ev("StartedModel", { rainProbability: 0.5, template: HIGH }))!;
    r.append(read(high.seq, "moment", HIGH, 4));
    const stop2 = r.appendStreamEvent(ev("StoppedModel", { rainProbability: 0.5, template: HIGH }))!;
    r.append(read(stop2.seq, "pause", HIGH, 6));
    return { high: high.seq };
  }

  it("the Lab's facts member gives the record's moments in the common rule's shape", () => {
    const r = labRecord("a2p5");
    const card = mountFloodStatement(ctx() as never, r, "a2p5", "?sim=lab&page=a2p5&statements=1&revisit=1")!;
    const { high } = a2p5(r, card);
    expect(labFacts.seenEnough.moments).toBe(labSeenEnoughMoments);
    const m = labSeenEnoughMoments(r.entries(), LAB_CLAIM_MAP);
    // Unit G4 (owner, 2026-12-08, P1 (a); docs/completion/019-G4.md; was ST-F-034's only): ST-F-044 shares the moment.
    expect(m.map((x) => [x.claim, x.page, x.startedSeq, x.run, x.seq === x.courseSeq])).toEqual([["ST-F-034", "a2p5", high, 2, true], ["ST-F-044", "a2p5", high, 2, true]]);
    expect(labSeenEnoughMoments(r.entries(), { claims: [] })).toEqual([]);
  });

  it("a2p5: refused while the High span is open; after Reset, brought back beside run 2; flood's rule would refuse it", () => {
    const c = ctx();
    const r = labRecord("a2p5");
    const card = mountFloodStatement(c as never, r, "a2p5", "?sim=lab&page=a2p5&statements=1&revisit=1")!;
    expect(card.revisit).toBeDefined();
    const { high } = a2p5(r, card);
    expect(card.revisitWhyNot!("ST-F-034", high)).toBe("a run is in progress");
    r.appendStreamEvent(ev("ReloadedModel", { rainProbability: 0.5, template: HIGH }));
    expect(card.revisitWhyNot!("ST-F-034", high)).toBeNull();
    expect(card.revisitWhyNot!("ST-F-034", high + 1)).toMatch(/^the run that last met ST-F-034's seen-enough moment started at seq/);
    expect(card.revisitWhyNot!("ST-F-010", high)).toBe("there is no earlier stance on ST-F-010");
    expect(card.revisitWhyNot!("ST-F-035", high)).toBe("ST-F-035 is not a statement of this page (a2p5)");
    // The reading before G2d: flood's rule, flood's table (ST-F-034 is a statement of a2p6, not a2p5).
    expect(floodRevisitProblem(r.entries(), "ST-F-034", high, "a2p5", { beforeFirstRun: false })).toBe("ST-F-034 is not a statement of this page (a2p5)");
    const debug = c.debug.statement as { revisits(): unknown[] };
    expect(debug.revisits()).toEqual([]);
    const again = card.revisit!("ST-F-034", high);
    expect(again).not.toBeNull();
    const shown = card.card.shown()!;
    expect(shown.statementId).toBe("ST-F-034");
  });

  it("without revisit=1, nothing of it (no revisit member, no debug handle)", () => {
    const c = ctx();
    const card = mountFloodStatement(c as never, labRecord("a2p5"), "a2p5", "?sim=lab&page=a2p5&statements=1")!;
    expect(card.revisit).toBeUndefined();
    expect((c.debug.statement as Record<string, unknown>).revisitWhyNot).toBeUndefined();
  });
});
