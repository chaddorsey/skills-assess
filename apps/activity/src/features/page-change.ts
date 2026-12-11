// Plan 009, unit M4 (from plan 001's unit 14; the owner's H4: "Yes"): a
// control on OUR page that the STUDENT presses to move to the next of the
// three wildfire pages, in Concord's own order (plan 009 amendment 10, the
// owner's ruling of 2026-12-02: A2P3, then A2P4, then A2P5). It reloads the
// simulation's iframe with the next page's parameters, only between runs (plan
// 001, K4). The record carries on: its seq continues and one `rung` entry
// marks the new page, so every per-visit rule (one statement posing per page
// visit, the engine's per-visit budget) starts again as the existing code
// already defines a visit, and amendment 11 (the first completed run of the
// session) does not.
//
// Plan 009, unit M5 (the owner's ruling 13): the same change is also the
// action `nextPage` in the closed vocabulary (tier `edit`). The dispatcher
// realises it through `pageChangePort(control)`: `blocked()` before the record
// is written (a refusal is one `action-rejected`), then `change()` from the
// realiser's `recorded` callback, so `action-dispatched` precedes the `rung`
// entry. There is ONE copy of the change (`change` below), shared by the
// button and the action. No policy row and no rule of the engine's own fires
// it: a script, an explicit engine call (`Engine.nextPage`, source `rules`)
// or a dispatch through the debug handle does.
//
// What the BUTTON is not:
//  - not an action: a press dispatches nothing, so no `action-dispatched` (or
//    `action-rejected`) entry is written for it;
//  - no hold and no cover: it blocks nothing; it only refuses ITSELF while a
//    run is open, while the page's statement card waits for an answer, and
//    while the next page is loading.
//
// Readings (docs/completion/009-M4.md and 009-M5.md, for the owner to change):
//  - Mounted only with `engine=causal` on wildfire (main.ts). The button sits
//    in its own container on the surface, in the gutter's bottom cell below
//    Hazbot's home (grid column 1, row 2; index.html `.page-change`), OUTSIDE
//    the thinking region, so the region's controls and rectangle are what they
//    were (plan 009 M5, orchestrator reading 1). On the last page in the order
//    (A2P5) there is no control at all, since there is no next page.
//  - `nextbutton=0` in the page's URL hides the button entirely (no element);
//    the change itself is still there for `nextPage` (M5).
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
import type { PageChangePort } from "../actions/dispatcher";
import type { StatementCard } from "./statement";
import { viewerOpen } from "./replay";
import { pageSearch } from "../defaults";
import { arrivalTaken, markArrival } from "./page-arrival";
import { curriculumFor, curriculumOf, resolveSim } from "../curricula/index";
import { WILDFIRE_PAGE_ORDER as WILDFIRE_CURRICULUM_PAGE_ORDER } from "../curricula/wildfire-830/index";

// The order of the three wildfire pages: Concord's own (src/rungs/rungs.json),
// plan 009 amendment 10 (the owner, 2026-12-02: "Concord's own sequence").
// M4 was first built on plan 007 E4's "A2P5, then A2P4, then A2P3", which had
// been asked as a build order.
// Plan 019, unit A2: the order is the wildfire curriculum's `pageOrder` (curricula/wildfire-830); this name is kept
// for its readers. The control reads the page's curriculum's order; `PAGE_CHANGE_SIM` is removed.
export const WILDFIRE_PAGE_ORDER = WILDFIRE_CURRICULUM_PAGE_ORDER;

// Every string the control shows (for the owner's review; not reviewed yet).
export const PAGE_CHANGE_WORDS = {
  next: "Next page",
  runOpen: "You can go to the next page when the run is over.",
  statementOpen: "Answer the statement above before going on.",
  loading: "Loading the next page…",
  // Plan 005, V2 (the owner's B5): shown while the control is enabled and a
  // run that has ended is not saved; the change is NOT blocked by it.
  unsavedRun: "Once you go to the next page, this run can no longer be saved.",
} as const;

// Why `nextPage` is refused, as the `action-rejected` reason says it (M5).
export const PAGE_CHANGE_REFUSALS: { readonly [B in PageChangeBlock | "no-next-page"]: string } = {
  "no-next-page": "no-next-page: this page is the last in the page order (or not in it)",
  loading: "loading: the next page is still loading",
  "run-open": "run-open: a run is open; the page changes only between runs",
  // Plan 005, V8 (assessment A9; amendment 75): no `rung` entry may fall
  // inside a replay interval.
  "replay-open": "replay-open: the replay viewer is open",
  "statement-open": "statement-open: the statement card waits for an answer (or its picker is open)",
};

