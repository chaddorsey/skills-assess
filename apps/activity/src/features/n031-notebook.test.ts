// @vitest-environment jsdom
// Plan 031, unit N (docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md N1-N8; docs/completion/031-N.md):
// pinned claims at the centre, through the REAL mounts (flood's words box and claim cards, mountFloodWords; the notebook,
// mountNotebook; the triad poser, createTriadPoser; wildfire's claim cards, mountWildfireClaims), in a real DOM, with
// synthetic records. One describe per N-point.
import { FLOOD_SIGN_WORDINGS, FLOOD_STATEMENTS, FLOOD_TRIADS, NOTEBOOK_WORDS, type ActionRequest, type EvidenceEntry, type StreamEvent, type ThinkingEntry } from "@hazbot/contracts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { adaptationsOf, wroteOn } from "../evidence/arc-stages";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { recordSignPick } from "../evidence/sign-pick";
import { createMemoryStore } from "../evidence/store";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { SIMS } from "../sims/index";
import { createSurface } from "../surface";
import type { DebugHandle } from "../main";
import { pickNotePlace } from "./family";
import { floodRunOpen } from "./flood-statement";
import { mountFloodWords } from "./flood-words";
import { mountNotebook } from "./notebook";
import { ARC_PAGE_ANCHORS, pageAnchorRect } from "./page-anchors";
import { citedDraft, posingDraft, wonderDraft } from "./statement";
import { createTriadPoser } from "./statement-family";
import { mountWildfireClaims } from "./wildfire-claims";

const PAGE = "a2p1";
const ON = "?sim=flooding-model&page=a2p1&facts=1&attach=1&notebook=1&question=1&storyboard=1";
const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const started = ev("SimulationStarted", { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] });
const ended = ev("SimulationEnded", { reason: "ByItself", outcome: { timeInDays: 14, floodAreaAcres: 0, baselineGaugeReadings: [], finalGaugeReadings: [] } });

let t = 31_000;
const newRecord = (page = PAGE): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "n031", runLifecycle: floodRunLifecycle });
  r.setRung(page);
  return r;
};
const run = (r: EvidenceRecord): void => {
  r.appendStreamEvent(started);
  r.appendStreamEvent(ended);
  r.appendStreamEvent(ev("SimulationRestarted"));
};
const thinking = (r: EvidenceRecord): ThinkingEntry[] => r.entries().filter((e): e is ThinkingEntry => e.kind === "thinking");
const kinds = (r: EvidenceRecord, k: string): EvidenceEntry[] => r.entries().filter((e) => e.kind === k);
const flush = async (): Promise<void> => {
  await Promise.resolve();
  await Promise.resolve();
};

let app: HTMLElement;
beforeEach(() => {
  document.head.replaceChildren();
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});
const q = <E extends Element = HTMLElement>(sel: string, root: ParentNode = document): E => root.querySelector<E>(sel)!;
const qa = (sel: string, root: ParentNode = document): HTMLElement[] => [...root.querySelectorAll<HTMLElement>(sel)];
const tid = (id: string, root: ParentNode = document) => q(`[data-testid="${id}"]`, root);
const card = (claim: string) => q(`[data-testid="claim-card"][data-claim="${claim}"]`);
const write = (text: string, runNo = ""): void => {
  (tid("flood-words-text") as HTMLTextAreaElement).value = text;
  (tid("flood-words-run") as HTMLSelectElement).value = runNo;
  tid("flood-words-save").click();
};

// The flood page as main.ts builds it with the profile: the words box and the cards in the thinking region, a left
// column with a shelf, the notebook over both.
function floodPage(r: EvidenceRecord, search = ON, page = PAGE, add?: (item: unknown) => void) {
  const surface = createSurface(app);
  const debug = { events: () => [], messages: () => [], state: () => null, rectOf: () => ({ x: 0, y: 0, width: 0, height: 0 }) } as DebugHandle;
  const words = mountFloodWords({ sim: SIMS["flooding-model"] as never, surface, debug }, r, page, search, add ? { addToStoryboard: add as never } : {})!;
  const left = document.createElement("div");
  left.className = "surface-left";
  surface.root.append(left);
  left.append(surface.thinking);
  const shelf = document.createElement("section");
  shelf.className = "saved-runs";
  left.append(shelf);
  const notebook = mountNotebook({ column: left, claims: surface.thinking, shelf, search, debug })!;
  return { surface, words, notebook, debug };
}

