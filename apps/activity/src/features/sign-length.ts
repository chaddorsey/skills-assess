// Plan 008 amendment 17: do plan 007's approved statements (full sentences,
// up to 118 characters) fit on the family's signs?
//
// Pure. The stagger layout's text options and its shared text size live here
// so that `features/family.ts` (the real page) and the length check
// (`sign-length.test.ts`) run the same code: the page lays every stagger
// board out with `staggerTextOptions` and `sharedSignPx`, and so does the
// check. The board layout itself is the stage's `layoutSignText`
// (packages/stage/src/sign-text.ts), unchanged.
//
// Measuring is injected, as in sign-text.ts. The page measures with a canvas
// (`canvasMeasure`, system-ui 600). Node has no canvas, so the check measures
// with `tableMeasure`: the browser's own canvas widths, captured per character
// and per adjacent pair (kerning) at every half pixel from 14 to 18 px, in
// `sign-length.metrics.json` (written and re-checked against the browser by
// `e2e/family-pages-long.spec.ts`). Sum of advances plus pair kerning matched
// the browser's whole-string widths to 1e-4 px at 14, 16 and 18 px.

import { SIGN_TEXT_MIN_PX, layoutSignText, type Measure, type SignTextLayout, type SignTextOptions } from "@hazbot/stage";

/** Owner, 2026-11-30: boards keep roughly a 3:2 landscape shape (sign-text.ts `aspect`). */
export const SIGN_ASPECT = 1.5;
/** C2 "stagger": a board is at most this many slot gaps wide. */
export const STAGGER_GAPS = 1.8;

/** The stagger layout's text options for a sibling whose board cell is `cellPx` on screen, slots `gap` px apart. */
export function staggerTextOptions(gap: number, cellPx: number, px?: number): Partial<SignTextOptions> & { maxCols: number; aspect: number; px: number | undefined } {
  return { maxCols: Math.max(1, Math.min(9, Math.floor((STAGGER_GAPS * gap) / cellPx))), aspect: SIGN_ASPECT, px };
}

/**
 * Signs shown together share one text size: the largest, 18 down to 14 in
 * half pixels, at which none overflows (`overflowsAt(px)` false); else 14.
 */
export function sharedSignPx(overflowsAt: (px: number) => boolean): number {
  for (let px = 18; px > SIGN_TEXT_MIN_PX; px -= 0.5) if (!overflowsAt(px)) return px;
  return SIGN_TEXT_MIN_PX;
}

// ------------------------------------------------------------------ measuring

/** Canvas widths captured from the browser: per size (px, as a string), each character's advance and each pair's kerning. */
export interface SignMetrics {
  provenance: Record<string, unknown>;
  /** On-screen px per board cell, per sibling, as the page has them (`__hazbot.family.cellPx()`). */
  cellPx: Record<string, number>;
  /** Slot gap on the measured pages, px. */
  gap: number;
  sizes: Record<string, { adv: Record<string, number>; kern: Record<string, number> }>;
}

/**
 * A measurer from captured metrics: sum of advances plus pair kerning, at the
 * captured size; between two captured sizes, linearly between them. Throws on
 * a character that was not captured (so a new statement cannot be measured
 * as zero-width by mistake).
 */
export function tableMeasure(m: SignMetrics): Measure {
  const sizes = Object.keys(m.sizes)
    .map(Number)
    .sort((a, b) => a - b);
  const at = (t: string, px: number): number => {
    const s = m.sizes[String(px)]!;
    let w = 0;
    for (let i = 0; i < t.length; i++) {
      const a = s.adv[t[i]!];
      if (a === undefined) throw new Error(`sign-length metrics: no width for ${JSON.stringify(t[i])} at ${px} px`);
      w += a;
      if (i + 1 < t.length) w += s.kern[t.slice(i, i + 2)] ?? 0;
    }
    return w;
  };
  return (t, px) => {
    if (m.sizes[String(px)]) return at(t, px);
    const lo = [...sizes].reverse().find((s) => s < px);
    const hi = sizes.find((s) => s > px);
    if (lo === undefined || hi === undefined) throw new Error(`sign-length metrics: ${px} px is outside ${sizes[0]}..${sizes.at(-1)}`);
    const a = at(t, lo);
    return a + ((at(t, hi) - a) * (px - lo)) / (hi - lo);
  };
}

