// Plan 025, unit SB-B (docs/plans/2026-12-10-025-feat-storyboard-plan.md, SB-D8..D10 and D12's buttons): the
// storyboard's cards, drawn from a block and the `StorySources` (never from the record).
//  - claim card: the full text in the hand, its state and where it was made; expanded, its cited runs with a checkbox
//    each. A checked run is a run block right after the claim with the id `${claim block id}:run:${item}`, so unchecking
//    removes exactly that block.
//  - run card: the label, the split face (main graph | the picture at the peak, else at the end, else the graph alone),
//    the chips, Replay and Create Card (a new artifact block after it).
//  - artifact view card: one or two view slots of one run (a picker each, a pencil each), single/dual, Flip (the run's
//    label, chips and stats in the hand), Replay.
//  - drawer tiles: a tiny main graph beside the map picture (round 5, SB-tile) and the label, or the claim's first two
//    lines.
// Each card redraws itself after its own `ctx.update`, so it reads right whether or not the editor redraws it too.
// Every shown word goes through `ctx.word(id)`; ids `W-SB-*` (drafts, CARD_WORDS) and the claim cards' approved
// "I think" / "I claim" (W-CL-think, W-CL-claim) reused in their own sense.

import type {
  ArtifactBlock,
  CardBlock,
  CardContext,
  ClaimBlock,
  DrawerItem,
  RenderCard,
  RenderDrawerItem,
  RunBlock,
  RunSource,
  RunView,
  Shape,
  StorySources,
  StoryWords,
  ViewId,
} from "./types";
import { injectCardStyle } from "./card-style";
import { momentOfView } from "./moments";
import type { StoryPageNav } from "./sources";
import { isDraftWord } from "./words";
// Plan 025, round 5, SB-record (unit SB-R): the drawing size check and its word.
import { drawingTooLarge, JOURNAL_WORDS } from "./journal";

export const CARD_WORDS: StoryWords = {
  "W-SB-create-card": "Create Card",
  "W-SB-replay": "Replay",
  "W-SB-flip": "Flip",
  "W-SB-one-view": "One view",
  "W-SB-two-views": "Two views",
  "W-SB-draw": "Annotate",
  "W-SB-show-runs": "Show runs",
  "W-SB-hide-runs": "Hide runs",
  "W-SB-no-runs": "No runs with this claim yet.",
  "W-SB-claim-gone": "This claim was removed.",
  "W-SB-run-gone": "This run was removed.",
  "W-SB-replay-elsewhere": "This run was made on another page.",
  "W-SB-view": "View",
  "W-SB-moment": "Moment",
  "W-SB-moment-whole": "Whole run",
};

// Approved words of the claim cards, reused in their own sense (the claim's state).
const REUSED: StoryWords = { "W-CL-think": "I think", "W-CL-claim": "I claim" };

// A word by id; the unit's default when the host has no text for it.
function wordOf(word: (id: string) => string, id: string): string {
  const t = word(id);
  if (t && t !== id) return t;
  return CARD_WORDS[id] ?? REUSED[id] ?? (JOURNAL_WORDS as Readonly<Record<string, string>>)[id] ?? id;
}

// ---- small DOM helpers ----------------------------------------------------------------------------------------------

type Attrs = Record<string, string | undefined>;
function el<K extends keyof HTMLElementTagNameMap>(doc: Document, tag: K, attrs: Attrs = {}, text?: string): HTMLElementTagNameMap[K] {
  const e = doc.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}

