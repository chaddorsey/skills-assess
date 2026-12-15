// Plan 020, unit PW1: the "Prove me wrong" card (docs/completion/020-PW1.md). The owner, verbatim (plan 020, last
// sections): "We should also be in the practice of identifying counterclaims that can be posed at a point where the
// student has sufficient evidence or experience to point to or generate evidence to disprove them. We want to start by
// posing these in a separate card at the bottom right of the screen that we will eventually turn into a
// family-supported feature. These counterable claims should be headed with "Prove me wrong:" and have an open-response
// and evidence-attachment affordance pair." And: "Prove me wrong cards should show up with a slight pulsing effect that
// degrades after about 7 seconds."
//
// Behind `prove=1` (features/prove-switch.ts), in flood's defaults profile since plan 021 OX5 (was: in no defaults profile). Without the switch nothing of this exists: no
// element, no style, no debug key, no candidate (main.ts calls `mountProve`, which returns null at once).
//
// WHO POSES: the flood situations table (engine/external/flood-situations.ts FLOOD_PROVE_ROW, row R-prove), through the
// chooser (features/engine.ts), when situations=1 mounts it; `presenter()` is what the scaffold carries a delivered
// counterclaim out through. The debug handle `window.__hazbot.prove.pose(id)` poses one directly (tests, review).
//
// THE CARD: fixed at the bottom right, above the dispute button's corner (G9: 10 px from the edges, 26 px across), so
// its bottom edge sits 46 px above the viewport's. Never a modal: nothing else is covered or disabled, the simulation
// stays usable. Top to bottom: the heading (W-PW-heading, the owner's own words), the counterclaim's approved words
// (FLOOD_STATEMENTS), the open response (a text area labelled "Your reason", placeholder "Write your reason here.",
// W1's approved rows), the evidence attachment (the student's saved runs on the shelf, as flood's words box attaches
// them: "Attach saved runs" opens a picker of the shelf's completed runs), the hint "Choose a run first." while none is
// attached, and Save and Close. Close (and Escape) collapses the card to a small tab with the heading's words; the tab
// opens it again, for the rest of the visit. Save writes the answer and the card goes. Keyboard: every control is a
// button, a checkbox or the text area; focus moves to the tab on collapse and back into the card on expand.
//
// ARRIVAL (the owner's "slight pulsing effect that degrades after about 7 seconds"): the card arrives with the class
// `prove-card--arriving`, whose CSS animation pulses a soft glow and a very small scale, each pulse weaker, to nothing
// at 7 s (PROVE_PULSE_MS); the class is removed at the animation's end (and by a timer at PROVE_PULSE_MS + 500, should
// the end event not come), so `getAnimations()` is empty after it. Under `prefers-reduced-motion: reduce` there is no
// motion: a static highlight (a border colour) that fades over the same 7 s. A card restored by a reload, or opened
// from its tab, does not pulse.
//
// THE RECORD (no new field or kind; evidence/prove.ts): a delivered counterclaim writes the ask rung's `support`
// (intent "rival" or "compare" as flood's cards, target the claim, rung 6, source rules, presenter activity, the
// scaffold's decision key "R-prove:<triggerSeq>:<claim>"), then an ordinary page posing naming it. Save writes ONE
// statement answer: response `disagree` (the refuting stance: the card asks the student to disprove the claim), the
// attached saved runs cited in order (proveRefs: a run of the page by its run number, `{kind: "run", run}`, as the
// statement card cites it, so the reporting layer reads a disagree citing a run; a companion's saved run as the item),
// stamped prompted-content with the support;
// then, when the text area holds words, ONE `rationale` entry (the reason, question "Your reason"); then the support's
// `uptake` "taken". Close and the tab write nothing.
//
// THE FAMILY SEAM (plan 020: "that we will eventually turn into a family-supported feature"): `ProveFrame` below is the
// one place the card's frame is chosen. Today it is always "card" (the page's own frame at the bottom right). A family
// version adds "sibling": a sibling holding a sign with the heading's words, whose pick opens this same body (the form
// and the record are unchanged; the posing would then carry `presenter: "sibling"` and the sign's `shownSeq`, as
// features/statement-family.ts poses). Not built.
import { FLOOD_PROVE_WORDS, FLOOD_STATEMENTS, type EvidenceEntry, type EvidenceRef, type ScaffoldWordRow, type SimRunLifecycle, type StatementPosedEntry } from "@hazbot/contracts";
import type { FeatureContext } from "../main";
import type { EvidenceRecord } from "../evidence/record";
import { shelf } from "../evidence/saved";
import { deriveRunCores } from "../evidence/runs";
import { statementItemProblem } from "../evidence/statement";
import { PROVE_KEY_PREFIX, isProvePosing } from "../evidence/prove";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
// The flood external's names, through features/engine.ts (the one feature that mounts it).
import { floodCounterable, floodPosingIntent, FLOOD_POSING_RUNG, type FloodProvePresenter } from "./engine";
import { itemTitle, type TitleContext } from "./attach-control";
import { floodPoseProblem, floodStatementsOn } from "./flood-statement";
import { FLOOD_WORDS } from "./flood-words";
import { runLifecycleOf } from "./run-record";
import { SAVED_RUNS_WORDS } from "./saved-runs";
import { shownAs } from "./scaffold-words";
import { citedRefsDraft, MAX_CITED_RUNS, posingDraft, rationaleDraft } from "./statement";
import { STATEMENT_CARD_WORDS } from "./statement-words";
import { ATTACH_WORDS } from "./thinking";
import { proveOn } from "./prove-switch";
import { statementCurriculum } from "./statement-mount";

