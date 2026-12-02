// The report (plan 010 "Design"; K7; the owner's comments on C2, "What they
// change for C9"): for each learner, every indicator of every framework, per
// activity in time order AND per simulation, each with its evidence items and
// its rating if one was supplied. No overall figure, no merging of frameworks.
// Every rating traces to item ids, and every item to the sequence numbers of
// the record it was found in.
//
// Assembly only: the caller supplies the records, the items (C4's extractors)
// and the ratings (C5's rules). Nothing here makes an item or a rating.

import {
  FRAMEWORKS,
  allIndicators,
  frameworkById,
  indicatorKey,
  type FrameworkId,
  type IndicatorRef,
} from "./frameworks";
import { itemInScope, itemProblem, scopeKey, type EvidenceItem, type Scope } from "./items";
import { oneRuleSet, ratingProblem, ruleSetLabel, type Rating, type RuleSetRef } from "./ratings";
import type { RecordRead } from "./record";
import { activityKey, sameActivity, type ActivityRef, type LearnerRef, type SimKey } from "./refs";

// A record as the report keeps it: whose, which activity, when. Its entries
// stay with the caller; an item's `sessionId` and `seqs` point into them.
export interface RecordSpan {
  readonly sessionId: string;
  readonly learner: LearnerRef;
  readonly activity: ActivityRef;
  readonly from: number;
  readonly to: number;
}

// One indicator within an activity or a simulation: the items bearing on it
// (ids, in time order) and the rating supplied for it, or null when none was.
export interface IndicatorSection {
  readonly indicator: IndicatorRef;
  readonly itemIds: readonly string[];
  readonly rating: Rating | null;
}

export interface ActivitySection {
  readonly activity: ActivityRef;
  // The records of this learner on this activity, earliest first.
  readonly sessionIds: readonly string[];
  readonly from: number;
  readonly to: number;
  // Every indicator of every framework, in framework order.
  readonly indicators: readonly IndicatorSection[];
}

export interface SimulationSection {
  readonly sim: SimKey;
  // This learner's activities in the simulation, in time order.
  readonly activities: readonly ActivityRef[];
  readonly from: number;
  readonly to: number;
  readonly indicators: readonly IndicatorSection[];
}

export interface LearnerSection {
  readonly learner: LearnerRef;
  // In time order (by the earliest entry of the activity's records).
  readonly activities: readonly ActivitySection[];
  // In order of each simulation's first activity.
  readonly simulations: readonly SimulationSection[];
}

export interface Report {
  // The one rule set every rating was made under; null when there are no ratings.
  readonly ruleSet: RuleSetRef | null;
  readonly frameworks: readonly FrameworkId[];
  readonly records: readonly RecordSpan[];
  // Every item, in time order, then id.
  readonly items: readonly EvidenceItem[];
  // One learner, or a class: ordered by learner id.
  readonly learners: readonly LearnerSection[];
}

// Thrown when ratings made under more than one rule set (or version) would
// share one report's timeline.
export class MixedRuleSetsError extends Error {
  readonly found: readonly RuleSetRef[];
  constructor(found: readonly RuleSetRef[]) {
    super(`ratings from more than one rule set cannot share a timeline: ${found.map(ruleSetLabel).join(", ")}`);
    this.name = "MixedRuleSetsError";
    this.found = found;
  }
}

export interface ReportInput {
  readonly records: readonly RecordRead[];
  readonly items: readonly EvidenceItem[];
  readonly ratings: readonly Rating[];
}

const cmp = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const ratingKey = (learner: string, scope: Scope, ind: { framework: string; indicator: string }): string =>
  `${learner}\u0000${scopeKey(scope)}\u0000${indicatorKey(ind)}`;

