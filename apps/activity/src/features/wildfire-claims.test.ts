// @vitest-environment jsdom
// Plan 020, unit WF3 (docs/completion/020-WF3.md; plan 025 round 6, WF-claims): the claim cards on wildfire, the same
// component as flood's, mounted as main.ts's engine `thinking` mount does: `mountWildfireClaims`, and wildfire's own
// thinking box only when it returns null. Without notebook=1 the page is byte-identical to the page before WF3 (the box
// alone). With it: write, Save (a card, the box cleared), Still investigating, attach a saved run, Make this a Claim, edit
// in place; no run slot, no question, no sub-questions; the storyboard's Add; activities; and old records.
import { type EvidenceEntry, type SavedEntry, type ThinkingEntry } from "@hazbot/contracts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { claimsOf } from "../evidence/claims";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { itemOf, NOT_REPRODUCIBLE_BEFORE_REPLAY } from "../evidence/saved";
import { createMemoryStore } from "../evidence/store";
import { SIMS } from "../sims/index";
import { wildfireRunLifecycle } from "../sims/wildfire-model/run-lifecycle";
import { createSurface } from "../surface";
import { mountThinking } from "./thinking";
import { mountWildfireClaims, wildfireActivityOf, wildfireClaimCardsOn, WILDFIRE_WORDS_NAME } from "./wildfire-claims";
import { CLAIM_CARDS_STYLE_ID } from "./claim-cards";
import { createStorySources } from "../storyboard/sources";
import { wildfireStoryViews } from "../storyboard/views";

const PAGE = "a2p4";
const BASE = "?sim=wildfire-model&page=a2p4&engine=causal";
const ON = `${BASE}&notebook=1`;
const SIM = SIMS["wildfire-model"]!;

// As a2p4's run looked live (2026-12-10; the same data as storyboard/wildfire.test.ts).
const START = {
  zones: [
    { vegetation: "Shrub", terrainType: "Plains", droughtLevel: "Mild Drought" },
    { vegetation: "Shrub", terrainType: "Plains", droughtLevel: "Mild Drought" },
  ],
  wind: { speed: 0, direction: 0, scaleFactor: 0.2 },
  sparks: [
    { x: 0.24, y: 0.42, zoneIdx: 0 },
    { x: 0.78, y: 0.42, zoneIdx: 1 },
  ],
};
const END = {
  reason: "ByItself",
  outcome: {
    durationMinutes: 4029.8104,
    durationHours: 67.1635,
    zones: [
      { zoneIndex: 0, burnPercentage: 4.7366, burnedAcres: 5262.8558, burnRates: [0.0114, 0.2, 0.3757, 0.1], maxBurnRate: 0.3757, timeOfMaxBurnRate: 53 },
      { zoneIndex: 1, burnPercentage: 5.0105, burnedAcres: 5475.2066, burnRates: [0.0116, 0.4051, 0.2], maxBurnRate: 0.4051, timeOfMaxBurnRate: 51 },
    ],
    towns: [],
  },
};

let t = 90_000;
const newRecord = (page = PAGE): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "wildfire-model"), now: () => ++t, sessionId: "wf3-dom", runLifecycle: wildfireRunLifecycle });
  r.setRung(page);
  return r;
};
const ev = (r: EvidenceRecord, name: string, data: unknown = {}) => r.appendStreamEvent({ name, data, at: 0 })!;
const savedRun = (r: EvidenceRecord): SavedEntry => {
  const start = ev(r, "SimulationStarted", START);
  ev(r, "SimulationEnded", END);
  const id = itemOf(r.entries(), start.seq, null)!;
  return r.append({ kind: "saved", ...id, pieces: ["picture"], reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY }) as SavedEntry;
};
const kinds = (r: EvidenceRecord, kind: string): EvidenceEntry[] => r.entries().filter((e) => e.kind === kind);

let app: HTMLElement;
const fresh = (): void => {
  document.head.replaceChildren();
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
};
beforeEach(fresh);
const ctxFor = () => ({ sim: SIM as never, surface: createSurface(app), debug: {} as Record<string, unknown> }) as never as Parameters<typeof mountWildfireClaims>[0] & { debug: Record<string, unknown> };
const q = <E extends Element = HTMLElement>(sel: string, root: ParentNode = app): E => root.querySelector<E>(sel)!;
const qa = (sel: string, root: ParentNode = app): HTMLElement[] => [...root.querySelectorAll<HTMLElement>(sel)];
const tid = (id: string, root: ParentNode = app) => q(`[data-testid="${id}"]`, root);
const card = (claim: string) => q(`[data-testid="claim-card"][data-claim="${claim}"]`);

