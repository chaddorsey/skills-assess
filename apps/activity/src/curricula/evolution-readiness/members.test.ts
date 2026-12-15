// @vitest-environment jsdom
// Plan 023, unit EC8: the common features read this curriculum's five word members (K5 wording, K6 starters, K7
// glosses, K16 questions, K17 context) as they read flood's, and show their words only with drafts=1 (every row is a
// draft, plan 023 D3). The simulation's adapter does not name the curriculum until EC9 (D14), so the features are
// driven here with the curriculum object itself.
//
// Two gaps in shared code are MEASURED here, not closed (docs/completion/023-EC8.md, "For the orchestrator"); see the
// tests named GAP 1 (the evidence record refuses a question-set entry whose activity is i<n>) and GAP 2
// (features/question.ts does not read the curriculum's `drafts`).
//
// Plan 023, unit EC9 (BG39, BG40): both gaps are closed in this plan's own index.ts, and the tests named GAP 1 and
// GAP 2 are flipped (each says what it was). The questions member is decided once, when index.ts loads, from the
// page's address (present only with drafts=1; always in Node). This file runs in jsdom, so the address is set to
// carry drafts=1 BEFORE the modules load (vi.hoisted), and the GAP 2 test loads index.ts again under other addresses.
// The capability pins do not move with this: the capability table has no row that reads `questions`
// (curricula/capabilities.ts FEATURES), so capabilities.test.ts (Node) pins them unchanged.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ER_STUDENT_ACTS, EVO_QUESTIONS, ER_OPEN_PAGE_IDS, ER_PAGE_TABLE, type EvidenceEntry } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRecord, type EvidenceRecord } from "../../evidence/record";
import type { EvidenceStore } from "../../evidence/store";
import { resolveDeck, slideCount, stepperWords } from "../../features/context";
import { glossesDue, glossesReadFacts, type GlossSpec } from "../../features/glosses";
import { mountQuestion, placeOf } from "../../features/question";
import { draftMembersRefusal, scaffoldWording, scaffoldWordingVariant, unfinishedRunLabel } from "../../features/scaffold-words";
import { starterOffer, starterSentence } from "../../features/words-box";
import { ER_STARTER_VOCABULARY } from "../../sims/evolution-readiness/starter-vocabulary";
import { curriculumParts } from "../parts";
import { erAttachedAdapter } from "./attached";
import { erCurriculum } from "./index"; // Plan 028 AP: ER_QUESTIONS_SHOWN removed (BG40 is gone)

// Plan 023, unit EC9 (BG40): the address the modules load under (see the header). Runs before the imports above.
vi.hoisted(() => window.history.replaceState(null, "", "/?question=1&context=1&starters=1&glosses=1&drafts=1"));

const DRAFTS = "?question=1&context=1&starters=1&glosses=1&drafts=1";
const NO_DRAFTS = "?question=1&context=1&starters=1&glosses=1";

let root: HTMLElement;
const store = (): EvidenceStore => ({ persisted: true, load: () => [], append: () => undefined });
const newRecord = (page: string): EvidenceRecord => {
  let clock = 1_000;
  const r = createRecord({ store: store(), now: () => (clock += 1000), sessionId: "ec8" });
  r.setRung(page);
  return r;
};
const q = (id: string): HTMLElement | null => document.querySelector(`[data-testid="${id}"]`);
const sets = (r: EvidenceRecord): EvidenceEntry[] => r.entries().filter((e) => e.kind === "question-set");

beforeEach(() => {
  root = document.createElement("div");
  root.className = "surface";
  document.body.append(root);
});
afterEach(() => {
  document.body.innerHTML = "";
  document.head.innerHTML = "";
});

