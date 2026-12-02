// Plan 009, unit M4 (from plan 001's unit 14; the owner's H4: "Yes"): a
// control on OUR page that the STUDENT presses to move to the next of the
// three wildfire pages, in the owner's order (plan 007, E4: A2P5, then A2P4,
// then A2P3). It reloads the simulation's iframe with the next page's
// parameters, only between runs (plan 001, K4). The record carries on: its seq
// continues and one `rung` entry marks the new page, so every per-visit rule
// (one statement posing per page visit, the engine's per-visit budget) starts
// again as the existing code already defines a visit, and amendment 11 (the
// first completed run of the session) does not.
//
// What it is not:
//  - never an engine action: nothing here is dispatched, so no
//    `action-dispatched` (or `action-rejected`) entry is written for it, and
//    nothing of ours presses it (the engine, the ladder, a script and an
//    external proposer have no reference to it);
//  - no hold and no cover: it blocks nothing; it only refuses ITSELF while a
//    run is open, while the page's statement card waits for an answer, and
//    while the next page is loading.
//
// Readings (docs/completion/009-M4.md, for the owner to change):
//  - Mounted only with `engine=causal` on wildfire (main.ts), at the end of the
//    thinking region; on the last page in the order (A2P3) there is no control
//    at all, since there is no next page.
//  - Disabled while the statement card shows a posing with no answer yet, or
//    with its picker or prediction frame open: leaving would close the card
//    (it is closed on leaving, as T3 says: "until the student closes it or
//    leaves the page"), and T3's reload rule never brings back a posing once
//    another page has been entered, so that answer would be lost.
//  - The page's URL is updated (history.replaceState) to the new page, so a
//    browser reload after the change opens the page the student is on.
import {
  WILDFIRE_STATEMENTS,
  WILDFIRE_IDEA_NODES,
  type CarriedState,
  type EvidenceEntry,
  type IdeaNodeRow,
  type StatementRow,
} from "@hazbot/contracts";
import type { EvidenceRecord } from "../evidence/record";
import { createRunTracker } from "../evidence/runs";
import { deriveFacts } from "../engine/facts/index";
import { deriveState, mergeAcrossPages } from "../engine/state/index";
import type { FeatureContext } from "../main";
import { simUrl } from "../sim-frame";
import type { StatementCard } from "./statement";

// The owner's order of the three wildfire pages (plan 007, decision E4, answered
// 2026-12-01: "A2P5, then A2P4, then A2P3").
export const WILDFIRE_PAGE_ORDER = ["a2p5", "a2p4", "a2p3"] as const;
export const PAGE_CHANGE_SIM = "wildfire-model";

// Every string the control shows (for the owner's review; not reviewed yet).
export const PAGE_CHANGE_WORDS = {
  next: "Next page",
  runOpen: "You can go to the next page when the run is over.",
  statementOpen: "Answer the statement above before going on.",
  loading: "Loading the next page…",
} as const;

// The page after `page` in the owner's order, or null: on the last page, on a
// page not in the order, or on another simulation.
export function nextPage(sim: string, page: string | null): string | null {
  if (sim !== PAGE_CHANGE_SIM || page === null) return null;
  const i = (WILDFIRE_PAGE_ORDER as readonly string[]).indexOf(page);
  if (i < 0) return null;
  return WILDFIRE_PAGE_ORDER[i + 1] ?? null;
}

// The page the record is on: its latest `rung` entry's page.
export function recordPage(entries: readonly EvidenceEntry[]): string | null {
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i]!;
    if (e.kind === "rung") return e.enteredRung;
  }
  return null;
}

// Whether a run is open, by the same tracker the record uses to abandon runs
// (evidence/runs.ts: SimulationStarted opens; SimulationEnded of any reason,
// SimulationRestarted and SimulationReloaded close). A paused run is open.
export function runOpen(entries: readonly EvidenceEntry[]): boolean {
  const tracker = createRunTracker();
  for (const e of entries) if (e.kind === "student-event") tracker.observe(e.name, e.data, e.seq);
  return tracker.openSeq !== null;
}

export type PageChangeBlock = "loading" | "run-open" | "statement-open";

export interface PageChangeInput {
  readonly next: string | null;
  readonly loading: boolean;
  readonly runOpen: boolean;
  // The statement card shows a posing with no answer, or its picker or frame is open.
  readonly statementOpen: boolean;
}

// Why the control is refused now (the first that applies), or null when it may
// be pressed. With no next page there is nothing to press.
export function pageChangeBlock(s: PageChangeInput): PageChangeBlock | "no-next-page" | null {
  if (s.next === null) return "no-next-page";
  if (s.loading) return "loading";
  if (s.runOpen) return "run-open";
  if (s.statementOpen) return "statement-open";
  return null;
}

// The learner state across every page of the record (what carries from page
// to page; engine/state/merge.ts), with the statement table, so `ideas` is
// present. The same derivation as the inspector's ideas view.
export function learnerStateAcrossPages(
  entries: readonly EvidenceEntry[],
  table: readonly StatementRow[] = WILDFIRE_STATEMENTS,
  nodes: readonly IdeaNodeRow[] = WILDFIRE_IDEA_NODES,
): CarriedState {
  const rungs = [...new Set(entries.flatMap((e) => (e.rung === null ? [] : [e.rung])))];
  const pages = rungs.length === 0 ? [null] : rungs;
  return mergeAcrossPages(pages.map((r) => deriveState(entries, deriveFacts(entries, r), r, table, nodes)));
}

