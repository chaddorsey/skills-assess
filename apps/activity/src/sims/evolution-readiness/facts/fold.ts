// Plan 023, unit EC7 (decision D6; S8 `fold`): the facts of one Evolution Readiness page, a pure fold of the record.
// No page global, no clock; it reaches no page code (actions/import-graph.test.ts) and no in-frame reader.
//
// Layer 1, from the events of plan 022's frozen interface (contracts ER_EVENTS, K8):
//  - the page's model: the incarnation its last `ModelLoaded` names (else the page id itself when it is one, else the
//    curriculum page table's row; contracts ER_PAGE_TABLE);
//  - the runs (./runs.ts: plan 022 K11's rule; a run is closed when paused or completed);
//  - the settings of each run (./settings.ts): every student act on the page from the end of the page's previous run,
//    or its last load or reset if later, up to the run's end (to the end of the record while it runs). So what the
//    student planted before pressing Play is the run's; what they did after a reset is the next run's;
//  - the settings of the whole page (every act on it, in or out of a run: plan 022's dam capture has a `build-button`
//    press and no run);
//  - the verdicts: every `MessageShown.text` on the page read by the table of the model's own strings (./verdicts.ts),
//    each tied to the run open or last closed on the page when it was shown.
// Layer 2, from the model's state (./state-read.ts; live since plan 028 FS: the readings plan 025 puts in the data of
//    ModelStarted, ModelStopped and ModelReset): each state on the page,
//    tied to the latest run started before it unless a load or reset came between; a closed run's `atEnd` is its last
//    state.
// Seen-enough moments (./seen-enough.ts): for each rule that applies to the page's model, the first point in the record
// at which it holds on one of the page's runs.
import { ER_INCARNATION_IDS, ER_PAGE_TABLE, type ErIncarnationId, type EvidenceEntry, type StudentEventEntry } from "@hazbot/contracts";
import { erRunSpans, isClosed, type ErRunSpan } from "./runs";
import { deriveInterventions, type ErIntervention } from "./interventions";
import { readSettings, type ErSettings } from "./settings";
import { ER_SEEN_ENOUGH_RULES, ruleApplies, stateRuleHolds, type ErSeenEnoughId } from "./seen-enough";
import { stateOfEntry, type ErStateRead } from "./state-read";
import { readVerdict, type ErVerdictRead } from "./verdicts";

export const ER_FACTS_SIM = "evolution-readiness";

export interface ErVerdictAt extends ErVerdictRead {
  readonly seq: number;
  // The run open, or last closed, on the page when it was shown; null before the page's first run.
  readonly run: number | null;
}

export interface ErStateAt {
  readonly seq: number;
  readonly run: number | null;
  readonly state: ErStateRead;
}

export interface ErRunFacts extends Omit<ErRunSpan, "page"> {
  readonly closed: boolean;
  readonly settings: ErSettings;
  readonly verdicts: readonly ErVerdictAt[];
  readonly states: readonly ErStateAt[];
  // A closed run's last state, or null.
  readonly atEnd: ErStateRead | null;
}

export interface ErSeenEnoughMoment {
  readonly rule: ErSeenEnoughId;
  readonly layer: "events" | "state";
  readonly run: number;
  readonly seq: number;
}

export interface ErFacts {
  readonly sim: typeof ER_FACTS_SIM;
  readonly page: string;
  readonly model: ErIncarnationId | null;
  // How many times the model loaded on the page.
  readonly loads: number;
  readonly runs: readonly ErRunFacts[];
  readonly settings: ErSettings;
  readonly verdicts: readonly ErVerdictAt[];
  readonly states: readonly ErStateAt[];
  readonly moments: readonly ErSeenEnoughMoment[];
  // Plan 025 RP9 (K10): each student input on the page, classified (./interventions.ts).
  readonly interventions: readonly ErIntervention[];
}

const isIncarnation = (x: unknown): x is ErIncarnationId => typeof x === "string" && (ER_INCARNATION_IDS as readonly string[]).includes(x);

// The page's incarnation when the record names none.
export function modelOfPage(page: string): ErIncarnationId | null {
  if (isIncarnation(page)) return page;
  return ER_PAGE_TABLE.find((r) => r.id === page)?.incarnation ?? null;
}

