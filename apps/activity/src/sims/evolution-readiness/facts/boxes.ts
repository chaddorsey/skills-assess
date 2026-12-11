// Plan 030 (unit EP): per-box readers for the seven a1 statements of Evolution Readiness (ST-E-001, 002, 004, 005,
// 006, 007, 008): whether ONE saved run supports (a true statement) or discounts (a false one) each, read flower box by
// flower box. Pure: entries in, plain data out; no page global, no clock, no DOM.
//
// What it reads. The shell records, beside the model's state, the model's PLACES (shell/run.js `places()`; state-read.ts
// `ErStateRead.places`): per (place, kind) cell of the five sunlight boxes, how many plants, how many with flowers,
// mature (age > MATURITY_AGE) and healthy (health > 0.99). The place is the box's light (10, 8, 6, 4, 2 for
// flowerbox-1 … 5, brighter = larger); the kind is the leaf size. A run has a reading when it starts, at each pause and
// resume, and at the act that closed it; what happened between is not seen.
//
// What a cell is at the end reading. planted = the most plants the cell counted at any reading up to the end.
//  - flowering: flowers > 0;
//  - barren: total > 0 and mature > flowers (a mature living plant with no flowers);
//  - died: total < planted; gone: total == 0 and planted > 0;
//  - young: total > 0, no mature plant, no flowers, none died: undecided.
// Rank: flowering 3; barren (alive, none died, no flowers) 2; some died, some alive, no flowers 1; gone 0; young none.
// The model's rules (upstream/evolution-readiness/interactives/environments/sunlight-flowerboxes.coffee): health =
// 1 - |(11 - size) - sunlight| / 20; immortal at health >= 0.87; flowers when age > 25 and health >= 0.95.
// Debug strings in `detail` are for readers of the record, not students.
import type { EvidenceEntry } from "@hazbot/contracts";
import { deriveErFacts, type ErFacts, type ErRunFacts } from "./fold";
import type { ErPlaceCell } from "./state-read";

export const ER_BOX_CLAIMS = ["ST-E-001", "ST-E-002", "ST-E-004", "ST-E-005", "ST-E-006", "ST-E-007", "ST-E-008"] as const;
export type ErBoxClaim = (typeof ER_BOX_CLAIMS)[number];

export interface ErBoxCell {
  readonly place: number;
  readonly kind: string;
  readonly planted: number;
  readonly total: number;
  readonly flowers: number;
  readonly healthy: number;
  readonly flowering: boolean;
  readonly barren: boolean;
  readonly died: boolean;
  readonly gone: boolean;
  readonly young: boolean;
  // 3, 2, 1, 0, or null (undecided).
  readonly rank: number | null;
}

// One run read to its end: the cells, and the seqs of the first and the end reading.
export interface ErBoxView {
  readonly seqs: readonly number[];
  readonly cells: readonly ErBoxCell[];
}

export interface ErBoxPiece {
  readonly claim: string;
  readonly page: string;
  readonly run: number;
  readonly seqs: readonly number[];
  readonly detail: readonly string[];
}

export interface ErBoxRule {
  readonly claim: ErBoxClaim;
  readonly status: "computable";
  // Whether the statement is true in the model: a run that fits it supports a true statement, discounts a false one.
  readonly truth: boolean;
  readonly read: (view: ErBoxView) => { readonly seqs: readonly number[]; readonly detail: readonly string[] } | null;
}

// ---- reading a run -------------------------------------------------------------------------------------------------

interface Reading {
  readonly seq: number;
  readonly cells: readonly ErPlaceCell[];
}

const key = (c: { place: number; kind: string }): string => `${c.place}|${c.kind}`;