// The URL switch that hides the student's button (M5): `nextbutton=0`.
export const NEXT_BUTTON_PARAM = "nextbutton";
export function nextButtonShown(search: string): boolean {
  return new URLSearchParams(search).get(NEXT_BUTTON_PARAM) !== "0";
}

// Plan 019, unit F6 (OD10): the switch for the control on a simulation with no engine (flood): `nextpage=1`, off by
// default (plan 019 6a: it joins flood's defaults profile only at DF3). A simulation with an engine (wildfire) keeps
// plan 009's switch, `engine=causal`, and never reads this one.
export const NEXT_PAGE_PARAM = "nextpage";
export function nextPageOn(search: string): boolean {
  return new URLSearchParams(search).get(NEXT_PAGE_PARAM) === "1";
}

// The page after `page` in the owner's order, or null: on the last page, on a
// page not in the order, or on another simulation.
export function nextPage(sim: string, page: string | null): string | null {
  const order = curriculumOf(sim)?.pageOrder;
  if (order === undefined || page === null) return null;
  const i = order.indexOf(page);
  if (i < 0) return null;
  return order[i + 1] ?? null;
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

export type PageChangeBlock = "loading" | "run-open" | "replay-open" | "statement-open";

export interface PageChangeInput {
  readonly next: string | null;
  readonly loading: boolean;
  readonly runOpen: boolean;
  // Plan 005, V8: the replay viewer is open (the record's own `replay`
  // entries: features/replay.ts, `viewerOpen`). Absent: not open.
  readonly replayOpen?: boolean;
  // The statement card shows a posing with no answer, or its picker or frame is open.
  readonly statementOpen: boolean;
}

// Why the control is refused now (the first that applies), or null when it may
// be pressed. With no next page there is nothing to press.
export function pageChangeBlock(s: PageChangeInput): PageChangeBlock | "no-next-page" | null {
  if (s.next === null) return "no-next-page";
  if (s.loading) return "loading";
  if (s.runOpen) return "run-open";
  if (s.replayOpen === true) return "replay-open";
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

// The status line: why the control is refused (the first that applies), else,
// when the control can be pressed and a finished run is not saved, that the
// run cannot be saved after the change (plan 005, V2; B5), else nothing.
export function pageChangeWhy(blocked: PageChangeBlock | "no-next-page" | null, unsavedRun: boolean): string {
  if (blocked === "loading") return PAGE_CHANGE_WORDS.loading;
  if (blocked === "run-open") return PAGE_CHANGE_WORDS.runOpen;
  if (blocked === "statement-open") return PAGE_CHANGE_WORDS.statementOpen;
  if (blocked === null && unsavedRun) return PAGE_CHANGE_WORDS.unsavedRun;
  return "";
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
  // Why the change is refused now, or null (M5: the `nextPage` realiser asks).
  blocked(): PageChangeBlock | "no-next-page" | null;
  // The change itself, the one copy (button and action). Does nothing when
  // refused; true when it changed the page.
  change(): boolean;
  // Plan 025 round 5, SB-replay-other (unit SB-G): the same change to another page of the simulation than the next
  // one (the storyboard's "Go to that page to replay it"): refused as `change` is (loading, a run open, the replay
  // open, the statement card waiting), and when `page` is not a page of the simulation or is the page open now. The
  // one `rung` entry, the address, and on flood the arrival mark and the reload, exactly as `change`.
  changeTo(page: string): boolean;
  // Plan 025 round 6, SB-link-quiet (unit SB-H): whether `changeTo(page)` would change the page now. The SAME check
  // `changeTo` makes (`changeRefusedTo`), so the storyboard's link is quiet exactly when the change would be refused.
  canChangeTo(page: string): boolean;
  // Plan 025 round 6, SB-link-quiet (unit SB-H): `listener` is called after each time the control looks again at
  // whether it may change the page (a record entry, a click or input in the thinking region, the new page loaded, a
  // change made): the moments the Next page control itself is updated. Returns the unsubscribe.
  onUpdate(listener: () => void): () => void;
  dispose(): void;
}

export interface PageChangeOptions {
  readonly record: EvidenceRecord;
  // The page's statement card, when there is one (engine=causal).
  readonly card: StatementCard | null;
  // The thinking region: the statement card lives there, and its clicks and
  // input re-render the control. The control is NOT put in it (M5, reading 1).
  readonly region: HTMLElement;
  // Where the control goes: its own place on the surface (main.ts: the
  // surface's root, placed by CSS in the gutter's bottom cell).
  readonly host: HTMLElement;
  // False hides the button entirely (`nextbutton=0`); the change stays. Default true.
  readonly showButton?: boolean;
  readonly frame: HTMLIFrameElement;
  readonly sim: Pick<FeatureContext["sim"], "key" | "pages">;
  // Updates the page's address to the new page; defaults to history.replaceState.
  readonly setAddress?: (page: string) => void;
  // Plan 019, unit F6: whether a run is open, by the simulation's own lifecycle (its facts member's `runOpen`: flood's
  // re-watch of a finished run opens no run, which the record's generic tracker would count as open). Absent: `runOpen`
  // above, exactly as before. Plan 019, unit F2b: wildfire now has a facts member, whose `runOpen` (sims/wildfire-model/
  // facts `wildfireRunOpen`) is the same tracker over the same entries as `runOpen` above, so wildfire's is unchanged.
  readonly runOpen?: (entries: readonly EvidenceEntry[]) => boolean;
  // Plan 005, V2 (B5): true while a run has ended, is not saved, and could
  // still be saved (features/saved-runs.ts). Only the status line reads it:
  // the control is never disabled or delayed by it. Absent: never.
  readonly unsavedRun?: () => boolean;
  // Plan 019, unit F6b: the change as a full page navigation (flood). Called after the `rung` entry is written and the
  // address updated, with that entry and this control's count of changes including this one; the frame is then not
  // touched (the reload replaces the whole page). Absent: the frame is reloaded in place, exactly as before (wildfire).
  readonly navigate?: (page: string, rung: EvidenceEntry, changes: number) => void;
  // Plan 019, unit F6b: the changes made before this page load (a page reached by a navigating change). Default 0.
  readonly changesBefore?: number;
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
  const { record, card, region, host, frame, sim } = o;
  const showButton = o.showButton !== false;
  const setAddress = o.setAddress ?? replaceAddress;
  const isRunOpen = o.runOpen ?? runOpen;
  let loading = false;
  let changes = o.changesBefore ?? 0;
  let root: HTMLElement | null = null;
  let button: HTMLButtonElement | null = null;
  let why: HTMLElement | null = null;
  // Plan 025 round 6, SB-link-quiet (unit SB-H): told after every render (`onUpdate`).
  const updated = new Set<() => void>();

  const statementOpen = (): boolean => {
    const shown = card?.shown() ?? null;
    return shown !== null && (!shown.answered || shown.mode !== "ask");
  };
  const input = (): PageChangeInput => {
    const entries = record.entries();
    return { next: nextPage(sim.key, recordPage(entries)), loading, runOpen: isRunOpen(entries), replayOpen: viewerOpen(entries), statementOpen: statementOpen() };
  };

  const render = (): void => {
    renderControl();
    for (const fn of [...updated]) fn();
  };
  const renderControl = (): void => {
    const s = input();
    const blocked = pageChangeBlock(s);
    if (blocked === "no-next-page" || !showButton) {
      // The last page in the order, or the button switched off: no control at all.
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
    // In its own place on the surface, outside the thinking region.
    if (root.parentElement !== host) host.append(root);
    button!.disabled = blocked !== null;
    why!.textContent = pageChangeWhy(blocked, o.unsavedRun?.() ?? false);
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

  const blocked = (): PageChangeBlock | "no-next-page" | null => pageChangeBlock(input());

  // The change: the ONE copy, for the button and for `nextPage` (to the next page), and for the storyboard's link to a
  // run's page (plan 025 unit SB-G: `changeTo`, any other page).
  // Plan 025 round 6, SB-link-quiet (unit SB-H): the refusal check, taken out of `changeTo` unchanged, so `canChangeTo`
  // makes the very same one. Null when refused; else the page to go to.
  function changeTarget(page: string | null): (typeof sim.pages.list)[number] | null {
    const s = input();
    if (page === null || page === recordPage(record.entries()) || pageChangeBlock({ ...s, next: page }) !== null) return null;
    return sim.pages.list.find((p) => p.id === page) ?? null;
  }
  function changeTo(page: string | null): boolean {
    const target = changeTarget(page);
    if (!target) return false;
    loading = true;
    changes++;
    // Leaving the page closes the card (T3: it stays "until the student closes
    // it or leaves the page"). Records nothing.
    card?.close();
    // The new page's visit begins here, before the new document can log
    // anything, so every entry it makes is stamped with the new page.
    const rung = record.setRung(target.id);
    setAddress(target.id);
    // Plan 019, unit F6b: on flood, the whole page is loaded afresh on the next page (features/page-arrival.ts).
    if (o.navigate) o.navigate(target.id, rung, changes);
    else frame.src = simUrl(sim.pages.query(target), sim.key);
    render();
    return true;
  }
  function change(): boolean {
    return changeTo(input().next);
  }

  // The button's press: the change, nothing dispatched.
  const press = (): boolean => change();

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
    blocked,
    change,
    changeTo: (page: string) => changeTo(page),
    canChangeTo: (page: string) => changeTarget(page) !== null,
    onUpdate(listener: () => void) {
      updated.add(listener);
      return () => void updated.delete(listener);
    },
    dispose() {
      updated.clear();
      unsubscribe();
      frame.removeEventListener("load", onLoad);
      region.removeEventListener("click", later);
      region.removeEventListener("input", later);
      root?.remove();
    },
  };
}

// The port the dispatcher realises `nextPage` through (M5): the same change.
export function pageChangePort(control: Pick<PageChange, "blocked" | "change">): PageChangePort {
  return {
    blocked() {
      const b = control.blocked();
      return b === null ? null : PAGE_CHANGE_REFUSALS[b];
    },
    change() {
      control.change();
    },
  };
}

// Mounted from main.ts with `engine=causal`, after the thinking box and the
// statement card. Nothing outside a wildfire page in the order gets a control.
// The control goes on the surface's root (its own grid cell, index.html), not
// in the thinking region. Debug: window.__hazbot.pageChange (plain data).
export function mountPageChange(
  ctx: FeatureContext,
  record: EvidenceRecord,
  card: StatementCard | null,
  search: string = pageSearch(),
  // Plan 005, V2: the saved-runs feature's "a finished run is not saved" (B5).
  unsavedRun?: () => boolean,
  // Plan 019, unit F6b: how a navigating change reloads the page (tests replace it). Default: location.reload().
  reload: () => void = () => window.location.reload(),
): PageChange | null {
  if (curriculumFor(ctx.sim)?.pageOrder === undefined) return null;
  // Plan 019, unit F6 (OD10): on a simulation with no engine (flood), only with `nextpage=1`.
  const adapter = resolveSim(ctx.sim);
  if (adapter?.engine === undefined && !nextPageOn(search)) return null;
  const factsRunOpen = adapter?.facts?.runOpen;
  // Plan 019, unit F6b (plan 019, F6 "Open before DF3"): on a simulation with no engine (flood), whose features are
  // mounted with the page they load on, "Next page" is a full page navigation to the same address with the next page:
  // the one `rung` entry is written, the arrival is marked, and the page reloads; the record persists (localStorage)
  // and every feature mounts afresh on the new page. Only when the record is persisted: with a record in memory only
  // (storage unusable) a reload would lose it, so the frame is reloaded in place as F6 built it. Wildfire (an engine,
  // which reads the record's page) is unchanged: in place.
  const navigating = adapter?.engine === undefined && record.persisted;
  const arrival = navigating ? arrivalTaken() : null;
  const navigation = navigating
    ? {
        navigate: (page: string, rung: EvidenceEntry, changes: number) => {
          markArrival(ctx.sim.key, { page, seq: rung.seq, changes });
          reload();
        },
        ...(arrival !== null && arrival.page === recordPage(record.entries()) ? { changesBefore: arrival.changes } : {}),
      }
    : {};
  const control = createPageChange({
    record,
    card,
    region: ctx.surface.thinking,
    host: ctx.surface.root,
    frame: ctx.frame,
    sim: ctx.sim,
    showButton: nextButtonShown(search),
    ...(unsavedRun ? { unsavedRun } : {}),
    ...(factsRunOpen ? { runOpen: (entries: readonly EvidenceEntry[]) => factsRunOpen(entries) } : {}),
    ...navigation,
  });
  ctx.debug.pageChange = {
    status: () => control.status(),
    learnerState: () => JSON.parse(JSON.stringify(learnerStateAcrossPages(record.entries()))) as CarriedState,
  };
  return control;
}
