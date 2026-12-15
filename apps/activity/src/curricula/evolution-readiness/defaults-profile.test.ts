// @vitest-environment jsdom
// Plan 028, unit AP2 (docs/completion/028-AP2.md; the owner's D-defaults = yes): Evolution Readiness's defaults profile
// (defaults.ts DEFAULTS_PROFILE["evolution-readiness"]). An evo page opened with NO switch in its address gets the
// released experience: every switch of the profile reads on from the merged parameters, no member is refused, each
// member mounts, and nothing on the page says "[draft]". drafts=1 is not in the profile; a switch the URL names wins.
import { EVO_SCAFFOLD_WORDS, type StreamEvent } from "@hazbot/contracts";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DEFAULTS_PROFILE, defaultsChoice, mergeDefaults, setPageSearch } from "../../defaults";
import { planNewClaim } from "../../evidence/claims";
import { createRecord, type EvidenceRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { attachOn } from "../../features/attach-control";
import { contextChoice, resolveDeck, slideCount } from "../../features/context";
import { claimsOn } from "../../features/engine";
import { floodSituationsOn, floodStatementsOn, mountFloodStatement } from "../../features/flood-statement";
import { mountFloodWords } from "../../features/flood-words";
import { glossesOn } from "../../features/glosses";
import { notebookOn } from "../../features/notebook";
import { nextPageOn } from "../../features/page-change";
import { mountQuestion } from "../../features/question";
import { questionOn } from "../../features/question-switch";
import { cardLines, mountResources, resourcesOn, type ResourceCard } from "../../features/resources";
import { parseFamily } from "../../features/family-port";
import { draftMembersRefusal, draftsOn, scaffoldWording } from "../../features/scaffold-words";
import { triadsOn } from "../../features/statement-family";
import { tourOn } from "../../features/tour";
import { startersOn, starterOffer } from "../../features/words-box";
import { erAdapter } from "../../sims/evolution-readiness/adapter";
import { erRunLifecycle } from "../../sims/evolution-readiness/run-lifecycle";
import { erScripts } from "../../sims/evolution-readiness/scripts";
import { ER_STARTER_VOCABULARY } from "../../sims/evolution-readiness/starter-vocabulary";
import { SIMS } from "../../sims/index";
import { createSurface } from "../../surface";
import { erCurriculum } from "./index";
import { ER_RESOURCES } from "./resources";

const ON = { on: true, source: "build" } as const;
const SIM = "evolution-readiness";
// The page as a student opens it: the simulation and the page, no switch.
const merged = (page: string, extra = ""): string => mergeDefaults(`?sim=${SIM}&page=${page}${extra}`, SIM, ON).search;
const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });

let app: HTMLElement;
beforeEach(() => {
  document.head.replaceChildren();
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});
afterEach(() => {
  document.body.replaceChildren();
  setPageSearch(null);
});
let t = 1_797_000_000_000;
function erRecord(page: string): EvidenceRecord {
  const r = createRecord({ store: createMemoryStore([], SIM), now: () => (t += 1000), sessionId: "ap2-defaults", runLifecycle: erRunLifecycle });
  r.setRung(page);
  return r;
}

