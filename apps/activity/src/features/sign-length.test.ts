// Plan 008 amendment 17: every approved statement of plan 007 (snapshot in
// sign-length.statements.json, from branch `statements`) laid out on each
// sibling's board, without a browser.
//
// Faithful because:
// - the layout is the stage's own `layoutSignText`, and the stagger options
//   and shared text size are the very functions features/family.ts uses
//   (`staggerTextOptions`, `sharedSignPx` in sign-length.ts);
// - cell px per sibling (chick 0.62, crocodile 0.90, rabbit 1.0 of Hazbot's
//   pixels per GLB unit, times the 0.5-unit cell) and the slot gap (240 px)
//   are the page's, read from `__hazbot.family` at 1440 x 900;
// - widths are the browser's canvas widths (system-ui 600), captured per
//   character and per pair in sign-length.metrics.json; the e2e "the bank in
//   the browser" (e2e/family-pages-long.spec.ts) lays every statement out in
//   the page itself and requires identical cells, size, lines and overflow.
// sign-text.test.ts's 0.55-em stand-in measurer is not used: SF's widths
// change with size (optical sizing; "a" is 0.566 em at 14 px, 0.550 at 18)
// and kerning moves whole-string widths by up to 0.7%, enough to move a wrap.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SIGN_TEXT_MIN_PX } from "@hazbot/stage";
import { fitsAtMinimum, longestFitting, signFits, staggerTogether, tableMeasure, type SignFit, type SignMetrics } from "./sign-length";

const bank = JSON.parse(readFileSync(new URL("./sign-length.statements.json", import.meta.url), "utf8")) as {
  provenance: { commit: string; count: number };
  statements: { id: string; decision: string; text: string }[];
};
const metrics = JSON.parse(readFileSync(new URL("./sign-length.metrics.json", import.meta.url), "utf8")) as SignMetrics;
const measure = tableMeasure(metrics);
const SIBLINGS = ["chick", "crocodile", "rabbit"] as const;
const cell = (s: (typeof SIBLINGS)[number]) => metrics.cellPx[s]!;

const row = (id: string, chars: number, s: string, f: SignFit) =>
  `${id.padEnd(9)} ${String(chars).padStart(3)}  ${s.padEnd(9)} ${f.layout.padEnd(7)} ${`${f.cols}x${f.rows}`.padEnd(5)} ${f.px.toFixed(1).padStart(4)} px ${String(f.lines).padStart(2)} lines  ${`${f.boardPx.w}x${f.boardPx.h}`.padEnd(13)} ${f.overflow ? "OVERFLOW" : "fits"}`;

describe("plan 008 amendment 17: approved statements on the family's signs", () => {
  it("the snapshot is the bank: 53 ST- statements, from a recorded statements commit", () => {
    expect(bank.statements).toHaveLength(53);
    expect(bank.provenance.count).toBe(53);
    expect(bank.provenance.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(bank.statements.every((s) => s.id.startsWith("ST-"))).toBe(true);
    expect(Math.max(...bank.statements.map((s) => s.text.length))).toBe(118);
  });

  it("the page's measurements: cell px in the siblings' scale ratios (0.62 : 0.90 : 1.0), slot gap 240", () => {
    expect(cell("chick") / cell("rabbit")).toBeCloseTo(0.62, 6);
    expect(cell("crocodile") / cell("rabbit")).toBeCloseTo(0.9, 6);
    expect(metrics.gap).toBe(240);
  });

  // Every statement on every sibling, shown on its own, in stagger (the owner's
  // layout, FR-12): no overflow, text at least 14 px. A failure lists every
  // offender; the minimum and the board cap are not to be changed to pass it.
  it("stagger: every statement fits every sibling's board at >= 14 px, no overflow", () => {
    const lines: string[] = [];
    const over: string[] = [];
    for (const s of bank.statements)
      for (const sib of SIBLINGS) {
        const f = signFits(s.text, cell(sib), measure, "stagger", metrics.gap);
        lines.push(row(s.id, s.text.length, sib, f));
        if (f.overflow || f.px < SIGN_TEXT_MIN_PX) over.push(row(s.id, s.text.length, sib, f));
      }
    console.log(`SIGN-LENGTH stagger (statements ${bank.provenance.commit.slice(0, 7)})\n${lines.join("\n")}`);
    expect(over).toEqual([]);
  });

  // C1 alone (plain: up to 9 x 4 cells, no shape target): measured and pinned,
  // not the statements' layout. The pin is the measurement; a change to it is a
  // change of fact to record in docs/completion/008-sign-length.md.
  it("plain (measured): which statements overflow a plain board, per sibling", () => {
    const lines: string[] = [];
    const over: Record<string, string[]> = { chick: [], crocodile: [], rabbit: [] };
    for (const s of bank.statements)
      for (const sib of SIBLINGS) {
        const f = signFits(s.text, cell(sib), measure, "plain");
        lines.push(row(s.id, s.text.length, sib, f));
        if (f.overflow) over[sib]!.push(s.id);
      }
    console.log(`SIGN-LENGTH plain\n${lines.join("\n")}`);
    expect(over).toMatchSnapshot();
  });

  it("stagger, the three longest together at one shared size (the e2e's signs): no overflow, >= 14 px", () => {
    const ids = ["ST-W-021", "ST-W-011", "ST-W-002"];
    const texts = ids.map((id) => bank.statements.find((s) => s.id === id)!.text);
    const fits = staggerTogether(texts, SIBLINGS.map(cell), measure, metrics.gap);
    console.log(`SIGN-LENGTH together\n${fits.map((f, k) => row(ids[k]!, texts[k]!.length, SIBLINGS[k]!, f)).join("\n")}`);
    for (const f of fits) {
      expect(f.overflow).toBe(false);
      expect(f.px).toBeGreaterThanOrEqual(SIGN_TEXT_MIN_PX);
    }
    expect(new Set(fits.map((f) => f.px)).size).toBe(1);
  });

  // From the start of each statement, the bank's words run on (into the next
  // statements) until the chick's board overflows at 14 px. Overflow at 14 px
  // is the question: a text that fits at a larger size fits at 14.
  it("the chick's capacity for typical text (the bank's own words run together), in characters", () => {
    const source = bank.statements.map((s) => s.text).join(" ");
    const starts: number[] = [];
    let w = 0;
    for (const s of bank.statements) (starts.push(w), (w += s.text.split(/\s+/).filter(Boolean).length));
    const out: Record<string, { min: number; median: number; starts: number }> = {};
    for (const layout of ["stagger", "plain"] as const) out[layout] = longestFitting(source, (t) => fitsAtMinimum(t, cell("chick"), measure, layout, metrics.gap), starts);
    console.log(`SIGN-LENGTH chick capacity ${JSON.stringify(out)}`);
    expect(out.stagger!.min).toBeGreaterThanOrEqual(118);
    // Orchestrator, 2026-12-07: timeout only (was the 5 s default). The search takes 1.6-1.8 s alone and timed out
    // twice in the full suite at load averages of 35-75 with agents running; the expected value is unchanged.
  }, 30_000);
});
