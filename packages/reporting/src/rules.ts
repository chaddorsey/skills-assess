// Weighing (plan 010, unit C5): a rule set as data, and the pure function that
// applies it to a learner's evidence items, per activity and per simulation.
//
// A rule is about one critical thinking indicator and one level. It says which
// evidence items count (descriptors, and where needed the claim kind and the
// "bears on it" flag of the statement the item was offered for), how many
// DISTINCT pieces of that evidence are needed (never raw items: all pairs of a
// page's runs are items, so item counts grow with the square of the runs), and,
// only where the cited rubric cell's own words make support part of the level
// ("with coaching", "with support", "Independently"), which assistance states
// count. Every rule cites the rubric cells it implements (part and level) and
// gives a one-line reason a teacher could read.
//
// Applying a rule set:
//  - a rating rests on the learner's BEST evidence: the highest level any rule
//    supports. Rules only count items, so adding an item never lowers a rating;
//  - design rule 3 (the level cues) is enforced on every rule set read: a rule
//    at Integrating needs relationship evidence (the same change under two
//    circumstances, or a cited set of runs bearing on a condition, interaction
//    or whole claim); a rule at Extending needs the whole brought together;
//  - the rule set's assistance ceiling, when it has one (version 1 does;
//    version 2, after the owner's review, does not): an item produced under
//    one of its states counts only toward rules at or below its level;
//  - `no-opportunity` comes from the activity's offer alone (opportunity.ts);
//    `not-enough-evidence` when there was opportunity and no rule is met;
//  - the systems profile gets no level: per entry, the items, the number of
//    distinct pieces and the opportunity, in a shape that cannot hold a level.

import { ASSISTANCE_STATES, CRITICAL_THINKING_RUBRIC, type AssistanceState, type CtIndicatorId, type CtLevel, type CtPartId } from "@hazbot/contracts";
import { descriptorById } from "./descriptors";
import {
  CLAIM_KINDS,
  CRITICAL_THINKING,
  FRAMEWORKS,
  indicatorKey,
  type ClaimKind,
  type IndicatorIdOf,
  type UnlevelledFrameworkId,
} from "./frameworks";
import { itemInScope, itemProblem, scopeKey, type EvidenceItem, type Scope } from "./items";
import { hasOpportunity, type ActivityOffer } from "./opportunity";
import { readRuleSet, ruleSetRef, type Rating, type RuleSet } from "./ratings";
import { activityKey, type ActivityRef, type LearnerRef, type SimKey } from "./refs";

// ---- The shape of a rule ------------------------------------------------------

// One cell of the progression: a part (for example "4.1A") at a level.
export interface CellRef {
  readonly part: CtPartId;
  readonly level: CtLevel;
}

// Which items count. An item matches when its descriptor is listed and, when
// given, its statement's claim kind is listed and its "bears on it" flag is true.
export interface EvidenceMatch {
  readonly descriptors: readonly string[];
  readonly claimKinds?: readonly ClaimKind[];
  readonly bearsOnClaim?: true;
}

// How distinct pieces of evidence are told apart:
//  - "content": what the item says: its descriptor, its facets (for example the
//    settings that differ) and its statement. Two pairs differing in the same
//    setting are one piece;
//  - "entries": the record entries it rests on;
//  - "statement": the statement it was offered for (items with none add nothing);
//  - "facet:<name>": each value of that facet is a piece (for example
//    "facet:differsIn": distinct settings varied).
export type DistinctBy = "content" | "entries" | "statement" | `facet:${string}`;

// Only where a cell's own words make support part of the level: the states
// that count, and the cell and words that say so.
export interface AssistanceCondition {
  readonly states: readonly AssistanceState[];
  readonly basis: CellRef & { readonly words: string };
}

export interface CtRule {
  readonly id: string;
  readonly indicator: CtIndicatorId;
  readonly level: CtLevel;
  // The rubric cells this rule implements: same indicator, same level.
  readonly cells: readonly CellRef[];
  // Any of these.
  readonly evidence: readonly EvidenceMatch[];
  // How many distinct pieces are needed; 1 unless the progression gives a number.
  readonly atLeast: number;
  readonly distinct: DistinctBy;
  readonly assistance?: AssistanceCondition;
  // One line a teacher could read.
  readonly reason: string;
}

