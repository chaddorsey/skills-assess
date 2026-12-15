// Plan 020, unit NB1 (docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md, section B and "Owner's
// answers"; docs/completion/020-NB1.md): the notebook SHELL, common to every simulation that has our left column.
//
// The owner (2026-12-08, verbatim): "The claims will be worked through in a "notebook" that will be at the left side of
// the screen, effectively the drawer we have now, but with a lined notebook background to indicate that it's a working
// space. We'll use a handwriting-like font in the notebook area to indicate that we're working through ideas, and the
// runs will appear as icons on stylized Post-It note cards with curled corners and slight drop shadows. When it's shown
// as a sidebar, the notebook will have a tab for claims (the current interface for now) and a tab for run post-it
// notes. The notebook will be expandable from the right to appear as a drawer extending across the screen."
//
// What it does: RE-HOMES what the left column already holds; behaviour is unchanged.
//  - The column (`.surface-left`, made by main.ts on flood and the Lab) holds the thinking region (`surface.thinking`:
//    the words box, its starter, run choice, Save and attach control; the statement card when posed; the opening's
//    caption) and the saved-runs shelf (features/saved-runs.ts). Both are MOVED (the same elements, their children,
//    listeners and test ids kept) into one notebook with two tabs: Claims (the thinking region) and Runs (the shelf; its
//    cards restyled as Post-it notes, their content unchanged; unit R1 redoes the card face).
//  - The shelf's save row and status line ("Save this run", "Save this moment", the status) are moved to the notebook's
//    footer, shown under BOTH tabs, so a run can be saved while the Claims tab is open. A press of a save control
//    switches to the Runs tab, so the note field the save opens on the new card (its existing behaviour) is seen.
//  - Anything new put into the Claims tab's region while the Runs tab is open (the statement card when it is posed, the
//    opening's caption) switches back to Claims, so a posed card is seen, as it always was.
//  - The expand control (a drawn chevron at the notebook's top-right, on its right edge; its words are its accessible
//    name and tooltip) opens the notebook as a drawer across the screen over the simulation, and back. The simulation
//    is not touched (its iframe stays mounted in its slot), so a run in progress carries on behind the drawer. Esc puts
//    it back (not while a modal dialog, such as the replay viewer, is open). Pressing a card's Replay puts it back too,
//    so the replay is not hidden behind it.
//  - The expanded Runs tab has an empty slot (`notebook-runs-tools`) for unit N2's sorting and filtering.
//  - The handwriting font (Patrick Hand, OFL; apps/activity/public/fonts/patrick-hand/) for the notebook's headings,
//    labels and tab names, and for the student's own typed words in the words box. Approved statement wording and long
//    text stay in the plain font.
//
// Behind `notebook=1`, in flood's defaults profile since plan 021 unit OX5 (OX-D1 (a); was: in NO defaults profile). Without the switch `mountNotebook` returns null at once and touches
// nothing (no element, no style, no font, no debug entry): the page is byte-identical (notebook.test.ts).
// Its words are rows W-NB-* (contracts NOTEBOOK_WORDS, generated from the authored scaffold wording), approved by the
// owner on 2026-12-08 ("go with my claims and runs and the draft for the other two and merge now"), so `notebook=1`
// alone mounts it. Were a row a draft again, the notebook would mount only with drafts=1 (each shown marked [draft]),
// and otherwise be refused, with the reason on `__hazbot.notebookRefused`, the column left exactly as it is.
//
// Wildfire (the owner's answer 6, "Yes -- same component"; after flood). Plan 020, unit WF2 (docs/completion/020-WF2.md):
// wildfire's thinking region and its plan-005 shelf are not in a `.surface-left` column (index.html; main.ts mounts the
// shelf at grid column 1). With notebook=1, `notebookColumn` builds the same column flood's page builds (the thinking
// region moved into it), main.ts mounts the shelf in it (`host`), and `mountNotebook` is called as for flood. Without
// the switch `notebookColumn` returns null and touches nothing. Nothing in this file names a simulation.
//
// Debug: __hazbot.notebook (tab(), wide(), show(tab), setWide(on), status()).
import { NOTEBOOK_WORDS, type ScaffoldWordRow } from "@hazbot/contracts";
import type { DebugHandle } from "../main";
import { shownAs } from "./scaffold-words";

