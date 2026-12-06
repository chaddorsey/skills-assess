// Plan 014, unit T1 (step 1 of the owner's direction of 2026-12-04): flood's
// trigger vocabulary for recorded proposals (contracts FLOOD_PROPOSAL_TRIGGERS).
// `createFloodTriggerReader()` returns a STATEFUL reader: it is shown every
// record entry of a page visit in order and says which trigger, if any, the
// entry is. It keeps flood's run lifecycle (sims/flooding-model/run-lifecycle.ts,
// the same one that numbers the card's runs, features/flood-statement.ts
// floodRunChoices) and the side panel's current tab; a `rung` entry resets
// both (a new page visit). Exactly:
//
//   run-started      a student-event whose flood-lifecycle transition is
//                    `started` (a resume after a pause, and a Start after a
//                    natural end with no Restart, are not runs)
//   run-ended        a student-event whose transition is `completed` (only a
//                    SimulationEnded with reason ByItself while a run is open:
//                    the owner's "natural ends only")
//   setting-changed  a student's (actor "student") RainIntensityUpdated,
//                    StormDurationUpdated or StartingWaterLevelUpdated (the
//                    approved affordance table's `use` events of the three
//                    settings)
//   graph-shown      a student's SidePanelTabChanged whose string `value` is
//                    "graph" and differs from the current tab
//   tab-shown        the same for any other string value (gauge1..gauge3, maps)
//   map-layer-shown  a student's MapLayerChanged with a non-empty string value
//   levee-added      a student's LeveeAdded
//   thinking-saved   a `thinking` entry (flood's words box, plan 011 F8)
//
// The current tab starts unknown at each page visit and is set by EVERY
// SidePanelTabChanged with a string value, whoever caused it (the consulted
// fold's rule, sims/flooding-model/facts/consulted.ts). The run triggers
// follow the lifecycle over every student-event, whoever caused it, as the
// card's run numbering does; so "run-ended index n" is "run n completed".
// Pure: no clock, no DOM.
//
// Plan 018, unit F2 (design section 4 item 6, "one meaning of a visit"): the
// run lifecycle follows the facts' rule for a leave and a return. Before F2 a
// `rung` entry gave the reader a fresh lifecycle; the facts fold
// (sims/flooding-model/facts/fold.ts) reads each page's student-events as one
// stream across all its visits, so a run left open on a page was still open on
// return there, and a Start on return was a resume. Now the reader keeps one
// lifecycle PER PAGE (keyed by the `rung` entry's `enteredRung`), carried
// across visits: a `rung` entry switches to that page's lifecycle (a fresh one
// on a first visit). The current tab still starts unknown at each visit
// (unchanged). Plan 014's literal counts (flood-triggers.test.ts) are
// unchanged: each of its visits is a page's first.
import type { EvidenceEntry, FloodProposalTrigger, SimRunTracker } from "@hazbot/contracts";
import { createFloodRunTracker } from "../../sims/flooding-model/run-lifecycle";

export interface FloodTriggerReader {
  read(e: EvidenceEntry): FloodProposalTrigger | null;
}

const SETTINGS: ReadonlySet<string> = new Set(["RainIntensityUpdated", "StormDurationUpdated", "StartingWaterLevelUpdated"]);

export function createFloodTriggerReader(): FloodTriggerReader {
  // Plan 018, F2: one lifecycle per page, carried across visits (the header).
  // Entries read before any `rung` entry share the lifecycle under `null`.
  const trackers = new Map<string | null, SimRunTracker>();
  const trackerOf = (page: string | null): SimRunTracker => {
    let t = trackers.get(page);
    if (t === undefined) trackers.set(page, (t = createFloodRunTracker()));
    return t;
  };
  let tracker: SimRunTracker = trackerOf(null);
  let tab: string | null = null;
  return {
    read(e) {
      if (e.kind === "rung") {
        tracker = trackerOf(e.enteredRung);
        tab = null;
        return null;
      }
      if (e.kind === "thinking") return "thinking-saved";
      if (e.kind !== "student-event") return null;
      const t = tracker.observe(e.name, e.data, e.seq);
      if (t.kind === "started") return "run-started";
      if (t.kind === "completed") return "run-ended";
      const student = e.actor === "student";
      const value = (e.data as { value?: unknown } | null | undefined)?.value;
      if (e.name === "SidePanelTabChanged") {
        if (typeof value !== "string") return null;
        const changed = value !== tab;
        tab = value;
        if (!student || !changed) return null;
        return value === "graph" ? "graph-shown" : "tab-shown";
      }
      if (!student) return null;
      if (SETTINGS.has(e.name)) return "setting-changed";
      if (e.name === "MapLayerChanged") return typeof value === "string" && value !== "" ? "map-layer-shown" : null;
      if (e.name === "LeveeAdded") return "levee-added";
      return null;
    },
  };
}
