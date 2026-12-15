// Plan 030 ER2 (docs/completion/030-ER2.md; the owner's round-6 answer EA-E-inspect = fund, "readers over the information
// tool's records for 013, 016, 017"): readers of what the information tool showed about ONE plant over time, for three
// a2 statements. Used only by the arc (R-author; R-adapt retired, plan 031 M2) and "Change my mind" (plan 031 M1) with intro on, through ./arc-reader.ts; NOT added to
// facts/shown.ts ER_SHOWN_RULES (the ordinary nudges' list), so nothing else changes. Pure: entries in, plain data out.
//
// What they read. `AgentInspected {species, properties, at}`: the shell logs the organism's own properties at the click
// (leaf `size`, `root size`, `age`, `health`, `gen`, ...; shell/log.js plainProperties) and, on three-sunlight only, its
// location `at` (plan 030 ER2: the one field added; the library gives an organism no id). `AgentCarried {from, to}`: a
// carry. Both rounded the same way (shell/log.js point()).
//
// The same plant. Within one field (from a load or a reset to the next), the inspections are joined into plants: an
// inspection at the location where a known plant stands is that plant (of the same species and `gen`, its age not
// lower than before); a carry from where a known plant stands moves it to the carry's `to`. Otherwise a new plant. A
// plant moves only when carried (three-sunlight's plants never walk), so this is the plant's identity; two different
// plants at exactly the same rounded point would be joined (not seen in the model: the scripted young keep 20 px apart).
//
// Which run shows a pair. A pair of inspections of one plant is credited to the run whose stretch holds the LATER
// inspection: from the end of the page's previous run (or the field's load or reset, if later) to the run's end, as
// ./fold.ts reads a run's settings. So an inspection made while a run is paused belongs to that run if it is resumed,
// else to the next run. The reveal's comparison is "within-run": both inspections must be of the same field.
//
//  - ST-E-013 (true): "A plant keeps the same root size when it is moved to a new box." Shown when one plant was
//    inspected, then carried to another box (the carry's `from` and `to` in boxes of different light), then inspected
//    again, with the same `root size` (reveal-evo.json: "the root size the info tool shows before and after the plant is
//    carried").
//  - ST-E-016 (misconception, "A plant in the wrong light changes its leaf size to fit."): evidence against it when one
//    plant, wilted (health below 0.99: in light that does not suit it) at both inspections, is older at the second and
//    has the same leaf `size` ("one plant's leaf size, inspected early and late in a run").
//  - ST-E-017 (true): "A plant keeps the same leaf size all its life." Shown when one plant is older at the second
//    inspection and has the same leaf `size` (the same reveal).
// Status: computable on three-sunlight's pages (a2p7, a3p2), where `at` is recorded; on the statements' other reveal
// pages (a3p5, a5p2: other models) nothing is recorded to join inspections, so they are not read there.
//
// The boxes. three-sunlight's environment (environments/sunlight-3-flowerboxes: 58 x 49 cells of 10 px) sets `sunlight`
// by row: rows 0-14 light 7, rows 15-29 light 6, the rest light 5; the flower boxes are the bands y 65-130, 200-260 and
// 330-400 between its barriers (fixtures/evolution-readiness/environments.json). A plant dropped between boxes dies.
import type { EvidenceEntry, StudentEventEntry } from "@hazbot/contracts";
import { deriveErFacts, modelOfPage } from "./fold";
import { shownPagesOf } from "./shown";

export const ER_INSPECT_CLAIMS = ["ST-E-013", "ST-E-016", "ST-E-017"] as const;
export type ErInspectClaim = (typeof ER_INSPECT_CLAIMS)[number];
export const ER_INSPECT_MODELS: ReadonlySet<string> = new Set(["three-sunlight"]);

// three-sunlight's light at an environment y (px): 10 px rows; rows < 15 light 7, < 30 light 6, else 5.
export const threeSunlightLight = (y: number): number => {
  const row = Math.floor(y / 10);
  return row < 15 ? 7 : row < 30 ? 6 : 5;
};