export interface PageChangeStatus {
  readonly page: string | null;
  readonly next: string | null;
  readonly shown: boolean;
  readonly enabled: boolean;
  readonly blocked: PageChangeBlock | "no-next-page" | null;
  readonly loading: boolean;
  // How many page changes this control has made since the page was opened.
  readonly changes: number;
}

export interface PageChange {
  status(): PageChangeStatus;
  // What a press does (the button's click handler). False when refused.
  press(): boolean;
  dispose(): void;
}

export interface PageChangeOptions {
  readonly record: EvidenceRecord;
  // The page's statement card, when there is one (engine=causal).
  readonly card: StatementCard | null;
  // Where the control goes (the thinking region) and the simulation's iframe.
  readonly region: HTMLElement;
  readonly frame: HTMLIFrameElement;
  readonly sim: Pick<FeatureContext["sim"], "key" | "pages">;
  // Updates the page's address to the new page; defaults to history.replaceState.
  readonly setAddress?: (page: string) => void;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, string> = {}, text?: string): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
};

const replaceAddress = (page: string): void => {
  const url = new URL(window.location.href);
  url.searchParams.set("page", page);
  window.history.replaceState(window.history.state, "", url);
};

export function createPageChange(o: PageChangeOptions): PageChange {
  const { record, card, region, frame, sim } = o;
  const setAddress = o.setAddress ?? replaceAddress;
  let loading = false;
  let changes = 0;
  let root: HTMLElement | null = null;
  let button: HTMLButtonElement | null = null;
  let why: HTMLElement | null = null;

  const statementOpen = (): boolean => {
    const shown = card?.shown() ?? null;
    return shown !== null && (!shown.answered || shown.mode !== "ask");
  };
  const input = (): PageChangeInput => {
    const entries = record.entries();
    return { next: nextPage(sim.key, recordPage(entries)), loading, runOpen: runOpen(entries), statementOpen: statementOpen() };
  };

  const render = (): void => {
    const s = input();
    const blocked = pageChangeBlock(s);
    if (blocked === "no-next-page") {
      // The last page in the order: no control at all.
      root?.remove();
      root = button = why = null;
      return;
    }
    if (!root) {
      root = el("div", { class: "page-change", "data-testid": "page-change" });
      button = el("button", { type: "button", class: "page-change-next", "data-testid": "page-change-next", "aria-describedby": "page-change-why" }, PAGE_CHANGE_WORDS.next);
      why = el("p", { id: "page-change-why", class: "page-change-why", role: "status", "aria-live": "polite", "data-testid": "page-change-why" });
      root.append(button, why);
      button.addEventListener("click", () => void press());
    }
    // At the end of the region, after the thinking box (cards are prepended above it).
    if (root.parentElement !== region || region.lastElementChild !== root) region.append(root);
    button!.disabled = blocked !== null;
    why!.textContent = blocked === "loading" ? PAGE_CHANGE_WORDS.loading : blocked === "run-open" ? PAGE_CHANGE_WORDS.runOpen : blocked === "statement-open" ? PAGE_CHANGE_WORDS.statementOpen : "";
  };

  // After the entry's other listeners (the card shows a posing only after the
  // posing is appended), and after a click on the card has changed its mode.
  let queued = false;
  const later = (): void => {
    if (queued) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      render();
    });
  };

  const onLoad = (): void => {
    if (!loading) return;
    loading = false;
    render();
  };
  frame.addEventListener("load", onLoad);

  function press(): boolean {
    const s = input();
    if (pageChangeBlock(s) !== null) return false;
    const target = sim.pages.list.find((p) => p.id === s.next);
    if (!target) return false;
    loading = true;
    changes++;
    // Leaving the page closes the card (T3: it stays "until the student closes
    // it or leaves the page"). Records nothing.
    card?.close();
    // The new page's visit begins here, before the new document can log
    // anything, so every entry it makes is stamped with the new page.
    record.setRung(target.id);
    setAddress(target.id);
    frame.src = simUrl(sim.pages.query(target), sim.key);
    render();
    return true;
  }

  const unsubscribe = record.subscribe(later);
  region.addEventListener("click", later);
  region.addEventListener("input", later);
  render();

  return {
    status() {
      const s = input();
      const blocked = pageChangeBlock(s);
      return { page: recordPage(record.entries()), next: s.next, shown: root !== null && root.isConnected, enabled: blocked === null, blocked, loading, changes };
    },
    press,
    dispose() {
      unsubscribe();
      frame.removeEventListener("load", onLoad);
      region.removeEventListener("click", later);
      region.removeEventListener("input", later);
      root?.remove();
    },
  };
}

// Mounted from main.ts with `engine=causal`, after the thinking box and the
// statement card. Nothing outside a wildfire page in the order gets a control.
// Debug: window.__hazbot.pageChange (plain data).
export function mountPageChange(ctx: FeatureContext, record: EvidenceRecord, card: StatementCard | null): PageChange | null {
  if (ctx.sim.key !== PAGE_CHANGE_SIM) return null;
  const control = createPageChange({ record, card, region: ctx.surface.thinking, frame: ctx.frame, sim: ctx.sim });
  ctx.debug.pageChange = {
    status: () => control.status(),
    learnerState: () => JSON.parse(JSON.stringify(learnerStateAcrossPages(record.entries()))) as CarriedState,
  };
  return control;
}
