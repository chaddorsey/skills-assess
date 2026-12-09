// Evidence items and packets (plan 010 "Design", design rule 2).

import { ASSISTANCE_STATES, type AssistanceState } from "@hazbot/contracts";
import {
  ABOUT_LABELS,
  CLAIM_KINDS,
  EVIDENCE_ITEM_KINDS,
  indicatorKey,
  indicatorOrder,
  indicatorProblem,
  type AboutLabel,
  type ClaimKind,
  type EvidenceItemKind,
  type IndicatorRef,
} from "./frameworks";
import { draftDescriptorById, recordedDescriptorById, type DraftDescriptorId, type RecordedDescriptorId } from "./descriptors";
import { activityKey, type ActivityRef, type LearnerRef, type SimKey } from "./refs";

// The statement an item was offered for, when it was. A statement with a claim
// kind carries `bearsOnClaim`: whether the evidence bears on that kind of claim
// (design rule 2). A statement with an "about" label and no claim kind carries
// no flag (the owner's ruling on C1's 48 statements: what counts as evidence
// for an "about" label is authored later, and until then there is no flag).
export type ItemClaim =
  | { readonly statementId: string; readonly claimKind: ClaimKind; readonly bearsOnClaim: boolean; readonly about?: never }
  | { readonly statementId: string; readonly about: AboutLabel; readonly claimKind?: never; readonly bearsOnClaim?: never };

// One piece of evidence, as an extractor finds it in one record. It carries no
// level and no number other than record sequence numbers and its time.
interface ItemCore {
  // Unique within a report.
  readonly id: string;
  readonly learner: LearnerRef;
  readonly activity: ActivityRef;
  // The record it was found in; `seqs` are that record's sequence numbers.
  readonly sessionId: string;
  // The record entries it rests on, ascending, at least one.
  readonly seqs: readonly [number, ...number[]];
  readonly kind: EvidenceItemKind;
  // What was seen, as a stable id (for example `tested-statement-before-answering`).
  readonly descriptor: string;
  // The assistance state it was produced under (packages/contracts engine.ts).
  readonly assistance: AssistanceState;
  // Milliseconds since the epoch: the `at` of the latest entry it rests on.
  readonly at: number;
  readonly claim?: ItemClaim;
  // What the item is about, as names read from the record (added by unit C4):
  // for example `differsIn: ["drought"]` or `dimension: ["space"]`. Labels
  // only: never a level, a count, a verdict or any other number.
  readonly facets?: ItemFacets;
}

// An item a rule may weigh: it bears on at least one indicator.
export interface RatedItem extends ItemCore {
  // The indicators it bears on, each with its framework. At least one.
  readonly bearsOn: readonly [IndicatorRef, ...IndicatorRef[]];
  readonly beforeAnyRun?: never;
  readonly text?: never;
}

// Plan 010, unit C11: an item of a recorded descriptor (descriptors.ts,
// RECORDED_DESCRIPTORS: an opening answer). It bears on no indicator, so it is
// in no packet and weighed by no rule; it is shown to the teacher as written.
export interface RecordedItem extends ItemCore {
  readonly descriptor: "answered-an-opening-question";
  readonly bearsOn: readonly [];
  // Whether it was given before any run of the record started (no completed
  // or abandoned run began before it).
  readonly beforeAnyRun: boolean;
  // The learner's words as written. No rule reads it, and no scorer request
  // carries it (scorer.ts reads only packets' items, and this item is in none).
  readonly text: string;
}

// Plan 012, unit G15b: an item of a recorded descriptor that is described by
// its descriptor and facets only (`asWritten: false`: the opinion answer). It
// bears on no indicator, is in no packet and is weighed by no rule.
export interface RecordedChoiceItem extends ItemCore {
  readonly descriptor: Exclude<RecordedDescriptorId, RecordedItem["descriptor"]>;
  readonly bearsOn: readonly [];
  readonly beforeAnyRun?: never;
  readonly text?: never;
}