describe("plan 028 AP2: Evolution Readiness's defaults profile", () => {
  // Plan 030 EA (named edit; the owner's round-5 R5-merge, "Merge and leave intro=1 on for testing"): intro=1 appended
  // last, as in flood's profile. Was: no intro, the list ending at tour=1.
  // Plan 031, unit W5 (named edit; the owner, "Put storyboards and replay on for evo by default."; was "no drafts,
  // storyboard, opening ..." with "storyboard" in the not-contained list below): storyboard=1 after tour=1, in flood's order.
  // Plan 031 unit M (M1, named edit; the owner, 2026-12-15: "build for wildfire and evo, but not for Lab", reversing
  // D-change-my-mind = no): "cmm=1" after "notebook=1", in flood's order; "cmm" leaves the not-contained list.
  it("is flood's switches for evo's released members, in flood's order; no drafts, opening, ladder, fade or companion", () => {
    expect(DEFAULTS_PROFILE[SIM]!.map(([k, v]) => `${k}=${v}`)).toEqual([
      "claims=1", "statements=1", "situations=1", "glosses=1", "resources=1", "triads=1", "family=1", "starters=1", "nextpage=1",
      // Plan 031 iteration 2, I2-P1 (named edit): next=1 appended last (features/next-point.ts). Was ending "intro=1".
      // Plan 031, unit W5 (named edit): "storyboard=1" after "tour=1". Was "tour=1", "intro=1".
      "attach=1", "question=1", "context=1", "notebook=1", "cmm=1", "tour=1", "storyboard=1", "intro=1", "next=1",
    ]);
    const flood = DEFAULTS_PROFILE["flooding-model"]!.map(([k]) => k);
    const keys = DEFAULTS_PROFILE[SIM]!.map(([k]) => k);
    for (const k of keys) expect([k, flood.includes(k)]).toEqual([k, true]);
    expect(keys).toEqual(flood.filter((k) => keys.includes(k)));
    for (const k of ["drafts", "opening", "prove", "flood-ladder", "fade", "companion", "open", "ask", "revisit", "open-statements"]) expect([k, keys.includes(k)]).toEqual([k, false]);
  });

  it("with no switch in the address every switch of the profile reads on and drafts stays off; a switch the URL names wins", () => {
    expect(defaultsChoice(`?sim=${SIM}&page=a1p3`, undefined).on).toBe(true);
    const s = merged("a1p3");
    for (const on of [claimsOn, floodStatementsOn, floodSituationsOn, glossesOn, resourcesOn, triadsOn, startersOn, nextPageOn, attachOn, questionOn, notebookOn, tourOn]) expect([on.name, on(s)]).toEqual([on.name, true]);
    expect(new URLSearchParams(s).get("family")).toBe("1");
    expect(new URLSearchParams(s).get("context")).toBe("1");
    expect(draftsOn(s)).toBe(false);
    const off = merged("a1p3", "&context=0&notebook=");
    expect(new URLSearchParams(off).getAll("context")).toEqual(["0"]);
    expect(notebookOn(off)).toBe(false);
    // With the profile off (the Playwright build) the address is byte for byte its own.
    expect(mergeDefaults(`?sim=${SIM}&page=a1p3`, SIM, { on: false, source: "build" }).search).toBe(`?sim=${SIM}&page=a1p3`);
  });

  it("no member the profile mounts is refused as a draft", () => {
    const s = merged("a1p3");
    for (const m of ["statements", "triads", "claims", "wording", "starters", "glosses", "situations", "questions", "context", "resources"] as const) {
      expect([m, draftMembersRefusal(erCurriculum, [m], s, `${m}=1`)]).toEqual([m, null]);
    }
  });

  it("a1p3 with no switch: the deck is put up with all its slides, the question band, the statement card after a run, the starter; no \"[draft]\"", () => {
    const s = merged("a1p3");
    const r = erRecord("a1p3");
    const choice = contextChoice(SIM, "a1p3", r.entries(), s);
    expect(choice !== null && "deck" in choice && choice.deck.id).toBe("er-a1");
    const deck = (choice as { deck: Parameters<typeof resolveDeck>[0] }).deck;
    const slides = resolveDeck(deck, erCurriculum.context!, erCurriculum, s, false);
    expect(slideCount(slides)).toBe(deck.slides.length);
    expect(slides[0]!.picture!.images).toEqual(["/context/evolution-readiness/i1-1-photo.jpg"]);
    expect(slides.at(-1)!.kind).toBe("question");
    expect(JSON.stringify(slides)).not.toContain('"draft":true');

    app.className = "surface";
    mountQuestion({ root: app, curriculum: erCurriculum, record: r, page: "a1p3", search: s, debug: {} });
    expect(document.body.textContent).toContain("What do plants need to live?");
    const debug: Record<string, unknown> = {};
    // The family the profile's family=1 mounts (main.ts hands the card its siblings), so triads=1 is not refused.
    const family = { siblings: parseFamily(new URLSearchParams(s).get("family")!), dispatch: () => { const o = Promise.resolve({ ok: true, seq: 1 }); return { accepted: o, completed: o }; } };
    const card = mountFloodStatement({ sim: erAdapter as never, surface: createSurface(app), debug } as never, r, "a1p3", s, family as never);
    expect(card).not.toBeNull();
    r.appendStreamEvent(ev("ModelLoaded", { model: "five-sunlight-one-plant" }));
    r.appendStreamEvent(ev("OrganismsAdded", { species: "plants", count: 1, tick: 0, phase: "setup" }));
    r.appendStreamEvent(ev("ModelStarted", { tick: 0, phase: "setup" }));
    r.appendStreamEvent(ev("ModelStopped", { by: "student", tick: 1200, phase: "running" }));
    expect(card!.pose("ST-E-001")).not.toBeNull();
    expect(document.body.textContent).toContain("A plant needs the right amount of light to make flowers.");
    expect(starterOffer(ER_STARTER_VOCABULARY, erCurriculum.starters as never, s)!.draft).toBe(false);
    expect(Object.keys(debug).filter((k) => /Refused$/.test(k))).toEqual([]);
    expect(document.body.textContent).not.toContain("[draft]");
  });

  // Plan 028, unit AP2-approve (named edit; was "a3p2 with no switch: slide a3-1 shows its photo with alt \"\" (its alt row is
  // the one draft); nothing else of the deck is a draft": alt null): the alt row is approved (2026-12-11).
  it("a3p2 with no switch: slide a3-1 shows its photo with its approved alt text; nothing in the deck is a draft", () => {
    const s = merged("a3p2");
    const deck = erCurriculum.context!.decks.find((d) => d.page === "a3p2")!;
    const a31 = resolveDeck(deck, erCurriculum.context!, erCurriculum, s, false).find((x) => x.id === "a3-1")!;
    expect([a31.picture!.images, a31.alt]).toEqual([["/context/evolution-readiness/a3-1-photo.jpg"], { text: "A photo of many green leaves of one kind of plant on a black background. The leaves have different sizes and shapes.", draft: false }]);
  });

  it("after a run on a1p3 the resource card arrives unmarked; every card, the note and every nudge has words, unmarked", async () => {
    const s = merged("a1p3");
    const r = erRecord("a1p3");
    const debug: Record<string, unknown> = {};
    const dispatch = () => { const o = Promise.resolve({ ok: true, seq: 1 }); return { accepted: o, completed: o }; };
    const h = mountResources({ sim: SIMS[SIM] as never, debug: debug as never, surface: createSurface(app) }, r, "a1p3", s, { dispatch } as never)!;
    r.appendStreamEvent(ev("ModelStarted", {}));
    r.appendStreamEvent(ev("ModelReset", {}));
    await h.idle();
    expect([...app.querySelectorAll('[data-testid="resource-card"]')].map((x) => x.textContent)).toEqual(["Plants for shade and plants for sun"]);
    expect(debug.resourcesRefused).toBeUndefined();
    for (const c of ER_RESOURCES.filter((o): o is ResourceCard => o.kind === "card")) expect([c.id, cardLines(c, s, EVO_SCAFFOLD_WORDS)?.title.draft]).toEqual([c.id, false]);
    for (const row of EVO_SCAFFOLD_WORDS.filter((x) => /^W17-/.test(x.id))) expect([row.id, scaffoldWording(row.id, s, erCurriculum.wording)]).toEqual([row.id, { text: row.text, draft: false }]);
    expect(app.textContent).not.toContain("[draft]");
  });

  it("a10p9 with no switch: the notebook's words box mounts and a past claim offers \"Bring here\", unmarked", () => {
    const s = merged("a10p9");
    const r = erRecord("a1p3");
    r.append(planNewClaim(r.entries(), { text: "The plant in the brightest box grows the most flowers.", evidence: [] })!);
    r.setRung("a10p9");
    const w = mountFloodWords({ sim: SIMS[SIM] as never, surface: createSurface(app), debug: {} as never }, r, "a10p9", s);
    expect(w).not.toBeNull();
    expect(app.querySelector('[data-testid="claim-bring-here"]')!.textContent).toBe("Bring here");
    expect(app.textContent).not.toContain("[draft]");
  });

  // Plan 028, unit AP2-approve (named edit; was "tour=1 from the profile plays the 19 approved page tours; the two the
  // owner has not seen still need drafts=1": 19 tours, and 21 with &drafts=1): all 21 are approved (2026-12-11).
  it("tour=1 from the profile plays all 21 page tours, with or without drafts=1", () => {
    expect(merged("a1p3")).toContain("tour=1");
    expect(Object.keys(erScripts)).toHaveLength(21);
  });
});
