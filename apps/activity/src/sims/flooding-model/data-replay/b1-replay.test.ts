import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  FLOOD_CLAIM_MAP,
  FLOOD_CLAIM_PATHS,
  FLOOD_PAGE_IDS,
  FLOOD_STORM_LENGTHS,
  MOVES,
  type AffordanceUseFacts,
  type ClaimEvidenceStates,
  type ClaimHeading,
  type ClaimRunPiece,
  type EvidenceEntry,
  type ExperienceFacts,
  type StudentEventEntry,
} from "@hazbot/contracts";
import { deriveAffordanceUse } from "../../../claims/affordances";
import { deriveExperiences } from "../../../claims/experiences";
import { deriveTransitionMenu } from "../../../claims/menu";
import { deriveClaimsWithinReach } from "../../../claims/reach";
import { deriveClaimStates } from "../../../claims/state";
import { createFloodTriggerReader } from "../../../engine/external/flood-triggers";
import { parseExport } from "../../../evidence/export";
import { deriveFloodFacts } from "../facts/fold";
import { createFloodRunTracker } from "../run-lifecycle";

// Plan 015, unit B1: every converted cohort record (unit B0, tools/flood-data/b0-convert.mjs) replayed through our
// flood readers: the facts fold, claim state, experiences, affordance use, reach and the menu (src/claims/), and the
// flood triggers (engine/external/flood-triggers.ts). Method and results: docs/analysis/flood-data/B1-replay.md.
//
// Gated, as unit E9's replay and B0's harness: runs only when HAZBOT_FLOOD_DATA names the data root
//   HAZBOT_FLOOD_DATA=/Users/chaddorsey/hazbot-data/flood npx vitest run --maxWorkers=3 src/sims/flooding-model/data-replay/b1-replay.test.ts
// Otherwise it reports itself skipped and reads and writes nothing.
//
// PRIVACY: records are pseudonymous student data, read in place. Nothing is printed per student. It writes, on the
// data side only (<root>/analysis/b1-out/): students.jsonl (per student, keyed by B0's opaque id: the inputs of units
// B2 and B3), b1-aggregates.json and curves.json (counts and model readings only, no ids). The repository gets numbers
// only through tools/flood-data/b1-tables.mjs, which writes counts of 1 to 4 as "fewer than 5".
//
// LENSES ON RUNS. Everything below except L1 is ANALYSIS ONLY: no product reader changes; the lenses are built by
// rewriting a copy of the record in this harness and handing it to the unchanged readers.
//  - L1: the record exactly as built; our readers count natural ends only (the owner's ruling of 2026-12-04).
//  - L2: an abandoned run (flood's lifecycle, as the fold tracks it per page) that carries an outcome at its cut, from
//    its abandoning SimulationEnded or else from the last SimulationStopped after its Start (B0's rule,
//    B0-converter.md section 6), is made readable: a synthetic SimulationEnded{reason: ByItself} carrying that outcome
//    is inserted just before the abandoning event, so the readers complete the run there. Seqs are doubled to make
//    room (synthetic = 2 x seq - 1); `abandoned` entries are dropped (no reader used here reads them). Every seq this
//    harness writes is mapped back to the record's own (ceil(seq / 2)).
//  - L2late: as L2, only abandoned runs cut at or after the hour the rain stopped (FLOOD_STORM_LENGTHS rainStopHour =
//    24 + 24 x the storm's days, plan 012 G7b; the run's storm from its Start payload).
//  - L3 "seen enough" (the owner's direction of 2026-12-05, plan 015): per claim, an abandoned run is made readable
//    only if its outcome at the cut meets that claim's seen-enough condition (CLAIM_SEEN below; B1-replay.md section 2
//    states each in words). Because the logs hold no time course, "past the peak" and "first flooding" are judged
//    against the flooded-area curve of the same page and settings, reconstructed from the cohort's own outcomes
//    (pauses, cuts and natural ends of levee-free runs; pass 1). Experiences use condition A (past the peak).

const ROOT = process.env.HAZBOT_FLOOD_DATA;
const MAP = FLOOD_CLAIM_MAP;
const PATHS = FLOOD_CLAIM_PATHS;
const PAGES: readonly string[] = FLOOD_PAGE_IDS;
const LENSES = ["L1", "L2", "L2late", "L3"] as const;
type Lens = (typeof LENSES)[number];
const TRIGGERS = ["run-started", "run-ended", "setting-changed", "graph-shown", "tab-shown", "map-layer-shown", "levee-added", "thinking-saved"] as const;

// Seen-enough groups (from each claim's `read` in reveal-flood.json; ST-F-002 reads ST-F-001's, its counterpart):
//  A past the peak: the cut came at or after the hour the same page and settings reach their largest flooded area.
//  B past the peak, and more than 1 acre flooded at the cut (ST-F-001: "one run that floods").
//  C after the rain stopped, and more than 1 acre still flooded at the cut (ST-F-009, ST-F-032: the line after the
//    rain ends).
//  D the flood came and went: past the peak and 1 acre or less flooded at the cut (the days flooded; ST-F-015, ST-F-026).
//  E past the peak, and a gauge's river depth above its baseline at the cut (claims that also read a gauge).
type Group = "A" | "B" | "C" | "D" | "E";
const GROUPS: readonly Group[] = ["A", "B", "C", "D", "E"];
const CLAIM_SEEN: Readonly<Record<string, Group>> = {
  "ST-F-001": "B", "ST-F-002": "B", "ST-F-004": "A", "ST-F-005": "A", "ST-F-006": "A", "ST-F-008": "A",
  "ST-F-009": "C", "ST-F-010": "E", "ST-F-011": "E", "ST-F-014": "A", "ST-F-015": "D", "ST-F-019": "A",
  "ST-F-020": "E", "ST-F-021": "A", "ST-F-023": "A", "ST-F-026": "D", "ST-F-027": "A", "ST-F-028": "A",
  "ST-F-029": "E", "ST-F-030": "A", "ST-F-031": "A", "ST-F-032": "C",
};
const FLOODED_ACRES = 1; // plan 012 G7c's threshold for a flooded hour