// main.ts's engine `thinking` mount (plan 020 WF3): the cards, else wildfire's own box. `before`: the mount before WF3.
function mount(r: EvidenceRecord, search: string, o: { before?: boolean; add?: (item: unknown) => void } = {}) {
  const ctx = ctxFor();
  if (o.before) {
    mountThinking(ctx as never, r);
    return { ctx, claims: null };
  }
  const claims = mountWildfireClaims(ctx, r, PAGE, search, o.add ? { addToStoryboard: o.add as never } : {});
  if (!claims) mountThinking(ctx as never, r);
  return { ctx, claims };
}
const write = (text: string): void => {
  (tid(`${WILDFIRE_WORDS_NAME}-text`) as HTMLTextAreaElement).value = text;
  tid(`${WILDFIRE_WORDS_NAME}-save`).click();
};
const attach = (claim: string, item: string): void => {
  tid(`${claim}-attach-open`, card(claim)).click();
  const box = q<HTMLSelectElement>(`[data-testid="${claim}-picker-run"]`, card(claim));
  // Plan 031 unit H (H2, named edit): the run pulldown of the pulldown-add chooser (was: the run's checkbox).
  box.value = item;
  box.dispatchEvent(new Event("change"));
  const stance = q<HTMLSelectElement>(`[data-testid="${claim}-picker-stance"]`, card(claim));
  stance.value = "supports";
  stance.dispatchEvent(new Event("change"));
  tid(`${claim}-picker-attach`, card(claim)).click();
};
// A wildfire record from before the cards: two versions of the think box (one framed, with a because), a maybe, and a
// saved run attached to the latest idea.
const oldRecord = (): { r: EvidenceRecord; item: SavedEntry } => {
  const r = newRecord();
  const v1 = r.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "If I increase wind speed, then the fire's spread will increase.", because: "wind pushes it", frame: { variable: "wind-speed", outcome: "spread", direction: "increase" }, evidence: [], ideaSource: "student", kept: false });
  const item = savedRun(r);
  const v2 = r.append({ kind: "thinking", box: "think", version: 2, previousSeq: v1.seq, text: "Wind makes it spread faster uphill.", because: "", frame: null, evidence: [], ideaSource: "student", kept: false });
  r.append({ kind: "thinking", box: "maybe", version: 1, previousSeq: null, text: "maybe the slope matters", because: "", frame: null, evidence: [], ideaSource: "student", kept: false });
  r.append({ kind: "attachment", op: "attach", item: item.item, thinkingSeq: v2.seq, stance: "supports" } as never);
  return { r, item };
};

describe("without notebook=1 wildfire is byte-identical to the page before WF3", () => {
  for (const search of [BASE, `${BASE}&drafts=1&defaults=on`, `${BASE}&notebook=0`, `${BASE}&notebook=true&storyboard=1`, "?engine=causal"]) {
    it(`"${search}": wildfire's own box; the same bytes, debug keys and record`, () => {
      const a = newRecord();
      const old = mount(a, search, { before: true });
      const bytes = document.documentElement.outerHTML;
      const keys = Object.keys(old.ctx.debug);
      fresh();
      const b = newRecord();
      const { ctx, claims } = mount(b, search);
      expect(claims).toBeNull();
      expect(wildfireClaimCardsOn(search)).toBe(false);
      expect(document.documentElement.outerHTML).toBe(bytes);
      expect(Object.keys(ctx.debug)).toEqual(keys);
      expect(b.entries().length).toBe(a.entries().length);
      expect(document.getElementById(CLAIM_CARDS_STYLE_ID)).toBeNull();
      expect(tid("thinking-save-think")).not.toBeNull();
    });
  }
  it("an old record without the switch: the box restores its idea, as before", () => {
    const { r } = oldRecord();
    const n = r.entries().length;
    mount(r, BASE);
    expect((tid("thinking-text") as HTMLTextAreaElement).value).toBe("Wind makes it spread faster uphill.");
    expect((tid("thinking-maybe") as HTMLTextAreaElement).value).toBe("maybe the slope matters");
    expect(r.entries().length).toBe(n);
  });
});

