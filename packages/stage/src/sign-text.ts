// Text on a sign's board (task C1, plan "Family-ready pass"): the siblings
// carry rival ideas — real answer text, possibly a sentence or two — and it
// must be readable at stage size.
//
// Decision (orchestrator, 2026-11-30, recorded in docs/completion/FR-C1.md):
// the minimum on-screen text size is 14 CSS px, a notch above the activity's
// own UI text (12-13.5 px bold system-ui). The board GROWS in cells to fit the
// text at >= 14 px; text is never shrunk below that to fit a board. The font is
// the activity's house font, system-ui sans-serif, weight 600.
//
// Pure: measuring is injected, so Node tests can run it; the browser passes a
// canvas measurer (canvasMeasure).

export const SIGN_TEXT_MIN_PX = 14;
export const SIGN_TEXT_FONT = "system-ui, sans-serif";
export const SIGN_TEXT_WEIGHT = 600;
const LINE_HEIGHT = 1.22; // em
const PAD = 0.32; // em of padding inside the border, each side

/** Width of `text` at font size `px`, in the same units as px. */
export type Measure = (text: string, px: number) => number;

export interface SignTextOptions {
  /** On-screen pixels per board cell (cell edge in GLB units x pixels per GLB unit on screen). */
  cellPx: number;
  /** Minimum on-screen text size, px (default SIGN_TEXT_MIN_PX). */
  minPx?: number;
  /** Largest board considered (default 9 x 4 cells; 9 x round(9 / aspect) with `aspect`). */
  maxCols?: number;
  maxRows?: number;
  /** Preferred text size when there is room, px (default 18). */
  preferPx?: number;
  /**
   * Target board shape, width / height (owner, 2026-11-30: "roughly a 2:3
   * landscape aspect ratio", so 1.5). When set, the smallest board whose shape
   * is within ASPECT_TOLERANCE of it is chosen (text wraps to more lines rather
   * than stretching into a strip); if none fits, the fitting board nearest the
   * shape. Unset: the smallest board, as C1.
   */
  aspect?: number;
  /** Lay out at exactly this size (>= minPx): signs shown together share one size. */
  px?: number;
}

/** How far a board's width / height may stray from `aspect`, as a ratio (1.2: 1.25..1.8 for 1.5). */
export const ASPECT_TOLERANCE = 1.2;

export interface SignTextLayout {
  cols: number;
  rows: number;
  /** On-screen font size, px. */
  px: number;
  lines: string[];
  /** True when even the largest board could not hold the text at minPx; the last line ends with an ellipsis. */
  overflow: boolean;
  /** The on-screen px per cell it was laid out for. */
  cellPx: number;
}

