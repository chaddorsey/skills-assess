// @vitest-environment jsdom
// Plan 020, unit CL1 (claims as cards; docs/completion/020-CL1.md): the cards in the notebook's "My claims" tab, through
// flood's words box (features/flood-words.ts) as main.ts mounts it. Card creation and the box clearing; edit in place
// as versions; Still investigating -> I think, pinned and tilted; Make this a Claim appearing only with evidence and
// converting only on press; attach requiring evidence; attach and detach (and their records); sub-questions; activity
// scoping and past activities; the words (approved and draft); and without the switches nothing changes.
import { CLAIM_CARD_WORDS, type EvidenceEntry, type SavedEntry, type ScaffoldWordRow, type ThinkingEntry } from "@hazbot/contracts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { itemOf, NOT_REPRODUCIBLE_BEFORE_REPLAY } from "../evidence/saved";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { createSurface } from "../surface";
import { SIMS } from "../sims/index";
import { mountFloodWords } from "./flood-words";
import { CLAIM_CARDS_CSS, CLAIM_CARDS_STYLE_ID, CLAIM_WORD_IDS, claimCardWords, claimCardsState } from "./claim-cards";
import { planClaimEdit, planClaimRun, planNewClaim } from "../evidence/claims";

const PAGE = "a2p1";
const BASE = "?sim=flooding-model&page=a2p1&facts=1&attach=1";
const ON = `${BASE}&notebook=1&drafts=1&question=1`;

let t = 70_000;
const newRecord = (page = PAGE): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "cl1-dom", runLifecycle: floodRunLifecycle });
  r.setRung(page);
  return r;
};
const ev = (r: EvidenceRecord, name: string, data: unknown = {}) => r.appendStreamEvent({ name, data, at: 0 })!;
const run = (r: EvidenceRecord): void => {
  ev(r, "SimulationStarted");
  ev(r, "SimulationEnded", { reason: "ByItself" });
  ev(r, "SimulationRestarted");
};
const savedRun = (r: EvidenceRecord): SavedEntry => {
  const start = ev(r, "SimulationStarted");
  ev(r, "SimulationEnded", { reason: "ByItself" });
  ev(r, "SimulationRestarted");
  const id = itemOf(r.entries(), start.seq, null)!;
  return r.append({ kind: "saved", ...id, pieces: ["picture"], reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY }) as SavedEntry;
};
const kinds = (r: EvidenceRecord, kind: string): EvidenceEntry[] => r.entries().filter((e) => e.kind === kind);

let app: HTMLElement;
beforeEach(() => {
  document.head.replaceChildren();
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});
const ctxFor = () => ({ sim: SIMS["flooding-model"] as never, surface: createSurface(app), debug: {} as any });
const q = <E extends Element = HTMLElement>(sel: string, root: ParentNode = app): E => root.querySelector<E>(sel)!;
const qa = (sel: string, root: ParentNode = app): HTMLElement[] => [...root.querySelectorAll<HTMLElement>(sel)];
const tid = (id: string, root: ParentNode = app) => q(`[data-testid="${id}"]`, root);
const card = (claim: string) => q(`[data-testid="claim-card"][data-claim="${claim}"]`);
// Plan 031 iteration 2 (I2-N5; named edit): card mode has no run slot; a run is cited at the record (planClaimRun) after
// the box's "Investigate my claim", as the box's run pulldown cited it before (was: the pulldown set to `runNo`).
let cur: EvidenceRecord | null = null;
const write = (text: string, runNo: string = ""): void => {
  (tid("flood-words-text") as HTMLTextAreaElement).value = text;
  (tid("flood-words-save") as HTMLButtonElement).click();
  if (runNo !== "" && cur) {
    const id = ([...cur.entries()].reverse().find((e) => e.kind === "thinking" && typeof (e as ThinkingEntry).claim === "string") as ThinkingEntry).claim!;
    cur.append(planClaimRun(cur.entries(), id, Number(runNo))!);
  }
};

