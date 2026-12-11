// Plan 020, unit WF5 (docs/completion/020-WF5.md): the wildfire engine's per-card reading of claim cards, the engine
// option `claimReading: "cards"` (switch `cards=1`, features/cards-switch.ts). The governing text is plan 020's last
// section, "The owner approves building WF4's recommended package (2026-12-11, verbatim)": the owner, "Please do, yes."
// to the review sheet docs/pedagogy/review/wildfire-engine-claim-cards-2026-12-11.md's best guesses WE-1 B, WE-2 B,
// WE-3 B, WE-5 B and WE-6 B (WE-4 waits for starter words).
//
// Each of unit WF4's scenarios (docs/completion/020-WF4-data/wf4-demo.test.ts; built here by engine/wf5.testkit.ts) is
// read by the engine's REAL folds (deriveFacts, deriveState, the causal rows) with the switch ON, asserting the NEW
// conclusion, and with it OFF, asserting the OLD one (what 020-WF3 pinned in engine/wf3.test.ts, which passes unedited).
// The rows' words are never changed: every affirmation and question is the same string either way.
import { describe, expect, it } from "vitest";
import type { EvidenceEntry, LearnerState } from "@hazbot/contracts";
import { FIXTURES, Session, SPARK_A, SPARK_B, STATE_FIXTURES } from "../../../../fixtures/wildfire-model/engine/generate";
import { planClaimEdit, planNewClaim, planStillInvestigating } from "../evidence/claims";
import { deriveFacts } from "./facts/index";
import { candidates, policySignals, whyNot, WILDFIRE_STATEMENT_POLICY, type Decision } from "./policy/causal";
import { WORDS } from "./policy/words";
import { deriveState } from "./state/index";
import { createEngine } from "./index";
import { explainAt } from "../features/inspector/model";
import { acrossRunWordsFor } from "../features/engine-words";
import { A2P3, A2P4, add, CONTROL, FIRST_AFTER, M1, M2A, M2B, M2B_VARIANT, M4, M5, M6, upTo, windRuns, type Scenario } from "./wf5.testkit";

type Reading = "page" | "cards";
const SEARCH = "?page=a2p4&engine=causal&notebook=1";

function read(entries: readonly EvidenceEntry[], page: string, reading: Reading) {
  const facts = deriveFacts(entries, page);
  const opts = reading === "cards" ? ({ claimReading: "cards" } as const) : undefined;
  const state = opts
    ? deriveState(entries, facts, page, WILDFIRE_STATEMENT_POLICY.statements, WILDFIRE_STATEMENT_POLICY.nodes, opts)
    : deriveState(entries, facts, page, WILDFIRE_STATEMENT_POLICY.statements, WILDFIRE_STATEMENT_POLICY.nodes);
  const ctx = { now: entries.at(-1)!.at, signals: policySignals(entries, page), acrossRunWords: acrossRunWordsFor(SEARCH) };
  const decisions = candidates(facts, state, ctx);
  return { facts, state, decisions, why5: whyNot(5, facts, state, ctx), why7: whyNot(7, facts, state, ctx) };
}
const at = (sc: Scenario, label: string, reading: Reading) => read(upTo(sc, label), sc.page, reading);
type Short = [row: number, intent: string, triggerSeq: number];
const short = (ds: readonly Decision[]): Short[] => ds.map((d) => [d.row, d.intent, d.triggerSeq]);
const arguing = (s: LearnerState) => s.process.phases.arguing.map((o) => o.fact);
const factSeqs = (s: LearnerState, fact: string) => Object.values(s.process.phases).flat().find((o) => o.fact === fact)?.seqs ?? [];
const gaps = (s: LearnerState) => s.process.investigation?.gaps.map((g) => g.gap) ?? [];
const seqOf = (sc: Scenario, label: string) => upTo(sc, label).at(-1)!.seq;
// The fair run's end (run 2 on a2p4).
const fairEnd = (r: ReturnType<typeof read>) => r.facts.runs.find((x) => x.fairTest.fair === true)!.endedSeq;
const ROW5 = (r: ReturnType<typeof read>): Short => [5, "notice", fairEnd(r)];