describe("the members' shape", () => {
  it("curriculumParts accepts the curriculum with its five word members, alone and on the attached adapter", () => {
    expect(() => curriculumParts(erCurriculum)).not.toThrow();
    const parts = curriculumParts(erCurriculum, erAttachedAdapter)!;
    expect(parts.questions!.rows).toHaveLength(10); // plan 028 SQ (was 4): the ten real questions
    expect(parts.context!.decks).toHaveLength(10); // plan 028 SQ (was 5): one deck per real activity
    // Plan 025, unit RP6 (was `toHaveLength(2)`): the five W16-* draft rows of a saved run's card and titles (BG1, BG2)
    // follow the two W15-* rows.
    // Plan 025, unit RP7 (was `toHaveLength(7)`): + W16-stopped-no-time, the stop-point label with no time.
    // Plan 026, unit S2 (was 8): W16-film-time, the film's position words.
    // Plan 028, unit RC (named edit; was `toHaveLength(9)`): + 53 draft rows of the resource cards and note (W5-evo-*,
    // W6-evo-*), read by ./resources.ts.
    // Plan 028, unit SI (was 9 on its branch): + the eleven W17-* draft rows, the nudges' words. Unit INT2 (merge of
    // RC and SI; was 62 after RC, 20 after SI): 9 + 53 + 11 = 73.
    expect(parts.wording).toHaveLength(73);
    expect(parts.wording!.filter((r) => !/^W[56]-evo-/.test(r.id) && !/^W17-/.test(r.id))).toHaveLength(9);
  });
  // Plan 028, unit AP (named edit; was: all five word members refused without drafts=1): `starters` and `questions`
  // left `drafts` (every row approved by the owner, docs/completion/EVO-OWNER-ANSWERS-2026-12-10.md); `wording`,
  // `glosses` and `context` hold rows the owner has not seen and are still refused.
  // Plan 028, unit AP2 (named edit; was: wording, glosses and context refused without drafts=1): round 2 approved every
  // row they show (one draft alt row aside, which features/context.ts leaves out), so no word member is refused.
  it("no word member is refused by draftMembersRefusal, with or without drafts=1", () => {
    for (const m of ["wording", "glosses", "context", "starters", "questions"] as const) {
      expect(draftMembersRefusal(erCurriculum, [m], NO_DRAFTS, `${m}=1`)).toBeNull();
      expect(draftMembersRefusal(erCurriculum, [m], DRAFTS, `${m}=1`)).toBeNull();
    }
  });
});