export { PROVE_PARAM, proveOn } from "./prove-switch";

// ---- Pure ---------------------------------------------------------------------------------------------------------------

// The arrival pulse's length (the owner's "about 7 seconds").
export const PROVE_PULSE_MS = 7000;

// The family seam (see the header): the frame the card is shown in. Only "card" is built.
export type ProveFrame = "card";
export const PROVE_FRAME: ProveFrame = "card";

// The approved words the card reuses in place (listed in docs/completion/020-PW1.md for the owner to confirm the place).
export const PROVE_REUSED_WORDS = {
  reasonLabel: "Your reason", // W1-reply-label (approved)
  reasonPlaceholder: "Write your reason here.", // W1-reply-placeholder (approved)
  save: FLOOD_WORDS.save,
  saved: FLOOD_WORDS.saved,
  close: STATEMENT_CARD_WORDS.close,
  chooseRunFirst: STATEMENT_CARD_WORDS.chooseRunFirst,
  attachOpen: ATTACH_WORDS.open,
  picker: ATTACH_WORDS.picker,
  attach: ATTACH_WORDS.attach,
  cancel: ATTACH_WORDS.cancel,
  detach: ATTACH_WORDS.detach,
  allAttached: ATTACH_WORDS.allAttached,
  empty: SAVED_RUNS_WORDS.empty,
} as const;

const proveRow = (id: string): ScaffoldWordRow => {
  const r = FLOOD_PROVE_WORDS.find((x) => x.id === id);
  if (!r) throw new Error(`prove: no wording row ${id}`);
  return r;
};
// A W-PW row's words on this page, with whether they are a draft; null when they may not be shown (scaffold-words.ts).
export function proveWording(id: string, search: string): { readonly text: string; readonly draft: boolean } | null {
  const r = proveRow(id);
  const as = shownAs(r, search);
  return as === null || r.text === null ? null : { text: r.text, draft: as === "draft" };
}

// Why counterclaim `id` may not be put in the card on `page` now, or null: it is a counterable claim of the page
// (flood-situations.ts floodCounterable) and the page's posing rules allow it (flood-statement.ts floodPoseProblem: an
// approved statement of the page, no run in progress, a run completed; the opening's exemption from amendment 11 and
// D8's pause allowance are NOT taken: the owner's "never during a run" and the unit's "never before the first completed
// run").
export function proveProblem(entries: readonly EvidenceEntry[], id: unknown, page: string): string | null {
  if (typeof id !== "string" || !floodCounterable(page).includes(id)) return `${String(id)} is not a counterclaim of this page (${page})`;
  return floodPoseProblem(entries, id, page, { beforeFirstRun: false });
}

