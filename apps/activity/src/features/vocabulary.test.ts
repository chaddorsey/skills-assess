// @vitest-environment jsdom
// Plan 028, unit OG (docs/completion/028-OG.md): glosses anchored by term in rendered text (features/vocabulary.ts).
// The marking rule (first occurrence per surface, whole word, any case, the table's forms only, never in a control or
// draft words, never an unapproved gloss), the box (the gloss box's look, role note, its text the approved gloss), the
// switch, the curricula that have none, and where each of Evolution Readiness's twelve glosses can appear.
import { describe, expect, it } from "vitest";
import { EVO_CONTEXT_WORDS, EVO_PROPOSED_STATEMENTS, EVO_QUESTIONS, EVO_QUESTION_PAGES, EVO_SCAFFOLD_WORDS, type VocabularyGloss } from "@hazbot/contracts";
import { SIMS } from "../sims/index";
import { curriculumOf } from "../curricula/index";
import { ER_VOCABULARY } from "../curricula/evolution-readiness/vocabulary";
import { ER_CONTEXT } from "../curricula/evolution-readiness/context";
import { ER_RESOURCES } from "../curricula/evolution-readiness/resources";
import { GLOSS_BOX_STYLE } from "./glosses";
import { markSurface, mountVocabulary, placeBelow, shownVocabulary, termPattern } from "./vocabulary";

const G = (id: string, term: string, status: "approved" | "draft" = "approved", forms = [term, `${term}s`]): VocabularyGloss => ({ id, term, forms, text: `${term}: words.`, status });
const span = (html: string): HTMLElement => {
  const d = document.createElement("div");
  d.innerHTML = html;
  return d;
};
const tick = () => new Promise((r) => setTimeout(r, 0));

describe("markSurface: the first occurrence of each term, whole word, any case, the table's forms only", () => {
  it("marks the first occurrence only; the text is unchanged", () => {
    const el = span("<h2>Variations: Mystery plants</h2><p>Let's look at variation in our Mystery Plants.</p>");
    const before = el.textContent;
    expect(markSurface(el, [G("v", "variation")], (g, t) => Object.assign(document.createElement("b"), { textContent: t, className: g.id }))).toEqual(["v"]);
    expect(el.textContent).toBe(before);
    expect([...el.querySelectorAll("b")].map((b) => b.textContent)).toEqual(["Variations"]);
  });
  it("whole words only (no 'producers' inside 'reproducers', no 'ecosystem' inside 'ecosystemic'); no form the table does not list", () => {
    const make = (_g: VocabularyGloss, t: string) => Object.assign(document.createElement("b"), { textContent: t });
    expect(markSurface(span("reproducers and ecosystemic"), [G("p", "producer"), G("e", "ecosystem")], make)).toEqual([]);
    expect(markSurface(span("Two hypotheses."), [G("h", "hypothesis", "approved", ["hypothesis"])], make)).toEqual([]);
    expect(markSurface(span("A Common   Ancestor."), [G("c", "common ancestor")], make)).toEqual(["c"]);
  });
  it("never inside a control (button, field, link) or words shown as a draft", () => {
    const make = (_g: VocabularyGloss, t: string) => Object.assign(document.createElement("b"), { textContent: t });
    const el = span('<button>ecosystem</button><a href="#">ecosystem</a><p data-wording="draft">ecosystem [draft]</p><textarea>ecosystem</textarea>');
    expect(markSurface(el, [G("e", "ecosystem")], make)).toEqual([]);
    expect(termPattern(["natural selection"]).test("Natural Selection")).toBe(true);
  });
  it("only approved glosses are shown", () => {
    expect(shownVocabulary([G("a", "a"), G("b", "b", "draft")]).map((g) => g.id)).toEqual(["a"]);
    expect(shownVocabulary(undefined)).toEqual([]);
  });
});