describe("with notebook=1: the claim cards in wildfire's thinking region", () => {
  it("the common words box in card mode replaces wildfire's box: no frame, no maybe, no run slot; the region keeps its marks", () => {
    const r = newRecord();
    const { claims } = mount(r, ON);
    expect(claims).not.toBeNull();
    expect(tid("thinking-save-think")).toBeNull();
    expect(tid("thinking-maybe")).toBeNull();
    expect(tid(`${WILDFIRE_WORDS_NAME}-run`)).toBeNull();
    expect(qa("label").map((l) => l.textContent)).toEqual(["Write what you think."]);
    // Plan 031 unit N (N3, N5; named edit): the claim-making section's words (was "Save" and "What I think").
    expect(tid(`${WILDFIRE_WORDS_NAME}-save`).textContent).toBe("Investigate my claim");
    expect(q("legend").textContent).toBe("Make a claim");
    expect(app.dataset.engine).toBe("causal");
    const region = q(".surface-thinking");
    expect(region.getAttribute("role")).toBe("region");
    expect(region.getAttribute("aria-label")).toBe("What I think so far");
    // CL1's no-question mode: no sub-questions, no attach-to-question row.
    expect(tid("claim-subqs").hidden).toBe(true);
    expect(tid("claim-subq-add")).toBeNull();
  });

  // Plan 031 unit N (N5; named edit): the new statement is pinned, "I think" (was "I claim").
  it("write, Investigate my claim: a pinned card (I think) and the box clears; the entry carries a claim id and no frame, no run", () => {
    const r = newRecord();
    mount(r, ON);
    tid(`${WILDFIRE_WORDS_NAME}-save`).click();
    expect(tid(`${WILDFIRE_WORDS_NAME}-status`).textContent).toBe("Write something first.");
    expect(kinds(r, "thinking")).toHaveLength(0);
    write("Stronger wind makes the fire spread farther.");
    expect((tid(`${WILDFIRE_WORDS_NAME}-text`) as HTMLTextAreaElement).value).toBe("");
    expect(tid(`${WILDFIRE_WORDS_NAME}-status`).textContent).toBe("Saved.");
    expect(card("claim-1").dataset.form).toBe("think");
    expect(tid("claim-form", card("claim-1")).textContent).toBe("I think");
    expect(tid("claim-text", card("claim-1")).textContent).toBe("Stronger wind makes the fire spread farther.");
    expect(kinds(r, "thinking")).toMatchObject([{ box: "think", version: 1, previousSeq: null, claim: "claim-1", form: "think", frame: null, because: "", evidence: [], rung: PAGE }]);
    expect(tid("claim-attach-row", card("claim-1"))).toBeNull();
  });

  // Plan 031 unit N (N5, N6; named edit): the statement is pinned when written (was: "I claim", then "Still
  // investigating"); "Post My Claim" in place of "Make this a Claim".
  it("pinned as I think when written; a saved run attached; Post My Claim; edit in place keeps the id and the run", () => {
    const r = newRecord();
    const item = savedRun(r);
    mount(r, ON);
    write("Wind matters more than slope.");
    expect(card("claim-1").dataset.form).toBe("think");
    expect(card("claim-1").parentElement!.dataset.testid).toBe("claim-pinned");
    expect(tid("claim-make", card("claim-1")).hidden).toBe(true);
    attach("claim-1", item.item);
    expect(kinds(r, "attachment")).toHaveLength(1);
    expect(tid("claim-make", card("claim-1")).hidden).toBe(false);
    expect(qa('[data-testid="claim-chip"]', card("claim-1")).map((x) => x.textContent)).toEqual(["Run 1, Activity 2, page 4"]);
    tid("claim-make", card("claim-1")).click();
    expect(card("claim-1").dataset.form).toBe("claim");
    expect(card("claim-1").parentElement!.dataset.testid).toBe("claim-list");
    // Edit in place: no run slot in the edit (wildfire's box has none).
    tid("claim-edit", card("claim-1")).click();
    expect(tid("claim-edit-run", card("claim-1"))).toBeNull();
    const text = tid("claim-edit-text", card("claim-1")) as HTMLTextAreaElement;
    expect(text.value).toBe("Wind matters more than slope.");
    text.value = "Wind matters more than slope on a2p4.";
    text.dispatchEvent(new Event("input", { bubbles: true }));
    tid("claim-edit-save", card("claim-1")).click();
    // Amendment 76: the statement has an attachment, so the ask comes first; keep it with the new words.
    const keep = q<HTMLButtonElement>('[data-testid$="ask-keep"]', card("claim-1"));
    expect(keep).not.toBeNull();
    keep.click();
    const versions = (kinds(r, "thinking") as ThinkingEntry[]).filter((e) => e.claim === "claim-1");
    expect(versions.map((e) => [e.version, e.form, e.text])).toEqual([
      [1, "think", "Wind matters more than slope."],
      [2, "claim", "Wind matters more than slope."],
      [3, "claim", "Wind matters more than slope on a2p4."],
    ]);
    expect(tid("claim-text", card("claim-1")).textContent).toBe("Wind matters more than slope on a2p4.");
    expect(qa('[data-testid="claim-chip"]', card("claim-1")).map((x) => x.dataset.item)).toEqual([item.item]);
    expect(claimsOf(r.entries()).map((c) => c.claim)).toEqual(["claim-1"]);
  });

  it("Add to storyboard: each card has the button, which hands the storyboard the statement's id", () => {
    const r = newRecord();
    const add = vi.fn();
    mount(r, `${ON}&storyboard=1`, { add });
    write("Dry grass burns fastest.");
    const b = tid("story-add", card("claim-1"));
    expect(b.dataset.storyKind).toBe("claim");
    b.click();
    expect(add).toHaveBeenCalledWith({ kind: "claim", ref: "claim-1" });
  });

  it("the storyboard's sources list a wildfire claim, with the saved run attached to it as its run", () => {
    const r = newRecord();
    const item = savedRun(r);
    mount(r, ON);
    write("Wind matters more than slope.");
    attach("claim-1", item.item);
    const sources = createStorySources({ record: r, sim: SIM as never, page: PAGE, search: ON, views: wildfireStoryViews });
    // Plan 031 unit N (named edit): pinned, so "think" (was "claim").
    expect(sources.claims()).toEqual([{ ref: "claim-1", text: "Wind matters more than slope.", state: "think", runs: [item.item], where: expect.any(String) }]);
    expect(sources.claim("claim-1")!.where).toBe("Activity 2, page 4");
  });

  it("activities: a2p3, a2p4 and a2p5 are Activity 2; a claim from Activity 3 is in Past activities", () => {
    const of = wildfireActivityOf(SIM);
    expect(["a2p3", "a2p4", "a2p5", "a3p2", "open-x"].map(of)).toEqual(["activity-2", "activity-2", "activity-2", "activity-3", "open-x"]);
    const r = newRecord("a3p2");
    r.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "Grass fires burn fast.", because: "", frame: null, evidence: [], ideaSource: "student", kept: false, claim: "claim-1", form: "claim" });
    r.setRung("a2p3");
    r.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "Two sparks, two fires.", because: "", frame: null, evidence: [], ideaSource: "student", kept: false, claim: "claim-2", form: "claim" });
    r.setRung(PAGE);
    const { ctx } = mount(r, ON);
    const status = (ctx.debug.claims as { status(): { claims: string[]; past: string[] } }).status();
    expect(status.claims).toEqual(["claim-2"]);
    expect(status.past).toEqual(["claim-1"]);
  });
});