export const NOTEBOOK_PARAM = "notebook";
export const notebookOn = (search: string): boolean => new URLSearchParams(search).get(NOTEBOOK_PARAM) === "1";

export const NOTEBOOK_FONT_URL = `${import.meta.env.BASE_URL}fonts/patrick-hand/PatrickHand-Regular.ttf`;
export const NOTEBOOK_STYLE_ID = "notebook-style";
const DRAFT_MARK = "[draft]";

// Plan 031 unit N (N1; docs/completion/031-N.md): three tabs, My Questions, My Claims and My Runs (the owner's words, in
// that order). Was: Claims and Runs. The Claims tab still opens first: the pinned claims are the centre.
export type NotebookTab = "questions" | "claims" | "runs";
export const NOTEBOOK_TABS: readonly NotebookTab[] = ["questions", "claims", "runs"];
export type NotebookWordId = "W-NB-tab-questions" | "W-NB-tab-claims" | "W-NB-tab-runs" | "W-NB-expand" | "W-NB-collapse";
export interface NotebookWord {
  readonly text: string;
  readonly draft: boolean;
}
export type NotebookWords = Readonly<Record<NotebookWordId, NotebookWord>>;

const WORD_IDS: readonly NotebookWordId[] = ["W-NB-tab-questions", "W-NB-tab-claims", "W-NB-tab-runs", "W-NB-expand", "W-NB-collapse"];

// The notebook's words on a page with this search, or the stated reason it is refused (a row not shown here).
export function notebookWords(search: string, rows: readonly ScaffoldWordRow[] = NOTEBOOK_WORDS): { words: NotebookWords } | { refused: string } {
  const out: Partial<Record<NotebookWordId, NotebookWord>> = {};
  const hidden: string[] = [];
  for (const id of WORD_IDS) {
    const r = rows.find((x) => x.id === id);
    if (!r) throw new Error(`notebook: no wording row ${id}`);
    const as = shownAs(r, search);
    if (as === null || r.text === null) hidden.push(id);
    else out[id] = { text: r.text, draft: as === "draft" };
  }
  if (hidden.length > 0) return { refused: `notebook=1 is refused: its words (${hidden.join(", ")}) are proposed, not approved (shown only with drafts=1)` };
  return { words: out as NotebookWords };
}
const shown = (w: NotebookWord): string => (w.draft ? `${w.text} ${DRAFT_MARK}` : w.text);

export interface NotebookStatus {
  readonly tab: NotebookTab;
  readonly wide: boolean;
}
export interface Notebook {
  readonly root: HTMLElement;
  tab(): NotebookTab;
  wide(): boolean;
  show(tab: NotebookTab): void;
  setWide(on: boolean): void;
  status(): NotebookStatus;
}

export interface NotebookOptions {
  // The left column (`.surface-left`), holding `claims` and the shelf.
  readonly column: HTMLElement;
  // The thinking region (`surface.thinking`).
  readonly claims: HTMLElement;
  // The saved-runs shelf's root (`section.saved-runs`), or null when the page has none (the notebook is then refused).
  readonly shelf: HTMLElement | null;
  readonly search: string;
  readonly debug?: DebugHandle;
  readonly doc?: Document;
  // The wording rows (default: contracts NOTEBOOK_WORDS); a test passes draft rows to see the refusal.
  readonly rows?: readonly ScaffoldWordRow[];
}

