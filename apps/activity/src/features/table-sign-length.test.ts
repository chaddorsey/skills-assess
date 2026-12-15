// Plan 021, unit T2 ("Done when"): every approved statement's sign words (wildfire's and flood's tables, in the
// words `signWordsFor` puts on a sign: actions/sign-words.ts APPROVED_SIGN_WORDS, checked against it in sign-words.test.ts)
// laid out on the "change my mind" table's sign, as packages/stage TableSetup lays it out:
//   layoutSignText(text, measure, { ...TABLE_SIGN_TEXT, cellPx }), cellPx = TABLE_SIGN_CELL x the character's
//   screen px per GLB unit,
// at each sibling's measured cell px, with no overflow (and so at >= 14 px, SIGN_TEXT_MIN_PX).
//
// The measurements are plan 008 amendment 17's (sign-length.metrics.json, 1440 x 900, wildfire): `cellPx` there is a
// held sign's cell (SIGN_DEFAULTS.cellSize x screen px per unit), so the table's is that x TABLE_SIGN_CELL /
// SIGN_DEFAULTS.cellSize. Widths are the browser's canvas widths captured in that file (`tableMeasure`).
//
// MEASURED or BOUNDED. The metrics hold the characters and adjacent pairs of the wildfire statement bank and the
// sign wordings, not every flood statement's. A text whose every character and pair was captured is MEASURED (as
// faithful as sign-length.test.ts). Otherwise it is BOUNDED: each uncaptured character is given the widest captured
// advance at that size (the "W") and each uncaptured pair the largest captured kerning (or 0, if larger), so every
// width is at least the browser's; greedy wrapping only gets harder as widths grow, so "no overflow" with these
// widths implies no overflow in the browser. The exact board and size of a bounded text are not asserted.
// A failure lists every offender; the minimum and TABLE_SIGN_TEXT are not to be changed to pass it (plan 021's
// bail-out: "the set-up cannot fit a 1280 x 800 page with an approved statement at 14 px").
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { APPROVED_SIGN_WORDS } from "../actions/sign-words";
import { SIGN_DEFAULTS, SIGN_TEXT_MIN_PX, TABLE_SIGN_CELL, TABLE_SIGN_TEXT, layoutSignText } from "@hazbot/stage";
import { tableMeasure, type SignMetrics } from "./sign-length";

const metrics = JSON.parse(readFileSync(new URL("./sign-length.metrics.json", import.meta.url), "utf8")) as SignMetrics;
const bank = JSON.parse(readFileSync(new URL("./sign-length.statements.json", import.meta.url), "utf8")) as { statements: { text: string }[] };
const SIBLINGS = ["chick", "crocodile", "rabbit"] as const;
const tableCellPx = (s: (typeof SIBLINGS)[number]): number => (metrics.cellPx[s]! * TABLE_SIGN_CELL) / SIGN_DEFAULTS.cellSize;

// What the metrics captured (as sign-wording-length.test.ts reads them): characters at every size; the pairs of the
// captured texts, and any pair ending in a hyphen or an ellipsis.
const sizes = Object.values(metrics.sizes);
const capturedChar = (c: string): boolean => sizes.every((s) => s.adv[c] !== undefined);
const capturedPairs = new Set<string>();
for (const t of [...bank.statements.map((s) => s.text), ...((metrics.provenance.signWordings as string[] | undefined) ?? [])])
  for (let i = 0; i + 1 < t.length; i++) capturedPairs.add(t.slice(i, i + 2));
const pairCaptured = (p: string): boolean => capturedPairs.has(p) || p[1] === "-" || p[1] === "…";
const uncaptured = (t: string): string[] => {
  const out = new Set<string>();
  for (const c of t) if (!capturedChar(c)) out.add(c);
  for (let i = 0; i + 1 < t.length; i++) if (!pairCaptured(t.slice(i, i + 2))) out.add(t.slice(i, i + 2));
  return [...out];
};

// The bounding metrics: every uncaptured character of the texts at the widest captured advance, every uncaptured
// pair at the largest captured kerning (at least 0).
const texts = [...APPROVED_SIGN_WORDS.values()];
const bounding: SignMetrics = {
  ...metrics,
  sizes: Object.fromEntries(
    Object.entries(metrics.sizes).map(([px, s]) => {
      const widest = Math.max(...Object.values(s.adv));
      const loosest = Math.max(0, ...Object.values(s.kern));
      const adv = { ...s.adv };
      const kern = { ...s.kern };
      for (const t of texts) {
        for (const c of t) if (adv[c] === undefined) adv[c] = widest;
        for (let i = 0; i + 1 < t.length; i++) {
          const p = t.slice(i, i + 2);
          if (!pairCaptured(p)) kern[p] = Math.max(kern[p] ?? 0, loosest);
        }
      }
      return [px, { adv, kern }];
    }),
  ),
};
const exact = tableMeasure(metrics);
const bounded = tableMeasure(bounding);

describe("plan 021, unit T2: every approved statement on the table's sign", () => {
  it("the table sign's cell is a held sign's (0.5 GLB units), so its cell px are the measured ones", () => {
    expect(TABLE_SIGN_CELL).toBe(0.5);
    expect(SIGN_DEFAULTS.cellSize).toBe(0.5);
    expect(TABLE_SIGN_TEXT).toEqual({ aspect: 2.4, maxCols: 16, maxRows: 6 });
    // Plan 031 unit M (M1, named edit): Evolution Readiness's 50 approved statements join the table (was 100: wildfire's
    // and flood's), so the next case checks every evo statement on the table's sign too.
    expect(APPROVED_SIGN_WORDS.size).toBe(150);
  });

  it("every statement fits every sibling's table sign, no overflow, at >= 14 px (measured where the metrics allow, bounded otherwise)", () => {
    const lines: string[] = [];
    const over: string[] = [];
    let measured = 0;
    for (const [id, text] of APPROVED_SIGN_WORDS) {
      const gaps = uncaptured(text);
      if (gaps.length === 0) measured++;
      for (const sib of SIBLINGS) {
        const l = layoutSignText(text, gaps.length === 0 ? exact : bounded, { ...TABLE_SIGN_TEXT, cellPx: tableCellPx(sib) });
        const row = `${id.padEnd(10)} ${String(text.length).padStart(3)}  ${sib.padEnd(9)} ${`${l.cols}x${l.rows}`.padEnd(5)} ${l.px.toFixed(2).padStart(5)} px  ${gaps.length === 0 ? "measured" : `bounded ${JSON.stringify(gaps)}`}  ${l.overflow ? "OVERFLOW" : "fits"}`;
        lines.push(row);
        if (l.overflow || l.px < SIGN_TEXT_MIN_PX) over.push(row);
      }
    }
    console.log(`TABLE-SIGN-LENGTH (${measured} of ${APPROVED_SIGN_WORDS.size} measured)\n${lines.join("\n")}`);
    expect(over).toEqual([]);
  });
});
