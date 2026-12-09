// Plan 016, unit L2 (docs/plans/2026-12-05-016-feat-lab-water-model-linked-to-flood-explorer-plan.md, section 6b.3 L2;
// 6b.2 Addition 2; sections 3.2 and 3.3): a companion simulation on a page, as tabs within one stage. Common: it reads
// the page's curriculum's K15 member (`companions`) and each companion simulation's own members (pages S2, vocabulary
// S3, run phase S5), and tests no simulation's key, so any simulation can host any other on a page whose curriculum
// declares it. Flood's curriculum declares the Lab water model's two setups on the open flood page (owner answers O4,
// O5).
//
// The switch: `companion=<sim>:<page>` (several, comma-separated, in the tabs' order), off by default. Plan 021, unit
// OX5 (OX-D1 (a)): in flood's defaults profile as `companion=lab:a2p5,lab:a3p2` (was: "never in a defaults profile",
// 6b.7), and read only on a page whose curriculum declares a companion for it: elsewhere it does nothing and says
// nothing. On such a page it is refused, with a stated reason on window.__hazbot.companionRefused and nothing created,
// when: the value is malformed; the page's curriculum does not declare that companion for this page; the companion's
// simulation or page is unknown; a prefixed id collides with the page's own vocabulary; or a tab label or the reason
// is not approved and the page has no drafts=1 (OL4: the labels are the owner's alone, so no unapproved word reaches a
// student).
//
// With it: a tab row above the stage, the page's own simulation first, then one tab per companion the switch names.
// A companion's frame is created on the first press of its tab (no cost for a student who never opens it), then kept
// and hidden when not shown (016-L0.md: hidden frames keep running). Owner answer O2b: no tab is pressed while the
// model in view is `running` (its own `runPhase`): every other tab is disabled and the reason is shown. Pressing a tab
// is the student's act; nothing here presses anything in either model, and Hazbot never presses a tab.
//
// Hazbot's actions (features/actions.ts `CompanionTargets`): the page's vocabulary is the union of its own and each
// companion's with the companion's ids prefixed (`lab:rain-slider`, plan 004 K3, checked here); a prefixed anchor is
// located in its companion's frame; an action at the model that is not in view is refused (`refused`, "that model is
// not in view"), never a silent switch.
//
// Recording (plan 016, unit L3; section 3.4; evidence/frames.ts): the companion's frame has its own LARA host, whose
// events enter the page's ONE record with `frame` = the companion simulation's key (and feed the companion's run phase,
// for O2b); the record gives each companion simulation its own run tracker (EvidenceRecord.addFrame). The page's own
// phase is fed only entries with no `frame`. Each tab press appends the page's `ModelShown` (contracts
// MODEL_SHOWN_EVENT), data `{from, to}` naming the models (the page's own by its key, a companion as `<sim>:<page>`),
// `frame` = the companion shown, absent when the page's own is shown.
//
// Plan 016, unit L7 (section 6b.3 L7, section 3.3): the MODEL-TAB TOUR (`tour:model-tab`), common to any page with a
// companion. Each companion tab is a page control of ours that Hazbot may look at, point at and ring: its anchor is
// `model-tab:<tab>` (for example `model-tab:lab:a2p5`), added to the page's vocabulary beside the prefixed companion
// anchors, located on our page (the tab button), and at no model (never refused as "not in view"). The tour, chosen at
// page load with `tour=model-tab` (the tour switch's second value; `tour=1` is still the page's own tour), plays once
// when the page is ready, through the page tour's machinery (features/tour.ts): for each companion tab in order, look,
// point, ring, wait, clear; then go home. Wordless; it never presses a tab (the student switches models). Its steps
// are the generated MODEL_TAB_TOUR (contracts claim-affordances-lab.ts, authored in affordances-lab.json
// `commonTours`, PROPOSED: the owner's sheet is docs/pedagogy/review/affordance-tours-lab.md). Refused, with the reason
// on window.__hazbot.modelTabTourRefused and nothing dispatched, when `affordance=` is on too (one tour at a time).
// It exists only where the tab row does, so today only with drafts=1 (the tab labels are drafts, OL4).
// Debug: window.__hazbot.modelTabTour.status().
//
// Debug: window.__hazbot.companion() (plain data), window.__hazbot.companionRefused (the reason, when refused).
import { createBridge, createLaraHost, type Bridge, type LaraHost } from "@hazbot/sim-host";
import { MODEL_TAB_TOUR, MODEL_TAB_TOUR_PLACEHOLDER } from "@hazbot/contracts";
import type {
  Action,
  AnchorLookup,
  CurriculumCompanion,
  EvidenceEntry,
  ScaffoldWordRow,
  SimAdapter,
  SimPage,
  SimRunPhaseName,
  SimRunPhaseTracker,
  SimVocabulary,
} from "@hazbot/contracts";
import { createCompanionFrame } from "../sim-frame";
import { modelShownDraft } from "../evidence/frames";
import type { SimLookup } from "../sims/index";
import type { EvidenceRecord } from "../evidence/record";
import type { DebugHandle, FeatureContext } from "../main";
import type { Surface } from "../surface";
import type { CompanionTargets } from "./actions";
import type { FrameSource } from "./saved-runs";
import { wordingRow, shownAs } from "./scaffold-words";
import type { Bridge as PageBridge } from "@hazbot/sim-host";
import type { Actions } from "./actions";
import { createTour, TOUR_PARAM, tourScriptName, type Tour } from "./tour";
import { readyFor, type Readiness } from "./tour-mount";
import { affordanceParam } from "./affordance-tour";
import { isPageAnchor } from "./page-anchors";