describe("mountVocabulary: the page", () => {
  let last: { dispose(): void } | null = null;
  const mount = (search: string, vocabulary: readonly VocabularyGloss[] | undefined) => {
    last?.dispose();
    document.body.replaceChildren();
    const debug: Record<string, unknown> = {};
    const h = mountVocabulary({ vocabulary, search, debug });
    last = h;
    return { h, debug };
  };
  it("nothing without glosses=1, and nothing on a curriculum with no vocabulary (wildfire, flood, the Lab, Connected Bio)", () => {
    expect(mount("", ER_VOCABULARY).h).toBeNull();
    for (const key of ["wildfire-model", "flooding-model", "lab", "connected-bio-spaces"]) {
      expect(curriculumOf(key)?.vocabulary, key).toBeUndefined();
      expect(mount("?glosses=1", curriculumOf(key)?.vocabulary as never).h, key).toBeNull();
    }
    expect(Object.keys(SIMS)).toContain("evolution-readiness");
    expect(curriculumOf("evolution-readiness")?.vocabulary).toBe(ER_VOCABULARY);
  });
  it("a surface put on the page later is marked; pressing the word opens the gloss box with the approved words; again, Escape or a press elsewhere closes it", async () => {
    const { h, debug } = mount("?glosses=1", ER_VOCABULARY);
    expect(debug.vocabulary).toBe(h);
    document.body.insertAdjacentHTML("beforeend", '<section data-testid="context-slide"><h2>What is an ecosystem?</h2><p>An ecosystem is a place.</p></section><p data-testid="cq-text">What does "competition for resources" mean?</p><p>An ecosystem outside any surface.</p>');
    await tick();
    expect(h!.marked()).toEqual([
      { gloss: "GL-E-ecosystem", surface: "deck slide", word: "ecosystem" },
      { gloss: "GL-E-competition", surface: "question band", word: "competition" },
    ]);
    const terms = [...document.querySelectorAll<HTMLButtonElement>('[data-testid="gloss-term"]')];
    expect(terms.map((t) => [t.tagName, t.type, t.dataset.gloss, t.getAttribute("aria-expanded")])).toEqual([
      ["BUTTON", "button", "GL-E-ecosystem", "false"],
      ["BUTTON", "button", "GL-E-competition", "false"],
    ]);
    terms[0]!.click();
    const box = document.querySelector<HTMLElement>('[data-testid="vocabulary-gloss"]')!;
    expect(box.textContent).toBe(ER_VOCABULARY.find((g) => g.id === "GL-E-ecosystem")!.text);
    expect(box.getAttribute("role")).toBe("note");
    expect(box.style.background).toBe("rgb(255, 251, 234)");
    expect(box.style.pointerEvents).toBe(GLOSS_BOX_STYLE.pointerEvents);
    expect(terms[0]!.getAttribute("aria-expanded")).toBe("true");
    expect(terms[0]!.getAttribute("aria-describedby")).toBe(box.id);
    expect(h!.open()).toBe("GL-E-ecosystem");
    terms[0]!.click();
    expect(h!.open()).toBeNull();
    expect(document.querySelector('[data-testid="vocabulary-gloss"]')).toBeNull();
    terms[1]!.click();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(h!.open()).toBeNull();
    terms[1]!.click();
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect(h!.open()).toBeNull();
    expect(terms[1]!.getAttribute("aria-expanded")).toBe("false");
  });
  it("a surface whose text is replaced is marked again (the band); a draft surface and an unapproved gloss never", async () => {
    const draft: VocabularyGloss = { ...ER_VOCABULARY.find((g) => g.id === "GL-E-hypothesis")!, status: "draft" };
    const { h } = mount("?glosses=1", [...ER_VOCABULARY.filter((g) => g.id !== "GL-E-hypothesis"), draft]);
    document.body.insertAdjacentHTML("beforeend", '<p data-testid="cq-text">What adaptation helps?</p><section data-testid="context-slide" data-wording="draft">An ecosystem.</section><section data-testid="context-slide">Test your hypothesis.</section>');
    await tick();
    expect(h!.marked().map((m) => m.gloss)).toEqual(["GL-E-adaptation"]);
    document.querySelector('[data-testid="cq-text"]')!.textContent = "What is an ecosystem?";
    await tick();
    expect(h!.marked().map((m) => m.gloss)).toEqual(["GL-E-adaptation", "GL-E-ecosystem"]);
  });
});