describe("WF5 WE-1 (M1): a brand-new card after the run is not a return to the card that stood before it", () => {
  const sc = M1();
  it("switch ON: row 5 keeps asking after the second card; no affirmation, no revision; editing the first card is the return", () => {
    const runs = at(sc, "runs", "cards");
    expect(short(runs.decisions)).toEqual([ROW5(runs)]);
    const second = at(sc, "second card", "cards");
    expect(short(second.decisions)).toEqual([ROW5(second)]);
    expect(second.why7).toMatch(/^no card that stood before run 2 ended was edited, made a claim, or given run 2 after it$/);
    expect(arguing(second.state)).toEqual(["claim-stated"]);
    expect(gaps(second.state)).toContain("claim-not-revisited");
    const edited = at(sc, "first card edited", "cards");
    expect(short(edited.decisions)).toEqual([[7, "affirm", seqOf(sc, "first card edited")]]);
    expect(arguing(edited.state)).toEqual(["claim-stated", "claim-revised-after-run"]);
    expect(gaps(edited.state)).not.toContain("claim-not-revisited");
  });
  it("switch OFF (as WF3/WF4 found): the second card is the claim written after the run; row 7 affirms; noted as a revision", () => {
    const second = at(sc, "second card", "page");
    expect(short(second.decisions)).toEqual([[7, "affirm", seqOf(sc, "second card")]]);
    expect(arguing(second.state)).toContain("claim-revised-after-run");
    expect(second.state.claim!.history.map((v) => v.version)).toEqual([1, 1]);
    expect(second.state.cards).toBeUndefined();
  });
});

describe("WF5 WE-3 (M1): a revision is the same card with changed words after new evidence; a new card never is", () => {
  const sc = M1();
  it("switch ON: the second card adds only claim-stated; the edit of the first is the revision, with the run ends between", () => {
    const second = at(sc, "second card", "cards");
    expect(factSeqs(second.state, "claim-revised-after-run")).toEqual([]);
    expect(factSeqs(second.state, "claim-stated")).toEqual([3, seqOf(sc, "second card")]);
    const edited = at(sc, "first card edited", "cards");
    const edit = seqOf(sc, "first card edited");
    const ends = edited.facts.runs.map((r) => r.endedSeq);
    expect(factSeqs(edited.state, "claim-revised-after-run")).toEqual([...ends, edit]);
    expect(edited.state.cards!.moves.map((m) => [m.claim, m.kind, m.descriptor])).toEqual([
      ["claim-1", "new-card", null],
      ["claim-2", "new-card", null],
      ["claim-1", "edit", "revised-a-claim-after-new-evidence"],
    ]);
  });
  it("switch OFF: the second card (version 1 of another card) is noted as a revision", () => {
    expect(factSeqs(at(sc, "second card", "page").state, "claim-revised-after-run")).toContain(seqOf(sc, "second card"));
  });
});

