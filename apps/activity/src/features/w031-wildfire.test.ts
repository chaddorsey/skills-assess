// @vitest-environment jsdom
// Plan 031, unit W1 (docs/completion/031-W.md; the owner, 2026-12-14: "Add questions and slides to wildfire and use for
// pills."): wildfire's PROPOSED central question CQ-W-a2 and its Activity 2 context deck show only with drafts=1, marked
// as drafts; with the question shown, wildfire's claim cards attach to it and a posted claim is a pill under it
// (unit N's `claim:posted-pill` anchor resolves on wildfire too).
import { WILDFIRE_CONTEXT_WORDS, WILDFIRE_FRAMING_WORDS, WILDFIRE_QUESTIONS, type SavedEntry } from "@hazbot/contracts";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { wildfireCurriculum } from "../curricula/wildfire-830/index";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { itemOf, NOT_REPRODUCIBLE_BEFORE_REPLAY } from "../evidence/saved";
import { createMemoryStore } from "../evidence/store";
import { mergeDefaults } from "../defaults";
import { SIMS } from "../sims/index";
import { wildfireRunLifecycle } from "../sims/wildfire-model/run-lifecycle";
import { createSurface } from "../surface";
import { contextChoice, contextOn, resolveDeck } from "./context";
import { FLOW_PAGE_ANCHORS } from "./page-anchors";
import { mountQuestion } from "./question";
import { questionOn, questionPlace } from "./question-switch";
import { approvedCaptions } from "./tour-captions";
import { mountWildfireClaims, wildfireQuestionOptions, WILDFIRE_WORDS_NAME } from "./wildfire-claims";

const TEXT = "How do environmental factors affect how and where wildfires spread?";
let t = 120_000;
const newRecord = (page = "a2p3"): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "wildfire-model"), now: () => ++t, sessionId: "w1", runLifecycle: wildfireRunLifecycle });
  r.setRung(page);
  return r;
};
let app: HTMLElement;
beforeEach(() => {
  document.head.replaceChildren();
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});

describe("plan 031 W1: CQ-W-a2, PROPOSED", () => {
  it("the member: one question for Activity 2's three pages, proposed; question=1 and context=1 in wildfire's merged defaults", () => {
    expect(WILDFIRE_QUESTIONS.map((r) => [r.id, r.activity, r.text, r.status, r.pages])).toEqual([["CQ-W-a2", "a2", TEXT, "proposed", ["a2p3", "a2p4", "a2p5"]]]);
    expect(wildfireCurriculum.questions!.rows).toBe(WILDFIRE_QUESTIONS);
    const s = mergeDefaults("?sim=wildfire-model&page=a2p3", "wildfire-model", { on: true, source: "url" }).search;
    expect([questionOn(s), contextOn(s)]).toEqual([true, true]);
  });
  it("shown only with drafts=1, as a draft; without it the page shows nothing and says why", () => {
    for (const p of ["a2p3", "a2p4", "a2p5"]) {
      expect(questionPlace(wildfireCurriculum.questions, "wildfire-830", p, "?question=1")).toEqual({ kind: "none", why: "activity a2's question CQ-W-a2 is proposed, not approved (shown only with drafts=1)" });
      expect(questionPlace(wildfireCurriculum.questions, "wildfire-830", p)).toMatchObject({ kind: "none" });
      expect(questionPlace(wildfireCurriculum.questions, "wildfire-830", p, "?question=1&drafts=1")).toEqual({ kind: "activity", activity: "a2", id: "CQ-W-a2", text: TEXT, draft: true });
    }
    const debug: Record<string, unknown> = {};
    expect(mountQuestion({ root: app, curriculum: wildfireCurriculum, record: newRecord(), page: "a2p3", search: "?question=1", debug })).toBeNull();
    expect(String(debug.questionRefused)).toMatch(/proposed, not approved/);
    expect(document.querySelector('[data-testid="central-question"]')).toBeNull();
    const view = mountQuestion({ root: app, curriculum: wildfireCurriculum, record: newRecord("a2p4"), page: "a2p4", search: "?question=1&drafts=1", debug })!;
    expect(view.el.querySelector('[data-testid="cq-text"]')!.textContent).toBe(`${TEXT} [draft]`);
    expect(view.el.dataset.wording).toBe("draft");
    expect(view.status()).toMatchObject({ kind: "activity", activity: "a2", text: TEXT });
  });
  it("an approved question (flood's) is unchanged by the search: no draft mark", () => {
    expect(questionPlace(SIMS["flooding-model"]!.curriculum!.questions, "geo-flood-678", "a2p1", "")).toEqual({ kind: "activity", activity: "a2", id: "CQ-F-a2", text: "What causes floods to be different sizes?" });
  });
});

