import type { Actor, PanelFacts, SeenFact, StudentEventEntry, ViewFacts } from "@hazbot/contracts";
import { num, obj } from "./setup";

// What was in view, and who put it there, from the simulation's own UI events
// (upstream/wildfire-model/LOGGED-EVENTS.md "Graph", "Dialogs & UI",
// "Terrain & Settings"). `actor` on each entry says who caused it (plan KE4):
// the simulation logs a Hazbot-opened graph as if the student opened it, and
// the record re-attributes it from an expected echo.

// One stretch of time a panel was open: from the entry that showed it to the
// one that hid it (null if still open).
export interface OpenInterval {
  readonly shownSeq: number;
  readonly by: Actor;
  readonly hiddenSeq: number | null;
}

interface Panel {
  first: SeenFact;
  firstByStudentSeq: number | null;
  shownBy: Record<Actor, number>;
  hidden: number;
  open: OpenInterval | null;
  intervals: OpenInterval[];
}

const NOT_SEEN: SeenFact = { seen: false, firstBy: null, firstSeq: null };

function panel(): Panel {
  return {
    first: NOT_SEEN,
    firstByStudentSeq: null,
    shownBy: { student: 0, hazbot: 0, activity: 0 },
    hidden: 0,
    open: null,
    intervals: [],
  };
}

function show(p: Panel, e: StudentEventEntry): void {
  p.shownBy[e.actor]++;
  if (!p.first.seen) p.first = { seen: true, firstBy: e.actor, firstSeq: e.seq };
  if (e.actor === "student" && p.firstByStudentSeq === null) p.firstByStudentSeq = e.seq;
  // A second show while open (e.g. a report view restoring a saved run)
  // does not start a new interval.
  if (p.open === null) {
    p.open = { shownSeq: e.seq, by: e.actor, hiddenSeq: null };
    p.intervals.push(p.open);
  }
}

function hide(p: Panel, e: StudentEventEntry): void {
  p.hidden++;
  if (p.open !== null) {
    const i = p.intervals.indexOf(p.open);
    p.intervals[i] = { ...p.open, hiddenSeq: e.seq };
    p.open = null;
  }
}

const panelFacts = (p: Panel): PanelFacts => ({
  first: p.first,
  firstByStudentSeq: p.firstByStudentSeq,
  shownBy: { ...p.shownBy },
  hidden: p.hidden,
  open: p.open !== null,
  openedBy: p.open?.by ?? null,
});

export interface ViewFold {
  readonly facts: ViewFacts;
  readonly graphIntervals: readonly OpenInterval[];
}

export function foldView(events: readonly StudentEventEntry[]): ViewFold {
  const graph = panel();
  const vegetationKey = panel();
  let showAllData: boolean | null = null;
  let showAllToggles = 0;
  const setup = { opened: 0, saved: 0, cancelled: 0, cancelledWithChanges: 0, open: false };
  const speed = { changes: 0, label: null as string | null, multiplier: null as number | null };
  let previousName: string | null = null;

  for (const e of events) {
    const d = obj(e.data);
    switch (e.name) {
      case "ChartTabShown":
        show(graph, e);
        break;
      case "ChartTabHidden":
        hide(graph, e);
        break;
      case "GraphDataRangeToggled":
        showAllToggles++;
        if (typeof d.showAll === "boolean") showAllData = d.showAll;
        break;
      case "VegetationKeyShown":
        show(vegetationKey, e);
        break;
      case "VegetationKeyHidden":
        hide(vegetationKey, e);
        break;
      // A click on the Setup button opens Terrain Setup, or does nothing when
      // it is already open (LOGGED-EVENTS.md: "Not an open count").
      case "TerrainPanelButtonClicked":
        if (!setup.open) setup.opened++;
        setup.open = true;
        break;
      case "TerrainPanelSettingsSaved":
        setup.saved++;
        setup.open = false;
        break;
      case "TerrainPanelClosed":
        setup.cancelled++;
        if (d.changed === true) setup.cancelledWithChanges++;
        setup.open = false;
        break;
      // One gesture can emit several (a drag emits one per tick); fold
      // consecutive ones (LOGGED-EVENTS.md, SpeedChanged).
      case "SpeedChanged":
        if (previousName !== "SpeedChanged") speed.changes++;
        speed.label = typeof d.label === "string" ? d.label : speed.label;
        speed.multiplier = num(d.multiplier) ?? speed.multiplier;
        break;
    }
    previousName = e.name;
  }

  return {
    facts: {
      graph: { ...panelFacts(graph), showAllData, showAllToggles },
      vegetationKey: panelFacts(vegetationKey),
      setup,
      speed,
      camera: null,
    },
    graphIntervals: graph.intervals,
  };
}

// Was the graph in view after a run: open when it ended (at `endedSeq`), or
// shown before `untilSeq` (the next run's start; null = no next run)?
export function graphAfter(intervals: readonly OpenInterval[], endedSeq: number, untilSeq: number | null): SeenFact {
  const openAtEnd = intervals.find((i) => i.shownSeq < endedSeq && (i.hiddenSeq === null || i.hiddenSeq > endedSeq));
  const hit =
    openAtEnd ?? intervals.find((i) => i.shownSeq > endedSeq && (untilSeq === null || i.shownSeq < untilSeq));
  return hit ? { seen: true, firstBy: hit.by, firstSeq: hit.shownSeq } : NOT_SEEN;
}
