// @vitest-environment jsdom
// Plan 020, unit CX1: the activity context slides (features/context.ts, with features/opening.ts). The member and its
// generated words, the order on a1p7 (clip -> slides -> know/wonder -> question card), once per deck per record, the
// skip (Start Exploring never disabled), the re-open control, and the switch off: byte-identical page and record.
import { describe, expect, it } from "vitest";
import { FLOOD_CONTEXT_WORDS, FLOOD_FRAMING_WORDS, FLOOD_SCAFFOLD_WORDS, OPENING_WORDS, type CurriculumContext } from "@hazbot/contracts";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { createSurface } from "../surface";
import { SIMS } from "../sims/index";
import { guardNetwork } from "../engine/external/world.testkit";
import { floodCurriculum, FLOOD_PAGE_ORDER } from "../curricula/geo-flood-678/index";
import { FLOOD_CONTEXT, FLOOD_CONTEXT_DECKS } from "../curricula/geo-flood-678/context";
import { curriculumParts } from "../curricula/parts";
import { mountOpening } from "./opening";
import { buildStepper, companionTabOn, contextChoice, contextOn, createContextState, prepareContextReopen, resolveDeck, type ResolvedSlide } from "./context";
import { contextProblem, contextLinkProblem } from "../evidence/context";

guardNetwork();
HTMLMediaElement.prototype.play = () => Promise.resolve();
HTMLMediaElement.prototype.pause = () => {};

const ROOT = join(__dirname, "../../../..");
// Named edit (plan 020 unit CX2): was "&drafts=1". The owner's review of 2026-12-09 approved the slide words, so
// context=1 works without drafts=1. Plan 020 unit AP2: W-CX-a2p1-4-alt, the last draft, is approved too (the owner's
// round 2, 2026-12-09), so every slide word and alt text shows without drafts=1.
const DRAFTS = "";
const WITH_DRAFTS = "&drafts=1";

function mount(pageId: string, search: string, record?: EvidenceRecord) {
  document.body.replaceChildren();
  const app = document.createElement("main");
  document.body.appendChild(app);
  const surface = createSurface(app);
  const r = record ?? createRecord({ store: createMemoryStore(), now: () => 1000, sessionId: "s" });
  if (!record) r.setRung(pageId);
  const debug: Record<string, unknown> = {};
  const ctx = { sim: SIMS["flooding-model"]!, surface, debug: debug as never };
  const opening = mountOpening(ctx, r, pageId, () => {}, search);
  const reopen = prepareContextReopen(ctx, r, pageId, search, () => opening?.busy() ?? false);
  opening?.attach();
  reopen?.attach();
  return { surface, record: r, debug, opening, reopen };
}
const q = (testid: string) => document.querySelector<HTMLElement>(`[data-testid="${testid}"]`);
const qa = (testid: string) => [...document.querySelectorAll<HTMLElement>(`[data-testid="${testid}"]`)];
const visible = (e: HTMLElement | null) => {
  for (let x: HTMLElement | null = e; x; x = x.parentElement) if (x.hidden) return false;
  return e !== null;
};
const shownStep = () => qa("context-deck").flatMap((d) => [...d.querySelectorAll<HTMLElement>(".context-steps > *")]).find((s) => visible(s)) ?? null;
const contextEntries = (r: EvidenceRecord) => r.entries().filter((e) => e.kind === "context");
// Named edit (plan 020, unit FR2): and the framing rows (W-FR-*). Was [...FLOOD_CONTEXT_WORDS, ...FLOOD_SCAFFOLD_WORDS].
const words = (id: string) => [...FLOOD_CONTEXT_WORDS, ...FLOOD_FRAMING_WORDS, ...FLOOD_SCAFFOLD_WORDS].find((r) => r.id === id)!;