// The saved runs the student may attach now: on the shelf, a run (not a moment), completed (the statement validator's
// own item rule, evidence/statement.ts statementItemProblem), newest first as the attach picker lists them.
// Plan 031 unit M (M1): `lifecycle`, the page's own simulation's run lifecycle ("Change my mind" on wildfire and Evolution
// Readiness passes theirs); default flood's, exactly as before.
export function provePickable(entries: readonly EvidenceEntry[], lifecycle: SimRunLifecycle = floodRunLifecycle): string[] {
  const lifecycles = (frame: string | null) => (frame === null ? lifecycle : runLifecycleOf({ key: frame }));
  return [...shelf(entries)]
    .reverse()
    .filter((s) => s.itemKind === "run" && statementItemProblem({ evidence: [{ kind: "item", item: s.item }] }, entries, lifecycles) === null)
    .map((s) => s.item);
}

// The latest counterclaim posing on `page` with no answer, not left since (a reload brings its card back, collapsed).
export function restorableProve(entries: readonly EvidenceEntry[], page: string): StatementPosedEntry | null {
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i]!;
    if (e.kind === "rung" && e.enteredRung !== page) return null;
    if (e.kind !== "statement" || e.response !== null || e.rung !== page || !isProvePosing(entries, e)) continue;
    const answered = entries.some((x) => x.kind === "statement" && x.response !== null && x.posedSeq === e.seq);
    return answered ? null : e;
  }
  return null;
}

// How an attached saved run is cited: a run of the page's own simulation by its run number (`{kind: "run", run}`, as
// the statement card cites flood's completed runs, so the reporting layer reads the answer as a disagree citing a run:
// packages/reporting/src/statements.ts counts run references only); a companion's saved run (the Lab's, on a page that
// hosts it) as the saved item (`{kind: "item", item}`, as the card's companion choices cite it). In the order attached.
// Plan 031 unit M (M1): `lifecycle` as provePickable's (default flood's, as before).
export function proveRefs(entries: readonly EvidenceEntry[], items: readonly string[], lifecycle: SimRunLifecycle = floodRunLifecycle): EvidenceRef[] {
  const saved = shelf(entries);
  const runs = deriveRunCores(entries, lifecycle);
  return items.map((item): EvidenceRef => {
    const s = saved.find((x) => x.item === item);
    const n = s !== undefined && (s.frame ?? null) === null ? runs.find((r) => r.core.startedSeq === s.startedSeq)?.core.run : undefined;
    return n !== undefined ? { kind: "run", run: n } : { kind: "item", item };
  });
}

// What Save appends, in order (the answer, then the reason when there is one); null when no run is attached.
export function proveSaveDrafts(posing: Pick<StatementPosedEntry, "seq" | "statementId" | "supportSeq">, refs: readonly EvidenceRef[], reason: string): { readonly answer: ReturnType<typeof citedRefsDraft>; readonly reason: string | null } | null {
  if (refs.length === 0) return null;
  refs = refs.slice(0, MAX_CITED_RUNS);
  const text = reason.trim();
  return { answer: citedRefsDraft(posing, "disagree", refs), reason: text === "" ? null : text };
}

// ---- DOM ----------------------------------------------------------------------------------------------------------------