// Items produced under these states count only toward rules at or below `level`.
export interface AssistanceCeiling {
  readonly states: readonly AssistanceState[];
  readonly level: CtLevel;
  readonly reason: string;
}

// Levels of an indicator no rule covers, and why.
export interface NotRuled {
  readonly indicator: CtIndicatorId;
  readonly levels: readonly CtLevel[];
  readonly reason: string;
}

export interface NoRatingRule {
  readonly id: string;
  readonly reason: string;
}

// Who reviewed a rule set, when, and where the answers are kept.
export interface RuleSetReview {
  readonly by: string;
  readonly on: string;
  readonly answers: string;
}

// Plan 020, unit RS3: rules of a set the owner approved, when the set as a whole
// carries a lower status (a rule set has one `status`; version 3 keeps rule set
// 2's "reviewed" and adds rules the owner approved). `answer` is the owner's
// answer, verbatim; `answers` says where it is kept; `rules` names the rules it
// approves, each a rule of the set.
export interface RuleSetApproval {
  readonly by: string;
  readonly on: string;
  readonly answer: string;
  readonly answers: string;
  readonly rules: readonly string[];
}

export interface CtRuleSet extends RuleSet<CtRule> {
  readonly status: "draft" | "reviewed" | "approved";
  readonly framework: "critical-thinking";
  // Optional: version 2 has none (the owner's review, Q-ceiling).
  readonly assistanceCeiling?: AssistanceCeiling;
  readonly reviewed?: RuleSetReview;
  // Optional: version 3 has one (plan 020, RS3).
  readonly approved?: RuleSetApproval;
  // The version that replaces this one, when there is one.
  readonly supersededBy?: { readonly id: string; readonly version: number };
  readonly noRating: { readonly "no-opportunity": NoRatingRule; readonly "not-enough-evidence": NoRatingRule };
  readonly notRuled: readonly NotRuled[];
}

// The progression's words that make support part of a level (1.1A Exploring
// "with coaching"; 4.1A Exploring "with support", Analyzing "Independently").
// An assistance condition must cite a cell holding one of them.
export const SUPPORT_WORDS = ["with coaching", "with support", "Independently", "independently"] as const;

// Design rule 3's relationship evidence.
export const RELATIONSHIP_DESCRIPTORS = ["tried-same-change-under-two-circumstances"] as const;
export const RELATIONSHIP_CLAIM_KINDS = ["condition", "interaction", "whole"] as const satisfies readonly ClaimKind[];
export const WHOLE_CLAIM_KINDS = ["whole"] as const satisfies readonly ClaimKind[];

const LEVELS: readonly CtLevel[] = CRITICAL_THINKING.levels;
export const levelRank = (l: CtLevel): number => LEVELS.indexOf(l);

export function rubricCell(c: { part: string; level: string }): { text: string } | undefined {
  return CRITICAL_THINKING_RUBRIC.cells.find((x) => x.part === c.part && x.level === c.level);
}
const partIndicator = (part: string): string | undefined => CRITICAL_THINKING_RUBRIC.parts.find((p) => p.id === part)?.indicator;

const isRelationshipMatch = (m: EvidenceMatch, kinds: readonly ClaimKind[]): boolean =>
  m.descriptors.every((d) => kinds !== WHOLE_CLAIM_KINDS && (RELATIONSHIP_DESCRIPTORS as readonly string[]).includes(d)) ||
  (m.bearsOnClaim === true && m.claimKinds !== undefined && m.claimKinds.length > 0 && m.claimKinds.every((k) => kinds.includes(k)));

