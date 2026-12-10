// @vitest-environment jsdom
// Plan 020, unit PW1 (docs/completion/020-PW1.md): the "Prove me wrong" card (features/prove.ts) behind prove=1. The
// switch and the page without it (byte-identical); the card's words and place; the attach and Save recording (one
// disagree answer citing the attached saved runs, the reason, the support's uptake); collapse to a tab and back, by
// mouse and keyboard; the arrival pulse ends (the class goes at the animation's end, or by the timer); a reload brings
// an unanswered card back collapsed; the main statement card never restores a counterclaim's posing.
import type { EvidenceEntry, SavedEntry } from "@hazbot/contracts";
import { FLOOD_STATEMENTS } from "@hazbot/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { itemOf, NOT_REPRODUCIBLE_BEFORE_REPLAY } from "../evidence/saved";
import { isProvePosing } from "../evidence/prove";
import { SIMS } from "../sims/index";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { DEFAULTS_PROFILE } from "../defaults";
import { mountProve, PROVE_CSS, PROVE_PARAM, PROVE_PULSE_MS, proveOn, proveRefs, proveSaveDrafts, proveWording, provePickable, restorableProve } from "./prove";
import { restorablePosing } from "./statement";

const PAGE = "a2p1";
const FLOOD = SIMS["flooding-model"]!;
const ON = "?sim=flooding-model&page=a2p1&statements=1&prove=1";
const ST = "ST-F-005";
const WORDS = FLOOD_STATEMENTS.find((s) => s.id === ST)!.words;

let t = 9_000;
const newRecord = (): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "pw1", runLifecycle: floodRunLifecycle });
  r.setRung(PAGE);
  return r;
};
const ev = (r: EvidenceRecord, name: string, data: unknown = {}) => r.appendStreamEvent({ name, data, at: 0 })!;
const completedRun = (r: EvidenceRecord): EvidenceEntry => {
  const start = ev(r, "SimulationStarted");
  ev(r, "SimulationEnded", { reason: "ByItself" });
  ev(r, "SimulationRestarted");
  return start;
};
const savedRun = (r: EvidenceRecord): SavedEntry => {
  const start = completedRun(r);
  const id = itemOf(r.entries(), start.seq, null)!;
  return r.append({ kind: "saved", ...id, pieces: ["picture"], reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY }) as SavedEntry;
};
const kinds = (r: EvidenceRecord, kind: string): EvidenceEntry[] => r.entries().filter((e) => e.kind === kind);

let app: HTMLElement;
const timers: { fn: () => void; ms: number }[] = [];
beforeEach(() => {
  document.head.querySelectorAll("style").forEach((s) => s.remove());
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
  timers.length = 0;
});
const debug = (): Record<string, unknown> => ({});
const mount = (r: EvidenceRecord, search = ON, d = debug()) =>
  mountProve({ sim: FLOOD as never, debug: d as never }, r, PAGE, search, { root: app, setTimer: (fn, ms) => timers.push({ fn, ms }), clearTimer: () => {} });
const q = <T extends Element = HTMLElement>(id: string): T => app.querySelector<T>(`[data-testid="${id}"]`)!;

