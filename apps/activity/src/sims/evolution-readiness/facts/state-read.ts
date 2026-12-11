// Plan 023, unit EC7 (decision D6, layer 2): the Evolution Readiness model's state, read from the record. Pure: no page
// global, no clock; never throws.
//
// The shape is plan 022's K10 (docs/plans/2026-12-09-022-feat-evolution-readiness-sims-plan.md, section 3): the shell's
// hook `window.hazbotRun {format: "er-run/1", build, current(), modelState(), digests()}`, whose `modelState()` is plain
// data `{model, date, season, running, counts: {<speciesName>: {total, by: {<trait>: {<value>: n}}}}, settings}`, the
// traits being those that pick an image (`color`, `size`, `roots`, `root size`, `has flowers`, health band).
//
// (Plan 028 FS: the record now carries it, in the data of three student events; see `stateOfEntry` below.)
// How a state reaches the record is plan 022 ER3's, and was NOT committed when this file was written (plan 023
// section 6.4). So this is the ONE file that maps a record entry onto the fold's input (D6): when ER3 commits its record
// shape, `stateOfEntry` changes here and nothing else does. Until then it reads (best guess EC7-1, docs/completion/
// 023-EC7.md): an entry carrying a K10 state in its `state` field, whatever its kind (the synthetic records of the
// tests write `{kind: "er-state", seq, at, rung, state}`). `readErState` reads a K10 state itself: the bare
// `modelState()` object, the same with `format: "er-run/1"` beside its fields, or `{format: "er-run/1", state}`.
// Anything else, including a K10-like object of another format, gives null.
import type { EvidenceEntry, ErIncarnationId } from "@hazbot/contracts";
import { ER_INCARNATION_IDS } from "@hazbot/contracts";

export const ER_STATE_FORMAT = "er-run/1";

// The outcomes a state can show, by id (the starter vocabulary's outcomes include them; S9): how many of a kind there
// are (`population`), and how many of a kind have each value of a trait (`trait-mix`).
export const ER_STATE_OUTCOMES = ["population", "trait-mix"] as const;
export type ErStateOutcome = (typeof ER_STATE_OUTCOMES)[number];

export interface ErSpeciesCounts {
  readonly total: number;
  readonly by: { readonly [trait: string]: { readonly [value: string]: number } };
}

// Per-box places (shell/run.js `places()`; recorded beside the state as `state.places`, NOT inside `modelState()`): per
// (place, kind) cell, how many organisms and how many have flowers, are mature, are healthy.
export interface ErPlaceCell {
  readonly place: number;
  readonly kind: string;
  readonly total: number;
  readonly flowers: number;
  readonly mature: number;
  readonly healthy: number;
}
export interface ErPlacesRead {
  readonly by: string;
  readonly kind: string;
  readonly cells: readonly ErPlaceCell[];
}

// One state, as read.
export interface ErStateRead {
  readonly model: ErIncarnationId;
  readonly date: number;
  readonly season: string | null;
  readonly running: boolean;
  readonly counts: { readonly [species: string]: ErSpeciesCounts };
  readonly settings: { readonly [id: string]: unknown };
  // The trait each incarnation's question is about (ER_STATE_FOCUS), with its counts in this state; null when the
  // incarnation names none, or names a trait the state does not count.
  readonly focus: { readonly species: string; readonly trait: string; readonly counts: { readonly [value: string]: number } } | null;
  // Present ONLY when the input carried valid per-box places (the three five-sunlight models).
  readonly places?: ErPlacesRead;
}