// Problems with one rule, read against the rubric table and the descriptors.
export function ruleProblems(r: CtRule): string[] {
  const out: string[] = [];
  const at = `rule "${r.id}"`;
  const ind = CRITICAL_THINKING.indicators.find((i) => i.id === r.indicator);
  if (ind === undefined) return [`${at}: "${r.indicator}" is not a critical thinking indicator`];
  if (!LEVELS.includes(r.level)) out.push(`${at}: "${r.level}" is not a level`);
  if (typeof r.reason !== "string" || r.reason.trim() === "" || r.reason.includes("\n")) out.push(`${at}: needs a one-line reason`);
  if (!Array.isArray(r.cells) || r.cells.length === 0) out.push(`${at}: cites no rubric cell`);
  for (const c of r.cells ?? []) {
    if (rubricCell(c) === undefined) out.push(`${at}: cell ${c.part} ${c.level} is not in the rubric table`);
    else if (partIndicator(c.part) !== r.indicator) out.push(`${at}: cell ${c.part} is not a part of ${r.indicator}`);
    else if (c.level !== r.level) out.push(`${at}: cell ${c.part} ${c.level} is not at the rule's level ${r.level}`);
  }
  if (!Array.isArray(r.evidence) || r.evidence.length === 0) out.push(`${at}: counts no evidence`);
  for (const m of r.evidence ?? []) {
    if (!Array.isArray(m.descriptors) || m.descriptors.length === 0) out.push(`${at}: an evidence match names no descriptor`);
    for (const d of m.descriptors ?? []) {
      const desc = descriptorById(d);
      if (desc === undefined) out.push(`${at}: unknown descriptor "${d}"`);
      else if (!desc.bearsOn.some((b) => b.framework === "critical-thinking" && b.indicator === r.indicator)) {
        out.push(`${at}: descriptor "${d}" does not bear on ${r.indicator}`);
      }
    }
    for (const k of m.claimKinds ?? []) if (!(CLAIM_KINDS as readonly string[]).includes(k)) out.push(`${at}: unknown claim kind "${k}"`);
    if (m.bearsOnClaim !== undefined && m.bearsOnClaim !== true) out.push(`${at}: bearsOnClaim may only be true`);
  }
  if (!Number.isInteger(r.atLeast) || r.atLeast < 1) out.push(`${at}: atLeast must be a positive integer`);
  if (!(r.distinct === "content" || r.distinct === "entries" || r.distinct === "statement" || /^facet:[A-Za-z]+$/.test(r.distinct ?? ""))) {
    out.push(`${at}: unknown way of telling pieces apart "${r.distinct}"`);
  }
  if (r.assistance !== undefined) {
    const a = r.assistance;
    if (!Array.isArray(a.states) || a.states.length === 0) out.push(`${at}: an assistance condition lists no state`);
    for (const s of a.states ?? []) if (!(ASSISTANCE_STATES as readonly string[]).includes(s)) out.push(`${at}: unknown assistance state "${s}"`);
    const cell = a.basis ? rubricCell(a.basis) : undefined;
    if (cell === undefined) out.push(`${at}: the assistance condition cites no rubric cell`);
    else if (partIndicator(a.basis.part) !== r.indicator) out.push(`${at}: the assistance basis is not a cell of ${r.indicator}`);
    else if (!(SUPPORT_WORDS as readonly string[]).includes(a.basis.words)) {
      out.push(`${at}: "${a.basis.words}" is not wording about support (${SUPPORT_WORDS.join(", ")})`);
    } else if (!cell.text.includes(a.basis.words)) {
      out.push(`${at}: the words "${a.basis.words}" are not in cell ${a.basis.part} ${a.basis.level}`);
    }
  }
  // Design rule 3: Integrating needs relationships; Extending the whole.
  if (levelRank(r.level) >= levelRank("Integrating")) {
    const kinds = r.level === "Extending" ? WHOLE_CLAIM_KINDS : RELATIONSHIP_CLAIM_KINDS;
    for (const m of r.evidence ?? []) {
      if (!isRelationshipMatch(m, kinds)) out.push(`${at}: at ${r.level}, every evidence match must be relationship evidence (design rule 3)`);
    }
  }
  return out;
}

