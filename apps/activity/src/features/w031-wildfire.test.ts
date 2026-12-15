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

// Plan 031, unit G (G1; named edits throughout this file): the owner approved CQ-W-a2 ("1) Recommended question"), set B
// of the deck and the three tour captions on 2026-12-15 (docs/pedagogy/review/answers-2026-12-15-round-12/responses.json),
// so they show by default, unmarked. Was: everything proposed / draft, shown only with drafts=1.
describe("plan 031 W1: CQ-W-a2, APPROVED by the owner (plan 031 unit G)", () => {
  it("the member: one question for Activity 2's three pages, approved; question=1 and context=1 in wildfire's merged defaults", () => {
    expect(WILDFIRE_QUESTIONS.map((r) => [r.id, r.activity, r.text, r.status, r.pages])).toEqual([["CQ-W-a2", "a2", TEXT, "approved", ["a2p3", "a2p4", "a2p5"]]]);
    expect(wildfireCurriculum.questions!.rows).toBe(WILDFIRE_QUESTIONS);
    const s = mergeDefaults("?sim=wildfire-model&page=a2p3", "wildfire-model", { on: true, source: "url" }).search;
    expect([questionOn(s), contextOn(s)]).toEqual([true, true]);
  });
  it("shown by default (question=1, no drafts=1), unmarked, on all three pages", () => {
    for (const p of ["a2p3", "a2p4", "a2p5"]) {
      expect(questionPlace(wildfireCurriculum.questions, "wildfire-830", p, "?question=1")).toEqual({ kind: "activity", activity: "a2", id: "CQ-W-a2", text: TEXT });
      expect(questionPlace(wildfireCurriculum.questions, "wildfire-830", p, "?question=1&drafts=1")).toEqual({ kind: "activity", activity: "a2", id: "CQ-W-a2", text: TEXT });
    }
    const debug: Record<string, unknown> = {};
    const view = mountQuestion({ root: app, curriculum: wildfireCurriculum, record: newRecord("a2p4"), page: "a2p4", search: "?question=1", debug })!;
    expect(view.el.querySelector('[data-testid="cq-text"]')!.textContent).toBe(TEXT);
    expect(view.el.dataset.wording).toBeUndefined();
    expect(view.status()).toMatchObject({ kind: "activity", activity: "a2", text: TEXT });
  });
  it("an approved question (flood's) is unchanged by the search: no draft mark", () => {
    expect(questionPlace(SIMS["flooding-model"]!.curriculum!.questions, "geo-flood-678", "a2p1", "")).toEqual({ kind: "activity", activity: "a2", id: "CQ-F-a2", text: "What causes floods to be different sizes?" });
  });
});

describe("plan 031 W1: the Activity 2 context deck on a2p3 (set B, approved; plan 031 unit G)", () => {
  // Plan 031, unit K (K2; named edit of the title; was "... the two new alt texts are drafts (alt=\"\")").
  it("shown by default: set B's three slides, unmarked, then the question card; every alt text approved", () => {
    expect(contextChoice("wildfire-model", "a2p4", [], "?context=1")).toEqual({ refused: 'context=1: no context deck on page "a2p4" of "wildfire-model"' });
    const choice = contextChoice("wildfire-model", "a2p3", [], "?context=1");
    expect(choice && "deck" in choice ? choice.deck.id : choice).toBe("wildfire-a2");
    const ctx = wildfireCurriculum.context!;
    const slides = resolveDeck(ctx.decks[0]!, ctx, wildfireCurriculum, "?context=1", false);
    expect(slides.map((s) => [s.kind, s.title?.text, s.title?.draft])).toEqual([
      ["slide", "Not all wildfires are alike", false],
      ["slide", "Dry hills, green hills", false],
      ["slide", "Two zones, two fires", false],
      ["question", "Our question", false],
    ]);
    expect(slides.slice(0, 3).map((s) => s.sentences.map((x) => x.text).join(" "))).toEqual([
      "Some wildfires spread fast. Some spread slowly. It depends on the land, the plants and the weather.",
      "In a drought, plants dry out. Dry plants catch fire much more easily than green ones.",
      "The Wildfire Explorer has two zones. You can set them up differently and start a fire in each. Which fire do you think will spread faster?",
    ]);
    expect(slides[3]!.sentences[0]).toEqual({ text: TEXT, draft: false });
    // Plan 031, unit K (K2; named edit; was B1's and B2's alt rows drafts, alt="" without drafts=1, marked with it): the
    // owner, 2026-12-15, "And approve the two alt text wordings." All three slides' alt texts show by default, unmarked.
    expect(slides.slice(0, 3).map((s) => [s.alt?.text ?? null, s.alt?.draft ?? null])).toEqual([
      ["Wildfires burning on hills at night, close to the lights of a town.", false],
      ["Left photo shows dried vegetation on hills. Right photo shows green vegetation on hills.", false],
      [slides[2]!.alt!.text, false],
    ]);
    const withDrafts = resolveDeck(ctx.decks[0]!, ctx, wildfireCurriculum, "?context=1&drafts=1", false);
    expect(withDrafts.slice(0, 2).map((s) => s.alt?.draft)).toEqual([false, false]);
    expect(slides[1]!.picture?.images).toEqual(["/resource-media/wildfire/DryandRainySeasons2.jpg"]);
    for (const s of slides) for (const img of s.picture?.images ?? []) expect([img, existsSync(resolve(process.cwd(), "public", `.${img}`))]).toEqual([img, true]);
    // Plan 031, unit K (K2; named edit; was the two alt rows): no row is a draft.
    expect(WILDFIRE_CONTEXT_WORDS.filter((r) => r.status === "draft").map((r) => r.id)).toEqual([]);
  });
  it("the tour captions are approved, so the tours show them (a2p5 in the owner's own words)", () => {
    for (const r of WILDFIRE_FRAMING_WORDS) expect([r.id, r.status]).toEqual([r.id, "approved"]);
    expect(["a2p3", "a2p4", "a2p5"].map((p) => approvedCaptions(wildfireCurriculum.context!, p).map((c) => c.text))).toEqual([
      ["Place one spark in each zone. Then start the model and watch the fire spread."],
      ["Open the Graph while the fire is burning to watch its progress."],
      ["Try placing sparks at different places on the mountains."],
    ]);
    expect(Object.keys(wildfireCurriculum.context!.framing!.tourCaptions)).toEqual(["a2p3", "a2p4", "a2p5"]);
  });
});

describe("plan 031 W1: wildfire's claim cards post to the question as pills", () => {
  it("the question by default with question=1; none without question=1 (CL1's no-question mode, as before)", () => {
    expect(wildfireQuestionOptions({ key: "wildfire-model" }, "a2p3", "?question=1&notebook=1").question).toBe(true);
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
    const box = document.querySelector<HTMLSelectElement>(`[data-testid="claim-1-picker-run"]`)!;
    // Plan 031 unit H (H2, named edit): the run pulldown of the pulldown-add chooser (was: the run's checkbox).
    box.value = saved.item;
    box.dispatchEvent(new Event("change"));
    const stance = document.querySelector<HTMLSelectElement>(`[data-testid="claim-1-picker-stance"]`)!;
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