export const COMPANION_PARAM = "companion";
export const NOT_IN_VIEW = "that model is not in view";
// The page's own simulation's tab.
export const HOST_TAB = "host";

// ---- Pure: the switch, the declaration, the words, the vocabulary ---------------------------------------------------

export type SwitchRead =
  | { readonly on: false }
  | { readonly on: true; readonly ok: true; readonly wanted: readonly CurriculumCompanion[] }
  | { readonly on: true; readonly ok: false; readonly reason: string };

// `companion=lab:a2p5` (or `lab:a2p5,lab:a3p2`). Absent: off.
export function readSwitch(search: string): SwitchRead {
  const value = new URLSearchParams(search).get(COMPANION_PARAM);
  if (value === null) return { on: false };
  const parts = value.split(",");
  const wanted: CurriculumCompanion[] = [];
  for (const p of parts) {
    const m = /^([^:,\s]+):([^:,\s]+)$/.exec(p);
    if (!m) return { on: true, ok: false, reason: `companion=${value}: each companion is <simulation>:<page>` };
    if (wanted.some((w) => w.sim === m[1] && w.page === m[2])) return { on: true, ok: false, reason: `companion=${value}: ${p} is named twice` };
    wanted.push({ sim: m[1]!, page: m[2]! });
  }
  return { on: true, ok: true, wanted };
}

// Plan 016, unit L7: a companion tab as a target of Hazbot's (a page control of ours, at no model).
export const MODEL_TAB_PREFIX = "model-tab:";
export const modelTabAnchor = (tab: string): string => `${MODEL_TAB_PREFIX}${tab}`;
// `tour=model-tab` plays the model-tab tour at page load (`tour=1` is the page's own tour, features/tour.ts).
export const MODEL_TAB_TOUR_VALUE = "model-tab";