// ------------------------------------------------------------------ the check

export type SignLengthLayout = "stagger" | "plain";

export interface SignFit {
  layout: SignLengthLayout;
  cols: number;
  rows: number;
  px: number;
  lines: number;
  overflow: boolean;
  /** Board size on screen, px (cols x cellPx, rows x cellPx). */
  boardPx: { w: number; h: number };
}

const fitOf = (layout: SignLengthLayout, l: SignTextLayout): SignFit => ({
  layout,
  cols: l.cols,
  rows: l.rows,
  px: l.px,
  lines: l.lines.length,
  overflow: l.overflow,
  boardPx: { w: Math.round(l.cols * l.cellPx * 10) / 10, h: Math.round(l.rows * l.cellPx * 10) / 10 },
});

/**
 * How `text` sits on one sibling's board (cell `cellPx` on screen), shown on
 * its own:
 * - "stagger" (the owner's layout, FR-12): the text size is `sharedSignPx`
 *   over this one text, then the board laid out at that size with
 *   `staggerTextOptions`, exactly as `family.ts` does;
 * - "plain" (C1 alone): `layoutSignText` with its defaults (up to 9 x 4
 *   cells, 18 px preferred, never under 14).
 */
export function signFits(text: string, cellPx: number, measure: Measure, layout: SignLengthLayout = "stagger", gap = 240): SignFit {
  if (layout === "plain") return fitOf("plain", layoutSignText(text, measure, { cellPx }));
  const px = sharedSignPx((p) => layoutSignText(text, measure, { ...staggerTextOptions(gap, cellPx, p), cellPx }).overflow);
  return fitOf("stagger", layoutSignText(text, measure, { ...staggerTextOptions(gap, cellPx, px), cellPx }));
}

/** Several signs shown together in stagger: one shared size, each laid out at it (as `family.ts` `showSigns`). */
export function staggerTogether(texts: readonly string[], cellPxs: readonly number[], measure: Measure, gap = 240): SignFit[] {
  const px = sharedSignPx((p) => texts.some((t, k) => layoutSignText(t, measure, { ...staggerTextOptions(gap, cellPxs[k]!, p), cellPx: cellPxs[k]! }).overflow));
  return texts.map((t, k) => fitOf("stagger", layoutSignText(t, measure, { ...staggerTextOptions(gap, cellPxs[k]!, px), cellPx: cellPxs[k]! })));
}

/**
 * The longest word-aligned run of `source` that fits a board without
 * overflow, in characters, from each start in `starts` (word indices): the
 * smallest and the median over the starts whose run the board stopped (a run
 * that reached the end of the source is not counted).
 */
export function longestFitting(source: string, fits: (text: string) => boolean, starts?: readonly number[]): { min: number; median: number; starts: number } {
  const words = source.split(/\s+/).filter(Boolean);
  const stopped: number[] = [];
  for (const s of starts ?? words.map((_, i) => i)) {
    let text = "";
    let len = 0;
    for (let e = s; e < words.length; e++) {
      text = text ? `${text} ${words[e]}` : words[e]!;
      if (!fits(text)) {
        stopped.push(len);
        break;
      }
      len = text.length;
    }
  }
  stopped.sort((a, b) => a - b);
  return { min: stopped[0] ?? 0, median: stopped[Math.floor(stopped.length / 2)] ?? 0, starts: stopped.length };
}

/** Does `text` fit one sibling's board at the minimum size (14 px) without overflow, in this layout? */
export function fitsAtMinimum(text: string, cellPx: number, measure: Measure, layout: SignLengthLayout = "stagger", gap = 240): boolean {
  const opts = layout === "stagger" ? { ...staggerTextOptions(gap, cellPx, SIGN_TEXT_MIN_PX), cellPx } : { cellPx, preferPx: SIGN_TEXT_MIN_PX };
  return !layoutSignText(text, measure, opts).overflow;
}