type Point = { readonly x: number; readonly y: number };
export interface ErInspection {
  readonly seq: number;
  readonly at: Point;
  readonly species: string | null;
  readonly gen: number | null;
  readonly age: number | null;
  readonly size: number | string | null;
  readonly rootSize: number | string | null;
  readonly health: number | null;
  // The carries of this plant since its previous inspection (from, to), in order.
  readonly carriedBefore: readonly { readonly from: Point; readonly to: Point; readonly seq: number }[];
}

const isPoint = (p: unknown): p is Point => typeof p === "object" && p !== null && Number.isFinite((p as Point).x) && Number.isFinite((p as Point).y);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const val = (v: unknown): number | string | null => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" ? v : null);
const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y;

interface Plant {
  at: Point;
  species: string | null;
  gen: number | null;
  age: number | null;
  inspections: ErInspection[];
  pending: { from: Point; to: Point; seq: number }[];
}

// The plants of one field (the page's events after `fromSeq`, up to `toSeq`), each with its inspections in order.
export function plantsOfField(events: readonly StudentEventEntry[]): ErInspection[][] {
  const plants: Plant[] = [];
  const at = (p: Point, species: string | null) => plants.find((x) => same(x.at, p) && x.species === species) ?? null;
  for (const e of events) {
    const d = (e.data ?? {}) as Record<string, unknown>;
    if (e.name === "AgentCarried") {
      if (!isPoint(d.from) || !isPoint(d.to)) continue;
      const species = typeof d.species === "string" ? d.species : null;
      const p = at(d.from, species);
      if (p === null) continue;
      p.pending.push({ from: d.from, to: d.to, seq: e.seq });
      p.at = d.to;
    } else if (e.name === "AgentInspected") {
      if (!isPoint(d.at)) continue;
      const props = (typeof d.properties === "object" && d.properties !== null ? d.properties : {}) as Record<string, unknown>;
      const species = typeof d.species === "string" ? d.species : null;
      const gen = num(props.gen);
      const age = num(props.age);
      let p = at(d.at, species);
      // Not the same plant: another generation, or younger than when last seen.
      if (p !== null && ((p.gen !== null && gen !== null && p.gen !== gen) || (p.age !== null && age !== null && age < p.age))) {
        plants.splice(plants.indexOf(p), 1);
        p = null;
      }
      if (p === null) {
        p = { at: d.at, species, gen, age, inspections: [], pending: [] };
        plants.push(p);
      }
      p.inspections.push({ seq: e.seq, at: d.at, species, gen, age, size: val(props.size), rootSize: val(props["root size"]), health: num(props.health), carriedBefore: p.pending });
      p.pending = [];
      p.gen = gen ?? p.gen;
      p.age = age ?? p.age;
    }
  }
  return plants.map((p) => p.inspections);
}

export interface ErInspectPiece {
  readonly claim: ErInspectClaim;
  readonly seqs: readonly [number, number];
  readonly detail: readonly string[];
}

type Pair = readonly [ErInspection, ErInspection];
// Every pair (earlier, later) of one plant's inspections, with the carries between them.
const pairsOf = (ins: readonly ErInspection[]): { pair: Pair; carries: ErInspection["carriedBefore"] }[] => {
  const out: { pair: Pair; carries: ErInspection["carriedBefore"] }[] = [];
  for (let j = 1; j < ins.length; j++)
    for (let i = 0; i < j; i++)
      out.push({ pair: [ins[i]!, ins[j]!], carries: ins.slice(i + 1, j + 1).flatMap((x) => x.carriedBefore) });
  return out;
};
const older = ([a, b]: Pair) => a.age !== null && b.age !== null && b.age > a.age;
const wilted = (x: ErInspection) => x.health !== null && x.health < 0.99;