describe("old records (thinking entries without claim ids)", () => {
  it("with notebook=1: nothing is written or adopted; no card; the box starts empty; a new claim is claim-1 after them", () => {
    const { r } = oldRecord();
    const before = JSON.stringify(r.entries());
    const { ctx } = mount(r, ON);
    expect(JSON.stringify(r.entries())).toBe(before);
    expect(qa('[data-testid="claim-card"]')).toEqual([]);
    expect((tid(`${WILDFIRE_WORDS_NAME}-text`) as HTMLTextAreaElement).value).toBe("");
    write("Wind and slope together.");
    const last = r.entries().at(-1) as ThinkingEntry;
    expect(last).toMatchObject({ kind: "thinking", box: "think", version: 1, previousSeq: null, claim: "claim-1", form: "think" }); // plan 031 N5: was "claim"
    // The old entries are unchanged and still in the record, before it.
    expect(JSON.stringify(r.entries().slice(0, -1))).toBe(before);
    expect((ctx.debug.claims as { status(): { cards: { claim: string }[] } }).status().cards.map((c) => c.claim)).toEqual(["claim-1"]);
  });
  it("after the cards, without notebook=1: wildfire's box restores the HIGHEST think version on the page (thinking.ts `latestVersions`), here the old idea's version 2, not claim-1's version 1", () => {
    const { r } = oldRecord();
    mount(r, ON);
    write("Wind and slope together.");
    fresh();
    mount(r, BASE);
    expect((tid("thinking-text") as HTMLTextAreaElement).value).toBe("Wind makes it spread faster uphill.");
    // A record with cards only: the box restores a card's highest version (it reads every think version as its own).
    fresh();
    const c = newRecord();
    mount(c, ON);
    write("Only a card.");
    fresh();
    mount(c, BASE);
    expect((tid("thinking-text") as HTMLTextAreaElement).value).toBe("Only a card.");
  });
});