// Plan 019, unit M2 (the orchestrator's ruling on the model-tab tour, 2026-12-07): the acts that stop the model-tab tour
// on a companion page are the host's and every companion's student acts combined (each adapter's `studentActs`, host
// first, each name once), since the page's stream carries both models' events. Undefined when none declares any, so the
// tour takes features/tour.ts DEFAULT_STUDENT_ACTS (was: always the default, wildfire's list).
export function companionStudentActs(host: Pick<SimAdapter, "studentActs">, companions: readonly { readonly adapter: Pick<SimAdapter, "studentActs"> }[]): readonly string[] | undefined {
  const lists = [host.studentActs, ...companions.map((c) => c.adapter.studentActs)].filter((l): l is readonly string[] => l !== undefined);
  return lists.length === 0 ? undefined : [...new Set(lists.flat())];
}
export const modelTabTourOn = (search: string): boolean => new URLSearchParams(search).get(TOUR_PARAM) === MODEL_TAB_TOUR_VALUE;

// The model-tab tour for these companion tabs (ids `<sim>:<page>`, in the tab row's order): the generated steps for
// each tab with its id in place of the placeholder, each tab's clearPulse kept, one goHome at the end.
export function modelTabTourScript(tabs: readonly string[]): string {
  const perTab = MODEL_TAB_TOUR.at(-1) === "goHome" ? MODEL_TAB_TOUR.slice(0, -1) : [...MODEL_TAB_TOUR];
  const lines = tabs.flatMap((tab) => perTab.map((l) => l.split(MODEL_TAB_TOUR_PLACEHOLDER).join(tab)));
  return `${[...lines, "goHome"].join("\n")}\n`;
}

// The page's vocabulary with each companion tab added as an anchor (`model-tab:<tab>`), located on our page.
export function withTabAnchors(vocabulary: SimVocabulary, tabs: readonly string[]): { readonly ok: true; readonly vocabulary: SimVocabulary } | { readonly ok: false; readonly reason: string } {
  const anchors: Record<string, SimVocabulary["anchors"][string]> = { ...vocabulary.anchors };
  for (const tab of tabs) {
    const id = modelTabAnchor(tab);
    if (Object.hasOwn(anchors, id)) return { ok: false, reason: `the model tab's anchor "${id}" is already an anchor of the page` };
    anchors[id] = { by: "css", selector: `[data-testid="companion-tab"][data-tab="${tab}"]` };
  }
  return { ok: true, vocabulary: { ...vocabulary, anchors } };
}

// The tab row's words: the row ids for a host simulation and its companions.
export const tabWordId = (prefix: string, sim: string, page?: string): string => (page === undefined ? `${prefix}tab-${sim}` : `${prefix}tab-${sim}-${page}`);
export const runningWordId = (prefix: string): string => `${prefix}running`;

export interface Words {
  readonly text: string;
  readonly draft: boolean;
}
// A row's words on a page with this search (scaffold-words' rules), or the reason they may not be shown.
export function wordsOf(id: string, rows: readonly ScaffoldWordRow[], search: string): { readonly ok: true; readonly words: Words } | { readonly ok: false; readonly reason: string } {
  let row: ScaffoldWordRow;
  try {
    row = wordingRow(id, rows);
  } catch {
    return { ok: false, reason: `the curriculum has no wording row ${id}` };
  }
  const as = shownAs(row, search);
  if (as === null || row.text === null) return { ok: false, reason: `the words of ${id} are not approved (a draft shows only with drafts=1)` };
  return { ok: true, words: { text: row.text, draft: as === "draft" } };
}

// The page's vocabulary with each companion simulation's anchors added, prefixed `<sim>:` (plan 004 K3: every id must
// exist in that simulation's own table, which it does by construction; a prefixed id the page already has is refused).
// Regions, graph series, gate anchors and predicates stay the page's own.
export function unionVocabulary(host: SimVocabulary, companions: readonly { readonly sim: string; readonly vocabulary: SimVocabulary }[]): { readonly ok: true; readonly vocabulary: SimVocabulary } | { readonly ok: false; readonly reason: string } {
  const anchors: Record<string, SimVocabulary["anchors"][string]> = { ...host.anchors };
  const added = new Set<string>();
  for (const c of companions) {
    if (added.has(c.sim)) continue;
    added.add(c.sim);
    for (const [id, locator] of Object.entries(c.vocabulary.anchors)) {
      const prefixed = `${c.sim}:${id}`;
      if (Object.hasOwn(host.anchors, prefixed)) return { ok: false, reason: `the companion "${c.sim}"'s anchor "${prefixed}" is already an anchor of the page's own simulation` };
      anchors[prefixed] = locator;
    }
  }
  return { ok: true, vocabulary: { ...host, anchors } };
}

