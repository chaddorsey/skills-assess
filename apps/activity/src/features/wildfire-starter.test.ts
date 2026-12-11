// @vitest-environment jsdom
// Plan 020, unit WF7 (docs/completion/020-WF7.md; plan 020, "The owner approves building wildfire's starter (WE-4) on the
// best guesses (2026-12-11, verbatim)": "build it"): the optional sentence starter under wildfire's claim-card box, the
// same component as flood's (features/words-box.ts), with the same lists on a2p3, a2p4 and a2p5 (D-4 A). Its words are
// the approved rows W-ST-W-*; its ids the adapter's starterVocabulary (the frame's, less wind direction and intensity:
// D-3 B). A card made with it records `starter: {variable, outcome, direction}`, flood's shape. Without notebook=1, or
// without starters=1, the page is byte-identical to the page before WF7.
import { WILDFIRE_STARTER_WORDS, type ThinkingEntry } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { wildfireCurriculum } from "../curricula/wildfire-830/index";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { SIMS } from "../sims/index";
import { wildfireRunLifecycle } from "../sims/wildfire-model/run-lifecycle";
import { createSurface } from "../surface";
import { mountThinking } from "./thinking";
import { mountWildfireClaims, WILDFIRE_WORDS_NAME } from "./wildfire-claims";

const SIM = SIMS["wildfire-model"]!;
const W = WILDFIRE_WORDS_NAME;
const search = (page: string, extra = "") => `?sim=wildfire-model&page=${page}&engine=causal${extra}`;

let t = 70_000;
const newRecord = (page: string): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "wildfire-model"), now: () => ++t, sessionId: "wf7-dom", runLifecycle: wildfireRunLifecycle });
  r.setRung(page);
  return r;
};
let app: HTMLElement;
const fresh = (): void => {
  document.head.replaceChildren();
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
};
beforeEach(fresh);
const ctxFor = () => ({ sim: SIM as never, surface: createSurface(app), debug: {} as Record<string, unknown> }) as never as Parameters<typeof mountWildfireClaims>[0];
const mount = (r: EvidenceRecord, page: string, s: string) => {
  const ctx = ctxFor();
  const claims = mountWildfireClaims(ctx, r, page, s);
  if (!claims) mountThinking(ctx as never, r);
  return claims;
};
const tid = <E extends HTMLElement = HTMLElement>(id: string): E | null => app.querySelector<E>(`[data-testid="${id}"]`);
const options = (slot: string) => [...tid<HTMLSelectElement>(`${W}-starter-${slot}`)!.options].map((o) => [o.value, o.textContent]);
const choose = (slot: string, value: string) => {
  const s = tid<HTMLSelectElement>(`${W}-starter-${slot}`)!;
  s.value = value;
  s.dispatchEvent(new Event("change"));
};
const thinking = (r: EvidenceRecord) => r.entries().filter((e): e is ThinkingEntry => e.kind === "thinking");

