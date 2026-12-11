// Plan 023 (docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md), unit EC6: every Evolution
// Readiness statement and sign wording on the family's signs, in the "stagger" layout, without a browser.
//
// The check is plan 008's own (../../features/sign-length.ts `signFits`, the functions features/family.ts lays a board
// out with), measured with the browser's captured canvas widths (../../features/sign-length.metrics.json, through
// `tableMeasure`), on each sibling's board (chick, crocodile, rabbit) at the page's slot gap. A fit is: no overflow,
// text at least 14 px. Neither file is edited here, and ../../features/sign-length.test.ts passes unedited.
//
// What a sign reads for a statement is its sign wording where the curriculum has one (contracts EVO_SIGN_WORDINGS,
// generated from docs/pedagogy/store/authored/triads-evo.json), else its card wording.
//
// Why five statements have a sign wording: `tableMeasure` throws on a character whose width was not captured (so a new
// statement cannot be measured as zero-width by mistake), and the captured capitals are those of wildfire's statements
// (A C D F H I K M N O P R S T W Y). Five card wordings begin with a capital that was not captured (G, E, L, B), so the
// check can report no fit for them; each has a sign wording that says the same in captured characters. The last test
// pins that list: when the metrics are captured again with those capitals, it fails and the five sign wordings can go.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EVO_PROPOSED_STATEMENTS, EVO_SIGN_WORDINGS, EVO_TRIADS } from "@hazbot/contracts";
import { SIGN_TEXT_MIN_PX } from "@hazbot/stage";
import { signFits, tableMeasure, type SignFit, type SignMetrics } from "../../features/sign-length";
import { ER_DRAFT_MEMBERS, erCurriculum } from "./index";

const metrics = JSON.parse(readFileSync(new URL("../../features/sign-length.metrics.json", import.meta.url), "utf8")) as SignMetrics;
const measure = tableMeasure(metrics);
const SIBLINGS = ["chick", "crocodile", "rabbit"] as const;
const authored = JSON.parse(readFileSync(new URL("../../../../../docs/pedagogy/store/authored/triads-evo.json", import.meta.url), "utf8")) as {
  status: string;
  proposals: { id: string; words: string; approved: boolean }[];
  signWordings: { id: string; for: string; words: string; approved: boolean }[];
  triads: { id: string; approved: boolean }[];
};

// One text on every sibling's board: the fits, or the reason the check could not measure it.
function onEveryBoard(text: string): { fits: SignFit[]; error: string | null } {
  try {
    return { fits: SIBLINGS.map((s) => signFits(text, metrics.cellPx[s]!, measure, "stagger", metrics.gap)), error: null };
  } catch (e) {
    return { fits: [], error: (e as Error).message };
  }
}
const problems = (id: string, text: string): string[] => {
  const r = onEveryBoard(text);
  if (r.error) return [`${id}: not measured (${r.error})`];
  return r.fits.flatMap((f, i) => (f.overflow || f.px < SIGN_TEXT_MIN_PX ? [`${id} on ${SIBLINGS[i]}: ${f.cols}x${f.rows} at ${f.px} px, ${f.overflow ? "OVERFLOW" : "under 14 px"}`] : []));
};
const words = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;
const FIRST_PERSON = /\b(I|[Mm][Ee]|[Mm][Yy]|[Ww][Ee]|[Oo][Uu][Rr]|[Uu][Ss])\b/; // scripts/pedagogy-triads.mjs firstPersonIn