describe("N1: three tabs, My Questions, My Claims, My Runs (real tabs)", () => {
  it("the tabs in the owner's order and words, roles and keys; My Claims opens first; My Questions holds the questions", () => {
    const r = newRecord();
    const { notebook } = floodPage(r);
    const tabs = qa('[data-testid="notebook-tabs"] > [role="tab"]');
    expect(tabs.map((x) => [x.dataset.testid, x.textContent, x.getAttribute("aria-selected")])).toEqual([
      ["notebook-tab-questions", "My Questions", "false"],
      ["notebook-tab-claims", "My Claims", "true"],
      ["notebook-tab-runs", "My Runs", "false"],
    ]);
    expect(tabs.map((x) => x.getAttribute("aria-controls"))).toEqual(["notebook-questions", "notebook-claims", "notebook-runs"]);
    expect(qa('[role="tabpanel"]').map((p) => [p.id, p.hidden])).toEqual([
      ["notebook-questions", true],
      ["notebook-claims", false],
      ["notebook-runs", true],
    ]);
    expect(tid("claim-questions").parentElement!.dataset.testid).toBe("notebook-questions");
    tabs[0]!.click();
    expect(notebook.tab()).toBe("questions");
    tabs[0]!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(notebook.tab()).toBe("claims");
    expect(document.activeElement).toBe(tabs[1]);
  });
});

describe("N2: My Questions: the central questions and sub-questions, from every page; into the storyboard's drawer", () => {
  it("the activity's question of every page visited, the sub-questions of every page; each added to the drawer once, automatically", () => {
    const r = newRecord("a1p7");
    r.setRung(PAGE);
    r.append({ kind: "sub-question", subQuestion: "subq-1", text: "Does a longer storm matter?" });
    const add = vi.fn();
    const { words } = floodPage(r, ON, PAGE, add);
    const items = words.cards!.status().questions;
    expect(items.map((x) => x.kind)).toEqual(["central", "central", "sub"]);
    // This page's activity first, then the earlier page's.
    expect(items[0]!.key).toBe("activity:a2");
    expect(items[1]!.key).toBe("activity:a1");
    expect(items[2]).toEqual({ kind: "sub", key: "subq-1", text: "Does a longer storm matter?" });
    expect(qa('[data-testid="claim-question"]').map((x) => x.dataset.questionKind)).toEqual(["central", "central", "sub"]);
    expect(add.mock.calls.map((c) => c[0])).toEqual(items.map((x) => ({ kind: "question", ref: x.key, text: x.text })));
    // A new sub-question is listed and added; the earlier ones are not added again.
    tid("claim-subq-add").click();
    (tid("claim-subq-input") as HTMLInputElement).value = "What about levees?";
    tid("claim-subq-form").dispatchEvent(new Event("submit", { cancelable: true }));
    expect(add.mock.calls.length).toBe(4);
    expect(add.mock.calls[3]![0]).toEqual({ kind: "question", ref: "subq-2", text: "What about levees?" });
    // Each has its own "Add to storyboard" button.
    expect(qa('[data-testid="claim-question"] [data-testid="story-add"]').map((b) => b.dataset.storyKind)).toEqual(["question", "question", "question", "question"]);
  });
  it("without question=1, no central question is listed", () => {
    const r = newRecord();
    const { words } = floodPage(r, "?sim=flooding-model&page=a2p1&facts=1&notebook=1");
    expect(words.cards!.status().questions).toEqual([]);
  });
});

describe("N3: no claim yet: the claim-making section open, labelled \"Make a claim\"", () => {
  it("the box is shown with the owner's label; neither accordion link shows", () => {
    const r = newRecord();
    floodPage(r);
    expect(tid("flood-words").hidden).toBe(false);
    expect(q("legend", tid("flood-words")).textContent).toBe("Make a claim");
    expect(tid("claim-make-another").hidden).toBe(true);
    expect(tid("claim-view-claims").hidden).toBe(true);
    expect(tid("claim-pinned").hidden).toBe(true);
  });
});

