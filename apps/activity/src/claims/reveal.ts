// Plan 012, unit G6: G3's reveal conditions evaluated over a record's completed
// runs. Pure. It lists EVERY run, pair of runs or pair of zones that meets a
// claim's conditions (the owner's ruling on repeats, 2026-12-03: a repeat is
// kept so it can be told from a single run); it never counts, weighs or
// thresholds them, and never reads what a run showed (outcomes are not read).
//
// How the conditions are read (the plan left these open; each is recorded in
// docs/completion/012-G6.md, "Decisions"):
//  - A factor is a `vary` item with the items marked `together` after it. A run
//    (or a zone) is in a factor's arm g when every item of the factor has a
//    value in group g. A pair qualifies when both sides are in an arm of every
//    factor and they differ in EXACTLY ONE factor (a one-factor contrast of the
//    design; a pair that changes two factors at once is not listed).
//  - "used at another place" (tools) and "placed at another place" (levees) are
//    relative: both sides used or placed the thing, at different positions.
//  - An item marked `either` joins the factor of the tool item before it
//    (plan 012 G10b: the owner's ruling of 2026-12-03, "Go with your
//    recommendations on 1-6 above.", reading 1: either tool counts for ST-W-041,
//    044 and 045). A side is in arm g when every tool it used is in group g, or,
//    having used none, when "not used" is in group g. Two sides in the same arm
//    must have used the same tools (a pair that swaps one tool for the other is
//    a change, not a one-factor contrast). Relative ("at another place"): both
//    sides used the same tools, at least one, and every tool used moved.
//  - Since the same ruling (reading 2), every claim that names no tool held
//    both tools at "not used" in its G3 data (reveal-wildfire.json), which also
//    kept out a pair in which both runs used a tool. Plan 012 R2: the owner's
//    ruling 6 of 2026-12-04, verbatim: "Pairs of runs using the same tool can
//    count as evidence." Read narrowly, those claims now hold both tools the
//    same (`same: true`): two runs pair when each tool was used in neither, or
//    in both at exactly the same places; a tool used in one run only, or moved,
//    still keeps the pair out. Plan 012 R3: the owner's ruling 11 of 2026-12-04,
//    verbatim: "1) Same tool different places -- the others not". A tool held
//    the same now holds across two runs when used in both or in neither,
//    wherever it was placed; a tool used in one run only, a different set of
//    tools in each run, and two zones of a run that used a tool still do not.
//  - A `hold` with `same: true` holds when both sides have the same known value;
//    for a levee also at the same places (a tool: any places, since R3).
//    Two zones of ONE run hold a placed thing the same only when it was not
//    used or placed (plan 012 R2): its places are one list for the whole run,
//    so they cannot be told alike between two of its zones, and the owner's
//    ruling 6 is about pairs of runs;
//    a `hold` with `values` when both sides have the same value and it is one of
//    them (G5c). Settings in neither `vary` nor `hold` are free.
//  - Pairs of runs are on ONE page (the record's runs are numbered per page).
//    Wildfire zone settings are compared zone by zone (zone k against zone k);
//    the pair lists the zones on which everything holds. Wind and tools are one
//    value per run.
//  - Flood's time period is fixed by each page. A claim that varies it gets one
//    "separate-page-run" piece per run that falls in an arm of every factor and
//    meets the `values` holds (the owner's ruling 3 on G3: runs on two pages are
//    multiple pieces of evidence, never one revealing comparison).
//  - Plan 015 unit 015-F1 (the owner's answer f5-period-claims of 2026-12-05,
//    docs/completion/OWNER-ANSWERS-2026-12-05.md: "Evidence for time-period
//    claims says which arm it is; a claim needs both arms."): a separate-page
//    piece names its arm (the run's time period). A flood claim that varies the
//    time period lists its pieces only when, among them, runs fall in every
//    group of its time-period factor (both arms; ST-F-015's three); otherwise
//    the heading has no pieces and a limit names those runs by their start seqs
//    and which arms were seen. Before 015-F1 one completed run was a piece of
//    every such claim it fell in (B3's proposal 2,
//    docs/analysis/flood-data/B3-claims-map.md).
//  - A value the record cannot give for a condition makes the heading not
//    derivable for that claim (`unevaluable`), with the reason.
//  - "placed on one bank" (flood levees; plan 015 unit 015-F1, the owner's
//    answer f6-levee-banks of 2026-12-05, docs/completion/OWNER-ANSWERS-2026-12-05.md:
//    "Build a table of which bank each levee position is on."): a run's levees
//    are on one bank when every one of them is a segment of FLOOD_LEVEE_BANKS
//    (packages/contracts/src/sims/flood-levee-banks.ts, derived from the
//    simulation's own code by scripts/flood-levee-banks.mjs) for the run's map,
//    and all those segments share one bank. Such a run is both "placed" and
//    "placed on one bank". A run with a levee the table does not hold (a
//    position that is no segment's, or a map with no levees) is not in that
//    arm and is named in a limit with its seq. Until 015-F1 the value was
//    unevaluable (plan 012 G6 decision 4; G10b reading 4).