describe("the member and its generated words", () => {
  it("is the flood curriculum's K16 member, and passes the member check", () => {
    expect(floodCurriculum.context).toBe(FLOOD_CONTEXT);
    expect(curriculumParts(floodCurriculum)!.context).toBe(FLOOD_CONTEXT);
  });

  it("has one activity deck on each activity's first app page, two page cards and the open deck", () => {
    expect(FLOOD_CONTEXT_DECKS.map((d) => [d.id, d.kind, d.page])).toEqual([
      ["flood-a1", "activity", "a1p7"],
      ["flood-a2", "activity", "a2p1"],
      ["flood-a2p6-card", "page-card", "a2p6"],
      ["flood-a3", "activity", "a3p4"],
      ["flood-a4", "activity", "a4p5"],
      ["flood-a5", "activity", "a5p2"],
      // Plan 020, unit PA3 (named edit; was page "a5p4"): a5p4 is retired into a5p5, so its card is put up there.
      ["flood-a5p4-card", "page-card", "a5p5"],
      ["flood-open", "open", "open"],
    ]);
    for (const d of FLOOD_CONTEXT_DECKS) if (d.kind !== "open") expect(FLOOD_PAGE_ORDER).toContain(d.page);
    // Every page of an activity re-opens its deck; no page re-opens two.
    const reopen = FLOOD_CONTEXT_DECKS.flatMap((d) => d.reopenOn ?? []);
    expect([...reopen].sort()).toEqual([...FLOOD_PAGE_ORDER, "open"].sort());
  });

  it("ends each activity deck on its approved central question, the sheet's words verbatim", () => {
    const sheet = readFileSync(join(ROOT, "docs/pedagogy/review/central-questions-flood-2026-12-08.md"), "utf8");
    const approved = sheet.slice(sheet.indexOf("— APPROVED"));
    const activities = FLOOD_CONTEXT_DECKS.filter((d) => d.kind === "activity");
    // Read from CQ1's questions member, by activity (the merge of CQ1 and CX1 retired the copies W-CX-q-a1 to a5).
    expect(activities.map((d) => d.question)).toEqual(["a1", "a2", "a3", "a4", "a5"]);
    for (const [i, d] of activities.entries()) {
      const row = floodCurriculum.questions!.rows.find((r) => r.activity === d.question)!;
      expect(row.status).toBe("approved");
      expect(approved).toContain(`| ${i + 1}, `);
      expect(approved).toContain(`| ${row.text}`);
      const card = resolveDeck(d, FLOOD_CONTEXT, floodCurriculum, `?context=1${DRAFTS}`, false).at(-1)!;
      // Named edit (plan 020, unit FR2, G-1 A): the question, then the deck's page's framing lines (each with its row).
      // Was ["question", [{ text: row.text, draft: false }]].
      const frames = (FLOOD_CONTEXT.framing!.cards[d.page] ?? []).map((id) => ({ text: words(id).text, draft: false, row: id }));
      expect(frames.length).toBeGreaterThan(0);
      expect([card.kind, card.sentences]).toEqual(["question", [{ text: row.text, draft: false }, ...frames]]);
    }
    expect(FLOOD_CONTEXT_WORDS.some((r) => r.id.startsWith("W-CX-q-"))).toBe(false);
    // Named edit (plan 020, unit FR2, G-4 A): the two page cards name their activity's question now; only the open deck
    // has none. Was: every deck but the activity decks had question null.
    expect(FLOOD_CONTEXT_DECKS.filter((x) => x.kind !== "activity").map((x) => [x.id, x.question])).toEqual([
      ["flood-a2p6-card", "a2"],
      ["flood-a5p4-card", "a5"],
      ["flood-open", null],
    ]);
  });

  // Named edit (CX2): was "every slide word is a draft W-CX row"; now every one is approved but a2p1-4's alt text.
  it("every slide word is an approved W-CX row (AP2: the last draft alt text approved too), or an approved definition reused by id (never altered)", () => {
    const reused = new Set<string>();
    for (const d of FLOOD_CONTEXT_DECKS) {
      for (const s of d.slides) {
        // Named edit (plan 020, unit FR2): and a slide's companion sentences; a W-FR framing row (the open slide's lines)
        // is the member's own, as a W-CX row is. Was [s.title, ...s.sentences, ...alt] and id.startsWith("W-CX-").
        for (const id of [s.title, ...s.sentences, ...(s.companionSentences ?? []), ...(s.picture && s.alt ? [s.alt] : [])]) {
          const r = words(id);
          expect(r, id).toBeDefined();
          // Named edit (AP2): was id === "W-CX-a2p1-4-alt" ? "draft" : "approved".
          if (id.startsWith("W-CX-") || id.startsWith("W-FR-")) expect([id, r.status]).toEqual([id, "approved"]);
          else {
            expect([id, r.status]).toEqual([id, "approved"]);
            reused.add(id);
          }
        }
      }
    }
    expect([...reused].sort()).toEqual(["W12-permeability", "W4-acre", "W4-levee-word", "W6-no-damage"]);
    // The reused rows are the flood table's own, unchanged (byte-equal to the generated table's row).
    expect(words("W4-acre").text).toBe("An acre is about the size of a football field.");
    expect(words("W4-levee-word").text).toBe("Levee: a raised bank along a river.");
    expect(words("W12-permeability").text).toBe("Permeability: how easily water can pass through a surface.");
    expect(words("W6-no-damage").text).toBe("It does not show damage to homes, roads or people.");
  });

  // Named edit (plan 019, "The owner's answers on AM1 (2026-12-11, verbatim)": "find a picture for the risk word"; unit
  // AM2): one row added, W-CX-risk-word-alt, the DRAFT alt text of the risk-word resource card's picture (not a slide).
  // Was: "has 74 rows (..., 22 alt texts), approved but one withdrawn ...", lengths 74 and 22.
  // Named edit (CG3, plan 020, the owner's "1-4 are okay"): title was "... approved but one withdrawn and AM2's one
  // draft; ...".
  it("has 75 rows (titles, sentences, controls, 23 alt texts: AM2's for the risk-word card), approved but one withdrawn; the questions are CQ1's", () => {
    expect(FLOOD_CONTEXT_WORDS).toHaveLength(75);
    expect(FLOOD_CONTEXT_WORDS.filter((r) => r.id.endsWith("-alt"))).toHaveLength(23);
    expect(words("W-CX-a3p4-3-body").text).toBe("The colours show what covers the ground. Green is rural, like farms and fields. Yellow is suburban, and orange is urban, the city.");
    // Named edit (CX2): was every((r) => r.status === "draft").
    // Named edit (AP2): was also ["W-CX-a2p1-4-alt", "draft"].
    // Named edit (AM2): + ["W-CX-risk-word-alt", "draft"].
    // Named edit (plan 020, "The owner's answers on the claim-gaps sheet and on wildfire's notebook (2026-12-11,
    // verbatim)": "1-4 are okay", item 1 the risk-word picture's alt text; unit CG3): W-CX-risk-word-alt is approved, so
    // it leaves this list. Was: [["W-CX-open-3-title", "withdrawn"], ["W-CX-risk-word-alt", "draft"]].
    expect(FLOOD_CONTEXT_WORDS.filter((r) => r.status !== "approved").map((r) => [r.id, r.status])).toEqual([
      ["W-CX-open-3-title", "withdrawn"],
    ]);
    // a2p1-2 shows a2p1-1's picture, so its alt text is a2p1-1's (the owner, 2026-12-09).
    expect(words("W-CX-a2p1-2-alt").text).toBe(words("W-CX-a2p1-1-alt").text);
  });

  it("names a picture only by a committed file; a slide without one says what it needs", () => {
    for (const d of FLOOD_CONTEXT_DECKS) {
      for (const s of d.slides) {
        if (s.picture) for (const src of s.picture.images) expect(() => readFileSync(join(ROOT, "apps/activity/public", src)), src).not.toThrow();
        else if (s.needsPicture) expect(s.needsPicture.length).toBeGreaterThan(10);
      }
    }
    // The four the module could not supply are openly licensed now (the owner, 2026-12-08); none still needs one.
    const needs = FLOOD_CONTEXT_DECKS.flatMap((d) => d.slides.filter((s) => s.picture === null && s.needsPicture).map((s) => s.id));
    expect(needs).toEqual([]);
    const open = FLOOD_CONTEXT_DECKS.flatMap((d) => d.slides.filter((s) => s.picture?.source === "open").map((s) => [s.id, s.picture!.credit ?? null]));
    expect(open).toEqual([
      ["a1p7-2", "Image: NASA Goddard Space Flight Center (Landsat 8), CC BY 2.0"],
      ["a3p4-1", null],
      ["a4p5-3", "Photo: Grand Canyon National Park, CC BY 2.0"],
      ["a5p2-2", null],
    ]);
    // Every picture has an alt text row. Named edit (CX2): was every one a draft, and only open-3 had no picture; now
    // every alt row is approved but a2p1-4's (redrafted for its new picture), and open-3 is gone, so every slide has one.
    // Named edit (plan 020 unit AP2): a2p1-4's alt row is approved too (the owner's round 2); was s.id === "a2p1-4" ? "draft" : "approved".
    for (const d of FLOOD_CONTEXT_DECKS) for (const s of d.slides) if (s.picture) expect([s.id, words(s.alt!)?.status]).toEqual([s.id, "approved"]);
    expect(FLOOD_CONTEXT_DECKS.flatMap((d) => d.slides.filter((s) => !s.picture).map((s) => s.id))).toEqual([]);
    // CX2: a2p1-2 shows a2p1-1's picture; a2p1-4 the past map near the flood's peak (the graph picture is deleted).
    const slide = (id: string) => FLOOD_CONTEXT_DECKS.flatMap((d) => d.slides).find((x) => x.id === id)!;
    expect(slide("a2p1-2").picture).toEqual(slide("a2p1-1").picture);
    expect(slide("a2p1-4").picture!.images).toEqual(["/context/flood/model-past-flood-peak.jpg"]);
    expect(() => readFileSync(join(ROOT, "apps/activity/public/context/flood/model-graph-after-run.jpg"))).toThrow();
  });

  // Named edit (CX2): was "shows nothing without drafts=1 while every slide word is a draft". The words are approved,
  // so without drafts=1 every slide shows, unmarked; only a2p1-4's picture has an empty alt (its row is a draft).
  it("without drafts=1 every slide shows, unmarked, every picture with its alt text (AP2: a2p1-4's approved)", () => {
    for (const d of FLOOD_CONTEXT_DECKS) {
      const slides = resolveDeck(d, FLOOD_CONTEXT, floodCurriculum, "?context=1", false).filter((s) => s.kind === "slide");
      expect(slides.map((s) => s.id), d.id).toEqual(d.slides.map((s) => s.id));
      for (const s of slides) {
        expect([s.title!.draft, ...s.sentences.map((w) => w.draft)].every((x) => x === false), s.id).toBe(true);
        // Named edit (AP2): was s.id === "a2p1-4" (its alt row was a draft); every picture now has its alt text.
        expect([s.id, s.alt === null], s.id).toEqual([s.id, false]);
      }
    }
    const withDrafts = resolveDeck(FLOOD_CONTEXT_DECKS.find((d) => d.id === "flood-a2")!, FLOOD_CONTEXT, floodCurriculum, `?context=1${WITH_DRAFTS}`, false);
    // Named edit (AP2): was draft: true.
    expect(withDrafts.find((s) => s.id === "a2p1-4")!.alt).toEqual({ text: words("W-CX-a2p1-4-alt").text, draft: false });
    const r = createRecord({ store: createMemoryStore(), now: () => 1, sessionId: "s" });
    expect(contextChoice("flooding-model", "a2p1", r.entries(), "?context=1")).toMatchObject({ deck: { id: "flood-a2" } });
  });

  it("the open deck has 2 slides; open-3's sentences follow open-2's own (CX2, the orchestrator's best guess)", () => {
    const open = FLOOD_CONTEXT_DECKS.find((d) => d.id === "flood-open")!;
    expect(open.slides.map((s) => s.id)).toEqual(["open-1", "open-2"]);
    const slides = resolveDeck(open, FLOOD_CONTEXT, floodCurriculum, "?context=1", false);
    expect(slides.map((s) => [s.id, s.title!.text, s.sentences.map((w) => w.text)])).toEqual([
      ["open-1", "One place, three times", [words("W-CX-open-1-body").text]],
      // Named edit (plan 020, unit FR2, round 3): open-2's first sentence has the owner's approved words, and the
      // approved lines W-FR-open-aff-1 and -2 follow the slide's sentences (aff-3 only with a Lab tab, below). Was
      // [open-2-body, "This model ...", "It does not ..."].
      ["open-2", "What you can change", [
        "To explore your question, you can change the storm, how wet the ground is at the start, the map, and where levees go.",
        "This model shows where water goes.",
        "It does not show damage to homes, roads or people.",
        "To compare times, open the Maps tab and press Past, Present or Future.",
        "To keep track, save your ideas and your runs in your notebook.",
      ]],
    ]);
    expect(words("W-CX-open-3-title").status).toBe("withdrawn");
  });

  it("a curriculum adds decks by data alone: any member shape the contract allows is read the same way", () => {
    const member: CurriculumContext = {
      decks: [{ id: "x", kind: "activity", page: "p1", slides: [{ id: "s1", title: "W-CX-a1p7-3-title", sentences: ["W4-acre"], picture: null }], question: "a2" }],
      wording: FLOOD_CONTEXT_WORDS,
      controls: FLOOD_CONTEXT.controls,
    };
    const s = resolveDeck(member.decks[0]!, member, { wording: FLOOD_SCAFFOLD_WORDS, questions: floodCurriculum.questions }, `?context=1${DRAFTS}`, false);
    expect(s.map((x) => [x.kind, x.title?.text, x.sentences.map((w) => [w.text, w.draft])])).toEqual([
      ["slide", "Meet Silverton", [["An acre is about the size of a football field.", false]]],
      ["question", "Our question", [["What causes floods to be different sizes?", false]]],
    ]);
  });
});