// Reads and checks a critical thinking rule set from parsed JSON (C3's
// `readRuleSet`, then the rule shape above). Throws, naming every problem.
export function readCtRuleSet(value: unknown): CtRuleSet {
  const rs = readRuleSet(value) as CtRuleSet;
  const out: string[] = [];
  if (rs.status !== "draft" && rs.status !== "reviewed" && rs.status !== "approved") out.push(`status must be "draft", "reviewed" or "approved"`);
  if (rs.status !== "draft") {
    const v = rs.reviewed;
    if (v === undefined || typeof v.by !== "string" || v.by === "" || !/^\d{4}-\d{2}-\d{2}$/.test(v.on ?? "") || typeof v.answers !== "string" || v.answers === "") {
      out.push(`a "${rs.status}" rule set records who reviewed it, on what date (YYYY-MM-DD) and where the answers are`);
    }
  }
  if (rs.supersededBy !== undefined) {
    const n = rs.supersededBy;
    if (typeof n.id !== "string" || n.id === "" || !Number.isInteger(n.version) || (n.id === rs.id && n.version <= rs.version)) {
      out.push("supersededBy names a rule set id and a later version");
    }
  }
  if (rs.approved !== undefined) {
    const a = rs.approved;
    if (typeof a.by !== "string" || a.by === "" || !/^\d{4}-\d{2}-\d{2}$/.test(a.on ?? "") || typeof a.answer !== "string" || a.answer === "" || typeof a.answers !== "string" || a.answers === "") {
      out.push("approved records who approved, on what date (YYYY-MM-DD), the answer verbatim and where it is kept");
    }
    if (!Array.isArray(a.rules) || a.rules.length === 0) out.push("approved names no rule");
    else {
      const ruleIds = new Set(rs.rules.map((r) => r.id));
      if (new Set(a.rules).size !== a.rules.length) out.push("approved names a rule twice");
      for (const id of a.rules) if (!ruleIds.has(id)) out.push(`approved names "${id}", which is not a rule of the set`);
    }
  }
  if (rs.framework !== "critical-thinking") out.push(`framework must be "critical-thinking"`);
  const c = rs.assistanceCeiling;
  if (c === undefined) {
    // No ceiling: assistance moves a level only through rules' own conditions.
  } else if (!Array.isArray(c.states) || !LEVELS.includes(c.level) || typeof c.reason !== "string" || c.reason === "") {
    out.push("an assistance ceiling needs states, a level and a reason");
  } else for (const s of c.states) if (!(ASSISTANCE_STATES as readonly string[]).includes(s)) out.push(`ceiling: unknown assistance state "${s}"`);
  const ids = new Set(rs.rules.map((r) => r.id));
  for (const k of ["no-opportunity", "not-enough-evidence"] as const) {
    const n = rs.noRating?.[k];
    if (n === undefined || typeof n.id !== "string" || n.id === "" || typeof n.reason !== "string" || n.reason === "") out.push(`noRating "${k}" needs an id and a reason`);
    else if (ids.has(n.id)) out.push(`noRating "${k}": id "${n.id}" is also a rule's`);
  }
  if (rs.noRating?.["no-opportunity"]?.id === rs.noRating?.["not-enough-evidence"]?.id) out.push("the two noRating ids must differ");
  for (const n of rs.notRuled ?? []) {
    if (!CRITICAL_THINKING.indicators.some((i) => i.id === n.indicator)) out.push(`notRuled: unknown indicator "${n.indicator}"`);
    for (const l of n.levels) if (rs.rules.some((r) => r.indicator === n.indicator && r.level === l)) out.push(`notRuled: ${n.indicator} ${l} has a rule`);
  }
  for (const r of rs.rules) out.push(...ruleProblems(r));
  if (out.length > 0) throw new Error(`rule set "${rs.id}" v${rs.version}: ${out.join("; ")}`);
  return rs;
}

// ---- Counting evidence ----------------------------------------------------------

function piecesOf(item: EvidenceItem, by: DistinctBy): string[] {
  if (by === "entries") return [`${item.sessionId}|${item.seqs.join(".")}`];
  if (by === "statement") return item.claim ? [item.claim.statementId] : [];
  if (by === "content") {
    const facets = Object.keys(item.facets ?? {})
      .sort()
      .map((k) => `${k}=${[...item.facets![k]!].sort().join(",")}`)
      .join(";");
    return [`${item.descriptor}|${facets}|${item.claim?.statementId ?? ""}`];
  }
  return [...(item.facets?.[by.slice("facet:".length)] ?? [])];
}

// The number of distinct pieces among items (the systems profile's count, and
// what a rule's `atLeast` is compared with).
export function distinctPieces(items: readonly EvidenceItem[], by: DistinctBy): number {
  return new Set(items.flatMap((i) => piecesOf(i, by))).size;
}