import { FLOOD_LEVEE_BANKS } from "@hazbot/contracts";
import type {
  ClaimDifference,
  ClaimLimit,
  ClaimMapRecord,
  ClaimReveal,
  ClaimRevealHold,
  ClaimRevealVary,
  ClaimRunPiece,
  ClaimSettingValue,
  ClaimValue,
} from "@hazbot/contracts";
import type { RecordRead, RunValue, RunView } from "./runs";
import { readingFlags } from "./curriculum";

const ZONE_SETTINGS = ["terrain", "vegetation", "drought", "spark-position"];
const PLACED = ["fireline-button", "helitack-button", "levees"];
const RELATIVE = ["used at another place", "placed at another place"];

// Values whose meaning the record cannot give, with why (G3's vocabulary).
const UNEVALUABLE: Readonly<Record<string, string>> = {
  "just-after-start":
    "FireLineAdded and Helitack carry the move's position, not the model time it was made at (docs/research/pedagogy/1-upstream-hazbot-code.md lines 95-98); the entry's `at` is wall-clock time, which the speed slider changes, so 'as soon as the tools can be used' cannot be told from 'later in the fire'.",
  "later-in-fire":
    "FireLineAdded and Helitack carry the move's position, not the model time it was made at; 'later in the fire' cannot be told from the record.",
};

const ONE_BANK = "placed on one bank";

// Where a run's levees are, by FLOOD_LEVEE_BANKS (see the header): none placed,
// all on one bank, on more than one, or not known (a levee the table does not hold).
function leveeBanks(run: RunView): "none" | "one" | "several" | "unknown" {
  const keys = run.places.get("levees") ?? [];
  if (keys.length === 0) return "none";
  const map = FLOOD_LEVEE_BANKS.find((m) => m.period === run.global.get("time-period"));
  if (!map) return "unknown";
  const banks = new Set<number>();
  for (const k of keys) {
    const [x, y] = JSON.parse(k) as [number | null, number | null];
    if (x === null || y === null) return "unknown";
    // A run records x = cellX / gridWidth and y = cellY / gridHeight of the segment's second cell.
    const cx = Math.round(x * map.gridWidth);
    const cy = Math.round(y * map.gridHeight);
    const seg = map.segments.find((s) => s.cellX === cx && s.cellY === cy);
    if (!seg) return "unknown";
    banks.add(seg.bank);
  }
  return banks.size === 1 ? "one" : "several";
}

export interface RevealResult {
  // Null when every condition can be read from the record.
  readonly unevaluable: readonly ClaimLimit[] | null;
  readonly pieces: readonly ClaimRunPiece[];
  readonly limits: readonly ClaimLimit[];
}

type Factor = readonly ClaimRevealVary[];

function factorsOf(vary: readonly ClaimRevealVary[]): Factor[] {
  const out: ClaimRevealVary[][] = [];
  for (const v of vary) {
    if ((v.together || v.either) && out.length > 0) out[out.length - 1]!.push(v);
    else out.push([v]);
  }
  return out;
}

// Plan 019, unit A3: only where the claims reading set has zones (wildfire's fold).
const isZoneSetting = (sim: RecordRead["sim"], id: string) => readingFlags(sim).zones && ZONE_SETTINGS.includes(id);

// A run's (or zone's) own value for an item; null when the record holds none.
function valueOf(run: RunView, zone: number | null, id: string): RunValue {
  if (PLACED.includes(id)) {
    const n = run.places.get(id)?.length ?? 0;
    return id === "levees" ? (n === 0 ? "none" : "placed") : n === 0 ? "not used" : "used";
  }
  if (zone !== null && run.zones.length > 0 && ZONE_SETTINGS.includes(id)) {
    return run.zones.find((z) => z.zoneIndex === zone)?.values.get(id) ?? null;
  }
  return run.global.get(id) ?? null;
}

