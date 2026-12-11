// @vitest-environment jsdom
// Plan 028, unit AP (docs/completion/028-AP.md; the owner's sign-off of 2026-12-10, recorded in
// docs/completion/EVO-OWNER-ANSWERS-2026-12-10.md): what an Evolution Readiness page shows WITHOUT drafts=1 once the
// owner's approvals are applied. The approved members show: the statement card (`statements`), the question band and
// its controls (`questions`, BG40 removed), the sentence starter (`starters`), the triads (`triads`), the approved
// wording rows (W15, W16, the deck controls) and the approved page tours. Every member or row the owner has not seen
// stays hidden: the ten real decks' slides (`context`), the resource cards (`resources`), the nudges (`situations`,
// W17 words), W-CQ-bring-here, the two new page tours (a3p2, a10p9). `claims` stays in drafts too: CL-ST-E-021's edit
// needs a reader no one has built, dependency edge DE-E-15 has no approval, and ST-E-051's claim record is new
// (docs/completion/028-AP.md, "Left draft").
//
// Plan 028, unit AP2 (the owner's round-2 answers, docs/completion/EVO-OWNER-ANSWERS-2026-12-10.md "Round 2";
// docs/completion/028-AP2.md): every member leaves drafts. Named edits below, each with its old value; the second
// describe now says what still waits on the owner: the alt text of slide a3-1's new photo (a draft row: the photo
// shows with alt="" without drafts=1) and the two page tours never shown to the owner (a3p2, a10p9).
// Plan 028, unit AP2-approve (the owner's "I approve the alt text and page tours.", 2026-12-11): nothing waits any more;
// the three named edits below say what each test was.
import { EVO_PAGE_TOURS, EVO_PAGE_TOURS_APPROVED, EVO_PROPOSED_STATEMENTS, EVO_QUESTIONS, EVO_SCAFFOLD_WORDS, type StreamEvent } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { resolveDeck, slideCount } from "../../features/context";
import { mountFloodStatement } from "../../features/flood-statement";
import { mountQuestion } from "../../features/question";
import { cardLines, type ResourceCard } from "../../features/resources";
import { draftMembersRefusal, scaffoldWording } from "../../features/scaffold-words";
import { starterOffer } from "../../features/words-box";
import { erAdapter } from "../../sims/evolution-readiness/adapter";
import { erRunLifecycle } from "../../sims/evolution-readiness/run-lifecycle";
import { erScripts } from "../../sims/evolution-readiness/scripts";
import { ER_STARTER_VOCABULARY } from "../../sims/evolution-readiness/starter-vocabulary";
import { createSurface } from "../../surface";
import { ER_DRAFT_MEMBERS, erCurriculum } from "./index";
import { ER_RESOURCES } from "./resources";

const PAGE = "a1p3";
// Every switch of the review, and NO drafts=1.
const BARE = `?sim=evolution-readiness&page=${PAGE}&claims=1&statements=1&facts=1&tiers=1&situations=1&question=1&context=1&starters=1&resources=1&triads=1`;
const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });

let app: HTMLElement;
beforeEach(() => {
  document.body.innerHTML = "";
  app = document.createElement("div");
  document.body.append(app);
});
afterEach(() => {
  document.body.innerHTML = "";
});
function erRecord(page = PAGE): EvidenceRecord {
  let t = 1_796_700_000_000;
  const r = createRecord({ store: createMemoryStore([], "evolution-readiness"), now: () => ++t, sessionId: "ap-test", runLifecycle: erRunLifecycle });
  r.setRung(page);
  return r;
}

