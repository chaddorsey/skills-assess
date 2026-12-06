// Displays a student consulted on a flood page (plan 011, unit F3). Pure:
// entries in, plain data out; no page, no clock.
//
// The rules are the reporting extractor's displays loop
// (sims/flooding-model/reporting/extractor.ts), kept separately here and
// checked against it by consulted-agreement.test.ts:
//  - only the STUDENT's own events count (`actor: "student"`). The simulation
//    logs what our own actions do to it exactly as if the student had done it;
//    the record marks such an event `actor: "hazbot"` (evidence/record.ts,
//    pendEcho), and it is not counted here. It still moves the side panel, so
//    it still sets which tab is current;
//  - a side-panel tab counts when the student's SidePanelTabChanged names a tab
//    other than the current one: "graph", or a gauge tab ("gauge1".."gauge3");
//    "maps" is not a display consulted;
//  - TimeSliderChanged (logged when the slider is released); MapLayerChanged
//    with a non-empty value; PlacesLayerShow; POILayerShown;
//    AddRemoveLeveeModeEnabled (levee mode);
//  - SimulationStopped while a run is open (flood's own lifecycle, replayed over
//    the page's entries) is a pause mid-run; one with no run open (after a
//    natural end, or before any Start) is not.
// Each kind is one fact: the seq it was first seen, every seq, the completed
// run it followed and the run open at the time.

import type { EvidenceEntry, FloodConsultedFact, FloodConsultedKind } from "@hazbot/contracts";
import { createFloodRunTracker } from "../run-lifecycle";

const GAUGE = /^gauge\d+$/;

// One consulting event: its kind, which tab or layer, its seq, and the run open then.
export interface FloodConsultedEvent {
  readonly kind: FloodConsultedKind;
  readonly which: string | null;
  readonly seq: number;
  readonly openRunSeq: number | null;
}

// Every consulting event among `events` (the page's student-event entries, in order). Plan 018, X1 Defect 1: the
// record's `session` entries may be among them (a load of the page; run-lifecycle.ts); every other kind is skipped.
export function floodConsultedEvents(events: readonly EvidenceEntry[]): FloodConsultedEvent[] {
  const tracker = createFloodRunTracker();
  const out: FloodConsultedEvent[] = [];
  let tab: string | null = null;
  for (const e of events) {
    if (e.kind === "session") tracker.observeSession?.(e.seq);
    if (e.kind !== "student-event") continue;
    const openRunSeq = tracker.openSeq;
    tracker.observe(e.name, e.data, e.seq);
    const student = e.actor === "student";
    const value = (e.data as { value?: unknown } | null | undefined)?.value;
    const push = (kind: FloodConsultedKind, which: string | null = null) => out.push({ kind, which, seq: e.seq, openRunSeq });
    switch (e.name) {
      case "SidePanelTabChanged": {
        const v = typeof value === "string" ? value : null;
        if (student && v !== null && v !== tab) {
          if (v === "graph") push("graph-tab");
          else if (GAUGE.test(v)) push("gauge-tab", v);
        }
        if (v !== null) tab = v;
        break;
      }
      case "TimeSliderChanged":
        if (student) push("time-slider");
        break;
      case "SimulationStopped":
        if (student && openRunSeq !== null) push("pause-mid-run");
        break;
      case "MapLayerChanged":
        if (student && typeof value === "string" && value !== "") push("map-layer", value);
        break;
      case "PlacesLayerShow":
        if (student) push("places-layer");
        break;
      case "POILayerShown":
        if (student) push("points-of-interest-layer");
        break;
      case "AddRemoveLeveeModeEnabled":
        if (student) push("levee-mode");
        break;
    }
  }
  return out;
}

// One fact per kind (and tab or layer), in order of first sight. `completedEnds`
// are the page's completed runs as [run number, endedSeq], in order.
export function floodConsulted(
  events: readonly EvidenceEntry[],
  completedEnds: readonly (readonly [number, number])[],
): FloodConsultedFact[] {
  const byKey = new Map<string, { first: FloodConsultedEvent; seqs: number[] }>();
  for (const c of floodConsultedEvents(events)) {
    const key = `${c.kind} ${c.which ?? ""}`;
    const seen = byKey.get(key);
    if (seen) seen.seqs.push(c.seq);
    else byKey.set(key, { first: c, seqs: [c.seq] });
  }
  return [...byKey.values()].map(({ first, seqs }) => {
    let followsRun: number | null = null;
    for (const [run, endedSeq] of completedEnds) if (endedSeq < first.seq) followsRun = run;
    return {
      kind: first.kind,
      which: first.which,
      firstSeq: first.seq,
      seqs,
      followsRun,
      whileRunOpenFromSeq: first.openRunSeq,
    };
  });
}
