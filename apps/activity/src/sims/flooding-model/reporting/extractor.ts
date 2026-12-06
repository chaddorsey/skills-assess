// Flood's extractor (plan 010, unit C4): one record in, evidence items out.
// Pure: no DOM, no clock, no randomness. For reports only: nothing in the
// page, the engine, the record or the learner state imports it
// (sims/reporting-boundary.test.ts).
//
// Designed from the systems lens and limited to what flood's record holds
// (docs/completion/C1.md, "Flood"): the set-ups of completed runs (the
// existing lifecycle and run data, sims/flooding-model/run-lifecycle.ts and
// run-data.ts; no new derivation), and the student's own events for gauges,
// tabs, the time slider, map layers and levees. A display counts only when an
// event shows the student opened or moved it (actor "student"), never because
// it was on screen. A run's outcome is not read as a result: the record holds
// only the end state (C1, needs:flood-time-course); only the levees present at
// the end are read, as part of the run's set-up (plan 011 F3, decision D3). Flood has no statement entries yet; the
// shared statement helper is applied and finds none.

import { FLOOD_IDEA_NODES, FLOOD_STATEMENTS, type EvidenceEntry, type StudentEventEntry } from "@hazbot/contracts";
import {
  bearsOnClaimKind,
  itemsFromDrafts,
  openingDrafts,
  opinionDrafts,
  runSetDrafts,
  statementDrafts,
  summarise,
  thinkingDrafts,
  valuesComparator,
  type CompletedRunRef,
  type EvidenceItem,
  type Extractor,
  type ItemDraft,
  type RecordRead,
  type RunView,
} from "@hazbot/reporting";
import { deriveRunCores } from "../../../evidence/runs";
import { upgradeEntry } from "../../../evidence/upgrade";
import { createFloodRunTracker, floodRunLifecycle } from "../run-lifecycle";
import { FLOOD_SETTINGS, floodCase, floodDimensionOf, floodRunCase, type FloodCase } from "../facts/settings";

export { floodCase };

export const FLOOD_SIM = "flooding-model";

// Plan 011, F2: a run's case (its set-up as five strings) comes from the
// page-side module. Plan 011, F3 (the owner, 2026-12-02: "yes - same rule for
// the reports"): levees follow decision D3, as the page-side difference does:
// the Start list plus any levee present at the run's end (floodRunCase), so a
// levee placed mid-run IS a levee difference between two runs here too.
export const FLOOD_RUN_COMPARATOR = valuesComparator(FLOOD_SETTINGS);

// The parts ST-F-028 names that a student can set: the rain (amount or length),
// the water already in the ground, and the land (the time period's map).
const WHOLE_PARTS: readonly (readonly string[])[] = [["rain-amount", "storm-length"], ["starting-water-level"], ["time-period"]];

const MISCONCEPTION_STATEMENTS = new Set<string>(FLOOD_STATEMENTS.filter((s) => s.nodeKind === "misconception").map((s) => s.id));

// Which flood statements compete: their nodes are joined by `competes-with` in
// the store (packages/contracts/src/statements/flood-nodes.ts, plan 012 G5).
// Reports only: no page or chooser reads this.
const NODE_OF = new Map<string, string>(FLOOD_STATEMENTS.map((s) => [s.id, s.nodeId]));
const COMPETES = new Map<string, readonly string[]>(FLOOD_IDEA_NODES.map((n) => [n.nodeId, n.competesWith]));
export function floodStatementsCompete(a: string, b: string): boolean {
  const na = NODE_OF.get(a);
  const nb = NODE_OF.get(b);
  if (na === undefined || nb === undefined || na === nb) return false;
  return (COMPETES.get(na) ?? []).includes(nb) || (COMPETES.get(nb) ?? []).includes(na);
}

interface FloodRun extends RunView<FloodCase>, CompletedRunRef {}

const GAUGE = /^gauge\d+$/;
const TIME_COURSE_TABS = new Set(["graph"]);

