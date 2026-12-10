// Plan 021, unit OX4 (docs/plans/2026-12-09-021-feat-open-exploration-plan.md, section 8 "OX4", OX-D2, D5, D6, D7 and the
// owner's answers of 2026-12-09; docs/completion/021-OX4.md): Hazbot on the open page's view pages, on SYNTHETIC
// records. The counterclaims of each map (G9); relevance orders the run's card (D5 (a)); the cap counts per question in
// force within a host visit (D6 (c)); one wordless point at the question field (D2 (b)); the counterclaim pool (D7 (b),
// widened); FD1's fading on a view page; and every reading says "nothing" off the view pages.
import { describe, expect, it } from "vitest";
import { FLOOD_CLAIM_MAP, type EvidenceEntry } from "@hazbot/contracts";
import { openViewPage, viewPagesOf } from "../../curricula/open-pages";
import { floodOpenViewEntries } from "../../sims/flooding-model/open-view";
import { floodFadeCovers } from "./flood-fade";
import { createFloodScheduler, replayFloodScaffold, type FloodDecision } from "./flood-scheduler";
import { FLOOD_QUESTION_ROW, FLOOD_SITUATION_ROWS, floodClaimOrder, floodCounterable, rowOf, type FloodCandidate } from "./flood-situations";
import type { FloodTriggerFired } from "./flood-triggers";
import { LiveRecord, idle } from "./flood-situations.testkit";
import {
  attachedNow,
  claimsAssociated,
  floodOpenClaimOrder,
  floodOpenMapSwitch,
  heldClaims,
  hostEntries,
  openNoQuestionAt,
  openProveAllows,
  openProvePool,
  openRelevanceOn,
  testedClaims,
} from "./open-hazbot";
import { claimsOfVariables } from "./open-relevance";