describe("K16 questions: the question feature", () => {
  // Plan 028, unit SQ (docs/completion/028-SQ.md; was "every page of an investigation has that investigation's question",
  // keyed by `r.investigation`, i1 … i4): every non-open page has its REAL activity's question, keyed a<n>.
  it("every non-open page has its real activity's question (a<n>); the open pages have none fixed", () => {
    for (const r of ER_PAGE_TABLE) {
      const place = placeOf(erCurriculum, r.id);
      const a = `a${r.sourceActivity}`;
      if (r.open) expect(place).toEqual({ kind: "open" });
      else expect(place).toEqual({ kind: "activity", activity: a, id: `CQ-E-${a}`, text: EVO_QUESTIONS.find((x) => x.activity === a)!.text });
    }
    expect(erCurriculum.questions!.open).toEqual([...ER_OPEN_PAGE_IDS]);
  });
  // GAP 1 (measured, not closed; docs/completion/023-EC8.md "For the orchestrator"). The evidence record accepts a
  // `question-set` entry only when its activity is a<n> (apps/activity/src/evidence/question.ts, ACTIVITY; shared code
  // outside plan 023 section 7). Plan 023 section 2.1 makes the investigation the question feature's "activity", with
  // ids i1 to i4, so on every page of an investigation the feature throws when it records the page's question, and
  // puts nothing on the page. When the record accepts i<n>, these expectations become: the band shows the question
  // and one entry is recorded.
  // Plan 023, unit EC9 (BG39, GAP 1 flipped; was "GAP 1: on a page of an investigation the record refuses the
  // question's entry (activity i<n>), so nothing is shown", which expected, with and without drafts=1, a throw
  // /question-set entry refused: activity is not a<n>/, no band and no entry): the member keys i4 as a104.
  // Plan 028, unit QK (DEC-bg39; was "... one entry (activity a104) is recorded"): evidence/question.ts accepts i1 … i4,
  // so the entry names the investigation itself.
  // Plan 028, unit SQ (was "(activity i4)", the investigation): a4p3's real activity is a4.
  // Plan 028, unit AP (was: with drafts=1, and `expect(ER_QUESTIONS_SHOWN).toBe(true)`): the question is approved and
  // BG40 is gone, so the band shows it without drafts=1.
  it("GAP 1 closed: on a page with a fixed question, without drafts=1, the band shows the question and one entry (activity a4) is recorded", () => {
    const record = newRecord("a4p3");
    mountQuestion({ root, curriculum: erCurriculum, record, page: "a4p3", search: NO_DRAFTS, debug: {} });
    expect(q("central-question")!.dataset.kind).toBe("activity");
    expect(q("cq-text")!.textContent).toContain(EVO_QUESTIONS.find((x) => x.activity === "a4")!.text);
    expect(sets(record)).toHaveLength(1);
    expect(sets(record)[0]).toMatchObject({ activity: "a4" });
  });
  // Plan 028, unit SQ (was "the four questions", on a10p5, which now has activity 10's fixed question): a10p9.
  // Plan 028, unit AP (named edit; was "with drafts=1, an open page shows the draft controls, marked": "Save [draft]",
  // data-wording "draft", the link and chips marked [draft]): the W-CQ-* rows are approved, so the controls show
  // unmarked, with or without drafts=1.
  it("with drafts=1, an open page shows the approved controls, unmarked, and the ten questions to choose from", () => {
    const record = newRecord("a10p9");
    mountQuestion({ root, curriculum: erCurriculum, record, page: "a10p9", search: DRAFTS, debug: {} });
    expect(q("central-question")!.dataset.kind).toBe("open");
    const input = q("cq-input") as HTMLInputElement;
    expect(input.placeholder).toBe("What do you want to find out?");
    expect(q("cq-save")!.textContent).toBe("Save");
    expect(q("cq-save")!.dataset.wording).toBeUndefined();
    expect(q("cq-choose-link")!.textContent).toBe("Not sure? Pick a question to work on");
    expect([...document.querySelectorAll('[data-testid="cq-choice"]')].map((b) => b.textContent)).toEqual(EVO_QUESTIONS.map((r) => r.text));
    // The chips: one per variable of the keyword table, in the starter vocabulary's order, each approved.
    const chips = [...document.querySelectorAll<HTMLElement>('[data-testid="cq-var"]')];
    expect(chips.map((b) => b.dataset.variable)).toEqual(ER_STARTER_VOCABULARY.variables.map((v) => v.id));
    expect(chips.every((b) => b.dataset.wording === undefined)).toBe(true);
    expect(chips[4]!.textContent).toBe("which kind I take away");
  });
  // Plan 028, unit AP (named edit; was "without drafts=1, an open page shows none of the controls' words: no prompt, no
  // Save, no link, no chips"): the controls and the questions are approved, so without drafts=1 they all show.
  it("without drafts=1, an open page shows the controls' words and the ten questions", () => {
    const record = newRecord("a10p9");
    mountQuestion({ root, curriculum: erCurriculum, record, page: "a10p9", search: NO_DRAFTS, debug: {} });
    expect((q("cq-input") as HTMLInputElement).placeholder).toBe("What do you want to find out?");
    expect(q("cq-save")!.textContent).toBe("Save");
    expect(q("cq-choose-link")!.textContent).toBe("Not sure? Pick a question to work on");
    expect(document.querySelectorAll('[data-testid="cq-var"]')).toHaveLength(12);
    expect(document.body.textContent).not.toMatch(/\[draft\]/);
  });
  it("with drafts=1, a written question on an open page is recorded and its chips start pressed from the keyword table", () => {
    // Plan 028, unit AP (was a10p8, ordered since AP): the open page a10p9.
    const record = newRecord("a10p9");
    const view = mountQuestion({ root, curriculum: erCurriculum, record, page: "a10p9", search: DRAFTS, debug: {} })!;
    expect(view.write("What happens to the rabbits if I take away the foxes?")).toBe(true);
    expect(sets(record)).toHaveLength(1);
    expect(view.status().chips).toEqual(["rabbits", "foxes", "removed"]);
    expect(view.confirmVariables()).toBe(true);
    expect(sets(record).at(-1)).toMatchObject({ source: "written", variables: ["rabbits", "foxes", "removed"] });
  });
  // Plan 023, unit EC9 (BG39, GAP 1 flipped; was "GAP 1 again: choosing one of the four questions on an open page is
  // refused by the record (activity i<n>)", expecting `view.choose("i2")` to throw and no entry).
  // Plan 028, unit QK (DEC-bg39; was "(activity a102)", `view.choose("a102")`): keyed by the investigation, i2.
  // Plan 028, unit SQ (was "(activity i2)" on a10p5): the real activity key a2, on the open page a10p9.
  it("GAP 1 closed again: choosing one of the ten questions on an open page is recorded (activity a2)", () => {
    const record = newRecord("a10p9");
    const view = mountQuestion({ root, curriculum: erCurriculum, record, page: "a10p9", search: DRAFTS, debug: {} })!;
    expect(view.choose("a2")).toBe(true);
    expect(sets(record)).toHaveLength(1);
    expect(sets(record)[0]).toMatchObject({ source: "chosen", activity: "a2" });
  });
  // GAP 2 (read from the source, not closed). features/question.ts never reads the curriculum's `drafts`: once GAP 1
  // is closed, a PROPOSED question's words would show on its pages without drafts=1, though `questions` is in
  // `drafts`. Nothing reaches a student today: the simulation's adapter names no curriculum until EC9 (index.test.ts:
  // curriculumOf("evolution-readiness") is null), and GAP 1 stops the band. EC9 must not attach the curriculum with
  // both open. When the feature refuses a curriculum whose `drafts` lists `questions`, the last line here flips.
  // Plan 023, unit EC9 (BG40, GAP 2 flipped; was "GAP 2: the question feature does not read `drafts`, though
  // `questions` is proposed", whose two lines are kept: the shared feature still does not read `drafts`). The guard is
  // this plan's own index.ts: loaded under an address without drafts=1 the curriculum has no questions member, so
  // question=1 shows no question's words; with both, it does.
  // Plan 028, unit AP (named edit; was "GAP 2 closed: with question=1 and no drafts=1, no question text is in the
  // document": the member absent without drafts=1, BG40). The questions are approved and BG40 is removed (the owner's
  // DEC-drafts-guards yes): loaded under an address without drafts=1 the curriculum HAS its questions member, and the
  // band shows the question. The shared feature still reads no `drafts` (the two lines kept).
  it("BG40 removed: with question=1 and no drafts=1, the questions member is present and the band shows the question", async () => {
    expect(draftMembersRefusal(erCurriculum, ["questions"], NO_DRAFTS, "question=1")).toBeNull();
    const source = readFileSync(resolve(process.cwd(), "src/features/question.ts"), "utf8");
    expect(source).not.toMatch(/draftMembersRefusal|draftsOn|\.drafts\b/);
    const load = async (search: string) => {
      window.history.replaceState(null, "", `/${search}`);
      vi.resetModules();
      return (await import("./index")).erCurriculum;
    };
    try {
      const bare = await load(NO_DRAFTS);
      expect(bare.questions).toBeDefined();
      mountQuestion({ root, curriculum: bare, record: newRecord("a4p3"), page: "a4p3", search: NO_DRAFTS, debug: {} });
      expect(document.body.textContent).toContain(EVO_QUESTIONS.find((x) => x.activity === "a4")!.text);
      document.body.innerHTML = "";
      document.body.append(root);
      root.innerHTML = "";
      const full = await load(DRAFTS);
      expect(full.questions).toBeDefined();
      mountQuestion({ root, curriculum: full, record: newRecord("a4p3"), page: "a4p3", search: DRAFTS, debug: {} });
      expect(document.body.textContent).toContain(EVO_QUESTIONS.find((x) => x.activity === "a4")!.text);
    } finally {
      window.history.replaceState(null, "", `/${DRAFTS}`);
    }
  });
});