// Every value a run (or zone) has for an item: its one value, except levees
// all on one bank, which are "placed" and "placed on one bank" (015-F1, f6).
function valuesOf(run: RunView, zone: number | null, id: string): RunValue[] {
  const v = valueOf(run, zone, id);
  return id === "levees" && v === "placed" && leveeBanks(run) === "one" ? [v, ONE_BANK] : [v];
}

const groupOf = (compare: readonly (readonly ClaimValue[])[], v: RunValue): number | null => {
  if (v === null) return null;
  const g = compare.findIndex((grp) => grp.includes(v));
  return g < 0 ? null : g;
};

// The first of a side's values that is in a group, with the group.
function matchOf(compare: readonly (readonly ClaimValue[])[], vs: readonly RunValue[]): { readonly g: number; readonly v: ClaimValue } | null {
  for (const v of vs) {
    const g = groupOf(compare, v);
    if (g !== null && v !== null) return { g, v };
  }
  return null;
}

const samePlaces = (a: RunView, b: RunView, id: string) => JSON.stringify(a.places.get(id) ?? []) === JSON.stringify(b.places.get(id) ?? []);

interface Side {
  readonly run: RunView;
  readonly zone: number | null;
}

// The arm of one factor for a pair's two sides, or null (not in the design).
// For a relative factor ("at another place") the first side is in arm 0 and
// the second in arm 1 when it moved, else 0.
const usedValue = (x: RunValue) => x === "used" || x === "placed";

// The arms of an `either` factor (tools only; see the header).
function eitherArmsOf(f: Factor, a: Side, b: Side, relative: boolean): readonly [number, number, ClaimDifference[]] | null {
  const va = f.map((v) => valueOf(a.run, a.zone, v.id));
  const vb = f.map((v) => valueOf(b.run, b.zone, v.id));
  const usedA = f.filter((_, i) => usedValue(va[i]!)).map((v) => v.id);
  const usedB = f.filter((_, i) => usedValue(vb[i]!)).map((v) => v.id);
  if (relative) {
    if (usedA.length === 0 || JSON.stringify(usedA) !== JSON.stringify(usedB)) return null;
    const moved = f.filter((v) => usedA.includes(v.id) && !samePlaces(a.run, b.run, v.id));
    if (moved.length === 0) return [0, 0, []];
    if (moved.length !== usedA.length) return null;
    return [0, 1, moved.map((v) => ({ id: v.id, from: String(va[f.indexOf(v)]), to: String(v.compare[1]![0]) }))];
  }
  const armOf = (vals: readonly RunValue[], used: readonly string[]): number | null => {
    const considered = used.length === 0 ? f.map((_, i) => i) : f.flatMap((v, i) => (used.includes(v.id) ? [i] : []));
    const groups = considered.map((i) => groupOf(f[i]!.compare, vals[i]!));
    if (groups.some((g) => g === null) || groups.some((g) => g !== groups[0])) return null;
    return groups[0]!;
  };
  const ga = armOf(va, usedA);
  const gb = armOf(vb, usedB);
  if (ga === null || gb === null) return null;
  if (ga === gb) return JSON.stringify(usedA) === JSON.stringify(usedB) ? [ga, gb, []] : null;
  const diffs: ClaimDifference[] = f.flatMap((v, i) => (va[i] !== vb[i] ? [{ id: v.id, from: va[i]!, to: vb[i]! }] : []));
  return [ga, gb, diffs];
}

