// Plan 025, unit SB-A (docs/plans/2026-12-10-025-feat-storyboard-plan.md, SB-D5, SB-D6): one page's flow.
//
// A page is one sequence of blocks drawn as wrapping rows (flex-wrap). Cards are fixed-size row items; a text block is
// a row item that takes the rest of its row (at least 320 px), so text sits beside cards and flows to the next row as
// it grows. Every move (a card's grip, a text block's grip, a drawer tile dragged in) shows a vertical insertion
// marker at the nearest gap between blocks and drops there. Pointer events throughout (not HTML5 drag and drop), so
// touch works.
//
// Rendering is keyed by block id and done in place: typing never rebuilds the DOM under the caret. A text block's
// words are saved to the store 300 ms after the last keystroke and on blur; a store change re-renders only what
// changed (a card whose block changed is redrawn; a text block not being typed in takes the stored words).
import type { Block, CardBlock, CardContext, DrawShapes, DrawerItem, OpenAnnotator, RenderCard, Storyboard, StorySources, TextBlock } from "./types";
import { activePage, copyFromDrawer, insertAfter, insertBlock, moveBlock, newId, removeBlock, updateBlock, type StoryStore } from "./store";

export type EditorTool = "move" | "type";

export interface Rect {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}
export interface GapHit {
  // The gap: 0 = before the first block, n = after the last.
  readonly gap: number;
  // Where to draw the marker (same coordinates as the rects).
  readonly x: number;
  readonly top: number;
  readonly bottom: number;
}

// The nearest gap to (x, y) among blocks laid out in wrapping rows, given their rects in order. A new row starts where
// a block's left is not right of the one before. `empty` is where to draw the marker when there are no blocks.
export function gapAt(rects: readonly Rect[], x: number, y: number, empty: Rect = { left: 0, top: 0, right: 0, bottom: 0 }): GapHit {
  if (rects.length === 0) return { gap: 0, x: empty.left, top: empty.top, bottom: empty.bottom };
  const rows: { first: number; last: number; top: number; bottom: number }[] = [];
  rects.forEach((r, i) => {
    const row = rows[rows.length - 1];
    if (row && r.left > rects[i - 1]!.left) {
      row.last = i;
      row.top = Math.min(row.top, r.top);
      row.bottom = Math.max(row.bottom, r.bottom);
    } else rows.push({ first: i, last: i, top: r.top, bottom: r.bottom });
  });
  // The row: the one containing y, else the nearest (above the first: the first; below the last: the last).
  let row = rows[0]!;
  let best = Infinity;
  for (const r of rows) {
    const d = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0;
    if (d < best) {
      best = d;
      row = r;
    }
  }
  for (let i = row.first; i <= row.last; i++) {
    const r = rects[i]!;
    if (x < (r.left + r.right) / 2) {
      const prev = i > row.first ? rects[i - 1]! : null;
      return { gap: i, x: prev ? (prev.right + r.left) / 2 : r.left - 6, top: row.top, bottom: row.bottom };
    }
  }
  const last = rects[row.last]!;
  return { gap: row.last + 1, x: last.right + 6, top: row.top, bottom: row.bottom };
}

export interface EditorOptions {
  readonly store: StoryStore;
  readonly renderCard: RenderCard;
  readonly sources: StorySources;
  readonly word: (id: string) => string;
  readonly annotate: OpenAnnotator;
  readonly drawShapes: DrawShapes;
  readonly doc?: Document;
}
export interface Editor {
  // The sheet: the tools row over the paper, which scrolls and holds the flow.
  readonly el: HTMLElement;
  tool(): EditorTool;
  setTool(t: EditorTool): void;
  // Starts dragging a drawer tile (from its pointerdown): a copy is inserted at the gap where it is dropped on the paper.
  dragFromDrawer(item: DrawerItem, ev: PointerEvent, tile: HTMLElement): void;
  // Inserts a copy of a drawer item at the end of the page (the tile's keyboard path).
  addFromDrawer(item: DrawerItem): void;
  // Writes any pending typing to the store now.
  flush(): void;
  destroy(): void;
}