describe("WF7: wildfire's starter under the card box (notebook=1 and starters=1)", () => {
  for (const page of ["a2p3", "a2p4", "a2p5"]) {
    it(`${page}: the starter renders with the approved words and the same lists, in order`, () => {
      expect(mount(newRecord(page), page, search(page, "&notebook=1&starters=1"))).not.toBeNull();
      const fs = tid(`${W}-starter`)!;
      expect(fs).not.toBeNull();
      expect(fs.dataset.wording).toBeUndefined();
      expect(fs.textContent).toContain("Or start from a sentence");
      expect([...fs.querySelectorAll("label")].map((l) => l.textContent)).toEqual(["If I increase", "then", "will"]);
      expect(options("variable")).toEqual([
        ["", "choose…"],
        ["drought", "drought"],
        ["wind-speed", "wind speed"],
        ["terrain", "terrain steepness"],
        ["vegetation", "vegetation"],
        ["spark-position", "the spark's position"],
      ]);
      expect(options("outcome")).toEqual([
        ["", "choose…"],
        ["spread", "the fire's spread"],
        ["burned-area", "the area burned"],
      ]);
      expect(options("direction")).toEqual([
        ["", "choose…"],
        ["increase", "increase"],
        ["decrease", "decrease"],
        ["stay-the-same", "stay the same"],
      ]);
      // The two left-out words are offered nowhere (D-3 B).
      expect(app.innerHTML).not.toMatch(/wind direction|wind-direction|intensity/);
    });
  }

  it("the words are approved rows, shown without drafts=1, and the curriculum's member names them", () => {
    expect(wildfireCurriculum.starters).toEqual({ prefix: "W-ST-W-", rows: WILDFIRE_STARTER_WORDS });
    expect(WILDFIRE_STARTER_WORDS.every((r) => r.status === "approved")).toBe(true);
    expect(WILDFIRE_STARTER_WORDS.map((r) => r.text)).not.toContain("wind direction");
    expect(WILDFIRE_STARTER_WORDS.map((r) => r.text)).not.toContain("the fire's intensity");
    mount(newRecord("a2p4"), "a2p4", search("a2p4", "&notebook=1&starters=1&drafts=1"));
    expect(tid(`${W}-starter`)!.dataset.wording).toBeUndefined();
    expect(app.textContent).not.toContain("[draft]");
  });

  it("choosing all three fills the sentence; saving makes a card that records the choices in flood's shape; free text records none", () => {
    const r = newRecord("a2p4");
    mount(r, "a2p4", search("a2p4", "&notebook=1&starters=1"));
    const area = tid<HTMLTextAreaElement>(`${W}-text`)!;
    choose("variable", "terrain");
    choose("outcome", "spread");
    expect(area.value).toBe("");
    choose("direction", "increase");
    expect(area.value).toBe("If I increase terrain steepness, then the fire's spread will increase.");
    tid(`${W}-save`)!.click();
    const [v] = thinking(r);
    expect(v).toMatchObject({ box: "think", version: 1, claim: "claim-1", frame: null, text: "If I increase terrain steepness, then the fire's spread will increase." });
    expect(v!.starter).toEqual({ variable: "terrain", outcome: "spread", direction: "increase" });
    expect(Object.keys(v!.starter!)).toEqual(["variable", "outcome", "direction"]);
    // The box clears and the lists go back to "choose…".
    expect(area.value).toBe("");
    // Free text: no starter.
    area.value = "Steeper slopes make the fire spread faster.";
    area.dispatchEvent(new Event("input"));
    tid(`${W}-save`)!.click();
    expect("starter" in thinking(r)[1]!).toBe(false);
  });

  it("a hand edit of the sentence drops the starter (the words become the student's own)", () => {
    const r = newRecord("a2p3");
    mount(r, "a2p3", search("a2p3", "&notebook=1&starters=1"));
    choose("variable", "drought");
    choose("outcome", "burned-area");
    choose("direction", "decrease");
    const area = tid<HTMLTextAreaElement>(`${W}-text`)!;
    area.value = `${area.value} because it is wet`;
    area.dispatchEvent(new Event("input"));
    tid(`${W}-save`)!.click();
    expect("starter" in thinking(r)[0]!).toBe(false);
  });
});

describe("WF7: without notebook=1 or without starters=1, byte-identical to the page before WF7", () => {
  // Before WF7 the card box was mounted with `starter: null`: the DOM of starters=0 now, as the page with notebook=1 had.
  for (const page of ["a2p3", "a2p4", "a2p5"]) {
    it(`${page}: notebook=1 without starters=1 is the free-text card box (the same bytes as starters=0)`, () => {
      mount(newRecord(page), page, search(page, "&notebook=1"));
      const bytes = document.documentElement.outerHTML;
      expect(tid(`${W}-starter`)).toBeNull();
      fresh();
      mount(newRecord(page), page, search(page, "&notebook=1&starters=0"));
      expect(document.documentElement.outerHTML).toBe(bytes);
    });
    it(`${page}: starters=1 without notebook=1 is wildfire's own thinking box, the same bytes as without starters=1`, () => {
      expect(mount(newRecord(page), page, search(page))).toBeNull();
      const bytes = document.documentElement.outerHTML;
      fresh();
      expect(mount(newRecord(page), page, search(page, "&starters=1"))).toBeNull();
      expect(document.documentElement.outerHTML).toBe(bytes);
      expect(tid(`${W}-starter`)).toBeNull();
    });
  }
});