describe("WF5 WE-2b (M2a): Still investigating stops row 5, gets no affirmation, and does not quiet the page", () => {
  const sc = M2A();
  it("switch ON: no row fires after the press (no affirmation, so no hold-back); not a revision; row 7 can affirm a later return", () => {
    const before = at(sc, "runs", "cards");
    expect(short(before.decisions)).toEqual([ROW5(before)]);
    const r = at(sc, "still investigating", "cards");
    expect(short(r.decisions)).toEqual([]);
    expect(r.why5).toMatch(/^a card that stood before run 2 ended was looked at again after it \(seq \d+\)$/);
    expect(r.why7).not.toBeNull();
    expect(arguing(r.state)).toEqual(["claim-stated"]);
    expect(gaps(r.state)).not.toContain("claim-not-revisited");
    // The page is not held: a later edit of the card is a return, and row 7 affirms it with the approved words.
    const s = new Session("wf5-m2a-then-edit", A2P4);
    add(s, planNewClaim(s.entries(), { text: "Wind makes the fire bigger.", evidence: [] }));
    windRuns(s);
    add(s, planStillInvestigating(s.entries(), "claim-1"));
    const edit = add(s, planClaimEdit(s.entries(), "claim-1", { text: "Wind makes the fire bigger, I think.", evidence: [] }));
    const later = read(s.entries(), A2P4, "cards");
    expect(short(later.decisions)).toEqual([[7, "affirm", edit.seq]]);
    expect(later.decisions[0]!.words).toEqual({ tell: WORDS.row7.affirm });
  });
  it("switch OFF: the press is the claim written after the run; row 7 affirms (and would hold the page); noted as a revision", () => {
    const r = at(sc, "still investigating", "page");
    expect(short(r.decisions)).toEqual([[7, "affirm", seqOf(sc, "still investigating")]]);
    expect(r.decisions[0]!.followUp).toBe("holdBack for the rest of the page");
    expect(arguing(r.state)).toContain("claim-revised-after-run");
  });
});

describe("WF5 WE-2a and WE-5 (M2b): attaching the fair run is a return; Make this a Claim is a return and not a revision", () => {
  const sc = M2B();
  it("switch ON: attaching run 2 to the card answers row 5 and row 7 affirms; the run is cited; the press is not a revision", () => {
    const attached = at(sc, "fair run attached", "cards");
    const attachSeq = seqOf(sc, "fair run attached");
    expect(short(attached.decisions)).toEqual([[7, "affirm", attachSeq]]);
    expect(factSeqs(attached.state, "run-cited")).toEqual([fairEnd(attached), attachSeq]);
    const pressed = at(sc, "make this a claim", "cards");
    expect(short(pressed.decisions)).toEqual([[7, "affirm", seqOf(sc, "make this a claim")]]);
    expect(arguing(pressed.state)).not.toContain("claim-revised-after-run");
    expect(pressed.state.cards!.moves.at(-1)).toMatchObject({ kind: "make-claim", descriptor: "made-a-claim-after-investigating" });
  });
  it("switch OFF: attaching changes nothing (row 5 still asks); the press affirms and is noted as a revision; nothing cited", () => {
    const attached = at(sc, "fair run attached", "page");
    expect(short(attached.decisions)).toEqual([ROW5(attached)]);
    const pressed = at(sc, "make this a claim", "page");
    expect(short(pressed.decisions)).toEqual([[7, "affirm", seqOf(sc, "make this a claim")]]);
    expect(arguing(pressed.state)).toContain("claim-revised-after-run");
    expect(factSeqs(pressed.state, "run-cited")).toEqual([]);
  });
});

describe("WF5 WE-5's exact rule (M2b variant): only the run the row is about counts; Make this a Claim still affirms (option C rejected)", () => {
  const sc = M2B_VARIANT();
  it("switch ON: attaching run 1 (not the fair test) is cited but does not answer row 5 for run 2; the press then affirms", () => {
    const attached = at(sc, "run 1 attached", "cards");
    expect(short(attached.decisions)).toEqual([ROW5(attached)]);
    const run1End = attached.facts.runs[0]!.endedSeq;
    expect(factSeqs(attached.state, "run-cited")).toEqual([run1End, seqOf(sc, "run 1 attached")]);
    const pressed = at(sc, "make this a claim", "cards");
    expect(short(pressed.decisions)).toEqual([[7, "affirm", seqOf(sc, "make this a claim")]]);
    expect(arguing(pressed.state)).not.toContain("claim-revised-after-run");
  });
  it("switch OFF: the same affirmation after the press", () => {
    expect(short(at(sc, "make this a claim", "page").decisions)).toEqual([[7, "affirm", seqOf(sc, "make this a claim")]]);
  });
});

