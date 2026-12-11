// Plan 030 LB (docs/completion/030-LB.md; the owner's C-lab-pages = stage-2: both Lab pages, a2p5 and a3p2, are ADAPT
// pages): the Lab water model's port into the arc's shared rules (evidence/arc-close.ts ArcRunReading): for ONE run (an
// observation span) of a Lab page, the statements it SHOWED, and for a statement whether the Lab can tell at all whether
// a run of the page showed it. Pure: the record in, sets out; no clock, no frame, no wording.
//
// Which readers (contracts sims/lab-facts.ts):
//  - the four seen-enough rules (LAB_SEEN_ENOUGH_RULES), read PER SPAN: a span showed a rule's claim when one of its
//    reads (`time-course` entries with sim "lab": a "moment" read written while it ran, a "pause" read, a "cut" read)
//    meets the rule's condition on the rule's page (sims/lab/facts/seen-enough.ts labConditionHolds, the ordinary card's
//    own conditions): ST-F-034 and ST-F-044 water-table-at-surface (a2p5), ST-F-043 bank-rain-in-river (a2p5), ST-F-035
//    pavement-standing-over-farm (a3p2). The ordinary card's moments (fold.ts deriveLabFacts `moments`, the FIRST read on
//    the page) are not changed and not read here.
//  - ST-F-010's two-run reader (LAB_START_LEVEL_PAIR, built in LB; row LB-010-pair asks the owner to confirm the reading):
//    see the contracts' comment. The later-started span of a Low/High pair with the same rain is the run that showed it.
//
// canTell(id) on a page (as Evolution Readiness's port reads it, sims/evolution-readiness/facts/arc-reader.ts):
//  - a statement of no Lab claim record: false (cannot tell);
//  - the page is not among the statement's Lab reveal pages (LAB_CLAIM_MAP `availableOn`, offers all): true (by the
//    reveal, a run there does not show it);
//  - the page is among them and a reader above reads it there: true; otherwise false.
import { LAB_CLAIM_MAP, LAB_SEEN_ENOUGH_RULES, LAB_START_LEVEL_PAIR, type EvidenceEntry, type LabFactsRead, type LabFactsSpan } from "@hazbot/contracts";
import type { ArcRunReading } from "../../../evidence/arc-close";
import { deriveLabFacts } from "./fold";
import { labConditionHolds } from "./seen-enough";

const revealPagesOf = (id: string): readonly string[] => {
  const r = LAB_CLAIM_MAP.claims.find((c) => c.id === id)?.reveal;
  return r !== undefined && r.kind === "conditions" ? r.availableOn.filter((a) => a.offers === "all").map((a) => a.page) : [];
};

// Whether a Lab reader reads `id` on `page`.
export function labArcReads(id: string, page: string): boolean {
  if (LAB_SEEN_ENOUGH_RULES.some((r) => r.claim === id && r.page === page)) return true;
  return LAB_START_LEVEL_PAIR.claim === id && LAB_START_LEVEL_PAIR.page === page;
}

// Whether a run of `page` can be read for `id` at all (see the header).
export function labArcCanTell(id: string, page: string): boolean {
  if (!LAB_CLAIM_MAP.claims.some((c) => c.id === id)) return false;
  if (!revealPagesOf(id).includes(page)) return true;
  return labArcReads(id, page);
}

// The span's starting water level: its opening Start's `template` (run-data.ts readSetup), else its first read's.
const templateOf = (s: LabFactsSpan): string | null => s.settings.template ?? s.reads.find((r) => r.template !== null)?.template ?? null;

// ST-F-010 (LAB_START_LEVEL_PAIR): whether span `s` completes a Low/High pair with an EARLIER span of the page (see the
// contracts' comment for the rule).
export function labStartLevelPairShown(spans: readonly LabFactsSpan[], s: LabFactsSpan): boolean {
  const { low, high } = LAB_START_LEVEL_PAIR;
  const mine = templateOf(s);
  if (mine !== low && mine !== high) return false;
  const rain = s.settings.rainProbability;
  if (rain === null) return false;
  const other = mine === low ? high : low;
  const wet = (rs: readonly LabFactsRead[]) => rs.filter((r) => (r.standingBankColumns ?? 0) > 0).map((r) => r.ticks);
  for (const t of spans) {
    if (t.startedSeq >= s.startedSeq || templateOf(t) !== other || t.settings.rainProbability !== rain) continue;
    const [hi, lo] = mine === high ? [s, t] : [t, s];
    const firstWet = Math.min(...wet(hi.reads));
    if (!Number.isFinite(firstWet)) continue;
    if (lo.reads.some((r) => r.standingBankColumns === 0 && r.ticks >= firstWet)) return true;
  }
  return false;
}

// The statements the span of `page` that started at `startedSeq` showed, over the record so far.
export function labRunShown(entries: readonly EvidenceEntry[], page: string, startedSeq: number): Set<string> {
  const facts = deriveLabFacts(entries, page);
  const span = facts.spans.find((s) => s.startedSeq === startedSeq);
  const shown = new Set<string>();
  if (span === undefined) return shown;
  for (const rule of LAB_SEEN_ENOUGH_RULES) {
    if (rule.page === page && span.reads.some((r) => labConditionHolds(rule.condition, r))) shown.add(rule.claim);
  }
  if (LAB_START_LEVEL_PAIR.page === page && labStartLevelPairShown(facts.spans, span)) shown.add(LAB_START_LEVEL_PAIR.claim);
  return shown;
}

// The arc's reader (evidence/arc-close.ts ArcReader) for the Lab.
export function labArcReading(entries: readonly EvidenceEntry[], page: string, startedSeq: number): ArcRunReading {
  return { shown: labRunShown(entries, page, startedSeq), canTell: (id) => labArcCanTell(id, page) };
}
