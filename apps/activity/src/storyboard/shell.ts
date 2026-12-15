// Plan 025, unit SB-A (docs/plans/2026-12-10-025-feat-storyboard-plan.md, SB-D2, SB-D4, SB-D7, SB-D14): the
// storyboard's shell. A notebook icon fixed at the upper right toggles a panel that slides in from the right over
// about 94% of the page (the page behind dimmed, still visible at the left edge); Escape or the icon slides it out.
// The panel holds the page tabs along the top (an editable title each, a plus to add a page, an ✕ with an in-page
// confirm to delete one while more than one exists), the graph paper with the page's flow (storyboard/editor.ts), and
// the drawer at the bottom, the same on every page: tiles of the runs and claims the student added, each dragged onto
// the paper as a COPY (the tile stays).
//
// Mounted only with `storyboard=1` (storyboard/switch.ts; main.ts loads this module on demand). The document lives in
// localStorage, never in the evidence record (storyboard/store.ts). Cards, drawer tiles, the annotator and the sources
// are passed in (SB-B, SB-C, SB-D; storyboard/placeholders.ts until they merge). Names no simulation.
//
// Plan 025 round 5, SB-reorder (unit SB-G): the page tabs reorder by drag (pointer events past a 5 px threshold, an
// insertion marker between tabs; a press without a drag still selects) and by Alt+ArrowLeft / Alt+ArrowRight on a
// focused tab (store.ts `movePage`). The active tab's title field, while it has the focus, keeps its own pointer
// (text selection), so a drag starts from it only when it is not being edited.
//
// Debug: __hazbot.storyboard (open(), close(), doc(), set(doc), addToDrawer(item), status()).
import { NOTEBOOK_FONT_URL } from "../features/notebook";
import { mountEditor, CROSS, type Editor, type EditorTool } from "./editor";
import { activePage, addDrawerItem, addPage, createStoryStore, deletePage, inDrawer, movePage, removeDrawerItem, renamePage, selectPage, type StorageLike, type StoryStore } from "./store";
import { notifyStoryDrawer, setStoryDrawerProbe } from "./add-button";
import type { DrawShapes, DrawerItem, OpenAnnotator, RenderCard, RenderDrawerItem, StorySources, StoryWords, Storyboard } from "./types";

// The shell's and the editor's words (ids W-SB-*), as defaults until SB-E enters them as draft rows in the wording
// store. Short, plain, grade 6-8.
export const SHELL_WORDS: StoryWords = {
  "W-SB-toggle": "Storyboard",
  "W-SB-untitled": "Untitled page",
  "W-SB-page-title": "Page title",
  "W-SB-add-page": "Add a page",
  "W-SB-delete-page-button": "Delete this page",
  "W-SB-delete-page": "Delete this page?",
  "W-SB-delete-yes": "Delete",
  "W-SB-delete-no": "Keep it",
  "W-SB-tool-move": "Move",
  "W-SB-tool-type": "Type",
  "W-SB-empty-page": "Choose T to type. Drag runs and claims up from the drawer.",
  "W-SB-text": "Your words",
  "W-SB-move-card": "Move this card",
  "W-SB-remove-card": "Take this card off the page",
  "W-SB-move-text": "Move these words",
  "W-SB-drawer": "My runs and claims",
  "W-SB-drawer-toggle": "Show or hide the drawer",
  "W-SB-drawer-empty": "Add runs and claims from your notebook. They will wait here.",
  "W-SB-remove-drawer": "Take out of the drawer",
};

export const STORYBOARD_STYLE_ID = "storyboard-style";

export interface StoryboardOptions {
  readonly search: string;
  // Where the storyboard's elements go (default: the document's body). They are fixed to the viewport.
  readonly root?: HTMLElement;
  // The curriculum's id: the stored document's key (`storyboard:<id>`), shared by every page of the section.
  readonly curriculum: string;
  readonly sources: StorySources;
  readonly renderCard: RenderCard;
  readonly renderDrawerItem: RenderDrawerItem;
  readonly annotate: OpenAnnotator;
  readonly drawShapes: DrawShapes;
  // A shown word by id; the shell falls back to SHELL_WORDS where it returns nothing (or the id itself).
  readonly word?: (id: string) => string;
  readonly debug?: { [feature: string]: unknown };
  readonly doc?: Document;
  readonly storage?: StorageLike | null;
  // Plan 025, round 5, SB-record (unit SB-R): the store to use, given by the mount (live.ts gives the journaled store,
  // storyboard/journal.ts, the one writer that also writes the record). Absent: a plain store over `storage`.
  readonly store?: StoryStore;
}

export interface StoryboardStatus {
  readonly open: boolean;
  readonly pages: number;
  readonly active: string;
  readonly activeTitle: string;
  readonly blocks: number;
  readonly drawer: number;
  readonly tool: EditorTool;
  readonly drawerCollapsed: boolean;
}

export interface StoryboardMount {
  readonly root: HTMLElement;
  readonly store: StoryStore;
  // Adds a run or claim to the drawer (no duplicates); while the panel is closed the toggle pulses.
  addToDrawer(item: DrawerItem): void;
  open(): void;
  close(): void;
  isOpen(): boolean;
  status(): StoryboardStatus;
  destroy(): void;
}

