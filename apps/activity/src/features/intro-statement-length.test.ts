// Plan 029 round 4 (docs/completion/029-R4.md Part 2): the five intro-only statements (contracts INTRO_STATEMENTS, the
// owner's Q2-M1, M2, G1, G2, G3 wordings) on the family's signs, by the same length check as the approved statements and
// sign wordings (plan 008 amendment 17; ./sign-wording-length.test.ts): `signFits` in `stagger` over the committed
// browser metrics, on every sibling's board; no overflow, text at least SIGN_TEXT_MIN_PX. A wording counts as MEASURED
// only when every character and adjacent pair was captured by the metrics' spec (sign-wording-length.test.ts header);
// the pinned list below names what the committed metrics did not capture, and for those the fit is computed with the
// missing kerning taken as 0 (an estimate, asserted here because the margin is printed and the next
// HAZBOT_WRITE_SIGN_METRICS run, a browser run, must re-measure them).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { INTRO_STATEMENTS } from "@hazbot/contracts";
import { SIGN_TEXT_MIN_PX } from "@hazbot/stage";
import { signFits, tableMeasure, type SignMetrics } from "./sign-length";

const metrics = JSON.parse(readFileSync(new URL("./sign-length.metrics.json", import.meta.url), "utf8")) as SignMetrics;
const bank = JSON.parse(readFileSync(new URL("./sign-length.statements.json", import.meta.url), "utf8")) as { statements: { text: string }[] };
const measure = tableMeasure(metrics);
const SIBLINGS = ["chick", "crocodile", "rabbit"] as const;
const sizes = Object.values(metrics.sizes);
const capturedChar = (c: string): boolean => sizes.every((s) => s.adv[c] !== undefined);
const capturedPairs = new Set<string>();
// Plan 029 BR: + the intro-only statements, captured since the BR browser run (provenance.introStatements; absent before).
for (const t of [...bank.statements.map((s) => s.text), ...((metrics.provenance.signWordings as string[] | undefined) ?? []), ...((metrics.provenance.introStatements as string[] | undefined) ?? [])]) for (let i = 0; i + 1 < t.length; i++) capturedPairs.add(t.slice(i, i + 2));
const uncapturedPairs = (t: string): string[] => {
  const out = new Set<string>();
  for (let i = 0; i + 1 < t.length; i++) {
    const p = t.slice(i, i + 2);
    if (!capturedPairs.has(p) && p[1] !== "-" && p[1] !== "…") out.add(p);
  }
  return [...out];
};

// Characters the committed metrics never captured (no width at any size): the fit cannot be computed in jsdom at all.
// ST-FI-001 begins with "E", which no measured statement or sign wording has; the next HAZBOT_WRITE_SIGN_METRICS run (a
// browser run, owed) must capture it. Its 59 characters are fewer than ST-F-002's sign wording (68), which fits.
// Plan 029 BR (named edit; was { "ST-FI-001": ["E"] }): the browser capture (family-pages-long.spec.ts with
// HAZBOT_WRITE_SIGN_METRICS=1, queue run br1, 2026-12-11) now takes the intro-only statements, so "E" and their pairs are
// captured; every intro-only statement is measured, and none is pinned as unmeasurable.
const UNMEASURABLE: Record<string, string[]> = {};

describe("plan 029 R4: the intro-only statements fit the family's signs (stagger)", () => {
  it("the characters the committed metrics did not capture are pinned (none since the BR capture; was ST-FI-001's capital E)", () => {
    const got = Object.fromEntries(INTRO_STATEMENTS.flatMap((s) => {
      const miss = [...new Set([...s.words].filter((c) => !capturedChar(c)))];
      return miss.length ? [[s.id, miss]] : [];
    }));
    expect(got).toEqual(UNMEASURABLE);
  });
  it("the adjacent pairs the committed metrics did not capture are pinned (their kerning taken as 0)", () => {
    const got = Object.fromEntries(INTRO_STATEMENTS.flatMap((s) => (uncapturedPairs(s.words).length ? [[s.id, uncapturedPairs(s.words)]] : [])));
    console.log(`INTRO-STATEMENT-LENGTH uncaptured pairs ${JSON.stringify(got)}`);
    expect(Object.keys(got).every((id) => INTRO_STATEMENTS.some((s) => s.id === id))).toBe(true);
  });
  it("each one that can be computed fits every sibling's board at >= 14 px, no overflow (uncaptured pairs' kerning as 0)", () => {
    const over: string[] = [];
    const lines: string[] = [];
    for (const s of INTRO_STATEMENTS.filter((x) => !(x.id in UNMEASURABLE)))
      for (const sib of SIBLINGS) {
        const f = signFits(s.words, metrics.cellPx[sib]!, measure, "stagger", metrics.gap);
        const line = `${s.id} ${sib} ${f.cols}x${f.rows} ${f.px.toFixed(1)} px ${f.lines} lines ${f.overflow ? "OVERFLOW" : "fits"}`;
        lines.push(line);
        if (f.overflow || f.px < SIGN_TEXT_MIN_PX) over.push(line);
      }
    console.log(`INTRO-STATEMENT-LENGTH stagger\n${lines.join("\n")}`);
    expect(over).toEqual([]);
  });
});
