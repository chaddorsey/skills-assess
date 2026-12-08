// @vitest-environment jsdom
// Plan 019, unit F1: the common words box with an optional sentence starter (features/words-box.ts), and its flood
// mount (features/flood-words.ts). Without starters=1 the flood box is exactly the free-text box; with starters=1 and
// drafts=1 the starter shows, marked as a draft, fills the text, and the saved version carries its ids; free text alone
// carries none. The starter's words are flood's draft rows W-ST-* (OD3: the owner's alone; none approved).
import { FLOOD_STARTER_WORDS, type ThinkingEntry } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { floodCurriculum } from "../curricula/geo-flood-678/index";
import { SIMS } from "../sims/index";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { createSurface } from "../surface";
import { mountFloodWords } from "./flood-words";
import { planWordsSave, starterIn, starterOffer, starterSentence, startersOn } from "./words-box";

const PAGE = "a2p1";
const FLOOD = SIMS["flooding-model"]!;
const VOCAB = FLOOD.starterVocabulary!;
const WORDING = floodCurriculum.starters!;
const ON = "?sim=flooding-model&page=a2p1&facts=1&starters=1&drafts=1";

let t = 5_000;
const newRecord = (): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "f1-test", runLifecycle: floodRunLifecycle });
  r.setRung(PAGE);
  return r;
};
const thinking = (r: EvidenceRecord): ThinkingEntry[] => r.entries().filter((e): e is ThinkingEntry => e.kind === "thinking");

describe("the starter's words and ids", () => {
  it("flood declares OD3's ids, and every one has a draft row W-ST-*; no starter row is approved", () => {
    expect(VOCAB.variables.map((v) => v.id)).toEqual(["rain-amount", "storm-length", "starting-water-level", "levees", "time-period"]);
    expect(VOCAB.variables.every((v) => v.setting === v.id)).toBe(true);
    expect(VOCAB.outcomes).toEqual(["flooded-area", "river-stage"]);
    expect(VOCAB.directions).toEqual(SIMS["wildfire-model"]!.starterVocabulary!.directions);
    expect(WORDING.rows).toBe(FLOOD_STARTER_WORDS);
    const ids = new Set(WORDING.rows.map((r) => r.id));
    for (const v of VOCAB.variables) expect(ids.has(`W-ST-variable-${v.id}`), v.id).toBe(true);
    for (const o of VOCAB.outcomes) expect(ids.has(`W-ST-outcome-${o}`), o).toBe(true);
    for (const d of VOCAB.directions) expect(ids.has(`W-ST-direction-${d}`), d).toBe(true);
    // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: every row status "draft").
    expect(WORDING.rows.every((r) => r.status === "approved" && r.id.startsWith("W-ST-"))).toBe(true);
  });

  it("the offer: null without starters=1, without drafts=1 (every row is a draft), or without a member; with both, OD3's words, marked draft", () => {
    // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: "?facts=1&starters=1" in the null list, every row a draft): starters=1 alone now offers the
    // starter, unmarked.
    for (const s of ["?facts=1", "?facts=1&drafts=1", "?starters=true&drafts=1", "?Starters=1&drafts=1"]) expect(starterOffer(VOCAB, WORDING, s), s).toBeNull();
    expect(starterOffer(VOCAB, WORDING, "?facts=1&starters=1")?.draft).toBe(false);
    expect(starterOffer(null, WORDING, ON)).toBeNull();
    expect(starterOffer(VOCAB, null, ON)).toBeNull();
    expect(startersOn(ON)).toBe(true);
    const o = starterOffer(VOCAB, WORDING, ON)!;
    // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: o.draft true).
    expect(o.draft).toBe(false);
    expect(o.variables.map((c) => c.text)).toEqual(["the amount of rain", "how long the storm lasts", "the starting water level", "levees", "the time period"]);
    expect(o.outcomes.map((c) => c.text)).toEqual(["the flooded area", "how high the river gets"]);
    expect(o.directions.map((c) => c.text)).toEqual(["increase", "decrease", "stay the same"]);
    expect(starterSentence(o, { variable: "rain-amount", outcome: "flooded-area", direction: "increase" })).toBe("If I increase the amount of rain, then the flooded area will increase.");
    // A declared id with no row is a programming error.
    expect(() => starterOffer({ ...VOCAB, outcomes: ["depth"] }, WORDING, ON)).toThrow(/no wording row W-ST-outcome-depth/);
  });

  it("starterIn: every id must be declared", () => {
    expect(starterIn(VOCAB, { variable: "levees", outcome: "river-stage", direction: "decrease" })).toBe(true);
    expect(starterIn(VOCAB, { variable: "drought", outcome: "river-stage", direction: "decrease" })).toBe(false);
    expect(starterIn(VOCAB, { variable: "levees", outcome: "spread", direction: "decrease" })).toBe(false);
    expect(starterIn(VOCAB, { variable: "levees", outcome: "river-stage", direction: "up" })).toBe(false);
  });

  it("planWordsSave: free text carries no starter; a starter is carried; a change of starter alone is a new version", () => {
    const r = newRecord();
    const free = planWordsSave(r.entries(), { text: "Rain floods it.", evidence: [], starter: null })!;
    expect("starter" in free).toBe(false);
    r.append(free);
    const s = { variable: "rain-amount", outcome: "flooded-area", direction: "increase" };
    const same = planWordsSave(r.entries(), { text: "Rain floods it.", evidence: [], starter: s })!;
    expect(same).toMatchObject({ version: 2, previousSeq: thinking(r)[0]!.seq, text: "Rain floods it.", frame: null, starter: s });
    r.append(same);
    expect(planWordsSave(r.entries(), { text: "Rain floods it.", evidence: [], starter: s })).toBeNull();
    const back = planWordsSave(r.entries(), { text: "Rain floods it.", evidence: [], starter: null })!;
    expect(back.version).toBe(3);
    expect("starter" in back).toBe(false);
  });
});