describe("the record entries", () => {
  it("are checked: shown (form, trigger) and dismissed (shownSeq, reached of)", () => {
    expect(contextProblem({ kind: "context", deckId: "d", phase: "shown", form: "modal", trigger: "entry" })).toBeNull();
    expect(contextProblem({ kind: "context", deckId: "d", phase: "shown", form: "modal", trigger: "later" })).toMatch(/trigger/);
    expect(contextProblem({ kind: "context", deckId: "d", phase: "shown", form: "modal", trigger: "entry", score: 1 })).toMatch(/score/);
    expect(contextProblem({ kind: "context", deckId: "d", phase: "dismissed", shownSeq: 2, reached: 4, of: 3 })).toMatch(/reached/);
    expect(contextLinkProblem({ kind: "context", deckId: "d", phase: "dismissed", shownSeq: 9, reached: 1, of: 3 }, [])).toMatch(/not a showing/);
    const r = createRecord({ store: createMemoryStore(), now: () => 1, sessionId: "s" });
    const st = createContextState(r, "flood-a2", "modal", "entry");
    st.show();
    st.dismiss(2, 5);
    expect(contextEntries(r).map(({ seq: _s, at: _a, rung: _r, ...e }) => e)).toEqual([
      { kind: "context", deckId: "flood-a2", phase: "shown", form: "modal", trigger: "entry" },
      { kind: "context", deckId: "flood-a2", phase: "dismissed", shownSeq: st.shownSeq(), reached: 2, of: 5 },
    ]);
  });
});