describe("plan 028 AP: without drafts=1, the approved members show", () => {
  // Plan 028, unit AP2 (named edit; was ["claims", "context", "glosses", "resources", "situations", "wording"] and the
  // four approved members): drafts is empty, and no member is refused.
  it("drafts names no member: every member's rows are approved (round 2)", () => {
    expect([...ER_DRAFT_MEMBERS]).toEqual([]);
    for (const m of ["statements", "triads", "starters", "questions", "claims", "situations", "context", "resources", "wording", "glosses"] as const) expect([m, draftMembersRefusal(erCurriculum, [m], BARE, `${m}=1`)]).toEqual([m, null]);
  });

  it("the statement card mounts and poses an approved statement in the owner's words after a run", () => {
    const r = erRecord();
    const c = { sim: erAdapter as never, surface: createSurface(app), debug: {} as Record<string, unknown> };
    const card = mountFloodStatement(c as never, r, PAGE, BARE);
    expect(card).not.toBeNull();
    expect(c.debug.statementsRefused).toBeUndefined();
    r.appendStreamEvent(ev("ModelLoaded", { model: "five-sunlight-one-plant" }));
    r.appendStreamEvent(ev("OrganismsAdded", { species: "plants", count: 1, tick: 0, phase: "setup" }));
    r.appendStreamEvent(ev("ModelStarted", { tick: 0, phase: "setup" }));
    r.appendStreamEvent(ev("ModelStopped", { by: "student", tick: 1200, phase: "running" }));
    expect(card!.whyNot("ST-E-001")).toBeNull();
    expect(card!.pose("ST-E-001")).not.toBeNull();
    expect(app.textContent).toContain("A plant needs the right amount of light to make flowers.");
    expect(app.textContent).not.toContain("[draft]");
  });

  it("the statements are the owner's: the edits and the rulings' wordings, ST-E-051 entered, ST-E-041 dropped", () => {
    const words = (id: string) => EVO_PROPOSED_STATEMENTS.find((s) => s.id === id)?.words;
    expect(EVO_PROPOSED_STATEMENTS).toHaveLength(50);
    expect(words("ST-E-041")).toBeUndefined();
    expect(words("ST-E-010")).toBe("Almost all the plants in this field die in winter. Their kind lives on through the seeds they drop.");
    // Plan 028, unit AP2 (named edit; was "... a short grass plant changes into tall grass ..." and "... short and medium
    // grass ..."): the model's chart words (the owner, plan 028 section 8i point 3) and the owner's round-2 edit.
    expect(words("ST-E-038")).toBe("In the model, a small grass plant changes into big grass when the water in the ground changes.");
    expect(words("ST-E-040")).toBe("When the water comes back, small and medium grass grow below the dam again.");
    expect(words("ST-E-036")).toBe("In this model, each rabbit eats only the grass that matches its size.");
    expect(words("ST-E-051")).toBe("The plants in this field live through the winter and make flowers again the next year.");
  });

  it("the question band shows the page's approved question (a4p3) and the open page's approved controls (a10p9)", () => {
    // The band mounts beside the surface, as members.test.ts reads it: from the document.
    app.className = "surface";
    const r = erRecord("a4p3");
    mountQuestion({ root: app, curriculum: erCurriculum, record: r, page: "a4p3", search: BARE, debug: {} });
    expect(document.body.textContent).toContain(EVO_QUESTIONS.find((q) => q.activity === "a4")!.text);
    document.body.innerHTML = "";
    app = document.createElement("div");
    app.className = "surface";
    document.body.append(app);
    mountQuestion({ root: app, curriculum: erCurriculum, record: erRecord("a10p9"), page: "a10p9", search: BARE, debug: {} });
    expect(document.querySelector('[data-testid="cq-save"]')!.textContent).toBe("Save");
    expect(document.querySelectorAll('[data-testid="cq-choice"]')).toHaveLength(10);
    expect(document.body.textContent).not.toContain("[draft]");
  });

  it("the sentence starter is offered, unmarked; the approved W15 and W16 rows read without drafts=1", () => {
    const o = starterOffer(ER_STARTER_VOCABULARY, erCurriculum.starters as never, BARE)!;
    expect(o).not.toBeNull();
    expect(o.draft).toBe(false);
    expect(scaffoldWording("W16-title-stopped", BARE, erCurriculum.wording)).toEqual({ text: "Run {n}, stopped at {time}", draft: false });
  });

  // Plan 028, unit AP2-approve (named edit; was "the approved page tours play with tour=1 alone (19); the two new ones
  // (a3p2, a10p9) only with drafts=1": erScriptsAt("?tour=1") had 19 keys, erScriptsAt("?tour=1&drafts=1") 21, and the two
  // missing from the first were tour-a10p9 and tour-a3p2): the owner approved them ("I approve the alt text and page
  // tours.", 2026-12-11), so all 21 are approved and present with no drafts guard.
  it("all 21 page tours are approved and play with tour=1 alone (no drafts=1 guard)", () => {
    expect(Object.keys(erScripts).sort()).toEqual([...EVO_PAGE_TOURS_APPROVED].sort());
    expect(Object.keys(erScripts)).toHaveLength(21);
    expect(Object.keys(EVO_PAGE_TOURS).filter((k) => !(k in erScripts))).toEqual([]);
    expect(Object.keys(erScripts)).toEqual(expect.arrayContaining(["tour-a10p9", "tour-a3p2"]));
  });
});