describe("the flood box with and without the starter", () => {
  let app: HTMLElement;
  beforeEach(() => {
    document.body.replaceChildren();
    app = document.createElement("div");
    document.body.append(app);
  });
  const ctxFor = (key: string) => ({ sim: { key } as never, surface: createSurface(app), debug: {} as never });
  const html = (search: string): string => {
    document.body.replaceChildren();
    app = document.createElement("div");
    document.body.append(app);
    mountFloodWords(ctxFor("flooding-model"), newRecord(), PAGE, search);
    return app.outerHTML;
  };

  it("without starters=1 (or without drafts=1) the box's DOM is the free-text box's, byte for byte", () => {
    const base = html("?facts=1");
    // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: "?facts=1&starters=1" also equal to the free-text box): starters=1 alone now shows the starter,
    // the same DOM as with drafts=1.
    for (const s of ["?facts=1&drafts=1", "?facts=1&starters=0&drafts=1"]) expect(html(s), s).toBe(base);
    expect(base).not.toContain("starter");
    const box = app.querySelector('[data-testid="flood-words"]')!;
    expect(Array.from(box.children).map((c) => c.tagName.toLowerCase())).toEqual(["legend", "label", "textarea", "label", "select", "button", "span"]);
    expect(html(ON)).not.toBe(base);
    expect(html("?facts=1&starters=1")).toBe(html(ON));
  });

  it("on wildfire, even with starters=1 and drafts=1: nothing mounted", () => {
    const ctx = ctxFor("wildfire-model");
    expect(mountFloodWords(ctx, newRecord(), PAGE, "?facts=1&starters=1&drafts=1")).toBeNull();
    expect(app.querySelector('[data-testid="flood-words"]')).toBeNull();
    expect(Object.keys(ctx.debug)).toEqual([]);
  });

  it("with starters=1 and drafts=1: marked draft; choosing fills the sentence; the save carries the ids; a hand edit drops them; reload restores", () => {
    const ctx = ctxFor("flooding-model");
    const r = newRecord();
    const box = mountFloodWords(ctx, r, PAGE, ON)!;
    const q = <T extends Element>(id: string): T => app.querySelector<T>(`[data-testid="${id}"]`)!;
    const fs = q<HTMLFieldSetElement>("flood-words-starter");
    // Unit M2 (owner's G2 marks, 2026-12-07, 5=A: the 45 draft rows approved; was: data-wording "draft" and the legend "Or start from a sentence [draft]"): unmarked.
    expect(fs.dataset.wording).toBeUndefined();
    expect(fs.querySelector("legend")!.textContent).toBe("Or start from a sentence");
    const area = q<HTMLTextAreaElement>("flood-words-text");
    const pick = (slot: string, v: string) => {
      const s = q<HTMLSelectElement>(`flood-words-starter-${slot}`);
      s.value = v;
      s.dispatchEvent(new Event("change", { bubbles: true }));
    };
    pick("variable", "storm-length");
    pick("outcome", "river-stage");
    expect(area.value).toBe("");
    pick("direction", "increase");
    expect(area.value).toBe("If I increase how long the storm lasts, then how high the river gets will increase.");
    expect(box.starter()).toEqual({ variable: "storm-length", outcome: "river-stage", direction: "increase" });
    q<HTMLButtonElement>("flood-words-save").click();
    let v = thinking(r);
    expect(v).toHaveLength(1);
    expect(v[0]).toMatchObject({ text: area.value, frame: null, starter: { variable: "storm-length", outcome: "river-stage", direction: "increase" } });
    expect(starterIn(VOCAB, v[0]!.starter!)).toBe(true);

    // Reload: the starter comes back with the words.
    document.body.replaceChildren();
    app = document.createElement("div");
    document.body.append(app);
    const again = mountFloodWords(ctxFor("flooding-model"), r, PAGE, ON)!;
    expect(again.starter()).toEqual({ variable: "storm-length", outcome: "river-stage", direction: "increase" });
    expect(q<HTMLSelectElement>("flood-words-starter-outcome").value).toBe("river-stage");

    // A hand edit makes the words the student's own: no starter.
    const area2 = q<HTMLTextAreaElement>("flood-words-text");
    area2.value = "A longer storm makes the river rise.";
    area2.dispatchEvent(new Event("input", { bubbles: true }));
    expect(again.starter()).toBeNull();
    expect(q<HTMLSelectElement>("flood-words-starter-variable").value).toBe("");
    q<HTMLButtonElement>("flood-words-save").click();
    v = thinking(r);
    expect(v).toHaveLength(2);
    expect(v[1]!.text).toBe("A longer storm makes the river rise.");
    expect("starter" in v[1]!).toBe(false);
    expect(r.entries().some((e) => e.kind === "action-dispatched")).toBe(false);
  });
});