function viewOf(readings: readonly Reading[]): ErBoxView | null {
  if (readings.length === 0) return null;
  const end = readings.at(-1)!;
  const planted = new Map<string, number>();
  const seen = new Map<string, { place: number; kind: string }>();
  for (const r of readings)
    for (const c of r.cells) {
      planted.set(key(c), Math.max(planted.get(key(c)) ?? 0, c.total));
      seen.set(key(c), { place: c.place, kind: c.kind });
    }
  const atEnd = new Map(end.cells.map((c) => [key(c), c]));
  const cells: ErBoxCell[] = [];
  for (const [k, { place, kind }] of seen) {
    const p = planted.get(k)!;
    if (p === 0) continue;
    const e = atEnd.get(k);
    const total = e?.total ?? 0;
    const flowers = e?.flowers ?? 0;
    const mature = e?.mature ?? 0;
    const flowering = flowers > 0;
    const died = total < p;
    const gone = total === 0;
    const barren = total > 0 && mature > flowers;
    const young = total > 0 && mature === 0 && flowers === 0 && !died;
    const rank = flowering ? 3 : gone ? 0 : died ? 1 : barren ? 2 : null;
    cells.push({ place, kind, planted: p, total, flowers, healthy: e?.healthy ?? 0, flowering, barren, died, gone, young, rank });
  }
  cells.sort((a, b) => b.place - a.place || compareKinds(a.kind, b.kind));
  return { seqs: [...new Set([readings[0]!.seq, end.seq])], cells };
}

function compareKinds(a: string, b: string): number {
  const na = Number(a);
  const nb = Number(b);
  if (Number.isFinite(na) && Number.isFinite(nb)) return na - nb;
  return a < b ? -1 : a > b ? 1 : 0;
}

const readingsOf = (run: ErRunFacts): Reading[] =>
  [...run.states]
    .sort((a, b) => a.seq - b.seq)
    .flatMap((s) => (s.state.places === undefined ? [] : [{ seq: s.seq, cells: s.state.places.cells }]));

// A closed run, read to its closing act's reading; null when not closed or no reading carries places.
export function erBoxView(run: ErRunFacts): ErBoxView | null {
  if (!run.closed || run.atEnd === null) return null;
  const all = [...run.states].sort((a, b) => a.seq - b.seq);
  const end = all.find((s) => s.seq === run.endedSeq) ?? all.at(-1);
  if (end === undefined || end.state.places === undefined) return null;
  return viewOf(readingsOf(run).filter((r) => r.seq <= end.seq));
}

// A saved moment: the readings at or before `pausedSeq`, the last of them the end.
export function erBoxViewAt(run: ErRunFacts, pausedSeq: number): ErBoxView | null {
  return viewOf(readingsOf(run).filter((r) => r.seq <= pausedSeq));
}

// ---- the rules -----------------------------------------------------------------------------------------------------

const BOX_NAMES: Record<number, string> = { 10: "flowerbox-1", 8: "flowerbox-2", 6: "flowerbox-3", 4: "flowerbox-4", 2: "flowerbox-5" };
export const boxName = (place: number): string => BOX_NAMES[place] ?? "unnamed box";
const at = (place: number): string => `light ${place} (${boxName(place)})`;
const kindsOf = (cells: readonly ErBoxCell[]): string[] => [...new Set(cells.map((c) => c.kind))].sort(compareKinds);
const ofKind = (cells: readonly ErBoxCell[], kind: string): ErBoxCell[] => cells.filter((c) => c.kind === kind);
const result = (view: ErBoxView, detail: string[]) => ({ seqs: view.seqs, detail });
const flowerPlaces = (cells: readonly ErBoxCell[], kind: string): number[] => ofKind(cells, kind).filter((c) => c.flowering).map((c) => c.place);