function armsOf(f: Factor, a: Side, b: Side): readonly [number, number, ClaimDifference[]] | null {
  const relative = f.some((v) => v.compare.some((g) => g.some((x) => RELATIVE.includes(String(x)))));
  if (f.some((v) => v.either)) return eitherArmsOf(f, a, b, relative);
  if (relative) {
    // Both sides used or placed every item; the factor differs when every item moved.
    let moved = 0;
    const diffs: ClaimDifference[] = [];
    for (const v of f) {
      const va = valueOf(a.run, a.zone, v.id);
      const vb = valueOf(b.run, b.zone, v.id);
      if (!usedValue(va) || !usedValue(vb)) return null;
      if (!samePlaces(a.run, b.run, v.id)) {
        moved++;
        diffs.push({ id: v.id, from: String(va), to: String(v.compare[1]![0]) });
      }
    }
    if (moved === 0) return [0, 0, []];
    return moved === f.length ? [0, 1, diffs] : null;
  }
  let ga: number | null = null;
  let gb: number | null = null;
  const diffs: ClaimDifference[] = [];
  for (const v of f) {
    const ma = matchOf(v.compare, valuesOf(a.run, a.zone, v.id));
    const mb = matchOf(v.compare, valuesOf(b.run, b.zone, v.id));
    if (ma === null || mb === null) return null;
    if (ga !== null && (ma.g !== ga || mb.g !== gb)) return null;
    ga = ma.g;
    gb = mb.g;
    if (ma.g !== mb.g) diffs.push({ id: v.id, from: ma.v, to: mb.v });
  }
  return [ga!, gb!, diffs];
}

function holdOk(h: ClaimRevealHold, a: Side, b: Side): boolean {
  const va = valueOf(a.run, a.zone, h.id);
  const vb = valueOf(b.run, b.zone, h.id);
  if (va === null || vb === null) return false;
  if (h.id === "wind-direction") {
    // A direction with no wind is no direction (setup.ts sameWindDirection).
    const calm = a.run.windSpeedModel === 0 && b.run.windSpeedModel === 0;
    return calm || va === vb;
  }
  if (h.id === "spark-position" && (va === "unknown" || va === "mixed")) return false;
  if ("same" in h) {
    if (!PLACED.includes(h.id)) return va === vb;
    // Plan 012 R2: within one run (two zones) only when not used.
    if (a.run === b.run) return !usedValue(va);
    // Plan 012 R3 (the owner's ruling 11): a tool across two runs is held the
    // same when used in both or in neither, at any places; a levee (no such
    // hold in the data today) still needs the same places.
    if (h.id !== "levees") return va === vb;
    return va === vb && samePlaces(a.run, b.run, h.id);
  }
  const sa = valuesOf(a.run, a.zone, h.id);
  const sb = valuesOf(b.run, b.zone, h.id);
  return va === vb && h.values.some((x) => sa.includes(x) && sb.includes(x));
}

// A pair of sides against the conditions: the differences when it qualifies.
function pairQualifies(factors: readonly Factor[], hold: readonly ClaimRevealHold[], a: Side, b: Side): ClaimDifference[] | null {
  const diffs: ClaimDifference[] = [];
  let differing = 0;
  for (const f of factors) {
    const arms = armsOf(f, a, b);
    if (arms === null) return null;
    if (arms[0] !== arms[1]) {
      differing++;
      diffs.push(...arms[2]);
    }
  }
  if (differing !== 1) return null;
  return hold.every((h) => holdOk(h, a, b)) ? diffs : null;
}

// One run alone against `values` holds (a within-run comparison, or one piece
// of a comparison across pages).
function singleHoldsOk(hold: readonly ClaimRevealHold[], run: RunView): boolean {
  return hold.every((h) => {
    if ("same" in h) return true;
    const zones = run.zones.length > 0 && ZONE_SETTINGS.includes(h.id) ? run.zones.map((z) => z.zoneIndex) : [null];
    return zones.every((z) => valuesOf(run, z, h.id).some((v) => v !== null && h.values.includes(v)));
  });
}

function itemsOf(r: Extract<ClaimReveal, { kind: "conditions" }>): { id: string; values: readonly ClaimValue[] }[] {
  return [...r.vary.map((v) => ({ id: v.id, values: v.compare.flat() })), ...r.hold.map((h) => ({ id: h.id, values: "values" in h ? h.values : [] }))];
}

export function unevaluableOf(r: Extract<ClaimReveal, { kind: "conditions" }>): ClaimLimit[] {
  const out: ClaimLimit[] = [];
  for (const it of itemsOf(r)) {
    for (const v of it.values) {
      const why = UNEVALUABLE[String(v)];
      if (why && !out.some((o) => o.what === `${it.id} ${String(v)}`)) out.push({ what: `${it.id} ${String(v)}`, reason: why, seqs: [] });
    }
  }
  if (r.comparison === "within-run" && r.vary.some((v) => v.item !== "tool")) {
    out.push({ what: "within-run vary", reason: "A within-run comparison that varies a setting cannot be read: a run records its settings once, at Start.", seqs: [] });
  }
  return out;
}