// Plan 028, unit AP2 (named edit; was "every member or row the owner has not seen stays hidden": claims, situations,
// context and resources refused; no deck has a slide; no card and no nudge has words; W-CQ-bring-here a draft).
describe("plan 028 AP2: without drafts=1, the round-2 members show, and only what waits on the owner stays hidden", () => {
  it("every deck shows all its slides and ends on its question, with no word marked draft", () => {
    const member = erCurriculum.context!;
    for (const deck of member.decks) {
      const slides = resolveDeck(deck, member, erCurriculum, BARE, false);
      expect([deck.id, slideCount(slides)]).toEqual([deck.id, deck.slides.length]);
      for (const s of slides) {
        expect([deck.id, s.id, s.title?.draft ?? false, s.sentences.some((x) => x.draft)]).toEqual([deck.id, s.id, false, false]);
      }
      expect(slides.at(-1)!.kind).toBe("question");
    }
  });

  // Plan 028, unit AP2-approve (named edit; was "slide a3-1 shows its photo; its alt text, a draft, is left out without
  // drafts=1 (alt \"\") and marked with it": alt null without drafts=1, draft: true with it): the owner approved the alt
  // text ("I approve the alt text and page tours.", 2026-12-11), so it shows, unmarked, with or without drafts=1.
  it("slide a3-1 shows its photo with its approved alt text, unmarked, without drafts=1", () => {
    const deck = erCurriculum.context!.decks.find((d) => d.id === "er-a3")!;
    const a31 = resolveDeck(deck, erCurriculum.context!, erCurriculum, BARE, false).find((s) => s.id === "a3-1")!;
    expect(a31.picture!.images).toEqual(["/context/evolution-readiness/a3-1-photo.jpg"]);
    const alt = "A photo of many green leaves of one kind of plant on a black background. The leaves have different sizes and shapes.";
    expect(a31.alt).toEqual({ text: alt, draft: false });
    const withDrafts = resolveDeck(deck, erCurriculum.context!, erCurriculum, `${BARE}&drafts=1`, false).find((s) => s.id === "a3-1")!;
    expect(withDrafts.alt).toEqual({ text: "A photo of many green leaves of one kind of plant on a black background. The leaves have different sizes and shapes.", draft: false });
  });

  it("every resource card and the note have their words; every nudge has its words; Bring here and the cards are unmarked", () => {
    for (const c of ER_RESOURCES.filter((o): o is ResourceCard => o.kind === "card")) {
      const lines = cardLines(c, BARE, EVO_SCAFFOLD_WORDS);
      expect([c.id, lines !== null]).toEqual([c.id, true]);
    }
    for (const r of EVO_SCAFFOLD_WORDS.filter((x) => /^W17-|^W5-|^W6-/.test(x.id))) expect([r.id, scaffoldWording(r.id, BARE, erCurriculum.wording)]).toEqual([r.id, { text: r.text, draft: false }]);
    expect(scaffoldWording("W5-evo-passed-down-1", BARE, erCurriculum.wording)!.text).toBe("Leaf size is passed down from a parent plant to its young. Features passed down like this are called inherited traits.");
    expect(erCurriculum.questions!.wording!.rows.find((r) => r.id === "W-CQ-bring-here")!.status).toBe("approved");
  });
});