export const ER_INSPECT_RULES: readonly { readonly claim: ErInspectClaim; readonly truth: boolean; read(pair: Pair, carries: ErInspection["carriedBefore"]): string[] | null }[] = [
  {
    claim: "ST-E-013",
    truth: true,
    read([a, b], carries) {
      const moved = carries.find((c) => threeSunlightLight(c.from.y) !== threeSunlightLight(c.to.y));
      if (moved === undefined || a.rootSize === null || a.rootSize !== b.rootSize) return null;
      return [`root size ${a.rootSize} at #${a.seq} (light ${threeSunlightLight(a.at.y)}) and at #${b.seq} (light ${threeSunlightLight(b.at.y)}), carried at #${moved.seq}`];
    },
  },
  {
    claim: "ST-E-016",
    truth: false,
    read(pair) {
      const [a, b] = pair;
      if (!older(pair) || !wilted(a) || !wilted(b) || a.size === null || a.size !== b.size) return null;
      return [`leaf size ${a.size}, wilted (health ${a.health} -> ${b.health}), age ${a.age} -> ${b.age} (#${a.seq} -> #${b.seq})`];
    },
  },
  {
    claim: "ST-E-017",
    truth: true,
    read(pair) {
      const [a, b] = pair;
      if (!older(pair) || a.size === null || a.size !== b.size) return null;
      return [`leaf size ${a.size} at age ${a.age} and at age ${b.age} (#${a.seq} -> #${b.seq})`];
    },
  },
];

// Whether these readers read `claim` on `page`: one of the three, on a page of its reveal whose model records `at`.
export const erInspectReads = (claim: string, page: string): boolean =>
  (ER_INSPECT_CLAIMS as readonly string[]).includes(claim) && shownPagesOf(claim).includes(page) && ER_INSPECT_MODELS.has(modelOfPage(page) ?? "");

// What ONE run of `page` (started at `startedSeq`) showed: one piece per claim (its first pair), for the pairs whose later
// inspection is in the run's stretch. Read over the record so far; nothing for an unknown start or another model.
export function erInspectPieces(entries: readonly EvidenceEntry[], page: string, startedSeq: number): ErInspectPiece[] {
  const facts = deriveErFacts(entries, page);
  const k = facts.runs.findIndex((r) => r.startedSeq === startedSeq);
  if (k < 0 || !ER_INSPECT_MODELS.has(modelOfPage(page) ?? "")) return [];
  const run = facts.runs[k]!;
  const events = entries.filter((e): e is StudentEventEntry => e.kind === "student-event" && e.rung === page);
  const fresh = events.filter((e) => e.name === "ModelLoaded" || e.name === "ModelReset").map((e) => e.seq);
  const fieldFrom = Math.max(-Infinity, ...fresh.filter((s) => s < startedSeq));
  const prevEnd = facts.runs[k - 1]?.endedSeq ?? -Infinity;
  const from = Math.max(fieldFrom, prevEnd);
  const to = run.endedSeq ?? Infinity;
  const field = events.filter((e) => e.seq > fieldFrom && e.seq <= to);
  const out: ErInspectPiece[] = [];
  for (const rule of ER_INSPECT_RULES) {
    if (!shownPagesOf(rule.claim).includes(page)) continue;
    let hit: ErInspectPiece | null = null;
    for (const ins of plantsOfField(field)) {
      for (const { pair, carries } of pairsOf(ins)) {
        if (pair[1].seq <= from) continue;
        const d = rule.read(pair, carries);
        if (d !== null) {
          hit = { claim: rule.claim, seqs: [pair[0].seq, pair[1].seq], detail: d };
          break;
        }
      }
      if (hit !== null) break;
    }
    if (hit !== null) out.push(hit);
  }
  return out;
}

// The inspect claims ONE closed run of `page` showed.
export function erInspectShown(entries: readonly EvidenceEntry[], page: string, startedSeq: number): string[] {
  const run = deriveErFacts(entries, page).runs.find((r) => r.startedSeq === startedSeq);
  if (run === undefined || !run.closed) return [];
  return erInspectPieces(entries, page, startedSeq).map((p) => p.claim);
}