export function mountNotebook(o: NotebookOptions): Notebook | null {
  if (!notebookOn(o.search)) return null;
  const words = notebookWords(o.search, o.rows);
  if ("refused" in words) {
    if (o.debug) o.debug.notebookRefused = words.refused;
    return null;
  }
  if (o.shelf === null) {
    if (o.debug) o.debug.notebookRefused = "notebook=1 is refused: this page has no saved-runs shelf for the Runs tab";
    return null;
  }
  const doc = o.doc ?? document;
  const W = words.words;
  const shelf = o.shelf;
  injectStyle(doc);

  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string>, text?: string): HTMLElementTagNameMap[K] => {
    const n = doc.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const draftAttr = (w: NotebookWord): Record<string, string> => (w.draft ? { "data-wording": "draft" } : {});

  const root = make("section", { class: "notebook", id: "notebook", "data-testid": "notebook" });
  const tabs = make("div", { class: "notebook-tabs", role: "tablist", "data-testid": "notebook-tabs" });
  const tabButton = (tab: NotebookTab, w: NotebookWord): HTMLButtonElement =>
    make("button", { type: "button", role: "tab", id: `notebook-tab-${tab}`, class: "notebook-tab", "aria-controls": `notebook-${tab}`, "data-testid": `notebook-tab-${tab}`, ...draftAttr(w) }, shown(w));
  const tabQuestions = tabButton("questions", W["W-NB-tab-questions"]);
  const tabClaims = tabButton("claims", W["W-NB-tab-claims"]);
  const tabRuns = tabButton("runs", W["W-NB-tab-runs"]);
  const expand = make("button", { type: "button", class: "notebook-expand", "aria-controls": "notebook", "data-testid": "notebook-expand" });
  tabs.append(tabQuestions, tabClaims, tabRuns, expand);

  const page = (tab: NotebookTab): HTMLDivElement => make("div", { class: "notebook-page", id: `notebook-${tab}`, role: "tabpanel", "aria-labelledby": `notebook-tab-${tab}`, "data-testid": `notebook-${tab}` });
  const questionsPage = page("questions");
  const claimsPage = page("claims");
  const runsPage = page("runs");
  // Unit N2's slot: sorting and filtering, shown only while the notebook is wide. Empty in NB1.
  const tools = make("div", { class: "notebook-runs-tools", "data-testid": "notebook-runs-tools" });
  const footer = make("div", { class: "notebook-footer", "data-testid": "notebook-footer" });
  const saveRow = shelf.querySelector<HTMLElement>(':scope > [data-testid="saved-runs-save"]');
  const saveStatus = shelf.querySelector<HTMLElement>(':scope > [data-testid="saved-runs-status"]');

  // Move, never re-create: the same elements with their listeners and test ids.
  claimsPage.append(o.claims);
  // Plan 031 iteration 3 (I3-N8; the owner: "Did we lose our method for opening up the left sidebar to show the
  // run-sorting screen? If we didn't, it's not obvious how to open it."): the opener survived (the chevron at the tab
  // row's right end, `notebook-expand`), but with plan 031's third tab the row no longer fit the column and pushed it
  // out of sight. The row is tightened so it shows again, and My Runs gets a visible button with the control's own
  // approved words ("Open the notebook wide" / "Put the notebook back at the side", W-NB-expand / W-NB-collapse).
  // Plan 031 unit H (H6; the owner, 2026-12-15: "The Open the notebook wide button is unnecessary -- the arrows buttons
  // are visible now"): that button is gone; the chevron in the tab row opens and closes the wide notebook.
  // H6 ("when the notebook is open wide, the filters are no longer visible ... They should be available by default any
  // time the notebook is open wide"): the sort-and-filter slot sits under the tab row, outside the pages, so it shows
  // whenever the notebook is wide, whichever tab is open (it was inside My Runs, so My Claims or My Questions open wide
  // showed none). A change made in it while another tab is open opens My Runs, where its effect is.
  runsPage.append(shelf);
  // Plan 031 unit N (N2): My Questions holds the claim cards' questions section (features/claim-cards.ts
  // `claim-questions`: the central questions, the sub-questions and their control), moved, never re-created. A page
  // whose claim cards are not mounted has an empty My Questions.
  const questionsSection = o.claims.querySelector<HTMLElement>('[data-testid="claim-questions"]');
  if (questionsSection) questionsPage.append(questionsSection);
  if (saveRow) footer.append(saveRow);
  if (saveStatus) footer.append(saveStatus);
  root.append(tabs, tools, questionsPage, claimsPage, runsPage, footer);
  o.column.append(root);

  let tab: NotebookTab = "claims";
  let wide = false;
  const show = (next: NotebookTab): void => {
    tab = next;
    for (const [t, button, panel] of [["questions", tabQuestions, questionsPage], ["claims", tabClaims, claimsPage], ["runs", tabRuns, runsPage]] as const) {
      const on = t === next;
      button.setAttribute("aria-selected", String(on));
      button.tabIndex = on ? 0 : -1;
      panel.hidden = !on;
    }
    root.dataset.tab = next;
  };
  const setWide = (on: boolean): void => {
    wide = on;
    o.column.dataset.notebook = on ? "wide" : "side";
    root.dataset.wide = String(on);
    tools.hidden = !on;
    const w = on ? W["W-NB-collapse"] : W["W-NB-expand"];
    expand.setAttribute("aria-expanded", String(on));
    expand.setAttribute("aria-label", shown(w));
    expand.title = shown(w);
    if (w.draft) expand.dataset.wording = "draft";
    else delete expand.dataset.wording;
  };
  show("claims");
  setWide(false);

  tabQuestions.addEventListener("click", () => show("questions"));
  tabClaims.addEventListener("click", () => show("claims"));
  tabRuns.addEventListener("click", () => show("runs"));
  const tabOf: Readonly<Record<NotebookTab, HTMLButtonElement>> = { questions: tabQuestions, claims: tabClaims, runs: tabRuns };
  // The tabs' keys (the ARIA tabs pattern): arrows and Home/End move to a tab and open it.
  tabs.addEventListener("keydown", (ev) => {
    if (ev.target !== tabQuestions && ev.target !== tabClaims && ev.target !== tabRuns) return;
    const order = NOTEBOOK_TABS;
    const i = order.indexOf(tab);
    let next: NotebookTab | null = null;
    if (ev.key === "ArrowRight") next = order[(i + 1) % order.length]!;
    else if (ev.key === "ArrowLeft") next = order[(i + order.length - 1) % order.length]!;
    else if (ev.key === "Home") next = order[0]!;
    else if (ev.key === "End") next = order[order.length - 1]!;
    if (next === null) return;
    ev.preventDefault();
    show(next);
    tabOf[next].focus();
  });
  expand.addEventListener("click", () => setWide(!wide));
  tools.addEventListener("change", () => {
    if (tab !== "runs") show("runs");
  });
  tools.addEventListener("click", (ev) => {
    if (tab !== "runs" && ev.target instanceof Element && ev.target.closest("button")) show("runs");
  });
  // Esc puts the drawer back, unless a modal dialog (the replay viewer, the resource view) is open: Esc is its.
  doc.addEventListener("keydown", (ev) => {
    if (ev.key !== "Escape" || !wide || ev.defaultPrevented) return;
    const target = ev.target instanceof Element ? ev.target : null;
    if (target?.closest("dialog") || doc.querySelector("dialog[open]")) return;
    setWide(false);
    expand.focus();
  });
  // A save switches to the Runs tab (capture: before the shelf's own handler opens the new card's note field).
  footer.addEventListener(
    "click",
    (ev) => {
      if (ev.target instanceof Element && ev.target.closest('[data-testid="saved-runs-save-run"], [data-testid="saved-runs-save-moment"]')) show("runs");
    },
    true,
  );
  // Replay opens its viewer over the simulation: the drawer goes back first, so nothing of it sits over the replay.
  runsPage.addEventListener(
    "click",
    (ev) => {
      if (wide && ev.target instanceof Element && ev.target.closest('[data-testid="saved-card-replay"]')) setWide(false);
    },
    true,
  );
  // Something new in the Claims region (a posed statement card, the opening's caption) while Runs (plan 031: or My
  // Questions) is open: back to Claims.
  const View = doc.defaultView;
  if (View && "MutationObserver" in View) {
    new View.MutationObserver((changes) => {
      if (tab === "claims") return;
      if (changes.some((c) => [...c.addedNodes].some((n) => n.nodeType === 1))) show("claims");
    }).observe(o.claims, { childList: true });
  }

  const notebook: Notebook = {
    root,
    tab: () => tab,
    wide: () => wide,
    show,
    setWide,
    status: () => ({ tab, wide }),
  };
  if (o.debug) {
    o.debug.notebook = {
      tab: () => tab,
      wide: () => wide,
      show: (t: NotebookTab) => show(t),
      setWide: (on: boolean) => setWide(on),
      status: () => ({ tab, wide }),
    };
  }
  return notebook;
}