describe("K6 starters: the sentence starter's offer", () => {
  // Plan 028, unit AP (named edit; was "null without drafts=1 (every row is a draft) ... marked draft"): every W-ST row
  // is approved, so the offer is there without drafts=1, unmarked; W-ST-outcome-trait-mix reads the owner's edit.
  it("without drafts=1 the offer is there (every row approved), the vocabulary's choices in fourth-grade words, not marked draft", () => {
    expect(starterOffer(ER_STARTER_VOCABULARY, erCurriculum.starters as never, NO_DRAFTS)).not.toBeNull();
    const o = starterOffer(ER_STARTER_VOCABULARY, erCurriculum.starters as never, DRAFTS)!;
    expect(o.draft).toBe(false);
    expect(o.outcomes.map((c) => c.text)).toContain("the number of one size or color");
    expect(o.variables).toHaveLength(12);
    expect(o.outcomes).toHaveLength(7);
    expect(o.directions.map((c) => c.text)).toEqual(["go up", "go down", "stay the same"]);
    expect(starterSentence(o, { variable: "mountain-height", outcome: "plants-survive", direction: "decrease" })).toBe("If I change how tall the mountains are, then the number of plants that live will go down.");
    expect(starterSentence(o, { variable: "rabbits", outcome: "population", direction: "stay-the-same" })).toBe("If I change how many rabbits I add, then the number of one kind will stay the same.");
  });
  it("every sentence the starter can make is within the reading bar (12 x 7 x 3)", () => {
    const o = starterOffer(ER_STARTER_VOCABULARY, erCurriculum.starters as never, DRAFTS)!;
    let n = 0;
    for (const v of o.variables) for (const out of o.outcomes) for (const d of o.directions) {
      const s = starterSentence(o, { variable: v.id, outcome: out.id, direction: d.id as never });
      expect([s, s.split(/\s+/).length <= 25, s.length <= 118]).toEqual([s, true, true]);
      n += 1;
    }
    expect(n).toBe(252);
  });
});