describe("WF5 WE-5 (M5): an I claim card with the fair run attached is no longer a dead end", () => {
  const sc = M5();
  it("switch ON: row 5 is answered and row 7 affirms the attachment", () => {
    const r = at(sc, "fair run attached", "cards");
    expect(short(r.decisions)).toEqual([[7, "affirm", seqOf(sc, "fair run attached")]]);
    expect(r.why5).not.toBeNull();
  });
  it("switch OFF: row 5 keeps asking; row 7 silent", () => {
    const r = at(sc, "fair run attached", "page");
    expect(short(r.decisions)).toEqual([ROW5(r)]);
    expect(r.why7).toBe("the claim was not written or kept after run 2 ended");
  });
});

describe("WF5 WE-4 is NOT built (M4): a free-text slope card still gets row 5 after the wind runs, either way", () => {
  const sc = M4();
  it("switch ON and OFF: row 5 asks", () => {
    for (const reading of ["cards", "page"] as const) {
      const r = at(sc, "runs", reading);
      expect(short(r.decisions)).toEqual([ROW5(r)]);
    }
  });
});

describe("WF5 WE-6 (M6): a card first written on another page of the activity is not this page's claim", () => {
  const sc = M6();
  it("switch ON: Make this a Claim on the a2p3 card, pressed on a2p4, is read by no a2p4 row; the page has no claim", () => {
    const r = at(sc, "make this a claim on the a2p3 card", "cards");
    expect(short(r.decisions)).toEqual([]);
    expect(r.state.claim).toBeNull();
    expect(r.state.cards).toEqual({ cards: [], moves: [], byRun: r.facts.runs.map((x) => ({ run: x.run, lookedAgain: null, returned: null })) });
    expect(r.why7).toBe("no claim yet (no card first written on this page)");
    expect(gaps(r.state)).toContain("claim-not-stated");
  });
  it("switch OFF: a2p4 reads it as its claim; row 7 affirms the wind page for a drought idea", () => {
    const r = at(sc, "make this a claim on the a2p3 card", "page");
    expect(short(r.decisions)).toEqual([[7, "affirm", seqOf(sc, "make this a claim on the a2p3 card")]]);
  });
  it("switch ON: row 1 asks for a prediction on a2p4 even after the a2p3 card was edited there (OFF: silent)", () => {
    const s = new Session("wf5-m6-row1", A2P3);
    add(s, planNewClaim(s.entries(), { text: "Drier land burns more.", evidence: [] }));
    s.record.setRung(A2P4);
    add(s, planClaimEdit(s.entries(), "claim-1", { text: "Drier land burns much more.", evidence: [] }));
    s.sparks([SPARK_A, SPARK_B]);
    const on = read(s.entries(), A2P4, "cards");
    expect(short(on.decisions).map(([row, intent]) => [row, intent])).toEqual([[1, "predict"]]);
    expect(on.decisions[0]!.words).toEqual({ ask: WORDS.row1.ask });
    expect(short(read(s.entries(), A2P4, "page").decisions)).toEqual([]);
  });
});

