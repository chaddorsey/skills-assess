// Plan 033, unit G2 (docs/completion/033-G2.md): the passive observer. It subscribes ONCE to the native record and
// writes what it sees of pedagogical interactions into the journal (a separate record). It never appends to the
// native record, dispatches nothing, sets no timer and reads no clock of its own: an observed page's native evidence,
// actions, timers and budgets are those of an unobserved page, byte for byte.
//
// What it reads, and what it writes:
//  - a native `support` entry (the ladder's, a posing's): a boundary and a delivery row for a NATIVE episode. No
//    surface reports a render yet, so `render` is "unknown", never "confirmed" and never "absent";
//  - its `uptake`: the episode's closure (`taken` -> student-acted, `timed-out` -> expired, `superseded` -> withdrawn);
//  - a `rung` entry entering another page while an episode is open: closure `target-removed` (the anchor went away
//    with the page; that is not a decline);
//  - a student-authored graph open while a graph-tab episode is open: a `learner` row, on-target. A graph the support
//    itself opened (actor hazbot) is not the learner's act.
// It copies only ids, seqs and closed codes. It never reads a support's words, a thinking entry's text, an answer,
// or any other learner writing; the journal refuses free text anyway (journal.ts).
//
// HISTORY: entries already in the record when the observer starts are read to learn which native episodes are still
// open, and nothing is written for them: no support row and no render row is backfilled. An uptake that arrives later
// for such an episode is skipped (its delivery was never journaled).
//
// Observations are queued and written after the current native append has finished (a microtask), so a listener of
// the record never sees the journal change mid-append.
import type { EvidenceEntry, InteractionActor, JournalDraft, JournalSink } from "@hazbot/contracts";

export interface ObservedRecord {
  entries(): readonly EvidenceEntry[];
  subscribe(listener: (entry: EvidenceEntry) => void): () => void;
}

export interface Observer {
  // Rows written since the observer started (0 for a no-op sink).
  written(): number;
  // Native episodes open now (support seqs).
  open(): number[];
  // Writes what is queued now (tests; the page lets the microtask do it).
  flush(): void;
  dispose(): void;
}