type Obj = Record<string, unknown>;
const outcomeOf = (e: StudentEventEntry | undefined): Obj | null => {
  const o = (e?.data as { outcome?: unknown } | undefined)?.outcome;
  return typeof o === "object" && o !== null ? (o as Obj) : null;
};
const numOf = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const strOf = (v: unknown): string | null => (typeof v === "string" ? v : null);
const stopHourOf = (days: number | null): number | null => (days === null ? null : (FLOOD_STORM_LENGTHS.find((l) => l.days === days)?.rainStopHour ?? null));
const RAIN_START_HOUR = FLOOD_STORM_LENGTHS[0].rainStartHour;
const pageEvents = (entries: readonly EvidenceEntry[], page: string) => entries.filter((e): e is StudentEventEntry => e.kind === "student-event" && e.rung === page);
const keyOf = (page: string, start: StudentEventEntry | undefined | null): string | null => {
  const d = (start?.data ?? null) as Obj | null;
  if (!d) return null;
  const r = strOf(d.rainIntensity);
  const s = numOf(d.stormDuration);
  const w = strOf(d.startingWaterLevel);
  return r === null || s === null || w === null ? null : `${page}|${r}|${s}|${w}`;
};
const gaugeUp = (o: Obj | null): boolean => {
  if (!o) return false;
  const base = (o.baselineGaugeReadings as { gaugeIndex?: number; riverDepth?: number }[] | undefined) ?? [];
  const fin = (o.finalGaugeReadings as { gaugeIndex?: number; riverDepth?: number }[] | undefined) ?? [];
  return fin.some((f) => {
    const b = base.find((x) => x.gaugeIndex === f.gaugeIndex)?.riverDepth;
    return typeof f.riverDepth === "number" && typeof b === "number" && f.riverDepth > b;
  });
};

// ---- Pass 1: the flooded-area curve of each page and settings, from the cohort's own outcomes.
interface Obs { key: string; hour: number; area: number }
function observations(entries: readonly EvidenceEntry[]): Obs[] {
  const out: Obs[] = [];
  for (const page of PAGES) {
    const tr = createFloodRunTracker();
    let start: StudentEventEntry | null = null;
    let leveeSince = false;
    for (const e of pageEvents(entries, page)) {
      const open = tr.openSeq !== null;
      const t = tr.observe(e.name, e.data, e.seq);
      if (t.kind === "started") {
        start = e;
        leveeSince = false;
        continue;
      }
      if (e.name === "LeveeAdded") leveeSince = true;
      if (!open || start === null) continue;
      if (e.name !== "SimulationStopped" && e.name !== "SimulationEnded") continue;
      const levees = ((start.data as Obj | undefined)?.levees as unknown[] | undefined)?.length ?? 0;
      if (levees > 0 || leveeSince) continue;
      const o = outcomeOf(e);
      const h = numOf(o?.timeInHours);
      const a = numOf(o?.floodAreaAcres);
      const k = keyOf(page, start);
      if (k !== null && h !== null && a !== null) out.push({ key: k, hour: h, area: a });
    }
  }
  return out;
}
interface Curve { readonly key: string; readonly n: number; readonly hours: number; readonly peakHour: number; readonly peakArea: number; readonly bracketed: boolean; readonly firstFloodHour: number | null; readonly cellsWithOneValue: number; readonly cells: number }
function curvesOf(obs: readonly Obs[]): Map<string, Curve> {
  const by = new Map<string, Map<number, number[]>>();
  for (const o of obs) {
    const m = by.get(o.key) ?? new Map<number, number[]>();
    (m.get(o.hour) ?? m.set(o.hour, []).get(o.hour)!).push(o.area);
    by.set(o.key, m);
  }
  const out = new Map<string, Curve>();
  for (const key of [...by.keys()].sort()) {
    const m = by.get(key)!;
    const hours = [...m.keys()].sort((a, b) => a - b);
    const med = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) / 2)]!;
    let peakHour = hours[0]!;
    let peakArea = -1;
    for (const h of hours) if (med(m.get(h)!) > peakArea) [peakHour, peakArea] = [h, med(m.get(h)!)];
    const bracketed = hours.some((h) => h > peakHour && med(m.get(h)!) < peakArea);
    const ff = hours.find((h) => med(m.get(h)!) > FLOODED_ACRES) ?? null;
    let one = 0;
    for (const h of hours) if (new Set(m.get(h)!.map((x) => x.toFixed(2))).size === 1) one++;
    out.set(key, { key, n: [...m.values()].reduce((s, x) => s + x.length, 0), hours: hours.length, peakHour, peakArea, bracketed, firstFloodHour: ff, cellsWithOneValue: one, cells: hours.length });
  }
  return out;
}

// ---- Abandoned runs and their cut (B0's outcome rule, kept identical so the counts reconcile with B0).
type Phase = "no-outcome" | "hours-unknown" | "storm-unknown" | "before-rain" | "during-rain" | "after-rain";
interface Cut {
  readonly page: string;
  readonly startedSeq: number;
  readonly endedSeq: number;
  readonly source: "ended-outcome" | "last-stopped-outcome" | "none";
  readonly outcome: Obj | null;
  readonly hours: number | null;
  readonly stormDays: number | null;
  readonly phase: Phase;
  readonly area: number | null;
  readonly key: string | null;
  readonly seen: Record<Group, boolean>;
  readonly pastFirstFlood: boolean | null;
}

