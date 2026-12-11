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
import { erScriptsAt } from "../../sims/evolution-readiness/scripts";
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
  it("drafts names only the members with rows the owner has not approved", () => {
    expect([...ER_DRAFT_MEMBERS].sort()).toEqual(["claims", "context", "glosses", "resources", "situations", "wording"]);
    for (const m of ["statements", "triads", "starters", "questions"] as const) expect([m, draftMembersRefusal(erCurriculum, [m], BARE, `${m}=1`)]).toEqual([m, null]);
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
    expect(words("ST-E-038")).toBe("In the model, a short grass plant changes into tall grass when the water in the ground changes.");
    expect(words("ST-E-040")).toBe("When the water comes back, short and medium grass grow below the dam again.");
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

  it("the approved page tours play with tour=1 alone (19); the two new ones (a3p2, a10p9) only with drafts=1", () => {
    const bare = erScriptsAt("?tour=1");
    expect(Object.keys(bare).sort()).toEqual([...EVO_PAGE_TOURS_APPROVED].sort());
    expect(Object.keys(bare)).toHaveLength(19);
    expect(Object.keys(EVO_PAGE_TOURS).filter((k) => !(k in bare)).sort()).toEqual(["tour-a10p9", "tour-a3p2"]);
    expect(Object.keys(erScriptsAt("?tour=1&drafts=1"))).toHaveLength(21);
  });
});

describe("plan 028 AP: without drafts=1, every member or row the owner has not seen stays hidden", () => {
  it("claims, situations (the nudges), context (the decks) and resources are refused", () => {
    for (const m of ["claims", "situations", "context", "resources"] as const) expect([m, draftMembersRefusal(erCurriculum, [m], BARE, `${m}=1`)]).toEqual([m, expect.stringMatching(/proposed, not approved \(shown only with drafts=1\)/)]);
  });

  it("no deck has a slide: the ten real decks' words are drafts", () => {
    const member = erCurriculum.context!;
    for (const deck of member.decks) expect([deck.id, slideCount(resolveDeck(deck, member, erCurriculum, BARE, false))]).toEqual([deck.id, 0]);
  });

  it("no resource card and no nudge has words; W-CQ-bring-here and the Paused-era rows are drafts", () => {
    for (const c of ER_RESOURCES.filter((o): o is ResourceCard => o.kind === "card")) expect([c.id, cardLines(c, BARE, EVO_SCAFFOLD_WORDS)]).toEqual([c.id, null]);
    for (const r of EVO_SCAFFOLD_WORDS.filter((x) => /^W17-|^W5-|^W6-/.test(x.id))) expect([r.id, scaffoldWording(r.id, BARE, erCurriculum.wording)]).toEqual([r.id, null]);
    expect(erCurriculum.questions!.wording!.rows.find((r) => r.id === "W-CQ-bring-here")!.status).toBe("draft");
  });
});