/** Greedy word wrap to a width; a word longer than the width is broken. */
export function wrap(text: string, px: number, width: number, measure: Measure): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (let w of words) {
    while (measure(w, px) > width && w.length > 1) {
      // break an over-long word
      let k = w.length - 1;
      while (k > 1 && measure(w.slice(0, k) + "-", px) > width) k--;
      if (line) lines.push(line), (line = "");
      lines.push(w.slice(0, k) + "-");
      w = w.slice(k);
    }
    const next = line ? `${line} ${w}` : w;
    if (measure(next, px) <= width || !line) line = next;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Does the text fit a cols x rows board at font size px? Returns its lines if so. */
function fits(text: string, cols: number, rows: number, px: number, o: Required<Pick<SignTextOptions, "cellPx">>, measure: Measure): string[] | null {
  const w = cols * o.cellPx - 2 * PAD * px;
  const h = rows * o.cellPx - 2 * PAD * px;
  if (w <= 0 || h <= 0) return null;
  const lines = wrap(text, px, w, measure);
  if (lines.some((l) => measure(l, px) > w + 1e-9)) return null;
  return lines.length * LINE_HEIGHT * px <= h + 1e-9 ? lines : null;
}

/**
 * The smallest board (by area, then fewer rows) that holds `text` at
 * `preferPx`, else at the largest size >= minPx; boards are at least as wide
 * as tall. If nothing up to maxCols x maxRows fits at minPx, the largest board
 * at minPx with the text cut and an ellipsis, `overflow: true`.
 */
export function layoutSignText(text: string, measure: Measure, opts: SignTextOptions): SignTextLayout {
  const fixed = opts.px !== undefined ? Math.max(opts.minPx ?? SIGN_TEXT_MIN_PX, opts.px) : undefined;
  const minPx = fixed ?? opts.minPx ?? SIGN_TEXT_MIN_PX;
  const preferPx = fixed ?? Math.max(minPx, opts.preferPx ?? 18);
  const maxCols = opts.maxCols ?? 9;
  // with a target shape the largest board is maxCols wide at that shape (9 x 6 for 1.5), so a
  // character with small cells (the chick) still has a near-shape board for a long answer
  const maxRows = opts.maxRows ?? (opts.aspect ? Math.max(4, Math.round(maxCols / opts.aspect)) : 4);
  const boards: [number, number][] = [];
  for (let r = 1; r <= maxRows; r++) for (let c = r; c <= maxCols; c++) boards.push([c, r]);
  boards.sort((a, b) => a[0] * a[1] - b[0] * b[1] || a[1] - b[1]);
  if (opts.aspect) {
    // near-shape boards first (smallest area among them), then the rest by nearness to the shape
    const off = ([c, r]: [number, number]) => Math.abs(Math.log(c / r / opts.aspect!));
    const near = (b: [number, number]) => off(b) <= Math.log(ASPECT_TOLERANCE);
    boards.sort((a, b) => Number(near(b)) - Number(near(a)) || (near(a) ? a[0] * a[1] - b[0] * b[1] || off(a) - off(b) : off(a) - off(b) || a[0] * a[1] - b[0] * b[1]));
  }
  // with a target shape, every board is tried at any size >= minPx before a worse-shaped one
  for (const target of opts.aspect ? [minPx] : [preferPx, minPx]) {
    for (const [c, r] of boards) {
      // largest px in [target, preferPx] that fits this board
      if (!fits(text, c, r, target, opts, measure)) continue;
      let lo = target, hi = preferPx;
      for (let i = 0; i < 12 && hi - lo > 0.1; i++) {
        const mid = (lo + hi) / 2;
        if (fits(text, c, r, mid, opts, measure)) lo = mid;
        else hi = mid;
      }
      return { cols: c, rows: r, px: lo, lines: fits(text, c, r, lo, opts, measure)!, overflow: false, cellPx: opts.cellPx };
    }
  }
  // overflow: the largest board at minPx, cut with an ellipsis
  const w = maxCols * opts.cellPx - 2 * PAD * minPx;
  const maxLines = Math.max(1, Math.floor((maxRows * opts.cellPx - 2 * PAD * minPx) / (LINE_HEIGHT * minPx)));
  const all = wrap(text, minPx, w, measure);
  const lines = all.slice(0, maxLines);
  let last = lines[lines.length - 1]!;
  while (last.length > 1 && measure(`${last}…`, minPx) > w) last = last.slice(0, -1).trimEnd();
  lines[lines.length - 1] = `${last}…`;
  return { cols: maxCols, rows: maxRows, px: minPx, lines, overflow: true, cellPx: opts.cellPx };
}

/** A measurer backed by a 2D canvas context, in the sign font. */
export function canvasMeasure(ctx: CanvasRenderingContext2D): Measure {
  return (text, px) => {
    ctx.font = `${SIGN_TEXT_WEIGHT} ${px}px ${SIGN_TEXT_FONT}`;
    return ctx.measureText(text).width;
  };
}

/**
 * A board-face drawing function (CardContent) for a layout: its lines centred,
 * the on-screen px scaled to the texture (texture px per cell / on-screen px
 * per cell).
 */
export function drawSignText(layout: SignTextLayout, ink = "#1d2433"): (ctx: CanvasRenderingContext2D, w: number, h: number) => void {
  return (ctx, w, h) => {
    const px = layout.px * (w / layout.cols / layout.cellPx);
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `${SIGN_TEXT_WEIGHT} ${px}px ${SIGN_TEXT_FONT}`;
    const lh = LINE_HEIGHT * px;
    const top = h / 2 - ((layout.lines.length - 1) * lh) / 2;
    layout.lines.forEach((line, i) => ctx.fillText(line, w / 2, top + i * lh));
  };
}