const STYLE_ID = "hazbot-prove-style";
export const PROVE_CSS = `
.prove-card{position:fixed;right:10px;bottom:46px;z-index:2147482990;width:300px;max-width:calc(100vw - 20px);max-height:calc(100vh - 120px);
  overflow:auto;box-sizing:border-box;padding:10px 12px;border-radius:8px;border:2px solid rgba(52,44,34,.25);background:#fffdf8;color:#2a241c;
  font:14px/1.4 system-ui,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.18)}
.prove-card[hidden],.prove-tab[hidden]{display:none}
.prove-heading{margin:0 0 4px;font-size:15px;font-weight:700}
.prove-claim{margin:0 0 8px}
.prove-label{display:block;font-weight:600;margin:6px 0 2px}
.prove-reason{width:100%;box-sizing:border-box;min-height:52px;resize:vertical;font:inherit}
.prove-evidence{margin:8px 0 4px}
.prove-evidence-heading{margin:0 0 2px;font-weight:600}
.prove-evidence-heading[data-wording="draft"]::after{content:" [draft]";font-weight:400;color:#8a5a00}
.prove-attached{list-style:none;margin:0 0 4px;padding:0}
.prove-attached li{display:flex;gap:6px;align-items:baseline;justify-content:space-between}
.prove-picker{border:1px solid rgba(52,44,34,.2);border-radius:6px;padding:6px;margin:4px 0}
.prove-picker ul{list-style:none;margin:0 0 4px;padding:0}
.prove-hint{margin:4px 0;color:#5a5044;font-size:13px}
.prove-actions{display:flex;gap:8px;justify-content:flex-end;margin-top:8px}
.prove-tab{position:fixed;right:10px;bottom:46px;z-index:2147482990;padding:4px 10px;border-radius:14px;border:1px solid rgba(52,44,34,.3);
  background:#fffdf8;color:#2a241c;font:600 13px/1.3 system-ui,sans-serif;cursor:pointer;box-shadow:0 1px 6px rgba(0,0,0,.15)}
.prove-card :focus-visible,.prove-tab:focus-visible{outline:2px solid rgba(40,90,160,.9);outline-offset:1px}
@keyframes prove-pulse{
  0%{transform:scale(1);box-shadow:0 2px 10px rgba(0,0,0,.18),0 0 0 0 rgba(230,160,40,.55)}
  7%{transform:scale(1.015);box-shadow:0 2px 10px rgba(0,0,0,.18),0 0 0 8px rgba(230,160,40,.45)}
  14%{transform:scale(1);box-shadow:0 2px 10px rgba(0,0,0,.18),0 0 0 2px rgba(230,160,40,.2)}
  24%{transform:scale(1.01);box-shadow:0 2px 10px rgba(0,0,0,.18),0 0 0 6px rgba(230,160,40,.32)}
  34%{transform:scale(1);box-shadow:0 2px 10px rgba(0,0,0,.18),0 0 0 1px rgba(230,160,40,.14)}
  46%{transform:scale(1.006);box-shadow:0 2px 10px rgba(0,0,0,.18),0 0 0 4px rgba(230,160,40,.2)}
  58%{transform:scale(1);box-shadow:0 2px 10px rgba(0,0,0,.18),0 0 0 1px rgba(230,160,40,.08)}
  72%{transform:scale(1.003);box-shadow:0 2px 10px rgba(0,0,0,.18),0 0 0 2px rgba(230,160,40,.1)}
  86%{transform:scale(1);box-shadow:0 2px 10px rgba(0,0,0,.18),0 0 0 1px rgba(230,160,40,.03)}
  100%{transform:scale(1);box-shadow:0 2px 10px rgba(0,0,0,.18),0 0 0 0 rgba(230,160,40,0)}
}
@keyframes prove-highlight{0%{border-color:rgba(230,160,40,1)}100%{border-color:rgba(52,44,34,.25)}}
.prove-card--arriving{animation:prove-pulse ${PROVE_PULSE_MS}ms ease-out 1 both}
@media (prefers-reduced-motion: reduce){.prove-card--arriving{animation:prove-highlight ${PROVE_PULSE_MS}ms linear 1 both}}
@media (prefers-color-scheme: dark){.prove-card,.prove-tab{background:#2a2620;color:#f0ece4;border-color:rgba(240,236,228,.3)}
  .prove-hint{color:#c8beb0}}
`;

export interface ProveCard extends FloodProvePresenter {
  whyNot(id: unknown): string | null;
  // Poses `id` now (the debug handle; the support's key "R-prove:debug:<id>"); the posing's seq, or null.
  pose(id: unknown): number | null;
  shown(): ProveView | null;
}

export interface ProveView {
  readonly statementId: string;
  readonly posedSeq: number;
  readonly collapsed: boolean;
  readonly arriving: boolean;
  readonly attached: readonly string[];
  readonly frame: ProveFrame;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<Record<string, string>> = {}, text?: string): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v !== undefined) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
};