const GRIP = `<svg viewBox="0 0 12 18" width="10" height="15" aria-hidden="true"><g fill="currentColor"><circle cx="3" cy="3" r="1.6"/><circle cx="9" cy="3" r="1.6"/><circle cx="3" cy="9" r="1.6"/><circle cx="9" cy="9" r="1.6"/><circle cx="3" cy="15" r="1.6"/><circle cx="9" cy="15" r="1.6"/></g></svg>`;
export const CROSS = `<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const POINTER = `<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M5 2.5l10 8.2-4.6.5 2.7 5.6-2.1 1-2.7-5.6L5 15.6z" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/></svg>`;
const TYPE_T = `<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M4 4.5h12M10 4.5v11.5M7.5 16h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const DRAG_THRESHOLD = 4;
const SAVE_DELAY_MS = 300;

interface Rendered {
  readonly el: HTMLElement;
  block: Block;
  // The card's own element (cards only).
  card?: HTMLElement;
  // The editable (text only).
  edit?: HTMLElement;
}

// Plan 025 SB-E (SB-B's note): a claim's checked run card has the id `${claimId}:run:${item}` (cards.ts
// `claimRunBlockId`). Removing it in the editor also unchecks it in that claim's `runs`, so the claim's checkbox
// agrees with the page. Any other block: a plain remove.
export function removeWithClaim(doc: Storyboard, id: string): Storyboard {
  const next = removeBlock(doc, id);
  const at = id.indexOf(":run:");
  if (at < 0) return next;
  const claimId = id.slice(0, at);
  const item = id.slice(at + ":run:".length);
  for (const p of next.pages) {
    const c = p.blocks.find((b) => b.id === claimId);
    if (c && c.kind === "claim" && c.runs.includes(item)) return updateBlock(next, { ...c, runs: c.runs.filter((r) => r !== item) });
  }
  return next;
}

export function mountEditor(o: EditorOptions): Editor {
  const doc = o.doc ?? document;
  const { store } = o;
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, attrs: Record<string, string> = {}): HTMLElementTagNameMap[K] => {
    const n = doc.createElement(tag);
    n.className = cls;
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    return n;
  };
  const iconButton = (cls: string, svg: string, label: string, testid: string): HTMLButtonElement => {
    const b = make("button", cls, { type: "button", "aria-label": label, title: label, "data-testid": testid });
    b.innerHTML = svg;
    return b;
  };

  const paper = make("div", "sb-paper", { "data-testid": "storyboard-paper" });
  const tools = make("div", "sb-tools", { role: "toolbar", "data-testid": "storyboard-tools" });
  const toolMove = iconButton("sb-tool", POINTER, o.word("W-SB-tool-move"), "storyboard-tool-move");
  const toolType = iconButton("sb-tool", TYPE_T, o.word("W-SB-tool-type"), "storyboard-tool-type");
  tools.append(toolMove, toolType);
  const flow = make("div", "sb-flow", { "data-testid": "storyboard-flow" });
  const marker = make("div", "sb-marker", { "aria-hidden": "true" });
  marker.hidden = true;
  flow.append(marker);
  paper.append(flow);
  const sheet = make("div", "sb-sheet");
  sheet.append(tools, paper);

  let tool: EditorTool = "move";
  const setTool = (t: EditorTool): void => {
    tool = t;
    paper.dataset.tool = t;
    toolMove.setAttribute("aria-pressed", String(t === "move"));
    toolType.setAttribute("aria-pressed", String(t === "type"));
  };
  setTool("move");
  toolMove.addEventListener("click", () => setTool("move"));
  toolType.addEventListener("click", () => setTool("type"));

  // ---- Rendering, keyed by block id ----------------------------------------------------------------------------
  const rendered = new Map<string, Rendered>();
  let pageId = activePage(store.get()).id;

  const cardContext: CardContext = {
    sources: o.sources,
    word: o.word,
    update: (block) => store.set(updateBlock(store.get(), block)),
    insertAfter: (after, blocks) => store.set(insertAfter(store.get(), after, blocks)),
    remove: (id) => store.set(removeWithClaim(store.get(), id)),
    annotate: o.annotate,
    drawShapes: o.drawShapes,
  };

  const drawCard = (block: CardBlock): HTMLElement => {
    try {
      return o.renderCard(block, cardContext);
    } catch (e) {
      const failed = make("div", "sb-card-failed");
      failed.textContent = `${block.kind}: ${e instanceof Error ? e.message : String(e)}`;
      return failed;
    }
  };

  const makeCard = (block: CardBlock): Rendered => {
    const el = make("div", "sb-block sb-card", { tabindex: "0", "data-block-id": block.id, "data-kind": block.kind, "data-testid": "storyboard-card" });
    const grip = iconButton("sb-grip", GRIP, o.word("W-SB-move-card"), "storyboard-card-grip");
    grip.tabIndex = -1;
    const remove = iconButton("sb-remove", CROSS, o.word("W-SB-remove-card"), "storyboard-card-remove");
    remove.tabIndex = -1;
    remove.addEventListener("click", (e) => {
      e.stopPropagation();
      store.set(removeWithClaim(store.get(), block.id));
    });
    grip.addEventListener("pointerdown", (e) => startBlockDrag(block.id, e, grip));
    const card = drawCard(block);
    el.append(card, grip, remove);
    el.addEventListener("keydown", (e) => onCardKey(e, el));
    return { el, block, card };
  };

  const makeText = (block: TextBlock): Rendered => {
    const el = make("div", "sb-block sb-text", { "data-block-id": block.id, "data-kind": "text", "data-testid": "storyboard-text" });
    const grip = iconButton("sb-grip sb-text-grip", GRIP, o.word("W-SB-move-text"), "storyboard-text-grip");
    grip.tabIndex = -1;
    grip.addEventListener("pointerdown", (e) => startBlockDrag(block.id, e, grip));
    const edit = make("div", "sb-text-edit", { role: "textbox", "aria-multiline": "true", "aria-label": o.word("W-SB-text"), spellcheck: "true", "data-testid": "storyboard-text-edit" });
    setEditable(edit);
    edit.textContent = block.text;
    edit.addEventListener("input", () => scheduleSave(block.id));
    edit.addEventListener("blur", () => onTextBlur(block.id));
    el.append(grip, edit);
    return { el, block, edit };
  };

  const render = (): void => {
    const page = activePage(store.get());
    if (page.id !== pageId) {
      flush();
      pageId = page.id;
      for (const r of rendered.values()) r.el.remove();
      rendered.clear();
    }
    const ids = new Set(page.blocks.map((b) => b.id));
    for (const [id, r] of rendered) {
      if (!ids.has(id)) {
        r.el.remove();
        rendered.delete(id);
      }
    }
    page.blocks.forEach((block, i) => {
      let r = rendered.get(block.id);
      if (!r || r.block.kind !== block.kind) {
        r?.el.remove();
        r = block.kind === "text" ? makeText(block) : makeCard(block);
        rendered.set(block.id, r);
      } else if (r.block !== block) {
        if (block.kind === "text") {
          // In place: the stored words reach the editable only when it is not being typed in.
          if (r.edit && doc.activeElement !== r.edit && readText(r.edit) !== block.text) r.edit.textContent = block.text;
        } else if (JSON.stringify(r.block) !== JSON.stringify(block)) {
          const next = drawCard(block);
          r.card?.replaceWith(next);
          r.card = next;
        }
        r.block = block;
      }
      const at = flow.children[i] ?? null;
      if (at !== r.el) flow.insertBefore(r.el, at === marker ? marker : at);
    });
    if (flow.lastElementChild !== marker) flow.append(marker);
    paper.dataset.empty = String(page.blocks.length === 0);
  };

  // A card's sources changed (a run saved, a claim edited): redraw every card.
  const redrawCards = (): void => {
    for (const r of rendered.values()) {
      if (r.card && r.block.kind !== "text") {
        const next = drawCard(r.block);
        r.card.replaceWith(next);
        r.card = next;
      }
    }
  };

  // ---- Typing -------------------------------------------------------------------------------------------------
  const pending = new Map<string, ReturnType<typeof setTimeout>>();
  const saveText = (id: string): void => {
    const t = pending.get(id);
    if (t !== undefined) clearTimeout(t);
    pending.delete(id);
    const r = rendered.get(id);
    if (!r?.edit || r.block.kind !== "text") return;
    const text = readText(r.edit);
    if (text === r.block.text) return;
    store.set(updateBlock(store.get(), { ...r.block, text }));
  };
  const scheduleSave = (id: string): void => {
    const t = pending.get(id);
    if (t !== undefined) clearTimeout(t);
    pending.set(id, setTimeout(() => saveText(id), SAVE_DELAY_MS));
  };
  function flush(): void {
    for (const id of [...pending.keys()]) saveText(id);
  }
  const onTextBlur = (id: string): void => {
    saveText(id);
    const r = rendered.get(id);
    if (r?.edit && readText(r.edit).trim() === "") store.set(removeWithClaim(store.get(), id));
  };

  // A new, empty text block at `gap`, with the caret in it.
  const startText = (gap: number): void => {
    flush();
    const block: TextBlock = { id: newId("text"), kind: "text", text: "" };
    store.set(insertBlock(store.get(), pageId, gap, block));
    rendered.get(block.id)?.edit?.focus();
  };

  // ---- Gaps and the marker ------------------------------------------------------------------------------------
  // The blocks' rects in order (leaving out `skip`, the block being moved) and their indices in the page.
  const layout = (skip: string | null): { rects: Rect[]; index: number[] } => {
    const rects: Rect[] = [];
    const index: number[] = [];
    activePage(store.get()).blocks.forEach((b, i) => {
      if (b.id === skip) return;
      const el = rendered.get(b.id)?.el;
      if (!el) return;
      const r = el.getBoundingClientRect();
      rects.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
      index.push(i);
    });
    return { rects, index };
  };
  // The page's gap nearest the pointer (in the page's own count), with the marker drawn there.
  const hitAt = (x: number, y: number, skip: string | null): number => {
    const { rects, index } = layout(skip);
    const fr = flow.getBoundingClientRect();
    const cs = doc.defaultView?.getComputedStyle(flow);
    const padL = parseFloat(cs?.paddingLeft ?? "0") || 0;
    const padT = parseFloat(cs?.paddingTop ?? "0") || 0;
    const hit = gapAt(rects, x, y, { left: fr.left + padL, top: fr.top + padT, right: fr.left + padL, bottom: fr.top + padT + 72 });
    marker.hidden = false;
    marker.style.left = `${hit.x - fr.left - 2}px`;
    marker.style.top = `${hit.top - fr.top}px`;
    marker.style.height = `${Math.max(36, hit.bottom - hit.top)}px`;
    return hit.gap < index.length ? index[hit.gap]! : index.length === 0 ? 0 : index[index.length - 1]! + 1;
  };
  const hideMarker = (): void => {
    marker.hidden = true;
  };
  const overPaper = (x: number, y: number): boolean => {
    const r = paper.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  };

  // ---- Moving a block by its grip -----------------------------------------------------------------------------
  const startBlockDrag = (id: string, e: PointerEvent, grip: HTMLElement): void => {
    if (e.button !== 0) return;
    e.preventDefault();
    flush();
    const r = rendered.get(id);
    if (!r) return;
    const sx = e.clientX;
    const sy = e.clientY;
    let dragging = false;
    let gap: number | null = null;
    try {
      grip.setPointerCapture(e.pointerId);
    } catch {
      // jsdom, or a pointer already gone
    }
    const move = (ev: PointerEvent): void => {
      const dx = ev.clientX - sx;
      const dy = ev.clientY - sy;
      if (!dragging && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      if (!dragging) {
        dragging = true;
        r.el.classList.add("sb-lifted");
        paper.classList.add("sb-dragging");
      }
      r.el.style.transform = `translate(${dx}px, ${dy}px) rotate(-1deg)`;
      gap = hitAt(ev.clientX, ev.clientY, id);
    };
    const end = (ev: PointerEvent, drop: boolean): void => {
      grip.removeEventListener("pointermove", move);
      grip.removeEventListener("pointerup", up);
      grip.removeEventListener("pointercancel", cancel);
      r.el.classList.remove("sb-lifted");
      r.el.style.transform = "";
      paper.classList.remove("sb-dragging");
      hideMarker();
      if (drop && dragging && gap !== null && overPaper(ev.clientX, ev.clientY)) {
        store.set(moveBlock(store.get(), id, gap));
        (rendered.get(id)?.el ?? null)?.focus({ preventScroll: true });
      }
    };
    const up = (ev: PointerEvent): void => end(ev, true);
    const cancel = (ev: PointerEvent): void => end(ev, false);
    grip.addEventListener("pointermove", move);
    grip.addEventListener("pointerup", up);
    grip.addEventListener("pointercancel", cancel);
  };

  // ---- A drawer tile dragged onto the paper -------------------------------------------------------------------
  const dragFromDrawer = (item: DrawerItem, e: PointerEvent, tile: HTMLElement): void => {
    if (e.button !== 0) return;
    e.preventDefault();
    flush();
    const sx = e.clientX;
    const sy = e.clientY;
    let ghost: HTMLElement | null = null;
    let gap: number | null = null;
    try {
      tile.setPointerCapture(e.pointerId);
    } catch {
      // jsdom
    }
    const tr = tile.getBoundingClientRect();
    const move = (ev: PointerEvent): void => {
      if (!ghost && Math.hypot(ev.clientX - sx, ev.clientY - sy) < DRAG_THRESHOLD) return;
      if (!ghost) {
        ghost = tile.cloneNode(true) as HTMLElement;
        ghost.classList.add("sb-ghost");
        ghost.removeAttribute("data-testid");
        ghost.style.width = `${tr.width}px`;
        (paper.closest(".storyboard") ?? paper.ownerDocument.body ?? paper).append(ghost);
        tile.classList.add("sb-tile-source");
      }
      ghost.style.transform = `translate(${ev.clientX - (sx - tr.left)}px, ${ev.clientY - (sy - tr.top)}px) rotate(-2deg)`;
      if (overPaper(ev.clientX, ev.clientY)) gap = hitAt(ev.clientX, ev.clientY, null);
      else {
        gap = null;
        hideMarker();
      }
    };
    const end = (ev: PointerEvent, drop: boolean): void => {
      tile.removeEventListener("pointermove", move);
      tile.removeEventListener("pointerup", up);
      tile.removeEventListener("pointercancel", cancel);
      ghost?.remove();
      tile.classList.remove("sb-tile-source");
      hideMarker();
      if (drop && ghost && gap !== null && overPaper(ev.clientX, ev.clientY)) {
        const block = copyFromDrawer(item);
        store.set(insertBlock(store.get(), pageId, gap, block));
      }
    };
    const up = (ev: PointerEvent): void => end(ev, true);
    const cancel = (ev: PointerEvent): void => end(ev, false);
    tile.addEventListener("pointermove", move);
    tile.addEventListener("pointerup", up);
    tile.addEventListener("pointercancel", cancel);
  };
  const addFromDrawer = (item: DrawerItem): void => {
    flush();
    const page = activePage(store.get());
    store.set(insertBlock(store.get(), page.id, page.blocks.length, copyFromDrawer(item)));
  };

  // ---- Keyboard on a focused card -----------------------------------------------------------------------------
  const onCardKey = (e: KeyboardEvent, el: HTMLElement): void => {
    if (e.target !== el) return;
    const id = el.dataset.blockId!;
    const blocks = activePage(store.get()).blocks;
    const i = blocks.findIndex((b) => b.id === id);
    if (i < 0) return;
    if (e.altKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      e.preventDefault();
      const to = e.key === "ArrowLeft" ? i - 1 : i + 2;
      if (to < 0 || to > blocks.length) return;
      store.set(moveBlock(store.get(), id, to));
      rendered.get(id)?.el.focus();
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      const next = blocks[i + 1] ?? blocks[i - 1];
      store.set(removeWithClaim(store.get(), id));
      if (next && next.kind !== "text") rendered.get(next.id)?.el.focus();
    }
  };

  // ---- Clicks on empty paper ----------------------------------------------------------------------------------
  const onEmptyPaper = (e: MouseEvent): boolean => e.target === paper || e.target === flow;
  paper.addEventListener("click", (e) => {
    if (tool !== "type" || !onEmptyPaper(e)) return;
    const gap = hitAt(e.clientX, e.clientY, null);
    hideMarker();
    startText(gap);
  });
  paper.addEventListener("dblclick", (e) => {
    if (tool === "type" || !onEmptyPaper(e)) return;
    const gap = hitAt(e.clientX, e.clientY, null);
    hideMarker();
    startText(gap);
  });

  render();
  const unsubscribe = store.subscribe(render);
  const unsources = o.sources.subscribe(redrawCards);

  return {
    el: sheet,
    tool: () => tool,
    setTool,
    dragFromDrawer,
    addFromDrawer,
    flush,
    destroy() {
      flush();
      unsubscribe();
      unsources();
      sheet.remove();
    },
  };
}

// contenteditable="plaintext-only" where the browser has it (typed and pasted words stay plain text), else "true".
function setEditable(el: HTMLElement): void {
  el.setAttribute("contenteditable", "plaintext-only");
  if (el.contentEditable !== "plaintext-only") el.setAttribute("contenteditable", "true");
}
// The words in an editable: innerText where the browser lays it out (line breaks kept), else textContent (jsdom).
function readText(el: HTMLElement): string {
  const t = (el as { innerText?: string }).innerText;
  return (typeof t === "string" ? t : el.textContent ?? "").replace(/\n$/, "");
}