const Q = 20_000;
const show = (ds: readonly FloodDecision[]) => ds.map((d) => `${d.candidate.row} ${d.candidate.claim ?? "-"} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
const E = (xs: readonly object[]) => xs.map((x, i) => ({ seq: i + 1, at: (i + 1) * 1000, ...x })) as unknown as EvidenceEntry[];

describe("G9: the counterclaims of each map (OX4's first metric)", () => {
  it("floodCounterable on each view page is the sorted union of its map's pages' counterclaims (PW1's rule, unchanged)", () => {
    for (const map of ["past", "present", "future"]) {
      const view = openViewPage("open", map);
      const union = [...new Set(viewPagesOf(view).flatMap((p) => floodCounterable(p)))].sort();
      expect(floodCounterable(view), view).toEqual(union);
    }
    expect(floodCounterable("open")).toEqual([]);
  });
  it("the lists, as measured on this tree (CG2's three claim records are in the per-page table since 06017b3; see the note)", () => {
    expect(floodCounterable("open:past")).toEqual(["ST-F-002", "ST-F-005", "ST-F-006", "ST-F-009", "ST-F-010", "ST-F-012"]);
    expect(floodCounterable("open:present")).toEqual(["ST-F-009", "ST-F-015", "ST-F-016", "ST-F-017", "ST-F-020"]);
    expect(floodCounterable("open:future")).toEqual(["ST-F-015", "ST-F-016", "ST-F-029"]);
  });
});

// ---- Relevance (OX-D5 (a)) -----------------------------------------------------------------------------------------

const PRESENT = "open:present";
const rung = (seq: number, at: number, page: string): EvidenceEntry => ({ seq, at, rung: page, kind: "rung", enteredRung: page }) as unknown as EvidenceEntry;
const evt = (seq: number, at: number, page: string, name: string): EvidenceEntry => ({ seq, at, rung: page, kind: "student-event", name, data: {}, actor: name === "SimulationEnded" ? "system" : "student" }) as unknown as EvidenceEntry;
const qset = (seq: number, at: number, page: string, text: string, variables?: readonly string[]): EvidenceEntry =>
  ({ seq, at, rung: page, kind: "question-set", source: "written", activity: null, text, ...(variables ? { variables } : {}) }) as unknown as EvidenceEntry;
const cardOf = (claim: string, e: EvidenceEntry, page: string): FloodCandidate => ({
  row: "R-card", situation: "S7", folded: null, move: "pose:flood-card", claim, page, triggerSeq: e.seq, at: e.at, card: true, check: "moment", moment: { claim }, points: [], signPair: false,
});
const pointOf = (claim: string, e: EvidenceEntry, page: string): FloodCandidate => ({
  row: "R-display", situation: "S4", folded: null, move: "attend:hazbot", claim, page, triggerSeq: e.seq, at: e.at, card: false, check: "moment", moment: { claim }, points: ["graph"], signPair: null,
});

// One run on `page`: entered at 0 (or continuing), a question (or none), a Start, an end raising `cards`, delivered.
function runWithCards(question: EvidenceEntry | null, cards: readonly string[]): string[] {
  const entries: EvidenceEntry[] = [];
  const s = createFloodScheduler({}, { claimOrder: floodOpenClaimOrder((p) => openRelevanceOn(entries, p), floodClaimOrder) });
  const push = (e: EvidenceEntry, fired: FloodTriggerFired[] = [], cs: FloodCandidate[] = []) => (entries.push(e), s.observe(e, fired, [], cs));
  push(rung(1, 0, PRESENT), [{ trigger: "page-entered", seq: 1, page: PRESENT, visit: 1 } as FloodTriggerFired]);
  if (question !== null) push(question);
  push(evt(3, 10_000, PRESENT, "SimulationStarted"), [{ trigger: "run-started", seq: 3 } as FloodTriggerFired]);
  const end = evt(4, 100_000, PRESENT, "SimulationEnded");
  push(end, [{ trigger: "run-ended", seq: 4 } as FloodTriggerFired], cards.map((c) => cardOf(c, end, PRESENT)));
  return show(s.deliver(end.at + Q));
}

describe("OX-D5 (a): relevant claims first; an unrelated claim only when no relevant one is due", () => {
  const levees = claimsOfVariables(["levees"]);
  it("the levee claims are relevant to a written question whose variables are [levees]", () => {
    expect(levees).toContain("ST-F-019");
    expect(levees).not.toContain("ST-F-026");
    expect(openRelevanceOn([qset(1, 1, PRESENT, "Do levees help?", ["levees"])], PRESENT)).toEqual([...levees].sort());
  });
  it("with the question in force, the run's card is the levees claim, though an unrelated card was raised first", () => {
    expect(runWithCards(qset(2, 5_000, PRESENT, "Do levees help?", ["levees"]), ["ST-F-026", "ST-F-019"])).toEqual([
      "R-card ST-F-019 delivered",
      "R-card ST-F-026 suppressed: budget: one card already this run",
    ]);
  });
  it("with no relevant card due, the unrelated card is delivered", () => {
    expect(runWithCards(qset(2, 5_000, PRESENT, "Do levees help?", ["levees"]), ["ST-F-026"])).toEqual(["R-card ST-F-026 delivered"]);
  });
  it("with no question (or one naming nothing) every claim is relevant: the order is as before", () => {
    expect(runWithCards(null, ["ST-F-026", "ST-F-019"])).toEqual(["R-card ST-F-026 delivered", "R-card ST-F-019 suppressed: budget: one card already this run"]);
    expect(runWithCards(qset(2, 5_000, PRESENT, "What do people do in a flood?"), ["ST-F-026", "ST-F-019"])[0]).toBe("R-card ST-F-026 delivered");
  });
  it("the keyword table steers without chips (the PROPOSED table, no drafts=1 needed: invisible to the student)", () => {
    expect(runWithCards(qset(2, 5_000, PRESENT, "Do levees make floods worse downstream?"), ["ST-F-026", "ST-F-019"])[0]).toBe("R-card ST-F-019 delivered");
  });
  it("the question in force AT the moment is read (OX2): a later question does not reorder an earlier moment's reading", () => {
    const es = [qset(1, 1, PRESENT, "Do levees help?", ["levees"]), qset(5, 5, PRESENT, "Does rain matter?", ["rain-amount"])];
    expect(openRelevanceOn(es, PRESENT, 3)).toEqual([...levees].sort());
    expect(openRelevanceOn(es, PRESENT)).toEqual([...claimsOfVariables(["rain-amount"])].sort());
  });
  it("off the view pages the order is floodClaimOrder exactly (activity pages unchanged)", () => {
    const order = floodOpenClaimOrder(() => ["ST-F-019"], floodClaimOrder);
    for (const p of ["a1p7", "a2p1", "a4p5", "a5p5", "open"]) for (const c of ["ST-F-001", "ST-F-005", "ST-F-019", "ST-F-042"]) expect(order(c, p), `${p} ${c}`).toBe(floodClaimOrder(c, p));
    expect(openRelevanceOn([qset(1, 1, "a4p5", "Do levees help?", ["levees"])], "a4p5")).toBeNull();
  });
});

// ---- The cap per question in force (OX-D6 (c)) ----------------------------------------------------------------------

describe("OX-D6 (c): the 4-move cap counts per question in force within a visit of the host page", () => {
  // A host visit: entered on the past map; each segment = a map's view page entered by a SWITCH (continuesVisit), one
  // run, two points due at its end. `extra` runs before each segment's entry (a question-set).
  function flips(maps: readonly string[], opts: { continues?: boolean; before?: Record<number, (seq: number, page: string) => EvidenceEntry> } = {}) {
    const switches = new Set<number>();
    const s = createFloodScheduler({}, opts.continues === false ? {} : { continuesVisit: (e) => switches.has(e.seq) });
    let seq = 0;
    let at = 0;
    const out: string[] = [];
    maps.forEach((m, i) => {
      const page = openViewPage("open", m);
      const r = rung(++seq, (at += 1000), page);
      if (i > 0) switches.add(r.seq);
      s.observe(r, [{ trigger: "page-entered", seq: r.seq, page, visit: i + 1 } as FloodTriggerFired], [], []);
      const b = opts.before?.[i];
      if (b !== undefined) out.push(...show(s.observe(b(++seq, page), [], [], []).decisions));
      const st = evt(++seq, (at += 1000), page, "SimulationStarted");
      s.observe(st, [{ trigger: "run-started", seq: st.seq } as FloodTriggerFired], [], []);
      const end = evt(++seq, (at += 100_000), page, "SimulationEnded");
      s.observe(end, [{ trigger: "run-ended", seq: end.seq } as FloodTriggerFired], [], [pointOf("ST-F-026", end, page), pointOf("ST-F-014", end, page)]);
      out.push(...show(s.deliver((at += Q))).map((x) => `${m}: ${x}`));
      at += 1000;
    });
    return out;
  }
  it("flipping maps three times with no new question delivers at most 4 moves in the host visit", () => {
    const out = flips(["past", "present", "future", "present"]);
    expect(out.filter((x) => x.includes("delivered")).length).toBe(4);
    expect(out).toEqual([
      "past: R-display ST-F-026 delivered",
      "past: R-display ST-F-014 delivered",
      "present: R-display ST-F-026 delivered",
      "present: R-display ST-F-014 delivered",
      "future: R-display ST-F-026 suppressed: budget: the visit's cap of moves already reached",
      "future: R-display ST-F-014 suppressed: budget: the visit's cap of moves already reached",
      "present: R-display ST-F-026 suppressed: budget: the visit's cap of moves already reached",
      "present: R-display ST-F-014 suppressed: budget: the visit's cap of moves already reached",
    ]);
  });
  it("without the option (PA1's rule, and every other page) each map's view is a visit of its own: 8 moves", () => {
    expect(flips(["past", "present", "future", "present"], { continues: false }).filter((x) => x.includes("delivered")).length).toBe(8);
  });
  it("a new question-set restarts the count; a chips confirmation (the same question, OX3) does not", () => {
    const q = (text: string, variables?: readonly string[]) => (seq: number, page: string) => qset(seq, seq * 1000 + 500_000, page, text, variables);
    const withNew = flips(["past", "present", "future", "present"], { before: { 2: q("Does rain matter?") } });
    // Four under the first question (none set: "no question" is its own agenda), four more under the new one.
    expect(withNew.filter((x) => x.includes("delivered")).length).toBe(8);
    expect(withNew.filter((x) => x.startsWith("future")).every((x) => x.includes("delivered"))).toBe(true);
    const confirmed = flips(["past", "present", "future", "present"], { before: { 0: q("Does rain matter?"), 2: q("Does rain matter?", ["rain-amount"]) } });
    expect(confirmed.filter((x) => x.includes("delivered")).length).toBe(4);
  });
  it("floodOpenMapSwitch: in the open view, a switch's rung entry is the record's TimePeriodChanged; a load's is a rung", () => {
    const r = new LiveRecord("open", "ox4-switch");
    r.ev("TimePeriodChanged", { value: "past" });
    idle(r, 5_000).rung("open");
    const raw = r.entries();
    const view = floodOpenViewEntries(raw, "open", "present", (m) => openViewPage("open", m));
    const rungs = view.filter((e) => e.kind === "rung");
    expect(rungs.map((e) => [e.rung, floodOpenMapSwitch(raw, e)])).toEqual([
      ["open:present", false],
      ["open:past", true],
      ["open:present", false],
    ]);
  });
});

// ---- The question point (OX-D2 (b)) --------------------------------------------------------------------------------

describe("OX-D2 (b): one wordless point at the question field when a run starts with no question in force", () => {
  const viewOf = (r: LiveRecord) => floodOpenViewEntries(r.entries(), "open", "present", (m) => openViewPage("open", m));
  const opts = (raw: readonly EvidenceEntry[]) => ({ questionPoint: true, continuesVisit: (e: EvidenceEntry) => floodOpenMapSwitch(raw, e) });
  const qs = (out: ReturnType<typeof replayFloodScaffold>) => out.candidates.filter((c) => c.row === "R-question");
  it("the row: not in the situations table; a wordless point (no card), dropped by a question set first", () => {
    expect(FLOOD_SITUATION_ROWS.some((r) => r.id === "R-question")).toBe(false);
    expect(rowOf("R-question")).toBe(FLOOD_QUESTION_ROW);
    expect([FLOOD_QUESTION_ROW.situation, FLOOD_QUESTION_ROW.move, FLOOD_QUESTION_ROW.card, FLOOD_QUESTION_ROW.priority, FLOOD_QUESTION_ROW.dropWhen]).toEqual(["OQ", "point:question", false, 6, "question-set"]);
  });
  it("a run started with no question in force produces one point, delivered after the quiet interval, as a move", () => {
    const r = new LiveRecord("open", "ox4-point");
    r.start({ period: "present" });
    idle(r, 30_000).ev("SidePanelTabChanged", { value: "graph" });
    const raw = r.entries();
    const out = replayFloodScaffold(viewOf(r), opts(raw));
    expect(qs(out).map((c) => [c.page, c.points])).toEqual([["open:present", ["question"]]]);
    expect(show(out.decisions.filter((d) => d.candidate.row === "R-question"))).toEqual(["R-question - delivered"]);
  });
  it("only one per host visit: a second run, after a map switch, raises none; a reload (a new visit) raises it again", () => {
    const r = new LiveRecord("open", "ox4-point-once");
    r.start({ period: "present" });
    idle(r, 30_000).ev("SimulationRestarted");
    r.ev("TimePeriodChanged", { value: "past" });
    r.start({ period: "past" });
    idle(r, 30_000).ev("SimulationRestarted");
    expect(qs(replayFloodScaffold(viewOf(r), opts(r.entries()))).length).toBe(1);
    idle(r, 5_000).rung("open");
    r.start({ period: "present" });
    expect(qs(replayFloodScaffold(viewOf(r), opts(r.entries()))).map((c) => c.triggerSeq).length).toBe(2);
  });
  it("with a question in force, none; a question set before it falls due drops it", () => {
    const r = new LiveRecord("open", "ox4-point-q");
    r.record.append({ kind: "question-set", source: "written", activity: null, text: "Do levees help?" } as never);
    r.start({ period: "present" });
    expect(qs(replayFloodScaffold(viewOf(r), opts(r.entries())))).toEqual([]);
    const s = new LiveRecord("open", "ox4-point-drop");
    s.start({ period: "present" });
    idle(s, 3_000).record.append({ kind: "question-set", source: "written", activity: null, text: "Do levees help?" } as never);
    idle(s, 30_000).ev("SidePanelTabChanged", { value: "graph" });
    expect(show(replayFloodScaffold(viewOf(s), opts(s.entries())).decisions.filter((d) => d.candidate.row === "R-question"))).toEqual(["R-question - suppressed: did it unaided first (a question set)"]);
  });
  it("without the page's option, or on an activity page, none", () => {
    const r = new LiveRecord("open", "ox4-point-off");
    r.start({ period: "present" });
    expect(qs(replayFloodScaffold(viewOf(r)))).toEqual([]);
    const a = new LiveRecord("a3p4", "ox4-point-a3p4");
    a.start({ period: "present" });
    expect(qs(replayFloodScaffold(a.entries(), { questionPoint: true }))).toEqual([]);
    expect(openNoQuestionAt(a.entries(), "a3p4", 99)).toBe(false);
  });
});

// ---- The counterclaim pool (OX-D7 (b), widened by the owner) -------------------------------------------------------

describe("OX-D7: relevant counterclaims, plus tested claims associated with the question or claims", () => {
  const think = (claim: string, starter: object) => ({ rung: "open", kind: "thinking", box: "think", text: "x", claim, form: "claim", starter });
  const attach = (claim: string, target = "question") => ({ rung: "open", kind: "claim-attached", claim, target, thinkingSeq: 1, runs: [1], items: [] });
  const citedAnswer = (statementId: string, response: string, rungId = "a3p4") => ({ rung: rungId, kind: "statement", statementId, posedSeq: 0, response, evidence: [{ kind: "run", run: 1 }], prediction: null, assistance: "prompted-content", supportSeq: null });
  const uncited = (statementId: string) => ({ rung: "a3p4", kind: "statement", statementId, posedSeq: 0, response: "disagree", evidence: [], noEvidence: "not-seen-yet", prediction: null, assistance: "prompted-content", supportSeq: null });
  const written = (text: string, variables?: readonly string[]) => ({ rung: PRESENT, kind: "question-set", source: "written", activity: null, text, ...(variables ? { variables } : {}) });

  it("tested: a stance citing evidence (any page); a claim of the student's own attached now, matched by FD1 (same or opposite)", () => {
    const es = E([citedAnswer("ST-F-020", "disagree", "a4p5"), uncited("ST-F-009"), think("claim-1", { variable: "time-period", outcome: "flooded-area", direction: "increase" }), attach("claim-1", "subq-1")]);
    expect(attachedNow(es)).toEqual(new Set(["claim-1"]));
    // FD1's table (with CG2's ST-F-016 row): time-period increase is "same" as 014 and 027, "opposite" to 015 and 016.
    expect(testedClaims(es)).toEqual(["ST-F-014", "ST-F-015", "ST-F-016", "ST-F-020", "ST-F-027"]);
    const detached = [...es, ...E([{ rung: "open", kind: "claim-detached", claim: "claim-1", target: "subq-1", thinkingSeq: 1, runs: [1], items: [] }])].map((e, i) => ({ ...e, seq: i + 1 }));
    expect(testedClaims(detached)).toEqual(["ST-F-020"]);
  });
  it("associated: the same claim or a shared cause (no longer a counterpart pair of the current set or a shared outcome)", () => {
    // Plan 020, round 3, OX4-assoc (named edit; docs/completion/020-SM1.md): "associated" narrowed to a shared cause, or the
    // counterpart of a claim the student holds. Was: 002~001 true (a counterpart
    // pair) and 015~026 true (both flood-area, tangential).
    expect(claimsAssociated("ST-F-002", "ST-F-001")).toBe(false);
    expect(claimsAssociated("ST-F-015", "ST-F-014")).toBe(true);
    expect(claimsAssociated("ST-F-015", "ST-F-015")).toBe(true);
    expect(claimsAssociated("ST-F-015", "ST-F-026")).toBe(false); // both flood-area only
    const levee = FLOOD_CLAIM_MAP.claims.find((c) => c.id === "ST-F-019")!;
    expect([levee.causes, levee.outcome]).toEqual([["levees"], null]);
    expect(claimsAssociated("ST-F-015", "ST-F-019")).toBe(false);
  });
  it("on open:present with a levees question: (i) ST-F-020 is relevant; ST-F-015, tested on a3p4, is no longer associated (it shared only ST-F-029's flood-area outcome)", () => {
    // Plan 020, round 3, OX4-assoc (named edit; docs/completion/020-SM1.md): "associated" narrowed to a shared cause, or the
    // counterpart of a claim the student holds. Was: revisit ["ST-F-015"],
    // allowed ["ST-F-015", "ST-F-020"] and then ["ST-F-015"]: the claim the narrower rule now excludes.
    const es = E([citedAnswer("ST-F-015", "disagree"), written("Do levees help?", ["levees"])]);
    const pool = openProvePool(es, PRESENT, 99)!;
    expect(pool.revisit).toEqual([]);
    const allowed = (stanced: Record<string, boolean>) => floodCounterable(PRESENT).filter((x) => openProveAllows(pool, x, stanced[x] === true));
    expect(allowed({ "ST-F-015": true })).toEqual(["ST-F-020"]);
    expect(allowed({ "ST-F-015": true, "ST-F-020": true })).toEqual([]);
    // An untested claim with no relevance is never raised: ST-F-016 and ST-F-017 (time-period) under a levees question.
    expect(allowed({})).not.toContain("ST-F-016");
  });
  it("not associated: a tested claim and a current set with no shared cause (a shared outcome no longer counts)", () => {
    // A chips confirmation naming levees only: the association rule itself.
    // Plan 020, round 3, OX4-assoc (named edit; docs/completion/020-SM1.md): "associated" narrowed to a shared cause, or the
    // counterpart of a claim the student holds. Was: 015~029 true (flood-area).
    for (const y of ["ST-F-019", "ST-F-020", "ST-F-021", "ST-F-023", "ST-F-030", "ST-F-036"]) expect(claimsAssociated("ST-F-015", y), y).toBe(false);
    expect(claimsAssociated("ST-F-015", "ST-F-029")).toBe(false);
  });
  it("on open:present with a rain question: ST-F-015, tested on a3p4, is associated (a shared cause, time-period, with ST-F-028 and ST-F-031) and comes back despite its stance", () => {
    // Plan 020, round 3, OX4-assoc (named edit; docs/completion/020-SM1.md): "associated" narrowed to a shared cause, or the
    // counterpart of a claim the student holds. Title only: was "(a shared
    // outcome)"; the assertions are unchanged.
    const es = E([citedAnswer("ST-F-015", "disagree"), written("Does more rain make a bigger flood?", ["rain-amount"])]);
    const pool = openProvePool(es, PRESENT, 99)!;
    expect(pool.revisit).toEqual(["ST-F-015"]);
    expect(floodCounterable(PRESENT).filter((x) => openProveAllows(pool, x, x === "ST-F-015"))).toEqual(["ST-F-015"]);
  });
  it("the student's own claim attached to the question in force (FD1: time-period increase) makes ST-F-015 both current and tested", () => {
    const es = E([written("What do people do in a flood?"), think("claim-1", { variable: "time-period", outcome: "flooded-area", direction: "increase" }), attach("claim-1")]);
    const pool = openProvePool(es, PRESENT, 99)!;
    expect(pool.current).toEqual([...new Set([...claimsOfVariables(["time-period"]), "ST-F-014", "ST-F-015", "ST-F-016", "ST-F-027"])].sort());
    expect(pool.revisit).toEqual(["ST-F-014", "ST-F-015", "ST-F-016", "ST-F-027"]);
    expect(floodCounterable(PRESENT).filter((x) => openProveAllows(pool, x, true))).toEqual(["ST-F-015", "ST-F-016"]);
  });
  // Plan 020, round 3, OX4-assoc (new cases): each half of the narrowed rule, and a claim it now excludes.
  it("OX4-assoc (i) a shared cause: on open:past with a rain question, ST-F-010 (starting-water-level), tested on a2p1, comes back through ST-F-028 and ST-F-034", () => {
    const es = E([citedAnswer("ST-F-010", "disagree", "a2p1"), { ...written("Does more rain make a bigger flood?", ["rain-amount"]), rung: "open:past" }]);
    const pool = openProvePool(es, "open:past", 99)!;
    expect(pool.relevant).not.toContain("ST-F-010");
    expect(pool.revisit).toEqual(["ST-F-010"]);
    expect(openProveAllows(pool, "ST-F-010", true)).toBe(true);
  });
  it("OX4-assoc excluded: on open:past with a storm-length question, ST-F-010 (no shared cause; was associated through the flood-area outcome) is not raised", () => {
    const es = E([citedAnswer("ST-F-010", "disagree", "a2p1"), { ...written("Does a longer storm make a bigger flood?", ["storm-length"]), rung: "open:past" }]);
    const pool = openProvePool(es, "open:past", 99)!;
    expect(pool.current.some((y) => FLOOD_CLAIM_MAP.claims.find((c) => c.id === y)?.outcome === "flood-area")).toBe(true);
    expect(pool.revisit).toEqual([]);
    expect(openProveAllows(pool, "ST-F-010", true)).toBe(false);
  });
  it("OX4-assoc (ii) a counterpart of a claim the student holds: under a levees question, ST-F-016 comes back when the student agreed with ST-F-014", () => {
    const base = [citedAnswer("ST-F-016", "disagree"), written("Do levees help?", ["levees"])];
    const holds = openProvePool(E([citedAnswer("ST-F-014", "agree"), ...base]), PRESENT, 99)!;
    expect(heldClaims(E([citedAnswer("ST-F-014", "agree"), ...base]))).toEqual(["ST-F-014"]);
    expect(holds.held).toEqual(["ST-F-014"]);
    expect(holds.revisit).toEqual(["ST-F-016"]);
    expect(openProveAllows(holds, "ST-F-016", true)).toBe(true);
    // Not held: no answer to ST-F-014, a "wonder", or an agree later changed to disagree.
    const wonder = { rung: "a3p4", kind: "statement", statementId: "ST-F-014", posedSeq: 0, response: "wonder", evidence: [], prediction: { text: "x" }, assistance: "prompted-content", supportSeq: null };
    for (const pre of [[], [wonder], [citedAnswer("ST-F-014", "agree"), citedAnswer("ST-F-014", "disagree")]]) {
      const pool = openProvePool(E([...pre, ...base]), PRESENT, 99)!;
      expect(pool.held).toEqual([]);
      expect(pool.revisit).toEqual([]);
    }
  });
  it("OX4-assoc (ii) held through FD1: a claim of the student's own (time-period increase) holds ST-F-014 and ST-F-027 (\"same\"), not ST-F-015 or ST-F-016 (\"opposite\")", () => {
    const es = E([written("Do levees help?", ["levees"]), think("claim-1", { variable: "time-period", outcome: "flooded-area", direction: "increase" }), attach("claim-1", "subq-1")]);
    const pool = openProvePool(es, PRESENT, 99)!;
    expect(pool.held).toEqual(["ST-F-014", "ST-F-027"]);
    // Tested (FD1, same or opposite): 014, 015, 016, 027; none shares a cause with the levee claims; 016 is 014's counterpart.
    expect(pool.revisit).toEqual(["ST-F-016"]);
  });
  it("with no question and no claims: every counterable claim of the map with no stance (PW1's rule), nothing revisited", () => {
    const pool = openProvePool(E([citedAnswer("ST-F-015", "disagree")]), PRESENT, 99)!;
    expect(pool.relevant).toBeNull();
    expect(pool.revisit).toEqual([]);
    expect(floodCounterable(PRESENT).filter((x) => openProveAllows(pool, x, x === "ST-F-015"))).toEqual(["ST-F-009", "ST-F-016", "ST-F-017", "ST-F-020"]);
  });
  it("off the view pages there is no pool (PW1's rule exactly)", () => {
    expect(openProvePool(E([written("Do levees help?", ["levees"])]), "a4p5", 99)).toBeNull();
    expect(openProvePool([], "open", 99)).toBeNull();
  });
  it("hostEntries restamps only the host's view pages", () => {
    const es = E([{ rung: "open:past", kind: "rung", enteredRung: "open:past" }, { rung: "a2p1", kind: "rung", enteredRung: "a2p1" }, written("x")]);
    expect(hostEntries(es, "open").map((e) => [e.rung, e.kind === "rung" ? e.enteredRung : null])).toEqual([["open", "open"], ["a2p1", "a2p1"], ["open", null]]);
  });
});

// ---- FD1's fade on a view page --------------------------------------------------------------------------------------

describe("FD1's fade reads on the open page's view pages (by claim, not by page)", () => {
  it("a held starter covering the card's claim suppresses it on open:present as on any page", () => {
    const s = createFloodScheduler({}, { fade: floodFadeCovers });
    s.observe(rung(1, 0, PRESENT), [{ trigger: "page-entered", seq: 1, page: PRESENT, visit: 1 } as FloodTriggerFired], [], []);
    s.observe({ seq: 2, at: 1000, rung: PRESENT, kind: "thinking", box: "think", text: "x", claim: "claim-1", form: "claim", starter: { variable: "time-period", outcome: "flooded-area", direction: "increase" } } as unknown as EvidenceEntry, [], [], []);
    s.observe(evt(3, 10_000, PRESENT, "SimulationStarted"), [{ trigger: "run-started", seq: 3 } as FloodTriggerFired], [], []);
    const end = evt(4, 100_000, PRESENT, "SimulationEnded");
    s.observe(end, [{ trigger: "run-ended", seq: 4 } as FloodTriggerFired], [], [cardOf("ST-F-014", end, PRESENT)]);
    expect(show(s.deliver(end.at + Q))).toEqual(["R-card ST-F-014 suppressed: the student's own claim covers it"]);
  });
});

// ---- A Lab span on the open page (OX5's measurement; the coordinator's three questions) ----------------------------

describe("companionSpans: on the open page a Lab span is read as a run (best guesses (1) and (2); (3) unchanged)", () => {
  const lab = (seq: number, at: number, name: string): EvidenceEntry => ({ seq, at, rung: PRESENT, kind: "student-event", name, data: {}, actor: "student", frame: "lab" }) as unknown as EvidenceEntry;
  function scene(companionSpans: boolean) {
    const s = createFloodScheduler({}, companionSpans ? { companionSpans: true } : {});
    s.observe(rung(1, 0, PRESENT), [{ trigger: "page-entered", seq: 1, page: PRESENT, visit: 1 } as FloodTriggerFired], [], []);
    s.observe(evt(2, 10_000, PRESENT, "SimulationStarted"), [{ trigger: "run-started", seq: 2 } as FloodTriggerFired], [], []);
    const end = evt(3, 100_000, PRESENT, "SimulationEnded");
    s.observe(end, [{ trigger: "run-ended", seq: 3 } as FloodTriggerFired], [], [cardOf("ST-F-026", end, PRESENT)]);
    const r1 = show(s.deliver(end.at + Q));
    // A Lab span opens: a new budget; a card raised now waits for its close.
    s.observe(lab(4, 130_000, "StartedModel"), [], [], []);
    const late = evt(5, 131_000, PRESENT, "SidePanelTabChanged");
    s.observe(late, [], [], [cardOf("ST-F-014", late, PRESENT)]);
    const during = s.nextDue();
    s.observe(lab(6, 200_000, "ReloadedModel"), [], [], []);
    const due = s.nextDue();
    const r2 = due === null ? [] : show(s.deliver(due));
    return { r1, during, due, r2 };
  }
  it("with the option: no card while the span is open; due a quiet interval after its close; the span's own budget", () => {
    expect(scene(true)).toEqual({ r1: ["R-card ST-F-026 delivered"], during: null, due: 220_000, r2: ["R-card ST-F-014 delivered"] });
  });
  it("without it (every other page, and before OX4): the card falls due during the span and the run's budget is spent", () => {
    const off = scene(false);
    expect(off.during).toBe(151_000);
    expect(off.r2).toEqual(["R-card ST-F-014 suppressed: budget: one card already this run"]);
  });
});