// Where each gloss can appear, from the data the surfaces render (a deck slide's title and sentences, a deck's question
// card, a resource card's title and lines, the band's question, a statement card's words), each with the pages it is
// shown on. Measured; docs/completion/028-OG.md carries the same table. A gloss that appears nowhere is listed as such.
describe("Evolution Readiness: where each of the twelve glosses appears", () => {
  const words = new Map([...EVO_CONTEXT_WORDS, ...EVO_SCAFFOLD_WORDS].map((r) => [r.id, r]));
  const text = (id: string): string => {
    const r = words.get(id);
    return r?.status === "approved" && r.text !== null ? r.text : "";
  };
  const pagesOfActivity = (a: string) => Object.entries(EVO_QUESTION_PAGES).filter(([, act]) => act === a).map(([p]) => p);
  const surfaces: { surface: string; where: string; pages: readonly (string | undefined)[]; text: string }[] = [
    ...ER_CONTEXT.decks.flatMap((d) => [
      ...d.slides.map((s) => ({ surface: "deck slide", where: `${d.id}/${s.id}`, pages: [...new Set([d.page, ...(d.reopenOn ?? [])])], text: [s.title, ...s.sentences].map(text).join(" ") })),
      ...(d.question ? [{ surface: "deck question card", where: `${d.id}/question`, pages: [...new Set([d.page, ...(d.reopenOn ?? [])])], text: EVO_QUESTIONS.find((q) => q.activity === d.question)?.text ?? "" }] : []),
    ]),
    ...ER_RESOURCES.filter((o) => o.kind === "card" || o.kind === "note").map((o) => ({
      surface: "resource card",
      where: o.id,
      pages: o.kind === "card" ? o.triggers.flatMap((t) => ("runCompleted" in t ? t.runCompleted.pages : [])) : ["every page"],
      text: [o.titleRow, ...(o.kind === "card" ? o.textRows : o.lineRows)].map(text).join(" "),
    })),
    ...EVO_QUESTIONS.map((q) => ({ surface: "question band", where: q.id, pages: pagesOfActivity(q.activity), text: q.status === "approved" ? q.text : "" })),
    ...EVO_PROPOSED_STATEMENTS.map((s) => ({ surface: "statement card", where: s.id, pages: [...s.pages], text: s.words })),
  ];
  const table = Object.fromEntries(
    ER_VOCABULARY.map((g) => [g.id, surfaces.filter((s) => termPattern(g.forms).test(s.text)).map((s) => `${s.surface} ${s.where} (${s.pages.join(", ")})`)]),
  );
  it("the table (measured 2026-12-11)", () => {
    expect(table).toEqual({
      "GL-E-inherited-trait": [
        "resource card passed-down (a2p2)"
      ],
      "GL-E-variation": [
        "deck slide er-a2/a2-3 (a2p2, a2p7)",
        "deck slide er-a3/a3-1 (a3p2, a3p5)",
        "deck slide er-a3/a3-3 (a3p2, a3p5)",
        "deck slide er-a7/a7-2 (a7p3, a7p5)"
      ],
      "GL-E-adaptation": [
        "deck question card er-a9/question (a9p4, a9p5)",
        "question band CQ-E-a9 (a9p4, a9p5)"
      ],
      "GL-E-ecosystem": [
        "deck slide er-a6/a6-1 (a6p2, a6p4)",
        "deck question card er-a6/question (a6p2, a6p4)",
        "deck slide er-a7/a7-4 (a7p3, a7p5)",
        "deck slide er-a8/a8-1 (a8p4, a8p6)",
        "deck slide er-a9/a9-1 (a9p4, a9p5)",
        "deck slide er-a10/a10-1 (a10p5, a10p8, a10p9)",
        "deck slide er-a10/a10-4 (a10p5, a10p8, a10p9)",
        "deck question card er-a10/question (a10p5, a10p8, a10p9)",
        "resource card more-eaten-than-hunters (a10p8)",
        "question band CQ-E-a6 (a6p2, a6p4)",
        "question band CQ-E-a10 (a10p5, a10p8)"
      ],
      "GL-E-competition": [
        "deck slide er-a6/a6-3 (a6p2, a6p4)",
        "deck question card er-a6/question (a6p2, a6p4)",
        "question band CQ-E-a6 (a6p2, a6p4)"
      ],
      "GL-E-producer": [],
      "GL-E-consumer": [],
      "GL-E-camouflage": [
        "resource card camouflage (a9p4, a9p5)"
      ],
      "GL-E-natural-selection": [
        "deck slide er-a8/a8-1 (a8p4, a8p6)",
        "deck question card er-a8/question (a8p4, a8p6)",
        "question band CQ-E-a8 (a8p4, a8p6)"
      ],
      "GL-E-common-ancestor": [
        "resource card elephants-manatees (a4p3)"
      ],
      "GL-E-extinction": [],
      "GL-E-hypothesis": [
        "deck slide er-a10/a10-1 (a10p5, a10p8, a10p9)",
        "deck slide er-a10/a10-2 (a10p5, a10p8, a10p9)"
      ]
    });
  });
  it("nine of the twelve appear somewhere; producer, consumer and extinction appear in no rendered text", () => {
    expect(Object.entries(table).filter(([, v]) => v.length === 0).map(([k]) => k)).toEqual(["GL-E-producer", "GL-E-consumer", "GL-E-extinction"]);
  });
});

describe("placeBelow: the box under the word's line, else above; never over the word", () => {
  it("below, left-aligned and kept inside the view; above when there is no room below", () => {
    const view = { x: 0, y: 0, width: 1000, height: 800 };
    expect(placeBelow({ x: 100, y: 100, width: 80, height: 20 }, { width: 260, height: 60 }, view)).toEqual({ x: 100, y: 128 });
    expect(placeBelow({ x: 900, y: 100, width: 80, height: 20 }, { width: 260, height: 60 }, view)).toEqual({ x: 740, y: 128 });
    expect(placeBelow({ x: 100, y: 760, width: 80, height: 20 }, { width: 260, height: 60 }, view)).toEqual({ x: 100, y: 692 });
  });
});