const textOf = (data: unknown): string | null => {
  const t = typeof data === "object" && data !== null ? (data as { text?: unknown }).text : undefined;
  return typeof t === "string" ? t : null;
};

export function deriveErFacts(entries: readonly EvidenceEntry[], page: string): ErFacts {
  const onPage = entries.filter((e) => e.rung === page);
  const events = onPage.filter((e): e is StudentEventEntry => e.kind === "student-event");
  const loads = events.filter((e) => e.name === "ModelLoaded");
  const loaded = loads.at(-1);
  const named = loaded ? (loaded.data as { model?: unknown } | null)?.model : undefined;
  const model = isIncarnation(named) ? named : modelOfPage(page);
  const spans = erRunSpans(entries).filter((r) => r.page === page);
  // The seqs on the page at which the model's field starts afresh (a load or a reset).
  const fresh = events.filter((e) => e.name === "ModelLoaded" || e.name === "ModelReset").map((e) => e.seq);

  // The run open or last closed on the page at `seq` (started at or before it), or null.
  // Plan 028 FS (was `r.startedSeq < seq`): the opening `ModelStarted` now carries a reading (plan 025 BG3), and it is
  // the run's own, not the previous run's. No other entry shares a run's `startedSeq`, so verdicts are unchanged.
  const runAt = (seq: number): ErRunSpan | null => spans.filter((r) => r.startedSeq <= seq).at(-1) ?? null;

  const verdicts: ErVerdictAt[] = events
    .filter((e) => e.name === "MessageShown")
    .flatMap((e) => {
      const text = textOf(e.data);
      return text === null ? [] : [{ ...readVerdict(model, text), seq: e.seq, run: runAt(e.seq)?.run ?? null }];
    });

  const states: ErStateAt[] = onPage.flatMap((e) => {
    const state = stateOfEntry(e);
    if (state === null) return [];
    const r = runAt(e.seq);
    const tied = r !== null && !fresh.some((s) => s > r.startedSeq && s < e.seq);
    return [{ seq: e.seq, run: tied ? r.run : null, state }];
  });

  const runs: ErRunFacts[] = spans.map((r, i) => {
    const prev = spans[i - 1];
    const from = Math.max(prev?.endedSeq ?? -Infinity, ...fresh.filter((s) => s < r.startedSeq));
    const to = r.endedSeq ?? Infinity;
    const stretch = onPage.filter((e) => e.seq > from && e.seq <= to);
    const mine = states.filter((s) => s.run === r.run);
    const closed = isClosed(r);
    const { page: _page, ...span } = r;
    return {
      ...span,
      closed,
      settings: readSettings(stretch),
      verdicts: verdicts.filter((v) => v.run === r.run),
      states: mine,
      // Plan 028 FS (was `mine.at(-1)`): the reading of the act that closed the run (its stop or reset event's
      // `data.state`) when it has one; otherwise, as before, the run's last state (the synthetic `er-state` entries).
      atEnd: closed ? ((mine.find((s) => s.seq === r.endedSeq) ?? mine.at(-1))?.state ?? null) : null,
    };
  });

  const moments: ErSeenEnoughMoment[] = [];
  for (const rule of ER_SEEN_ENOUGH_RULES) {
    if (!ruleApplies(rule, model)) continue;
    const hits: { run: number; seq: number }[] = [];
    if (rule.id === "model-ended") {
      for (const r of runs) if (r.status === "completed" && r.closedBy === "model" && r.endedSeq !== null) hits.push({ run: r.run, seq: r.endedSeq });
    } else if (rule.id === "snow-gone") {
      for (const v of verdicts) if (v.verdict === "snow-gone" && v.run !== null) hits.push({ run: v.run, seq: v.seq });
    } else {
      for (const r of runs) {
        const hit = r.states.find((s, k) => stateRuleHolds(rule.id, s.state, r.states.slice(0, k).map((b) => b.state)));
        if (hit) hits.push({ run: r.run, seq: hit.seq });
      }
    }
    const first = hits.sort((a, b) => a.seq - b.seq)[0];
    if (first) moments.push({ rule: rule.id, layer: rule.layer, run: first.run, seq: first.seq });
  }

  return { sim: ER_FACTS_SIM, page, model, loads: loads.length, runs, settings: readSettings(onPage), verdicts, states, moments, interventions: deriveInterventions(events, spans) };
}