describe("N4: pinned claims fill My Claims; the two accordions exchange; My Posted Claims at the bottom", () => {
  it("Make another claim opens the box and collapses the pins to View my claims; and back; focus follows", () => {
    const r = newRecord();
    const { words } = floodPage(r);
    write("More rain makes a bigger flood.");
    expect(words.cards!.status().section).toBe("pins");
    expect([tid("claim-pinned").hidden, tid("flood-words").hidden, tid("claim-make-another").hidden, tid("claim-view-claims").hidden]).toEqual([false, true, false, true]);
    const more = tid("claim-make-another");
    expect([more.textContent, more.getAttribute("aria-expanded"), more.getAttribute("aria-controls")]).toEqual(["Make another claim", "false", "flood-words-box"]);
    more.click();
    expect(words.cards!.status().section).toBe("make");
    expect([tid("claim-pinned").hidden, tid("flood-words").hidden, tid("claim-make-another").hidden, tid("claim-view-claims").hidden]).toEqual([true, false, true, false]);
    expect(document.activeElement).toBe(tid("flood-words-text"));
    const view = tid("claim-view-claims");
    expect([view.textContent, view.getAttribute("aria-expanded"), view.getAttribute("aria-controls")]).toEqual(["View my claims", "false", "claim-pinned"]);
    // The links' order: View my claims above the pins, Make another claim between the pins and the box.
    const order = [...tid("thinking-region").children].map((c) => (c as HTMLElement).dataset.testid);
    expect(order.indexOf("claim-view-claims")).toBeLessThan(order.indexOf("claim-pinned"));
    expect(order.indexOf("claim-pinned")).toBeLessThan(order.indexOf("claim-make-another"));
    expect(order.indexOf("claim-make-another")).toBeLessThan(order.indexOf("flood-words"));
    expect(order.indexOf("flood-words")).toBeLessThan(order.indexOf("claim-posted-toggle"));
    view.click();
    expect(words.cards!.status().section).toBe("pins");
    expect(tid("claim-pinned").contains(document.activeElement)).toBe(true);
  });
});

describe("N5: Add a run that shows it (a link, not a pulldown); Investigate my claim pins and collapses", () => {
  it("the link shows the runs as buttons; the choice is a chip; Investigate pins with the run and collapses the section", () => {
    const r = newRecord();
    run(r);
    const { words } = floodPage(r);
    expect(tid("flood-words-run").hidden).toBe(true);
    const link = tid("flood-words-add-run");
    expect([link.tagName, link.textContent, link.getAttribute("aria-expanded")]).toEqual(["BUTTON", "Add a run that shows it", "false"]);
    link.click();
    expect(link.getAttribute("aria-expanded")).toBe("true");
    const choices = qa('[data-testid="flood-words-run-choice"]');
    expect(choices.map((b) => b.dataset.run)).toEqual(["1"]);
    choices[0]!.click();
    expect((tid("flood-words-run") as HTMLSelectElement).value).toBe("1");
    expect(tid("flood-words-run-chosen").hidden).toBe(false);
    expect(tid("flood-words-run-chosen").textContent).toMatch(/^Run 1/);
    (tid("flood-words-text") as HTMLTextAreaElement).value = "Heavy rain floods more land.";
    expect(tid("flood-words-save").textContent).toBe("Investigate my claim");
    tid("flood-words-save").click();
    expect(thinking(r).map((e) => [e.claim, e.form, e.evidence])).toEqual([["claim-1", "think", [{ kind: "run", run: 1 }]]]);
    expect(words.cards!.status()).toMatchObject({ pinned: ["claim-1"], section: "pins" });
    expect(tid("flood-words").hidden).toBe(true);
    expect(tid("flood-words-run-chosen").hidden).toBe(true);
  });
  it("on a pinned card, the same link adds a run: a new version citing it", () => {
    const r = newRecord();
    run(r);
    floodPage(r);
    write("Rain floods.");
    const link = tid("claim-add-run", card("claim-1"));
    expect(link.textContent).toBe("Add a run that shows it");
    link.click();
    qa('[data-testid="claim-run-choice"]', card("claim-1"))[0]!.click();
    expect(thinking(r).map((e) => [e.version, e.evidence])).toEqual([
      [1, []],
      [2, [{ kind: "run", run: 1 }]],
    ]);
    expect(tid("claim-make", card("claim-1")).hidden).toBe(false);
  });
});