// Per incarnation, the kind and the trait its pages are about (the trait that picks the organism's image, K10):
// - leaf `size` of the varied plants (species/varied-plants.coffee: `new Trait {name: "size", min: 1, max: 10}`) on the
//   sunlight pages; `root size` on the water pages;
// - `roots` of the fast plants (species/fast-plants-roots.coffee: `possibleValues: [1,2,3]`) on the rain pages and
//   `dam-plants`;
// - `size` of the varied rabbits (species/varied-rabbits.coffee: `possibleValues: [1,2,3]`) on the dam pages and
//   grass-rabbits-variation;
// - `color` of the white and brown rabbits (species/white-brown-rabbits.coffee: `possibleValues: ['white','brown']`)
//   on the hawk pages and the two open models;
// - the white rabbits of the two steering pages have no trait that picks an image: totals only (trait null).
// The species files are those each model `require`s (upstream/evolution-readiness/interactives/models/<id>.coffee).
export const ER_STATE_FOCUS: { readonly [M in ErIncarnationId]: { readonly species: string; readonly trait: string | null } } = {
  "five-sunlight-one-plant": { species: "varied plants", trait: "size" },
  "five-sunlight-three-plants": { species: "varied plants", trait: "size" },
  "five-sunlight-three-plants-graph": { species: "varied plants", trait: "size" },
  "five-water-three-plants": { species: "varied plants", trait: "root size" },
  "field-three-plants-breed-true": { species: "varied plants", trait: "size" },
  "three-sunlight": { species: "varied plants", trait: "size" },
  "field-one-plant-one-sunlight": { species: "varied plants", trait: "size" },
  "field-one-plant-variation": { species: "varied plants", trait: "size" },
  "field-water-one-plant-variation": { species: "varied plants", trait: "root size" },
  "rabbit-controllable": { species: "rabbits", trait: null },
  "rabbit-controllable-multi": { species: "rabbits", trait: null },
  "hawk-controllable": { species: "rabbits", trait: "color" },
  "hawk-rabbit-evolution": { species: "rabbits", trait: "color" },
  "mountain-sunlight-variation": { species: "varied plants", trait: "size" },
  "mountain-sunlight-variation-chart": { species: "varied plants", trait: "size" },
  "grass-variation": { species: "fast plants", trait: "roots" },
  "grass-rabbits-variation": { species: "rabbits", trait: "size" },
  "dam-plants-rabbits": { species: "rabbits", trait: "size" },
  "dam-plants-rabbits-reverse": { species: "rabbits", trait: "size" },
  "super-model-foxes-open": { species: "rabbits", trait: "color" },
  "super-model-no-foxes": { species: "rabbits", trait: "color" },
  "dam-plants": { species: "fast plants", trait: "roots" },
  "hawk-rabbit-snow": { species: "rabbits", trait: "color" },
  "hawk-rabbit-brown": { species: "rabbits", trait: "color" },
};

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const isCount = (x: unknown): x is number => typeof x === "number" && Number.isInteger(x) && x >= 0;

function readCounts(x: unknown): { [species: string]: ErSpeciesCounts } | null {
  if (!isObject(x)) return null;
  const out: { [species: string]: ErSpeciesCounts } = {};
  for (const [species, c] of Object.entries(x)) {
    if (!isObject(c) || !isCount(c.total) || !isObject(c.by)) return null;
    const by: { [trait: string]: { [value: string]: number } } = {};
    for (const [trait, values] of Object.entries(c.by)) {
      if (!isObject(values)) return null;
      const v: { [value: string]: number } = {};
      for (const [value, n] of Object.entries(values)) {
        if (!isCount(n)) return null;
        v[value] = n;
      }
      by[trait] = v;
    }
    out[species] = { total: c.total, by };
  }
  return out;
}

function readPlaces(x: unknown): ErPlacesRead | null {
  if (!isObject(x) || typeof x.by !== "string" || typeof x.kind !== "string" || !Array.isArray(x.cells)) return null;
  const cells: ErPlaceCell[] = [];
  for (const c of x.cells) {
    if (!isObject(c) || typeof c.place !== "number" || !Number.isFinite(c.place) || typeof c.kind !== "string") return null;
    if (!isCount(c.total) || !isCount(c.flowers) || !isCount(c.mature) || !isCount(c.healthy)) return null;
    cells.push({ place: c.place, kind: c.kind, total: c.total, flowers: c.flowers, mature: c.mature, healthy: c.healthy });
  }
  return { by: x.by, kind: x.kind, cells };
}