describe("K17 context: the decks as they may be shown", () => {
  // Plan 028, unit AP (named edit): each deck now ends on its approved question (with drafts=1); the slides' words
  // are still drafts (the ten real decks are new since the owner's review), so without drafts=1 no deck has a slide.
  // Plan 028, unit AP2 (named edit; was "without drafts=1 no deck has a slide; with it ... each word a draft"): the
  // owner approved the ten decks in round 2, so every deck shows all its slides with or without drafts=1, no word a draft.
  it("with or without drafts=1 every deck shows all its slides, no word a draft, then its approved question", () => {
    const member = erCurriculum.context!;
    for (const deck of member.decks) for (const search of [NO_DRAFTS, DRAFTS]) {
      const slides = resolveDeck(deck, member, erCurriculum, search, false);
      expect([deck.id, slideCount(slides)]).toEqual([deck.id, deck.slides.length]);
      for (const s of slides.filter((x) => x.kind === "slide")) {
        expect(s.title!.draft).toBe(false);
        expect(s.sentences.length).toBeGreaterThan(0);
        expect(s.sentences.every((x) => !x.draft)).toBe(true);
      }
      // The last card is the activity's question once it is approved (was: every card a slide, the questions proposed).
      expect(slides.at(-1)).toMatchObject({ id: `${deck.id}-question`, kind: "question" });
    }
  });
  // Plan 028, unit QK (DEC-bg39 yes, docs/completion/028-QK.md): each activity deck's `question` key names a row of the
  // questions member, so the deck can end on its question once that question is approved. Before QK the rows were keyed
  // "a101" … "a104" (plan 023 BG39) and no deck found its row. Plan 028, unit SQ (was keys "i1" … "i4", deck er-i1 and
  // "Why does a plant grow well in one place and not in another?"): ten decks keyed by real activity a1 … a10.
  // Plan 028, unit AP (was "(present with drafts=1)" and `expect(ER_QUESTIONS_SHOWN).toBe(true)`): always present.
  it("QK: every activity deck's question key names a row of the questions member", () => {
    const member = erCurriculum.context!;
    const activityDecks = member.decks.filter((d) => d.kind === "activity");
    expect(activityDecks.map((d) => d.question)).toEqual(Array.from({ length: 10 }, (_, i) => `a${i + 1}`));
    for (const deck of activityDecks) {
      expect([deck.id, erCurriculum.questions!.rows.find((r) => r.activity === deck.question)?.id]).toEqual([deck.id, `CQ-E-${deck.question}`]);
    }
  });
  // Plan 028, unit AP (named edit): the questions ARE approved now (the curriculum itself), and the rule is kept: the
  // same curriculum with its rows set back to proposed does not end on the question.
  it("QK: with its question approved, deck er-a1 on a1p3 ends on that question; while proposed only with drafts=1, as a draft", () => {
    const member = erCurriculum.context!;
    const deck = member.decks.find((d) => d.id === "er-a1")!;
    expect(deck.page).toBe("a1p3");
    const asProposed = { ...erCurriculum, questions: { ...erCurriculum.questions!, rows: erCurriculum.questions!.rows.map((r) => ({ ...r, status: "proposed" })) } } as unknown as typeof erCurriculum;
    // Plan 031, unit W1 (named edit; was: with DRAFTS the proposed question was left out, `.kind` "slide"): a proposed
    // question card shows only with drafts=1, as a draft (features/context.ts), and not without it.
    const proposed = resolveDeck(deck, member, asProposed, DRAFTS, false, "a1p3");
    expect(proposed.at(-1)).toMatchObject({ kind: "question" });
    expect(proposed.at(-1)!.sentences[0]).toEqual({ text: "What do plants need to live?", draft: true });
    expect(resolveDeck(deck, member, asProposed, "", false, "a1p3").at(-1)!.kind).toBe("slide");
    const approved = erCurriculum;
    expect(approved.questions!.rows.every((r) => r.status === "approved")).toBe(true);
    const slides = resolveDeck(deck, member, approved, DRAFTS, false, "a1p3");
    expect(slides.at(-1)).toMatchObject({ id: "er-a1-question", kind: "question" });
    expect(slides.at(-1)!.sentences[0]).toEqual({ text: "What do plants need to live?", draft: false });
    expect(slideCount(slides)).toBe(deck.slides.length);
  });
  // Plan 028, unit AP (named edit; was "the controls' words are drafts too": no Back or Next without drafts=1): the
  // five deck controls W-CX-back, next, dot, reopen and question-title are approved, so they show without drafts=1.
  it("the controls' words are approved: shown with and without drafts=1", () => {
    const w = stepperWords(erCurriculum.context!, erCurriculum, DRAFTS);
    expect(JSON.stringify(w)).toMatch(/Back/);
    expect(JSON.stringify(stepperWords(erCurriculum.context!, erCurriculum, NO_DRAFTS))).toMatch(/Back/);
    expect(JSON.stringify(stepperWords(erCurriculum.context!, erCurriculum, NO_DRAFTS))).toMatch(/Next/);
  });
});

