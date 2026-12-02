// Ratings and rule sets (plan 010 "Design": "weighing is declared, not
// learned"). Rule set 1 and the function that applies it are unit C5; this
// file holds only their shapes and the handling of versions.

import {
  frameworkById,
  indicatorProblem,
  type FrameworkId,
  type IndicatorIdOf,
  type LevelOf,
  type LevelledFrameworkId,
} from "./frameworks";
import type { Scope } from "./items";
import type { LearnerRef } from "./refs";

// A rule set, named by id and version. Ratings made under different rule sets
// (a different id, or the same id at a different version) are never placed on
// one timeline.
export interface RuleSetRef {
  readonly id: string;
  // A positive integer; a change to any rule is a new version.
  readonly version: number;
}

// A rule set as data. The shape of one rule is C5's to define; here a rule
// needs only an id unique within its set.
export interface RuleSet<R extends { readonly id: string } = { readonly id: string }> extends RuleSetRef {
  readonly rules: readonly R[];
}

export function ruleSetRef(rs: RuleSetRef): RuleSetRef {
  return { id: rs.id, version: rs.version };
}

export function sameRuleSet(a: RuleSetRef, b: RuleSetRef): boolean {
  return a.id === b.id && a.version === b.version;
}

// "<id>@<version>", for messages and keys.
export function ruleSetLabel(r: RuleSetRef): string {
  return `${r.id}@${r.version}`;
}

// Reads a rule set from parsed JSON, refusing (throwing) one with no id, a
// version that is not a positive integer, or rules without unique string ids.
export function readRuleSet(value: unknown): RuleSet {
  const v = value as { id?: unknown; version?: unknown; rules?: unknown } | null;
  if (v === null || typeof v !== "object") throw new Error("a rule set is an object");
  if (typeof v.id !== "string" || v.id === "") throw new Error("a rule set needs an id");
  if (typeof v.version !== "number" || !Number.isInteger(v.version) || v.version < 1) {
    throw new Error(`rule set "${v.id}": version must be a positive integer`);
  }
  if (!Array.isArray(v.rules)) throw new Error(`rule set "${v.id}": rules must be a list`);
  const seen = new Set<string>();
  for (const r of v.rules as unknown[]) {
    const id = (r as { id?: unknown } | null)?.id;
    if (typeof id !== "string" || id === "") throw new Error(`rule set "${v.id}": every rule needs an id`);
    if (seen.has(id)) throw new Error(`rule set "${v.id}": rule id "${id}" appears twice`);
    seen.add(id);
  }
  return value as RuleSet;
}

// The two states that are not a level (plan 010 "Design"). `no-opportunity`:
// the activity never offered the indicator. `not-enough-evidence`: it was
// offered and the rule found too little.
export const NO_RATING_STATES = ["no-opportunity", "not-enough-evidence"] as const;
export type NoRatingState = (typeof NO_RATING_STATES)[number];

interface RatingCommon {
  readonly learner: LearnerRef;
  readonly scope: Scope;
  // The rule that fired, and the rule set it belongs to.
  readonly rule: string;
  readonly ruleSet: RuleSetRef;
}

// A level, only for a framework whose data has levels, resting on at least
// one item (a non-empty tuple: an empty basis does not type-check).
export type LevelRating = {
  readonly [F in LevelledFrameworkId]: RatingCommon & {
    readonly framework: F;
    readonly indicator: IndicatorIdOf<F>;
    readonly state: "level";
    readonly level: LevelOf<F>;
    readonly basis: readonly [string, ...string[]];
  };
}[LevelledFrameworkId];

// No level, for any framework. `basis` names the items weighed, if any
// (`no-opportunity` usually rests on none).
export type NoRating = {
  readonly [F in FrameworkId]: RatingCommon & {
    readonly framework: F;
    readonly indicator: IndicatorIdOf<F>;
    readonly state: NoRatingState;
    readonly level?: never;
    readonly basis: readonly string[];
  };
}[FrameworkId];

export type Rating = LevelRating | NoRating;

// The runtime form of what the types say, for ratings read as data: null when
// well formed.
export function ratingProblem(r: Rating): string | null {
  const where = `rating ${r.framework}/${r.indicator}`;
  const p = indicatorProblem(r);
  if (p !== null) return `${where}: ${p}`;
  if (r.rule === "") return `${where}: names no rule`;
  if (r.ruleSet.id === "" || !Number.isInteger(r.ruleSet.version) || r.ruleSet.version < 1) return `${where}: names no valid rule set`;
  const f = frameworkById(r.framework)!;
  const state = r.state as string;
  if (state === "level") {
    if (!f.hasLevels) return `${where}: framework "${f.id}" has no levels`;
    if (!(f.levels as readonly string[]).includes((r as { level: string }).level)) return `${where}: "${(r as { level: string }).level}" is not a level of "${f.id}"`;
    if (r.basis.length === 0) return `${where}: a level must rest on at least one item`;
  } else if ((NO_RATING_STATES as readonly string[]).includes(state)) {
    if ((r as { level?: unknown }).level !== undefined) return `${where}: "${state}" carries no level`;
  } else return `${where}: unknown state "${state}"`;
  return null;
}

// One rule set per timeline (C5's metric "two versions never share a
// timeline"). The single rule set the ratings were made under (null when there
// are none), or a refusal naming every rule set found, in order of first use.
export type OneRuleSet = { readonly ok: true; readonly ruleSet: RuleSetRef | null } | { readonly ok: false; readonly found: readonly RuleSetRef[] };

export function oneRuleSet(ratings: readonly Rating[]): OneRuleSet {
  const found: RuleSetRef[] = [];
  for (const r of ratings) if (!found.some((f) => sameRuleSet(f, r.ruleSet))) found.push(ruleSetRef(r.ruleSet));
  if (found.length > 1) return { ok: false, found };
  return { ok: true, ruleSet: found[0] ?? null };
}