const ICONS = {
  replay: '<path d="M5.5 3.5v9l7-4.5z" fill="currentColor" stroke="currentColor" stroke-linejoin="round"/>',
  flip: '<path d="M2.5 6.5a5.5 5.5 0 0 1 10-2.2M13.5 9.5a5.5 5.5 0 0 1-10 2.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M12.8 1.6v3h-3M3.2 14.4v-3h3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
  pencil: '<path d="M10.8 2.7l2.5 2.5-7.6 7.6-3.2.7.7-3.2z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M9.3 4.2l2.5 2.5" stroke="currentColor" stroke-width="1.5"/>',
  // The owner, 2026-12-15: the Annotate button was a pencil like the Edit icons; now overlapping outlines of a circle and
  // a square with a pen laid over them.
  annotate: '<circle cx="5.6" cy="6" r="3.6" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="6.2" y="7.2" width="6.6" height="6.6" rx="0.8" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M13.6 1.4l1.6 1.6-6.1 6.1-2.2.6.6-2.2z" fill="#fff" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>',
  card: '<rect x="2" y="3" width="9" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M13.5 4.5v5M11 7h5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
  one: '<rect x="3" y="3.5" width="10" height="9" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/>',
  two: '<rect x="1.5" y="3.5" width="6" height="9" rx="1.3" fill="none" stroke="currentColor" stroke-width="1.4"/><rect x="8.5" y="3.5" width="6" height="9" rx="1.3" fill="none" stroke="currentColor" stroke-width="1.4"/>',
  whole: '<path d="M2 4v8M14 4v8M4.5 8h7M6.5 6l-2 2 2 2M9.5 6l2 2-2 2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',
  chevron: '<path d="M6 3.5l4.5 4.5L6 12.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
} as const;
type IconName = keyof typeof ICONS;

function icon(doc: Document, name: IconName): SVGSVGElement {
  const svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "sbc-icon");
  svg.innerHTML = ICONS[name];
  return svg;
}

// An icon button: the word is its aria-label and title; `withText` also shows the word.
function iconButton(doc: Document, name: IconName, word: string, action: string, withText = false): HTMLButtonElement {
  const b = el(doc, "button", { type: "button", class: withText ? "sbc-btn sbc-btn-text" : "sbc-btn", "aria-label": word, title: word, "data-action": action });
  b.append(icon(doc, name));
  if (withText) b.append(el(doc, "span", {}, word));
  return b;
}

function chipList(doc: Document, run: RunSource): HTMLUListElement {
  const ul = el(doc, "ul", { class: "sbc-chips", "data-testid": "sbc-chips" });
  for (const c of run.chips) ul.append(el(doc, "li", { class: "sbc-chip", "data-chip": c.id }, c.text));
  return ul;
}

function viewBox(doc: Document, view: RunView, cls = ""): HTMLElement {
  const host = el(doc, "div", { class: `sbc-view ${cls}`.trim(), "data-view": view.id });
  view.render(host);
  return host;
}

function replayButton(doc: Document, run: RunSource, ctx: { sources: StorySources; word(id: string): string }): HTMLButtonElement {
  const word = wordOf(ctx.word, "W-SB-replay");
  const b = iconButton(doc, "replay", word, "replay", true);
  if (!run.canReplay) {
    b.disabled = true;
    b.title = wordOf(ctx.word, "W-SB-replay-elsewhere");
  }
  b.addEventListener("click", () => {
    if (run.canReplay) ctx.sources.replay(run.item);
  });
  return b;
}

// Plan 025 round 5, SB-replay-other (unit SB-G; the owner's note: "Add a question option (and link) to switch to the
// appropriate page to see the replay"): on a card whose run was made on another page (Replay disabled), the words
// "This run was made on another page." and beside them a link, "Go to that page to replay it" (W-SB-replay-goto, a
// DRAFT: only when the word function gives it, i.e. with drafts=1, marked data-wording="draft" and "[draft]"). The link
// goes to the run's page through the sources (`StoryPageNav`, the activity's own page change). Null otherwise: the
// card is as before (the words only as the disabled Replay's title).
function elsewhereNote(doc: Document, run: RunSource, ctx: { sources: StorySources; word(id: string): string }): HTMLElement | null {
  if (run.canReplay) return null;
  const nav = ctx.sources as StorySources & Partial<StoryPageNav>;
  const page = nav.pageElsewhere?.(run.item) ?? null;
  if (page === null || !nav.goToPage) return null;
  const text = ctx.word("W-SB-replay-goto");
  if (!text || text === "W-SB-replay-goto") return null;
  const note = el(doc, "p", { class: "sbc-elsewhere sbc-inert", "data-testid": "sbc-elsewhere" });
  const link = el(doc, "button", { type: "button", class: "sbc-link", "data-action": "goto-page", "data-page": page, "data-testid": "sbc-goto-page" }, text);
  if (isDraftWord(text)) link.dataset.wording = "draft";
  // Plan 025 round 6, SB-link-quiet (unit SB-H; the owner's best guess "disable"): the link is quiet (aria-disabled,
  // greyed by card-style.ts) while the page change is not allowed (`canGoToPage`: the Next page control's own check,
  // features/page-change.ts `canChangeTo`: a run open, the statement card waiting, the next page loading, a replay
  // open), and live again when it is (`onPageNavUpdate`, the moments the Next page control is updated). A press while
  // quiet does nothing. No title: the Next page control's refusal words (PAGE_CHANGE_WORDS) are not approved rows, and
  // this unit adds no words. A link of a card no longer on the page stops listening at the next update.
  const quiet = (): void => {
    const allowed = nav.canGoToPage ? nav.canGoToPage(page) : true;
    if (allowed) link.removeAttribute("aria-disabled");
    else link.setAttribute("aria-disabled", "true");
  };
  quiet();
  if (nav.onPageNavUpdate) {
    let seen = false;
    const off = nav.onPageNavUpdate(() => {
      if (link.isConnected) seen = true;
      else if (seen) return off();
      quiet();
    });
  }
  link.addEventListener("click", () => {
    if (link.getAttribute("aria-disabled") === "true") return;
    void nav.goToPage!(page);
  });
  note.append(el(doc, "span", {}, wordOf(ctx.word, "W-SB-replay-elsewhere")), doc.createTextNode(" "), link);
  return note;
}