describe("the order on a1p7 with the opening (the owner, 2026-12-08: slides before know/wonder)", () => {
  it("clip -> the context slides -> know/wonder -> the question card; Next under the clip leads to the slides", () => {
    const w = mount("a1p7", `?opening=modal&context=1${DRAFTS}`);
    expect(q("opening")!.dataset.context).toBe("flood-a1");
    expect(visible(q("opening-clip"))).toBe(true);
    expect(visible(q("context-deck"))).toBe(false);
    // The clip's link now says Next and leads to the slides. Named edit (CX2): was "Next [draft]".
    expect(q("opening-to-questions")!.textContent).toBe("Next");
    q("opening-to-questions")!.click();
    expect(visible(q("opening-clip"))).toBe(false);
    const order: string[] = [];
    for (let i = 0; i < 10; i++) {
      const s = shownStep()!;
      order.push(s.dataset.slide ?? s.dataset.testid ?? "?");
      if (!visible(q("context-next"))) break;
      q("context-next")!.click();
    }
    // Slide 1 (Rivers and people) is left out when the clip is in the modal (the sheet's best guess).
    expect(order).toEqual(["a1p7-2", "a1p7-3", "a1p7-4", "opening-questions", "flood-a1-question"]);
    expect(shownStep()!.textContent).toContain("Why do some places along a river flood while others stay dry?");
    // The know/wonder fields are the opening's, unchanged.
    expect(q("opening-answer-know")).not.toBeNull();
    // Named edit (CX2): was "The same river, two years [draft]"; the slide words are approved now, so nothing is marked.
    expect(qa("context-slide")[0]!.querySelector("h2")!.textContent).toBe("The same river, two years");
    expect(document.querySelector('[data-wording="draft"]')).toBeNull();
    expect(q("context-question")!.querySelector("p")!.textContent).toBe("Why do some places along a river flood while others stay dry?");
    q("opening-start")!.click();
    const kinds = w.record.entries().filter((e) => e.kind === "opening" || e.kind === "context").map((e) => `${e.kind}:${(e as { phase: string }).phase}`);
    expect(kinds).toEqual(["opening:shown", "context:shown", "opening:dismissed", "context:dismissed"]);
    expect(contextEntries(w.record)[1]).toMatchObject({ reached: 5, of: 5 });
    expect(document.querySelector("dialog")).toBeNull();
  });

  it("without the opening switch, a1p7's deck opens on slide 1, Rivers and people (no clip in the modal)", () => {
    mount("a1p7", `?context=1${DRAFTS}`);
    expect(q("opening")).toBeNull();
    expect(q("context")!.dataset.deck).toBe("flood-a1");
    expect(shownStep()!.dataset.slide).toBe("a1p7-1");
    expect(qa("context-dot")).toHaveLength(5);
  });

  it("the arrow keys move between steps, Back goes back, and a dot jumps", () => {
    mount("a2p1", `?context=1${DRAFTS}`);
    const deck = q("context-deck")!;
    deck.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(shownStep()!.dataset.slide).toBe("a2p1-2");
    deck.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    expect(shownStep()!.dataset.slide).toBe("a2p1-1");
    expect(visible(q("context-back"))).toBe(false);
    qa("context-dot")[4]!.click();
    expect(shownStep()!.dataset.testid).toBe("context-question");
    expect(visible(q("context-next"))).toBe(false);
    q("context-back")!.click();
    expect(shownStep()!.dataset.slide).toBe("a2p1-4");
  });
});