// Plan 020, unit RP1: an item of a DRAFT descriptor (descriptors.ts,
// DRAFT_DESCRIPTORS), proposed for the owner and not approved. It bears on no
// indicator, is in no packet and is weighed by no rule; `draft` marks it so a
// reader can tell it from an approved one.
export interface DraftItem extends ItemCore {
  readonly descriptor: DraftDescriptorId;
  readonly bearsOn: readonly [];
  readonly draft: true;
  readonly beforeAnyRun?: never;
  readonly text?: never;
}

export type EvidenceItem = RatedItem | RecordedItem | RecordedChoiceItem | DraftItem;

export type ItemFacets = { readonly [name: string]: readonly string[] };

// Null when an item is well formed by the data (frameworks, kinds, states).
export function itemProblem(item: EvidenceItem): string | null {
  if (item.id === "") return "an item needs an id";
  if (item.seqs.length === 0) return `item ${item.id}: rests on no record entry`;
  for (let i = 0; i < item.seqs.length; i++) {
    const s = item.seqs[i]!;
    if (!Number.isInteger(s) || s < 1) return `item ${item.id}: seq ${s} is not a sequence number`;
    if (i > 0 && s <= item.seqs[i - 1]!) return `item ${item.id}: seqs must ascend`;
  }
  if (!EVIDENCE_ITEM_KINDS.some((k) => k.id === item.kind)) return `item ${item.id}: unknown evidence kind "${item.kind}"`;
  if (!(ASSISTANCE_STATES as readonly string[]).includes(item.assistance)) return `item ${item.id}: unknown assistance state "${item.assistance}"`;
  if (item.descriptor === "") return `item ${item.id}: needs a descriptor id`;
  const recordedDesc = recordedDescriptorById(item.descriptor);
  // Plan 020, RP1: a draft descriptor's item is checked as a recorded one that
  // carries no words, plus its `draft` mark.
  const isDraft = draftDescriptorById(item.descriptor) !== undefined;
  const draftMark = (item as { draft?: unknown }).draft;
  if (isDraft && draftMark !== true) return `item ${item.id}: a draft descriptor's item needs draft: true`;
  if (!isDraft && draftMark !== undefined) return `item ${item.id}: only a draft descriptor's item carries draft`;
  const recorded = recordedDesc !== undefined || isDraft;
  const asWritten = recordedDesc?.asWritten === true;
  if (item.bearsOn.length === 0 && !recorded) return `item ${item.id}: bears on no indicator`;
  if (item.bearsOn.length > 0 && recorded) return `item ${item.id}: a recorded descriptor's item bears on no indicator`;
  const extra = item as { beforeAnyRun?: unknown; text?: unknown };
  if (!recorded && (extra.beforeAnyRun !== undefined || extra.text !== undefined)) return `item ${item.id}: only a recorded descriptor's item carries beforeAnyRun or text`;
  if (asWritten && typeof extra.beforeAnyRun !== "boolean") return `item ${item.id}: beforeAnyRun is not true or false`;
  if (asWritten && (typeof extra.text !== "string" || extra.text.trim() === "")) return `item ${item.id}: text is missing or empty`;
  if (recorded && !asWritten && (extra.beforeAnyRun !== undefined || extra.text !== undefined)) return `item ${item.id}: this recorded descriptor's item carries no beforeAnyRun or text`;
  for (const ref of item.bearsOn) {
    const p = indicatorProblem(ref);
    if (p !== null) return `item ${item.id}: ${p}`;
  }
  if (item.claim !== undefined) {
    const c = item.claim as { claimKind?: string; about?: string; bearsOnClaim?: unknown };
    if (c.claimKind !== undefined && c.about !== undefined) return `item ${item.id}: a statement has a claim kind or an "about" label, never both`;
    if (c.claimKind !== undefined) {
      if (!(CLAIM_KINDS as readonly string[]).includes(c.claimKind)) return `item ${item.id}: unknown claim kind "${c.claimKind}"`;
      if (typeof c.bearsOnClaim !== "boolean") return `item ${item.id}: an item offered for a claim kind needs bearsOnClaim`;
    } else if (c.about !== undefined) {
      if (!(ABOUT_LABELS as readonly string[]).includes(c.about)) return `item ${item.id}: unknown "about" label "${c.about}"`;
      if (c.bearsOnClaim !== undefined) return `item ${item.id}: no bearsOnClaim for a statement with an "about" label`;
    } else return `item ${item.id}: a claim needs a claim kind or an "about" label`;
  }
  if (item.facets !== undefined) {
    for (const [name, values] of Object.entries(item.facets)) {
      if (!Array.isArray(values) || values.some((v) => typeof v !== "string" || v === "" || /^-?\d/.test(v))) {
        return `item ${item.id}: facet "${name}" must be a list of names (no numbers)`;
      }
    }
  }
  return null;
}