const rules: ErBoxRule[] = [
  {
    claim: "ST-E-001",
    status: "computable",
    truth: true,
    read(view) {
      for (const k of kindsOf(view.cells)) {
        const cs = ofKind(view.cells, k);
        for (const f of cs.filter((c) => c.flowering))
          for (const o of cs.filter((c) => c.place !== f.place && (c.barren || c.gone)))
            return result(view, [`size ${k}: flowers at ${at(f.place)}; ${o.gone ? "gone" : "barren"} at ${at(o.place)}`]);
      }
      return null;
    },
  },
  {
    claim: "ST-E-002",
    status: "computable",
    truth: true,
    read(view) {
      for (const k of kindsOf(view.cells)) {
        const cs = ofKind(view.cells, k);
        for (const g of cs.filter((c) => c.flowering || (c.total > 0 && c.healthy > 0)))
          for (const d of cs.filter((c) => c.place !== g.place && c.died))
            return result(view, [`size ${k}: grows well at ${at(g.place)}; died at ${at(d.place)} (${d.planted} -> ${d.total})`]);
      }
      return null;
    },
  },
  {
    claim: "ST-E-004",
    status: "computable",
    truth: false,
    read(view) {
      const b = view.cells.filter((c) => c.barren);
      return b.length === 0 ? null : result(view, b.map((c) => `size ${c.kind}: barren at ${at(c.place)} (${c.total} living, none with flowers)`));
    },
  },
  {
    claim: "ST-E-005",
    status: "computable",
    truth: true,
    read(view) {
      const ks = kindsOf(view.cells).filter((k) => flowerPlaces(view.cells, k).length > 0);
      for (const a of ks)
        for (const b of ks) {
          if (compareKinds(a, b) >= 0) continue;
          const pa = flowerPlaces(view.cells, a);
          const pb = flowerPlaces(view.cells, b);
          if (pa.every((p) => !pb.includes(p))) return result(view, [`size ${a} flowers at ${pa.map(at).join(", ")}; size ${b} flowers at ${pb.map(at).join(", ")}; no box in common`]);
        }
      return null;
    },
  },
  {
    claim: "ST-E-006",
    status: "computable",
    truth: true,
    read(view) {
      const ks = kindsOf(view.cells).filter((k) => Number.isFinite(Number(k)) && flowerPlaces(view.cells, k).length > 0);
      for (const a of ks)
        for (const b of ks) {
          if (compareKinds(a, b) >= 0) continue;
          const pa = flowerPlaces(view.cells, a);
          const pb = flowerPlaces(view.cells, b);
          if (Math.max(...pb) < Math.min(...pa)) return result(view, [`size ${a} flowers at ${pa.map(at).join(", ")}; larger size ${b} flowers only in darker boxes: ${pb.map(at).join(", ")}`]);
        }
      return null;
    },
  },
  {
    claim: "ST-E-007",
    status: "computable",
    truth: false,
    read(view) {
      const numeric = kindsOf(view.cells).filter((k) => Number.isFinite(Number(k)));
      const big = numeric.at(-1);
      if (big === undefined) return null;
      const decided = ofKind(view.cells, big).filter((c) => c.rank !== null);
      if (decided.length < 2) return null;
      const bright = decided.reduce((x, y) => (y.place > x.place ? y : x));
      const dark = decided.reduce((x, y) => (y.place < x.place ? y : x));
      if (bright.place === dark.place || bright.rank! >= dark.rank!) return null;
      return result(view, [`size ${big} (the largest planted): rank ${bright.rank} at ${at(bright.place)}, rank ${dark.rank} at ${at(dark.place)}`]);
    },
  },
  {
    claim: "ST-E-008",
    status: "computable",
    truth: false,
    read(view) {
      for (const k of kindsOf(view.cells)) {
        const decided = ofKind(view.cells, k).filter((c) => c.rank !== null);
        for (const b of decided) for (const d of decided) if (b.place > d.place && b.rank! < d.rank!) return result(view, [`size ${k}: rank ${b.rank} at ${at(b.place)} is lower than rank ${d.rank} at ${at(d.place)}`]);
      }
      return null;
    },
  },
];

export const ER_BOX_RULES: readonly ErBoxRule[] = rules;

// Every piece one page's facts show, in order of the run's close.
export function erBoxesOnPage(page: ErFacts): ErBoxPiece[] {
  const out: ErBoxPiece[] = [];
  for (const rule of ER_BOX_RULES)
    for (const run of page.runs) {
      const view = erBoxView(run);
      if (view === null) continue;
      const r = rule.read(view);
      if (r !== null) out.push({ claim: rule.claim, page: page.page, run: run.run, seqs: r.seqs, detail: r.detail });
    }
  return out;
}

// The ids ONE run of `page` that started at `startedSeq` settles. With `pausedSeq` set: only the readings at or before
// it, the last of them the end. With null: the run must be closed; its end is the closing act's reading.
export function erBoxesIntroReader(entries: readonly EvidenceEntry[], page: string, startedSeq: number, pausedSeq: number | null): string[] {
  const run = deriveErFacts(entries, page).runs.find((r) => r.startedSeq === startedSeq);
  if (run === undefined) return [];
  const view = pausedSeq === null ? erBoxView(run) : erBoxViewAt(run, pausedSeq);
  if (view === null) return [];
  return ER_BOX_RULES.filter((r) => r.read(view) !== null).map((r) => r.claim);
}