export function matchesEvidence(m: EvidenceMatch, item: EvidenceItem): boolean {
  if (!m.descriptors.includes(item.descriptor)) return false;
  const claim = item.claim as { claimKind?: ClaimKind; bearsOnClaim?: boolean } | undefined;
  if (m.claimKinds !== undefined && (claim?.claimKind === undefined || !m.claimKinds.includes(claim.claimKind))) return false;
  if (m.bearsOnClaim === true && claim?.bearsOnClaim !== true) return false;
  return true;
}

// Whether an item's assistance lets it count toward a rule.
function assistanceCounts(rs: CtRuleSet, rule: CtRule, item: EvidenceItem): boolean {
  if (rule.assistance !== undefined && !rule.assistance.states.includes(item.assistance)) return false;
  const c = rs.assistanceCeiling;
  if (c !== undefined && c.states.includes(item.assistance) && levelRank(rule.level) > levelRank(c.level)) return false;
  return true;
}

// The items a rule rests on in `items`, or null when it is not met.
export function ruleBasis(rs: CtRuleSet, rule: CtRule, items: readonly EvidenceItem[]): EvidenceItem[] | null {
  const counted = items.filter(
    (i) => rule.evidence.some((m) => matchesEvidence(m, i)) && assistanceCounts(rs, rule, i) && piecesOf(i, rule.distinct).length > 0,
  );
  return counted.length > 0 && distinctPieces(counted, rule.distinct) >= rule.atLeast ? counted : null;
}

// ---- Applying a rule set --------------------------------------------------------

// The outcome for one packet: the highest level any rule supports (ties go to
// the rule listed first), else a no-rating state.
export type Outcome =
  | { readonly state: "level"; readonly level: CtLevel; readonly rule: string; readonly basis: readonly [string, ...string[]] }
  | { readonly state: "no-opportunity" | "not-enough-evidence"; readonly rule: string; readonly basis: readonly string[] };

export function weigh(rs: CtRuleSet, indicator: CtIndicatorId, items: readonly EvidenceItem[], opportunity: boolean): Outcome {
  if (!opportunity) {
    if (items.length > 0) {
      throw new Error(`indicator ${indicator}: the activity offer gives no opportunity, yet item "${items[0]!.id}" bears on it (the offer does not describe the activity)`);
    }
    return { state: "no-opportunity", rule: rs.noRating["no-opportunity"].id, basis: [] };
  }
  let best: { rule: CtRule; basis: EvidenceItem[] } | null = null;
  for (const rule of rs.rules) {
    if (rule.indicator !== indicator) continue;
    if (best !== null && levelRank(rule.level) <= levelRank(best.rule.level)) continue;
    const basis = ruleBasis(rs, rule, items);
    if (basis !== null) best = { rule, basis };
  }
  if (best === null) return { state: "not-enough-evidence", rule: rs.noRating["not-enough-evidence"].id, basis: items.map((i) => i.id) };
  return { state: "level", level: best.rule.level, rule: best.rule.id, basis: best.basis.map((i) => i.id) as unknown as readonly [string, ...string[]] };
}

// One entry of a framework without levels: its evidence and opportunity, and
// nothing that could be read as a level.
export interface ProfileEntry {
  readonly learner: LearnerRef;
  readonly scope: Scope;
  readonly framework: UnlevelledFrameworkId;
  readonly indicator: IndicatorIdOf<UnlevelledFrameworkId>;
  readonly opportunity: boolean;
  readonly itemIds: readonly string[];
  // Distinct pieces, by content: two pairs differing in the same settings are one.
  readonly distinctPieces: number;
  readonly level?: never;
  readonly state?: never;
}

export interface RateInput {
  // One per activity the records are on (more are allowed).
  readonly offers: readonly ActivityOffer[];
  // The learners' records: who was on which activity (a RecordRead or RecordSpan will do).
  readonly records: readonly { readonly learner: LearnerRef; readonly activity: ActivityRef }[];
  readonly items: readonly EvidenceItem[];
}

export interface RateOutput {
  // Critical thinking, per activity and per simulation, every indicator.
  readonly ratings: readonly Rating[];
  // Every framework without levels, per activity and per simulation, every entry.
  readonly profile: readonly ProfileEntry[];
}

const cmp = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