// What a packet or a rating is about: one activity, or one simulation taken
// over all of a learner's activities in it (the owner, on C2: "we may end up
// with one ruling per simulation in the end").
export type Scope =
  | { readonly kind: "activity"; readonly activity: ActivityRef }
  | { readonly kind: "simulation"; readonly sim: SimKey };

export function scopeKey(s: Scope): string {
  return s.kind === "activity" ? `activity:${activityKey(s.activity)}` : `simulation:${s.sim}`;
}

export function itemInScope(item: EvidenceItem, s: Scope): boolean {
  return s.kind === "activity"
    ? item.activity.sim === s.activity.sim && item.activity.page === s.activity.page
    : item.activity.sim === s.sim;
}

// The items for one learner, one scope and one indicator, in time order. A
// packet for an activity is the draft's "packet"; one for a simulation holds
// the same learner's items from every activity of that simulation.
export interface Packet {
  readonly learner: LearnerRef;
  readonly scope: Scope;
  readonly indicator: IndicatorRef;
  readonly items: readonly EvidenceItem[];
}

const byTime = (a: EvidenceItem, b: EvidenceItem): number => a.at - b.at || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

// Groups items into packets, per activity or per simulation. An item bearing
// on several indicators is in one packet per indicator. Packets come out
// ordered by learner id, then scope (by the time of its first item), then
// indicator (framework order, then the framework's own order); items in a
// packet by time, then id. Deterministic for the same input in any order.
export function groupIntoPackets(items: readonly EvidenceItem[], by: Scope["kind"]): Packet[] {
  const groups = new Map<string, { learner: LearnerRef; scope: Scope; indicator: IndicatorRef; items: EvidenceItem[] }>();
  for (const item of items) {
    const scope: Scope = by === "activity" ? { kind: "activity", activity: item.activity } : { kind: "simulation", sim: item.activity.sim };
    for (const indicator of item.bearsOn) {
      const key = `${item.learner.id}\u0000${scopeKey(scope)}\u0000${indicatorKey(indicator)}`;
      let g = groups.get(key);
      if (g === undefined) {
        g = { learner: item.learner, scope, indicator, items: [] };
        groups.set(key, g);
      }
      if (!g.items.some((x) => x.id === item.id)) g.items.push(item);
    }
  }
  const firstAt = new Map<string, number>();
  for (const g of groups.values()) {
    g.items.sort(byTime);
    const k = `${g.learner.id}\u0000${scopeKey(g.scope)}`;
    firstAt.set(k, Math.min(firstAt.get(k) ?? Infinity, g.items[0]!.at));
  }
  const cmp = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
  return [...groups.values()]
    .sort(
      (a, b) =>
        cmp(a.learner.id, b.learner.id) ||
        firstAt.get(`${a.learner.id}\u0000${scopeKey(a.scope)}`)! - firstAt.get(`${b.learner.id}\u0000${scopeKey(b.scope)}`)! ||
        cmp(scopeKey(a.scope), scopeKey(b.scope)) ||
        indicatorOrder(a.indicator) - indicatorOrder(b.indicator),
    )
    .map((g) => ({ learner: g.learner, scope: g.scope, indicator: g.indicator, items: g.items }));
}