describe("plan 031 W1: the Activity 2 context deck on a2p3", () => {
  it("every word is a draft: refused without drafts=1; with it three slides and the question card, all marked", () => {
    expect(contextChoice("wildfire-model", "a2p3", [], "?context=1")).toEqual({ refused: "context=1: no slide of wildfire-a2 may be shown here (its words are drafts: drafts=1 shows them)" });
    expect(contextChoice("wildfire-model", "a2p4", [], "?context=1&drafts=1")).toEqual({ refused: 'context=1: no context deck on page "a2p4" of "wildfire-model"' });
    const choice = contextChoice("wildfire-model", "a2p3", [], "?context=1&drafts=1");
    expect(choice && "deck" in choice ? choice.deck.id : choice).toBe("wildfire-a2");
    const ctx = wildfireCurriculum.context!;
    const slides = resolveDeck(ctx.decks[0]!, ctx, wildfireCurriculum, "?context=1&drafts=1", false);
    expect(slides.map((s) => [s.kind, s.title?.text, s.title?.draft])).toEqual([
      ["slide", "Fire season", true],
      ["slide", "The Fire Triangle", true],
      ["slide", "The Wildfire Explorer", true],
      ["question", "Our question", false],
    ]);
    expect(slides[3]!.sentences[0]).toEqual({ text: TEXT, draft: true });
    // The third slide's alt text is the approved W6-W-picture-alt, reused by id (not a draft).
    expect(slides[2]!.alt?.draft).toBe(false);
    for (const s of slides) for (const img of s.picture?.images ?? []) expect([img, existsSync(resolve(process.cwd(), "public", `.${img}`))]).toEqual([img, true]);
    for (const r of WILDFIRE_CONTEXT_WORDS) expect([r.id, r.status]).toEqual([r.id, "draft"]);
  });
  it("the tour captions are drafts, so no tour shows them (the tour admits approved captions only)", () => {
    for (const r of WILDFIRE_FRAMING_WORDS) expect([r.id, r.status]).toEqual([r.id, "draft"]);
    for (const p of ["a2p3", "a2p4", "a2p5"]) expect(approvedCaptions(wildfireCurriculum.context!, p)).toEqual([]);
    expect(Object.keys(wildfireCurriculum.context!.framing!.tourCaptions)).toEqual(["a2p3", "a2p4", "a2p5"]);
  });
});

describe("plan 031 W1: wildfire's claim cards post to the question as pills", () => {
  it("no question without drafts=1 (CL1's no-question mode, as before)", () => {
    expect(wildfireQuestionOptions({ key: "wildfire-model" }, "a2p3", "?question=1&notebook=1")).toEqual({ question: false });
    expect(wildfireQuestionOptions({ key: "wildfire-model" }, "a2p3", "?notebook=1&drafts=1")).toEqual({ question: false });
    expect(wildfireQuestionOptions({ key: "wildfire-model" }, "a2p3", "?question=1&drafts=1").question).toBe(true);
  });
  it("with question=1&drafts=1: Post My Claim puts the claim under the question as a pill (claim:posted-pill)", () => {
    const r = newRecord("a2p4");
    const start = r.appendStreamEvent({ name: "SimulationStarted", data: { zones: [], wind: { speed: 0, direction: 0 }, sparks: [] }, at: 0 })!;
    r.appendStreamEvent({ name: "SimulationEnded", data: { reason: "ByItself" }, at: 0 });
    const id = itemOf(r.entries(), start.seq, null)!;
    const saved = r.append({ kind: "saved", ...id, pieces: ["picture"], reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY } as never) as SavedEntry;
    const search = "?sim=wildfire-model&page=a2p4&engine=causal&notebook=1&question=1&drafts=1";
    const claims = mountWildfireClaims({ sim: SIMS["wildfire-model"] as never, surface: createSurface(app), debug: {} } as never, r, "a2p4", search)!;
    expect(claims.cards).not.toBeNull();
    const view = mountQuestion({ root: app, curriculum: wildfireCurriculum, record: r, page: "a2p4", search, debug: {} })!;
    claims.cards!.bindQuestion(view.el);
    (document.querySelector(`[data-testid="${WILDFIRE_WORDS_NAME}-text"]`) as HTMLTextAreaElement).value = "Strong wind makes the fire spread farther.";
    (document.querySelector(`[data-testid="${WILDFIRE_WORDS_NAME}-save"]`) as HTMLButtonElement).click();
    (document.querySelector('[data-testid="claim-1-attach-open"]') as HTMLButtonElement).click();
    const box = document.querySelector<HTMLInputElement>(`[data-testid="claim-1-picker-check"][data-item="${saved.item}"]`)!;
    box.checked = true;
    box.dispatchEvent(new Event("change"));
    const stance = document.querySelector<HTMLSelectElement>(`[data-testid="claim-1-picker-stance"][data-item="${saved.item}"]`)!;
    stance.value = "supports";
    stance.dispatchEvent(new Event("change"));
    (document.querySelector('[data-testid="claim-1-picker-attach"]') as HTMLButtonElement).click();
    (document.querySelector('[data-testid="claim-make"]') as HTMLButtonElement).click();
    const pill = view.el.querySelector('[data-testid="cq-claim"]');
    expect(pill).not.toBeNull();
    expect(pill!.textContent).toContain("Strong wind makes the fire spread farther.");
    expect(document.querySelector((FLOW_PAGE_ANCHORS["claim:posted-pill"] as { selector: string }).selector)).toBe(pill);
    expect(r.entries().some((e) => e.kind === "question-set" && (e as { activity?: string }).activity === "a2")).toBe(true);
  });
});
