// Plan 025, unit SB-C (docs/plans/2026-12-10-025-feat-storyboard-plan.md, SB-D11): the drawing and annotation overlay
// of an artifact card's view slot. `drawShapes` draws saved shapes as a static SVG overlay; `openAnnotator` opens the
// editing session (a tool strip beside the slot, an interactive layer over it). Shapes are stored in the slot's own
// box, each coordinate 0..1, so a card can be drawn at any size. Names no simulation.

import { ensureAnnotateStyle } from "./annotate-style";
import type { AnnotatorSession, DrawShapes, OpenAnnotator, Shape, ShapeTool, StoryWords } from "./types";

export const ANNOTATE_WORDS: StoryWords = {
  "W-SB-draw-select": "Select",
  "W-SB-draw-pen": "Pen",
  "W-SB-draw-highlight": "Highlight",
  "W-SB-draw-rect": "Rectangle",
  "W-SB-draw-ellipse": "Oval",
  "W-SB-draw-arrow": "Arrow",
  "W-SB-draw-callout": "Callout",
  "W-SB-draw-undo": "Undo",
  "W-SB-draw-save": "Save",
  "W-SB-draw-cancel": "Cancel",
  "W-SB-draw-delete": "Delete",
  "W-SB-draw-callout-placeholder": "Write a note",
};

// The four swatches (strong red, blue, green, near-black) and the highlighter's default yellow.
export const SWATCHES: readonly string[] = ["#d62828", "#1f6fd1", "#2a9d4b", "#22252b"];
export const HIGHLIGHT_YELLOW = "#ffd60a";

const SVG_NS = "http://www.w3.org/2000/svg";
const MARK = "data-sb-annotations";
const VB = 1000;
// Pen and highlight points closer than this (in the 0..1 box) are dropped.
export const THIN_MIN = 0.004;

type Pt = readonly [number, number];
type Box = readonly [number, number, number, number];

// ---- Pure logic -----------------------------------------------------------------------------------------------------

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// Drops points closer than `min` to the last kept one, so neighbours are at least `min` apart.
export function thin(points: readonly Pt[], min = THIN_MIN): Pt[] {
  const out: Pt[] = [];
  for (const p of points) {
    const last = out[out.length - 1];
    if (!last || dist(last, p) >= min) out.push(p);
  }
  return out;
}

export function bbox(shape: Shape, calloutBox?: readonly [number, number]): Box {
  const pts: Pt[] = [...shape.points];
  if (shape.tool === "callout" && shape.points[1] && calloutBox) {
    const [bx, by] = shape.points[1];
    pts.push([bx + calloutBox[0], by + calloutBox[1]]);
  }
  let x0 = 1, y0 = 1, x1 = 0, y1 = 0;
  for (const [x, y] of pts) {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  return [x0, y0, x1, y1];
}

// Offsets every point by (dx, dy), the offset clamped so every point stays in 0..1 (the shape keeps its form).
export function moveShape(shape: Shape, dx: number, dy: number): Shape {
  const [x0, y0, x1, y1] = bbox(shape);
  const cx = Math.max(-x0, Math.min(1 - x1, dx));
  const cy = Math.max(-y0, Math.min(1 - y1, dy));
  return { ...shape, points: shape.points.map(([x, y]) => [clamp01(x + cx), clamp01(y + cy)] as const) };
}

function segDist(p: Pt, a: Pt, b: Pt): number {
  const vx = b[0] - a[0], vy = b[1] - a[1];
  const len2 = vx * vx + vy * vy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / len2));
  return Math.hypot(p[0] - (a[0] + t * vx), p[1] - (a[1] + t * vy));
}

