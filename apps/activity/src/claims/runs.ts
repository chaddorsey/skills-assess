// Plan 012, unit G6: each completed run of a record, as the reveal conditions
// (G3) read it. Pure: entries in, plain data out; no page, no clock. It reads
// runs through the existing folds and adds nothing to them:
//  - wildfire: the page facts (engine/facts/index.ts, deriveFacts) give each
//    run's set-up per zone, its wind and its sparks; the fire lines and
//    helitack drops of a run are the student's FireLineAdded and Helitack
//    events between its start and its end (upstream payloads `x1, y1, x2, y2`
//    and `x, y`: docs/research/pedagogy/1-upstream-hazbot-code.md, lines 95-98);
//  - flood: the page facts (sims/flooding-model/facts/fold.ts) give each run's
//    five settings with plan 011 D3's levee set.
// Values are spelled in G3's vocabulary (docs/pedagogy/store/authored/reveal-*.json):
// wind speed in miles per hour as the screen shows it, storm length as its word,
// a spark's place as "top", "bottom" or "neither" (the reporting layer's classes,
// engine/facts/setup.ts sparkPosition). A value the record does not hold is null.

import {
  FLOOD_STORM_LENGTHS,
  type ClaimMapSim,
  type ClaimRunRef,
  type EvidenceEntry,
  type StudentEventEntry,
} from "@hazbot/contracts";
import { upgradeEntry } from "../evidence/upgrade";
import { deriveFacts } from "../engine/facts/index";
import { deriveFloodFacts } from "../sims/flooding-model/facts/fold";
import { deriveLabFacts } from "../sims/lab/facts/fold";
import { deriveErFacts } from "../sims/evolution-readiness/facts/fold"; // Plan 023, unit EC7
import { pageIdsOf, readingOf } from "./curriculum";

export type RunValue = string | number | null;

// One completed run. `global` holds the settings that are one value for the
// whole run (wildfire: wind; flood: all four words); `zones` (wildfire only)
// the per-zone settings; `places` the positions of each placed thing (fire
// lines, helitack drops, levees) as keys, for "used" and "at another place".
export interface RunView {
  readonly ref: ClaimRunRef;
  readonly global: ReadonlyMap<string, RunValue>;
  readonly zones: readonly { readonly zoneIndex: number; readonly values: ReadonlyMap<string, RunValue> }[];
  readonly places: ReadonlyMap<string, readonly string[]>;
  // Wildfire's wind speed in model units, for the direction rule (a direction
  // with no wind is no direction: engine/facts/setup.ts sameWindDirection).
  readonly windSpeedModel: number | null;
}

export interface PageRead {
  readonly page: string;
  readonly runs: readonly RunView[];
  // The page's student-event entries, in order (for displays consulted).
  readonly events: readonly StudentEventEntry[];
}

export interface RecordRead {
  readonly sim: ClaimMapSim;
  readonly entries: readonly EvidenceEntry[];
  readonly bySeq: ReadonlyMap<number, EvidenceEntry>;
  readonly pages: readonly PageRead[];
  readonly pagesNotInTable: readonly string[];
}

// Plan 019, unit A3: the simulation's curriculum's page table (K1).
export const pagesOf = (sim: ClaimMapSim): readonly string[] => pageIdsOf(sim);

// The simulation a record is of: its session entry's `sim`, absent for wildfire
// (evidence.ts, SessionEntry).
export function recordSim(entries: readonly EvidenceEntry[]): string {
  const s = entries.find((e) => e.kind === "session");
  return s && s.kind === "session" ? (s.sim ?? "wildfire-model") : "wildfire-model";
}

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const obj = (v: unknown): Record<string, unknown> => (typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {});

function refOf(page: string, run: number, startedSeq: number, endedSeq: number, bySeq: ReadonlyMap<number, EvidenceEntry>): ClaimRunRef {
  const start = bySeq.get(startedSeq);
  const stamp = start && start.kind === "student-event" ? start : null;
  return { page, run, startedSeq, endedSeq, assistance: stamp?.assistance ?? "unaided", supportSeq: stamp?.supportSeq ?? null };
}

// A zone's spark place: the class of its sparks when they all agree, "none"
// with no spark, "mixed" when they disagree (no comparison reads "mixed"), and
// null (not in the record) when a spark's place could not be told ("unknown":
// no usable tpi, or no heightmapMaxElevation).
function sparkClass(positions: readonly string[]): string | null {
  if (positions.includes("unknown")) return null;
  if (positions.length === 0) return "none";
  return positions.every((p) => p === positions[0]) ? positions[0]! : "mixed";
}

function wildfirePage(page: string, entries: readonly EvidenceEntry[], bySeq: ReadonlyMap<number, EvidenceEntry>, events: readonly StudentEventEntry[]): RunView[] {
  const facts = deriveFacts(entries, page);
  return facts.runs.map((r) => {
    const during = events.filter((e) => e.actor === "student" && e.seq > r.startedSeq && e.seq < r.endedSeq);
    const key = (...xs: unknown[]) => JSON.stringify(xs.map(num));
    const lines = during.filter((e) => e.name === "FireLineAdded").map((e) => {
      const d = obj(e.data);
      return key(d.x1, d.y1, d.x2, d.y2);
    });
    const drops = during.filter((e) => e.name === "Helitack").map((e) => {
      const d = obj(e.data);
      return key(d.x, d.y);
    });
    return {
      ref: refOf(page, r.run, r.startedSeq, r.endedSeq, bySeq),
      global: new Map<string, RunValue>([
        ["wind-speed", r.setup.wind.mph],
        ["wind-direction", r.setup.wind.direction],
      ]),
      zones: r.setup.zones.map((z) => ({
        zoneIndex: z.zoneIndex,
        values: new Map<string, RunValue>([
          ["terrain", z.terrain],
          ["vegetation", z.vegetation],
          ["drought", z.drought],
          ["spark-position", sparkClass(r.setup.sparks.filter((s) => s.zoneIndex === z.zoneIndex).map((s) => s.position))],
        ]),
      })),
      places: new Map<string, readonly string[]>([
        ["fireline-button", [...new Set(lines)].sort()],
        ["helitack-button", [...new Set(drops)].sort()],
      ]),
      windSpeedModel: r.setup.wind.speed,
    };
  });
}