function extract(record: RecordRead): EvidenceItem[] {
  const page = record.activity.page;
  const entries: EvidenceEntry[] = record.entries.map(upgradeEntry);
  const runs: FloodRun[] = deriveRunCores(entries, floodRunLifecycle).map(({ core, start, end }) => ({
    run: core.run,
    startedSeq: core.startedSeq,
    endedSeq: core.endedSeq,
    page: core.rung,
    setup: floodRunCase(start.data, end.data),
  }));
  const pageRuns = runs.filter((r) => r.page === page);
  const drafts: ItemDraft[] = [];

  drafts.push(...runSetDrafts(pageRuns, FLOOD_RUN_COMPARATOR, { dimensionOf: floodDimensionOf }));

  // S5: the first run by which the rain, the starting water level and the
  // land have each taken two values among the page's runs.
  const seen = new Map<string, Set<string>>(FLOOD_SETTINGS.map((s) => [s, new Set<string>()]));
  for (let k = 0; k < pageRuns.length; k++) {
    for (const s of FLOOD_SETTINGS) seen.get(s)!.add(pageRuns[k]!.setup[s]!);
    const varied = (s: string) => seen.get(s)!.size > 1;
    if (WHOLE_PARTS.every((part) => part.some(varied))) {
      const rs = pageRuns.slice(0, k + 1);
      drafts.push({
        descriptor: "varied-rain-ground-water-and-land-across-runs",
        seqs: rs.flatMap((r) => [r.startedSeq, r.endedSeq]),
        act: pageRuns[k]!.startedSeq,
        facets: { settings: FLOOD_SETTINGS.filter(varied) },
      });
      break;
    }
  }

  // Displays and places the student opened, moved or clicked. The run tracker
  // is replayed over the whole record so a pause is known to fall inside a run.
  const tracker = createFloodRunTracker();
  let tab: string | null = null;
  let firstGauge: { name: string; seq: number } | null = null;
  let secondGaugeSeen = false;
  // Seqs of the student's events that consulted a time course (graph, gauge, slider).
  const timeCourse: number[] = [];
  for (const e of entries) {
    if (e.kind !== "student-event") continue;
    const openSeq = tracker.openSeq;
    tracker.observe(e.name, e.data, e.seq);
    if (e.rung !== page) continue;
    const ev = e as StudentEventEntry;
    const student = ev.actor === "student";
    const value = (ev.data as { value?: unknown } | null | undefined)?.value;
    switch (ev.name) {
      case "SidePanelTabChanged": {
        const v = typeof value === "string" ? value : null;
        if (student && v !== null && v !== tab) {
          if (TIME_COURSE_TABS.has(v)) {
            drafts.push({ descriptor: "opened-the-graph", seqs: [ev.seq], act: ev.seq, facets: { dimension: ["time"] } });
            timeCourse.push(ev.seq);
          } else if (GAUGE.test(v)) {
            drafts.push({ descriptor: "opened-a-gauge", seqs: [ev.seq], act: ev.seq, facets: { dimension: ["space"], gauge: [v] } });
            timeCourse.push(ev.seq);
            if (firstGauge === null) firstGauge = { name: v, seq: ev.seq };
            else if (!secondGaugeSeen && firstGauge.name !== v) {
              secondGaugeSeen = true;
              drafts.push({
                descriptor: "opened-a-second-gauge",
                seqs: [firstGauge.seq, ev.seq],
                act: ev.seq,
                facets: { dimension: ["space"], gauge: [firstGauge.name, v] },
              });
            }
          }
        }
        if (v !== null) tab = v;
        break;
      }
      case "TimeSliderChanged":
        if (student) {
          drafts.push({ descriptor: "moved-the-time-slider", seqs: [ev.seq], act: ev.seq, facets: { dimension: ["time"] } });
          timeCourse.push(ev.seq);
        }
        break;
      case "SimulationStopped":
        if (student && openSeq !== null) drafts.push({ descriptor: "paused-a-run-midway", seqs: [openSeq, ev.seq], act: ev.seq });
        break;
      case "LeveeAdded":
      case "LeveeRemoved":
        if (student) drafts.push({ descriptor: "placed-or-removed-a-levee", seqs: [ev.seq], act: ev.seq, facets: { dimension: ["space"] } });
        break;
      case "SimulationClicked":
        if (student) drafts.push({ descriptor: "clicked-a-place-on-the-map", seqs: [ev.seq], act: ev.seq, facets: { dimension: ["space"] } });
        break;
      case "MapLayerChanged":
        if (student && value === "permeability") {
          drafts.push({ descriptor: "opened-the-permeability-layer", seqs: [ev.seq], act: ev.seq, facets: { dimension: ["materials"] } });
        } else if (student && typeof value === "string" && value !== "") {
          drafts.push({ descriptor: "opened-a-map-layer", seqs: [ev.seq], act: ev.seq, facets: { layer: [value] } });
        }
        break;
      case "PlacesLayerShow":
      case "POILayerShown":
        if (student) drafts.push({ descriptor: "opened-a-map-layer", seqs: [ev.seq], act: ev.seq, facets: { layer: [ev.name === "PlacesLayerShow" ? "places" : "points-of-interest"] } });
        break;
    }
  }

  // Statements through the shared helper. Which flood statements compete is
  // read from FLOOD_IDEA_NODES (plan 012, G5).
  const setupOf = new Map(runs.map((r) => [r.run, r.setup]));
  const ctx = {
    page,
    runs,
    competes: floodStatementsCompete,
    isMisconception: (id: string) => MISCONCEPTION_STATEMENTS.has(id),
    bears: (kind: Parameters<typeof bearsOnClaimKind>[0], rs: readonly CompletedRunRef[], untilSeq: number) => {
      const seenOverTime = rs.some((r) => timeCourse.some((s) => s > r.startedSeq && s < untilSeq));
      return bearsOnClaimKind(kind, [summarise(rs.map((r) => setupOf.get(r.run)!), FLOOD_RUN_COMPARATOR)], seenOverTime);
    },
  };
  drafts.push(...statementDrafts(entries, ctx), ...thinkingDrafts(entries, ctx));

  // Plan 010, C11: the opening's answers (shared helper), each marked whether
  // it was given before any run; bearing on no indicator.
  drafts.push(...openingDrafts(entries, { page, runs }));

  // Plan 012, G15b (the owner's ruling 10 of 2026-12-04): each opinion answer
  // ("Can't test -- this statement is an opinion."), described with no score,
  // bearing on no indicator.
  drafts.push(...opinionDrafts(entries, { page }));

  return itemsFromDrafts(record, drafts);
}

export const floodExtractor: Extractor = { sim: FLOOD_SIM, extract };