// The id of the topmost shape at (x, y), or null. Strokes and arrows are hit within `tolerance`; rectangles, ovals
// (faintly filled) and callout boxes anywhere inside. `boxes` gives callout text boxes' sizes (0..1 of the host); a
// callout without one is taken as 0.2 x 0.08.
export function hitTest(
  shapes: readonly Shape[], x: number, y: number, tolerance: number,
  boxes?: ReadonlyMap<string, readonly [number, number]>,
): string | null {
  const p: Pt = [x, y];
  for (let i = shapes.length - 1; i >= 0; i--) {
    const s = shapes[i]!;
    const pts = s.points;
    if (pts.length === 0) continue;
    const [a, b = a] = [pts[0]!, pts[1]];
    switch (s.tool) {
      case "pen":
      case "highlight": {
        const tol = s.tool === "highlight" ? tolerance * 1.6 : tolerance;
        if (pts.length === 1 && dist(p, pts[0]!) <= tol) return s.id;
        for (let k = 1; k < pts.length; k++) if (segDist(p, pts[k - 1]!, pts[k]!) <= tol) return s.id;
        break;
      }
      case "arrow":
        if (segDist(p, a, b) <= tolerance) return s.id;
        break;
      case "rect": {
        const [x0, y0, x1, y1] = bbox(s);
        if (x >= x0 - tolerance && x <= x1 + tolerance && y >= y0 - tolerance && y <= y1 + tolerance) return s.id;
        break;
      }
      case "ellipse": {
        const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
        const rx = Math.abs(b[0] - a[0]) / 2 + tolerance, ry = Math.abs(b[1] - a[1]) / 2 + tolerance;
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) return s.id;
        break;
      }
      case "callout": {
        const [w, h] = boxes?.get(s.id) ?? [0.2, 0.08];
        if (x >= b[0] && x <= b[0] + w && y >= b[1] && y <= b[1] + h) return s.id;
        if (segDist(p, a, b) <= tolerance) return s.id;
        break;
      }
    }
  }
  return null;
}

// The undo stack: whole shape-list states. Undo steps back one action at a time, never below the opening state.
export interface History {
  readonly current: readonly Shape[];
  readonly canUndo: boolean;
  push(state: readonly Shape[]): void;
  undo(): readonly Shape[];
}
export function createHistory(initial: readonly Shape[]): History {
  const states: (readonly Shape[])[] = [initial];
  return {
    get current() { return states[states.length - 1]!; },
    get canUndo() { return states.length > 1; },
    push(state) { states.push(state); },
    undo() { if (states.length > 1) states.pop(); return states[states.length - 1]!; },
  };
}