// How a saved item is named (as flood's words box names it, features/flood-words.ts `titlesOf`).
function titlesOf(sim: FeatureContext["sim"]): TitleContext {
  return {
    sim,
    pageLabel: (page) => {
      const p = sim.pages.list.find((x) => x.id === (sim.pages.retired?.[page ?? ""] ?? page)) as { sourceActivity?: unknown; sourcePage?: unknown } | undefined;
      if (p && typeof p.sourceActivity === "number" && typeof p.sourcePage === "number") return `Activity ${p.sourceActivity}, page ${p.sourcePage}`;
      return page ?? "";
    },
    timeOf: (at) => new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
  };
}

export interface ProveOptions {
  // Plan 021, unit OX4 (gap G9, OX-D7; docs/completion/021-OX4.md): on the open page with open-statements=1, the open
  // view (features/open-statements.ts): the card's rules read the record with each map as its own VIEW PAGE
  // (`open:<map>`), so its counterclaims are the map's (flood-situations.ts floodCounterable on the view page, the union
  // of the map's pages' counterclaims) and the situations' R-prove on the view page is poseable here. Absent (every
  // other page): exactly as before (the host page and the record itself).
  readonly view?: { entries(raw: readonly EvidenceEntry[]): readonly EvidenceEntry[]; page(raw: readonly EvidenceEntry[]): string } | null;
  readonly root?: HTMLElement;
  readonly setTimer?: (fn: () => void, ms: number) => unknown;
  readonly clearTimer?: (t: unknown) => void;
  // Plan 029, "Owner's answers (2026-12-11)" (unit NB3; DU4's VIEW-saved, "the same treatment"): given by main.ts only
  // while a demo user is only viewed, it replaces "Saved." after Save. Absent, exactly as before (byte-identical).
  readonly savedWord?: string;
}

