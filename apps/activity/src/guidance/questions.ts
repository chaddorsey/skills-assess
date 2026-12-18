// Plan 033, unit Q1 (docs/completion/033-Q1.md): the questions the owl may ask, and when.
//
// The questions are the catalog's `probes.drafts` (docs/pedagogy/guidance/probes.json): a small allowlist copied from
// the reviewer library's wording, each bound to one page, one boundary and the evidence it needs. The library itself
// is not in the application. EVERY one is a DRAFT (no wording review): `questionFor` gives one only to a caller that
// says drafts are allowed, which only the reviewer build does.
//
// A question is the local selector's LAST resort, not a rival of the practice rules: it is considered only when no
// rule found anything to do at this boundary (selection.ts), so a wordless cue always comes before words. It is asked
// at most once in a visit (`asked`: the questions this visit's journal has already decided on and not withdrawn), and
// only when everything it `needs` can be read in the record. Pure: no clock, no journal, no learner's words.
import { GUIDANCE_CATALOG } from "./catalog";
import type { Investigation } from "./read";

export interface OwlQuestion {
  readonly id: string;
  readonly library: string;
  readonly sim: string;
  readonly page: string;
  readonly boundary: string;
  readonly needs: readonly string[];
  readonly text: string;
  readonly picture: string | null;
  readonly review: string;
  // The tutoring act this question is INTENDED to enact (an NTO code of the catalog), the Concord heading it falls
  // under, and whether that coding is reviewed. Descriptive only: nothing chooses a question because of its code.
  readonly nto?: string | null;
  readonly heading?: string;
  readonly ntoReview?: string;
}

export const DRAFT_QUESTIONS: readonly OwlQuestion[] = GUIDANCE_CATALOG.probes.drafts;
export const questionById = (id: string): OwlQuestion | null => DRAFT_QUESTIONS.find((q) => q.id === id) ?? null;

// The move and the realization of a question, as codes (a decision code's tail is lowercase letters, digits and `-`).
export const ASK_OWL_PREFIX = "ask-owl-";
export const askOwlMove = (questionId: string): string => `${ASK_OWL_PREFIX}${questionId}`;
export const questionOfMove = (move: string): OwlQuestion | null => (move.startsWith(ASK_OWL_PREFIX) ? questionById(move.slice(ASK_OWL_PREFIX.length)) : null);

// Whether one need holds on this reading. An unknown need never holds (the catalog build refuses unknown codes).
export function needHolds(need: string, inv: Investigation, asked: readonly string[]): boolean {
  const done = inv.runs.filter((r) => r.complete);
  const last = done.at(-1) ?? null;
  switch (need) {
    case "focal-contrast":
      // The latest completed run contrasts the factor the student is studying, and nothing about it is unknown.
      return last !== null && last.zones !== null && inv.goal.status === "confirmed" && inv.goal.focal !== null && last.zones.changed.includes(inv.goal.focal) && !last.zones.unknown.includes(inv.goal.focal);
    case "graph-inspected":
      return inv.graph.studentInspected;
    case "claim-committed":
      return inv.claims.some((c) => c.committed && !c.removed);
    case "story-frame":
      return (inv.story?.frames.length ?? 0) > 0;
    case "runs-2":
      return done.length >= 2;
    // Unit M1 (the family's moves): at least one completed run; no claim committed yet.
    case "runs-1":
      return done.length >= 1;
    case "no-claim":
      return inv.capabilities.claims && !inv.claims.some((c) => c.committed && !c.removed);
    default:
      return need.startsWith("asked:") ? asked.includes(need.slice(6)) : false;
  }
}

// What a question still lacks here, by code (empty: it may be asked).
export const missingNeeds = (q: OwlQuestion, inv: Investigation, asked: readonly string[]): string[] => q.needs.filter((n) => !needHolds(n, inv, asked));

/**
 * The one question for this boundary, or null. `drafts`: whether draft questions may be asked (the reviewer build);
 * without it nothing is ever returned, since no question is reviewed yet. The first in the catalog's order whose
 * page, boundary and needs all hold and which this visit has not already asked.
 */
export function questionFor(inv: Investigation, asked: readonly string[], drafts: boolean): OwlQuestion | null {
  if (!drafts || inv.capabilities.owl !== true) return null;
  for (const q of DRAFT_QUESTIONS) {
    if (q.review !== "draft" && q.review !== "reviewed") continue;
    if (q.sim !== inv.sim || q.page !== inv.page || q.boundary !== inv.boundary.kind) continue;
    if (asked.includes(q.id)) continue;
    if (missingNeeds(q, inv, asked).length > 0) continue;
    return q;
  }
  return null;
}