describe("N6: Post My Claim: attached to the page's central question, posted at the top, into My Posted Claims and the drawer", () => {
  it("the press makes the claim, attaches it to the question, hands it to the storyboard; the band lists it first", () => {
    const r = newRecord();
    run(r);
    const add = vi.fn();
    const { words } = floodPage(r, ON, PAGE, add);
    const band = document.createElement("section");
    const slot = document.createElement("div");
    slot.dataset.testid = "cq-attached";
    band.append(slot);
    document.body.append(band);
    words.cards!.bindQuestion(band);
    write("Rain floods.", "1");
    write("Storms flood.", "1");
    expect(tid("claim-make", card("claim-1")).textContent).toBe("Post My Claim");
    tid("claim-make", card("claim-1")).click();
    tid("claim-make", card("claim-2")).click();
    expect(kinds(r, "claim-attached").map((e) => [(e as { claim: string }).claim, (e as { target: string }).target])).toEqual([
      ["claim-1", "question"],
      ["claim-2", "question"],
    ]);
    expect(add).toHaveBeenCalledWith({ kind: "claim", ref: "claim-1" });
    expect(add).toHaveBeenCalledWith({ kind: "claim", ref: "claim-2" });
    expect(words.cards!.status()).toMatchObject({ pinned: [], claims: ["claim-2", "claim-1"], underQuestion: ["claim-2", "claim-1"] });
    expect(qa('[data-testid="cq-claim"]', slot).map((x) => x.dataset.claim)).toEqual(["claim-2", "claim-1"]);
    const posted = tid("claim-posted-toggle");
    expect([posted.textContent, posted.getAttribute("aria-expanded"), tid("claim-list").hidden]).toEqual(["My Posted Claims", "true", false]);
    posted.click();
    expect([posted.getAttribute("aria-expanded"), tid("claim-list").hidden]).toEqual(["false", true]);
    // Nothing pinned now: the claim-making section is open again.
    expect(tid("flood-words").hidden).toBe(false);
  });
  it("on a page with no central question (question off), Post My Claim makes the claim and attaches nothing", () => {
    const r = newRecord();
    run(r);
    floodPage(r, "?sim=flooding-model&page=a2p1&facts=1&notebook=1");
    write("Rain floods.", "1");
    tid("claim-make", card("claim-1")).click();
    expect(kinds(r, "claim-attached")).toEqual([]);
    expect(card("claim-1").dataset.form).toBe("claim");
  });
});