describe("WF5: what does not change", () => {
  it("the control (a typo made and fixed after the runs) affirms either way; the first fix is the revision", () => {
    const sc = CONTROL();
    for (const reading of ["cards", "page"] as const) {
      const r = at(sc, "typo made and fixed", reading);
      expect(short(r.decisions)).toEqual([[7, "affirm", seqOf(sc, "typo made and fixed")]]);
      expect(arguing(r.state)).toContain("claim-revised-after-run");
    }
  });
  it("one idea: no card before the runs, the first card after them is affirmed either way (WE-1 B)", () => {
    const sc = FIRST_AFTER();
    for (const reading of ["cards", "page"] as const) {
      expect(short(at(sc, "first card after the runs", reading).decisions)).toEqual([[7, "affirm", seqOf(sc, "first card after the runs")]]);
    }
  });
  it("no cards at all, and old thinking entries with no claim id: every engine fixture reads identically with the switch on, at every entry", () => {
    const all = { ...FIXTURES, ...STATE_FIXTURES };
    let compared = 0;
    for (const [name, make] of Object.entries(all)) {
      const entries = make();
      const pages = [...new Set(entries.map((e) => e.rung).filter((r): r is string => r !== null))];
      for (const page of pages) {
        for (let n = 1; n <= entries.length; n++) {
          const slice = entries.slice(0, n);
          expect(JSON.stringify(read(slice, page, "cards")), `${name} ${page} after entry ${n}`).toBe(JSON.stringify(read(slice, page, "page")));
          compared++;
        }
      }
    }
    expect(compared).toBeGreaterThan(100);
  });
  // Plan 020, "The owner approves row 5's runs wording on a2p4 (2026-12-11, verbatim)" (unit WF6, named edit; was
  // { ask: WORDS.row5.ask } in the two row-5 lines): M1 is on a2p4, where the page's own words (acrossRunWordsFor) now give
  // the approved run sentence W-EN-W-row5-ask-a2p4, so row 5 asks it, with the switch on and off alike.
  it("the rows' approved words are the same strings either way", () => {
    const words = (ds: readonly Decision[]) => ds.map((d) => d.words);
    const sc = M1();
    const runAsk = "Look at how each run burned. Does this change what you think?";
    expect(words(at(sc, "runs", "cards").decisions)).toEqual([{ ask: runAsk }]);
    expect(words(at(sc, "runs", "page").decisions)).toEqual([{ ask: runAsk }]);
    expect(words(at(sc, "first card edited", "cards").decisions)).toEqual([{ tell: WORDS.row7.affirm }]);
    expect(words(at(sc, "second card", "page").decisions)).toEqual([{ tell: WORDS.row7.affirm }]);
    expect(WORDS.row5.ask).toBe("Look at how each zone burned. Does this change what you think?");
    expect(WORDS.row7.affirm).toBe("You changed one thing, checked the graph, and came back to your idea. That is how scientists work.");
  });
});

describe("WF5: the option reaches the assembled engine and the inspector", () => {
  const sc = M1();
  const record = (entries: readonly EvidenceEntry[]) => ({ entries: () => entries, append: () => { throw new Error("read only"); }, subscribe: () => () => {} });
  const engineOver = (entries: readonly EvidenceEntry[], claimReading?: "cards") =>
    createEngine({
      record: record(entries) as never,
      dispatch: () => { throw new Error("no dispatch"); },
      now: () => entries.at(-1)!.at,
      schedule: () => () => {},
      ui: { showQuestion() {}, hideQuestion() {}, showSentence() {}, hideSentence() {} },
      ...(claimReading ? { claimReading } : {}),
    });
  it("createEngine({ claimReading: \"cards\" }) decides row 5 after the second card; without the option, row 7", () => {
    const entries = upTo(sc, "second card");
    expect(engineOver(entries, "cards").decisions().map((d) => d.row)).toEqual([5]);
    expect(engineOver(entries).decisions().map((d) => d.row)).toEqual([7]);
    expect(engineOver(entries, "cards").state()!.cards).toBeDefined();
    expect(engineOver(entries).state()!.cards).toBeUndefined();
  });
  it("the inspector's policy explanation reads the same option", () => {
    const entries = upTo(sc, "second card");
    const now = entries.at(-1)!.at;
    const fires = (x: ReturnType<typeof explainAt>) => x.explanation.rows.filter((r) => r.status !== "not-applicable").map((r) => r.row);
    expect(fires(explainAt(entries, now, null, undefined, "cards"))).toEqual([5]);
    expect(fires(explainAt(entries, now, null))).toEqual([7]);
  });
});