export interface NotebookColumnOptions {
  // The surface's root (`.surface`), which the column joins, as flood's does.
  readonly root: HTMLElement;
  // The thinking region (`surface.thinking`), moved (never re-created) into the column.
  readonly claims: HTMLElement;
  readonly search: string;
  readonly doc?: Document;
  readonly rows?: readonly ScaffoldWordRow[];
}

// Plan 020, unit WF2: the left column (`div.surface-left`, test id `left-column`) for a page that has none of its own
// (wildfire, engine=causal), built exactly as main.ts builds flood's, holding the thinking region; or null, with nothing
// touched, unless `notebook=1` and the notebook's words may be shown here (so a refused notebook leaves the page as it
// was without the switch). The caller mounts the shelf in it (`host`) and then calls `mountNotebook`.
export function notebookColumn(o: NotebookColumnOptions): HTMLElement | null {
  if (!notebookOn(o.search)) return null;
  if ("refused" in notebookWords(o.search, o.rows)) return null;
  const doc = o.doc ?? document;
  const left = doc.createElement("div");
  left.className = "surface-left";
  left.dataset.testid = "left-column";
  o.root.append(left);
  left.append(o.claims);
  return left;
}

function injectStyle(doc: Document): void {
  if (doc.getElementById(NOTEBOOK_STYLE_ID)) return;
  const style = doc.createElement("style");
  style.id = NOTEBOOK_STYLE_ID;
  style.textContent = notebookCss(NOTEBOOK_FONT_URL);
  doc.head.append(style);
}