describe("plan 023 EC6: Evolution Readiness statements and sign wordings on the family's signs (stagger)", () => {
  // Plan 028, unit AP (named edit; was 49): + ST-E-051, PROP-E-R1 entered (the owner's DEC-prop-e-r1 yes).
  it("the bank: 50 statements; the sign wordings are the authored file's, each for a statement of the table", () => {
    expect(EVO_PROPOSED_STATEMENTS).toHaveLength(50);
    const ids = new Set<string>(EVO_PROPOSED_STATEMENTS.map((s) => s.id));
    expect(Object.keys(EVO_SIGN_WORDINGS).every((id) => ids.has(id))).toBe(true);
    // Plan 028, unit AP (named edit; was every authored sign wording): only the owner-approved ones are in the table;
    // SW-E-036 restates ST-E-036's old wording (the owner edited the statement) and stays proposed.
    expect(EVO_SIGN_WORDINGS).toEqual(Object.fromEntries(authored.signWordings.filter((w) => w.approved).map((w) => [w.for, w.words])));
  });

  it("what a sign reads for each of the 50 statements (its sign wording, else its card wording) fits every sibling's board", () => {
    const bad = EVO_PROPOSED_STATEMENTS.flatMap((s) => problems(s.id, EVO_SIGN_WORDINGS[s.id] ?? s.words));
    expect(bad).toEqual([]);
  });

  it("every sign wording fits every sibling's board, and so does every proposal's wording", () => {
    expect(authored.signWordings.length).toBeGreaterThan(0);
    expect(authored.signWordings.flatMap((w) => problems(w.id, w.words))).toEqual([]);
    expect(authored.proposals.flatMap((p) => problems(p.id, p.words))).toEqual([]);
  });

  // Plan 028, unit AP (named edit; was 44): ST-E-036 has no sign wording now, and its edited card wording ("In this
  // model, …") begins with a capital the metrics hold, so it is measured and fits: 45.
  // Plan 028, unit AP: and ST-E-051 (no sign wording): 46.
  it("every card wording without a sign wording fits as it is: 46 statements", () => {
    const plain = EVO_PROPOSED_STATEMENTS.filter((s) => !(s.id in EVO_SIGN_WORDINGS));
    expect(plain).toHaveLength(46);
    expect(plain.flatMap((s) => problems(s.id, s.words))).toEqual([]);
  });

  it("sign wordings and proposals: no first person, at most 25 words and 118 characters, never the card wording", () => {
    const card = new Map<string, string>(EVO_PROPOSED_STATEMENTS.map((s) => [s.id, s.words]));
    for (const w of [...authored.signWordings, ...authored.proposals]) {
      expect(FIRST_PERSON.test(w.words), w.id).toBe(false);
      expect(words(w.words), w.id).toBeLessThanOrEqual(25);
      expect(w.words.length, w.id).toBeLessThanOrEqual(118);
    }
    for (const w of authored.signWordings) expect(w.words, w.id).not.toBe(card.get(w.for));
  });

  // Plan 028, unit AP (named edit; was "as drafts ... nothing approved": both members in drafts, every item approved
  // false): every triad, four sign wordings and the proposal PROP-E-R1 are approved by the owner, and `triads` and
  // `statements` are out of drafts; SW-E-036 is the one item still proposed.
  // Plan 028, unit AP2 (named edit; was "only SW-E-036 still proposed", ["SW-E-036"]): the owner rejected SW-E-036 in
  // round 2 (row AP-SW-E-036), so it is withdrawn (triads-evo.json `withdrawnSignWordings`) and every item left is approved.
  it("the curriculum reads them, approved: triads and statements.signWordings; SW-E-036 withdrawn by the owner", () => {
    expect(erCurriculum.triads).toBe(EVO_TRIADS);
    expect(erCurriculum.statements!.signWordings).toBe(EVO_SIGN_WORDINGS);
    expect(ER_DRAFT_MEMBERS).not.toContain("triads");
    expect(ER_DRAFT_MEMBERS).not.toContain("statements");
    expect(authored.status).toBe("PROPOSED");
    expect([...authored.triads, ...authored.signWordings, ...authored.proposals].filter((x) => x.approved !== true).map((x) => x.id)).toEqual([]);
    expect(authored.signWordings.map((w) => w.id)).toEqual(["SW-E-030", "SW-E-035", "SW-E-039", "SW-E-043"]);
  });

  it("each triad of the table: three signs, one target, a rival, a companion; a statement sign is in the table", () => {
    const ids = new Set<string>(EVO_PROPOSED_STATEMENTS.map((s) => s.id));
    expect(EVO_TRIADS.map((t) => t.id)).toEqual(authored.triads.map((t) => t.id));
    for (const t of EVO_TRIADS) {
      expect(t.signs, t.id).toHaveLength(3);
      expect(t.signs.filter((s) => s.stance === "target").map((s) => s.ref), t.id).toEqual([t.target]);
      expect(t.signs.some((s) => s.stance === "against"), t.id).toBe(true);
      for (const s of t.signs) {
        expect(["target", "against", "beside", "untestable"], t.id).toContain(s.stance);
        expect(ids.has(s.ref), `${t.id} ${s.ref}`).toBe(!s.proposed);
      }
      expect(t.retired, t.id).toBe(false);
    }
  });

  // The reason for the five sign wordings (see the header). A pin of a measurement: if it fails because the metrics now
  // hold these capitals, the card wordings can be measured and the sign wordings may be withdrawn (plan 023, BG of EC6).
  // Plan 028, unit AP (named edit; was five, with ST-E-036 "Each rabbit eats …"): ST-E-036's edited wording begins
  // "In this model", which the metrics measure; the four left each have an approved sign wording.
  it("the card wordings the check cannot measure are exactly the four with a sign wording (no captured width for G, L, B)", () => {
    const unmeasured = EVO_PROPOSED_STATEMENTS.filter((s) => onEveryBoard(s.words).error !== null).map((s) => `${s.id} ${onEveryBoard(s.words).error!.replace(/ at [\d.]+ px$/, "")}`);
    expect(unmeasured).toEqual([
      'ST-E-030 sign-length metrics: no width for "G"',
      'ST-E-035 sign-length metrics: no width for "G"',
      'ST-E-039 sign-length metrics: no width for "L"',
      'ST-E-043 sign-length metrics: no width for "B"',
    ]);
    expect(Object.keys(EVO_SIGN_WORDINGS)).toEqual(["ST-E-030", "ST-E-035", "ST-E-039", "ST-E-043"]);
  });
});
