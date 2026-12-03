// Plan 012 G13c: the approved sign wordings (packages/contracts/src/statements/sign-wordings.ts) on the
// family's signs, by the same length check as the approved statements (plan 008 amendment 17,
// sign-length.test.ts): `signFits` in `stagger` (the only layout a statement sign is shown in,
// amendment 18) over the committed browser metrics (sign-length.metrics.json), on every sibling's
// board, shown on its own; no overflow, text at least 14 px.
//
// MEASURED or UNMEASURED. The metrics hold the browser's width of every character of the statement
// snapshot (sign-length.statements.json) and the kerning of every adjacent pair in it
// (e2e/family-pages-long.spec.ts, HAZBOT_WRITE_SIGN_METRICS=1: "Pairs: every adjacent pair in the
// bank, and every character before a hyphen or an ellipsis"). A pair that was not captured has no
// entry, and `tableMeasure` then takes its kerning as 0: right only by luck. So a sign wording counts
// as measured only when every one of its characters and adjacent pairs was captured; then the check
// is as faithful as it is for the statements. Otherwise it is UNMEASURED: its fit is not asserted
// (where its characters allow, the check is run with the missing kerning taken as 0 and printed as an
// estimate, nothing more). The measuring spec now captures the sign wordings' characters and pairs
// too, so the next HAZBOT_WRITE_SIGN_METRICS run measures them all; the pinned list below must then
// be emptied and each wording's fit asserted.
//
// What the poser does with an unmeasured wording: it shows it, as it shows any statement today (the
// poser has no fit check; plan 008's stage lays the board out and refuses nothing for length), the
// same as for the two unmeasured statements ST-W-049 and ST-W-050. See docs/completion/012-G13c.md.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FLOOD_SIGN_WORDINGS, WILDFIRE_SIGN_WORDINGS } from "@hazbot/contracts";
import { SIGN_TEXT_MIN_PX } from "@hazbot/stage";
import { signFits, tableMeasure, type SignFit, type SignMetrics } from "./sign-length";

const metrics = JSON.parse(readFileSync(new URL("./sign-length.metrics.json", import.meta.url), "utf8")) as SignMetrics;
const bank = JSON.parse(readFileSync(new URL("./sign-length.statements.json", import.meta.url), "utf8")) as { statements: { text: string }[] };
const measure = tableMeasure(metrics);
const SIBLINGS = ["chick", "crocodile", "rabbit"] as const;
const WORDINGS: Record<string, string> = { ...WILDFIRE_SIGN_WORDINGS, ...FLOOD_SIGN_WORDINGS };

// What the metrics capture: characters (at every size) and pairs (the bank's adjacent pairs, and any
// character before a hyphen or an ellipsis), exactly as the measuring spec chooses them.
const sizes = Object.values(metrics.sizes);
const capturedChar = (c: string): boolean => sizes.every((s) => s.adv[c] !== undefined);
const capturedPairs = new Set<string>();
// The spec records the sign wordings it captured with the bank in `provenance.signWordings` (none in the committed metrics).
const capturedTexts = [...bank.statements.map((s) => s.text), ...((metrics.provenance.signWordings as string[] | undefined) ?? [])];
for (const t of capturedTexts) for (let i = 0; i + 1 < t.length; i++) capturedPairs.add(t.slice(i, i + 2));
const uncaptured = (t: string): string[] => {
  const out = new Set<string>();
  for (const c of t) if (!capturedChar(c)) out.add(c);
  for (let i = 0; i + 1 < t.length; i++) {
    const p = t.slice(i, i + 2);
    if (!capturedPairs.has(p) && p[1] !== "-" && p[1] !== "…") out.add(p);
  }
  return [...out];
};

const row = (id: string, chars: number, s: string, f: SignFit) =>
  `${id.padEnd(9)} ${String(chars).padStart(3)}  ${s.padEnd(9)} ${f.layout.padEnd(7)} ${`${f.cols}x${f.rows}`.padEnd(5)} ${f.px.toFixed(1).padStart(4)} px ${String(f.lines).padStart(2)} lines  ${`${f.boardPx.w}x${f.boardPx.h}`.padEnd(13)} ${f.overflow ? "OVERFLOW" : "fits"}`;

// Plan 012 G13d: nineteen wordings (eleven, then the owner's eight); fourteen unmeasured, five measured.
// Pinned: the sign wordings the committed metrics cannot measure, each with what was not captured.
const UNMEASURED: Record<string, string[]> = {
  "ST-W-002": ["yo", "u "],
  "ST-W-004": ["An"],
  "ST-W-005": ["yo", "u "],
  "ST-W-009": ["yo", "u "],
  "ST-W-030": ["yo", "u "],
  "ST-W-040": ["yo", "u "],
  "ST-W-043": ["Y", "Yo", "u ", "yo"],
  "ST-X-001": ["Y", "Yo", "u "],
  "ST-F-002": ["d;"],
  "ST-F-007": ["yo", "u "],
  "ST-F-018": ["Y", "Yo", "u ", "yo", "xp"],
  "ST-F-024": ["yo", "u "],
  "ST-F-025": ["Y", "Yo", "u "],
  "ST-F-029": ["xt"],
};

describe("plan 012 G13c: approved sign wordings on the family's signs (plan 008 amendment 17's check)", () => {
  it("nineteen sign wordings; the ones the committed metrics cannot measure are pinned (unmeasured)", () => {
    expect(Object.keys(WORDINGS)).toHaveLength(19);
    const got = Object.fromEntries(Object.entries(WORDINGS).flatMap(([id, t]) => (uncaptured(t).length ? [[id, uncaptured(t)]] : [])));
    expect(got).toEqual(UNMEASURED);
  });

  it("stagger: every MEASURED sign wording fits every sibling's board at >= 14 px, no overflow", () => {
    const measured = Object.entries(WORDINGS).filter(([id]) => !(id in UNMEASURED));
    expect(measured.map(([id]) => id)).toEqual(["ST-W-003", "ST-W-010", "ST-W-041", "ST-W-042", "ST-F-021"]);
    const lines: string[] = [];
    const over: string[] = [];
    for (const [id, text] of measured)
      for (const sib of SIBLINGS) {
        const f = signFits(text, metrics.cellPx[sib]!, measure, "stagger", metrics.gap);
        lines.push(row(id, text.length, sib, f));
        if (f.overflow || f.px < SIGN_TEXT_MIN_PX) over.push(row(id, text.length, sib, f));
      }
    console.log(`SIGN-WORDING-LENGTH stagger, measured\n${lines.join("\n")}`);
    expect(over).toEqual([]);
  });

  it("unmeasured: an estimate only (missing kerning taken as 0; a character never captured cannot be measured), not asserted", () => {
    const lines: string[] = [];
    for (const id of Object.keys(UNMEASURED)) {
      const text = WORDINGS[id]!;
      if ([...text].some((c) => !capturedChar(c))) {
        lines.push(`${id.padEnd(9)} ${String(text.length).padStart(3)}  (cannot be estimated: ${[...new Set([...text].filter((c) => !capturedChar(c)))].join("")} not captured)`);
        continue;
      }
      for (const sib of SIBLINGS) lines.push(`${row(id, text.length, sib, signFits(text, metrics.cellPx[sib]!, measure, "stagger", metrics.gap))}  (estimate)`);
    }
    console.log(`SIGN-WORDING-LENGTH stagger, unmeasured (estimates)\n${lines.join("\n")}`);
    expect(lines.length).toBeGreaterThan(0);
  });
});
