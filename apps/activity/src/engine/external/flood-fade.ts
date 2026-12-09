// Plan 020, unit FD1 (docs/completion/020-FD1.md; plan 020, "Owner's direction on posing claims and Prove me wrong"):
// fading the pushed cards as the student makes matching claims of their own. The owner, verbatim: "Ideally we will
// encourage the student to begin to make claims themselves in ways that obviate the pushes increasingly." The plan's
// reading: "a claim the student writes with the sentence starter names a variable and a direction, so it can be
// matched to a claim on the map without a model, and the push for that claim is suppressed."
//
// THE MATCHER (pure; no DOM, no clock). Its input is the sentence starter a statement was built with (contracts
// ThinkingStarter: ids of flood's starterVocabulary, sims/flooding-model/adapter.ts: a variable, an outcome, a
// direction). Free text is NOT matched (best guess, recorded in the note: it would need a model, and none is
// approved); a statement whose starter was dropped by a hand edit matches nothing.
//
// What a starter matches: the rows of FLOOD_FADE_RELATIONS, which are the claims of the flood claim map whose
// relation (docs/pedagogy/store/authored/claims-flood.json, `relation`) a starter can say exactly. A claim's relation
// gives a row when ALL of these hold (`fadeRelationsOf`, the rule; flood-fade.test.ts derives the table from the authored
// file with it and requires byte-equality, so the table cannot drift from the map):
//  - claimKind "effect", or "condition" whose condition names NO second variable (`condition.variable` null: the
//    condition is read as the starter's own comparison, "If I increase X", everything else held);
//  - exactly one cause, and it is one of the starter's variables;
//  - an outcome the starter can name (FLOOD_FADE_OUTCOMES: the map's `flood-area` is the starter's `flooded-area`;
//    no map claim names the river's stage, so `river-stage` matches nothing);
//  - a direction the starter can name (FLOOD_FADE_DIRECTIONS: increases, decreases, no effect; `depends` and null
//    are not).
// A starter whose variable and outcome are a row's is "same" when the direction is the row's, "opposite" otherwise.
//
// THE HOLDINGS (`heldStarters`): the starters the student holds now, read from the record: for each statement (CL1's
// `claim`, "I think" or "I claim" form alike) its LATEST version, and for each page's single idea (a `think` version
// with no `claim`, written without notebook=1) its latest version on that page; a latest version without a starter
// holds none (a hand edit dropped it).
//
// THE SWITCH: `fade=1` (FADE_PARAM), in flood's defaults profile since plan 020 unit AP2 (was: in no defaults
// profile). Read by features/engine.ts mountFloodSituations only; the scheduler's rule is flood-scheduler.ts option `fade`.
import type { EvidenceEntry, ThinkingStarter } from "@hazbot/contracts";

export const FADE_PARAM = "fade";
export const fadeOn = (search: string): boolean => new URLSearchParams(search).get(FADE_PARAM) === "1";

// One claim the starter can say: the starter's ids.
export interface FadeRelation {
  readonly claim: string;
  readonly variable: string;
  readonly outcome: string;
  readonly direction: string;
}

export type FadeMatchKind = "same" | "opposite";
export interface FadeMatch {
  readonly claim: string;
  readonly kind: FadeMatchKind;
}

// The map's outcome ids and directions, in the starter's ids.
export const FLOOD_FADE_OUTCOMES: Readonly<Record<string, string>> = { "flood-area": "flooded-area" };
export const FLOOD_FADE_DIRECTIONS: Readonly<Record<string, string>> = { increases: "increase", decreases: "decrease", "no effect": "stay-the-same" };
// flood's starterVocabulary variables (sims/flooding-model/adapter.ts; flood-fade.test.ts checks they are the adapter's).
export const FLOOD_FADE_VARIABLES: readonly string[] = ["rain-amount", "storm-length", "starting-water-level", "levees", "time-period"];