// The simulation whose model an action addresses: a companion's key for its prefixed anchor; the page's own for its
// own anchors, regions and graph; null for an action at no model (speech, an emote, going home, a surface target, the
// family, the clean-ups). `companionSims` are the companion simulations' keys.
const GRAPH_ACTIONS: readonly string[] = ["openGraph", "closeGraph", "highlightGraph", "setGraphRange"];
export function modelOf(action: Action, hostKey: string, companionSims: readonly string[]): string | null {
  const a = action as unknown as Record<string, unknown>;
  // Plan 016, unit L7: a model tab is a page control of ours, at no model.
  // Plan 021, unit OX5: so is a page anchor (`page:<name>`, features/page-anchors.ts).
  const anchorModel = (id: string): string | null => (id.startsWith(MODEL_TAB_PREFIX) || isPageAnchor(id) ? null : (companionSims.find((s) => id.startsWith(`${s}:`)) ?? hostKey));
  const target = a.target as { kind?: unknown; id?: unknown } | undefined;
  if (target && typeof target === "object") {
    if (target.kind === "anchor" && typeof target.id === "string") return anchorModel(target.id);
    if (target.kind === "region" || target.kind === "graph") return hostKey;
  }
  if (typeof a.anchor === "string") return anchorModel(a.anchor);
  if (a.region !== undefined && typeof a.region === "object" && a.region !== null) return hostKey;
  if (GRAPH_ACTIONS.includes(action.type)) return hostKey;
  return null;
}

// The reason to refuse an action at a model that is not shown, or null.
export function refusalFor(action: Action, hostKey: string, companionSims: readonly string[], shownSim: string): string | null {
  const m = modelOf(action, hostKey, companionSims);
  if (m === null || m === shownSim) return null;
  return `${NOT_IN_VIEW}: ${action.type} is at the "${m}" model, and the "${shownSim}" model is shown`;
}

export interface CompanionTab {
  readonly id: string;
  readonly sim: string;
  readonly page: string | null;
  readonly words: Words;
}

export type CompanionChoice =
  | { readonly ok: true; readonly tabs: readonly CompanionTab[]; readonly running: Words; readonly companions: readonly { readonly sim: string; readonly adapter: SimAdapter; readonly page: SimPage; readonly tab: string }[]; readonly vocabulary: SimVocabulary }
  | { readonly ok: false; readonly reason: string };