describe("skip, once per deck, re-open", () => {
  it("Start Exploring is there and enabled on every step; pressing it on slide 1 dismisses (reached 1)", () => {
    const w = mount("a2p1", `?context=1${DRAFTS}`);
    const start = q("context-start") as HTMLButtonElement;
    expect(start.textContent).toBe(OPENING_WORDS.startExploring);
    for (let i = 0; i < 5; i++) {
      expect(start.disabled).toBe(false);
      expect(visible(start)).toBe(true);
      q("context-next")?.click();
    }
    qa("context-dot")[0]!.click();
    expect(w.opening!.busy()).toBe(true);
    start.click();
    expect(w.opening!.busy()).toBe(false);
    expect(contextEntries(w.record).at(-1)).toMatchObject({ phase: "dismissed", deckId: "flood-a2", reached: 5, of: 5 });
    expect(q("context")).toBeNull();
  });

  it("a skip at once records reached 1; a reload (the same record) does not show the deck again", () => {
    const w = mount("a2p1", `?context=1${DRAFTS}`);
    q("context-start")!.click();
    expect(contextEntries(w.record).at(-1)).toMatchObject({ reached: 1, of: 5 });
    const again = mount("a2p1", `?context=1${DRAFTS}`, w.record);
    expect(again.opening).toBeNull();
    expect(again.debug.contextRefused).toMatch(/already dismissed/);
    expect(q("context")).toBeNull();
  });

  it("each activity's deck is its own: dismissing Activity 2's leaves Activity 3's to show", () => {
    const w = mount("a2p1", `?context=1${DRAFTS}`);
    q("context-start")!.click();
    w.record.setRung("a3p4");
    const a3 = mount("a3p4", `?context=1${DRAFTS}`, w.record);
    expect(q("context")!.dataset.deck).toBe("flood-a3");
    expect(a3.opening).not.toBeNull();
  });

  it("the page card shows once on a2p6, and its control re-opens Activity 2's deck from slide 1", () => {
    const w = mount("a2p6", `?context=1${DRAFTS}`);
    expect(q("context")!.dataset.deck).toBe("flood-a2p6-card");
    // Named edit (plan 020, unit FR2, G-4 A): the card, then Activity 2's question card with a2p6's frame. Was 1.
    expect(qa("context-dot")).toHaveLength(2);
    // Named edit (CX2): was "Three gauges [draft]".
    expect(q("context-slide")!.textContent).toContain("Three gauges");
    expect(q("context-slide")!.textContent).not.toContain("[draft]");
    q("context-start")!.click();
    const again = mount("a2p6", `?context=1${DRAFTS}`, w.record);
    expect(again.opening).toBeNull();
    // Named edit (CX2): was "Introduction [draft]".
    expect(q("context-reopen")!.textContent).toBe("Introduction");
    q("context-reopen")!.click();
    expect(q("context")!.dataset.deck).toBe("flood-a2");
    expect(shownStep()!.dataset.slide).toBe("a2p1-1");
    expect(again.reopen!.busy()).toBe(true);
    q("context-start")!.click();
    expect(again.reopen!.busy()).toBe(false);
    expect(contextEntries(w.record).slice(-2).map((e) => [e.phase, e.deckId, e.phase === "shown" ? e.trigger : e.reached])).toEqual([
      ["shown", "flood-a2", "reopen"],
      ["dismissed", "flood-a2", 1],
    ]);
  });

  it("the re-open control does nothing while the entry deck is up", () => {
    const w = mount("a2p1", `?context=1${DRAFTS}`);
    q("context-reopen")!.click();
    expect(qa("context")).toHaveLength(1);
    expect(contextEntries(w.record)).toHaveLength(1);
  });

  it("the open page's deck shows only to a student whose record holds no dismissed activity deck", () => {
    mount("open", `?context=1${DRAFTS}`);
    expect(q("context")!.dataset.deck).toBe("flood-open");
    const w = mount("a1p7", `?context=1${DRAFTS}`);
    q("context-start")!.click();
    w.record.setRung("open");
    const o = mount("open", `?context=1${DRAFTS}`, w.record);
    expect(o.opening).toBeNull();
    expect(o.debug.contextRefused).toMatch(/only for a student who has not done the activities/);
  });
});

