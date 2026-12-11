// The inspector (docs/completion/inspector.md): a developer/researcher view of
// the record, the runs, the learner state, the policy and the ladder, live or
// from a loaded JSONL file. Mounted from main.ts only when the URL carries
// `inspect=1`, through a dynamic import, so without the switch none of this
// code is even loaded.
//
// LAYOUT. A drawer docked to the right edge of the window. The page's own
// surface (#app) is narrowed by the drawer's width rather than covered, so
// nothing of the simulation — its canvas, its bar, its graph panel on the
// right — is ever under the drawer, open or collapsed; collapsed, the drawer is
// a 28 px strip. Drag the left edge (or focus it and press ←/→) to resize; the
// page re-lays out once, when the drag ends.
//
// READ ONLY. The inspector reads the record and the engine; it never appends,
// dispatches or answers. Nothing is sent over the network: export is a local
// download (a blob: URL), load reads a local file.
//
// Plan 005, unit V1 (K14): the export appends, after the entries, one line per
// content piece of the saved items (evidence/content.ts); Load accepts those
// lines and holds them in memory only; "Start over" removes this simulation's
// content, waits for that, then erases its record and reloads.
import type { EvidenceEntry } from "@hazbot/contracts";
import { startOver, type ContentLine, type ContentStore } from "../../evidence/content";
// Plan 029, unit DU1: the current user's content and record storage (users/seam.ts); without users=1, as before.
import { openUserContent, userRecordStorage } from "../../users/seam";
import { exportWithContent } from "../../evidence/export";
import { DEFAULT_STORE_SIM, refuseOtherSim } from "../../evidence/store";
import { h } from "./dom";
import { simByKey } from "../../sims/index";
import {
  defaultEvaluation,
  deriveFor,
  evaluationPoints,
  explainAt,
  explainBefore,
  floodChooserNote,
  genericRuns,
  hasEngine,
  ideasTable,
  ideasView,
  INSPECTOR_TABS,
  pageOf,
  parseFile,
  tabAvailable as tabOffered,
  type Derived,
  type FloodChooserStatus,
  type InspectedEngine,
  type InspectedSim,
  type InspectorTab,
  type RowActor,
} from "./model";
import { INSPECTOR_CSS } from "./style";
import { renderGenericRuns, renderIdeas, renderLadder, renderLearner, renderPolicy, renderRecord, renderRuns, type ViewCtx } from "./views";
import { pageSearch } from "../../defaults";
import { acrossRunWordsFor } from "../engine-words";
import { claimReadingFor } from "../cards-switch";

export interface InspectorDeps {
  readonly record: {
    entries(): readonly EvidenceEntry[];
    subscribe(listener: (entry: EvidenceEntry) => void): () => void;
    readonly sessionId: string;
  };
  // Null without `engine=causal`: the live views are then the record and the runs only.
  readonly engine: InspectedEngine | null;
  readonly debug?: Record<string, unknown>;
  readonly now?: () => number;
  // The page's simulation key (plan 004, K8); absent means wildfire-model.
  // "Start over" erases only its record; Load refuses another simulation's file.
  readonly sim?: string;
  // Plan 005, V1: the saved items' content. Absent: this simulation's
  // IndexedDB store, opened on the first export or "Start over".
  readonly content?: ContentStore;
  // Plan 014, unit P1: the flood chooser's status, given only when it is
  // mounted; the header then names its file and how many items fired.
  // Plan 018, unit S2: or, with situations=1, names the situations table and its counts.
  readonly floodChooser?: () => FloodChooserStatus;
}

type Tab = InspectorTab;
const TABS = INSPECTOR_TABS;
const RENDER_THROTTLE_MS = 300;
const MIN_W = 320;
const DEFAULT_W = 360; // owner, 2026-11-23: narrower than the first 440
const WIDTH_KEY = "hazbot.inspector.width";

export interface Inspector {
  dispose(): void;
}