// Whether the switch can run on this page, and what it shows: pure, from the switch, the page's simulation and page,
// and the registry's lookup.
export function companionChoice(search: string, host: SimAdapter, pageId: string, lookup: (key: string) => SimLookup): CompanionChoice | null {
  const read = readSwitch(search);
  if (!read.on) return null;
  const member = host.curriculum?.companions;
  const declared = member?.pages[pageId] ?? [];
  // Plan 021, unit OX5 (OX-D1 (a), the owner's best guess: "companion=lab:a2p5,lab:a3p2 read only on the open page
  // (silent elsewhere, as PA2 did for open-statements)"): the switch is read only on a page whose curriculum declares a
  // companion for it; on any other page it does nothing and says nothing, before its value is even read (it is in
  // flood's defaults profile, so it reaches every flood page). Was: refused with "the page "<page>" of the simulation
  // "<sim>" hosts no companion (its curriculum declares none for it)", and a malformed value refused on any page.
  if (!member || declared.length === 0) return null;
  if (!read.ok) return { ok: false, reason: read.reason };
  const companions: { sim: string; adapter: SimAdapter; page: SimPage; tab: string }[] = [];
  for (const w of read.wanted) {
    if (!declared.some((d) => d.sim === w.sim && d.page === w.page)) {
      return { ok: false, reason: `the page "${pageId}" does not host ${w.sim}:${w.page} (its curriculum declares ${declared.map((d) => `${d.sim}:${d.page}`).join(", ")})` };
    }
    const found = lookup(w.sim);
    if (!found.ok) return { ok: false, reason: `the companion ${w.sim}:${w.page}: ${found.message}` };
    if (found.key === host.key) return { ok: false, reason: `the companion ${w.sim}:${w.page} is the page's own simulation` };
    const page = found.adapter.pages.list.find((p) => p.id === w.page);
    if (!page) return { ok: false, reason: `the companion ${w.sim}:${w.page}: the simulation "${w.sim}" has no page "${w.page}"` };
    companions.push({ sim: w.sim, adapter: found.adapter, page, tab: `${w.sim}:${w.page}` });
  }
  const { prefix, rows } = member.wording;
  const tabs: CompanionTab[] = [];
  const hostWords = wordsOf(tabWordId(prefix, host.key), rows, search);
  if (!hostWords.ok) return { ok: false, reason: hostWords.reason };
  tabs.push({ id: HOST_TAB, sim: host.key, page: null, words: hostWords.words });
  for (const c of companions) {
    const w = wordsOf(tabWordId(prefix, c.sim, c.page.id), rows, search);
    if (!w.ok) return { ok: false, reason: w.reason };
    tabs.push({ id: c.tab, sim: c.sim, page: c.page.id, words: w.words });
  }
  const running = wordsOf(runningWordId(prefix), rows, search);
  if (!running.ok) return { ok: false, reason: running.reason };
  const union = unionVocabulary(host.vocabulary, companions.map((c) => ({ sim: c.sim, vocabulary: c.adapter.vocabulary })));
  if (!union.ok) return { ok: false, reason: union.reason };
  // Plan 016, unit L7: and each companion tab, for the model-tab tour.
  const withTabs = withTabAnchors(union.vocabulary, companions.map((c) => c.tab));
  if (!withTabs.ok) return { ok: false, reason: withTabs.reason };
  return { ok: true, tabs, running: running.words, companions, vocabulary: withTabs.vocabulary };
}

// ---- The page ----------------------------------------------------------------------------------------------------------

export interface CompanionContext {
  readonly sim: SimAdapter;
  readonly surface: Surface;
  readonly frame: HTMLIFrameElement;
  readonly host: LaraHost;
  readonly debug: DebugHandle;
}

export interface Companion {
  // Handed to the actions (features/actions.ts) before they are created.
  readonly targets: CompanionTargets;
  // Puts the tab row on the page; the page's own phase is read from its record.
  mount(record: EvidenceRecord): void;
  // Plan 016, unit L7: the model-tab tour, after `mount`; null without `tour=model-tab` or when refused.
  mountTour(
    ctx: FeatureContext,
    actions: Pick<Actions, "record" | "dispatcher" | "hazbotReady" | "locate" | "frameBox">,
    bridge: Pick<PageBridge, "ready">,
    page: string,
    loading: () => boolean,
    onIdle: () => void,
    search: string,
    after?: Promise<void>,
  ): Tour | null;
  // Plan 016, unit L6c: the page's saved-runs shelf (features/saved-runs.ts), once it is mounted: each companion frame
  // is given to it as one more source (its run phase, run hook, capture and frame) when the frame exists, and it is
  // told which model is in view.
  attachShelf(shelf: CompanionShelf): void;
  // Plan 016, unit L6c (b): each companion simulation once, in the tabs' order: its key (the `frame` its entries carry)
  // and its adapter. The statement card's picker reads their saved runs (features/flood-statement.ts).
  // Plan 019, unit G4: + `pages`, the companion's pages the tabs show (hosted statements, features/flood-statement.ts).
  readonly sims: readonly { readonly sim: string; readonly adapter: SimAdapter; readonly pages: readonly string[] }[];
}

