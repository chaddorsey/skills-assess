// From what an extractor found (drafts) to evidence items (plan 010, unit C4).
// Shared by every simulation's extractor, so ids, assistance, time and order
// are made the same way everywhere.

import type { AssistanceState, EvidenceEntry } from "@hazbot/contracts";
import {
  descriptorById,
  draftDescriptorById,
  recordedDescriptorById,
  type DescriptorId,
  type DraftDescriptorId,
  type RecordedDescriptorId,
} from "./descriptors";
import type { EvidenceItem, ItemClaim, ItemFacets } from "./items";
import type { RecordRead } from "./record";

// One match of one descriptor, before it is made an item.
export interface ItemDraft {
  // A descriptor of DESCRIPTORS, or (plan 010, C11) of RECORDED_DESCRIPTORS, or
  // (plan 020, RP1) of DRAFT_DESCRIPTORS.
  readonly descriptor: DescriptorId | RecordedDescriptorId | DraftDescriptorId;
  // The record entries it rests on (any order; duplicates are dropped).
  readonly seqs: readonly number[];
  // The entry whose assistance stamp the item carries: the student's act the
  // descriptor is about (a run's Start, an answer, a display opened). One of `seqs`.
  readonly act: number;
  // Tells apart two matches of one descriptor on the same entries (for example
  // two pairs of zones in one run). Part of the item's id.
  readonly key?: string;
  readonly claim?: ItemClaim;
  readonly facets?: ItemFacets;
  // Plan 010, C11: only for a recorded descriptor (items.ts, EvidenceItem).
  readonly beforeAnyRun?: boolean;
  readonly text?: string;
}

// The stamp an entry carries; a stream event written before KE4 has none and
// is read as unaided (apps/activity/src/evidence/upgrade.ts says the same).
function assistanceOf(e: EvidenceEntry): AssistanceState {
  const a = (e as { assistance?: AssistanceState }).assistance;
  return a ?? "unaided";
}

const cmp = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

// Items from drafts, for one record. Throws when a draft rests on a seq the
// record does not hold (an item must trace to its entries) or names a
// descriptor that is in none of DESCRIPTORS, RECORDED_DESCRIPTORS and DRAFT_DESCRIPTORS. Two drafts that would make the same id
// make one item (the first). Ordered by time, then first seq, then id.
export function itemsFromDrafts(record: RecordRead, drafts: readonly ItemDraft[]): EvidenceItem[] {
  const bySeq = new Map<number, EvidenceEntry>();
  for (const e of record.entries) bySeq.set(e.seq, e);
  const out = new Map<string, EvidenceItem>();
  for (const d of drafts) {
    const rated = descriptorById(d.descriptor);
    const recorded = rated === undefined ? recordedDescriptorById(d.descriptor) : undefined;
    const draft = rated === undefined && recorded === undefined ? draftDescriptorById(d.descriptor) : undefined;
    const desc = rated ?? recorded ?? draft;
    if (desc === undefined) throw new Error(`unknown descriptor "${d.descriptor}"`);
    if (recorded?.asWritten === true && (d.beforeAnyRun === undefined || d.text === undefined)) {
      throw new Error(`${d.descriptor}: a recorded descriptor's item needs beforeAnyRun and text`);
    }
    // Plan 012, G15b: a recorded descriptor not shown as written carries neither.
    if (recorded?.asWritten === false && (d.beforeAnyRun !== undefined || d.text !== undefined)) {
      throw new Error(`${d.descriptor}: this recorded descriptor's item carries no beforeAnyRun or text`);
    }
    if ((rated !== undefined || draft !== undefined) && (d.beforeAnyRun !== undefined || d.text !== undefined)) {
      throw new Error(`${d.descriptor}: only a recorded descriptor's item carries beforeAnyRun or text`);
    }
    const seqs = [...new Set(d.seqs)].sort((a, b) => a - b);
    if (seqs.length === 0) throw new Error(`${d.descriptor}: rests on no entry`);
    if (!seqs.includes(d.act)) throw new Error(`${d.descriptor}: its act ${d.act} is not one of its seqs`);
    const entries = seqs.map((s) => {
      const e = bySeq.get(s);
      if (e === undefined) throw new Error(`${d.descriptor}: seq ${s} is not in record "${record.sessionId}"`);
      return e;
    });
    const id = `${record.sessionId}#${d.descriptor}@${seqs.join(".")}${d.key !== undefined ? `~${d.key}` : ""}`;
    if (out.has(id)) continue;
    // Key order is fixed (a recorded item adds its two fields last; a draft item
    // adds `draft` last).
    const item = {
      id,
      learner: record.learner,
      activity: record.activity,
      sessionId: record.sessionId,
      seqs: seqs as unknown as readonly [number, ...number[]],
      kind: desc.kind,
      descriptor: desc.id,
      assistance: assistanceOf(bySeq.get(d.act)!),
      at: Math.max(...entries.map((e) => e.at)),
      bearsOn: desc.bearsOn,
      ...(d.claim !== undefined ? { claim: d.claim } : {}),
      ...(d.facets !== undefined ? { facets: d.facets } : {}),
      ...(recorded?.asWritten === true ? { beforeAnyRun: d.beforeAnyRun, text: d.text } : {}),
      ...(draft !== undefined ? { draft: true } : {}),
    } as EvidenceItem;
    out.set(id, item);
  }
  return [...out.values()].sort((a, b) => a.at - b.at || a.seqs[0] - b.seqs[0] || cmp(a.id, b.id));
}