function gone(doc: Document, kind: CardBlock["kind"], text: string): HTMLElement {
  return el(doc, "div", { class: "sbc sbc-gone", "data-card": kind, "data-gone": "true", "data-testid": "sbc-gone" }, text);
}

function freshId(prefix: string): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  const tail = c?.randomUUID ? c.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${tail}`;
}

// The run card's picture beside the main graph: at the peak, else at the end.
function pictureOf(run: RunSource): RunView | undefined {
  return run.views.find((v) => v.id === "picture:peak") ?? run.views.find((v) => v.id === "picture:end");
}

const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

// ---- the claim card (SB-D8) -----------------------------------------------------------------------------------------

export const claimRunBlockId = (claimBlockId: string, item: string): string => `${claimBlockId}:run:${item}`;

function claimCard(doc: Document, block: ClaimBlock, ctx: CardContext): HTMLElement {
  const src = ctx.sources.claim(block.claim);
  if (!src) return gone(doc, "claim", wordOf(ctx.word, "W-SB-claim-gone"));
  let cur = block;
  const card = el(doc, "article", { class: "sbc sbc-claim", "data-card": "claim", "data-state": src.state, "data-testid": "sbc-claim" });
  const head = el(doc, "div", { class: "sbc-claim-head" });
  head.append(el(doc, "span", { class: "sbc-state", "data-testid": "sbc-state" }, wordOf(ctx.word, src.state === "claim" ? "W-CL-claim" : "W-CL-think")));
  if (src.where) head.append(el(doc, "span", { class: "sbc-where", "data-testid": "sbc-where" }, src.where));
  card.append(head, el(doc, "p", { class: "sbc-claim-text", "data-testid": "sbc-claim-text" }, src.text));

  const toggle = iconButton(doc, "chevron", "", "expand", true);
  toggle.classList.add("sbc-expand");
  const list = el(doc, "ul", { class: "sbc-claim-runs", "data-testid": "sbc-claim-runs" });
  const showExpanded = (): void => {
    const w = wordOf(ctx.word, cur.expanded ? "W-SB-hide-runs" : "W-SB-show-runs");
    toggle.setAttribute("aria-expanded", String(cur.expanded));
    toggle.setAttribute("aria-label", w);
    toggle.title = w;
    toggle.querySelector("span")!.textContent = w;
    list.hidden = !cur.expanded;
  };
  toggle.addEventListener("click", () => {
    cur = { ...cur, expanded: !cur.expanded };
    ctx.update(cur);
    showExpanded();
  });

  if (src.runs.length === 0) {
    list.append(el(doc, "li", { class: "sbc-none", "data-testid": "sbc-no-runs" }, wordOf(ctx.word, "W-SB-no-runs")));
  }
  for (const item of src.runs) {
    const run = ctx.sources.run(item);
    const li = el(doc, "li");
    const label = el(doc, "label", { class: "sbc-check" });
    const box = el(doc, "input", { type: "checkbox", "data-item": item });
    box.checked = cur.runs.includes(item);
    box.addEventListener("change", () => {
      const id = claimRunBlockId(cur.id, item);
      if (box.checked) {
        // Kept in the claim's own order.
        const runs = src.runs.filter((r) => r === item || cur.runs.includes(r));
        cur = { ...cur, runs };
        ctx.update(cur);
        const runBlock: RunBlock = { id, kind: "run", item };
        ctx.insertAfter(cur.id, [runBlock]);
      } else {
        cur = { ...cur, runs: cur.runs.filter((r) => r !== item) };
        ctx.update(cur);
        ctx.remove(id);
      }
    });
    label.append(box, el(doc, "span", { class: "sbc-check-label" }, run ? run.label : wordOf(ctx.word, "W-SB-run-gone")));
    if (!run) box.disabled = !box.checked;
    li.append(label);
    list.append(li);
  }
  // A claim with no cited runs says so in one quiet line, without an expand control.
  if (src.runs.length === 0) {
    list.hidden = false;
    card.append(list);
  } else {
    card.append(el(doc, "div", { class: "sbc-bar" }), list);
    card.querySelector(".sbc-bar")!.append(toggle);
    showExpanded();
  }
  return card;
}

// ---- the run card (SB-D9) -------------------------------------------------------------------------------------------

function runCard(doc: Document, block: RunBlock, ctx: CardContext): HTMLElement {
  const run = ctx.sources.run(block.item);
  if (!run) return gone(doc, "run", wordOf(ctx.word, "W-SB-run-gone"));
  const card = el(doc, "article", { class: "sbc sbc-run", "data-card": "run", "data-item": run.item, "data-testid": "sbc-run" });
  card.append(el(doc, "div", { class: "sbc-run-head sbc-label", "data-testid": "sbc-run-label" }, run.label));
  const main = run.views[0];
  const pic = pictureOf(run);
  if (main) {
    const split = el(doc, "div", { class: "sbc-split", "data-split": pic && pic !== main ? "two" : "one", "data-testid": "sbc-split" });
    split.append(viewBox(doc, main));
    if (pic && pic !== main) split.append(viewBox(doc, pic));
    card.append(split);
  }
  card.append(chipList(doc, run));
  const bar = el(doc, "div", { class: "sbc-bar" });
  const create = iconButton(doc, "card", wordOf(ctx.word, "W-SB-create-card"), "create-card", true);
  create.disabled = !main;
  create.addEventListener("click", () => {
    if (!main) return;
    // Dual by default (SB-D9): the main view beside the picture at the peak, else (SB-E) the run's own picture at
    // the end / the pause, so a run with no peak picture still opens as two views; single only with no picture.
    const second = ["picture:peak", "picture:end"].find((id) => id !== main.id && run.views.some((v) => v.id === id));
    const views: ArtifactBlock["views"] = second ? [main.id, second] : [main.id];
    const art: ArtifactBlock = { id: freshId("art"), kind: "artifact", item: run.item, views, flipped: false, annotations: views.map(() => []), drawings: {} };
    ctx.insertAfter(block.id, [art]);
  });
  bar.append(replayButton(doc, run, ctx), el(doc, "span", { class: "sbc-spacer" }), create);
  card.append(bar);
  const elsewhere = elsewhereNote(doc, run, ctx);
  if (elsewhere) card.append(elsewhere);
  return card;
}

// Amendment 2 (SB-D17): a card's drawings by view id. A card saved before it has only `annotations` per slot: slot i's
// shapes belong to `views[i]` (the first non-empty slot wins when one view is in both slots).
export function drawingsOf(b: ArtifactBlock): Readonly<Record<ViewId, readonly Shape[]>> {
  if (b.drawings) return b.drawings;
  const out: Record<ViewId, readonly Shape[]> = {};
  b.views.forEach((v, i) => {
    const shapes = b.annotations[i] ?? [];
    if (!(v in out) || (out[v]!.length === 0 && shapes.length > 0)) out[v] = shapes;
  });
  return out;
}

// Plan 025 round 5, SB-moment-pic (unit SB-G; the owner: "Make the slider switch the picture to the nearest captured
// moment"): the run's captured moment picture (`picture:moment:<step>`) nearest to `at`, ties to the earlier one; null
// when the run has none.
export function nearestMomentView(views: readonly { readonly id: ViewId }[], at: number): ViewId | null {
  let best: { id: ViewId; step: number; d: number } | null = null;
  for (const v of views) {
    const step = momentOfView(v.id);
    if (step === null) continue;
    const d = Math.abs(step - at);
    if (best === null || d < best.d || (d === best.d && step < best.step)) best = { id: v.id, step, d };
  }
  return best?.id ?? null;
}

// ---- the artifact view card (SB-D10) --------------------------------------------------------------------------------

function artifactCard(doc: Document, block: ArtifactBlock, ctx: CardContext): HTMLElement {
  const run = ctx.sources.run(block.item);
  if (!run) return gone(doc, "artifact", wordOf(ctx.word, "W-SB-run-gone"));
  const card = el(doc, "article", { class: "sbc sbc-art", "data-card": "artifact", "data-item": run.item, "data-testid": "sbc-artifact" });
  let cur = block;
  let session: { destroy(): void } | null = null;
  // The slots drawn now, so a moment change redraws the views in place (Amendment 1) and moves a moment-picture slot
  // to the nearest captured moment (round 5, SB-moment-pic) without rebuilding the slider being dragged.
  interface LiveSlot { readonly i: number; readonly host: HTMLElement; readonly layer: HTMLElement; readonly pick: HTMLSelectElement; view: RunView | undefined; overlay: SVGSVGElement | null }
  let live: LiveSlot[] = [];
  let momentShown: HTMLElement[] = [];
  const momentOf = (b: ArtifactBlock): number | null => (b.moment === undefined || b.moment === null ? null : b.moment);
  const momentLabel = (m: number | null): string => (m === null ? wordOf(ctx.word, "W-SB-moment-whole") : `${capital(run.timeline?.unit ?? "")} ${m}`.trim());

  const commit = (next: ArtifactBlock): void => {
    cur = next;
    ctx.update(next);
    draw();
  };
  // Amendment 2 (SB-D17): a drawing belongs to the view it was drawn on (`drawings[viewId]`), never to the slot.
  const shapesOf = (b: ArtifactBlock, view: ViewId): readonly Shape[] => drawingsOf(b)[view] ?? [];
  // The block with these views and drawings; `annotations` (required by the type) kept as empty arrays per slot.
  const withViews = (b: ArtifactBlock, views: ArtifactBlock["views"], drawings: Readonly<Record<ViewId, readonly Shape[]>> = drawingsOf(b)): ArtifactBlock =>
    ({ ...b, views, drawings, annotations: views.map(() => []) });

  const slot = (i: number): HTMLElement => {
    const viewId = cur.views[i]!;
    const view = run.views.find((v) => v.id === viewId);
    const wrap = el(doc, "div", { class: "sbc-slot", "data-slot": String(i), "data-testid": "sbc-slot" });
    const head = el(doc, "div", { class: "sbc-slot-head sbc-inert" });
    const viewWord = wordOf(ctx.word, "W-SB-view");
    const pick = el(doc, "select", { class: "sbc-select", "aria-label": viewWord, title: viewWord, "data-action": "view" });
    for (const v of run.views) {
      const o = el(doc, "option", { value: v.id }, v.label);
      if (v.id === viewId) o.selected = true;
      pick.append(o);
    }
    if (!view) pick.append(Object.assign(el(doc, "option", { value: viewId }, "—"), { selected: true }));
    pick.addEventListener("change", () => {
      const views = cur.views.map((v, k) => (k === i ? pick.value : v)) as unknown as ArtifactBlock["views"];
      commit(withViews(cur, views));
    });
    const pencil = iconButton(doc, "annotate", wordOf(ctx.word, "W-SB-draw"), "draw");
    head.append(pick, pencil);

    const host = el(doc, "div", { class: "sbc-view sbc-slot-view", "data-view": viewId });
    host.style.position = "relative";
    const layer = el(doc, "div", { class: "sbc-view-layer" });
    host.append(layer);
    if (view) view.render(layer, momentOf(cur));
    const overlay = ctx.drawShapes(host, shapesOf(cur, viewId)) ?? null;
    live.push({ i, host, layer, pick, view, overlay });

    // Plan 025, round 5, SB-record (unit SB-R): a drawing too large for one record entry (journal.ts
    // `drawingTooLarge`) is not saved: the tools reopen with the drawing as drawn, and a message says why
    // (W-SB-too-large, a DRAFT word; without drafts=1 SB-R's default words, via wordOf). It is never dropped silently.
    let tooLarge: HTMLElement | null = null;
    const clearTooLarge = (): void => {
      tooLarge?.remove();
      tooLarge = null;
    };
    const openSession = (initial: readonly Shape[]): void => {
      // Unit SB-G: the view the slot shows NOW (the slider may have moved a moment-picture slot since it was drawn).
      const viewId = cur.views[i]!;
      setAnnotating(true, host);
      const end = (): void => {
        const s = session;
        session = null;
        try {
          s?.destroy();
        } catch {
          // The annotator may already have closed itself.
        }
      };
      session = ctx.annotate(host, initial, {
        save: (shapes) => {
          end();
          if (drawingTooLarge(cur.id, viewId, shapes)) {
            if (!tooLarge) {
              tooLarge = el(doc, "div", { class: "sbc-too-large", role: "alert", "data-testid": "sbc-too-large" }, wordOf(ctx.word, "W-SB-too-large"));
              tooLarge.style.cssText = "margin:6px 0 0;padding:6px 10px;border-radius:8px;background:#fff5e6;border:1px solid #e0b872;color:#4a3410;font:400 13px/1.3 system-ui,sans-serif;";
              wrap.append(tooLarge);
            }
            openSession(shapes);
            return;
          }
          clearTooLarge();
          commit(withViews(cur, cur.views, { ...drawingsOf(cur), [viewId]: shapes }));
        },
        cancel: () => {
          end();
          clearTooLarge();
          draw();
        },
      });
    };
    pencil.addEventListener("click", () => {
      if (session) return;
      openSession(shapesOf(cur, cur.views[i]!));
    });
    wrap.append(head, host);
    return wrap;
  };

  // While a drawing session is open, the card's other controls are inert.
  const setAnnotating = (on: boolean, host?: HTMLElement): void => {
    card.dataset.annotating = String(on);
    if (host) host.dataset.annotating = String(on);
    card.querySelectorAll<HTMLElement>(".sbc-inert").forEach((e) => {
      e.toggleAttribute("inert", on);
      e.querySelectorAll<HTMLButtonElement | HTMLSelectElement | HTMLInputElement>("button, select, input").forEach((c) => {
        if (on) {
          c.dataset.wasDisabled = String(c.disabled);
          c.disabled = true;
        } else {
          c.disabled = c.dataset.wasDisabled === "true";
          delete c.dataset.wasDisabled;
        }
      });
    });
  };

  // Round 5, SB-moment-pic: a slot showing a captured moment picture shows the one nearest the slider's moment; its
  // view id changes with it (so it persists, and that picture's own drawing shows: Amendment 2). With "Whole run"
  // (m null) it keeps the picture it has; a slot on any other view (a graph, the picture at the peak or the end) keeps it.
  const followMoment = (m: number | null): void => {
    if (m === null) return;
    const near = nearestMomentView(run.views, m);
    if (near === null) return;
    let views = cur.views;
    for (const s of live) {
      const id = views[s.i]!;
      if (momentOfView(id) === null || id === near) continue;
      views = views.map((v, k) => (k === s.i ? near : v)) as unknown as ArtifactBlock["views"];
    }
    if (views === cur.views) return;
    cur = withViews(cur, views);
    for (const s of live) {
      const id = cur.views[s.i]!;
      if (s.host.dataset.view === id) continue;
      s.view = run.views.find((v) => v.id === id);
      s.host.dataset.view = id;
      s.pick.value = id;
      s.overlay?.remove();
      s.overlay = ctx.drawShapes(s.host, shapesOf(cur, id)) ?? null;
    }
  };

  // A moment from the slider: the views redraw in place at once; the block is updated when the drag ends.
  const setMoment = (m: number | null, settle: boolean): void => {
    cur = { ...cur, moment: m };
    card.dataset.moment = m === null ? "whole" : String(m);
    followMoment(m);
    for (const { layer, view } of live) {
      layer.replaceChildren();
      view?.render(layer, m);
    }
    for (const e of momentShown) {
      e.textContent = momentLabel(m);
      if (e.classList.contains("sbc-back-moment")) e.hidden = m === null;
    }
    momentShown[0]?.closest(".sbc-moment")?.setAttribute("data-whole", String(m === null));
    // Unit SB-G after the merge with SB-R (was: also a debounced update 180 ms into a pause of the drag): the block is
    // updated only when the drag ends (the range's `change`), so ONE drag is ONE `artifact` entry in the record,
    // however long it lasts and whichever moment pictures it passes (SB-R's journal writes a views change at once
    // and a moment-only change after its settle time, which a slow drag outlasted).
    if (settle) ctx.update(cur);
  };

  const momentControl = (): HTMLElement | null => {
    const tl = run.timeline;
    if (!tl || tl.steps <= 0) return null;
    const m = momentOf(cur);
    const box = el(doc, "div", { class: "sbc-moment sbc-inert", "data-whole": String(m === null), "data-testid": "sbc-moment" });
    const whole = iconButton(doc, "whole", wordOf(ctx.word, "W-SB-moment-whole"), "moment-whole");
    whole.setAttribute("aria-pressed", String(m === null));
    const momentWord = wordOf(ctx.word, "W-SB-moment");
    const range = el(doc, "input", { type: "range", class: "sbc-range", min: "0", max: String(tl.steps), step: "1", "aria-label": momentWord, title: momentWord, "data-action": "moment" });
    range.value = String(m ?? tl.steps);
    const label = el(doc, "span", { class: "sbc-moment-label", "data-testid": "sbc-moment-label" }, momentLabel(m));
    momentShown.push(label);
    range.addEventListener("input", () => {
      whole.setAttribute("aria-pressed", "false");
      setMoment(Number(range.value), false);
    });
    range.addEventListener("change", () => setMoment(Number(range.value), true));
    whole.addEventListener("click", () => {
      whole.setAttribute("aria-pressed", "true");
      range.value = String(tl.steps);
      setMoment(null, true);
    });
    box.append(whole, range, label);
    return box;
  };

  const draw = (): void => {
    live = [];
    momentShown = [];
    card.dataset.moment = momentOf(cur) === null ? "whole" : String(momentOf(cur));
    const dual = cur.views.length === 2;
    card.dataset.dual = String(dual);
    card.dataset.flipped = String(cur.flipped);
    card.dataset.annotating = "false";
    const flipper = el(doc, "div", { class: "sbc-flipper" });

    // The front: the slots and the footer.
    const front = el(doc, "div", { class: "sbc-face sbc-front", "data-testid": "sbc-front" });
    if (cur.flipped) front.setAttribute("aria-hidden", "true");
    const slots = el(doc, "div", { class: "sbc-slots" });
    for (let i = 0; i < cur.views.length; i++) slots.append(slot(i));
    const foot = el(doc, "div", { class: "sbc-bar sbc-foot sbc-inert" });
    const one = iconButton(doc, "one", wordOf(ctx.word, "W-SB-one-view"), "one-view");
    const two = iconButton(doc, "two", wordOf(ctx.word, "W-SB-two-views"), "two-views");
    one.setAttribute("aria-pressed", String(!dual));
    two.setAttribute("aria-pressed", String(dual));
    two.disabled = !dual && run.views.length < 2;
    one.addEventListener("click", () => {
      if (cur.views.length === 1) return;
      commit(withViews(cur, [cur.views[0]!]));
    });
    two.addEventListener("click", () => {
      if (cur.views.length === 2) return;
      const next = run.views.find((v) => v.id !== cur.views[0]);
      if (!next) return;
      commit(withViews(cur, [cur.views[0]!, next.id]));
    });
    const flip = (): void => commit({ ...cur, flipped: !cur.flipped });
    const flipBtn = iconButton(doc, "flip", wordOf(ctx.word, "W-SB-flip"), "flip");
    flipBtn.addEventListener("click", flip);
    foot.append(one, two, flipBtn, replayButton(doc, run, ctx), el(doc, "span", { class: "sbc-spacer" }), el(doc, "span", { class: "sbc-footnote", "data-testid": "sbc-art-label", title: run.label }, run.label));
    const moment = momentControl();
    const elsewhere = elsewhereNote(doc, run, ctx);
    front.append(slots, ...(moment ? [moment] : []), foot, ...(elsewhere ? [elsewhere] : []));

    // The back: the run's label, chips and stats in the hand.
    const back = el(doc, "div", { class: "sbc-face sbc-back", "data-testid": "sbc-back" });
    if (!cur.flipped) back.setAttribute("aria-hidden", "true");
    const body = el(doc, "div", { class: "sbc-back-body" });
    body.append(el(doc, "p", { class: "sbc-back-title" }, run.label));
    if (run.timeline) {
      const at = el(doc, "p", { class: "sbc-back-moment", "data-testid": "sbc-back-moment" }, momentLabel(momentOf(cur)));
      at.hidden = momentOf(cur) === null;
      momentShown.push(at);
      body.append(at);
    }
    const stats = el(doc, "dl", { class: "sbc-stats", "data-testid": "sbc-stats" });
    for (const s of run.stats) stats.append(el(doc, "dt", {}, s.label), el(doc, "dd", {}, s.value));
    // SB-E: the stats already list each setting (a chip split at ": "); the chips only when there are no stats.
    body.append(stats, ...(run.stats.length > 0 ? [] : [chipList(doc, run)]));
    const backFoot = el(doc, "div", { class: "sbc-bar sbc-foot" });
    const flipBack = iconButton(doc, "flip", wordOf(ctx.word, "W-SB-flip"), "flip");
    flipBack.addEventListener("click", flip);
    backFoot.append(flipBack, replayButton(doc, run, ctx));
    back.append(body, el(doc, "span"), backFoot);
    // Only the side shown takes focus.
    (cur.flipped ? front : back).toggleAttribute("inert", true);

    flipper.append(front, back);
    card.replaceChildren(flipper);
  };
  draw();
  return card;
}

// ---- the exports ----------------------------------------------------------------------------------------------------

export const renderCard: RenderCard = (block: CardBlock, ctx: CardContext): HTMLElement => {
  const doc = document;
  injectCardStyle(doc);
  switch (block.kind) {
    case "claim":
      return claimCard(doc, block, ctx);
    case "run":
      return runCard(doc, block, ctx);
    case "artifact":
      return artifactCard(doc, block, ctx);
  }
};

export const renderDrawerItem: RenderDrawerItem = (item: DrawerItem, sources: StorySources, word: (id: string) => string): HTMLElement => {
  const doc = document;
  injectCardStyle(doc);
  if (item.kind === "run") {
    const run = sources.run(item.ref);
    if (!run) return el(doc, "div", { class: "sbc-tile sbc-tile-gone", "data-tile": "run", "data-gone": "true" }, wordOf(word, "W-SB-run-gone"));
    // Round 5, SB-tile (unit SB-G): the graph and the map side by side (the picture at the peak, else at the end), as
    // the run card's face; the graph alone when the run has no picture. Was: the main graph only.
    const main = run.views[0];
    const pic = pictureOf(run);
    const two = Boolean(main && pic && pic !== main);
    const tile = el(doc, "div", { class: "sbc-tile sbc-tile-run", "data-tile": "run", "data-item": run.item, "data-split": two ? "two" : "one", title: run.label, "data-testid": "sbc-tile" });
    const split = el(doc, "div", { class: "sbc-tile-split", "data-testid": "sbc-tile-split" });
    split.append(main ? viewBox(doc, main) : el(doc, "div", { class: "sbc-view" }));
    if (two) split.append(viewBox(doc, pic!));
    tile.append(split);
    tile.append(el(doc, "span", { class: "sbc-tile-label" }, run.label));
    return tile;
  }
  // Plan 031 unit N (N2): a question's tile: its words.
  if (item.kind === "question") {
    const tile = el(doc, "div", { class: "sbc-tile sbc-tile-claim sbc-tile-question", "data-tile": "question", title: item.text ?? "", "data-testid": "sbc-tile" });
    tile.append(el(doc, "p", { class: "sbc-tile-text" }, item.text ?? ""));
    return tile;
  }
  const claim = sources.claim(item.ref);
  if (!claim) return el(doc, "div", { class: "sbc-tile sbc-tile-gone", "data-tile": "claim", "data-gone": "true" }, wordOf(word, "W-SB-claim-gone"));
  const tile = el(doc, "div", { class: "sbc-tile sbc-tile-claim", "data-tile": "claim", "data-state": claim.state, title: claim.text, "data-testid": "sbc-tile" });
  tile.append(
    el(doc, "span", { class: "sbc-state" }, wordOf(word, claim.state === "claim" ? "W-CL-claim" : "W-CL-think")),
    el(doc, "p", { class: "sbc-tile-text" }, claim.text),
  );
  return tile;
};
