// Wildfire's extractor (plan 010, unit C4): one record in, evidence items out.
// Pure: no DOM, no clock, no randomness; the same record gives the same items
// in the same order. For reports only: nothing in the page, the engine, the
// record or the learner state imports it (sims/reporting-boundary.test.ts).
//
// It reads wildfire's existing run and fact derivation, through design rule 2:
// completed runs (evidence/runs.ts with the adapter's lifecycle), each run's
// set-up (engine/facts/setup.ts readSetup), what differs between two runs
// (engine/facts/compare.ts differsBetween) and the graph's open intervals
// (engine/facts/view.ts foldView). A pair of runs is described by what differs
// between them, never as good or bad. Thinking and prediction text is never read;
// an opening answer's text (plan 010, C11) is carried onto its item as written,
// for the teacher, and read by no rule.

import {
  FRAME_OUTCOME_DIMENSION,
  WILDFIRE_IDEA_NODES,
  WILDFIRE_STATEMENTS,
  ZONE_VARIABLES,
  type EvidenceEntry,
  type RunSetupFacts,
  type StudentEventEntry,
  type ThinkingFrame,
} from "@hazbot/contracts";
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
  type Comparator,
  type CompletedRunRef,
  type Dimension,
  type DescriptorId,
  type EvidenceItem,
  type Extractor,
  type ItemDraft,
  type RecordRead,
  type RunView,
} from "@hazbot/reporting";
import { deriveRunCores } from "../../../evidence/runs";
import { upgradeEntry } from "../../../evidence/upgrade";
import { differsBetween } from "../../../engine/facts/compare";
import { readSetup } from "../../../engine/facts/setup";
import { foldView, type OpenInterval } from "../../../engine/facts/view";
import { wildfireRunLifecycle } from "../run-lifecycle";
import { wildfireDimensionOf } from "./dimensions";

export const WILDFIRE_SIM = "wildfire-model";

// The sparks of a run per zone, as engine/facts/setup.ts compares them
// (sameSparks: one list per zone in placement order, then any spark outside a zone).
const sparksKey = (s: RunSetupFacts): string =>
  JSON.stringify(
    s.zones
      .map((z) => s.sparks.filter((p) => p.zoneIndex === z.zoneIndex).map((p) => [p.x, p.y]))
      .concat([s.sparks.filter((p) => p.zoneIndex === null || p.zoneIndex >= s.zones.length).map((p) => [p.x, p.y])]),
  );

// Runs compared as the engine's facts compare them (differsBetween).
export const WILDFIRE_RUN_COMPARATOR: Comparator<RunSetupFacts> = {
  differsIn: (a, b) => differsBetween(a, b),
  valueOf: (c, setting) => {
    if ((ZONE_VARIABLES as readonly string[]).includes(setting)) {
      return JSON.stringify(c.zones.map((z) => z[setting as (typeof ZONE_VARIABLES)[number]]));
    }
    if (setting === "wind-speed") return String(c.wind.speed);
    if (setting === "wind-direction") return c.wind.speed === 0 ? "calm" : String(c.wind.direction);
    if (setting === "spark-position") return sparksKey(c);
    return "";
  },
};

// Zones within one run: their terrain, vegetation and drought, and where their
// sparks sit on the slope ("none" for a zone with no spark).
const ZONE_SETTINGS = [...ZONE_VARIABLES, "spark-position"] as const;
const zoneComparator = valuesComparator(ZONE_SETTINGS);
function zoneCases(s: RunSetupFacts): Readonly<Record<string, string>>[] {
  return s.zones.map((z) => {
    const positions = s.sparks.filter((p) => p.zoneIndex === z.zoneIndex).map((p) => p.position).sort();
    return {
      terrain: String(z.terrain),
      vegetation: String(z.vegetation),
      drought: String(z.drought),
      "spark-position": positions.length === 0 ? "none" : positions.join("+"),
    };
  });
}

const ZONE_PAIR: Readonly<Record<number, DescriptorId>> = {
  1: "ran-zones-differing-in-one-variable",
  2: "ran-zones-differing-in-two-variables",
};

const FRAMED: Readonly<Record<Dimension, DescriptorId>> = {
  materials: "touched-materials-in-a-framed-idea",
  space: "touched-space-in-a-framed-idea",
  time: "touched-time-in-a-framed-idea",
};

// Which statements compete: their nodes are joined by `competes-with` in plan
// 006's stores (packages/contracts/src/statements/wildfire-nodes.ts).
const NODE_OF = new Map<string, string>(WILDFIRE_STATEMENTS.map((s) => [s.id, s.nodeId]));
const KIND_OF_NODE = new Map<string, string>(WILDFIRE_STATEMENTS.map((s) => [s.nodeId, s.nodeKind]));
const COMPETES = new Map<string, readonly string[]>(WILDFIRE_IDEA_NODES.map((n) => [n.nodeId, n.competesWith]));
export function wildfireStatementsCompete(a: string, b: string): boolean {
  const na = NODE_OF.get(a);
  const nb = NODE_OF.get(b);
  if (na === undefined || nb === undefined || na === nb) return false;
  return (COMPETES.get(na) ?? []).includes(nb) || (COMPETES.get(nb) ?? []).includes(na);
}
const isMisconception = (id: string): boolean => {
  const n = NODE_OF.get(id);
  return n !== undefined && KIND_OF_NODE.get(n) === "misconception";
};

interface WildfireRun extends RunView<RunSetupFacts>, CompletedRunRef {}