// Whether an outcome (at a cut or a pause) meets each seen-enough group, for a run with this key and storm.
function seenOf(o: Obj | null, key: string | null, stormDays: number | null, curves: ReadonlyMap<string, Curve>): Record<Group, boolean> {
  const none = { A: false, B: false, C: false, D: false, E: false };
  const h = numOf(o?.timeInHours);
  const area = numOf(o?.floodAreaAcres);
  if (!o || h === null || area === null) return none;
  const stop = stopHourOf(stormDays);
  const c = key === null ? undefined : curves.get(key);
  let past = false;
  if (c) {
    if (c.peakArea <= FLOODED_ACRES) past = stop !== null && h >= stop; // a storm that never floods: the whole storm seen
    else past = h >= (c.bracketed ? c.peakHour : Math.max(c.peakHour, stop ?? Number.POSITIVE_INFINITY));
  }
  const flooded = area > FLOODED_ACRES;
  return { A: past, B: past && flooded, C: stop !== null && h >= stop && flooded, D: past && !flooded && (c?.peakArea ?? 0) > FLOODED_ACRES, E: past && gaugeUp(o) };
}

function cutsOf(entries: readonly EvidenceEntry[], curves: ReadonlyMap<string, Curve>): Cut[] {
  const out: Cut[] = [];
  const bySeq = new Map(entries.map((e) => [e.seq, e]));
  for (const page of PAGES) {
    const events = pageEvents(entries, page);
    const f = deriveFloodFacts(entries, page);
    for (const ab of f.abandoned) {
      const end = bySeq.get(ab.endedSeq) as StudentEventEntry;
      const start = bySeq.get(ab.startedSeq) as StudentEventEntry;
      let o = end.name === "SimulationEnded" ? outcomeOf(end) : null;
      let source: Cut["source"] = o ? "ended-outcome" : "none";
      if (!o) {
        const stop = [...events].reverse().find((x) => x.seq > ab.startedSeq && x.seq < ab.endedSeq && x.name === "SimulationStopped");
        o = outcomeOf(stop);
        if (o) source = "last-stopped-outcome";
      }
      const hours = numOf(o?.timeInHours);
      const stormDays = numOf((start.data as Obj | undefined)?.stormDuration);
      const stop = stopHourOf(stormDays);
      let phase: Phase;
      if (!o) phase = "no-outcome";
      else if (hours === null) phase = "hours-unknown";
      else if (hours < RAIN_START_HOUR) phase = "before-rain";
      else if (stop === null) phase = "storm-unknown";
      else phase = hours < stop ? "during-rain" : "after-rain";
      const key = keyOf(page, start);
      const ff = key === null ? null : (curves.get(key)?.firstFloodHour ?? null);
      out.push({
        page, startedSeq: ab.startedSeq, endedSeq: ab.endedSeq, source, outcome: o, hours, stormDays, phase,
        area: numOf(o?.floodAreaAcres), key, seen: seenOf(o, key, stormDays, curves),
        pastFirstFlood: hours === null || key === null || !curves.has(key) ? null : ff === null ? false : hours >= ff,
      });
    }
  }
  return out;
}

// The record a lens (or an L3 group) reads. L1: the record itself. Others: see the header.
type Variant = "L1" | "L2" | "L2late" | Group;
function lensEntries(entries: readonly EvidenceEntry[], cuts: readonly Cut[], v: Variant): EvidenceEntry[] {
  if (v === "L1") return [...entries];
  const keep = (c: Cut) => c.outcome !== null && (v === "L2" ? true : v === "L2late" ? c.phase === "after-rain" : c.seen[v]);
  const before = new Map(cuts.filter(keep).map((c) => [c.endedSeq, c.outcome!]));
  const out: EvidenceEntry[] = [];
  for (const e of entries) {
    if (e.kind === "abandoned") continue;
    const o = before.get(e.seq);
    if (o) {
      out.push({ seq: 2 * e.seq - 1, at: e.at, rung: e.rung, kind: "student-event", name: "SimulationEnded", data: { reason: "ByItself", outcome: o }, actor: "student", causeSeq: null, assistance: "unaided", supportSeq: null } as unknown as EvidenceEntry);
    }
    out.push({ ...e, seq: 2 * e.seq } as EvidenceEntry);
  }
  return out;
}

// ---- Time of a piece (the record seq at which it exists), for the state at a moment.
const runPieceT = (p: ClaimRunPiece): number => (p.kind === "runs" ? Math.max(p.runs[0].endedSeq, p.runs[1].endedSeq) : p.run.endedSeq);
const runPiecePage = (p: ClaimRunPiece): string => (p.kind === "runs" ? p.runs[0].page : p.run.page);
const runPieceRuns = (p: ClaimRunPiece) => (p.kind === "runs" ? [p.runs[0], p.runs[1]] : [p.run]);
const seqT = (p: { seq: number }) => p.seq;
const hAt = <P,>(h: ClaimHeading<P>, tOf: (p: P) => number, t: number): ClaimHeading<P> => (h.derivable ? { ...h, pieces: h.pieces.filter((p) => tOf(p) <= t) } : h);
const firstT = <P,>(h: ClaimHeading<P>, tOf: (p: P) => number): number | null => (h.derivable && h.pieces.length > 0 ? Math.min(...h.pieces.map(tOf)) : null);