// A K10 state, or null. Never throws.
export function readErState(x: unknown): ErStateRead | null {
  if (!isObject(x)) return null;
  if (x.format !== undefined && x.format !== ER_STATE_FORMAT) return null;
  // The hook's own wrapper: {format: "er-run/1", state: <modelState()>}.
  if (x.format === ER_STATE_FORMAT && isObject(x.state) && x.model === undefined) return readErState(x.state);
  const model = x.model;
  if (typeof model !== "string" || !(ER_INCARNATION_IDS as readonly string[]).includes(model)) return null;
  if (typeof x.date !== "number" || !Number.isFinite(x.date)) return null;
  if (!(x.season === null || x.season === undefined || typeof x.season === "string")) return null;
  if (typeof x.running !== "boolean") return null;
  const counts = readCounts(x.counts);
  if (counts === null) return null;
  if (!(x.settings === undefined || isObject(x.settings))) return null;
  const m = model as ErIncarnationId;
  const f = ER_STATE_FOCUS[m];
  const focusCounts = f.trait === null ? undefined : counts[f.species]?.by[f.trait];
  const places = readPlaces(x.places);
  return {
    model: m,
    date: x.date,
    season: typeof x.season === "string" ? x.season : null,
    running: x.running,
    counts,
    settings: isObject(x.settings) ? x.settings : {},
    focus: f.trait !== null && focusCounts !== undefined ? { species: f.species, trait: f.trait, counts: focusCounts } : null,
    ...(places !== null ? { places } : {}),
  };
}

// The state an entry of the record carries, or null (see the header: the one mapping from ER3's record shape).
// Plan 023, unit EC9 (BG27; was the same function without the `ok`/`value` line): ER3's real shape, measured on the
// merged tree (B = ccc32da4). Plan 022 ER3 committed the READ, not a record entry: sim-host's
// sims/evolution-readiness/read.ts `readErState(reach)` returns the bridge's `Reach`, `{ok: true, value: {format:
// "er-run/1", build, current, state, digests}}` (or `{ok: false, reason}`), and no module of the app calls it or
// appends a state to the record (022-ER3.md: "nothing in the page calls it yet"; `grep -rn readErState
// apps/activity/src` finds only this folder). So the record still holds no state entry, and this reads, in an entry's
// `state` field: the hook's value (`{format, state, ...}`, read by `readErState` above), the bare K10 state, or the
// whole `Reach` as sim-host returns it (its `value` when `ok`; null when not). EC7's tests pass unchanged.
//
// Plan 028, unit FS (closes BG27; was `if (e.kind === "student-event") return null;`): plan 025 (BG3, unit RP8) gave
// the record its state. The shell's logger (shell/log.js `withState`) puts the run hook's `modelState()` in the DATA of
// three student events, `ModelStarted`, `ModelStopped` (by the student or the model) and `ModelReset` (read on entry to
// the library's reset, so it is the field BEFORE the reset): `{name, data: {..., state: <K10 state>}}`. A student event
// of one of those names reads as its `data.state`; any other student event, and a `state` beside `data` on a student
// event, reads as none. A reading with `date: null` (run.js `stateOf` with no environment) reads as none, as before.
export const ER_STATE_EVENTS = ["ModelStarted", "ModelStopped", "ModelReset"] as const;

export function stateOfEntry(entry: EvidenceEntry): ErStateRead | null {
  if (!isObject(entry)) return null;
  const e = entry as unknown as Record<string, unknown>;
  if (e.kind === "student-event") {
    if (!(ER_STATE_EVENTS as readonly unknown[]).includes(e.name) || !isObject(e.data)) return null;
    return readErState(e.data.state);
  }
  if (!("state" in e)) return null;
  const s = e.state;
  if (isObject(s) && typeof s.ok === "boolean" && s.model === undefined) return s.ok === true ? readErState(s.value) : null;
  return readErState(s);
}

// How many of a kind a state counts (0 when it counts none of that kind).
export const totalOf = (state: ErStateRead, species: string): number => state.counts[species]?.total ?? 0;