describe("the switch off: the page and the record are exactly as before", () => {
  const SEARCHES = ["?opening=modal", "?opening=modal&drafts=1", "?opening=beside&drafts=1", "?drafts=1", ""];
  const PAGES = ["a1p7", "a2p1", "a2p6", "a5p4", "open"];

  it("contextOn is only context=1", () => {
    expect(contextOn("?context=1")).toBe(true);
    for (const s of ["", "?context=0", "?context=", "?context=true", "?contexts=1"]) expect(contextOn(s)).toBe(false);
  });

  it("without context=1 (absent, or any other value) the DOM, the record and the debug handle are byte-identical", () => {
    for (const p of PAGES) {
      for (const base of SEARCHES) {
        const snap = (search: string) => {
          const w = mount(p, search);
          return { html: document.body.innerHTML.replace(/opening-transcript-\d+|opening-\d+-/g, ""), entries: JSON.stringify(w.record.entries()), debug: Object.keys(w.debug).sort(), reopen: w.reopen };
        };
        const off = snap(base);
        expect(off.reopen, `${p} ${base}`).toBeNull();
        expect(off.html).not.toMatch(/context/);
        for (const other of ["context=0", "context=", "context=yes"]) {
          const s = snap(base === "" ? `?${other}` : `${base}&${other}`);
          expect(s.html, `${p} ${base} ${other}`).toBe(off.html);
          expect(s.entries, `${p} ${base} ${other}`).toBe(off.entries);
          expect(s.debug, `${p} ${base} ${other}`).toEqual(off.debug);
        }
      }
    }
  });

  it("opening=modal on a1p7 without context=1 is the C11 opening: clip, Go to the questions, know/wonder; no slide", () => {
    mount("a1p7", "?opening=modal&drafts=1");
    expect(q("opening-to-questions")!.textContent).toBe(OPENING_WORDS.toQuestions);
    q("opening-to-questions")!.click();
    expect(visible(q("opening-questions"))).toBe(true);
    expect(q("context-deck")).toBeNull();
    expect(q("context-reopen")).toBeNull();
  });
});