describe("N7: Agree or Disagree pins the statement; Wonder pins an \"I wonder\" card with Remove; a run makes it \"I think\"", () => {
  const row = (id: string) => FLOOD_STATEMENTS.find((s) => s.id === id)!;
  it("an Agree pins the statement (no words of the student's, the posing's words shown, the stance kept); a second answer adds nothing", async () => {
    const r = newRecord();
    run(r);
    const { words } = floodPage(r);
    const st = FLOOD_STATEMENTS.find((s) => (s.pages as readonly string[]).includes(PAGE))!;
    const posing = r.append(posingDraft(row(st.id)));
    r.append(citedDraft({ seq: posing.seq, statementId: st.id }, "agree", 1));
    await flush();
    const pin = thinking(r).at(-1)!;
    expect([pin.claim, pin.form, pin.text, pin.from, pin.evidence, pin.version]).toEqual(["claim-1", "think", "", st.id, [], 1]);
    expect(words.cards!.status()).toMatchObject({ pinned: ["claim-1"], section: "pins" });
    expect(tid("claim-text", card("claim-1")).textContent).toBe(st.words);
    expect(tid("claim-form", card("claim-1")).textContent).toBe("I think");
    expect([tid("claim-stance", card("claim-1")).textContent, tid("claim-stance", card("claim-1")).hidden]).toEqual(["Agree", false]);
    r.append(citedDraft({ seq: posing.seq, statementId: st.id }, "disagree", 1));
    await flush();
    expect(thinking(r)).toHaveLength(1);
    expect(tid("claim-stance", card("claim-1")).textContent).toBe("Disagree");
    // Not an adaptation; not something the student wrote.
    expect(adaptationsOf(r.entries())).toEqual([]);
    expect(wroteOn(r.entries(), PAGE)).toBe(false);
  });
  it("a Wonder pins an \"I wonder\" card (pastel blue) with Remove; a run added makes it a yellow \"I think\"; Remove takes another off", async () => {
    const r = newRecord();
    run(r);
    const { words } = floodPage(r);
    const [a, b] = FLOOD_STATEMENTS.filter((s) => (s.pages as readonly string[]).includes(PAGE));
    for (const st of [a!, b!]) {
      const posing = r.append(posingDraft(row(st.id)));
      r.append(wonderDraft({ seq: posing.seq, statementId: st.id }, "If I add rain, then the flood will grow because water spreads"));
      await flush();
    }
    expect(words.cards!.status()).toMatchObject({ pinned: ["claim-2", "claim-1"], wonder: ["claim-2", "claim-1"] });
    expect([tid("claim-form", card("claim-1")).textContent, card("claim-1").dataset.wonder]).toEqual(["I wonder", "true"]);
    expect(tid("claim-remove", card("claim-1")).hidden).toBe(false);
    expect(tid("claim-remove", card("claim-1")).textContent).toBe("Remove");
    // A run added: "I think", no Remove.
    tid("claim-add-run", card("claim-1")).click();
    qa('[data-testid="claim-run-choice"]', card("claim-1"))[0]!.click();
    expect([tid("claim-form", card("claim-1")).textContent, card("claim-1").dataset.wonder]).toEqual(["I think", undefined]);
    expect(tid("claim-remove", card("claim-1")).hidden).toBe(true);
    // Remove: a new version marked removed; the card is gone everywhere.
    tid("claim-remove", card("claim-2")).click();
    expect(thinking(r).filter((e) => e.claim === "claim-2").map((e) => [e.version, e.removed ?? null])).toEqual([
      [1, null],
      [2, true],
    ]);
    expect(words.cards!.status()).toMatchObject({ pinned: ["claim-1"], claims: [], past: [] });
    expect(qa('[data-testid="claim-card"][data-claim="claim-2"]')).toEqual([]);
    // The colours: the notebook's Post-it yellow for "I think"; one pastel blue token for "I wonder".
    const css = [...document.querySelectorAll("style")].map((s) => s.textContent).join("\n");
    expect(css).toMatch(/\.claim-card\[data-form="think"\] \{[^}]*background: var\(--nb-postit, #fff3a6\)/);
    expect(css).toMatch(/\.claim-card\[data-wonder="true"\] \{[^}]*background: var\(--nb-wonder, #dcebfb\)/);
    expect(css).toMatch(/--nb-wonder: #dcebfb/);
  });
  it("a record holding a pin and a Remove is read back by a new record (the checks accept the shapes)", async () => {
    const r = newRecord();
    run(r);
    floodPage(r);
    const st = FLOOD_STATEMENTS.find((s) => (s.pages as readonly string[]).includes(PAGE))!;
    const posing = r.append(posingDraft(row(st.id)));
    r.append(wonderDraft({ seq: posing.seq, statementId: st.id }, "If I add rain, then the flood will grow because water spreads"));
    await flush();
    tid("claim-remove", card("claim-1")).click();
    const again = createRecord({ store: createMemoryStore(r.entries().map((e) => ({ ...e })) as never, "flooding-model"), now: () => ++t, sessionId: "n031b", runLifecycle: floodRunLifecycle });
    expect(again.entries().filter((e) => e.kind === "thinking")).toEqual(r.entries().filter((e) => e.kind === "thinking"));
  });
  it("a pinned statement with words but no `from`, or a Remove on a first version, is refused", () => {
    const r = newRecord();
    expect(() => r.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "", because: "", frame: null, evidence: [], ideaSource: "student", kept: false, claim: "claim-1", form: "think" } as never)).toThrow(/pinned statement/);
    expect(() => r.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "x", because: "", frame: null, evidence: [], ideaSource: "student", kept: false, claim: "claim-1", form: "think", removed: true } as never)).toThrow(/removed/);
  });
});

describe("N8: a triad: the floating note; a pick pins the statement at the top and the triad leaves at once", () => {
  function gate(record: EvidenceRecord) {
    const requests: ActionRequest[] = [];
    const dispatch = (request: ActionRequest) => {
      requests.push(request);
      const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action } as never);
      const out = Promise.resolve({ ok: true as const, seq: e.seq });
      return { accepted: out, completed: out };
    };
    return { requests, dispatch };
  }
  it("the pick: the posing, ONE familyLeave of all three siblings (no lowerSigns), and the statement pinned at the top of the stack", async () => {
    const r = newRecord();
    const { words } = floodPage(r);
    write("My own idea first.");
    const g = gate(r);
    const poser = createTriadPoser({ record: r, dispatch: g.dispatch, siblings: ["chick", "crocodile", "rabbit"], table: FLOOD_STATEMENTS, signWordings: FLOOD_SIGN_WORDINGS, triads: FLOOD_TRIADS, runOpen: floodRunOpen, whyNot: () => null });
    const triad = FLOOD_TRIADS.find((x) => !x.retired && x.signs.every((s) => FLOOD_STATEMENTS.some((st) => st.id === s.ref)))!;
    const res = await poser.pose(triad.id);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const sign = res.showing.signs[1]!;
    recordSignPick(r, { sibling: sign.sibling, slot: 1, text: sign.text, idea: sign.statementId, shownSeq: res.showing.shownSeq });
    await flush();
    const after = g.requests.map((x) => x.action.type);
    expect(after.slice(-1)).toEqual(["familyLeave"]);
    expect(after).not.toContain("lowerSigns");
    expect((g.requests.at(-1)!.action as unknown as { siblings: string[] }).siblings).toEqual(["chick", "crocodile", "rabbit"]);
    const pin = thinking(r).at(-1)!;
    expect([pin.from, pin.text]).toEqual([sign.statementId, ""]);
    // At the top of the stack (newest first), above the student's own pinned claim.
    expect(words.cards!.status().pinned).toEqual([pin.claim, "claim-1"]);
    expect(qa('[data-testid="claim-pinned"] > [data-testid="claim-card"]').map((x) => x.dataset.claim)).toEqual([pin.claim!, "claim-1"]);
    poser.dispose();
  });
  it("the note's words are the owner's, approved; it stands over two or more signs until a pick, kept on screen", () => {
    expect(NOTEBOOK_WORDS.find((x) => x.id === "W-NB-pick-sign")).toMatchObject({ status: "approved", text: "Whom do you agree or disagree with? Pick a sign." });
    const rects = [
      { x: 100, y: 300, w: 120, h: 80 },
      { x: 300, y: 280, w: 120, h: 80 },
      { x: 500, y: 310, w: 120, h: 80 },
    ];
    const texts = ["a", "b", "c"];
    expect(pickNotePlace(rects, texts, null, { width: 1280, noteWidth: 300, noteHeight: 30 })).toEqual({ x: 360, y: 266 });
    expect(pickNotePlace(rects, texts, 1, { width: 1280, noteWidth: 300, noteHeight: 30 })).toBeNull();
    expect(pickNotePlace([rects[0]!, null, null], ["a", null, null], null, { width: 1280, noteWidth: 300, noteHeight: 30 })).toBeNull();
    // Near the left edge: kept on screen (half its width plus 8 px).
    expect(pickNotePlace([{ x: 0, y: 300, w: 40, h: 80 }, { x: 50, y: 300, w: 40, h: 80 }], ["a", "b"], null, { width: 1280, noteWidth: 300, noteHeight: 30 })!.x).toBe(158);
  });
});