export function mountInspector(deps: InspectorDeps): Inspector {
  const now = deps.now ?? Date.now;
  // The page's adapter (plan 004, K9): whether it has an engine decides the
  // engine's tabs and whether facts and state are derived at all; its run
  // lifecycle and run data feed the generic Runs view. main.ts mounts the
  // inspector only after the key resolved, so null is defensive.
  const lookup = simByKey(deps.sim ?? null);
  const sim: InspectedSim = lookup.ok ? lookup.adapter : null;
  const simHasEngine = hasEngine(sim);
  const style = h("style", { "data-inspector": "" }, INSPECTOR_CSS);
  document.head.append(style);

  // ---- state ----
  let open = true;
  let width = clampWidth(Number(sessionStorage.getItem(WIDTH_KEY)) || DEFAULT_W);
  let tab: Tab = "record";
  let loaded: { name: string; entries: EvidenceEntry[]; content: ContentLine[] } | null = null;
  let contentStore: ContentStore | null = deps.content ?? null;
  const content = (): ContentStore => (contentStore ??= openUserContent(deps.sim ?? DEFAULT_STORE_SIM));
  const hiddenKinds = new Set<string>();
  const hiddenActors = new Set<RowActor>();
  // Owner, 2026-11-23: mouse enter/leave events are hidden until asked for.
  let hideMouse = true;
  // With `model=` in the URL the built-in policy does not act (Unit E8).
  const externalModel = new URLSearchParams(pageSearch()).get("model");
  const expanded = new Set<number>();
  let evalChoice: "auto" | "now" | number = "auto";
  const waits = new Map<string, number>();
  let exported: number | null = null;

  const entries = (): readonly EvidenceEntry[] => (loaded ? loaded.entries : deps.record.entries());
  const isLive = () => loaded === null;
  const engineOn = () => isLive() && deps.engine !== null;
  const tabAvailable = (t: Tab) => tabOffered(t, sim, isLive(), deps.engine !== null);
  const clockNow = () => (isLive() ? now() : (entries().at(-1)?.at ?? 0));

  // Derived facts and state, cached per record length (entries are append-only).
  // Only with an engine on the adapter (K9); the engine's views, the only
  // callers, are not offered without one.
  let cache: { key: string; d: Derived } | null = null;
  const derived = (): Derived => {
    const es = entries();
    const key = `${loaded ? `file:${loaded.name}` : "live"}:${es.length}`;
    if (!cache || cache.key !== key) {
      const d = deriveFor(es, sim);
      if (d === null) throw new Error("the inspector derives no facts or state without an engine on the adapter");
      cache = { key, d };
    }
    return cache.d;
  };

  // ---- shell ----
  const root = h("aside", { class: "hi", id: "hazbot-inspector", "data-testid": "inspector", "aria-label": "Engine inspector", "data-open": "true" });
  const handle = h("div", { class: "hi-handle", role: "separator", "aria-orientation": "vertical", "aria-label": "Resize the inspector (left and right arrow keys)", tabindex: 0, "aria-valuemin": MIN_W, "aria-valuenow": width });
  const strip = h("button", { type: "button", class: "hi-strip-toggle", "data-testid": "inspector-expand", "aria-expanded": "false", "aria-controls": "hi-body", hidden: true }, "Inspector ‹");
  const title = h("h2", { id: "hi-title" }, "Inspector");
  const src = h("span", { class: "hi-src", "data-testid": "inspector-source" });
  const exportBtn = h("button", { type: "button", class: "hi-btn", "data-testid": "inspector-export" }, "Export JSONL");
  const loadBtn = h("button", { type: "button", class: "hi-btn", "data-testid": "inspector-load" }, "Load JSONL…");
  const fileInput = h("input", { type: "file", accept: ".jsonl,.ndjson,.txt,application/x-ndjson,application/json", hidden: true, "data-testid": "inspector-load-input", "aria-label": "Load a JSONL record file" });
  const resetBtn = h("button", { type: "button", class: "hi-btn", "data-testid": "inspector-start-over", title: "Erase this browser's record and reload the page" }, "Start over");
  const collapseBtn = h("button", { type: "button", class: "hi-btn", "data-testid": "inspector-collapse", "aria-expanded": "true", "aria-controls": "hi-body", title: "Collapse the inspector" }, "Hide ›");
  const msg = h("p", { class: "hi-msg", role: "status", "aria-live": "polite", "data-testid": "inspector-msg" });
  const banner = h("div", { class: "hi-banner", role: "status", "data-testid": "inspector-loaded-banner", hidden: true });
  const tablist = h("div", { class: "hi-tabs", role: "tablist", "aria-labelledby": "hi-title" });
  const panel = h("div", { class: "hi-panel", role: "tabpanel", id: "hi-panel", tabindex: 0 });
  const body = h(
    "div",
    { class: "hi-body", id: "hi-body" },
    h("header", { class: "hi-head" }, title, src, h("div", { class: "hi-tools" }, exportBtn, loadBtn, resetBtn, collapseBtn), fileInput, msg),
    banner,
    tablist,
    panel,
  );
  root.append(handle, strip, body);
  document.body.append(root);
  document.body.classList.add("hi-docked");

  const tabButtons = new Map<Tab, HTMLButtonElement>();
  for (const t of TABS) {
    const b = h("button", { type: "button", class: "hi-tab", role: "tab", id: `hi-tab-${t.id}`, "aria-controls": "hi-panel", "data-testid": `inspector-tab-${t.id}` }, t.label);
    b.addEventListener("click", () => setTab(t.id));
    b.addEventListener("keydown", (ev) => {
      if (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft" && ev.key !== "Home" && ev.key !== "End") return;
      ev.preventDefault();
      const avail = TABS.filter((x) => tabAvailable(x.id));
      const i = avail.findIndex((x) => x.id === tab);
      const j = ev.key === "Home" ? 0 : ev.key === "End" ? avail.length - 1 : (i + (ev.key === "ArrowRight" ? 1 : -1) + avail.length) % avail.length;
      setTab(avail[j]!.id);
      tabButtons.get(avail[j]!.id)?.focus();
    });
    tabButtons.set(t.id, b);
    tablist.append(b);
  }

  // ---- layout ----
  const relayout = () => {
    document.documentElement.style.setProperty("--hi-w", `${width}px`);
    handle.setAttribute("aria-valuenow", String(width));
    handle.setAttribute("aria-valuemax", String(maxWidth()));
    // The stage and Hazbot's home listen for window resizes; the surface just changed size.
    window.dispatchEvent(new Event("resize"));
  };
  const setOpen = (o: boolean) => {
    open = o;
    root.dataset.open = String(o);
    document.body.classList.toggle("hi-collapsed", !o);
    strip.hidden = o;
    strip.setAttribute("aria-expanded", String(o));
    collapseBtn.setAttribute("aria-expanded", String(o));
    relayout();
    if (o) scheduleRender(true);
  };
  collapseBtn.addEventListener("click", () => {
    setOpen(false);
    strip.focus();
  });
  strip.addEventListener("click", () => {
    setOpen(true);
    collapseBtn.focus();
  });
  let guide: HTMLElement | null = null;
  handle.addEventListener("pointerdown", (ev) => {
    ev.preventDefault();
    handle.setPointerCapture(ev.pointerId);
    guide = h("div", { class: "hi-guide", style: `left:${ev.clientX}px` });
    document.body.append(guide);
  });
  handle.addEventListener("pointermove", (ev) => {
    if (guide) guide.style.left = `${Math.max(window.innerWidth - maxWidth(), Math.min(window.innerWidth - MIN_W, ev.clientX))}px`;
  });
  handle.addEventListener("pointerup", (ev) => {
    if (!guide) return;
    guide.remove();
    guide = null;
    setWidth(window.innerWidth - ev.clientX);
  });
  handle.addEventListener("keydown", (ev) => {
    if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
    ev.preventDefault();
    setWidth(width + (ev.key === "ArrowLeft" ? 40 : -40));
  });
  function maxWidth(): number {
    return Math.max(MIN_W, Math.round(window.innerWidth * 0.6));
  }
  function clampWidth(w: number): number {
    return Math.round(Math.max(MIN_W, Math.min(typeof window === "undefined" ? 900 : maxWidth(), w)));
  }
  function setWidth(w: number) {
    width = clampWidth(w);
    sessionStorage.setItem(WIDTH_KEY, String(width));
    relayout();
  }

  // ---- export / load ----
  exportBtn.addEventListener("click", async () => {
    // The entries as they are at the press; then the content (K14).
    const es = deps.record.entries().slice();
    let pieces: ContentLine[] = [];
    let contentNote = "";
    try {
      pieces = await content().list();
    } catch (error) {
      contentNote = ` The saved items' content could not be read (${String((error as Error)?.message ?? error)}), so none is in the file.`;
    }
    const text = exportWithContent(es, pieces);
    const url = URL.createObjectURL(new Blob([text], { type: "application/x-ndjson" }));
    const a = h("a", { href: url, download: `hazbot-record-${deps.record.sessionId.slice(0, 8)}-${es.length}.jsonl` });
    document.body.append(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    exported = es.length;
    say(`Exported the live record: ${es.length} entries, one per line${pieces.length > 0 ? `, then ${pieces.length} content piece${pieces.length === 1 ? "" : "s"} of saved items` : ""}.${contentNote}`);
  });
  // Start over: erases this simulation's record (every key under its evidence
  // prefix; another simulation's record stays) and reloads, so the engine
  // starts with no memory. Two clicks, no browser dialog.
  let resetArmed: number | null = null;
  resetBtn.addEventListener("click", () => {
    if (resetArmed === null) {
      resetBtn.textContent = "Click again to erase";
      say("Start over erases this browser's record and reloads. Click again within 4 s to confirm.");
      resetArmed = window.setTimeout(() => {
        resetArmed = null;
        resetBtn.textContent = "Start over";
      }, 4000);
      return;
    }
    window.clearTimeout(resetArmed);
    resetArmed = null;
    resetBtn.disabled = true;
    // The content first, and only once it is gone the record, then reload.
    startOver(userRecordStorage() ?? localStorage, content(), deps.sim ?? DEFAULT_STORE_SIM).then(
      () => location.reload(),
      (error: unknown) => {
        resetBtn.disabled = false;
        resetBtn.textContent = "Start over";
        say(`Start over erased nothing: the saved items' content could not be removed (${String((error as Error)?.message ?? error)}).`, true);
      },
    );
  });
  loadBtn.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    fileInput.value = "";
    if (!file) return;
    const text = await file.text();
    const parsed = parseFile(text);
    if (!parsed.ok) {
      say(`Could not load ${file.name}: ${parsed.error}`, true);
      return;
    }
    const refused = refuseOtherSim(parsed.entries, deps.sim ?? DEFAULT_STORE_SIM);
    if (refused !== null) {
      say(`Could not load ${file.name}: ${refused}`, true);
      return;
    }
    loaded = { name: file.name, entries: parsed.entries, content: parsed.content };
    expanded.clear();
    evalChoice = "auto";
    say("");
    if (!tabAvailable(tab)) tab = "record";
    scheduleRender(true);
  });
  const backToLive = () => {
    loaded = null;
    expanded.clear();
    evalChoice = "auto";
    if (!tabAvailable(tab)) tab = "record";
    scheduleRender(true);
  };
  function say(text: string, error = false) {
    msg.textContent = text;
    msg.dataset.error = String(error);
  }

  // ---- views ----
  const goTo = (seq: number) => {
    tab = "record";
    const e = entries().find((x) => x.seq === seq);
    if (e) {
      hiddenKinds.delete(e.kind);
      for (const a of ["student", "hazbot", "activity", "sibling"] as const) hiddenActors.delete(a);
    }
    expanded.add(seq);
    render();
    const row = panel.querySelector<HTMLElement>(`tr[data-seq="${seq}"]`);
    row?.scrollIntoView({ block: "center" });
    row?.focus();
  };
  const seqLink = (seq: number): HTMLElement => {
    const b = h("button", { type: "button", class: "hi-seq", "data-goto-seq": seq, title: `Show entry ${seq} in the record` }, `#${seq}`);
    b.addEventListener("click", () => goTo(seq));
    return b;
  };
  const viewCtx = (): ViewCtx => ({
    entries: entries(),
    derived,
    now: clockNow(),
    live: isLive(),
    engine: engineOn() ? deps.engine : null,
    seqLink,
    waitSince: (id, rung) => waits.get(`${id}:${rung}`) ?? null,
  });

  function setTab(t: Tab) {
    if (!tabAvailable(t)) return;
    tab = t;
    panel.scrollTop = 0;
    render();
  }

  function render() {
    renderTimer = null;
    const es = entries();
    // header
    src.textContent = isLive()
      ? `Live session · page ${pageOf(es) ?? "none"} · ${es.length} entries${deps.engine ? "" : simHasEngine ? " · engine off (no engine=causal)" : " · no engine for this simulation"}${floodChooserNote(deps.floodChooser?.())}`
      : `Loaded file · ${es.length} entries`;
    banner.hidden = isLive();
    if (loaded) {
      const back = h("button", { type: "button", class: "hi-btn", "data-testid": "inspector-back-live" }, "Back to live");
      back.addEventListener("click", backToLive);
      banner.replaceChildren(`LOADED FILE: ${loaded.name} (${loaded.entries.length} entries${loaded.content.length > 0 ? `, ${loaded.content.length} content pieces` : ""}) — not the live session. ${simHasEngine ? "Facts, state and the policy are recomputed from the file." : "Runs are recomputed from the file."}`, back);
    }
    for (const t of TABS) {
      const b = tabButtons.get(t.id)!;
      const avail = tabAvailable(t.id);
      b.hidden = !avail;
      b.setAttribute("aria-selected", String(t.id === tab));
      b.tabIndex = t.id === tab ? 0 : -1;
    }
    panel.setAttribute("aria-labelledby", `hi-tab-${tab}`);
    panel.dataset.testid = `inspector-panel-${tab}`;
    if (!open) return;
    const atBottom = panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 24;
    const scroll = panel.scrollTop;
    // A re-render replaces the panel's elements: keep the keyboard where it was.
    const focusKey = focusKeyOf(document.activeElement, panel);
    const ctx = viewCtx();
    switch (tab) {
      case "record":
        renderRecord(panel, ctx, {
          hiddenKinds,
          hiddenActors,
          expanded,
          hideMouse,
          toggleMouse: () => ((hideMouse = !hideMouse), render()),
          toggleKind: (k) => (toggle(hiddenKinds, k), render()),
          toggleActor: (a) => (toggle(hiddenActors, a), render()),
          toggleRow: (s) => {
            toggle(expanded, s);
            render();
            panel.querySelector<HTMLElement>(`tr[data-seq="${s}"]`)?.focus();
          },
        });
        break;
      case "runs":
        if (simHasEngine) renderRuns(panel, ctx);
        else renderGenericRuns(panel, ctx, genericRuns(es, sim));
        break;
      case "learner":
        renderLearner(panel, ctx);
        break;
      case "policy": {
        const points = evaluationPoints(es);
        const auto = evalChoice === "auto";
        const selected = auto ? defaultEvaluation(es) : evalChoice === "now" ? "now" : (points.find((p) => p.seq === evalChoice)?.seq ?? "now");
        const live = engineOn() ? deps.engine!.fired() : null;
        // Plan 020, unit AP2: the words the live engine has on a page compared across runs (features/engine-words.ts).
        const words = acrossRunWordsFor(pageSearch());
        // Plan 020, unit WF5: the claim-card reading the live engine has (cards=1).
        const reading = claimReadingFor(pageSearch());
        const explained = es.length === 0 ? null : selected === "now" ? explainAt(es, ctx.now, live, words, reading) : explainBefore(es, selected, words, reading);
        renderPolicy(panel, ctx, {
          points,
          selected,
          automatic: auto,
          explained,
          externalModel: ctx.live ? externalModel : null,
          select: (v) => {
            evalChoice = v === "auto" || v === "now" ? v : Number(v);
            render();
            panel.querySelector<HTMLElement>("#hi-eval")?.focus();
          },
        });
        break;
      }
      case "ladder":
        renderLadder(panel, ctx);
        break;
      case "ideas":
        // Plan 019, unit F8: the curriculum's statements member (wildfire's is its statement table, as before).
        renderIdeas(panel, ctx, ideasView(es, ideasTable(sim) ?? [], { shownBy: simHasEngine }));
        break;
    }
    // The record follows new entries when it was scrolled to the bottom.
    panel.scrollTop = tab === "record" && atBottom && isLive() ? panel.scrollHeight : scroll;
    if (focusKey) panel.querySelector<HTMLElement>(focusKey)?.focus({ preventScroll: true });
  }

  let renderTimer: number | null = null;
  function scheduleRender(immediate = false) {
    if (immediate) {
      if (renderTimer !== null) window.clearTimeout(renderTimer);
      render();
      return;
    }
    if (renderTimer === null) renderTimer = window.setTimeout(render, RENDER_THROTTLE_MS);
  }

  // Live: re-render (throttled) when the record changes, but not while a loaded file is shown.
  const unsubscribe = deps.record.subscribe(() => {
    if (isLive()) scheduleRender();
  });
  // The ladder's wait has no timestamp in its state: note when each wait is first seen,
  // and tick the countdowns once a second while the Ladder view is showing.
  const ticker = window.setInterval(() => {
    if (deps.engine) {
      const o = deps.engine.ladder().open;
      if (o && o.phase === "waiting" && o.rung !== null) {
        const key = `${o.id}:${o.rung}`;
        if (!waits.has(key)) waits.set(key, now());
      }
    }
    if (open && isLive() && (tab === "ladder" || (tab === "policy" && evalChoice === "now"))) scheduleRender();
  }, 500);

  // For tests: plain data.
  if (deps.debug) {
    deps.debug.inspector = () => ({
      mode: isLive() ? "live" : "loaded",
      file: loaded?.name ?? null,
      open,
      width,
      tab,
      entries: entries().length,
      rows: panel.querySelectorAll('[data-testid="inspector-record-row"]').length,
      exported,
      // Plan 005, V1: content lines of the loaded file, held in memory.
      loadedContent: loaded?.content.length ?? null,
    });
  }

  setOpen(true);
  render();

  return {
    dispose() {
      unsubscribe();
      window.clearInterval(ticker);
      if (renderTimer !== null) window.clearTimeout(renderTimer);
      root.remove();
      style.remove();
      document.body.classList.remove("hi-docked", "hi-collapsed");
      document.documentElement.style.removeProperty("--hi-w");
      window.dispatchEvent(new Event("resize"));
    },
  };
}

// A selector that finds the focused element again after a re-render; null if focus is elsewhere.
function focusKeyOf(el: Element | null, panel: HTMLElement): string | null {
  if (!(el instanceof HTMLElement) || !panel.contains(el)) return null;
  for (const attr of ["data-seq", "data-goto-seq", "data-filter-kind", "data-filter-actor"]) {
    const v = el.getAttribute(attr);
    if (v !== null) return `${el.tagName.toLowerCase()}[${attr}="${v}"]`;
  }
  return el.id ? `#${el.id}` : null;
}

function toggle<T>(set: Set<T>, v: T): void {
  if (set.has(v)) set.delete(v);
  else set.add(v);
}