const CODE_UNSAFE = /[^A-Za-z0-9:_.#@/+=-]/g;
// An id as a journal code: anything outside the code alphabet is dropped, and it is cut to 60 characters.
export const asCode = (x: unknown): string => String(x ?? "unknown").replace(CODE_UNSAFE, "").slice(0, 60) || "unknown";

const presenterOf = (e: Extract<EvidenceEntry, { kind: "support" }>): InteractionActor => {
  const p = (e as { presenter?: string }).presenter;
  return p === "sibling" ? "sibling" : p === "activity" ? "activity" : "hazbot";
};

const CLOSURE_OF = { taken: "student-acted", "timed-out": "expired", superseded: "withdrawn" } as const;

// Plan 033, unit G5: a native support that a GUIDANCE decision started (its `decisionKey` says so) is that
// opportunity's own delivery episode, not a separate native one. `owned` names the opportunity and the reviewed
// realization; the observer then writes the delivery, its closure and the learner's later act under that opportunity
// (episode `<opportunity>.ep`), and no second boundary. Absent (every session that cannot deliver), nothing changes.
export interface ObserverOptions {
  readonly owned?: (support: Extract<EvidenceEntry, { kind: "support" }>) => { readonly opportunityId: string; readonly realization: string } | null;
}

export function createObserver(record: ObservedRecord, sink: JournalSink, options: ObserverOptions = {}): Observer {
  const start = record.entries();
  const t0 = start[0]?.at ?? 0;
  // Native episodes open now: support seq -> its target and whether this observer journaled it.
  const open = new Map<number, { target: string; journaled: boolean; opp?: string }>();
  let page: string | null = null;
  for (const e of start) {
    if (e.kind === "support") open.set(e.seq, { target: asCode(e.target), journaled: false });
    else if (e.kind === "uptake") open.delete(e.supportSeq);
    else if (e.kind === "rung") {
      if (page !== null && e.enteredRung !== page) open.clear();
      page = e.enteredRung;
    }
  }
  let written = 0;
  const queue: EvidenceEntry[] = [];
  let scheduled = false;
  let disposed = false;

  const put = (draft: JournalDraft): void => {
    if (sink.append(draft) !== null) written++;
  };
  const base = (e: EvidenceEntry, eventId: string, opportunityId: string) => ({ atSeq: e.seq, elapsedMs: Math.max(0, e.at - t0), eventId, opportunityId });

  const observe = (e: EvidenceEntry): void => {
    if (e.kind === "support") {
      const target = asCode(e.target);
      const mine = options.owned?.(e) ?? null;
      if (mine !== null) {
        // A later rung of the same guidance episode (there is none under a ceiling of 1) would be a second component.
        const again = [...open.values()].some((x) => x.opp === mine.opportunityId);
        open.set(e.seq, { target, journaled: true, opp: mine.opportunityId });
        put({
          ...base(e, `${mine.opportunityId}.dl-${e.seq}`, mine.opportunityId),
          episodeId: `${mine.opportunityId}.ep`,
          payload: { type: "delivery", realization: asCode(mine.realization), presenter: presenterOf(e), target, render: "unknown", step: again ? `rung${asCode(e.ladderRung)}` : null, nativeSeq: e.seq },
        });
        return;
      }
      const opp = `native-${e.seq}`;
      open.set(e.seq, { target, journaled: true });
      put({ ...base(e, `nb-${e.seq}`, opp), payload: { type: "boundary", trigger: `native-${asCode(e.intent)}`, actor: presenterOf(e), cutoff: { throughSeq: e.seq, throughJournalIndex: sink.rows().length - 1, uiRevision: `seq-${e.seq}` } } });
      put({
        ...base(e, `nd-${e.seq}`, opp),
        episodeId: `native-ep-${e.seq}`,
        payload: { type: "delivery", realization: `native:${target}@rung${asCode(e.ladderRung)}`, presenter: presenterOf(e), target, render: "unknown", step: null, nativeSeq: e.seq },
      });
      return;
    }
    if (e.kind === "uptake") {
      const ep = open.get(e.supportSeq);
      open.delete(e.supportSeq);
      if (!ep?.journaled) return;
      if (ep.opp !== undefined) {
        put({ ...base(e, `${ep.opp}.x`, ep.opp), episodeId: `${ep.opp}.ep`, payload: { type: "closure", cause: CLOSURE_OF[e.outcome] ?? "unknown" } });
        return;
      }
      put({ ...base(e, `nc-${e.supportSeq}`, `native-${e.supportSeq}`), episodeId: `native-ep-${e.supportSeq}`, payload: { type: "closure", cause: CLOSURE_OF[e.outcome] ?? "unknown" } });
      return;
    }
    if (e.kind === "rung") {
      if (page !== null && e.enteredRung !== page) {
        for (const [seq, ep] of open) {
          if (ep.journaled && ep.opp !== undefined) put({ ...base(e, `${ep.opp}.x`, ep.opp), episodeId: `${ep.opp}.ep`, payload: { type: "closure", cause: "target-removed" } });
          else if (ep.journaled) put({ ...base(e, `nc-${seq}`, `native-${seq}`), episodeId: `native-ep-${seq}`, payload: { type: "closure", cause: "target-removed" } });
        }
        open.clear();
      }
      page = e.enteredRung;
      return;
    }
    if (e.kind === "student-event" && e.name === "ChartTabShown" && e.actor === "student") {
      for (const [seq, ep] of open) {
        if (ep.journaled && ep.target === "graph-tab" && ep.opp !== undefined) put({ ...base(e, `${ep.opp}.l-${e.seq}`, ep.opp), payload: { type: "learner", actor: "student", relation: "on-target", seq: e.seq, what: "ChartTabShown" } });
        else if (ep.journaled && ep.target === "graph-tab") put({ ...base(e, `nl-${seq}-${e.seq}`, `native-${seq}`), payload: { type: "learner", actor: "student", relation: "on-target", seq: e.seq, what: "ChartTabShown" } });
      }
    }
  };

  const flush = (): void => {
    scheduled = false;
    if (disposed) return;
    // Unit G5: read in the record's order. A listener subscribed earlier (the ladder) may append its own entry while
    // an entry is still being announced, so the later entry can be announced first: with the real ladder the `uptake`
    // of a graph the student opened arrived before the opening itself, and the learner's act was lost.
    queue.sort((a, b) => a.seq - b.seq);
    while (queue.length > 0) {
      const e = queue.shift()!;
      try {
        observe(e);
      } catch (err) {
        // The journal failing never disturbs the page (Plan 033 G5: a journal failure suppresses research delivery,
        // ordinary work continues).
        console.warn("guidance: an observation could not be journaled:", err);
      }
    }
  };
  const unsubscribe = record.subscribe((e) => {
    if (disposed) return;
    queue.push(e);
    if (!scheduled) {
      scheduled = true;
      queueMicrotask(flush);
    }
  });
  return {
    written: () => written,
    open: () => [...open.keys()],
    flush,
    dispose() {
      disposed = true;
      unsubscribe();
    },
  };
}