describe("the words", () => {
  it("four rows are the owner's own words, approved; every other row is a draft", () => {
    const by = new Map(CLAIM_CARD_WORDS.map((r) => [r.id, r]));
    expect(CLAIM_CARD_WORDS.map((r) => r.id)).toEqual([...CLAIM_WORD_IDS]);
    for (const [id, text] of [["W-CL-claim", "I claim"], ["W-CL-think", "I think"], ["W-CL-still", "Still investigating"], ["W-CL-make-claim", "Make this a Claim"]] as const) {
      expect(by.get(id)).toMatchObject({ status: "approved", text });
    }
    // Named edit (the owner, 2026-12-09: "I approve 1-3 so you can continue."): every W-CL row is approved. Was: every other row "draft".
    for (const r of CLAIM_CARD_WORDS) expect(r.status, r.id).toBe("approved");
  });
  it("all or nothing: without drafts=1 the cards are refused, naming the draft rows; with it every word is shown, drafts marked", () => {
    // Named edit (the owner, 2026-12-09: "I approve 1-3 so you can continue."): every W-CL row is approved. The all-or-nothing rule is still checked, on a synthetic table with one row put back to draft.
    // Was: the real table refused without drafts=1, naming W-CL-edit first, and marked "Edit" a draft with drafts=1.
    const oneDraft: ScaffoldWordRow[] = CLAIM_CARD_WORDS.map((r) => (r.id === "W-CL-edit" ? { ...r, status: "draft" } : r));
    const off = claimCardWords("?notebook=1", oneDraft);
    expect("refused" in off && off.refused).toMatch(/^claim cards are refused: their words \(W-CL-edit/);
    const on = claimCardWords("?notebook=1&drafts=1", oneDraft);
    expect("words" in on && on.words["W-CL-claim"]).toEqual({ text: "I claim", draft: false });
    expect("words" in on && on.words["W-CL-edit"]).toEqual({ text: "Edit", draft: true });
    const real = claimCardWords("?notebook=1");
    expect("words" in real && real.words["W-CL-edit"]).toEqual({ text: "Edit", draft: false });
    expect(claimCardsState("?drafts=1")).toEqual({ refused: null });
  });
  it("the student's words and the labels in the hand; buttons plain", () => {
    expect(CLAIM_CARDS_CSS).toMatch(/\.claim-text, \.claim-subq-text \{[^}]*var\(--nb-hand/);
    expect(CLAIM_CARDS_CSS).toMatch(/\.claim-form \{[^}]*var\(--nb-hand/);
    expect(CLAIM_CARDS_CSS).toMatch(/\.claim-button, \.claim-quiet \{[^}]*system-ui/);
  });
});

describe("without the switches nothing changes", () => {
  const html = (search: string, prepare?: (r: EvidenceRecord) => void): { html: string; debug: string[]; entries: number } => {
    document.head.replaceChildren();
    document.body.replaceChildren();
    app = document.createElement("div");
    document.body.append(app);
    const r = newRecord();
    prepare?.(r);
    const ctx = ctxFor();
    mountFloodWords(ctx, r, PAGE, search);
    return { html: document.documentElement.outerHTML, debug: Object.keys(ctx.debug).filter((k) => k !== "claimCardsRefused"), entries: r.entries().length };
  };
  it("notebook off: the box's DOM, the page and the record are exactly as before", () => {
    const before = html(BASE);
    // Named edit (the owner, 2026-12-09: "I approve 1-3 so you can continue."): every W-CL row is approved. Was: the list also held `${BASE}&notebook=1&question=1` (refused while the words were drafts).
    for (const s of [`${BASE}&question=1`, `${BASE}&notebook=0&drafts=1&question=1`, `${BASE}&notebook=true&drafts=1`, `${BASE}&drafts=1`]) {
      const got = html(s);
      // drafts=1 alone changes nothing in this box (it has no draft words).
      expect(got, s).toEqual(before);
    }
    expect(document.getElementById(CLAIM_CARDS_STYLE_ID)).toBeNull();
  });
  it("with notebook=1 alone the cards mount (approved words); no refusal", () => {
    const r = newRecord();
    r.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "old idea", because: "", frame: null, evidence: [], ideaSource: "student", kept: false });
    const ctx = ctxFor();
    mountFloodWords(ctx, r, PAGE, `${BASE}&notebook=1`);
    // Named edit (the owner, 2026-12-09: "I approve 1-3 so you can continue."): every W-CL row is approved.
    // Was: refused (claimCardsRefused set), the old idea restored into the box, and no claim list.
    expect(ctx.debug.claimCardsRefused).toBeUndefined();
    expect(app.querySelector('[data-testid="claim-list"]')).not.toBeNull();
  });
});

describe("cards (notebook=1)", () => {
  const mount = (r: EvidenceRecord, search = ON, page = PAGE) => {
    cur = r;
    const ctx = ctxFor();
    const w = mountFloodWords(ctx, r, page, search)!;
    return { ctx, w };
  };

  // Plan 031 unit N (named edit, N5): the box's button is "Investigate my claim" and a new statement is PINNED (the think
  // form), newest first in the pinned strip; was "Save" making an "I claim" card under the box.
  it("Investigate my claim makes a pinned card and the box clears for the next one; leaving the box does not save; ids are unique", () => {
    const r = newRecord();
    const { w } = mount(r);
    expect(w.cards).not.toBeNull();
    expect(tid("flood-words-attached", app)).toBeNull();
    write("More rain makes a bigger flood.");
    expect((tid("flood-words-text") as HTMLTextAreaElement).value).toBe("");
    expect(tid("flood-words-status").textContent).toBe("Saved.");
    (tid("flood-words-text") as HTMLTextAreaElement).value = "half";
    tid("flood-words-text").dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: null }));
    (tid("flood-words-text") as HTMLTextAreaElement).value = "";
    write("A longer storm floods more.");
    const v = kinds(r, "thinking") as ThinkingEntry[];
    expect(v.map((e) => [e.claim, e.form, e.version, e.text])).toEqual([
      ["claim-1", "think", 1, "More rain makes a bigger flood."],
      ["claim-2", "think", 1, "A longer storm floods more."],
    ]);
    expect(tid("flood-words-save").textContent).toBe("Investigate my claim");
    // Newest first, pinned above the box; the form label and the words.
    expect(qa('[data-testid="claim-pinned"] > [data-testid="claim-card"]').map((x) => x.dataset.claim)).toEqual(["claim-2", "claim-1"]);
    expect(tid("claim-form", card("claim-1")).textContent).toBe("I think");
    expect(tid("claim-text", card("claim-1")).textContent).toBe("More rain makes a bigger flood.");
    const region = tid("flood-words").parentElement!;
    const order = [...region.children].map((c) => (c as HTMLElement).dataset.testid);
    expect(order.indexOf("claim-pinned")).toBeLessThan(order.indexOf("flood-words"));
    expect(order.indexOf("flood-words")).toBeLessThan(order.indexOf("claim-list"));
    // A reload: the box starts empty; the cards come back.
    document.body.replaceChildren();
    app = document.createElement("div");
    document.body.append(app);
    mount(r);
    expect((tid("flood-words-text") as HTMLTextAreaElement).value).toBe("");
    expect(qa('[data-testid="claim-card"]').map((x) => x.dataset.claim)).toEqual(["claim-2", "claim-1"]);
  });

  it("edit in place: each saved edit is a new version of the same statement", () => {
    const r = newRecord();
    run(r);
    mount(r);
    write("Rain floods.");
    tid("claim-edit", card("claim-1")).click();
    expect(tid("claim-edit-form", card("claim-1")).hidden).toBe(false);
    expect((tid("claim-edit-text", card("claim-1")) as HTMLTextAreaElement).value).toBe("Rain floods.");
    (tid("claim-edit-text", card("claim-1")) as HTMLTextAreaElement).value = "Heavy rain floods more land.";
    // Plan 031 iteration 2 (named edit): no run slot in the edit (I2-N5); the run is cited first at the record and the
    // edit keeps it. Was: the edit's run pulldown set to "1".
    expect(tid("claim-edit-run", card("claim-1"))).toBeNull();
    r.append(planClaimRun(r.entries(), "claim-1", 1)!);
    tid("claim-edit-save", card("claim-1")).click();
    expect(tid("claim-edit-form", card("claim-1")).hidden).toBe(true);
    const v = (kinds(r, "thinking") as ThinkingEntry[]).filter((e) => e.claim === "claim-1");
    expect(v.map((e) => [e.version, e.text, e.evidence])).toEqual([
      [1, "Rain floods.", []],
      [2, "Rain floods.", [{ kind: "run", run: 1 }]],
      [3, "Heavy rain floods more land.", [{ kind: "run", run: 1 }]],
    ]);
    expect(v[2]!.previousSeq).toBe(v[1]!.seq);
    expect(qa('[data-testid="claim-card"]')).toHaveLength(1);
    expect(tid("claim-text", card("claim-1")).textContent).toBe("Heavy rain floods more land.");
    expect(qa('[data-testid="claim-chip"]', card("claim-1")).map((x) => x.textContent)).toEqual(["Run 1"]);
    // Cancel writes nothing.
    tid("claim-edit", card("claim-1")).click();
    (tid("claim-edit-text", card("claim-1")) as HTMLTextAreaElement).value = "nope";
    tid("claim-edit-cancel", card("claim-1")).click();
    expect(kinds(r, "thinking")).toHaveLength(3);
  });

  // Plan 031 unit N (named edit): a new statement is pinned already, so the "I claim" cards here are written at the record
  // (planNewClaim's default form, as an old record's or a posted claim edited down to no evidence). Was: the box's Save.
  it("Still investigating -> I think, pinned at the top with a pin and tilted", () => {
    const r = newRecord();
    run(r);
    mount(r);
    r.append(planNewClaim(r.entries(), { text: "A run shows it.", evidence: [{ kind: "run", run: 1 }] })!);
    r.append(planNewClaim(r.entries(), { text: "No run yet.", evidence: [] })!);
    expect(tid("claim-still", card("claim-1")).hidden).toBe(true);
    expect(tid("claim-still", card("claim-2")).hidden).toBe(false);
    expect(tid("claim-still", card("claim-2")).textContent).toBe("Still investigating");
    tid("claim-still", card("claim-2")).click();
    expect(card("claim-2").dataset.form).toBe("think");
    expect(card("claim-2").parentElement!.dataset.testid).toBe("claim-pinned");
    expect(tid("claim-form", card("claim-2")).textContent).toBe("I think");
    expect(card("claim-2").querySelector(".claim-pin")).not.toBeNull();
    expect(CLAIM_CARDS_CSS).toMatch(/\.claim-card\[data-form="think"\] \{[^}]*transform: rotate\(-1\.6deg\)/);
    expect(CLAIM_CARDS_CSS).toMatch(/\.claim-card\[data-form="think"\] > \.claim-pin \{[^}]*display: block/);
    expect((kinds(r, "thinking") as ThinkingEntry[]).filter((e) => e.claim === "claim-2").map((e) => e.form)).toEqual(["claim", "think"]);
  });

  // Plan 031 unit N (named edit, N6): the control is "Post My Claim" (was "Make this a Claim"); the new statement is pinned
  // at once (was: written "I claim", then "Still investigating"); the press also attaches it to the question (question=1)
  // and the posted claim is under "My Posted Claims".
  it("Post My Claim appears only once there is evidence, and only the press converts", () => {
    const r = newRecord();
    const item = savedRun(r);
    mount(r);
    write("Still checking.");
    expect(tid("claim-make", card("claim-1")).hidden).toBe(true);
    // Attach the saved run with the card's attach control.
    tid("claim-1-attach-open", card("claim-1")).click();
    const box = q<HTMLSelectElement>(`[data-testid="claim-1-picker-run"]`, card("claim-1"));
    // Plan 031 unit H (H2, named edit): the run pulldown of the pulldown-add chooser (was: the run's checkbox).
    box.value = item.item;
    box.dispatchEvent(new Event("change"));
    const stance = q<HTMLSelectElement>(`[data-testid="claim-1-picker-stance"]`, card("claim-1"));
    stance.value = "supports";
    stance.dispatchEvent(new Event("change"));
    tid("claim-1-picker-attach", card("claim-1")).click();
    expect(kinds(r, "attachment")).toHaveLength(1);
    // Attaching alone does not convert.
    expect(card("claim-1").dataset.form).toBe("think");
    expect(tid("claim-make", card("claim-1")).hidden).toBe(false);
    expect(tid("claim-make", card("claim-1")).textContent).toBe("Post My Claim");
    expect(qa('[data-testid="claim-chip"]', card("claim-1")).map((x) => x.dataset.item)).toEqual([item.item]);
    tid("claim-make", card("claim-1")).click();
    expect(card("claim-1").dataset.form).toBe("claim");
    expect(card("claim-1").parentElement!.dataset.testid).toBe("claim-list");
    expect((kinds(r, "thinking") as ThinkingEntry[]).map((e) => e.form)).toEqual(["think", "claim"]);
    expect(kinds(r, "claim-attached")).toEqual([expect.objectContaining({ claim: "claim-1", target: "question" })]);
    expect(tid("claim-posted-toggle").getAttribute("aria-expanded")).toBe("true");
    // The attachment stays with it.
    expect(qa('[data-testid="claim-chip"]', card("claim-1")).map((x) => x.dataset.item)).toEqual([item.item]);
  });

  it("attach to the question needs evidence; attach and detach are recorded; only attached claims show under the question", () => {
    const r = newRecord();
    run(r);
    const { w } = mount(r);
    const band = document.createElement("section");
    const slot = document.createElement("div");
    slot.dataset.testid = "cq-attached";
    band.append(slot);
    document.body.append(band);
    w.cards!.bindQuestion(band);
    // Plan 031 unit N (named edit): "I claim" cards written at the record (planNewClaim's default form); was the box.
    r.append(planNewClaim(r.entries(), { text: "No evidence.", evidence: [] })!);
    r.append(planNewClaim(r.entries(), { text: "Run 1 shows it.", evidence: [{ kind: "run", run: 1 }] })!);
    const btn1 = tid("claim-attach-question", card("claim-1")) as HTMLButtonElement;
    expect(btn1.disabled).toBe(true);
    expect(tid("claim-need", card("claim-1")).hidden).toBe(false);
    // Named edit (2026-12-09, approved): was "Needs evidence first [draft]".
    expect(tid("claim-need", card("claim-1")).textContent).toBe("Needs evidence first");
    btn1.click();
    expect(kinds(r, "claim-attached")).toHaveLength(0);
    const btn2 = tid("claim-attach-question", card("claim-2")) as HTMLButtonElement;
    expect(btn2.disabled).toBe(false);
    // Named edit (2026-12-09, approved): was "Attach to the question [draft]".
    expect(btn2.textContent).toBe("Attach to the question");
    btn2.click();
    expect(kinds(r, "claim-attached")).toEqual([expect.objectContaining({ claim: "claim-2", target: "question", runs: [1], items: [] })]);
    expect(qa('[data-testid="cq-claim"]', slot).map((x) => [x.dataset.claim, x.textContent])).toEqual([["claim-2", "I claim Run 1 shows it."]]);
    expect(tid("claim-mark", card("claim-2")).dataset.target).toBe("question");
    tid("claim-detach", card("claim-2")).click();
    expect(kinds(r, "claim-detached")).toEqual([expect.objectContaining({ claim: "claim-2", target: "question", runs: [1] })]);
    expect(slot.children).toHaveLength(0);
  });

  // The owner, 2026-12-09 ("I approve 1-3 so you can continue.", item 1): a claim that loses all its evidence is detached
  // from the question automatically.
  it("a claim edited down to no evidence is detached from the question automatically", async () => {
    const r = newRecord();
    run(r);
    const { w } = mount(r);
    const band = document.createElement("section");
    const slot = document.createElement("div");
    slot.dataset.testid = "cq-attached";
    band.append(slot);
    document.body.append(band);
    w.cards!.bindQuestion(band);
    write("Run 1 shows it.", "1");
    // Plan 031 unit N (named edit): "Post My Claim" makes the claim and attaches it (was: Save, then Attach).
    tid("claim-make", card("claim-1")).click();
    expect(kinds(r, "claim-attached")).toHaveLength(1);
    // Plan 031 iteration 2 (named edit): no run slot in the edit; the run is taken off at the record (an edit citing
    // none). Was: the edit's run pulldown cleared.
    r.append(planClaimEdit(r.entries(), "claim-1", { text: "Run 1 shows it.", evidence: [] })!);
    await Promise.resolve();
    await Promise.resolve();
    expect(kinds(r, "claim-detached")).toEqual([expect.objectContaining({ claim: "claim-1", target: "question", runs: [], items: [] })]);
    expect(slot.children).toHaveLength(0);
    // Nothing repeats: a later entry detaches nothing more.
    write("Another.");
    await Promise.resolve();
    expect(kinds(r, "claim-detached")).toHaveLength(1);
  });

  it("sub-questions: written in the tab; a claim attaches to one; it shows under it, not under the question", () => {
    const r = newRecord();
    run(r);
    const { w } = mount(r);
    const band = document.createElement("section");
    const slot = document.createElement("div");
    slot.dataset.testid = "cq-attached";
    band.append(slot);
    w.cards!.bindQuestion(band);
    // Plan 031 unit N (named edit): an "I claim" card written at the record (planNewClaim's default form); was the box.
    r.append(planNewClaim(r.entries(), { text: "Run 1 shows it.", evidence: [{ kind: "run", run: 1 }] })!);
    tid("claim-subq-add").click();
    (tid("claim-subq-input") as HTMLInputElement).value = "Does a longer storm matter?";
    tid("claim-subq-form").dispatchEvent(new Event("submit", { cancelable: true }));
    expect(kinds(r, "sub-question")).toEqual([expect.objectContaining({ subQuestion: "subq-1", text: "Does a longer storm matter?" })]);
    // Plan 031 iteration 2 (I2-N4 d; named edit): listed once, in My Questions (was `claim-subq-text` under the control).
    expect(q('[data-question-kind="sub"] [data-testid="claim-question-text"]').textContent).toBe("Does a longer storm matter?");
    // With a sub-question, the card offers a list of places.
    expect(tid("claim-attach-question", card("claim-1")).hidden).toBe(true);
    const sel = tid("claim-attach-target", card("claim-1")) as HTMLSelectElement;
    expect([...sel.options].map((o) => [o.value, o.textContent])).toEqual([
      // Named edit (2026-12-09, approved): was "The question [draft]".
      ["question", "The question"],
      ["subq-1", "Does a longer storm matter?"],
    ]);
    sel.value = "subq-1";
    sel.dispatchEvent(new Event("change"));
    tid("claim-attach", card("claim-1")).click();
    expect(kinds(r, "claim-attached")).toEqual([expect.objectContaining({ claim: "claim-1", target: "subq-1" })]);
    expect(qa('[data-testid="claim-subq-claim"]').map((x) => x.dataset.claim)).toEqual(["claim-1"]);
    expect(slot.children).toHaveLength(0);
  });

  it("no attaching and no sub-questions without question=1", () => {
    const r = newRecord();
    run(r);
    mount(r, `${BASE}&notebook=1&drafts=1`);
    write("Run 1 shows it.", "1");
    expect(card("claim-1").querySelector('[data-testid="claim-attach-row"]')).toBeNull();
    expect(tid("claim-subqs").hidden).toBe(true);
  });

  it("activity scoping: the tab shows this activity's statements; others are in the collapsed Past activities", () => {
    const r = newRecord("a2p1");
    run(r);
    mount(r, ON, "a2p1");
    write("Rain shows it.", "1");
    write("Not sure yet.");
    // Plan 031 unit N (named edit): both are pinned when written; claim-1 (with its run) is posted. Was: claim-2 marked
    // "Still investigating".
    tid("claim-make", card("claim-1")).click();
    // Activity 2's other page: the same activity, so the same cards.
    r.setRung("a2p6");
    document.body.replaceChildren();
    app = document.createElement("div");
    document.body.append(app);
    const a2 = mount(r, ON.replace("a2p1", "a2p6"), "a2p6");
    expect(a2.w.cards!.status()).toMatchObject({ pinned: ["claim-2"], claims: ["claim-1"], past: [] });
    expect(tid("claim-past").hidden).toBe(true);
    // Activity 3: the a2 statements are in Past activities, collapsed and read only.
    r.setRung("a3p4");
    document.body.replaceChildren();
    app = document.createElement("div");
    document.body.append(app);
    const a3 = mount(r, ON.replace("a2p1", "a3p4"), "a3p4");
    expect(a3.w.cards!.status()).toMatchObject({ pinned: [], claims: [], past: ["claim-2", "claim-1"] });
    const past = tid("claim-past") as HTMLDetailsElement;
    expect(past.hidden).toBe(false);
    expect(past.open).toBe(false);
    // Named edit (2026-12-09, approved): was "Past activities [draft]".
    expect(tid("claim-past-summary").textContent).toBe("Past activities");
    expect(qa('[data-testid="claim-past-card"]').map((x) => x.dataset.claim)).toEqual(["claim-2", "claim-1"]);
    expect(qa('[data-testid="claim-past-card"] button')).toEqual([]);
    expect(qa('[data-testid="claim-pinned"] > *')).toEqual([]);
    // A new statement here belongs to Activity 3.
    write("Pavement floods faster.");
    // Plan 031 unit N (named edit): pinned (was: claims ["claim-3"]).
    expect(a3.w.cards!.status()).toMatchObject({ pinned: ["claim-3"], claims: [], past: ["claim-2", "claim-1"] });
  });

  it("an idea written without cards (no claim) is not a card and is left as it is", () => {
    const r = newRecord();
    r.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "old idea", because: "", frame: null, evidence: [], ideaSource: "student", kept: false });
    const { ctx } = mount(r);
    expect(qa('[data-testid="claim-card"]')).toEqual([]);
    expect((tid("flood-words-text") as HTMLTextAreaElement).value).toBe("");
    expect((ctx.debug.claims as { status: () => { cards: unknown[] } }).status().cards).toEqual([]);
  });

  it("writes nothing on mount and dispatches nothing", () => {
    const r = newRecord();
    const append = vi.spyOn(r, "append");
    mount(r);
    expect(append).not.toHaveBeenCalled();
    expect(document.getElementById(CLAIM_CARDS_STYLE_ID)).not.toBeNull();
  });
});