// Plan 016, unit L6c: what the companion needs of the shelf (saved-runs.ts `SavedRuns`).
export interface CompanionShelf {
  addSource(source: FrameSource): boolean;
  show(id: string | null): void;
}

interface FrameState {
  readonly tab: string;
  readonly sim: string;
  iframe: HTMLIFrameElement | null;
  bridge: Bridge | null;
  phase: SimRunPhaseTracker | null;
  // Plan 016, unit L6c: the frame as a saved-runs source, once created (null for the page's own).
  source: FrameSource | null;
}

const draftText = (w: Words): string => (w.draft ? `${w.text} [draft]` : w.text);

// Null without the switch. Refused: null, with the reason on the debug handle and nothing created.
export function prepareCompanion(ctx: CompanionContext, pageId: string, search: string, lookup: (key: string) => SimLookup): Companion | null {
  const choice = companionChoice(search, ctx.sim, pageId, lookup);
  if (choice === null) return null;
  if (!choice.ok) {
    ctx.debug.companionRefused = choice.reason;
    console.warn(`companion: refused: ${choice.reason}`);
    return null;
  }
  const chosen: Extract<CompanionChoice, { ok: true }> = choice;
  const hostKey = ctx.sim.key;
  const companionSims = [...new Set(choice.companions.map((c) => c.sim))];
  const frames = new Map<string, FrameState>();
  frames.set(HOST_TAB, { tab: HOST_TAB, sim: hostKey, iframe: ctx.frame, bridge: null, phase: null, source: null });
  for (const c of choice.companions) frames.set(c.tab, { tab: c.tab, sim: c.sim, iframe: null, bridge: null, phase: null, source: null });
  let shown = HOST_TAB;
  // Plan 016, unit L6c: the page's shelf, once attached.
  let shelf: CompanionShelf | null = null;
  const shelfShow = (): void => shelf?.show(shown === HOST_TAB ? null : shown);
  const shownSim = (): string => frames.get(shown)!.sim;
  // The tab buttons, once mounted (Plan 016, unit L7: located for the model-tab anchors).
  const tabButtons = new Map<string, HTMLButtonElement>();

  const targets: CompanionTargets = {
    vocabulary: choice.vocabulary,
    anchorRect(id: string): AnchorLookup | null {
      // Plan 016, unit L7: a model tab, on our page.
      if (id.startsWith(MODEL_TAB_PREFIX)) {
        const b = tabButtons.get(id.slice(MODEL_TAB_PREFIX.length));
        if (!b || !b.isConnected) return { found: false, testId: id };
        const r = b.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return { found: false, testId: id };
        return { found: true, testId: id, rect: { x: r.left, y: r.top, width: r.width, height: r.height } };
      }
      const sim = companionSims.find((s) => id.startsWith(`${s}:`));
      if (sim === undefined) return null;
      const f = frames.get(shown)!;
      if (f.sim !== sim || !f.bridge) return { found: false, testId: id };
      return f.bridge.anchorRect(id.slice(sim.length + 1));
    },
    inView: (action) => refusalFor(action, hostKey, companionSims, shownSim()),
  };

  const mount = (record: EvidenceRecord): void => {
    const root = ctx.surface.root;
    const slot = ctx.surface.simSlot;
    root.dataset.companion = "on";
    // The page's own phase: fed every entry in order, then each new one and each hello (as the saved runs read it).
    const hostState = frames.get(HOST_TAB)!;
    hostState.phase = ctx.sim.runPhase?.create() ?? null;
    const feedHost = (e: EvidenceEntry): void => {
      const p = hostState.phase;
      if (!p) return;
      if (e.kind === "session") p.newSession();
      else if (e.kind === "rung") p.pageChanged();
      // Plan 016, L3: the page's own events only (a companion's carry `frame`).
      else if (e.kind === "student-event" && e.frame === undefined) p.observe(e.name, e.data, e.seq);
    };
    // Plan 016, L3: each companion simulation's run tracker in the record (before any of its events can arrive).
    for (const c of chosen.companions) record.addFrame(c.sim, c.adapter.runLifecycle ?? null);
    for (const e of record.entries()) feedHost(e);
    record.subscribe((e) => {
      feedHost(e);
      render();
    });
    ctx.host.subscribeHello(() => {
      hostState.phase?.handshake();
      render();
    });

    // ---- the tab row
    const row = document.createElement("div");
    row.className = "companion-tabs";
    row.dataset.testid = "companion-tabs";
    const list = document.createElement("div");
    list.className = "companion-tablist";
    list.setAttribute("role", "tablist");
    const reason = document.createElement("p");
    reason.className = "companion-reason";
    reason.dataset.testid = "companion-reason";
    reason.id = "companion-reason";
    reason.textContent = draftText(choice.running);
    if (choice.running.draft) reason.dataset.wording = "draft";
    reason.hidden = true;
    const buttons = new Map<string, HTMLButtonElement>();
    for (const t of choice.tabs) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "companion-tab";
      b.dataset.testid = "companion-tab";
      b.dataset.tab = t.id;
      b.dataset.sim = t.sim;
      b.setAttribute("role", "tab");
      b.textContent = draftText(t.words);
      if (t.words.draft) b.dataset.wording = "draft";
      b.addEventListener("click", () => press(t.id));
      buttons.set(t.id, b);
      tabButtons.set(t.id, b);
      list.append(b);
    }
    row.append(list, reason);
    slot.prepend(row);

    // A model as `ModelShown` names it: the page's own by its key, a companion by its tab id `<sim>:<page>`.
    const modelName = (tab: string): string => (tab === HOST_TAB ? hostKey : tab);
    const phaseName = (tab: string): SimRunPhaseName | null => frames.get(tab)?.phase?.current.phase ?? null;
    // O2b: while the model in view runs, no other tab can be pressed.
    const blocked = (): boolean => phaseName(shown) === "running";

    function render(): void {
      const stop = blocked();
      for (const [id, b] of buttons) {
        const selected = id === shown;
        b.setAttribute("aria-selected", String(selected));
        b.tabIndex = selected ? 0 : -1;
        b.disabled = !selected && stop;
        if (b.disabled) b.setAttribute("aria-describedby", reason.id);
        else b.removeAttribute("aria-describedby");
      }
      reason.hidden = !stop;
    }

    // The companion's frame, on the first press of its tab: its own LARA host (its events feed only its phase until
    // plan 016 L3 records them), its bridge (for Hazbot's prefixed anchors) and its phase.
    function create(state: FrameState): void {
      const c = chosen.companions.find((x) => x.tab === state.tab);
      if (!c) return;
      const iframe = createCompanionFrame(slot, c.adapter.pages.query(c.page), c.sim, c.adapter.title, c.page.id);
      const host = createLaraHost({ iframe, interactiveName: c.adapter.interactiveName });
      state.iframe = iframe;
      state.bridge = createBridge(iframe, c.adapter);
      state.phase = c.adapter.runPhase?.create() ?? null;
      let seq = 0;
      host.subscribe((e) => {
        // Plan 016, L3: into the page's one record, with the companion's frame.
        record.appendStreamEvent(e, c.sim);
        state.phase?.observe(e.name, e.data, ++seq);
        render();
      });
      host.subscribeHello(() => {
        state.phase?.handshake();
        render();
      });
      // Plan 016, unit L6c: the frame as one more source of the page's shelf.
      state.source = { id: c.tab, frame: c.sim, sim: c.adapter, run: state.bridge.run, capture: state.bridge.capture, liveFrame: iframe, subscribeHello: (fn) => host.subscribeHello(fn) };
      shelf?.addSource(state.source);
    }

    function press(tab: string): void {
      if (tab === shown || blocked()) return;
      const state = frames.get(tab);
      if (!state) return;
      if (!state.iframe) create(state);
      const from = shown;
      shown = tab;
      for (const f of frames.values()) if (f.iframe) f.iframe.hidden = f.tab !== shown;
      shelfShow();
      // Plan 016, L3: the student's press, in the record (render follows through the record's listener).
      record.append(modelShownDraft(modelName(from), modelName(tab), tab === HOST_TAB ? null : state.sim));
      render();
    }

    render();
    ctx.debug.companion = () => ({
      shown,
      shownSim: shownSim(),
      blocked: blocked(),
      tabs: choice.tabs.map((t) => ({ id: t.id, sim: t.sim, page: t.page, label: t.words.text, draft: t.words.draft, disabled: buttons.get(t.id)!.disabled, selected: t.id === shown })),
      frames: [...frames.values()].map((f) => ({ tab: f.tab, sim: f.sim, created: f.iframe !== null, hidden: f.iframe ? f.iframe.hidden : null, phase: phaseName(f.tab) })),
    });
  };

  const attachShelf = (s: CompanionShelf): void => {
    shelf = s;
    for (const f of frames.values()) if (f.source) s.addSource(f.source);
    shelfShow();
  };


  // Plan 016, unit L7: the model-tab tour (see the header).
  const mountTour: Companion["mountTour"] = (fctx, actions, bridge, page, loading, onIdle, search, after) => {
    if (!modelTabTourOn(search)) return null;
    const id = affordanceParam(search);
    if (id !== null) {
      ctx.debug.modelTabTourRefused = `tour=${MODEL_TAB_TOUR_VALUE} is refused: affordance=${id} is on (one tour at a time)`;
      return null;
    }
    const tabs = chosen.companions.map((c) => c.tab);
    const scripts = { [tourScriptName(page)]: modelTabTourScript(tabs) };
    const tourCtx: FeatureContext = { ...fctx, sim: { ...fctx.sim, vocabulary: chosen.vocabulary } };
    // A tab is on our page, outside the simulation's frame by design: its point must resolve and settle anywhere in the
    // window (tour-ready.ts `placed` keeps only points inside the box it is given).
    const viewport = () => ({ x: 0, y: 0, width: window.innerWidth, height: window.innerHeight });
    const readiness: Readiness[] = [];
    const readyNow = readyFor(tourCtx, { hazbotReady: actions.hazbotReady, locate: actions.locate, frameBox: viewport }, bridge, loading, scripts, readiness);
    const tour = createTour({
      record: actions.record,
      stream: fctx.host,
      scripts,
      vocabulary: chosen.vocabulary,
      // Plan 019, unit M2: the host's and the companions' student acts combined (absent: the default list).
      ...((acts) => (acts ? { studentActs: acts } : {}))(companionStudentActs(fctx.sim, chosen.companions)),
      dispatch: (request) => actions.dispatcher.dispatch(request),
      cancelOwner: (owner) => actions.dispatcher.cancelOwner(owner),
      ready: after ? (name: string): Promise<void> => after.then(() => readyNow(name)) : readyNow,
      onIdle,
    });
    ctx.debug.modelTabTour = { status: () => JSON.parse(JSON.stringify({ tabs, page, ...tour.status(), readiness })) as unknown };
    return tour;
  };

  // Plan 016, unit L6c (b): each companion simulation once (two setups of the Lab share one frame key, L3).
  // Plan 019, unit G4: with the pages each simulation's tabs show.
  const sims = companionSims.map((sim) => ({ sim, adapter: chosen.companions.find((c) => c.sim === sim)!.adapter, pages: chosen.companions.filter((c) => c.sim === sim).map((c) => c.page.id) }));
  return { targets, mount, attachShelf, mountTour, sims };
}