const byKey = (p: ClaimRunPiece): number[] => {
  switch (p.kind) {
    case "zones":
      return [p.run.endedSeq, 0, ...p.zones];
    case "runs":
      return [p.runs[1].endedSeq, p.runs[0].endedSeq, ...p.zones];
    default:
      return [p.run.endedSeq, 0];
  }
};
const compareKeys = (x: number[], y: number[]) => {
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? -1) - (y[i] ?? -1);
    if (d !== 0) return d;
  }
  return 0;
};

export function evaluateReveal(record: RecordRead, reveal: Extract<ClaimReveal, { kind: "conditions" }>, via: string | null): RevealResult {
  const unevaluable = unevaluableOf(reveal);
  if (unevaluable.length > 0) return { unevaluable, pieces: [], limits: [] };
  const sim = record.sim;
  const factors = factorsOf(reveal.vary);
  const pieces: ClaimRunPiece[] = [];
  const limits: ClaimLimit[] = [];
  const zonesWanted = reveal.comparison === "zones" || reveal.comparison === "zones-or-runs";
  const runsWanted = reveal.comparison === "runs" || reveal.comparison === "zones-or-runs";
  const zoneLevel = [...reveal.vary.map((v) => v.id), ...reveal.hold.map((h) => h.id)].some((id) => isZoneSetting(sim, id));

  // Runs whose record lacks a value a condition names (e.g. wind with no scale factor).
  const missing = new Set<number>();
  const ids = [...new Set([...reveal.vary.map((v) => v.id), ...reveal.hold.map((h) => h.id)])];

  // Each run's time period, by its start seq (015-F1, f5).
  const periodOf = new Map<number, RunValue>();
  for (const page of record.pages) {
    const runs = page.runs;
    for (const run of runs) {
      periodOf.set(run.ref.startedSeq, valueOf(run, null, "time-period"));
      for (const id of ids) {
        const zones = run.zones.length > 0 && isZoneSetting(sim, id) ? run.zones.map((z) => z.zoneIndex) : [null];
        if (zones.some((z) => valueOf(run, z, id) === null)) missing.add(run.ref.startedSeq);
      }
    }
    // Plan 016, unit L5: a page-scoped reading (the Lab) reads a page's runs only for a claim the page offers.
    if (readingFlags(sim).pageScoped && !reveal.availableOn.some((a) => a.page === page.page)) continue;

    if (zonesWanted && readingFlags(sim).zones) {
      for (const run of runs) {
        for (let i = 0; i < run.zones.length; i++) {
          for (let j = i + 1; j < run.zones.length; j++) {
            const zi = run.zones[i]!.zoneIndex;
            const zj = run.zones[j]!.zoneIndex;
            const d = pairQualifies(factors, reveal.hold, { run, zone: zi }, { run, zone: zj });
            if (d !== null) pieces.push({ kind: "zones", via, run: run.ref, zones: [zi, zj], differsOn: d });
          }
        }
      }
    }

    if (runsWanted) {
      for (let i = 0; i < runs.length; i++) {
        for (let j = i + 1; j < runs.length; j++) {
          const a = runs[i]!;
          const b = runs[j]!;
          if (zoneLevel && a.zones.length > 0) {
            // Zone by zone; one piece per set of differences, listing its zones.
            const groups = new Map<string, { zones: number[]; diffs: ClaimDifference[] }>();
            for (const z of a.zones) {
              if (!b.zones.some((y) => y.zoneIndex === z.zoneIndex)) continue;
              const d = pairQualifies(factors, reveal.hold, { run: a, zone: z.zoneIndex }, { run: b, zone: z.zoneIndex });
              if (d === null) continue;
              const k = JSON.stringify(d);
              const g = groups.get(k) ?? { zones: [], diffs: d };
              g.zones.push(z.zoneIndex);
              groups.set(k, g);
            }
            for (const g of groups.values()) pieces.push({ kind: "runs", via, runs: [a.ref, b.ref], zones: g.zones, differsOn: g.diffs });
          } else {
            const d = pairQualifies(factors, reveal.hold, { run: a, zone: null }, { run: b, zone: null });
            if (d !== null) pieces.push({ kind: "runs", via, runs: [a.ref, b.ref], zones: [], differsOn: d });
          }
        }
      }
    }

    if (reveal.comparison === "within-run") {
      for (const run of runs) {
        if (!singleHoldsOk(reveal.hold, run)) continue;
        const tools = reveal.vary.filter((v) => v.item === "tool" && valueOf(run, null, v.id) === "used").map((v) => v.id);
        if (reveal.vary.length > 0 && tools.length === 0) continue;
        pieces.push({ kind: "within-run", via, run: run.ref, tools });
      }
    }

    if (readingFlags(sim).fixedPerPage.includes("time-period") && runsWanted && reveal.vary.some((v) => v.id === "time-period")) {
      for (const run of runs) {
        if (!singleHoldsOk(reveal.hold, run)) continue;
        const values: ClaimSettingValue[] = [];
        let inDesign = true;
        for (const f of factors) {
          const g = f.map((v) => matchOf(v.compare, valuesOf(run, null, v.id))?.g ?? null);
          if (g.some((x) => x === null) || g.some((x) => x !== g[0])) inDesign = false;
          for (const v of f) values.push({ id: v.id, value: valueOf(run, null, v.id) ?? "" });
        }
        if (inDesign) pieces.push({ kind: "separate-page-run", via, run: run.ref, arm: valueOf(run, null, "time-period")!, values });
      }
    }
  }

  // 015-F1 (f6): runs with a levee whose bank the table does not give.
  if (itemsOf(reveal).some((it) => it.values.includes(ONE_BANK))) {
    const unknown = record.pages.flatMap((p) => p.runs.filter((r) => leveeBanks(r) === "unknown").map((r) => r.ref.startedSeq));
    if (unknown.length > 0) {
      limits.push({
        what: "levee bank not known",
        reason:
          "These runs placed a levee at a position that is no river-bank segment of their map in packages/contracts/src/sims/flood-levee-banks.ts (or on a map with no levees), so whether their levees are on one bank cannot be read; they are not in the \"placed on one bank\" arm.",
        seqs: [...unknown].sort((x, y) => x - y),
      });
    }
  }
  if (missing.size > 0) {
    limits.push({
      what: "values not in the record",
      reason: "These runs lack a value a condition names (for wildfire, wind in miles per hour needs the run's windScaleFactor; a spark with no usable tpi has no place), so they are not compared on it.",
      seqs: [...missing].sort((x, y) => x - y),
    });
  }
  if (readingFlags(sim).fixedPerPage.includes("time-period") && reveal.vary.some((v) => v.id === "time-period")) {
    limits.push({
      what: "time period",
      reason:
        "Every flood page fixes its time period (docs/sims/flooding-model/INVENTORY.md: \"Time period only comes from the preset.\"). By the owner's ruling 3 on G3 (docs/completion/012-G3.md), runs on two pages are never joined into one revealing comparison; each run in an arm of the design is listed alone as a separate-page piece. A `hold` with `same` cannot be checked on one run and is not.",
      seqs: [],
    });
    // 015-F1 (f5): a claim that compares time periods needs runs in every arm.
    const tp = reveal.vary.find((v) => v.id === "time-period")!;
    const armOf = (seq: number): number | null => groupOf(tp.compare, periodOf.get(seq) ?? null);
    const seqsOf = (p: ClaimRunPiece): number[] => (p.kind === "runs" ? p.runs.map((r) => r.startedSeq) : [p.run.startedSeq]);
    const seen = new Set(pieces.flatMap(seqsOf).map(armOf).filter((g): g is number => g !== null));
    if (pieces.length > 0 && seen.size < tp.compare.length) {
      const seqs = [...new Set(pieces.flatMap(seqsOf))].sort((x, y) => x - y);
      const arms = (gs: number[]) => gs.map((g) => tp.compare[g]!.join(" or ")).join(", ");
      const all = tp.compare.map((_, g) => g);
      limits.push({
        what: "time-period arms not all seen",
        reason: `Runs in an arm of this claim's design were made in ${arms([...seen].sort((x, y) => x - y))} only; it compares ${arms(all)}, and ${arms(all.filter((g) => !seen.has(g)))} has none. By the owner's answer f5-period-claims of 2026-12-05 (docs/completion/OWNER-ANSWERS-2026-12-05.md: "Evidence for time-period claims says which arm it is; a claim needs both arms."), they are not listed as produced pieces until runs in every arm are; they are the runs started at these seqs.`,
        seqs,
      });
      return { unevaluable: null, pieces: [], limits };
    }
  }
  // Plan 020, unit PA4 (the owner's answer of 2026-12-08, "4) check", on the PA0 path audit's finding 4: ST-F-015's
  // "same" holds were not checked across pages): a claim that varies the time period with `same` holds keeps a
  // separate-page piece only when the runs of the comparison it belongs to hold them the same, whatever page each run
  // is on. A piece's run is kept when, among the separate-page pieces, the runs that hold every `same` item at its
  // values (`holdOk`, as for a pair on one page) fall in every arm of the time-period factor. A `same` value is an
  // equality, so those runs agree with one another too. Dropped pieces are named in a limit. Before PA4 each run was
  // checked alone (`singleHoldsOk` passes `same`), so past, present and future runs with three different storms made
  // ST-F-015's moment (docs/completion/020-PA0-path-audit.md, section 3.2). It runs after the f5 rule above, so a
  // record with an arm unseen reads exactly as before; claims with no `same` hold, or that do not vary the time
  // period, are exactly as before. When the pieces left no longer cover every arm, the heading has none (f5).
  const sameHolds = reveal.hold.filter((h) => "same" in h);
  const tpVary = reveal.vary.find((v) => v.id === "time-period");
  if (readingFlags(sim).fixedPerPage.includes("time-period") && tpVary !== undefined && sameHolds.length > 0) {
    const viewOf = new Map<number, RunView>(record.pages.flatMap((p) => p.runs.map((r) => [r.ref.startedSeq, r] as [number, RunView])));
    const single = pieces.filter((p): p is Extract<ClaimRunPiece, { kind: "separate-page-run" }> => p.kind === "separate-page-run");
    const armOfRun = (run: RunView): number | null => groupOf(tpVary.compare, valueOf(run, null, "time-period"));
    const agree = (a: RunView, b: RunView): boolean => sameHolds.every((h) => holdOk(h, { run: a, zone: null }, { run: b, zone: null }));
    const dropped: number[] = [];
    for (const p of single) {
      const a = viewOf.get(p.run.startedSeq)!;
      const arms = new Set(single.map((q) => viewOf.get(q.run.startedSeq)!).filter((b) => agree(a, b)).map(armOfRun));
      if (!tpVary.compare.every((_, g) => arms.has(g))) dropped.push(p.run.startedSeq);
    }
    if (dropped.length > 0) {
      const gone = new Set(dropped);
      for (let i = pieces.length - 1; i >= 0; i--) {
        const p = pieces[i]!;
        if (p.kind === "separate-page-run" && gone.has(p.run.startedSeq)) pieces.splice(i, 1);
      }
      limits.push({
        what: "same holds across pages",
        reason: `This claim holds ${sameHolds.map((h) => h.id).join(", ")} the same across its time periods. These runs have no run in every other time period that holds them at the same values, so they are not listed as pieces (plan 020 PA4, the owner's answer "4) check" of 2026-12-08); they are the runs started at these seqs.`,
        seqs: [...gone].sort((x, y) => x - y),
      });
      const left = new Set(pieces.filter((p) => p.kind === "separate-page-run" || p.kind === "runs").flatMap((p) => (p.kind === "runs" ? p.runs.map((r) => r.startedSeq) : [p.run.startedSeq])).map((q) => armOfRun(viewOf.get(q)!)));
      if (!tpVary.compare.every((_, g) => left.has(g))) return { unevaluable: null, pieces: [], limits };
    }
  }

  return { unevaluable: null, pieces: pieces.sort((x, y) => compareKeys(byKey(x), byKey(y))), limits };
}

// The reveal a claim's produced-runs heading evaluates: its own conditions, its
// counterpart's (seeCounterpart), or none (cannotShow).
export function revealFor(
  claim: ClaimMapRecord,
  all: readonly ClaimMapRecord[],
): { reveal: Extract<ClaimReveal, { kind: "conditions" }>; via: string | null } | { cannot: string } {
  const r = claim.reveal;
  if (r.kind === "cannot-show") return { cannot: r.reason };
  if (r.kind === "conditions") return { reveal: r, via: null };
  const other = all.find((c) => c.id === r.counterpart);
  if (!other || other.reveal.kind !== "conditions") return { cannot: `its counterpart ${r.counterpart} has no reveal conditions` };
  return { reveal: other.reveal, via: other.id };
}