describe("the switch", () => {
  // Plan 021, unit OX5 (named edit; OX-D1 (a); was "prove=1 only; in no defaults profile", every profile without
  // `prove`): in flood's profile; wildfire's and the Lab's still do not list it.
  // Plan 024, round 4, CM-Q2 (unit AP4, named edit; was "in flood's defaults profile only" with flood's ["prove", "1"]):
  // cmm=1 replaces prove=1 in flood's profile, so prove=1 is in no profile; the switch still works when the URL names it.
  it("prove=1 only; in no defaults profile (plan 024 AP4: cmm=1 took its place in flood's)", () => {
    expect(PROVE_PARAM).toBe("prove");
    expect(proveOn("?prove=1")).toBe(true);
    for (const s of ["", "?prove=0", "?prove=true", "?Prove=1"]) expect(proveOn(s), s).toBe(false);
    for (const [sim, rows] of Object.entries(DEFAULTS_PROFILE)) expect(rows.map(([k]) => k), sim).not.toContain("prove");
  });

  it("without it: nothing mounted, no element, no style, no debug key; the document is byte-identical", () => {
    const r = newRecord();
    savedRun(r);
    const before = document.documentElement.outerHTML;
    const d = debug();
    for (const s of ["?sim=flooding-model&page=a2p1&statements=1", "?sim=flooding-model&page=a2p1&statements=1&prove=0", ""]) expect(mount(r, s, d)).toBeNull();
    expect(document.documentElement.outerHTML).toBe(before);
    expect(d).toEqual({});
  });

  it("refused, with a stated reason, without statements=1 or on a simulation whose statements are not flood's", () => {
    const d = debug();
    expect(mount(newRecord(), "?sim=flooding-model&page=a2p1&prove=1", d)).toBeNull();
    expect(d.proveRefused).toBe("prove=1 is refused: it needs statements=1 as well (the card's posing rules are the statement card's)");
    const w = debug();
    expect(mountProve({ sim: SIMS["wildfire-model"] as never, debug: w as never }, newRecord(), "a2p5", "?statements=1&prove=1", { root: app })).toBeNull();
    expect(String(w.proveRefused)).toMatch(/^prove=1 is refused: the card reads flood's statements/);
    expect(app.children).toHaveLength(0);
  });
});

describe("posing", () => {
  it("refused before a completed run, for a claim that is not a counterclaim of the page, and while a run is open", () => {
    const r = newRecord();
    const card = mount(r)!;
    expect(card.whyNot(ST)).toBe("no run has been completed yet (plan 007 amendment 11)");
    expect(card.present(ST, "R-prove:1:ST-F-005")).toBe(false);
    completedRun(r);
    expect(card.whyNot("ST-F-008")).toBe("ST-F-008 is not a counterclaim of this page (a2p1)");
    expect(card.whyNot("ST-F-002")).toBe("ST-F-002 is not a counterclaim of this page (a2p1)");
    ev(r, "SimulationStarted");
    expect(card.whyNot(ST)).toBe("a run is in progress");
    expect(kinds(r, "statement")).toEqual([]);
    expect(card.poseable(PAGE, ST)).toBe(true);
    expect(card.poseable(PAGE, "ST-F-008")).toBe(false);
    expect(card.poseable("a1p7", "ST-F-002")).toBe(false);
  });

  it("present: the support (the scaffold's key), then an ordinary page posing naming it; the card at the bottom right with the owner's heading and the statement's approved words", () => {
    const r = newRecord();
    completedRun(r);
    const card = mount(r)!;
    expect(card.present(ST, "R-prove:12:ST-F-005")).toBe(true);
    const [support] = kinds(r, "support");
    const [posing] = kinds(r, "statement");
    expect(support).toMatchObject({ kind: "support", intent: "rival", target: ST, ladderRung: 6, source: "rules", presenter: "activity", decisionKey: "R-prove:12:ST-F-005" });
    expect(posing).toMatchObject({ kind: "statement", statementId: ST, presenter: "activity", words: WORDS, response: null, supportSeq: support!.seq });
    expect(isProvePosing(r.entries(), posing!)).toBe(true);
    expect(q("prove-heading").textContent).toBe("Prove me wrong:");
    expect(q("prove-claim").textContent).toBe(WORDS);
    expect(app.querySelector("label[for=prove-reason]")!.textContent).toBe("Your reason");
    expect(q<HTMLTextAreaElement>("prove-reason").placeholder).toBe("Write your reason here.");
    expect(q("prove-attach-open").textContent).toBe("Attach saved runs");
    expect(q<HTMLButtonElement>("prove-save").textContent).toBe("Save");
    expect(q<HTMLButtonElement>("prove-save").disabled).toBe(true);
    expect(q("prove-hint").textContent).toBe("Choose a run first.");
    expect(q("prove-close").textContent).toBe("Close");
    // Plan 020, the owner's "2) approve all": the evidence half's heading is approved, shown without drafts=1 (was:
    // `expect(app.querySelector('[data-testid="prove-evidence-heading"]')).toBeNull();`, a draft).
    expect(q("prove-evidence-heading").textContent).toBe("Your evidence");
    expect(q("prove-evidence-heading").dataset.wording).toBeUndefined();
    expect(q("prove-card").getAttribute("role")).toBe("region");
    expect(q("prove-card").classList.contains("prove-card--arriving")).toBe(true);
    expect(document.getElementById("hazbot-prove-style")!.textContent).toBe(PROVE_CSS);
    expect(PROVE_CSS).toMatch(/\.prove-card\{position:fixed;right:10px;bottom:46px;/);
    // Nothing on the page says which side of a pair a claim is.
    expect(app.textContent!.toLowerCase()).not.toMatch(/misconception|knowledge|rival|correct|right answer/);
    // One card at a time.
    expect(card.present("ST-F-009", "R-prove:12:ST-F-009")).toBe(false);
    expect(card.whyNot("ST-F-009")).toBe("a Prove me wrong card is already up on this page");
  });

  // Plan 020, the owner's "2) approve all" (was: "the draft row shows with drafts=1, marked": W-PW-evidence-heading null
  // without drafts=1, `{ text: "Your evidence", draft: true }` with it, and the element marked data-wording="draft").
  it("both rows are approved: shown with and without drafts=1, never marked", () => {
    for (const s of ["", "?drafts=1"]) {
      expect(proveWording("W-PW-heading", s)).toEqual({ text: "Prove me wrong:", draft: false });
      expect(proveWording("W-PW-evidence-heading", s)).toEqual({ text: "Your evidence", draft: false });
    }
  });
});

describe("the response and the record", () => {
  it("attach a saved run, write a reason, Save: one disagree citing the item, the reason, the support's uptake; the card goes", () => {
    const r = newRecord();
    const saved = savedRun(r);
    expect(provePickable(r.entries())).toEqual([saved.item]);
    const card = mount(r)!;
    card.present(ST, "R-prove:20:ST-F-005");
    q<HTMLButtonElement>("prove-attach-open").click();
    expect(q("prove-picker").hidden).toBe(false);
    const box = q<HTMLInputElement>("prove-picker-check");
    expect(box.dataset.item).toBe(saved.item);
    box.click();
    q<HTMLButtonElement>("prove-picker-attach").click();
    expect(Array.from(app.querySelectorAll('[data-testid="prove-attached-item"]')).map((x) => (x as HTMLElement).dataset.item)).toEqual([saved.item]);
    expect(q<HTMLButtonElement>("prove-save").disabled).toBe(false);
    expect(q("prove-hint").hidden).toBe(true);
    expect(card.shown()!.attached).toEqual([saved.item]);
    q<HTMLTextAreaElement>("prove-reason").value = "  In my run the low places flooded even in a short storm.  ";
    q<HTMLButtonElement>("prove-save").click();
    const [posing, answer] = kinds(r, "statement");
    expect(answer).toMatchObject({ kind: "statement", statementId: ST, posedSeq: posing!.seq, response: "disagree", evidence: [{ kind: "run", run: 1 }], prediction: null, assistance: "prompted-content", supportSeq: posing!.kind === "statement" && posing!.response === null ? posing!.supportSeq : -1 });
    expect(kinds(r, "rationale")).toEqual([expect.objectContaining({ stanceSeq: answer!.seq, question: "Your reason", text: "In my run the low places flooded even in a short storm.", version: 1, previousSeq: null, assistance: "prompted-neutral", supportSeq: null })]);
    expect(kinds(r, "uptake")).toEqual([expect.objectContaining({ supportSeq: kinds(r, "support")[0]!.seq, outcome: "taken" })]);
    expect(app.querySelector('[data-testid="prove-card"]')).toBeNull();
    expect(app.querySelector('[data-testid="prove-tab"]')).toBeNull();
    expect(q("prove-saved").textContent).toBe("Saved.");
    expect(card.shown()).toBeNull();
  });

  it("no reason written: the answer and the uptake only; detach takes a run back off; at most two runs", () => {
    const r = newRecord();
    const a = savedRun(r);
    const b = savedRun(r);
    const c = savedRun(r);
    mount(r)!.present(ST, "R-prove:30:ST-F-005");
    q<HTMLButtonElement>("prove-attach-open").click();
    for (const x of Array.from(app.querySelectorAll<HTMLInputElement>('[data-testid="prove-picker-check"]'))) x.click();
    expect(q<HTMLButtonElement>("prove-picker-attach").disabled).toBe(true);
    (app.querySelector(`[data-testid="prove-picker-check"][data-item="${a.item}"]`) as HTMLInputElement).click();
    q<HTMLButtonElement>("prove-picker-attach").click();
    expect(Array.from(app.querySelectorAll<HTMLElement>('[data-testid="prove-attached-item"]')).map((x) => x.dataset.item)).toEqual([c.item, b.item]);
    expect(q<HTMLButtonElement>("prove-attach-open").disabled).toBe(true);
    (app.querySelector(`[data-testid="prove-detach"][data-item="${c.item}"]`) as HTMLButtonElement).click();
    expect(Array.from(app.querySelectorAll<HTMLElement>('[data-testid="prove-attached-item"]')).map((x) => x.dataset.item)).toEqual([b.item]);
    q<HTMLButtonElement>("prove-save").click();
    expect(kinds(r, "statement").at(-1)).toMatchObject({ response: "disagree", evidence: [{ kind: "run", run: 2 }] });
    expect(kinds(r, "rationale")).toEqual([]);
    expect(kinds(r, "uptake")).toHaveLength(1);
  });

  it("proveSaveDrafts: nothing without a run; at most two; the reason trimmed, null when empty", () => {
    const p = { seq: 5, statementId: ST, supportSeq: 4 };
    const i = (item: string) => ({ kind: "item" as const, item });
    expect(proveSaveDrafts(p, [], "x")).toBeNull();
    expect(proveSaveDrafts(p, [i("i1")], "   ")!.reason).toBeNull();
    expect(proveSaveDrafts(p, [{ kind: "run", run: 3 }, i("i2"), i("i3")], " r ")).toEqual({ answer: { kind: "statement", statementId: ST, posedSeq: 5, response: "disagree", evidence: [{ kind: "run", run: 3 }, i("i2")], prediction: null, assistance: "prompted-content", supportSeq: 4 }, reason: "r" });
  });

  it("proveRefs: a saved run of the page's simulation by its run number; a companion's saved run (or an unknown item) as the item", () => {
    const r = newRecord();
    const a = savedRun(r);
    const b = savedRun(r);
    expect(proveRefs(r.entries(), [b.item, a.item, "run:x:99"])).toEqual([{ kind: "run", run: 2 }, { kind: "run", run: 1 }, { kind: "item", item: "run:x:99" }]);
    const lab = { ...b, item: "lab-item", frame: "lab" } as SavedEntry;
    expect(proveRefs([...r.entries(), lab], ["lab-item"])).toEqual([{ kind: "item", item: "lab-item" }]);
  });
});

describe("collapse, expand, keyboard", () => {
  it("Close collapses to a tab holding the heading's words (focus on it); the tab opens the card again (focus in the text area); Escape collapses; nothing is recorded", () => {
    const r = newRecord();
    completedRun(r);
    const card = mount(r)!;
    card.present(ST, "R-prove:1:ST-F-005");
    const n = r.entries().length;
    q<HTMLButtonElement>("prove-close").click();
    expect(q("prove-card").hidden).toBe(true);
    const tab = q<HTMLButtonElement>("prove-tab");
    expect([tab.hidden, tab.textContent, tab.getAttribute("aria-expanded"), document.activeElement]).toEqual([false, "Prove me wrong:", "false", tab]);
    expect(card.shown()!.collapsed).toBe(true);
    tab.click();
    expect([q("prove-card").hidden, tab.hidden, tab.getAttribute("aria-expanded"), document.activeElement]).toEqual([false, true, "true", q("prove-reason")]);
    q("prove-reason").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(q("prove-card").hidden).toBe(true);
    expect(r.entries().length).toBe(n);
  });
});

describe("the arrival pulse (the owner: 'a slight pulsing effect that degrades after about 7 seconds')", () => {
  it("the class goes at the animation's end, or by the timer at 7.5 s; collapsing ends it", () => {
    const r = newRecord();
    completedRun(r);
    const card = mount(r)!;
    card.present(ST, "R-prove:1:ST-F-005");
    expect(PROVE_PULSE_MS).toBe(7000);
    expect(timers.map((x) => x.ms)).toEqual([7500]);
    expect(card.shown()!.arriving).toBe(true);
    timers[0]!.fn();
    expect(card.shown()!.arriving).toBe(false);
    expect(q("prove-card").classList.contains("prove-card--arriving")).toBe(false);
  });

  it("animationend on the card ends it", () => {
    const r = newRecord();
    completedRun(r);
    const card = mount(r)!;
    card.present(ST, "R-prove:1:ST-F-005");
    q("prove-card").dispatchEvent(new Event("animationend"));
    expect(card.shown()!.arriving).toBe(false);
  });

  it("the CSS: a 7 s pulse of decaying amplitude; with reduced motion, a static highlight (a border colour, no transform) over the same time", () => {
    expect(PROVE_CSS).toContain(".prove-card--arriving{animation:prove-pulse 7000ms ease-out 1 both}");
    expect(PROVE_CSS).toContain("@media (prefers-reduced-motion: reduce){.prove-card--arriving{animation:prove-highlight 7000ms linear 1 both}}");
    const hl = /@keyframes prove-highlight\{([^\n]*)\}/.exec(PROVE_CSS)![1]!;
    expect(hl).not.toMatch(/transform|scale|box-shadow/);
    const spreads = [...PROVE_CSS.matchAll(/0 0 0 (\d+)(?:px)? rgba\(230,160,40,([.\d]+)\)/g)].map((m) => Number(m[2]));
    expect(spreads.at(-1)).toBe(0);
    const peaks = [0.45, 0.32, 0.2, 0.1];
    for (const p of peaks) expect(spreads).toContain(p);
  });
});

describe("a reload", () => {
  it("brings an unanswered card back collapsed, with no pulse; never into the main statement card", () => {
    const r = newRecord();
    completedRun(r);
    mount(r)!.present(ST, "R-prove:1:ST-F-005");
    expect(restorableProve(r.entries(), PAGE)).toMatchObject({ statementId: ST });
    expect(restorablePosing(r.entries(), FLOOD_STATEMENTS as never)).toBeNull();
    document.body.replaceChildren(app);
    app.replaceChildren();
    timers.length = 0;
    const again = mount(r)!;
    expect(again.shown()).toMatchObject({ statementId: ST, collapsed: true, arriving: false });
    expect(timers).toEqual([]);
    expect(q("prove-tab").hidden).toBe(false);
  });
});