// Plan 025, unit SB-D (SB-D7; docs/completion/025-SBD.md): the "Add to storyboard" button, only with the option.
describe("plan 025 SB-D: Add to storyboard", () => {
  const twoClaims = (): EvidenceRecord => {
    const r = newRecord("a1p7");
    r.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "Rain matters", because: "", frame: null, evidence: [], ideaSource: "student", kept: false, claim: "claim-1", form: "claim" } as never);
    r.setRung(PAGE);
    r.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "More rain, more flood", because: "", frame: null, evidence: [], ideaSource: "student", kept: false, claim: "claim-2", form: "think" } as never);
    return r;
  };
  const render = (add?: (item: { kind: "run" | "claim" | "question"; ref: string; text?: string }) => void): string => {
    document.head.replaceChildren();
    document.body.replaceChildren();
    app = document.createElement("div");
    document.body.append(app);
    mountFloodWords(ctxFor(), twoClaims(), PAGE, ON, add ? { addToStoryboard: add } : {});
    return document.documentElement.outerHTML;
  };
  it("absent: no button, and the DOM is byte-identical apart from the button and its card's mark", () => {
    const without = render();
    expect(without).not.toMatch(/story-add/);
    const add = vi.fn();
    render(add);
    // Plan 031 unit N (named edit): My Questions' questions have the button too; the cards' are the claim ones.
    const buttons = qa('[data-testid="story-add"][data-story-kind="claim"]');
    // One on this activity's card and one on the past activity's card.
    expect(buttons.map((b) => [b.dataset.storyKind, b.dataset.storyRef])).toEqual([
      ["claim", "claim-2"],
      ["claim", "claim-1"],
    ]);
    for (const b of qa('[data-testid="story-add"]')) b.remove();
    for (const li of qa("[data-story-add]")) li.removeAttribute("data-story-add");
    // Plan 031 iteration 3 (I3-N5; named edit): the Edit pencil moves left of the storyboard button by this mark.
    for (const li of qa("[data-story-edit]")) li.removeAttribute("data-story-edit");
    document.getElementById("story-add-style")!.remove();
    expect(document.documentElement.outerHTML).toBe(without);
  });
  it("a press hands the claim to the storyboard and shows a check for about 1.2 s; nothing is recorded", () => {
    vi.useFakeTimers();
    try {
      const add = vi.fn();
      const r = twoClaims();
      mountFloodWords(ctxFor(), r, PAGE, ON, { addToStoryboard: add });
      const n = r.entries().length;
      const b = q<HTMLButtonElement>('[data-testid="story-add"][data-story-ref="claim-2"]');
      expect(b.getAttribute("aria-label")).toBe("Add to storyboard");
      expect(b.title).toBe("Add to storyboard");
      b.click();
      expect(add).toHaveBeenCalledWith({ kind: "claim", ref: "claim-2" });
      expect(b.dataset.added).toBe("true");
      vi.advanceTimersByTime(1250);
      expect(b.dataset.added).toBeUndefined();
      expect(r.entries().length).toBe(n);
    } finally {
      vi.useRealTimers();
    }
  });
});