// Plan 020, unit FR2 (docs/completion/020-FR2.md; plan 020, "Owner's decisions review, round 3"): the framing lines on
// the question card (G-1 A), chosen by the page the deck is shown on; the page cards' question cards (G-4 A); the
// invitation line on the card (G-3 A); the open deck's slide-2 lines, the third only with a Lab tab.
describe("the framing lines (plan 020, unit FR2)", () => {
  const card = (page: string): string[] => {
    const deck = FLOOD_CONTEXT_DECKS.find((d) => d.page === page) ?? FLOOD_CONTEXT_DECKS.find((d) => d.reopenOn?.includes(page))!;
    const last = resolveDeck(deck, FLOOD_CONTEXT, floodCurriculum, "?context=1", false, page).at(-1)!;
    expect(last.kind).toBe("question");
    return last.sentences.map((s) => s.text);
  };
  const Q = (a: string) => floodCurriculum.questions!.rows.find((r) => r.activity === a)!.text;

  it("each live page's question card: the activity's question, then the page's frame (and invitation) lines, exactly", () => {
    expect(card("a1p7")).toEqual([Q("a1"), "Look closely at the places that flood and the places that stay dry. How are they different?"]);
    // The owner's combined text.
    expect(card("a2p1")).toEqual([Q("a2"), "Every storm is different. What changes how big the flood gets?"]);
    expect(card("a2p6")).toEqual([Q("a2"), "Can the same storm make a small flood one time and a big flood another?"]);
    expect(card("a3p4")).toEqual([Q("a3"), "Silverton grew into Silver City. Does the same storm flood it the same way?", "To compare, open the Maps tab and press Past to run the same storm on Silverton."]);
    // H-a4 A: both frames, a4p5's first.
    expect(card("a4p5")).toEqual([Q("a4"), "The hospital is close to the river. How could the town keep it safe?", "Try your levees in different places. Who stays dry, and who does not?"]);
    expect(card("a5p2")).toEqual([Q("a5"), "What could a storm bigger than any before do to Silver City?"]);
    expect(card("a5p5")).toEqual([
      Q("a5"),
      "Silver City keeps growing. In 100 years, will the same storm flood it the same way?",
      "To compare, open the Maps tab and press Present to run the same storm on Silver City today.",
      "You have 10 levees for the city of the future. Where would they keep the most people safe?",
    ]);
    // Every card line is an approved W-FR row; no affordance caption line is on a card but the two invitations.
    const lines = Object.values(FLOOD_CONTEXT.framing!.cards).flat();
    for (const id of lines) expect(words(id).status, id).toBe("approved");
    expect(lines.filter((id) => id.includes("-aff-"))).toEqual(["W-FR-a3p4-aff-1", "W-FR-a5p4-aff-1"]);
  });

  it("on the page: the a2p1 card shows the owner's frame under the question, marked with its row; nothing marked a draft", () => {
    mount("a2p1", "?context=1");
    qa("context-dot").at(-1)!.click();
    const frame = q("context-question")!.querySelector<HTMLElement>('[data-testid="context-frame"]')!;
    expect(frame.textContent).toBe("Every storm is different. What changes how big the flood gets?");
    expect(frame.dataset.row).toBe("W-FR-a2p1-frame");
    expect(q("context-question")!.querySelector("p")!.textContent).toBe(Q("a2"));
    expect(document.querySelector('[data-wording="draft"]')).toBeNull();
  });

  it("a page card ends on its activity's question card (G-4 A); re-opened on a2p6, Activity 2's deck carries a2p6's frame", () => {
    mount("a2p6", "?context=1");
    qa("context-dot").at(-1)!.click();
    expect(shownStep()!.dataset.testid).toBe("context-question");
    expect(q("context-frame")!.dataset.row).toBe("W-FR-a2p6-frame");
    q("context-start")!.click();
    q("context-reopen")!.click();
    expect(q("context")!.dataset.deck).toBe("flood-a2");
    expect(qa("context-frame").map((e) => e.dataset.row)).toEqual(["W-FR-a2p6-frame"]);
  });

  it("the open deck's slide 2: the two lines always, the Lab tab line only where companion= gives the page a Lab tab", () => {
    const open = FLOOD_CONTEXT_DECKS.find((d) => d.id === "flood-open")!;
    const slide2 = (search: string) => resolveDeck(open, FLOOD_CONTEXT, floodCurriculum, search, false).find((s) => s.id === "open-2")!.sentences.map((s) => s.text);
    const LAB = "To see what happens under the ground, try the Lab tab.";
    expect(slide2("?context=1")).not.toContain(LAB);
    expect(slide2("?context=1&companion=lab:a2p5,lab:a3p2").at(-1)).toBe(LAB);
    expect(slide2("?context=1&companion=lab:a2p5").at(-1)).toBe(LAB);
    // Not a declared companion, or malformed: no tab, no line.
    expect(slide2("?context=1&companion=lab:a9p9")).not.toContain(LAB);
    expect(slide2("?context=1&companion=lab")).not.toContain(LAB);
    expect(slide2("?context=1&companion=")).not.toContain(LAB);
    // Only the open page declares companions: the same search on an activity page's deck adds nothing.
    expect(companionTabOn("?companion=lab:a2p5", floodCurriculum, "a2p1")).toBe(false);
    expect(companionTabOn("?companion=lab:a2p5", floodCurriculum, "open")).toBe(true);
  });

  it("switch off (no context=1): nothing is chosen, nothing is built, the record is not touched", () => {
    for (const page of ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a5p2", "a5p5", "open"]) {
      expect(contextChoice("flooding-model", page, [], "?glosses=1&tour=1"), page).toBeNull();
      const w = mount(page, "?glosses=1&tour=1");
      expect(w.opening, page).toBeNull();
      expect(w.reopen, page).toBeNull();
      expect(document.querySelector('[data-testid="context-frame"]'), page).toBeNull();
      // The page's own entries only (setRung's), as before: no context entry.
      expect(w.record.entries().map((e) => e.kind).filter((k) => k === "context"), page).toEqual([]);
    }
  });
});