// Called from main.ts on every page; null, and nothing created, without prove=1. On a page whose statements are not
// flood's (or without statements=1, whose posing rules it reads) the switch is refused with a stated reason
// (`window.__hazbot.proveRefused`).
export function mountProve(ctx: Pick<FeatureContext, "sim" | "debug">, record: EvidenceRecord, page: string, search: string, o: ProveOptions = {}): ProveCard | null {
  if (!proveOn(search)) return null;
  const refuse = (reason: string): null => {
    ctx.debug.proveRefused = reason;
    console.warn(reason);
    return null;
  };
  // Decided by members, never by the key (curricula/no-key-tests.test.ts): the page's curriculum's statements must be
  // flood's table, whose counterclaims and claims map the card reads (flood first; wildfire later, docs/completion/020-PW1.md).
  if (statementCurriculum(ctx.sim)?.statements?.table !== FLOOD_STATEMENTS) return refuse(`prove=1 is refused: the card reads flood's statements and claims map for now (plan 020 PW1), and this simulation's statements are not those`);
  if (!floodStatementsOn(search)) return refuse("prove=1 is refused: it needs statements=1 as well (the card's posing rules are the statement card's)");
  const doc = (o.root ?? document.body).ownerDocument;
  const root = o.root ?? doc.body;
  const setTimer = o.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
  const clearTimer = o.clearTimer ?? ((t) => clearTimeout(t as ReturnType<typeof setTimeout>));
  if (!doc.getElementById(STYLE_ID)) {
    const style = doc.createElement("style");
    style.id = STYLE_ID;
    style.textContent = PROVE_CSS;
    doc.head.append(style);
  }
  const W = PROVE_REUSED_WORDS;
  const titles = titlesOf(ctx.sim);
  const heading = proveWording("W-PW-heading", search);
  const evidenceHeading = proveWording("W-PW-evidence-heading", search);

  let posing: StatementPosedEntry | null = null;
  let attached: string[] = [];
  let picks = new Set<string>();
  let pulseTimer: unknown = null;
  let card: HTMLElement | null = null;
  let tab: HTMLButtonElement | null = null;
  let parts: {
    reason: HTMLTextAreaElement;
    list: HTMLUListElement;
    open: HTMLButtonElement;
    picker: HTMLElement;
    pickerList: HTMLUListElement;
    pickerEmpty: HTMLParagraphElement;
    pickerAttach: HTMLButtonElement;
    hint: HTMLParagraphElement;
    save: HTMLButtonElement;
    status: HTMLParagraphElement;
  } | null = null;

  const removeAll = (): void => {
    if (pulseTimer !== null) clearTimer(pulseTimer);
    pulseTimer = null;
    card?.remove();
    tab?.remove();
    card = null;
    tab = null;
    parts = null;
  };

  const endPulse = (): void => {
    if (pulseTimer !== null) clearTimer(pulseTimer);
    pulseTimer = null;
    card?.classList.remove("prove-card--arriving");
  };

  const collapse = (): void => {
    if (!card || !tab) return;
    card.hidden = true;
    tab.hidden = false;
    tab.setAttribute("aria-expanded", "false");
    endPulse();
    tab.focus();
  };
  const expand = (): void => {
    if (!card || !tab) return;
    card.hidden = false;
    tab.hidden = true;
    tab.setAttribute("aria-expanded", "true");
    parts?.reason.focus();
  };

  const refresh = (): void => {
    if (!parts) return;
    const entries = record.entries();
    const pickable = provePickable(entries);
    attached = attached.filter((x) => pickable.includes(x));
    for (const x of [...picks]) if (!pickable.includes(x) || attached.includes(x)) picks.delete(x);
    parts.list.replaceChildren(
      ...attached.map((item) => {
        const name = itemTitle(entries, item, titles);
        const li = el("li", { "data-testid": "prove-attached-item", "data-item": item });
        const off = el("button", { type: "button", "data-testid": "prove-detach", "data-item": item, "aria-label": `${W.detach} ${name}` }, W.detach);
        off.addEventListener("click", () => {
          attached = attached.filter((x) => x !== item);
          refresh();
          parts?.open.focus();
        });
        li.append(el("span", {}, name), off);
        return li;
      }),
    );
    const free = pickable.filter((x) => !attached.includes(x));
    const full = attached.length >= MAX_CITED_RUNS;
    parts.open.disabled = full;
    if (full && !parts.picker.hidden) closePicker();
    parts.pickerEmpty.hidden = free.length > 0;
    parts.pickerEmpty.textContent = shelf(entries).length === 0 ? W.empty : W.allAttached;
    parts.pickerList.replaceChildren(
      ...free.map((item, i) => {
        const li = el("li", { "data-testid": "prove-picker-item", "data-item": item });
        const id = `prove-pick-${i}`;
        const box = el("input", { type: "checkbox", id, "data-testid": "prove-picker-check", "data-item": item });
        box.checked = picks.has(item);
        box.disabled = parts!.picker.hidden !== false;
        box.addEventListener("change", () => {
          if (box.checked) picks.add(item);
          else picks.delete(item);
          refreshConfirm();
        });
        li.append(box, el("label", { for: id }, itemTitle(entries, item, titles)));
        return li;
      }),
    );
    parts.hint.hidden = attached.length > 0;
    parts.save.disabled = attached.length === 0;
    refreshConfirm();
  };
  const refreshConfirm = (): void => {
    if (!parts) return;
    const room = MAX_CITED_RUNS - attached.length;
    parts.pickerAttach.disabled = parts.picker.hidden !== false || picks.size === 0 || picks.size > room;
  };
  const closePicker = (): void => {
    if (!parts) return;
    parts.picker.hidden = true;
    parts.open.setAttribute("aria-expanded", "false");
    picks = new Set();
  };

  const build = (p: StatementPosedEntry, words: string, arriving: boolean, collapsed: boolean): void => {
    removeAll();
    posing = p;
    attached = [];
    picks = new Set();
    const headingId = "prove-heading";
    card = el("section", { class: "prove-card", role: "region", "aria-labelledby": headingId, "data-testid": "prove-card", "data-statement": p.statementId, "data-frame": PROVE_FRAME, id: "prove-card" });
    const h = el("h2", { class: "prove-heading", id: headingId, "data-testid": "prove-heading" }, heading?.text ?? "");
    const claim = el("p", { class: "prove-claim", "data-testid": "prove-claim" }, words);
    const reasonId = "prove-reason";
    const label = el("label", { class: "prove-label", for: reasonId }, W.reasonLabel);
    const reason = el("textarea", { id: reasonId, class: "prove-reason", placeholder: W.reasonPlaceholder, "data-testid": "prove-reason", rows: "3" });
    const evidence = el("div", { class: "prove-evidence", role: "group", "data-testid": "prove-evidence" });
    if (evidenceHeading) {
      const eh = el("p", { class: "prove-evidence-heading", id: "prove-evidence-heading", "data-testid": "prove-evidence-heading" }, evidenceHeading.text);
      if (evidenceHeading.draft) eh.dataset.wording = "draft";
      evidence.setAttribute("aria-labelledby", "prove-evidence-heading");
      evidence.append(eh);
    } else evidence.setAttribute("aria-label", W.attachOpen);
    const list = el("ul", { class: "prove-attached", "data-testid": "prove-attached" });
    const open = el("button", { type: "button", "data-testid": "prove-attach-open", "aria-expanded": "false", "aria-controls": "prove-picker" }, W.attachOpen);
    const picker = el("div", { class: "prove-picker", id: "prove-picker", role: "group", "aria-label": W.picker, "data-testid": "prove-picker" });
    picker.hidden = true;
    const pickerEmpty = el("p", { class: "prove-hint", "data-testid": "prove-picker-empty" });
    const pickerList = el("ul", { "data-testid": "prove-picker-list" });
    const pickerAttach = el("button", { type: "button", "data-testid": "prove-picker-attach" }, W.attach);
    const pickerCancel = el("button", { type: "button", "data-testid": "prove-picker-cancel" }, W.cancel);
    const pickerRow = el("div", { class: "prove-actions" });
    pickerRow.append(pickerAttach, pickerCancel);
    picker.append(pickerEmpty, pickerList, pickerRow);
    evidence.append(list, open, picker);
    const hint = el("p", { class: "prove-hint", "data-testid": "prove-hint" }, W.chooseRunFirst);
    const status = el("p", { class: "prove-hint", role: "status", "aria-live": "polite", "data-testid": "prove-status" });
    const save = el("button", { type: "button", "data-testid": "prove-save" }, W.save);
    const close = el("button", { type: "button", "data-testid": "prove-close", "aria-controls": "prove-card" }, W.close);
    const actions = el("div", { class: "prove-actions" });
    actions.append(save, close);
    card.append(h, claim, label, reason, evidence, hint, actions, status);
    tab = el("button", { type: "button", class: "prove-tab", "data-testid": "prove-tab", "aria-controls": "prove-card", "aria-expanded": "true" }, heading?.text ?? "");
    tab.hidden = true;
    parts = { reason, list, open, picker, pickerList, pickerEmpty, pickerAttach, hint, save, status };

    open.addEventListener("click", () => {
      if (picker.hidden) {
        picker.hidden = false;
        open.setAttribute("aria-expanded", "true");
      } else closePicker();
      refresh();
      if (!picker.hidden) (pickerList.querySelector("input") as HTMLInputElement | null)?.focus();
    });
    pickerCancel.addEventListener("click", () => {
      closePicker();
      refresh();
      open.focus();
    });
    pickerAttach.addEventListener("click", () => {
      const room = MAX_CITED_RUNS - attached.length;
      const chosen = provePickable(record.entries()).filter((x) => picks.has(x)).slice(0, room);
      attached = [...attached, ...chosen];
      closePicker();
      refresh();
      open.focus();
    });
    save.addEventListener("click", () => {
      const p0 = posing;
      if (!p0) return;
      const d = proveSaveDrafts(p0, proveRefs(record.entries(), attached), reason.value);
      if (d === null) return;
      const answer = record.append(d.answer);
      if (d.reason !== null) record.append(rationaleDraft(answer.seq, W.reasonLabel, d.reason));
      if (p0.supportSeq !== null) record.append({ kind: "uptake", supportSeq: p0.supportSeq, outcome: "taken" });
      posing = null;
      removeAll();
      announce(o.savedWord ?? W.saved);
    });
    close.addEventListener("click", collapse);
    card.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        collapse();
      }
    });
    tab.addEventListener("click", expand);
    card.addEventListener("animationend", (ev) => {
      if (ev.target === card) endPulse();
    });
    root.append(card, tab);
    refresh();
    if (arriving) {
      card.classList.add("prove-card--arriving");
      pulseTimer = setTimer(endPulse, PROVE_PULSE_MS + 500);
    }
    if (collapsed) {
      card.hidden = true;
      tab.hidden = false;
      tab.setAttribute("aria-expanded", "false");
    }
  };

  // After Save the card goes; "Saved." is said once in a live region (then removed).
  let live: HTMLElement | null = null;
  const announce = (text: string): void => {
    live?.remove();
    live = el("p", { role: "status", "aria-live": "polite", "data-testid": "prove-saved", style: "position:fixed;right:10px;bottom:46px;margin:0;padding:4px 10px;border-radius:14px;background:#fffdf8;color:#2a241c;font:13px system-ui,sans-serif;box-shadow:0 1px 6px rgba(0,0,0,.15);z-index:2147482990" }, text);
    root.append(live);
    const node = live;
    setTimer(() => node.remove(), 3000);
  };

  const shownNow = (): boolean => posing !== null && card !== null;
  // Plan 021, unit OX4: the rules' entries and page (the open view's, on the open page).
  const view = o.view ?? null;
  const rulesEntries = (): readonly EvidenceEntry[] => (view === null ? record.entries() : view.entries(record.entries()));
  const rulesPage = (): string => (view === null ? page : view.page(record.entries()));
  const whyNot = (id: unknown): string | null => {
    if (shownNow()) return "a Prove me wrong card is already up on this page";
    return proveProblem(rulesEntries(), id, rulesPage());
  };
  const put = (claim: string, decisionKey: string): StatementPosedEntry | null => {
    if (whyNot(claim) !== null) return null;
    const row = FLOOD_STATEMENTS.find((s) => s.id === claim)!;
    const intent = floodPosingIntent(claim)!;
    const support = record.append({ kind: "support", intent, target: claim as never, ladderRung: FLOOD_POSING_RUNG, source: "rules", presenter: "activity", decisionKey });
    const p = record.append(posingDraft(row, support.seq)) as StatementPosedEntry;
    build(p, row.words, true, false);
    return p;
  };

  // A reload brings an unanswered card back, collapsed to its tab (no pulse).
  const restored = restorableProve(rulesEntries(), rulesPage());
  if (restored) {
    const row = FLOOD_STATEMENTS.find((s) => s.id === restored.statementId);
    if (row) build(restored, row.words, false, true);
  }

  record.subscribe((e) => {
    if (e.kind === "saved" || e.kind === "unsaved" || (e.kind === "student-event" && e.name === "SimulationEnded")) refresh();
  });

  const shownView = (): ProveView | null =>
    posing === null || card === null
      ? null
      : { statementId: posing.statementId, posedSeq: posing.seq, collapsed: card.hidden !== false, arriving: card.classList.contains("prove-card--arriving"), attached: [...attached], frame: PROVE_FRAME };

  const api: ProveCard = {
    poseable: (p, claim) => p === rulesPage() && floodCounterable(p).includes(claim),
    present: (claim, decisionKey) => put(claim, decisionKey) !== null,
    whyNot,
    pose: (id) => (typeof id === "string" ? (put(id, `${PROVE_KEY_PREFIX}debug:${id}`)?.seq ?? null) : null),
    shown: shownView,
  };
  ctx.debug.prove = {
    pose: (id: unknown) => api.pose(id),
    whyNot: (id: unknown) => api.whyNot(id),
    shown: () => JSON.parse(JSON.stringify(shownView())) as ProveView | null,
    counterable: () => floodCounterable(rulesPage()),
    frame: PROVE_FRAME,
  };
  return api;
}