describe("N9: the arc's write-your-own point rings the claim-making section, or its link when collapsed", () => {
  it("page:words finds the box while it is open and \"Make another claim\" while the pins fill the tab", () => {
    const r = newRecord();
    floodPage(r);
    const sel = (ARC_PAGE_ANCHORS["page:words"] as { selector: string }).selector;
    expect(document.querySelector(sel)).toBe(tid("flood-words"));
    write("Rain floods.");
    expect(document.querySelector(sel)).toBe(tid("claim-make-another"));
    expect(pageAnchorRect("page:words").testId).toBe("page:words");
  });
});

describe("the same layout on wildfire's claim cards (no run slot, no central question)", () => {
  it("Make a claim; Investigate pins; Add a run that shows it opens the card's attach control; no question listed", () => {
    const surface = createSurface(app);
    const r = createRecord({ store: createMemoryStore([]), now: () => ++t, sessionId: "n031-wf" });
    r.setRung("a2p5");
    const debug = {} as unknown as DebugHandle;
    const wf = mountWildfireClaims({ sim: SIMS["wildfire-model"] as never, surface, debug }, r, "a2p5", "?sim=wildfire-model&page=a2p5&engine=causal&notebook=1")!;
    expect(q("legend", tid("wildfire-words")).textContent).toBe("Make a claim");
    expect(document.querySelector('[data-testid="wildfire-words-add-run"]')).toBeNull();
    (tid("wildfire-words-text") as HTMLTextAreaElement).value = "Wind spreads fire.";
    tid("wildfire-words-save").click();
    expect(wf.cards!.status()).toMatchObject({ pinned: ["claim-1"], section: "pins", questions: [] });
    // The new card's attach control is drawn at once: collapsed, no hint (the smoke run's picture wildfire-06 showed the
    // open heading and "Save what you think first" on a new card before this fix).
    expect(tid("claim-1-attached", card("claim-1")).hasAttribute("data-collapsed")).toBe(true);
    expect(tid("claim-1-attach-hint", card("claim-1")).hidden).toBe(true);
    tid("claim-add-run", card("claim-1")).click();
    expect(tid("claim-1-attach-open", card("claim-1")).getAttribute("aria-expanded")).toBe("true");
  });
});