describe("K7 glosses and K5 wording", () => {
  // Plan 031, unit G (named edit; was "the gloss table is empty ..." and toEqual([])): the table holds only tour-only
  // glosses (the owner's round-12 words), which never fall due, so glosses=1 still has nothing to show.
  // Plan 031, unit K (K1; named edit; was "holds only tour-only glosses ... glosses=1 has nothing to show"): the owner,
  // 2026-12-15, glosses are first-use notes; the sixteen round-12 glosses are first-use glosses, each at its control's
  // student act (contracts ER_STUDENT_ACTS), so glosses=1 (in evo's profile) shows them. Reads no facts.
  it("plan 031 K1: the gloss table holds the sixteen round-12 glosses as first-use glosses at student acts; reads no facts", () => {
    const table = erCurriculum.glosses as readonly GlossSpec[];
    expect(table).toHaveLength(16);
    for (const g of table) expect("event" in g.when && (ER_STUDENT_ACTS as readonly string[]).includes(g.when.event), g.id).toBe(true);
    expect(glossesReadFacts(table)).toBe(false);
    let seq = 0;
    const entries: EvidenceEntry[] = [{ seq: ++seq, at: 0, rung: null, kind: "rung", enteredRung: "a1p3" } as unknown as EvidenceEntry];
    const ev = (name: string, data: unknown): number => {
      entries.push({ seq: ++seq, at: seq, rung: "a1p3", kind: "student-event", name, data, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null } as unknown as EvidenceEntry);
      return seq;
    };
    const seeds = ev("OrganismsAdded", { species: "varied plants", count: 1, button: "add-1" });
    ev("OrganismsAdded", { species: "varied plants", count: 1, button: "add-1" });
    const info = ev("ToolSelected", { tool: "info" });
    const hawks = ev("OrganismsRemoved", { species: "hawks" });
    const dam = ev("ControlChanged", { id: "build-button", value: "Build Dam" });
    ev("ControlChanged", { id: "speed-slider", value: 3 });
    const left = ev("ControlChanged", { id: "left", value: "left" });
    const play = ev("ModelStarted", {});
    expect(glossesDue(entries, "a1p3", table, () => []).map((d) => [d.gloss, d.seq, d.anchor])).toEqual([
      ["tour-seeds", seeds, "add-seeds"],
      ["tour-info", info, "info"],
      ["tour-remove", hawks, "remove-hawks"],
      ["tour-build-dam", dam, "build-button"],
      ["tour-arrows", left, "up"],
      ["tour-play", play, "play"],
    ]);
    // the seed packets carry other ids on other incarnations: the box tries them in order (features/glosses.ts)
    expect(table.find((g) => g.id === "tour-seeds")!.orAt).toEqual(["add-seeds-1", "add-seeds-x"]);
    // the rejected White/Sandy/Brown gloss is not in the table
    expect(table.some((g) => JSON.stringify(g.anchor).includes("mountains"))).toBe(false);
  });
  // Plan 028, unit AP (named edit; was "... only with drafts=1", W15 rows drafts): W15-stopped and W15-ended-early are
  // approved, so they are read with and without drafts=1, unmarked.
  it("the curriculum's own rows are read before the common ones, with or without drafts=1 once approved; other common rows still read", () => {
    expect(scaffoldWording("W15-stopped", NO_DRAFTS, erCurriculum.wording)).toEqual({ text: "Run {n}, stopped early: {setup}", draft: false });
    expect(scaffoldWording("W15-stopped", DRAFTS, erCurriculum.wording)).toEqual({ text: "Run {n}, stopped early: {setup}", draft: false });
    expect(scaffoldWordingVariant("W15-ended-early", DRAFTS, erCurriculum)).toEqual({ text: "Run {n}, ended early: {setup}", draft: false, row: "W15-ended-early" });
    expect(unfinishedRunLabel("stopped", { n: 2, at: 3, length: 10, setup: "20 rabbits" }, DRAFTS, erCurriculum)!.text).toBe("Run 2, stopped early: 20 rabbits");
    expect(scaffoldWording("W1-why-prompt", NO_DRAFTS, erCurriculum.wording)).toEqual({ text: "Why?", draft: false });
  });
});