const NOTEBOOK_ICON = `<svg viewBox="0 0 28 28" width="24" height="24" aria-hidden="true"><rect x="6.5" y="3.5" width="17" height="21" rx="2.5" fill="#fffdf5" stroke="currentColor" stroke-width="1.6"/><path d="M11 9.5h9M11 13.5h9M11 17.5h6" stroke="#5686bd" stroke-width="1.4" stroke-linecap="round"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M4 7.5h4.5M4 12h4.5M4 16.5h4.5M4 21h4.5"/></g></svg>`;
const PLUS = `<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const HANDLE = `<svg viewBox="0 0 16 10" width="14" height="9" aria-hidden="true"><path d="M3 6.5l5-4 5 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export function mountStoryboard(o: StoryboardOptions): StoryboardMount {
  const doc = o.doc ?? document;
  const host = o.root ?? doc.body;
  const w = (id: string): string => {
    const t = o.word?.(id);
    return t && t !== id ? t : (SHELL_WORDS[id] ?? id);
  };
  injectStyle(doc);
  const store = o.store ?? (o.storage === undefined ? createStoryStore(o.curriculum) : createStoryStore(o.curriculum, o.storage));

  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, attrs: Record<string, string> = {}, text?: string): HTMLElementTagNameMap[K] => {
    const n = doc.createElement(tag);
    n.className = cls;
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const iconButton = (cls: string, svg: string, label: string, testid: string): HTMLButtonElement => {
    const b = make("button", cls, { type: "button", "aria-label": label, title: label, "data-testid": testid });
    b.innerHTML = svg;
    return b;
  };

  const root = make("div", "storyboard", { "data-testid": "storyboard" });
  const toggle = iconButton("sb-toggle", NOTEBOOK_ICON, w("W-SB-toggle"), "storyboard-toggle");
  toggle.dataset.anchor = "storyboard:open"; // plan 031 iteration 3 (I3-N9): the first-time flow's anchor
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-controls", "storyboard-panel");
  const scrim = make("div", "sb-scrim", { "data-testid": "storyboard-scrim" });
  const panel = make("section", "sb-panel", { id: "storyboard-panel", role: "dialog", "aria-label": w("W-SB-toggle"), "data-testid": "storyboard-panel" });
  panel.inert = true;

  // ---- The page tabs ---------------------------------------------------------------------------------------------
  const head = make("header", "sb-head");
  const tabs = make("div", "sb-tabs", { role: "tablist", "data-testid": "storyboard-tabs" });
  const addPageButton = iconButton("sb-add-page", PLUS, w("W-SB-add-page"), "storyboard-add-page");
  const confirm = make("div", "sb-confirm", { role: "alertdialog", "aria-label": w("W-SB-delete-page"), "data-testid": "storyboard-delete-confirm" });
  confirm.hidden = true;
  const confirmText = make("span", "sb-confirm-text", {}, w("W-SB-delete-page"));
  const confirmYes = make("button", "sb-confirm-yes", { type: "button", "data-testid": "storyboard-delete-yes" }, w("W-SB-delete-yes"));
  const confirmNo = make("button", "sb-confirm-no", { type: "button", "data-testid": "storyboard-delete-no" }, w("W-SB-delete-no"));
  confirm.append(confirmText, confirmYes, confirmNo);
  head.append(tabs, addPageButton, confirm);

  // ---- The paper -------------------------------------------------------------------------------------------------
  const editor: Editor = mountEditor({ store, renderCard: o.renderCard, sources: o.sources, word: w, annotate: o.annotate, drawShapes: o.drawShapes, doc });
  const hint = make("p", "sb-empty-hint", { "data-testid": "storyboard-empty-hint" }, w("W-SB-empty-page"));
  editor.el.append(hint);

  // ---- The drawer ------------------------------------------------------------------------------------------------
  const drawer = make("footer", "sb-drawer", { "data-testid": "storyboard-drawer" });
  const drawerBar = make("div", "sb-drawer-bar");
  const drawerHandle = iconButton("sb-drawer-handle", HANDLE, w("W-SB-drawer-toggle"), "storyboard-drawer-handle");
  drawerHandle.setAttribute("aria-expanded", "true");
  const drawerLabel = make("span", "sb-drawer-label", {}, w("W-SB-drawer"));
  drawerBar.append(drawerHandle, drawerLabel);
  const tiles = make("div", "sb-drawer-tiles", { "data-testid": "storyboard-drawer-tiles" });
  drawer.append(drawerBar, tiles);
  let drawerCollapsed = false;
  const setCollapsed = (on: boolean): void => {
    drawerCollapsed = on;
    drawer.dataset.collapsed = String(on);
    drawerHandle.setAttribute("aria-expanded", String(!on));
    tiles.hidden = on;
  };
  drawerHandle.addEventListener("click", () => setCollapsed(!drawerCollapsed));
  setCollapsed(false);
  drawerLabel.addEventListener("click", () => setCollapsed(!drawerCollapsed));

  panel.append(head, editor.el, drawer);
  root.append(scrim, panel, toggle);
  host.append(root);

  // ---- Tabs: rebuilt on a structural change; a title typed in is updated in place ----------------------------------
  let tabsKey = "";
  const renderTabs = (d: Storyboard): void => {
    const key = `${d.active}|${d.pages.map((p) => p.id).join(",")}`;
    if (key === tabsKey) {
      for (const p of d.pages) {
        const tab = [...tabs.children].find((c) => (c as HTMLElement).dataset.pageId === p.id);
        const el = tab?.querySelector<HTMLElement>(".sb-tab-title");
        if (!el) continue;
        if (el instanceof HTMLInputElement) {
          if (doc.activeElement !== el && el.value !== p.title) el.value = p.title;
          sizeTitle(el);
        } else showTitle(el, p.title);
      }
      return;
    }
    tabsKey = key;
    confirm.hidden = true;
    tabs.replaceChildren();
    for (const p of d.pages) {
      const isActive = p.id === d.active;
      const tab = make("div", "sb-tab", { "data-page-id": p.id, "data-testid": "storyboard-tab", "data-active": String(isActive) });
      if (isActive) {
        const input = make("input", "sb-tab-title", { type: "text", "aria-label": w("W-SB-page-title"), placeholder: w("W-SB-untitled"), "data-testid": "storyboard-tab-title", maxlength: "80" });
        input.value = p.title;
        sizeTitle(input);
        input.addEventListener("input", () => {
          sizeTitle(input);
          store.set(renamePage(store.get(), p.id, input.value));
        });
        input.addEventListener("keydown", (e) => {
          if (e.key === "Enter") input.blur();
        });
        tab.append(input);
        if (d.pages.length > 1) {
          const del = iconButton("sb-tab-delete", CROSS, w("W-SB-delete-page-button"), "storyboard-tab-delete");
          del.addEventListener("click", () => openConfirm(tab));
          tab.append(del);
        }
        tab.setAttribute("role", "tab");
        tab.setAttribute("aria-selected", "true");
      } else {
        const b = make("button", "sb-tab-title", { type: "button", role: "tab", "aria-selected": "false", "data-testid": "storyboard-tab-select" });
        showTitle(b, p.title);
        b.addEventListener("click", () => {
          editor.flush();
          store.set(selectPage(store.get(), p.id));
        });
        tab.append(b);
      }
      tab.querySelector(".sb-tab-title")?.setAttribute("aria-keyshortcuts", "Alt+ArrowLeft Alt+ArrowRight");
      wireTabMove(tab, p.id);
      tabs.append(tab);
    }
  };
  const showTitle = (el: HTMLElement, title: string): void => {
    el.textContent = title.trim() === "" ? w("W-SB-untitled") : title;
    el.dataset.untitled = String(title.trim() === "");
  };
  const sizeTitle = (input: HTMLInputElement): void => {
    input.size = Math.max(6, Math.min(40, (input.value || input.placeholder).length + 1));
  };
  // ---- SB-reorder: drag a tab, or Alt+Arrow on a focused tab ---------------------------------------------------------
  const marker = make("div", "sb-tab-marker", { "data-testid": "storyboard-tab-marker", "aria-hidden": "true" });
  marker.hidden = true;
  head.append(marker);
  const tabEls = (): HTMLElement[] => [...tabs.querySelectorAll<HTMLElement>(":scope > .sb-tab")];
  // The gap (0..n) the pointer is over: the count of tabs whose middle is left of it.
  const gapAt = (x: number): number => tabEls().filter((t) => {
    const r = t.getBoundingClientRect();
    return r.left + r.width / 2 < x;
  }).length;
  const showMarker = (gap: number | null): void => {
    const els = tabEls();
    if (gap === null || els.length === 0) {
      marker.hidden = true;
      return;
    }
    const hr = head.getBoundingClientRect();
    const r = (els[Math.min(gap, els.length - 1)]!).getBoundingClientRect();
    marker.style.left = `${(gap < els.length ? r.left - 3 : r.right + 1) - hr.left}px`;
    marker.hidden = false;
    marker.dataset.gap = String(gap);
  };
  const refocus = (id: string): void => {
    tabEls().find((t) => t.dataset.pageId === id)?.querySelector<HTMLElement>(".sb-tab-title")?.focus();
  };
  const moveTo = (id: string, toIndex: number): void => {
    const d = store.get();
    const next = movePage(d, id, toIndex);
    if (next === d) return;
    editor.flush();
    store.set(next);
  };
  const wireTabMove = (tab: HTMLElement, id: string): void => {
    tab.addEventListener("keydown", (e) => {
      if (!e.altKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
      e.preventDefault();
      const from = store.get().pages.findIndex((p) => p.id === id);
      moveTo(id, from + (e.key === "ArrowLeft" ? -1 : 1));
      refocus(id);
    });
    tab.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || (e.target as Element).closest(".sb-tab-delete")) return;
      const field = (e.target as Element).closest("input");
      if (field && doc.activeElement === field) return;
      const x0 = e.clientX;
      const y0 = e.clientY;
      let dragging = false;
      const move = (ev: PointerEvent): void => {
        if (!dragging && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 5) return;
        if (!dragging) {
          dragging = true;
          tab.dataset.dragging = "true";
        }
        ev.preventDefault();
        showMarker(gapAt(ev.clientX));
      };
      const end = (ev: PointerEvent): void => {
        doc.removeEventListener("pointermove", move);
        doc.removeEventListener("pointerup", end);
        doc.removeEventListener("pointercancel", end);
        delete tab.dataset.dragging;
        showMarker(null);
        if (!dragging || ev.type === "pointercancel") return;
        // The press was a drag: the click that follows selects nothing.
        // (The click comes in the same task as the pointerup, so the guard is gone by the next one.)
        const swallow = (c: Event): void => {
          c.preventDefault();
          c.stopPropagation();
        };
        doc.addEventListener("click", swallow, { capture: true, once: true });
        setTimeout(() => doc.removeEventListener("click", swallow, { capture: true }), 0);
        const from = store.get().pages.findIndex((p) => p.id === id);
        const gap = gapAt(ev.clientX);
        moveTo(id, gap > from ? gap - 1 : gap);
      };
      doc.addEventListener("pointermove", move);
      doc.addEventListener("pointerup", end);
      doc.addEventListener("pointercancel", end);
    });
  };
  const openConfirm = (tab: HTMLElement): void => {
    confirm.hidden = false;
    const hr = head.getBoundingClientRect();
    const tr = tab.getBoundingClientRect();
    confirm.style.left = `${Math.max(8, tr.left - hr.left)}px`;
    confirmNo.focus();
  };
  confirmNo.addEventListener("click", () => {
    confirm.hidden = true;
  });
  confirmYes.addEventListener("click", () => {
    confirm.hidden = true;
    editor.flush();
    store.set(deletePage(store.get(), store.get().active));
  });
  addPageButton.addEventListener("click", () => {
    editor.flush();
    store.set(addPage(store.get()));
    tabs.querySelector<HTMLInputElement>("input.sb-tab-title")?.focus();
  });

  // ---- Drawer tiles ----------------------------------------------------------------------------------------------
  let drawerShown: readonly DrawerItem[] | null = null;
  const renderDrawer = (d: Storyboard, force = false): void => {
    if (!force && d.drawer === drawerShown) return;
    drawerShown = d.drawer;
    tiles.replaceChildren();
    if (d.drawer.length === 0) {
      tiles.append(make("p", "sb-drawer-empty", { "data-testid": "storyboard-drawer-empty" }, w("W-SB-drawer-empty")));
      return;
    }
    for (const item of d.drawer) {
      const tile = make("div", "sb-tile", { tabindex: "0", "data-kind": item.kind, "data-ref": item.ref, "data-testid": "storyboard-drawer-tile" });
      let face: HTMLElement;
      try {
        face = o.renderDrawerItem(item, o.sources, w);
      } catch (e) {
        face = make("div", "sb-card-failed", {}, `${item.kind}: ${e instanceof Error ? e.message : String(e)}`);
      }
      const remove = iconButton("sb-remove sb-tile-remove", CROSS, w("W-SB-remove-drawer"), "storyboard-drawer-remove");
      remove.tabIndex = -1;
      remove.addEventListener("pointerdown", (e) => e.stopPropagation());
      remove.addEventListener("click", (e) => {
        e.stopPropagation();
        store.set(removeDrawerItem(store.get(), item));
      });
      tile.append(face, remove);
      tile.addEventListener("pointerdown", (e) => {
        if ((e.target as Element).closest("button, input, select, textarea, a")) return;
        editor.dragFromDrawer(item, e, tile);
      });
      tile.addEventListener("keydown", (e) => {
        if (e.target !== tile) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          editor.addFromDrawer(item);
        } else if (e.key === "Delete" || e.key === "Backspace") {
          e.preventDefault();
          store.set(removeDrawerItem(store.get(), item));
        }
      });
      tiles.append(tile);
    }
  };

  const renderAll = (d: Storyboard): void => {
    renderTabs(d);
    renderDrawer(d);
    hint.hidden = activePage(d).blocks.length > 0;
  };
  renderAll(store.get());
  const unsubscribe = store.subscribe(renderAll);
  // Plan 031 iteration 2 (I2-N5): the "Add to storyboard" buttons show whether their item is in the drawer
  // (storyboard/add-button.ts); told now and at every change of the document.
  setStoryDrawerProbe((item) => inDrawer(store.get(), item));
  const unsubscribeProbe = store.subscribe(() => notifyStoryDrawer());
  const unsources = o.sources.subscribe(() => renderDrawer(store.get(), true));

  // ---- Open and close --------------------------------------------------------------------------------------------
  let isOpen = false;
  const setOpen = (on: boolean): void => {
    if (on === isOpen) return;
    isOpen = on;
    if (!on) {
      editor.flush();
      confirm.hidden = true;
      if (panel.contains(doc.activeElement)) toggle.focus({ preventScroll: true });
    }
    root.dataset.open = String(on);
    toggle.setAttribute("aria-expanded", String(on));
    panel.inert = !on;
  };
  root.dataset.open = "false";
  toggle.addEventListener("click", () => setOpen(!isOpen));
  scrim.addEventListener("click", () => setOpen(false));
  const onKey = (e: KeyboardEvent): void => {
    if (!isOpen || e.key !== "Escape" || e.defaultPrevented) return;
    if (!confirm.hidden) {
      confirm.hidden = true;
      return;
    }
    setOpen(false);
  };
  doc.addEventListener("keydown", onKey);

  let pulseTimer: ReturnType<typeof setTimeout> | null = null;
  const pulse = (): void => {
    toggle.classList.remove("sb-pulse");
    void toggle.offsetWidth;
    toggle.classList.add("sb-pulse");
    if (pulseTimer) clearTimeout(pulseTimer);
    pulseTimer = setTimeout(() => toggle.classList.remove("sb-pulse"), 1200);
  };
  const addToDrawer = (item: DrawerItem): void => {
    const before = store.get();
    store.set(addDrawerItem(before, item));
    if (!isOpen) pulse();
  };

  const status = (): StoryboardStatus => {
    const d = store.get();
    const p = activePage(d);
    return { open: isOpen, pages: d.pages.length, active: d.active, activeTitle: p.title, blocks: p.blocks.length, drawer: d.drawer.length, tool: editor.tool(), drawerCollapsed };
  };
  if (o.debug) {
    o.debug.storyboard = {
      open: () => setOpen(true),
      close: () => setOpen(false),
      doc: () => JSON.parse(JSON.stringify(store.get())) as Storyboard,
      set: (d: Storyboard) => store.set(d),
      addToDrawer,
      has: (item: DrawerItem) => inDrawer(store.get(), item),
      status,
    };
  }

  return {
    root,
    store,
    addToDrawer,
    open: () => setOpen(true),
    close: () => setOpen(false),
    isOpen: () => isOpen,
    status,
    destroy() {
      unsubscribe();
      unsubscribeProbe();
      setStoryDrawerProbe(null);
      unsources();
      editor.destroy();
      doc.removeEventListener("keydown", onKey);
      root.remove();
    },
  };
}

