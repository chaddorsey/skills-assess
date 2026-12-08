// Plan 016, unit L4 (section 6b.3, S8 `fold`): the Lab's facts of one page, from the record alone. Pure: no page
// global, no clock.
//
// The entries are the Lab's own (a guided Lab page's record), or a host page's record filtered to the Lab's frame by
// the caller (`frameView(entries, "lab")`, evidence/frames.ts). What it gives (contracts `LabFacts`):
//  - spans: the observation spans OPENED on the page (the `rung` in force at their `StartedModel`), by the Lab's own
//    lifecycle (run-lifecycle.ts: Start opens or resumes, Reset completes, a page load abandons), numbered 1, 2, ... in
//    order of opening; each with its setup (run-data.ts `readSetup` of the opening `StartedModel`) and the Lab reads
//    (`time-course` entries with `sim: "lab"`) tied to it: a pause or moment read to the span open at its
//    student-event, a cut read to the span its `ReloadedModel` closed;
//  - moments: for each seen-enough rule of the page (seen-enough.ts), the first read in the record, on one of the
//    page's spans, at which its condition holds.
// A record with no Lab event gives no span and no moment.
import { LAB_SEEN_ENOUGH_HOW, type EvidenceEntry, type LabFacts, type LabFactsRead, type LabFactsSpan, type LabSeenEnoughMoment } from "@hazbot/contracts";
import { createLabRunTracker } from "../run-lifecycle";
import { labRunData } from "../run-data";
import { labConditionHolds } from "./seen-enough";
import { LAB_SEEN_ENOUGH_RULES } from "@hazbot/contracts";

interface SpanDraft {
  run: number;
  startedSeq: number;
  endedSeq: number | null;
  status: LabFactsSpan["status"];
  settings: LabFactsSpan["settings"];
  reads: LabFactsRead[];
  onPage: boolean;
}

export function deriveLabFacts(entries: readonly EvidenceEntry[], page: string): LabFacts {
  const tracker = createLabRunTracker();
  const spans = new Map<number, SpanDraft>();
  // The span (its startedSeq) each student-event belongs to: the open span after it, or the span it closed.
  const spanAt = new Map<number, number>();
  const order: SpanDraft[] = [];
  let run = 0;
  for (const e of entries) {
    if (e.kind === "session") {
      const t = tracker.observeSession?.(e.seq);
      if (t && t.kind === "abandoned") {
        const s = spans.get(t.startedSeq);
        if (s) Object.assign(s, { endedSeq: e.seq, status: "abandoned" });
      }
      continue;
    }
    if (e.kind === "student-event") {
      const t = tracker.observe(e.name, e.data, e.seq);
      if (t.kind === "started") {
        const onPage = e.rung === page;
        const s: SpanDraft = { run: onPage ? ++run : 0, startedSeq: t.startedSeq, endedSeq: null, status: "open", settings: labRunData.readSetup(e.data), reads: [], onPage };
        spans.set(t.startedSeq, s);
        order.push(s);
      }
      if (t.kind === "completed" || t.kind === "abandoned") {
        const s = spans.get(t.startedSeq);
        if (s) Object.assign(s, { endedSeq: e.seq, status: t.kind });
        spanAt.set(e.seq, t.startedSeq);
      } else if (tracker.openSeq !== null) spanAt.set(e.seq, tracker.openSeq);
      continue;
    }
    if (e.kind === "time-course" && e.sim === "lab") {
      const startedSeq = spanAt.get(e.endedSeq);
      const s = startedSeq === undefined ? undefined : spans.get(startedSeq);
      if (!s) continue;
      s.reads.push({
        courseSeq: e.seq,
        endedSeq: e.endedSeq,
        readAt: e.readAt,
        ticks: e.ticks,
        template: e.template,
        bankColumns: e.bankColumns,
        saturatedBankColumns: e.saturatedBankColumns,
        standingBankColumns: e.standingBankColumns,
        riverTopY: e.riverTopY,
        farmStanding: e.farmStanding,
        pavementStanding: e.pavementStanding,
        // Plan 019 unit G4: absent in an entry written before G4 (evidence/time-course.ts).
        bankRainInRiver: e.bankRainInRiver ?? null,
      });
    }
  }
  const mine = order.filter((s) => s.onPage);
  const reads = mine.flatMap((s) => s.reads.map((r) => ({ s, r }))).sort((a, b) => a.r.courseSeq - b.r.courseSeq);
  const moments: LabSeenEnoughMoment[] = [];
  for (const rule of LAB_SEEN_ENOUGH_RULES) {
    if (rule.page !== page) continue;
    const hit = reads.find(({ r }) => labConditionHolds(rule.condition, r));
    if (!hit) continue;
    moments.push({
      claim: rule.claim,
      condition: rule.condition,
      run: hit.s.run,
      at: hit.r.ticks,
      how: LAB_SEEN_ENOUGH_HOW,
      startedSeq: hit.s.startedSeq,
      courseSeq: hit.r.courseSeq,
      readAt: hit.r.readAt,
    });
  }
  return {
    sim: "lab",
    page,
    spans: mine.map(({ onPage: _onPage, ...s }) => s),
    moments,
  };
}

// Whether a span is open now (S8 `runOpen`): the Lab's lifecycle over the record, a page load abandoning it.
export function labRunOpen(entries: readonly EvidenceEntry[]): boolean {
  const tracker = createLabRunTracker();
  for (const e of entries) {
    if (e.kind === "session") tracker.observeSession?.(e.seq);
    else if (e.kind === "student-event") tracker.observe(e.name, e.data, e.seq);
  }
  return tracker.openSeq !== null;
}

// Plan 019, unit G2d: the Lab's seen-enough moments over the whole record, in the shape the common revisit rule reads
// (features/statement-mount.ts `RevisitRules.moments`; claims/stances.ts `RevisitMoment`): for every page the record
// visits, that page's moments (`deriveLabFacts`), each with its page and, as its `seq`, the seq of the read that met it
// (the `time-course` entry, which is also its `courseSeq`). Only claims of `map` are kept. A Lab moment is the FIRST
// read at which its rule holds on the page (above), so a page has at most one moment per rule: a stance given after
// that read is never brought back by it (stated in docs/completion/019-G2d.md, "Not verified").
export interface LabRevisitMoment {
  readonly claim: string;
  readonly page: string;
  readonly startedSeq: number;
  readonly run: number | null;
  readonly seq: number;
  readonly courseSeq: number;
  readonly condition: LabSeenEnoughMoment["condition"];
  readonly how: LabSeenEnoughMoment["how"];
}

export function labSeenEnoughMoments(entries: readonly EvidenceEntry[], map: { readonly claims: readonly { readonly id: string }[] }): LabRevisitMoment[] {
  const pages = [...new Set(entries.flatMap((e) => (e.rung !== null && e.rung !== undefined ? [e.rung] : [])))];
  const ids = new Set(map.claims.map((c) => c.id));
  return pages
    .flatMap((page) => deriveLabFacts(entries, page).moments.map((m) => ({ m, page })))
    .filter(({ m }) => ids.has(m.claim))
    .map(({ m, page }) => ({ claim: m.claim, page, startedSeq: m.startedSeq, run: m.run, seq: m.courseSeq, courseSeq: m.courseSeq, condition: m.condition, how: m.how }))
    .sort((a, b) => a.courseSeq - b.courseSeq);
}