interface PageOut {
  readonly visits: number;
  readonly reachEver: string[];
  readonly reachAtEntry: string[];
  readonly produced: Record<string, number>; // claim -> pieces on the page
  readonly consulted: string[];
  readonly nothing: string[];
  readonly experiences: string[];
  readonly menu: Record<string, [boolean, boolean, boolean, boolean]>; // move -> offered, usable (chooser off), offered, usable (chooser on)
}
interface LensOut {
  readonly claimFirstProduced: Record<string, number>;
  readonly claimFirstConsulted: Record<string, number>;
  readonly expFirst: Record<string, number>;
  readonly pages: Record<string, PageOut>;
}

// Reach, menus and per-page headings for one lens, from its readers' outputs. `entries` gives the page visits.
function readLens(entries: readonly EvidenceEntry[], states: ClaimEvidenceStates, exps: ExperienceFacts, aff: AffordanceUseFacts, back: (seq: number) => number): LensOut {
  const statesAt = (t: number): ClaimEvidenceStates => ({
    ...states,
    claims: states.claims.map((c) => ({ ...c, predicted: hAt(c.predicted, seqT, t), produced: hAt(c.produced, runPieceT, t), consulted: hAt(c.consulted, seqT, t), stated: hAt(c.stated, seqT, t) })),
  });
  const expAt = (t: number): ExperienceFacts => ({
    ...exps,
    experiences: exps.experiences.map((x) => (x.observable ? { ...x, pieces: x.pieces.filter((p) => Math.max(...p.seqs) <= t) } : x)),
    skills: exps.skills.map((x) => (x.observable ? { ...x, pieces: x.pieces.filter((p) => Math.max(...p.seqs) <= t) } : x)),
  });
  const affAt = (t: number): AffordanceUseFacts => ({
    ...aff,
    affordances: aff.affordances.map((a) => {
      if (!a.observable) return a;
      const pieces = a.pieces.filter((p) => p.seq <= t);
      return { ...a, pieces, used: pieces.length > 0 };
    }),
  });

  // The moments at which anything reach or the menu reads can change: the first piece of every heading, experience
  // and affordance (pieces only accumulate as the record grows, and each reader is causal).
  const firsts: number[] = [];
  const claimFirstProduced: Record<string, number> = {};
  const claimFirstConsulted: Record<string, number> = {};
  for (const c of states.claims) {
    const p = firstT(c.produced, runPieceT);
    const k = firstT(c.consulted, seqT);
    for (const t of [p, k, firstT(c.stated, seqT), firstT(c.predicted, seqT)]) if (t !== null) firsts.push(t);
    if (p !== null) claimFirstProduced[c.id] = back(p);
    if (k !== null) claimFirstConsulted[c.id] = back(k);
  }
  const expFirst: Record<string, number> = {};
  for (const x of [...exps.experiences, ...exps.skills]) {
    if (!x.observable || x.pieces.length === 0) continue;
    const t = Math.min(...x.pieces.map((p) => Math.max(...p.seqs)));
    firsts.push(t);
    expFirst[x.id] = back(t);
  }
  for (const a of aff.affordances) if (a.observable && a.pieces.length > 0) firsts.push(Math.min(...a.pieces.map((p) => p.seq)));
  const moments = [...new Set(firsts)].sort((a, b) => a - b);

  const visits: { page: string; start: number; end: number }[] = [];
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i]!;
    if (e.kind !== "rung") continue;
    let j = i + 1;
    while (j < entries.length && entries[j]!.kind !== "rung") j++;
    visits.push({ page: e.enteredRung, start: e.seq, end: entries[j - 1]!.seq });
  }

  const pages: Record<string, PageOut> = {};
  for (const page of PAGES) {
    if (!entries.some((e) => e.kind === "student-event" && e.rung === page)) continue;
    const vs = visits.filter((v) => v.page === page);
    const reachEver = new Set<string>();
    let reachAtEntry: string[] | null = null;
    const menu: Record<string, [boolean, boolean, boolean, boolean]> = {};
    for (const v of vs) {
      for (const t of [v.start, ...moments.filter((m) => m > v.start && m <= v.end)]) {
        const ex = expAt(t);
        const reach = deriveClaimsWithinReach(MAP, PATHS, statesAt(t), ex, page);
        if (reachAtEntry === null) reachAtEntry = [...reach.withinReach];
        const af = affAt(t);
        for (const id of reach.withinReach) {
          reachEver.add(id);
          for (const [i, floodProposals] of [[0, false], [2, true]] as const) {
            const m = deriveTransitionMenu(MAP, PATHS, reach, id, { affordanceUse: af, experiences: ex, ...(floodProposals ? { floodProposals: true } : {}) });
            for (const item of m.items) {
              const row = (menu[item.move] ??= [false, false, false, false]);
              row[i] = true;
              if (item.notNow.length === 0) row[i + 1] = true;
            }
          }
        }
      }
    }
    const produced: Record<string, number> = {};
    const consulted: string[] = [];
    const nothing: string[] = [];
    for (const c of states.claims) {
      const pr = c.produced.derivable ? c.produced.pieces.filter((p) => runPiecePage(p) === page).length : 0;
      if (pr > 0) produced[c.id] = pr;
      const co = c.consulted.derivable && c.consulted.pieces.some((p) => p.page === page);
      if (co) consulted.push(c.id);
      const st = c.stated.derivable && c.stated.pieces.some((p) => p.page === page);
      const pd = c.predicted.derivable && c.predicted.pieces.some((p) => p.page === page);
      if (pr === 0 && !co && !st && !pd) nothing.push(c.id);
    }
    const experiences = [...exps.experiences, ...exps.skills].filter((x) => x.observable && x.pieces.some((p) => p.page === page)).map((x) => x.id);
    pages[page] = { visits: vs.length, reachEver: [...reachEver].sort(), reachAtEntry: reachAtEntry ?? [], produced, consulted, nothing, experiences, menu };
  }
  return { claimFirstProduced, claimFirstConsulted, expFirst, pages };
}