// The authored claim record, as far as the rule reads it.
interface AuthoredClaim {
  readonly id: string;
  readonly claimKind: string;
  readonly relation: { readonly causes: readonly string[]; readonly outcome: string | null; readonly direction: string | null; readonly condition: { readonly variable: string | null } | null };
}

// The rule: the rows of the authored claims file (claims-flood.json `claims`), in its order.
export function fadeRelationsOf(claims: readonly AuthoredClaim[]): FadeRelation[] {
  const out: FadeRelation[] = [];
  for (const c of claims) {
    const r = c.relation;
    const kindOk = c.claimKind === "effect" || (c.claimKind === "condition" && r.condition !== null && r.condition.variable === null);
    if (!kindOk || r.causes.length !== 1 || !FLOOD_FADE_VARIABLES.includes(r.causes[0]!)) continue;
    const outcome = r.outcome === null ? undefined : FLOOD_FADE_OUTCOMES[r.outcome];
    const direction = r.direction === null ? undefined : FLOOD_FADE_DIRECTIONS[r.direction];
    if (outcome === undefined || direction === undefined) continue;
    out.push({ claim: c.id, variable: r.causes[0]!, outcome, direction });
  }
  return out;
}

// The table, as `fadeRelationsOf` gives it on docs/pedagogy/store/authored/claims-flood.json (flood-fade.test.ts).
export const FLOOD_FADE_RELATIONS: readonly FadeRelation[] = [
  { claim: "ST-F-010", variable: "starting-water-level", outcome: "flooded-area", direction: "stay-the-same" },
  { claim: "ST-F-011", variable: "starting-water-level", outcome: "flooded-area", direction: "increase" },
  { claim: "ST-F-014", variable: "time-period", outcome: "flooded-area", direction: "increase" },
  { claim: "ST-F-015", variable: "time-period", outcome: "flooded-area", direction: "stay-the-same" },
  // Plan 020 unit CG2 (2026-12-09): ST-F-016 became an effect record (the owner's decisions review, CG-04), so the
  // rule now derives it. Named addition; the table had six rows before.
  { claim: "ST-F-016", variable: "time-period", outcome: "flooded-area", direction: "stay-the-same" },
  { claim: "ST-F-026", variable: "rain-amount", outcome: "flooded-area", direction: "increase" },
  { claim: "ST-F-027", variable: "time-period", outcome: "flooded-area", direction: "increase" },
];

// The claims a starter matches, in the table's order.
export function matchStarter(s: ThinkingStarter, relations: readonly FadeRelation[] = FLOOD_FADE_RELATIONS): FadeMatch[] {
  return relations.filter((r) => r.variable === s.variable && r.outcome === s.outcome).map((r) => ({ claim: r.claim, kind: r.direction === s.direction ? "same" : "opposite" }));
}

// The claims a starter says what they say (the "same" matches): what the scheduler's rule suppresses.
export function floodFadeCovers(s: ThinkingStarter): string[] {
  return matchStarter(s).flatMap((m) => (m.kind === "same" ? [m.claim] : []));
}

// The key a `think` version is held under: its statement, or the page's single idea.
export function heldKey(e: EvidenceEntry): string | null {
  if (e.kind !== "thinking" || e.box !== "think") return null;
  return e.claim !== undefined ? `claim:${e.claim}` : `idea:${e.rung ?? ""}`;
}

// The starters the student holds now (see the header), in the order their keys first appeared.
export function heldStarters(entries: readonly EvidenceEntry[]): ThinkingStarter[] {
  const latest = new Map<string, ThinkingStarter | null>();
  for (const e of entries) {
    const k = heldKey(e);
    if (k === null || e.kind !== "thinking") continue;
    latest.set(k, e.starter ?? null);
  }
  return [...latest.values()].filter((s): s is ThinkingStarter => s !== null);
}

// The claims the student's own claims cover now.
export function coveredClaims(entries: readonly EvidenceEntry[], covers: (s: ThinkingStarter) => readonly string[] = floodFadeCovers): Set<string> {
  return new Set(heldStarters(entries).flatMap((s) => covers(s)));
}