// Applies a rule set to learners' items. Pure and deterministic: the output
// does not depend on the order of the input. Throws when an activity has no
// offer, an item is malformed or is on an activity its learner has no record
// on, or an item bears on an indicator its activity's offer gives no
// opportunity for.
export function rate(rs: CtRuleSet, input: RateInput): RateOutput {
  const offers = new Map<string, ActivityOffer>();
  for (const o of input.offers) {
    const k = activityKey(o.activity);
    if (offers.has(k)) throw new Error(`two offers for activity ${k}`);
    offers.set(k, o);
  }
  const acts = new Map<string, { learner: LearnerRef; activities: Map<string, ActivityRef> }>();
  for (const r of input.records) {
    if (!offers.has(activityKey(r.activity))) throw new Error(`no activity offer for ${activityKey(r.activity)}`);
    const l = acts.get(r.learner.id) ?? { learner: r.learner, activities: new Map() };
    l.activities.set(activityKey(r.activity), r.activity);
    acts.set(r.learner.id, l);
  }
  for (const item of input.items) {
    const p = itemProblem(item);
    if (p !== null) throw new Error(p);
    if (!acts.get(item.learner.id)?.activities.has(activityKey(item.activity))) {
      throw new Error(`item ${item.id}: its learner has no record on ${activityKey(item.activity)}`);
    }
  }

  const ratings: Rating[] = [];
  const profile: ProfileEntry[] = [];
  const ref = ruleSetRef(rs);
  const byTime = (a: EvidenceItem, b: EvidenceItem): number => a.at - b.at || cmp(a.id, b.id);

  for (const learnerId of [...acts.keys()].sort(cmp)) {
    const { learner, activities } = acts.get(learnerId)!;
    const mine = input.items.filter((i) => i.learner.id === learnerId).sort(byTime);
    const actList = [...activities.values()].sort((a, b) => cmp(activityKey(a), activityKey(b)));
    const sims: SimKey[] = [...new Set(actList.map((a) => a.sim))].sort(cmp);
    const scopes: { scope: Scope; offers: ActivityOffer[] }[] = [
      ...actList.map((a) => ({ scope: { kind: "activity", activity: a } as Scope, offers: [offers.get(activityKey(a))!] })),
      ...sims.map((sim) => ({
        scope: { kind: "simulation", sim } as Scope,
        offers: actList.filter((a) => a.sim === sim).map((a) => offers.get(activityKey(a))!),
      })),
    ];
    for (const { scope, offers: scopeOffers } of scopes) {
      const inScope = mine.filter((i) => itemInScope(i, scope));
      for (const f of FRAMEWORKS) {
        for (const ind of f.indicators) {
          const indicator = { framework: f.id, indicator: ind.id } as const;
          const key = indicatorKey(indicator);
          const packet = inScope.filter((i) => i.bearsOn.some((b) => indicatorKey(b) === key));
          // A simulation offers what any of the learner's activities in it offers.
          const opportunity = scopeOffers.some((o) => hasOpportunity(o, indicator as never));
          if (f.hasLevels) {
            let o: Outcome;
            try {
              o = weigh(rs, ind.id as CtIndicatorId, packet, opportunity);
            } catch (e) {
              throw new Error(`${learnerId} (${scopeKey(scope)}): ${(e as Error).message}`);
            }
            const common = { learner, scope, ruleSet: ref, framework: "critical-thinking", indicator: ind.id as CtIndicatorId, rule: o.rule } as const;
            ratings.push(o.state === "level" ? { ...common, state: "level", level: o.level, basis: o.basis } : { ...common, state: o.state, basis: o.basis });
          } else {
            if (!opportunity && packet.length > 0) {
              throw new Error(`${learnerId} (${scopeKey(scope)}): the offer gives ${key} no opportunity, yet item "${packet[0]!.id}" bears on it`);
            }
            profile.push({
              learner,
              scope,
              framework: f.id as UnlevelledFrameworkId,
              indicator: ind.id as IndicatorIdOf<UnlevelledFrameworkId>,
              opportunity,
              itemIds: packet.map((i) => i.id),
              distinctPieces: distinctPieces(packet, "content"),
            });
          }
        }
      }
    }
  }
  return { ratings, profile };
}