// Triggers (as built: per page visit) per page.
function triggersOf(entries: readonly EvidenceEntry[]) {
  const reader = createFloodTriggerReader();
  const per: Record<string, Record<string, number>> = {};
  for (const e of entries) {
    const t = reader.read(e);
    if (t !== null && e.rung !== null && PAGES.includes(e.rung)) {
      const row = (per[e.rung] ??= {});
      row[t] = (row[t] ?? 0) + 1;
    }
  }
  return per;
}

// The displays each claim's reveal reads (G3 `read`, a counterpart's for a misconception pointing at one) that an
// event can show: graph, gauge1..3, maps (map layer), time-slider.
function displaysOf(id: string): string[] {
  let r = MAP.claims.find((c) => c.id === id)!.reveal;
  if (r.kind === "see-counterpart") r = MAP.claims.find((c) => c.id === (r as { counterpart: string }).counterpart)!.reveal;
  return r.kind === "conditions" ? [...new Set(r.read.map((x) => x.display))].sort() : [];
}

// "Attended" signals for one run of a piece (record seqs of L1), for claim group g. Window: from the run's Start to the
// next run Start on the page (the lifecycle's) or the end of that visit, whichever comes first.
type Signal = "display" | "slider" | "pause" | "return";
function signalsFor(
  entries: readonly EvidenceEntry[],
  page: string,
  startedSeq: number,
  endedSeq: number,
  displays: readonly string[],
  g: Group,
  ctx: { visitEnd: (seq: number) => number; laterRunVisit: (page: string, afterSeq: number) => boolean; startsOn: (page: string) => number[]; keyOfStart: (seq: number) => { key: string | null; storm: number | null } },
  curves: ReadonlyMap<string, Curve>,
): Set<Signal> {
  const s = new Set<Signal>();
  const nextStart = ctx.startsOn(page).find((x) => x > startedSeq) ?? Number.POSITIVE_INFINITY;
  const until = Math.min(nextStart, ctx.visitEnd(endedSeq));
  const { key, storm } = ctx.keyOfStart(startedSeq);
  for (const e of entries) {
    if (e.kind !== "student-event" || e.rung !== page || e.seq <= startedSeq || e.seq > until) continue;
    const value = (e.data as { value?: unknown } | null | undefined)?.value;
    if (e.name === "SidePanelTabChanged" && typeof value === "string" && displays.includes(value)) s.add("display");
    if (e.name === "MapLayerChanged" && displays.includes("maps")) s.add("display");
    if (e.name === "TimeSliderChanged") s.add("slider");
    if (e.name === "SimulationStopped" && e.seq < endedSeq && seenOf(outcomeOf(e), key, storm, curves)[g]) s.add("pause");
  }
  if (ctx.laterRunVisit(page, endedSeq)) s.add("return");
  return s;
}

const quart = (xs: readonly number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const q = (p: number): number | null => {
    if (s.length === 0) return null;
    const i = (s.length - 1) * p;
    const lo = Math.floor(i);
    const hi = Math.ceil(i);
    return Math.round((s[lo]! + (s[hi]! - s[lo]!) * (i - lo)) * 1000) / 1000;
  };
  return { n: s.length, min: s[0] ?? null, q1: q(0.25), median: q(0.5), q3: q(0.75), max: s[s.length - 1] ?? null, sum: Math.round(s.reduce((a, b) => a + b, 0) * 1000) / 1000 };
};
const bump = (o: Record<string, number>, k: string, by = 1) => (o[k] = (o[k] ?? 0) + by);
const sorted = <T,>(o: Record<string, T>): Record<string, T> => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]!]));