const stormWord = (days: number | null): string | null => (days === null ? null : (FLOOD_STORM_LENGTHS.find((l) => l.days === days)?.word ?? null));

function floodPage(page: string, entries: readonly EvidenceEntry[], bySeq: ReadonlyMap<number, EvidenceEntry>): RunView[] {
  return deriveFloodFacts(entries, page).runs.map((r) => ({
    ref: refOf(page, r.run, r.startedSeq, r.endedSeq, bySeq),
    global: new Map<string, RunValue>([
      ["rain-amount", r.settings["rain-amount"]],
      ["storm-length", stormWord(r.settings["storm-length"])],
      ["starting-water-level", r.settings["starting-water-level"]],
      ["time-period", r.settings["time-period"]],
    ]),
    zones: [],
    places: new Map<string, readonly string[]>([["levees", r.settings.levees.map((l) => JSON.stringify([l.x, l.y]))]]),
    windSpeedModel: null,
  }));
}

// Plan 016, unit L5 ("lab-fold"): each completed observation span of the Lab water model (the Lab's facts fold,
// sims/lab/facts/fold.ts), in the Lab's G3 vocabulary (docs/pedagogy/store/authored/reveal-lab.json): the starting
// water level as its word, read from the span's template file (`water-table-low.json` and so on; null for the
// permeability template, which has no starting level), and the rain as the slider's value. A span still open or
// abandoned is not a run here, as flood's fold counts only completed runs. Nothing is placed (no levees, no tools).
const LAB_LEVEL = /water-table-(low|medium|high)\.json$/;
export const labStartingLevel = (template: string | null): string | null => (template === null ? null : (LAB_LEVEL.exec(template)?.[1] ?? null));

function labPage(page: string, entries: readonly EvidenceEntry[], bySeq: ReadonlyMap<number, EvidenceEntry>): RunView[] {
  return deriveLabFacts(entries, page)
    .spans.filter((s) => s.status === "completed" && s.endedSeq !== null)
    .map((s) => ({
      ref: refOf(page, s.run, s.startedSeq, s.endedSeq!, bySeq),
      global: new Map<string, RunValue>([
        ["starting-water-level", labStartingLevel(s.settings.template)],
        ["rain", s.settings.rainProbability],
      ]),
      zones: [],
      places: new Map<string, readonly string[]>(),
      windSpeedModel: null,
    }));
}

// Plan 023, unit EC7 ("er-fold"): each closed run of an Evolution Readiness page (the facts fold,
// sims/evolution-readiness/facts/fold.ts: a run paused by the student or completed by the model or a reset; best guess
// EC7-2), with the fold's one value per setting id (facts/settings.ts ER_SETTING_IDS) as its global settings. `places`
// holds where the student carried organisms to (`AgentCarried.to`), for "used" and "at another place". A running or
// abandoned run is not a run here.
export function erPage(page: string, entries: readonly EvidenceEntry[], bySeq: ReadonlyMap<number, EvidenceEntry>): RunView[] {
  return deriveErFacts(entries, page)
    .runs.filter((r) => r.closed && r.endedSeq !== null)
    .map((r) => ({
      ref: refOf(page, r.run, r.startedSeq, r.endedSeq!, bySeq),
      global: new Map<string, RunValue>(Object.entries(r.settings.values)),
      zones: [],
      places: new Map<string, readonly string[]>([["place", [...new Set(r.settings.carried.flatMap((c) => (c.to === null ? [] : [JSON.stringify([c.to.x, c.to.y])])))].sort()]]),
      windSpeedModel: null,
    }));
}

// Every page of the record (entries' `rung`, in order of first student event)
// that the simulation's page table covers, with its completed runs.
export function readRecord(sim: ClaimMapSim, entries0: readonly EvidenceEntry[]): RecordRead {
  const entries = entries0.map(upgradeEntry);
  const bySeq = new Map(entries.map((e) => [e.seq, e]));
  const known = pagesOf(sim);
  const order: string[] = [];
  for (const e of entries) if (e.kind === "student-event" && e.rung !== null && !order.includes(e.rung)) order.push(e.rung);
  const pages: PageRead[] = [];
  const pagesNotInTable: string[] = [];
  for (const page of order) {
    if (!known.includes(page)) {
      pagesNotInTable.push(page);
      continue;
    }
    const events = entries.filter((e): e is StudentEventEntry => e.kind === "student-event" && e.rung === page);
    const reading = readingOf(sim);
    // Plan 023, unit EC7: the "er-fold" branch (was: `reading === "lab-fold" ? labPage(page, entries, bySeq) : floodPage(page, entries, bySeq)`).
    pages.push({ page, events, runs: reading === "wildfire-fold" ? wildfirePage(page, entries, bySeq, events) : reading === "lab-fold" ? labPage(page, entries, bySeq) : reading === "er-fold" ? erPage(page, entries, bySeq) : floodPage(page, entries, bySeq) });
  }
  return { sim, entries, bySeq, pages, pagesNotInTable };
}