let idCounter = 0;
export function newShapeId(): string {
  idCounter = (idCounter + 1) % 1296;
  return `s${Date.now().toString(36).slice(-5)}${idCounter.toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}

// ---- Drawing --------------------------------------------------------------------------------------------------------

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const e = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}
const v = (n: number) => Math.round(n * VB * 10) / 10;

// A smooth path through the points: quadratic curves through the midpoints (affine, so it stays smooth when the
// non-uniform viewBox stretches it).
function smoothPath(pts: readonly Pt[]): string {
  if (pts.length === 1) return `M${v(pts[0]![0])} ${v(pts[0]![1])} l0.01 0`;
  let d = `M${v(pts[0]![0])} ${v(pts[0]![1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i]!, [nx, ny] = pts[i + 1]!;
    d += ` Q${v(x)} ${v(y)} ${v((x + nx) / 2)} ${v((y + ny) / 2)}`;
  }
  const last = pts[pts.length - 1]!;
  return `${d} L${v(last[0])} ${v(last[1])}`;
}

const STROKE = { fill: "none", "vector-effect": "non-scaling-stroke", "stroke-linecap": "round", "stroke-linejoin": "round" };

// Draws `shapes` into `svg` (its children replaced) and the callout notes into `texts`; `w`, `h` are the host's size in
// px (0 when not laid out). Returns each callout box's measured size (0..1 of the host) for hit testing.
function paint(
  svg: SVGSVGElement, texts: HTMLElement, shapes: readonly Shape[], w: number, h: number,
  selected: string | null = null,
): Map<string, readonly [number, number]> {
  svg.replaceChildren();
  texts.replaceChildren();
  const boxes = new Map<string, readonly [number, number]>();
  const W = w > 0 ? w : VB, H = h > 0 ? h : VB;
  for (const s of shapes) {
    const pts = s.points;
    if (pts.length === 0) continue;
    const a = pts[0]!, b = pts[1] ?? a;
    const g = el("g", { "data-shape": s.id, "data-tool": s.tool });
    switch (s.tool) {
      case "pen":
        g.appendChild(el("path", { ...STROKE, d: smoothPath(pts), stroke: s.color, "stroke-width": 3 }));
        break;
      case "highlight":
        g.appendChild(el("path", { ...STROKE, d: smoothPath(pts), stroke: s.color, "stroke-width": 14, opacity: 0.35 }));
        break;
      case "rect":
        g.appendChild(el("rect", {
          ...STROKE, x: v(Math.min(a[0], b[0])), y: v(Math.min(a[1], b[1])),
          width: v(Math.abs(b[0] - a[0])), height: v(Math.abs(b[1] - a[1])),
          stroke: s.color, "stroke-width": 2.5, fill: s.color, "fill-opacity": 0.08,
        }));
        break;
      case "ellipse":
        g.appendChild(el("ellipse", {
          ...STROKE, cx: v((a[0] + b[0]) / 2), cy: v((a[1] + b[1]) / 2),
          rx: v(Math.abs(b[0] - a[0]) / 2), ry: v(Math.abs(b[1] - a[1]) / 2),
          stroke: s.color, "stroke-width": 2.5, fill: s.color, "fill-opacity": 0.08,
        }));
        break;
      case "arrow": {
        // The head is computed in screen px so the non-uniform viewBox does not distort it.
        const vx = (b[0] - a[0]) * W, vy = (b[1] - a[1]) * H;
        const len = Math.hypot(vx, vy);
        const head = Math.min(14, len * 0.5);
        const ux = len ? vx / len : 0, uy = len ? vy / len : 0;
        const baseX = b[0] * W - ux * head, baseY = b[1] * H - uy * head;
        const toV = (px: number, py: number) => `${v(px / W)},${v(py / H)}`;
        g.appendChild(el("line", {
          ...STROKE, x1: v(a[0]), y1: v(a[1]), x2: v((baseX + ux * 2) / W), y2: v((baseY + uy * 2) / H),
          stroke: s.color, "stroke-width": 3,
        }));
        if (len > 1) {
          const hw = head * 0.48;
          g.appendChild(el("polygon", {
            points: `${toV(b[0] * W, b[1] * H)} ${toV(baseX - uy * hw, baseY + ux * hw)} ${toV(baseX + uy * hw, baseY - ux * hw)}`,
            fill: s.color, stroke: s.color, "stroke-width": 1.5, "stroke-linejoin": "round", "vector-effect": "non-scaling-stroke",
          }));
        }
        break;
      }
      case "callout": {
        const note = document.createElement("div");
        note.className = "sb-ann-note";
        note.dataset.shape = s.id;
        note.style.left = `${b[0] * 100}%`;
        note.style.top = `${b[1] * 100}%`;
        note.style.color = s.color;
        const span = document.createElement("span");
        span.className = "sb-ann-note-text";
        span.textContent = s.text ?? "";
        note.appendChild(span);
        texts.appendChild(note);
        // The leader runs from the tip to the nearest point of the box once the box can be measured.
        let end: Pt = b;
        if (w > 0 && h > 0 && note.offsetWidth > 0) {
          const bw = note.offsetWidth / w, bh = note.offsetHeight / h;
          boxes.set(s.id, [bw, bh]);
          end = [Math.max(b[0], Math.min(b[0] + bw, a[0])), Math.max(b[1], Math.min(b[1] + bh, a[1]))];
        }
        g.appendChild(el("line", { ...STROKE, x1: v(a[0]), y1: v(a[1]), x2: v(end[0]), y2: v(end[1]), stroke: s.color, "stroke-width": 2 }));
        g.appendChild(el("line", { ...STROKE, x1: v(a[0]), y1: v(a[1]), x2: v(a[0]), y2: v(a[1]), stroke: s.color, "stroke-width": 7 }));
        break;
      }
    }
    svg.appendChild(g);
  }
  if (selected) {
    const s = shapes.find((x) => x.id === selected);
    if (s) {
      const pad = 0.012;
      const [x0, y0, x1, y1] = bbox(s, boxes.get(s.id) ?? (s.tool === "callout" ? [0.2, 0.08] : undefined));
      svg.appendChild(el("rect", {
        "data-selection": s.id, x: v(x0 - pad), y: v(y0 - pad), width: v(x1 - x0 + 2 * pad), height: v(y1 - y0 + 2 * pad),
        fill: "none", stroke: "#1f6fd1", "stroke-width": 1.5, "stroke-dasharray": "5 4", "vector-effect": "non-scaling-stroke",
      }));
    }
  }
  return boxes;
}

function newOverlay(cls: string): { svg: SVGSVGElement; texts: HTMLDivElement } {
  const svg = el("svg", { viewBox: `0 0 ${VB} ${VB}`, preserveAspectRatio: "none", class: cls, "aria-hidden": "true" });
  const texts = document.createElement("div");
  texts.className = "sb-ann-texts";
  return { svg, texts };
}

const observers = new WeakMap<HTMLElement, ResizeObserver>();

export const drawShapes: DrawShapes = (host, shapes) => {
  ensureAnnotateStyle(host.ownerDocument);
  observers.get(host)?.disconnect();
  observers.delete(host);
  for (const old of Array.from(host.children)) if (old.hasAttribute(MARK)) old.remove();
  const { svg, texts } = newOverlay("sb-ann-overlay");
  svg.setAttribute(MARK, "svg");
  texts.setAttribute(MARK, "texts");
  host.append(svg, texts);
  let size = [host.clientWidth, host.clientHeight];
  paint(svg, texts, shapes, size[0]!, size[1]!);
  // Arrowheads and leaders depend on the host's px size: repaint when it changes (or is first laid out).
  if (typeof ResizeObserver !== "undefined") {
    const ro = new ResizeObserver(() => {
      if (!svg.isConnected) { ro.disconnect(); return; }
      if (host.clientWidth === size[0] && host.clientHeight === size[1]) return;
      size = [host.clientWidth, host.clientHeight];
      paint(svg, texts, shapes, size[0]!, size[1]!);
    });
    ro.observe(host);
    observers.set(host, ro);
  }
  return svg;
};

// ---- The editing session --------------------------------------------------------------------------------------------

type Tool = "select" | ShapeTool;
const TOOLS: readonly Tool[] = ["select", "pen", "highlight", "rect", "ellipse", "arrow", "callout"];
const TOOL_WORD: Record<Tool, string> = {
  select: "W-SB-draw-select", pen: "W-SB-draw-pen", highlight: "W-SB-draw-highlight", rect: "W-SB-draw-rect",
  ellipse: "W-SB-draw-ellipse", arrow: "W-SB-draw-arrow", callout: "W-SB-draw-callout",
};
const ICONS: Record<Tool | "undo" | "save" | "cancel" | "delete", string> = {
  select: `<path d="M6 3.5l12.5 7.2-5.6 1.5-2.6 5.6z"/><path d="M13 12.4l4.2 5.6"/>`,
  pen: `<path d="M4.5 19.5l1-4.2L16.3 4.5a2 2 0 012.9 0l.3.3a2 2 0 010 2.9L8.7 18.5z"/><path d="M14.5 6.3l3.2 3.2"/>`,
  highlight: `<path d="M8.5 14.5l7.8-9.8 3.5 3-8.3 9.3z"/><path d="M8.5 14.5l-2.2 3.8 1.6 1.4 3.6-2.7"/><path d="M3.5 21h8" stroke-width="2.6" stroke="#e6b800"/>`,
  rect: `<rect x="4" y="6" width="16" height="12" rx="1.5"/>`,
  ellipse: `<ellipse cx="12" cy="12" rx="8.5" ry="6.2"/>`,
  arrow: `<path d="M5 19L18.5 5.5"/><path d="M10.5 5h8.5v8.5"/>`,
  callout: `<path d="M4 4.5h16v10.5h-9l-4.5 4v-4H4z"/><path d="M7.5 8.5h9M7.5 11.5h6"/>`,
  undo: `<path d="M9 13.5L4.5 9 9 4.5"/><path d="M4.5 9h10a5 5 0 010 10H11"/>`,
  save: `<path d="M5 12.5l4.5 4.5L19 7.5" stroke-width="2.4"/>`,
  cancel: `<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>`,
  delete: `<path d="M4.5 7h15M10 11v6M14 11v6M6.5 7l1 12.5h9l1-12.5M9.5 7V4.5h5V7"/>`,
};

export interface AnnotatorHandlers { save(shapes: readonly Shape[]): void; cancel(): void }

export const openAnnotator = ((
  host: HTMLElement, shapes: readonly Shape[], on: AnnotatorHandlers, word?: (id: string) => string,
): AnnotatorSession => {
  const doc = host.ownerDocument;
  ensureAnnotateStyle(doc);
  const say = (id: string) => word?.(id) ?? ANNOTATE_WORDS[id] ?? id;
  const history = createHistory(shapes);
  let tool: Tool = "pen";
  let color = SWATCHES[0]!;
  let hlColor = HIGHLIGHT_YELLOW;
  let selected: string | null = null;
  let live: readonly Shape[] | null = null; // the list shown while a move is in progress
  let draft: { tool: ShapeTool; points: Pt[] } | null = null;
  let pendingTip: Pt | null = null; // a callout whose tip was clicked and whose box waits for a second click
  let drag: { start: Pt; orig: readonly Shape[]; moved: boolean } | null = null;
  let down: Pt | null = null;
  let boxes = new Map<string, readonly [number, number]>();
  let editor: { input: HTMLInputElement; done: boolean; finish(keep: boolean): void } | null = null;
  let destroyed = false;

  // The static overlay is hidden while editing and restored as it was on destroy.
  const hidden = Array.from(host.children)
    .filter((c): c is HTMLElement | SVGElement => c.hasAttribute(MARK))
    .map((c) => ({ c, display: c.style.display }));
  for (const { c } of hidden) c.style.display = "none";

  const { svg: layer, texts } = newOverlay("sb-ann-overlay sb-ann-layer");
  layer.setAttribute("data-sb-annotator", "layer");
  texts.style.zIndex = "6";
  host.append(layer, texts);

  // ---- The tool strip ----
  const strip = doc.createElement("div");
  strip.className = "sb-ann-strip";
  strip.setAttribute("role", "toolbar");
  strip.setAttribute("aria-orientation", "vertical");
  strip.setAttribute("data-sb-annotator", "strip");
  const button = (key: string, label: string, icon: string, act: () => void, cls = ""): HTMLButtonElement => {
    const b = doc.createElement("button");
    b.type = "button";
    b.className = cls;
    b.dataset.key = key;
    b.setAttribute("aria-label", label);
    b.title = label;
    b.innerHTML = icon ? `<svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>` : "";
    // Keep focus (and an open note's input) where it is until the click lands.
    b.addEventListener("pointerdown", (e) => e.preventDefault());
    b.addEventListener("click", (e) => { e.preventDefault(); act(); });
    strip.appendChild(b);
    return b;
  };
  const sep = () => { const d = doc.createElement("div"); d.className = "sb-ann-sep"; strip.appendChild(d); };
  const toolButtons = TOOLS.map((t) => button(`tool-${t}`, say(TOOL_WORD[t]), ICONS[t], () => setTool(t)));
  const deleteBtn = button("delete", say("W-SB-draw-delete"), ICONS.delete, () => removeSelected(), "sb-ann-delete");
  sep();
  const swatchButtons = SWATCHES.map((c) => {
    const b = button(`swatch-${c}`, c, "", () => pickColor(c), "sb-ann-swatch");
    b.style.color = c;
    const dot = doc.createElement("span");
    dot.style.background = c;
    b.appendChild(dot);
    return b;
  });
  sep();
  const undoBtn = button("undo", say("W-SB-draw-undo"), ICONS.undo, () => undo());
  button("cancel", say("W-SB-draw-cancel"), ICONS.cancel, () => cancel());
  button("save", say("W-SB-draw-save"), ICONS.save, () => save(), "sb-ann-save");
  host.appendChild(strip);
  // Outside the slot's right edge when there is room (and the host does not clip), else inside its right edge.
  const r = host.getBoundingClientRect();
  const view = doc.defaultView;
  const clips = view ? /hidden|clip/.test(view.getComputedStyle(host).overflow) : false;
  const room = !view || r.right + 96 <= (view.innerWidth || Infinity);
  strip.dataset.side = !clips && room ? "outside" : "inside";

  const current = () => live ?? history.current;
  const strokeColor = () => (tool === "highlight" ? hlColor : color);

  function render(): void {
    if (destroyed) return;
    let list = current();
    if (draft) list = [...list, { id: "draft", tool: draft.tool, points: draft.points, color: strokeColor(), text: "" }];
    if (pendingTip) list = [...list, { id: "draft", tool: "arrow", points: [pendingTip, pendingTip], color: strokeColor() }];
    boxes = paint(layer, texts, list, host.clientWidth, host.clientHeight, selected);
    layer.dataset.tool = tool;
    toolButtons.forEach((b, i) => b.setAttribute("aria-pressed", String(TOOLS[i] === tool)));
    const sel = selected ? current().find((s) => s.id === selected) : undefined;
    const shown = sel?.color ?? (tool === "select" ? null : strokeColor());
    swatchButtons.forEach((b, i) => b.setAttribute("aria-pressed", String(SWATCHES[i] === shown)));
    undoBtn.disabled = !history.canUndo;
    deleteBtn.hidden = !sel;
  }

  function commit(next: readonly Shape[]): void {
    history.push(next);
    live = null;
    render();
  }

  function setTool(t: Tool): void {
    closeEditor(true);
    tool = t;
    selected = null;
    pendingTip = null;
    draft = null;
    render();
  }

  function pickColor(c: string): void {
    const sel = selected ? history.current.find((s) => s.id === selected) : undefined;
    if (sel) {
      if (sel.color !== c) commit(history.current.map((s) => (s.id === sel.id ? { ...s, color: c } : s)));
      return;
    }
    if (tool === "highlight") hlColor = c; else color = c;
    render();
  }

  function removeSelected(): void {
    if (!selected) return;
    const id = selected;
    selected = null;
    commit(history.current.filter((s) => s.id !== id));
  }

  function undo(): void {
    closeEditor(false);
    draft = null;
    pendingTip = null;
    live = null;
    history.undo();
    if (selected && !history.current.some((s) => s.id === selected)) selected = null;
    render();
  }

  // ---- Callout text ----
  function openEditor(shape: Shape, isNew: boolean): void {
    closeEditor(true);
    const box = shape.points[1] ?? shape.points[0]!;
    const input = doc.createElement("input");
    input.type = "text";
    input.className = "sb-ann-input";
    input.placeholder = say("W-SB-draw-callout-placeholder");
    input.setAttribute("aria-label", say("W-SB-draw-callout"));
    input.value = shape.text ?? "";
    input.style.left = `${Math.min(box[0], 0.98) * 100}%`;
    input.style.top = `${Math.min(box[1], 0.92) * 100}%`;
    input.style.borderColor = shape.color;
    const ed = { input, done: false, finish: (keep: boolean) => finish(keep) };
    editor = ed;
    const finish = (keep: boolean): void => {
      if (ed.done) return;
      ed.done = true;
      if (editor === ed) editor = null;
      input.remove();
      if (destroyed) return;
      const text = input.value.trim();
      const base = history.current;
      if (!keep) { render(); return; }
      if (isNew) {
        if (text) { selected = null; commit([...base, { ...shape, text }]); } else render();
      } else if (!text) {
        if (selected === shape.id) selected = null;
        commit(base.filter((s) => s.id !== shape.id));
      } else if (text !== shape.text) {
        commit(base.map((s) => (s.id === shape.id ? { ...s, text } : s)));
      } else render();
    };
    input.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") { e.preventDefault(); finish(true); }
      else if (e.key === "Escape") { e.preventDefault(); finish(false); }
    });
    input.addEventListener("blur", () => finish(true));
    host.appendChild(input);
    input.focus();
  }
  function closeEditor(keep: boolean): void {
    if (editor && !editor.done) editor.finish(keep);
  }

  // ---- Pointer ----
  const point = (e: MouseEvent): Pt => {
    const b = layer.getBoundingClientRect();
    return [clamp01((e.clientX - b.left) / (b.width || 1)), clamp01((e.clientY - b.top) / (b.height || 1))];
  };
  const tolerance = () => 8 / Math.max(1, Math.min(host.clientWidth || 400, host.clientHeight || 300));

  function onDown(e: PointerEvent): void {
    if (e.button !== undefined && e.button > 0) return;
    if (editor) { closeEditor(true); return; }
    e.preventDefault();
    try { layer.setPointerCapture?.(e.pointerId); } catch { /* not capturable (synthetic event) */ }
    const p = point(e);
    down = p;
    if (tool === "select") {
      selected = hitTest(history.current, p[0], p[1], tolerance(), boxes);
      drag = selected ? { start: p, orig: history.current, moved: false } : null;
      render();
      return;
    }
    if (tool === "callout" && pendingTip) { draft = { tool: "callout", points: [pendingTip, p] }; pendingTip = null; }
    else draft = { tool, points: tool === "pen" || tool === "highlight" ? [p] : [p, p] };
    render();
  }

  function onMove(e: PointerEvent): void {
    const p = point(e);
    if (drag && selected) {
      const dx = p[0] - drag.start[0], dy = p[1] - drag.start[1];
      if (!drag.moved && Math.hypot(dx, dy) < 0.003) return;
      drag.moved = true;
      const id = selected;
      live = drag.orig.map((s) => (s.id === id ? moveShape(s, dx, dy) : s));
      render();
      return;
    }
    if (!draft) {
      if (tool === "select") layer.classList.toggle("sb-ann-over", !!hitTest(history.current, p[0], p[1], tolerance(), boxes));
      return;
    }
    if (draft.tool === "pen" || draft.tool === "highlight") {
      const last = draft.points[draft.points.length - 1]!;
      if (dist(last, p) < THIN_MIN) return;
      draft.points.push(p);
    } else draft.points[1] = p;
    render();
  }

  function onUp(e: PointerEvent): void {
    try { layer.releasePointerCapture?.(e.pointerId); } catch { /* ignore */ }
    const start = down;
    down = null;
    if (drag) {
      const moved = drag.moved && live;
      const next = live;
      drag = null;
      if (moved && next) commit(next); else { live = null; render(); }
      return;
    }
    if (!draft) return;
    const d = draft;
    draft = null;
    const p = point(e);
    if (d.tool === "pen" || d.tool === "highlight") {
      const pts = thin(d.points);
      commit([...history.current, { id: newShapeId(), tool: d.tool, points: pts.length > 1 ? pts : [pts[0]!, pts[0]!], color: strokeColor() }]);
      return;
    }
    d.points[1] = p;
    const [a, b] = [d.points[0]!, d.points[1]];
    if (d.tool === "callout") {
      // A click (no drag) places the tip; the next click places the box.
      if (start && dist(a, b) < 0.02 && dist(start, p) < 0.02 && d.points[0] === start) {
        pendingTip = a;
        render();
        return;
      }
      render();
      openEditor({ id: newShapeId(), tool: "callout", points: [a, b], color: strokeColor(), text: "" }, true);
      return;
    }
    if (Math.abs(b[0] - a[0]) < 0.01 && Math.abs(b[1] - a[1]) < 0.01) { render(); return; }
    commit([...history.current, { id: newShapeId(), tool: d.tool, points: [a, b], color: strokeColor() }]);
  }

  function onDblClick(e: MouseEvent): void {
    if (tool !== "select") return;
    const p = point(e);
    const id = hitTest(history.current, p[0], p[1], tolerance(), boxes);
    const s = id ? history.current.find((x) => x.id === id) : undefined;
    if (s?.tool === "callout") { selected = s.id; render(); openEditor(s, false); }
  }

  function onKey(e: KeyboardEvent): void {
    const t = e.target as HTMLElement | null;
    if (t && t !== doc.body && !host.contains(t) && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.key === "Escape") { e.preventDefault(); cancel(); }
    else if ((e.key === "Delete" || e.key === "Backspace") && selected) { e.preventDefault(); removeSelected(); }
    else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); }
  }

  layer.addEventListener("pointerdown", onDown);
  layer.addEventListener("pointermove", onMove);
  layer.addEventListener("pointerup", onUp);
  layer.addEventListener("pointercancel", onUp);
  layer.addEventListener("dblclick", onDblClick);
  doc.addEventListener("keydown", onKey);

  function save(): void {
    closeEditor(true);
    const out = history.current;
    on.save(out);
    destroy();
  }
  function cancel(): void {
    on.cancel();
    destroy();
  }
  function destroy(): void {
    if (destroyed) return;
    destroyed = true;
    doc.removeEventListener("keydown", onKey);
    editor?.input.remove();
    editor = null;
    layer.remove();
    texts.remove();
    strip.remove();
    for (const { c, display } of hidden) c.style.display = display;
  }

  render();
  return { destroy };
}) satisfies OpenAnnotator;