describe.skipIf(!ROOT)("B1: replay of the converted flood records through our readers (HAZBOT_FLOOD_DATA)", () => {
  it("reads every record under four lenses; writes per-student results and aggregates on the data side only", () => {
    const recDir = path.join(ROOT!, "analysis", "records");
    const outDir = path.join(ROOT!, "analysis", "b1-out");
    const keyLines = readFileSync(path.join(recDir, "key.csv"), "utf8").trim().split("\n");
    const oi = keyLines[0]!.split(",").indexOf("opaque");
    const opaques = keyLines.slice(1).map((l) => l.split(",")[oi]!).sort();

    // Load and parse every record once.
    const recs: { o: string; entries: EvidenceEntry[] }[] = [];
    let refusals = 0;
    for (const o of opaques) {
      const text = readFileSync(path.join(recDir, o, "record.jsonl"), "utf8");
      if (text.trim() === "") continue;
      try {
        recs.push({ o, entries: parseExport(text).entries });
      } catch {
        refusals++;
      }
    }

    // Pass 1: curves.
    const curves = curvesOf(recs.flatMap((r) => observations(r.entries)));

    const students: string[] = [];
    const studentsAny: Record<string, number> = {};
    const studentsStarted: Record<string, number> = {};
    const mk = <T,>(f: () => T) => Object.fromEntries(LENSES.map((l) => [l, f()])) as Record<Lens, T>;
    const exp = mk<Record<string, Record<string, number>>>(() => ({}));
    const expOverall = mk<Record<string, number>>(() => ({}));
    const claim = mk<Record<string, Record<string, Record<string, number>>>>(() => ({}));
    const claimOverall = mk<Record<string, Record<string, number>>>(() => ({}));
    const anyExp = mk<Record<string, number>>(() => ({}));
    const reachProduced = mk<Record<string, Record<string, number>>>(() => ({}));
    const menuAgg = mk<Record<string, Record<string, [number, number, number, number]>>>(() => ({}));
    const runsRead = mk<Record<string, number>>(() => ({}));
    const studentsWithRun = mk<Record<string, number>>(() => ({}));
    const runsReadGroup: Record<string, Record<string, number>> = {};
    const trig: Record<string, Record<string, number[]>> = {};
    const trigL2RunEnded: Record<string, number> = {};
    const factsVsTriggers: Record<string, Record<string, number>> = {};
    const cutAgg: Record<string, Record<string, number>> = {};
    const cutHours: Record<string, Record<string, number[]>> = {};
    const attended: Record<string, Record<string, number>> = {};
    const attendedPage: Record<string, Record<string, Record<string, number>>> = {};
    const proxy: Record<string, Record<string, number>> = {};
    const notDerivable: Record<string, string> = {};
    let studentPages = 0;

    for (const { o, entries } of recs) {
      const cuts = cutsOf(entries, curves);
      const bySeq = new Map(entries.map((e) => [e.seq, e]));
      const variants = new Map<Variant, EvidenceEntry[]>();
      for (const v of ["L1", "L2", "L2late", ...GROUPS] as Variant[]) variants.set(v, lensEntries(entries, cuts, v));
      const derived = new Map<Variant, { states: ClaimEvidenceStates; exps: ExperienceFacts; aff: AffordanceUseFacts }>();
      for (const [v, le] of variants) derived.set(v, { states: deriveClaimStates(le, MAP)!, exps: deriveExperiences(le, MAP)!, aff: deriveAffordanceUse(le, "flooding-model") });
      // L3: each claim's produced heading from its own group's record; everything else from group A's.
      const a = derived.get("A")!;
      const l3States: ClaimEvidenceStates = { ...a.states, claims: a.states.claims.map((c) => ({ ...c, produced: derived.get(CLAIM_SEEN[c.id]!)!.states.claims.find((x) => x.id === c.id)!.produced })) };
      const lensOut = {} as Record<Lens, LensOut>;
      for (const lens of LENSES) {
        const back = lens === "L1" ? (s: number) => s : (s: number) => Math.ceil(s / 2);
        const d = lens === "L3" ? { states: l3States, exps: a.exps, aff: a.aff } : derived.get(lens)!;
        lensOut[lens] = readLens(variants.get(lens === "L3" ? "A" : lens)!, d.states, d.exps, d.aff, back);
      }
      for (const c of derived.get("L1")!.states.claims) if (!c.produced.derivable) notDerivable[c.id] = c.produced.reasons.map((r) => r.what).join("; ");
      // Runs each lens reads, per page.
      for (const page of PAGES) {
        for (const v of ["L1", "L2", "L2late", ...GROUPS] as Variant[]) {
          const n = deriveFloodFacts(variants.get(v)!, page).runs.length;
          bump((runsReadGroup[v] ??= {}), page, n);
          if (v === "L1" || v === "L2" || v === "L2late" || v === "A") {
            const lens: Lens = v === "A" ? "L3" : v;
            bump(runsRead[lens], page, n);
            if (n > 0) bump(studentsWithRun[lens], page);
          }
        }
      }
      const trigs = triggersOf(entries);
      {
        const r = createFloodTriggerReader();
        for (const e of variants.get("L2")!) if (r.read(e) === "run-ended" && e.rung) bump(trigL2RunEnded, e.rung);
      }

      const visitsOf: Record<string, [number, number][]> = {};
      for (let i = 0; i < entries.length; i++) {
        const e = entries[i]!;
        if (e.kind !== "rung") continue;
        let j = i + 1;
        while (j < entries.length && entries[j]!.kind !== "rung") j++;
        (visitsOf[e.enteredRung] ??= []).push([e.seq, entries[j - 1]!.seq]);
      }
      const startsOn: Record<string, number[]> = {};
      for (const page of PAGES) {
        const tr = createFloodRunTracker();
        startsOn[page] = pageEvents(entries, page).flatMap((e) => (tr.observe(e.name, e.data, e.seq).kind === "started" ? [e.seq] : []));
      }
      const ctx = {
        visitEnd: (seq: number) => Object.values(visitsOf).flat().find(([s, e]) => s <= seq && seq <= e)?.[1] ?? seq,
        laterRunVisit: (page: string, afterSeq: number) => {
          const end = Object.values(visitsOf).flat().find(([s, e]) => s <= afterSeq && afterSeq <= e)?.[1] ?? afterSeq;
          return (visitsOf[page] ?? []).some(([s, e]) => s > end && startsOn[page]!.some((x) => x >= s && x <= e));
        },
        startsOn: (page: string) => startsOn[page] ?? [],
        keyOfStart: (seq: number) => {
          const st = bySeq.get(seq) as StudentEventEntry | undefined;
          return { key: st?.rung ? keyOf(st.rung, st) : null, storm: numOf((st?.data as Obj | undefined)?.stormDuration) };
        },
      };

      // Attended, per claim, among students with L3 exposure (pieces under L3's produced heading).
      const attOut: Record<string, string[]> = {};
      for (const c of l3States.claims) {
        if (!c.produced.derivable || c.produced.pieces.length === 0) continue;
        const g = CLAIM_SEEN[c.id]!;
        const disp = displaysOf(c.id);
        const sig = new Set<Signal>();
        const perPage: Record<string, Set<Signal>> = {};
        for (const p of c.produced.pieces) {
          for (const r of runPieceRuns(p)) {
            const ss = signalsFor(entries, r.page, Math.ceil(r.startedSeq / 2), Math.ceil(r.endedSeq / 2), disp, g, ctx, curves);
            const pp = (perPage[r.page] ??= new Set());
            for (const s of ss) {
              sig.add(s);
              pp.add(s);
            }
          }
        }
        const row = (attended[c.id] ??= {});
        bump(row, "exposed");
        for (const s of ["display", "slider", "pause", "return"] as Signal[]) if (sig.has(s)) bump(row, s);
        if (sig.size > 0) bump(row, "any");
        if (sig.has("display") || sig.has("slider") || sig.has("pause")) bump(row, "anyOnPage");
        attOut[c.id] = [...sig].sort();
        for (const [pg, ss] of Object.entries(perPage)) {
          const pr = ((attendedPage[pg] ??= {})[c.id] ??= {});
          bump(pr, "exposed");
          if (ss.size > 0) bump(pr, "any");
        }
      }

      // Analysis-only proxy for EXP-F-saw-flood-after-rain: an outcome (pause, cut or natural end) after the open
      // run's rain stopped with more than 1 acre flooded.
      for (const page of PAGES) {
        const events = pageEvents(entries, page);
        if (events.length === 0) continue;
        studentPages++;
        bump(studentsAny, page);
        const f = deriveFloodFacts(entries, page);
        const lifecycleStarts = f.runs.length + f.abandoned.length + (f.inProgress ? 1 : 0);
        if (lifecycleStarts > 0) bump(studentsStarted, page);
        const t = trigs[page] ?? {};
        for (const k of TRIGGERS) ((trig[page] ??= {})[k] ??= []).push(t[k] ?? 0);
        const fv = (factsVsTriggers[page] ??= {});
        bump(fv, "factsRunStarts", lifecycleStarts);
        bump(fv, "triggerRunStarted", t["run-started"] ?? 0);
        bump(fv, "factsCompleted", f.runs.length);
        bump(fv, "triggerRunEnded", t["run-ended"] ?? 0);
        if ((t["run-started"] ?? 0) !== lifecycleStarts) bump(fv, "studentPagesStartsDiffer");
        if ((t["run-ended"] ?? 0) !== f.runs.length) bump(fv, "studentPagesEndsDiffer");
        if ((t["run-started"] ?? 0) !== lifecycleStarts || (t["run-ended"] ?? 0) !== f.runs.length) bump(fv, "studentPagesAnyDiffer");
        bump(fv, "visits", visitsOf[page]?.length ?? 0);
        if ((visitsOf[page]?.length ?? 0) > 1) bump(fv, "studentPagesMoreThanOneVisit");

        const tr = createFloodRunTracker();
        let start: StudentEventEntry | null = null;
        const px = { any: false, naturalEnd: false, pause: false };
        for (const e of events) {
          const open = tr.openSeq !== null;
          const tt = tr.observe(e.name, e.data, e.seq);
          if (tt.kind === "started") start = e;
          if (!open || start === null || (e.name !== "SimulationStopped" && e.name !== "SimulationEnded")) continue;
          const oc = outcomeOf(e);
          const h = numOf(oc?.timeInHours);
          const stop = stopHourOf(numOf((start.data as Obj | undefined)?.stormDuration));
          if (h === null || stop === null || h < stop || (numOf(oc?.floodAreaAcres) ?? 0) <= FLOODED_ACRES) continue;
          px.any = true;
          if (tt.kind === "completed") px.naturalEnd = true;
          if (e.name === "SimulationStopped") px.pause = true;
        }
        const pr = (proxy[page] ??= {});
        if (px.any) bump(pr, "any");
        if (px.naturalEnd) bump(pr, "naturalEnd");
        if (px.pause) bump(pr, "pause");

        for (const lens of LENSES) {
          const po = lensOut[lens].pages[page];
          if (!po) continue;
          for (const x of po.experiences) bump((exp[lens][page] ??= {}), x);
          if (po.experiences.length > 0) bump(anyExp[lens], page);
          const rp = (reachProduced[lens][page] ??= {});
          const prodIds = Object.keys(po.produced);
          if (po.reachEver.length > 0) bump(rp, "reachStudents");
          if (prodIds.length > 0) bump(rp, "producedStudents");
          if (po.reachEver.some((id) => prodIds.includes(id))) bump(rp, "reachedAndProducedStudents");
          bump(rp, "reachClaimsSum", po.reachEver.length);
          bump(rp, "producedClaimsSum", prodIds.length);
          bump(rp, "reachedAndProducedClaimsSum", po.reachEver.filter((id) => prodIds.includes(id)).length);
          for (const c of MAP.claims) {
            const row = ((claim[lens][page] ??= {})[c.id] ??= {});
            if (po.reachEver.includes(c.id)) bump(row, "reach");
            if (po.reachAtEntry.includes(c.id)) bump(row, "reachAtEntry");
            if (po.produced[c.id]) {
              bump(row, "produced");
              bump(row, "pieces", po.produced[c.id]!);
            }
            if (po.consulted.includes(c.id)) bump(row, "consulted");
            if (po.nothing.includes(c.id)) bump(row, "nothing");
            if (po.reachEver.includes(c.id) && po.produced[c.id]) bump(row, "reachAndProduced");
          }
          for (const [move, v] of Object.entries(po.menu)) {
            const row = ((menuAgg[lens][page] ??= {})[move] ??= [0, 0, 0, 0]);
            v.forEach((b, i) => {
              if (b) row[i]!++;
            });
          }
        }
      }
      for (const lens of LENSES) {
        const lo = lensOut[lens];
        for (const x of Object.keys(lo.expFirst)) bump(expOverall[lens], x);
        if (Object.keys(lo.expFirst).length > 0) bump(anyExp[lens], "all");
        const pages = Object.values(lo.pages);
        for (const c of MAP.claims) {
          const row = (claimOverall[lens][c.id] ??= {});
          if (pages.some((p) => p.reachEver.includes(c.id))) bump(row, "reach");
          if (lo.claimFirstProduced[c.id] !== undefined) bump(row, "produced");
          if (lo.claimFirstConsulted[c.id] !== undefined) bump(row, "consulted");
          if (pages.every((p) => p.nothing.includes(c.id))) bump(row, "nothing");
          bump(row, "pieces", pages.reduce((s, p) => s + (p.produced[c.id] ?? 0), 0));
        }
        const rp = (reachProduced[lens].all ??= {});
        const reachAny = pages.some((p) => p.reachEver.length > 0);
        if (reachAny) bump(rp, "reachStudents");
        if (Object.keys(lo.claimFirstProduced).length > 0) bump(rp, "producedStudents");
      }
      for (const c of cuts) {
        const ca = (cutAgg[c.page] ??= {});
        bump(ca, "abandoned");
        bump(ca, c.phase);
        bump(ca, `src:${c.source}`);
        if (c.outcome && (c.area ?? 0) > 0) bump(ca, `flooded>0:${c.phase}`);
        if (c.outcome && (c.area ?? 0) > FLOODED_ACRES) bump(ca, "flooded>1");
        for (const g of GROUPS) if (c.seen[g]) bump(ca, `seen:${g}`);
        if (c.pastFirstFlood === true) bump(ca, "pastFirstFlood");
        if (c.pastFirstFlood === false) bump(ca, "beforeFirstFlood");
        if (c.outcome && c.key === null) bump(ca, "settingsUnknown");
        if (c.outcome && c.key !== null && !curves.has(c.key)) bump(ca, "noCurve");
        if (c.hours !== null) ((cutHours[c.page] ??= {})[c.phase] ??= []).push(c.hours);
      }

      students.push(
        JSON.stringify({
          opaque: o,
          visits: visitsOf,
          triggers: trigs,
          cuts: cuts.map((c) => ({ page: c.page, startedSeq: c.startedSeq, endedSeq: c.endedSeq, source: c.source, hours: c.hours, stormDays: c.stormDays, phase: c.phase, area: c.area, key: c.key, seen: c.seen, pastFirstFlood: c.pastFirstFlood })),
          attended: attOut,
          lenses: lensOut,
        }),
      );
    }

    const curveList = [...curves.values()];
    const A = {
      unit: "015-B1",
      records: recs.length,
      refusals,
      pages: PAGES,
      claimSeen: CLAIM_SEEN,
      claimDisplays: Object.fromEntries(MAP.claims.map((c) => [c.id, displaysOf(c.id)])),
      studentsAny: sorted(studentsAny),
      studentsStarted: sorted(studentsStarted),
      studentPages,
      runsRead,
      runsReadGroup,
      studentsWithReadableRun: studentsWithRun,
      anyExperience: anyExp,
      experiences: exp,
      experiencesOverall: expOverall,
      claims: claim,
      claimsOverall: claimOverall,
      reachProduced,
      menu: menuAgg,
      moves: MOVES.map((m) => ({ id: m.id, kind: m.kind, flood: m.where.some((w) => w.sim === "flooding-model"), offered: m.menu.offered })),
      triggers: Object.fromEntries(Object.entries(trig).sort().map(([p, r]) => [p, Object.fromEntries(TRIGGERS.map((k) => [k, { ...quart(r[k] ?? []), atLeastOne: (r[k] ?? []).filter((x) => x > 0).length }]))])),
      triggerRunEndedL2: sorted(trigL2RunEnded),
      factsVsTriggers: sorted(factsVsTriggers),
      cuts: sorted(cutAgg),
      cutHours: Object.fromEntries(Object.entries(cutHours).sort().map(([p, r]) => [p, Object.fromEntries(Object.entries(r).sort().map(([k, v]) => [k, quart(v)]))])),
      attended: sorted(attended),
      attendedByPage: sorted(attendedPage),
      floodAfterRainProxy: sorted(proxy),
      curvesSummary: {
        keys: curveList.length,
        observations: curveList.reduce((s, c) => s + c.n, 0),
        bracketed: curveList.filter((c) => c.bracketed).length,
        neverFloods: curveList.filter((c) => c.peakArea <= FLOODED_ACRES).length,
        cells: curveList.reduce((s, c) => s + c.cells, 0),
        cellsWithOneValue: curveList.reduce((s, c) => s + c.cellsWithOneValue, 0),
      },
      producedNotDerivable: sorted(notDerivable),
      claimIds: MAP.claims.map((c) => c.id),
      experienceIds: [...MAP.experiences, ...MAP.skills].map((x) => ({ id: x.id, detectable: x.detectable })),
    };
    // Every claim of the map has a seen-enough group, and nothing else does.
    expect(Object.keys(CLAIM_SEEN).sort()).toEqual(MAP.claims.map((c) => c.id).sort());

    mkdirSync(outDir, { recursive: true });
    const agg = JSON.stringify(A, null, 2) + "\n";
    const cur = JSON.stringify(curveList, null, 2) + "\n";
    expect(agg + cur).not.toMatch(/"opaque"|\b\d{7}\b/);
    writeFileSync(path.join(outDir, "b1-aggregates.json"), agg);
    writeFileSync(path.join(outDir, "curves.json"), cur);
    const stu = students.join("\n") + "\n";
    writeFileSync(path.join(outDir, "students.jsonl"), stu);
    const sha = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 16);
    expect(refusals).toBe(0);
    console.log(`[b1] records ${recs.length}, refusals ${refusals}; sha256 aggregates ${sha(agg)}, curves ${sha(cur)}, students ${sha(stu)}`);
  }, 3_600_000);
});

describe.skipIf(!!ROOT)("B1: replay of the converted flood records", () => {
  it("is skipped: HAZBOT_FLOOD_DATA is not set", () => {
    console.log("[b1] skipped: set HAZBOT_FLOOD_DATA to the flood data root to run it");
  });
});