// The notebook's style, injected only when it mounts (index.html is unchanged). Its tokens follow the page's (ink
// #2f2a24, the frame edge); the paper, its rules and the Post-it yellow are the notebook's own. No animation.
export function notebookCss(fontUrl: string): string {
  return `
@font-face {
  font-family: "Notebook Hand";
  src: url("${fontUrl}") format("truetype");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
.surface-left[data-notebook] {
  position: relative;
}
.notebook {
  --nb-hand: "Notebook Hand", "Patrick Hand", "Comic Sans MS", cursive;
  --nb-paper: #fffdf5;
  --nb-rule: rgba(86, 134, 189, 0.24);
  --nb-margin: rgba(204, 82, 82, 0.5);
  --nb-postit: #fff3a6;
  --nb-postit-fold: #e8d877;
  /* Plan 031 unit N (N7): the pastel blue of an "I wonder" card; the one colour token this unit adds. */
  --nb-wonder: #dcebfb;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
  height: 100%;
  border-radius: 10px;
  background: var(--nb-paper);
  box-shadow:
    0 0 0 1px var(--frame-edge),
    0 1px 2px rgba(52, 44, 34, 0.06),
    0 6px 18px rgba(52, 44, 34, 0.08);
  font: 400 14px/1.35 system-ui, sans-serif;
  color: #2f2a24;
}
.notebook [hidden] {
  display: none !important;
}
.surface-left[data-notebook="wide"] > .notebook {
  position: absolute;
  top: 0;
  left: 0;
  bottom: 0;
  width: calc(100vw - 12px - var(--pad-right));
  z-index: 12;
  box-shadow:
    0 0 0 1px var(--frame-edge),
    0 2px 4px rgba(52, 44, 34, 0.1),
    0 18px 48px rgba(52, 44, 34, 0.28);
}
/* The tabs: index tabs along the top edge, in the hand. */
.notebook-tabs {
  flex: none;
  display: flex;
  align-items: flex-end;
  gap: 4px;
  padding: 6px 4px 0 22px;
  border-bottom: 1px solid rgba(52, 44, 34, 0.18);
  border-radius: 10px 10px 0 0;
  background: #f1ebdf;
}
/* Plan 031 unit N (N1): three tabs share the row (was two at 14px side padding and 19px type). Plan 031 iteration 3
   (I3-N8): tighter still (15px type, 6px sides), so the expand chevron fits at the row's end again. */
.notebook-tab {
  margin: 0 0 -1px;
  padding: 3px 6px 2px;
  border: 1px solid rgba(52, 44, 34, 0.18);
  border-bottom-color: transparent;
  border-radius: 8px 8px 0 0;
  background: #e8e0d1;
  color: #5a5147;
  font: 400 15px/1.15 var(--nb-hand);
  white-space: nowrap;
  cursor: pointer;
}
.notebook-tab[aria-selected="true"] {
  background: var(--nb-paper);
  border-bottom-color: var(--nb-paper);
  color: #2f2a24;
}
.notebook-tab:hover {
  color: #2f2a24;
}
.notebook-tab:focus-visible,
.notebook-expand:focus-visible {
  outline: 3px solid #1a5fb4;
  outline-offset: 1px;
}
/* The expand control, on the right edge: a drawn chevron (no glyph, no word), pointing right at the side and left
   when wide. */
.notebook-expand {
  align-self: center;
  margin: 0 0 4px auto;
  width: 26px; flex: none;
  height: 26px;
  padding: 0;
  border: 1px solid rgba(52, 44, 34, 0.3);
  border-radius: 999px;
  background: #fff
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 3.5 8.5 8 4 12.5M8 3.5 12.5 8 8 12.5' fill='none' stroke='%232f2a24' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")
    center / 16px 16px no-repeat;
  cursor: pointer;
}
.notebook-expand:hover {
  background-color: #f6f2ec;
}
.notebook-expand[aria-expanded="true"] {
  transform: scaleX(-1);
}
/* The paper: ruled lines and a margin rule on each page. */
.notebook-page {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background-color: var(--nb-paper);
  background-image: repeating-linear-gradient(to bottom, transparent 0 23px, var(--nb-rule) 23px 24px);
  background-position: 0 6px;
}
.notebook-page::before {
  content: "";
  position: absolute;
  top: 0;
  bottom: 0;
  left: 20px;
  width: 1.5px;
  background: var(--nb-margin);
  pointer-events: none;
}
/* NB2 (owner's report 2026-12-10): the region keeps index.html's align-self: start (its width is fit-content), so a
   min-content wider than the page widened it past the paper; capped at the page's width. */
.notebook-page > .surface-thinking {
  flex: 1 1 auto;
  min-height: 0;
  max-width: 100%;
  max-height: none;
  margin: 0;
  padding: 8px 10px 10px 28px;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
  overflow-y: auto;
}
.surface-left[data-notebook="wide"] .notebook-page > .surface-thinking > * {
  max-width: 640px;
}
.notebook .surface-thinking > .thinking-box[data-box="think"] > div:last-child {
  background: var(--nb-paper);
}
/* The hand: headings, labels and the student's own words. Approved statement wording, choices and long text stay
   plain. */
.notebook .thinking-box > legend {
  font: 400 22px/24px var(--nb-hand);
}
.surface-left .notebook .thinking-box > .thinking-attached[data-collapsed] {
  top: -24px;
}
.notebook .thinking-box > label {
  font: 400 17px/1.2 var(--nb-hand);
}
.notebook .thinking-frame > legend,
.notebook .thinking-frame label {
  font-family: var(--nb-hand);
  font-weight: 400;
  font-size: 15px;
}
.notebook .thinking-box > textarea {
  background: rgba(255, 255, 255, 0.7);
  font: 400 18px/1.3 var(--nb-hand);
}
/* Plan 031 unit H (H6; the owner: "when a card is expanded in the wide notebook view it takes up the full horizontal
   extent -- it should expand to a set width ... perhaps double the width of an unexpanded run note?"): while wide, an
   opened run card spans two columns of the shelf's grid (twice an unopened card), not the whole row. At the side the
   shelf is one column, so nothing changes there. */
.surface-left[data-notebook="wide"] .notebook .saved-card:has(> .saved-card-details[open]) {
  grid-column: span 2;
}
/* Plan 031 unit N (N2): the My Questions page: the claim cards' questions section, on the paper as the claims are. */
.notebook-page > .claim-questions {
  flex: 1 1 auto;
  min-height: 0;
  align-content: start;
  padding: 8px 10px 10px 28px;
  overflow-y: auto;
}
/* The Runs page: the shelf, borderless on the paper. */
.notebook-page > .saved-runs {
  flex: 1 1 auto;
  width: auto;
  height: auto;
  min-height: 0;
  margin: 0;
  padding: 8px 8px 4px 28px;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
  align-self: stretch;
}
.notebook .saved-runs-heading {
  font: 400 20px/1.2 var(--nb-hand);
}
.notebook .saved-runs-shelf {
  gap: 12px 10px;
  margin: 0 -8px 0 -4px;
  padding: 6px 8px 10px 4px;
}
.surface-left[data-notebook="wide"] .notebook .saved-runs-shelf {
  grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
}
/* Unit N2's slot (sorting and filtering): present only while wide; empty in NB1. */
/* Plan 031 unit H (H6): under the tab row, on the paper, whichever tab is open; nothing drawn while it is empty (a
   simulation with no sort or filter). */
.notebook-runs-tools {
  flex: none;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 6px 8px 4px 28px;
  background: var(--nb-paper);
}
.notebook-runs-tools:empty {
  display: none;
}
/* A card as a Post-it: yellow, square-cornered, a soft drop shadow, a slight turn, and a curled bottom-right corner.
   An opened card is set straight. Its content is unchanged (unit R1 redoes the face). */
.notebook .saved-card {
  position: relative;
  border-radius: 2px;
  background: var(--nb-postit);
  box-shadow:
    0 1px 1px rgba(52, 44, 34, 0.12),
    0 8px 10px -6px rgba(52, 44, 34, 0.38);
  transform: rotate(-1.2deg);
}
.notebook .saved-card:nth-child(4n + 2) {
  transform: rotate(0.9deg);
}
.notebook .saved-card:nth-child(4n + 3) {
  transform: rotate(-0.5deg);
}
.notebook .saved-card:nth-child(4n + 4) {
  transform: rotate(1.4deg);
}
.notebook .saved-card:has(> .saved-card-details[open]) {
  transform: none;
}
.notebook .saved-card::after {
  content: "";
  position: absolute;
  right: 0;
  bottom: 0;
  width: 16px;
  height: 16px;
  border-top-left-radius: 3px;
  background: linear-gradient(to bottom right, var(--nb-postit-fold) 0 47%, rgba(52, 44, 34, 0.22) 50%, var(--nb-paper) 53% 100%);
  pointer-events: none;
}
.notebook .saved-card-summary {
  border-radius: 2px;
}
.notebook .saved-card-summary:hover {
  background: rgba(52, 44, 34, 0.05);
}
.notebook .saved-card-title {
  font: 400 16px/1.15 var(--nb-hand);
}
.notebook .saved-card-body {
  border-top-color: rgba(52, 44, 34, 0.14);
}
/* The footer: the shelf's save row and status, under both tabs. */
.notebook-footer {
  flex: none;
  display: grid;
  gap: 4px;
  padding: 0 8px 0 28px;
  border-radius: 0 0 10px 10px;
  background: var(--nb-paper);
  font-size: 11.5px;
}
.notebook-footer:has(> :not([hidden]):not(:empty)) {
  padding-top: 6px;
  padding-bottom: 6px;
  border-top: 1px dashed rgba(52, 44, 34, 0.2);
}
.surface-left[data-notebook="wide"] .notebook-footer > .saved-runs-save {
  max-width: 260px;
}
.notebook-footer > .saved-runs-status:empty {
  display: none;
}
`;
}