// Builds a report. Throws, naming the problem, when: two records share a
// session id; an item is malformed, repeats an id, names a record not given,
// differs from its record in learner or activity, or rests on a sequence
// number its record does not hold; a rating is malformed, is for a learner or
// scope with no record, rests on an item that is not that learner's, not in
// its scope or not bearing on its indicator, or repeats another rating's
// learner, scope and indicator; or the ratings come from more than one rule
// set (MixedRuleSetsError).
export function assembleReport(input: ReportInput): Report {
  const records = new Map<string, RecordRead>();
  for (const r of input.records) {
    if (records.has(r.sessionId)) throw new Error(`two records with session id "${r.sessionId}"`);
    records.set(r.sessionId, r);
  }

  const items = new Map<string, EvidenceItem>();
  for (const item of input.items) {
    const p = itemProblem(item);
    if (p !== null) throw new Error(p);
    if (items.has(item.id)) throw new Error(`two items with id "${item.id}"`);
    const rec = records.get(item.sessionId);
    if (rec === undefined) throw new Error(`item ${item.id}: no record "${item.sessionId}" was given`);
    if (rec.learner.id !== item.learner.id) throw new Error(`item ${item.id}: learner differs from its record's`);
    if (!sameActivity(rec.activity, item.activity)) throw new Error(`item ${item.id}: activity differs from its record's`);
    for (const s of item.seqs) {
      if (rec.entries[s - 1]?.seq !== s) throw new Error(`item ${item.id}: record "${item.sessionId}" holds no entry with seq ${s}`);
    }
    items.set(item.id, item);
  }

  const one = oneRuleSet(input.ratings);
  if (!one.ok) throw new MixedRuleSetsError(one.found);

  const learnerRecords = (id: string): RecordRead[] => input.records.filter((r) => r.learner.id === id);
  const ratings = new Map<string, Rating>();
  for (const r of input.ratings) {
    const p = ratingProblem(r);
    if (p !== null) throw new Error(p);
    const where = `rating ${r.framework}/${r.indicator} for ${r.learner.id} (${scopeKey(r.scope)})`;
    const own = learnerRecords(r.learner.id);
    const scope = r.scope;
    const covered = scope.kind === "activity" ? own.some((x) => sameActivity(x.activity, scope.activity)) : own.some((x) => x.activity.sim === scope.sim);
    if (!covered) throw new Error(`${where}: no record of that learner in that scope`);
    for (const id of r.basis) {
      const item = items.get(id);
      if (item === undefined) throw new Error(`${where}: rests on item "${id}", which was not given`);
      if (item.learner.id !== r.learner.id) throw new Error(`${where}: item "${id}" is another learner's`);
      if (!itemInScope(item, r.scope)) throw new Error(`${where}: item "${id}" is outside its scope`);
      if (!item.bearsOn.some((b) => b.framework === r.framework && b.indicator === r.indicator)) {
        throw new Error(`${where}: item "${id}" does not bear on that indicator`);
      }
    }
    const key = ratingKey(r.learner.id, r.scope, r);
    if (ratings.has(key)) throw new Error(`${where}: rated twice`);
    ratings.set(key, r);
  }

  const sortedItems = [...items.values()].sort((a, b) => a.at - b.at || cmp(a.id, b.id));
  const section = (learner: string, scope: Scope): IndicatorSection[] =>
    allIndicators().map((indicator) => ({
      indicator,
      itemIds: sortedItems
        .filter((i) => i.learner.id === learner && itemInScope(i, scope) && i.bearsOn.some((b) => indicatorKey(b) === indicatorKey(indicator)))
        .map((i) => i.id),
      rating: ratings.get(ratingKey(learner, scope, indicator)) ?? null,
    }));

  const learnerIds = [...new Set(input.records.map((r) => r.learner.id))].sort(cmp);
  const learners = learnerIds.map((id): LearnerSection => {
    const byActivity = new Map<string, RecordRead[]>();
    for (const r of learnerRecords(id)) {
      const k = activityKey(r.activity);
      byActivity.set(k, [...(byActivity.get(k) ?? []), r]);
    }
    const activities = [...byActivity.values()]
      .map((rs): ActivitySection => {
        const sorted = [...rs].sort((a, b) => a.from - b.from || cmp(a.sessionId, b.sessionId));
        const activity = sorted[0]!.activity;
        return {
          activity,
          sessionIds: sorted.map((r) => r.sessionId),
          from: Math.min(...sorted.map((r) => r.from)),
          to: Math.max(...sorted.map((r) => r.to)),
          indicators: section(id, { kind: "activity", activity }),
        };
      })
      .sort((a, b) => a.from - b.from || cmp(activityKey(a.activity), activityKey(b.activity)));
    const sims: SimKey[] = [];
    for (const a of activities) if (!sims.includes(a.activity.sim)) sims.push(a.activity.sim);
    const simulations = sims.map((sim): SimulationSection => {
      const acts = activities.filter((a) => a.activity.sim === sim);
      return {
        sim,
        activities: acts.map((a) => a.activity),
        from: Math.min(...acts.map((a) => a.from)),
        to: Math.max(...acts.map((a) => a.to)),
        indicators: section(id, { kind: "simulation", sim }),
      };
    });
    return { learner: { id }, activities, simulations };
  });

  return {
    ruleSet: one.ruleSet,
    frameworks: FRAMEWORKS.map((f) => f.id),
    records: input.records
      .map((r) => ({ sessionId: r.sessionId, learner: r.learner, activity: r.activity, from: r.from, to: r.to }))
      .sort((a, b) => a.from - b.from || cmp(a.sessionId, b.sessionId)),
    items: sortedItems,
    learners,
  };
}

// --- Reading a report -------------------------------------------------------

export function learnerSection(report: Report, learnerId: string): LearnerSection | undefined {
  return report.learners.find((l) => l.learner.id === learnerId);
}

// The indicators of one framework within a section.
export function indicatorsOf(section: { readonly indicators: readonly IndicatorSection[] }, framework: FrameworkId): IndicatorSection[] {
  return section.indicators.filter((i) => i.indicator.framework === framework);
}

// The profile: the indicators of every framework whose data has no levels
// (today, systems reasoning), with their items and any no-rating state. Shown
// beside the levels, never merged with them.
export function profileOf(section: { readonly indicators: readonly IndicatorSection[] }): IndicatorSection[] {
  return section.indicators.filter((i) => frameworkById(i.indicator.framework)?.hasLevels === false);
}

// Where a rating's evidence is: each basis item with the record and sequence
// numbers it rests on.
export interface TracedItem {
  readonly itemId: string;
  readonly sessionId: string;
  readonly seqs: readonly number[];
}

export function traceRating(report: Report, rating: Rating): TracedItem[] {
  return rating.basis.map((id) => {
    const item = report.items.find((i) => i.id === id);
    if (item === undefined) throw new Error(`rating ${rating.framework}/${rating.indicator}: item "${id}" is not in the report`);
    return { itemId: item.id, sessionId: item.sessionId, seqs: item.seqs };
  });
}