function injectStyle(doc: Document): void {
  if (doc.getElementById(STORYBOARD_STYLE_ID)) return;
  const style = doc.createElement("style");
  style.id = STORYBOARD_STYLE_ID;
  style.textContent = storyboardCss(NOTEBOOK_FONT_URL);
  doc.head.append(style);
}

// Plan 029, unit NB3: how far the wide notebook's contract control moves left on a page without the central-question
// band, clear of the toggle (nb3-toggle-clear.test.ts checks the gap).
export const NB3_EXPAND_CLEAR_PX = 44;

// The storyboard's style, injected only when it mounts. The notebook's palette and hand (features/notebook.ts); the
// graph paper is SB-D14's: a 12 px fine grid, a bolder line every 60 px, pale blue on warm white.
export function storyboardCss(fontUrl: string): string {
  return `
@font-face {
  font-family: "Notebook Hand";
  src: url("${fontUrl}") format("truetype");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
.storyboard {
  --nb-hand: "Notebook Hand", "Patrick Hand", "Comic Sans MS", cursive;
  --sb-ink: #2f2a24;
  --sb-ink-soft: #6f665a;
  --sb-paper: #fdfbf5;
  --sb-grid: rgba(86, 134, 189, 0.13);
  --sb-grid-bold: rgba(86, 134, 189, 0.26);
  --sb-blue: #3f6f9f;
  --sb-chrome: #f1ebde;
  --sb-chrome-edge: #ddd3c0;
  --sb-card-shadow: 0 1px 2px rgba(52, 44, 34, 0.08), 0 6px 16px rgba(52, 44, 34, 0.1);
  --sb-ease: cubic-bezier(0.22, 0.8, 0.26, 1);
  color: var(--sb-ink);
  font: 400 14px/1.35 system-ui, sans-serif;
}
.storyboard [hidden] { display: none !important; }
.storyboard button { font: inherit; color: inherit; }
.sb-toggle {
  position: fixed;
  top: 10px;
  right: 14px;
  z-index: 2147483000;
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  border: 1px solid var(--sb-chrome-edge);
  border-radius: 12px;
  background: var(--sb-paper);
  color: var(--sb-ink);
  box-shadow: 0 1px 2px rgba(52, 44, 34, 0.08), 0 4px 12px rgba(52, 44, 34, 0.12);
  cursor: pointer;
  transition: transform 160ms var(--sb-ease), box-shadow 160ms var(--sb-ease), background 160ms;
}
.sb-toggle:hover { transform: translateY(-1px); box-shadow: 0 2px 4px rgba(52, 44, 34, 0.1), 0 8px 18px rgba(52, 44, 34, 0.16); }
.sb-toggle:focus-visible { outline: 3px solid rgba(63, 111, 159, 0.55); outline-offset: 2px; }
.storyboard[data-open="true"] .sb-toggle { background: #fff3a6; border-color: #e3cf6a; }
.sb-toggle.sb-pulse { animation: sb-pulse 1.1s var(--sb-ease); }
/* SB-E: hidden while a page modal (the opening, the context deck, a replay) is up. */
body:has(dialog:modal) .sb-toggle { visibility: hidden; }
/* SB-W: on a page with no central-question band (wildfire), the resources tray sits at the top right, under the
   toggle; it moves down below the toggle. With the band (flood) the tray is already below it. */
.surface:not(:has(.cq-band)) > .surface-tray { margin-top: 46px; }
/* Plan 029, unit NB3 (the owner's bug report, 2026-12-11; docs/completion/029-NB3.md): on the same pages the WIDE
   notebook's top row starts at the top, and the toggle sat exactly over its contract control (measured: at 1440x900
   the control at x 1384..1414, y 22..48, the toggle at 1382..1426, 10..54), so the notebook could not be contracted.
   The control moves left, clear of the toggle (its right edge 12px left of the toggle's left edge); both stay usable.
   Narrow, or with the band (flood: the notebook starts below it), nothing changes. The band (features/question.ts) is
   a child of <body>, not of .surface (measured on flood a2p1), so the test is on body. */
body:not(:has(.cq-band)) .surface-left[data-notebook="wide"] .notebook-expand { margin-right: ${NB3_EXPAND_CLEAR_PX}px; }
@keyframes sb-pulse {
  0% { box-shadow: 0 0 0 0 rgba(63, 111, 159, 0.55); transform: scale(1); }
  30% { transform: scale(1.12); }
  100% { box-shadow: 0 0 0 16px rgba(63, 111, 159, 0); transform: scale(1); }
}
.sb-scrim {
  position: fixed;
  inset: 0;
  z-index: 2147482990;
  background: rgba(40, 34, 26, 0.32);
  opacity: 0;
  pointer-events: none;
  transition: opacity 280ms var(--sb-ease);
}
.storyboard[data-open="true"] .sb-scrim { opacity: 1; pointer-events: auto; }
.sb-panel {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 2147482995;
  width: 94vw;
  display: flex;
  flex-direction: column;
  background: var(--sb-chrome);
  border-left: 1px solid var(--sb-chrome-edge);
  box-shadow: -14px 0 40px rgba(40, 34, 26, 0.22);
  transform: translateX(calc(100% + 48px));
  visibility: hidden;
  transition: transform 340ms var(--sb-ease), visibility 0s linear 340ms;
}
.storyboard[data-open="true"] .sb-panel {
  transform: none;
  visibility: visible;
  transition: transform 340ms var(--sb-ease), visibility 0s;
}
@media (prefers-reduced-motion: reduce) {
  .sb-panel, .storyboard[data-open="true"] .sb-panel, .sb-scrim, .sb-toggle { transition: none; }
  .sb-toggle.sb-pulse { animation: none; outline: 3px solid rgba(63, 111, 159, 0.6); }
}

/* ---- Tabs ---- */
.sb-head {
  position: relative;
  display: flex;
  align-items: flex-end;
  gap: 6px;
  padding: 14px 76px 0 28px;
  min-height: 58px;
  box-sizing: border-box;
}
.sb-tabs { display: flex; align-items: flex-end; gap: 4px; min-width: 0; overflow-x: auto; scrollbar-width: thin; }
.sb-tab {
  position: relative;
  display: flex;
  align-items: center;
  gap: 2px;
  flex: 0 0 auto;
  height: 40px;
  padding: 0 6px 0 4px;
  border: 1px solid var(--sb-chrome-edge);
  border-bottom: none;
  border-radius: 10px 10px 0 0;
  background: #e8e0cf;
  color: var(--sb-ink-soft);
}
.sb-tab[data-dragging="true"] { opacity: 0.55; cursor: grabbing; }
.sb-tab-marker {
  position: absolute;
  bottom: 4px;
  width: 3px;
  height: 36px;
  border-radius: 2px;
  background: var(--sb-blue);
  pointer-events: none;
  z-index: 3;
}
.sb-tab-marker[hidden] { display: none; }
.sb-tab[data-active="true"] {
  height: 44px;
  background: var(--sb-paper);
  color: var(--sb-ink);
  box-shadow: 0 -2px 6px rgba(52, 44, 34, 0.06);
  z-index: 1;
  margin-bottom: -1px;
  padding-bottom: 1px;
}
.storyboard .sb-tab-title {
  font: 400 21px/1 var(--nb-hand);
  color: inherit;
  background: none;
  border: none;
  padding: 6px 10px;
  border-radius: 6px;
  cursor: pointer;
  white-space: nowrap;
}
button.sb-tab-title:hover { color: var(--sb-ink); }
input.sb-tab-title { cursor: text; min-width: 6ch; field-sizing: content; }
input.sb-tab-title:focus { outline: none; background: rgba(86, 134, 189, 0.1); }
input.sb-tab-title::placeholder, .sb-tab-title[data-untitled="true"] { color: #a39a8b; font-style: normal; }
.sb-tab-delete, .sb-add-page, .sb-remove, .sb-drawer-handle {
  display: grid;
  place-items: center;
  border: none;
  background: none;
  cursor: pointer;
  border-radius: 999px;
}
.sb-tab-delete { width: 24px; height: 24px; color: #a39a8b; }
.sb-tab-delete:hover, .sb-tab-delete:focus-visible { color: #b4483f; background: rgba(180, 72, 63, 0.1); }
.sb-add-page {
  width: 34px;
  height: 34px;
  margin: 0 0 5px 4px;
  color: var(--sb-blue);
  border: 1.5px dashed rgba(63, 111, 159, 0.45);
}
.sb-add-page:hover, .sb-add-page:focus-visible { background: rgba(63, 111, 159, 0.1); border-style: solid; }
.sb-confirm {
  position: absolute;
  top: 56px;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px 10px 16px;
  border-radius: 10px;
  background: #fff;
  border: 1px solid var(--sb-chrome-edge);
  box-shadow: 0 8px 24px rgba(40, 34, 26, 0.18);
}
.sb-confirm-text { font: 400 20px/1.1 var(--nb-hand); }
.sb-confirm button { padding: 6px 14px; border-radius: 8px; cursor: pointer; border: 1px solid var(--sb-chrome-edge); background: #fff; }
.sb-confirm .sb-confirm-yes { background: #b4483f; border-color: #b4483f; color: #fff; }

/* ---- The paper ---- */
.sb-sheet {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  margin: 0 14px;
}
.sb-paper {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  overflow: auto;
  border: 1px solid var(--sb-chrome-edge);
  border-radius: 0 6px 6px 6px;
  background-color: var(--sb-paper);
  background-image:
    linear-gradient(to right, var(--sb-grid-bold) 1px, transparent 1px),
    linear-gradient(to bottom, var(--sb-grid-bold) 1px, transparent 1px),
    linear-gradient(to right, var(--sb-grid) 1px, transparent 1px),
    linear-gradient(to bottom, var(--sb-grid) 1px, transparent 1px);
  background-size: 60px 60px, 60px 60px, 12px 12px, 12px 12px;
  background-position: -1px -1px;
  background-attachment: local;
  box-shadow: inset 0 1px 3px rgba(52, 44, 34, 0.05);
}
.sb-paper[data-tool="type"] { cursor: text; }
.sb-tools {
  position: absolute;
  top: 14px;
  left: 14px;
  z-index: 3;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 4px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid var(--sb-chrome-edge);
  box-shadow: var(--sb-card-shadow);
  cursor: default;
}
.sb-tool {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border: none;
  border-radius: 9px;
  background: none;
  color: var(--sb-ink-soft);
  cursor: pointer;
}
.sb-tool:hover { background: rgba(63, 111, 159, 0.08); color: var(--sb-ink); }
.sb-tool[aria-pressed="true"] { background: var(--sb-blue); color: #fff; }
.sb-tool:focus-visible { outline: 2px solid var(--sb-blue); outline-offset: 2px; }
.sb-flow {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  align-content: flex-start;
  gap: 24px 24px;
  min-height: calc(100% - 24px);
  box-sizing: border-box;
  padding: 36px 48px 120px 84px;
}
.sb-empty-hint {
  position: absolute;
  top: 40px;
  left: 96px;
  margin: 0;
  font: 400 24px/36px var(--nb-hand);
  color: #a39a8b;
  pointer-events: none;
}
.sb-block { position: relative; box-sizing: border-box; }
/* SB-E: a card with its drawing tools open sits above its neighbours (the strip reaches past the card's edge). */
.sb-card:has([data-annotating="true"]) { z-index: 30; }
.sb-card {
  flex: 0 0 auto;
  max-width: 100%;
  border-radius: 10px;
  outline: none;
  transition: box-shadow 160ms;
}
.sb-card:focus-visible { box-shadow: 0 0 0 3px rgba(63, 111, 159, 0.5); }
.sb-grip {
  position: absolute;
  top: -10px;
  left: -10px;
  z-index: 2;
  width: 24px;
  height: 28px;
  display: grid;
  place-items: center;
  border: 1px solid var(--sb-chrome-edge);
  border-radius: 7px;
  background: #fff;
  color: var(--sb-ink-soft);
  box-shadow: 0 1px 3px rgba(52, 44, 34, 0.14);
  cursor: grab;
  touch-action: none;
  opacity: 0;
  transition: opacity 120ms;
}
.sb-remove {
  position: absolute;
  top: -10px;
  right: -10px;
  z-index: 2;
  width: 24px;
  height: 24px;
  color: var(--sb-ink-soft);
  background: #fff;
  border: 1px solid var(--sb-chrome-edge);
  box-shadow: 0 1px 3px rgba(52, 44, 34, 0.14);
  opacity: 0;
  transition: opacity 120ms;
}
.sb-remove:hover { color: #b4483f; }
.sb-block:hover > .sb-grip, .sb-block:focus-within > .sb-grip, .sb-card:hover > .sb-remove, .sb-card:focus-within > .sb-remove,
.sb-tile:hover > .sb-remove, .sb-tile:focus-within > .sb-remove { opacity: 1; }
.sb-grip:active { cursor: grabbing; }
.sb-text {
  flex: 1 1 320px;
  min-width: 320px;
  padding-left: 6px;
}
.sb-text-grip { top: 4px; left: -26px; }
.sb-text-edit {
  min-height: 36px;
  padding: 0 10px;
  font: 400 26px/36px var(--nb-hand);
  color: #26323f;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  border-radius: 6px;
  outline: 1.5px solid transparent;
  outline-offset: 2px;
  transition: outline-color 140ms, background 140ms;
  cursor: text;
}
.sb-text-edit:focus { outline-color: rgba(63, 111, 159, 0.35); background: rgba(255, 255, 255, 0.45); }
.sb-lifted { z-index: 10; opacity: 0.92; pointer-events: none; filter: drop-shadow(0 14px 22px rgba(40, 34, 26, 0.25)); }
.sb-dragging, .sb-dragging * { cursor: grabbing !important; user-select: none; }
.sb-marker {
  position: absolute;
  width: 4px;
  border-radius: 2px;
  background: var(--sb-blue);
  box-shadow: 0 0 0 3px rgba(63, 111, 159, 0.18);
  pointer-events: none;
}
.sb-marker::before, .sb-marker::after {
  content: "";
  position: absolute;
  left: -4px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--sb-blue);
}
.sb-marker::before { top: -6px; }
.sb-marker::after { bottom: -6px; }
.sb-card-failed { padding: 14px; border: 1px dashed #b4483f; border-radius: 10px; color: #b4483f; background: #fff; }

/* ---- The drawer ---- */
.sb-drawer {
  flex: 0 0 auto;
  margin: 10px 14px 0;
  border: 1px solid var(--sb-chrome-edge);
  border-bottom: none;
  border-radius: 12px 12px 0 0;
  background: #f8f3e8;
  box-shadow: 0 -4px 14px rgba(52, 44, 34, 0.07);
}
.sb-drawer-bar { display: flex; align-items: center; gap: 8px; height: 34px; padding: 0 14px; }
.sb-drawer[data-collapsed="true"] .sb-drawer-bar { height: 22px; }
.sb-drawer-handle { width: 40px; height: 20px; color: var(--sb-ink-soft); background: #e8e0cf; transition: transform 200ms var(--sb-ease); }
.sb-drawer[data-collapsed="false"] .sb-drawer-handle { transform: rotate(180deg); }
.sb-drawer-handle:hover, .sb-drawer-handle:focus-visible { background: #ddd3c0; color: var(--sb-ink); }
.sb-drawer-label { font: 400 19px/1 var(--nb-hand); color: var(--sb-ink-soft); cursor: pointer; user-select: none; }
.sb-drawer[data-collapsed="true"] .sb-drawer-label { font-size: 15px; }
.sb-drawer-tiles {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  min-height: 76px;
  max-height: 168px;
  padding: 4px 18px 14px;
  overflow-x: auto;
  overflow-y: hidden;
}
.sb-drawer-empty { margin: auto 0; font: 400 20px/1.3 var(--nb-hand); color: #8f8678; }
.sb-tile {
  position: relative;
  flex: 0 0 auto;
  border-radius: 9px;
  cursor: grab;
  touch-action: none;
  user-select: none;
  outline: none;
  transition: transform 140ms var(--sb-ease);
}
.sb-tile:hover { transform: translateY(-2px); }
.sb-tile:focus-visible { box-shadow: 0 0 0 3px rgba(63, 111, 159, 0.5); }
.sb-tile-remove { top: -8px; right: -8px; width: 22px; height: 22px; }
.sb-tile-source { opacity: 0.5; }
.sb-ghost {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 2147483100;
  pointer-events: none;
  opacity: 0.94;
  filter: drop-shadow(0 14px 22px rgba(40, 34, 26, 0.28));
}
.sb-ghost .sb-remove { display: none; }

/* ---- Placeholders until SB-B's cards merge (storyboard/placeholders.ts) ---- */
.sb-placeholder-card, .sb-placeholder-tile {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 6px;
  padding: 16px 18px;
  border-radius: 10px;
  background: #fff;
  border: 1px solid #e6dfd0;
  box-shadow: var(--sb-card-shadow);
}
.sb-placeholder-card { width: 260px; height: 180px; }
.sb-placeholder-card[data-kind="claim"] { width: 340px; background: #fff9d9; }
.sb-placeholder-tile { width: 150px; height: 72px; padding: 10px 12px; }
.sb-placeholder-tile[data-kind="claim"] { background: #fff9d9; }
.sb-placeholder-kind { font: 600 11px/1 system-ui, sans-serif; letter-spacing: 0.08em; text-transform: uppercase; color: var(--sb-blue); }
.sb-placeholder-ref { font: 400 20px/1.15 var(--nb-hand); overflow-wrap: anywhere; }
`;
}