function extract(record: RecordRead): EvidenceItem[] {
  const page = record.activity.page;
  const entries: EvidenceEntry[] = record.entries.map(upgradeEntry);
  const runs: WildfireRun[] = deriveRunCores(entries, wildfireRunLifecycle).map(({ core, start }) => ({
    run: core.run,
    startedSeq: core.startedSeq,
    endedSeq: core.endedSeq,
    page: core.rung,
    setup: readSetup(start.data),
  }));
  const pageRuns = runs.filter((r) => r.page === page);
  const events = entries.filter((e): e is StudentEventEntry => e.kind === "student-event" && e.rung === page);
  const drafts: ItemDraft[] = [];

  // Zones side by side within each run (E15).
  const zonesVaried = new Map<number, string[]>();
  for (const r of pageRuns) {
    const cases = zoneCases(r.setup);
    const varied = new Set<string>();
    summarise(cases, zoneComparator).pairs.forEach((p) => {
      p.differsIn.forEach((s) => varied.add(s));
      if (p.differsIn.length === 0) return;
      drafts.push({
        descriptor: ZONE_PAIR[p.differsIn.length] ?? "ran-zones-differing-in-several-variables",
        seqs: [r.startedSeq, r.endedSeq],
        act: r.startedSeq,
        key: `zones-${String.fromCharCode(97 + p.i)}-${String.fromCharCode(97 + p.j)}`,
        facets: { differsIn: p.differsIn },
      });
    });
    zonesVaried.set(r.run, ZONE_SETTINGS.filter((s) => varied.has(s)));
  }

  // Runs and sets of runs (E1, E13), and S1 from what each run varied.
  drafts.push(
    ...runSetDrafts(pageRuns, WILDFIRE_RUN_COMPARATOR, {
      dimensionOf: wildfireDimensionOf,
      variedWithin: (r) => zonesVaried.get(r.run) ?? [],
    }),
  );

  // Displays the student opened (E11, E12). Who opened it is the entry's actor:
  // a graph Hazbot opened does not count.
  let graphOpen = false;
  let keyOpen = false;
  for (const e of events) {
    if (e.name === "ChartTabShown") {
      if (!graphOpen && e.actor === "student") drafts.push({ descriptor: "opened-the-graph", seqs: [e.seq], act: e.seq, facets: { dimension: ["time"] } });
      graphOpen = true;
    } else if (e.name === "ChartTabHidden") graphOpen = false;
    else if (e.name === "GraphDataRangeToggled" && e.actor === "student") drafts.push({ descriptor: "toggled-the-graph-range", seqs: [e.seq], act: e.seq });
    else if (e.name === "VegetationKeyShown") {
      if (!keyOpen && e.actor === "student") drafts.push({ descriptor: "opened-the-vegetation-key", seqs: [e.seq], act: e.seq });
      keyOpen = true;
    } else if (e.name === "VegetationKeyHidden") keyOpen = false;
  }

  // Ideas built with the fill-in frame: which dimensions its choices touch
  // (the frame, never the words).
  const framed = (seq: number, frame: ThinkingFrame) => {
    const dims = new Map<Dimension, string[]>();
    const add = (d: Dimension | null, what: string) => {
      if (d !== null) dims.set(d, [...(dims.get(d) ?? []), what]);
    };
    add(wildfireDimensionOf(frame.variable), frame.variable);
    add(FRAME_OUTCOME_DIMENSION[frame.outcome], frame.outcome);
    for (const d of ["materials", "space", "time"] as const) {
      const what = dims.get(d);
      if (what) drafts.push({ descriptor: FRAMED[d], seqs: [seq], act: seq, facets: { dimension: [d], frame: what } });
    }
  };
  for (const e of entries) {
    if (e.rung !== page) continue;
    if (e.kind === "thinking" && e.frame !== null) framed(e.seq, e.frame);
    if (e.kind === "statement" && e.response === "wonder" && e.prediction !== null && e.prediction.frame !== null) framed(e.seq, e.prediction.frame);
  }

  // Statements and the thinking box (shared helpers).
  const graph = foldView(events).graphIntervals;
  const seenOverTime = (rs: readonly CompletedRunRef[], untilSeq: number): boolean =>
    rs.some((r) =>
      graph.some(
        (i: OpenInterval) => i.by === "student" && i.shownSeq < untilSeq && (i.hiddenSeq === null || i.hiddenSeq > r.startedSeq),
      ),
    );
  // Plan 020, unit PA4: by start seq, with an unfinished run's set-up read from its start entry (see flood's extractor).
  const setupOf = new Map(runs.map((r) => [r.startedSeq, r.setup]));
  const setupFor = (r: CompletedRunRef) => {
    const known = setupOf.get(r.startedSeq);
    if (known !== undefined) return known;
    const e = entries.find((x) => x.seq === r.startedSeq);
    return readSetup(e !== undefined && e.kind === "student-event" ? e.data : null);
  };
  const ctx = {
    page,
    runs,
    competes: wildfireStatementsCompete,
    isMisconception,
    bears: (kind: Parameters<typeof bearsOnClaimKind>[0], rs: readonly CompletedRunRef[], untilSeq: number) => {
      const setups = rs.map(setupFor);
      const groups = [summarise(setups, WILDFIRE_RUN_COMPARATOR), ...setups.map((s) => summarise(zoneCases(s), zoneComparator))];
      return bearsOnClaimKind(kind, groups, seenOverTime(rs, untilSeq));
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

export const wildfireExtractor: Extractor = { sim: WILDFIRE_SIM, extract };