// Plan 028, unit SQ (unit MEDIA's proposal; contracts ContextPicture.imageSources): a picture whose images differ in
// source says each image's source on its <img>; a picture without the field renders exactly as before (only the
// figure's data-source, no data-source on any <img>), which is every flood slide.
describe("imageSources (plan 028 SQ)", () => {
  const slide = (picture: ResolvedSlide["picture"]): ResolvedSlide => ({ id: "s", kind: "slide", title: { text: "T", draft: false }, sentences: [{ text: "S.", draft: false }], picture, needsPicture: null, alt: { text: "A.", draft: false } });
  const imgs = (picture: ResolvedSlide["picture"]) => {
    document.body.replaceChildren();
    const st = buildStepper([slide(picture)], { back: null, next: null, dot: null }, false);
    document.body.appendChild(st.root);
    return [...document.querySelectorAll<HTMLImageElement>("figure.context-picture img")].map((i) => [i.getAttribute("src"), i.dataset.source ?? null]);
  };
  it("absent: no image carries its own source (as before); present: each image carries its own", () => {
    expect(imgs({ source: "model", images: ["/a.jpg", "/b.jpg"] })).toEqual([["/a.jpg", null], ["/b.jpg", null]]);
    expect(imgs({ source: "model", images: ["/a.jpg", "/b-photo.jpg"], imageSources: ["model", "open"] })).toEqual([["/a.jpg", "model"], ["/b-photo.jpg", "open"]]);
    expect(document.querySelector("figure.context-picture")!.getAttribute("data-source")).toBe("model");
  });
  it("every flood slide's picture has no imageSources (its output is unchanged)", () => {
    for (const d of FLOOD_CONTEXT_DECKS) for (const s of d.slides) expect([s.id, s.picture?.imageSources]).toEqual([s.id, undefined]);
  });
});
