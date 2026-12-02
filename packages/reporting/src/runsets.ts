// Sets of runs, described by what differs between them (plan 010, design rule
// 2): one setting, two settings, the same change under two circumstances, a
// repeat. Nothing here says a set is good or bad, and nothing a student ran
// can remove anything found here: adding a run only adds pairs.
//
// Simulation-agnostic: a simulation supplies its runs' set-ups and a
// Comparator that says which settings differ between two of them.

import type { ClaimKind } from "./frameworks";
import type { DescriptorId } from "./descriptors";
import type { ItemDraft } from "./extract";

export type Dimension = "materials" | "space" | "time";

export interface Comparator<T> {
  // The settings on which `a` and `b` differ, in the simulation's own order.
  differsIn(a: T, b: T): readonly string[];
  // A setting's value in `c`, as a string, for telling whether two changes are the same.
  valueOf(c: T, setting: string): string;
}

// A comparator over plain records of setting -> value, in `order`.
export function valuesComparator(order: readonly string[]): Comparator<Readonly<Record<string, string>>> {
  return {
    differsIn: (a, b) => order.filter((k) => a[k] !== b[k]),
    valueOf: (c, k) => c[k] ?? "",
  };
}

export interface PairFound {
  readonly i: number;
  readonly j: number;
  readonly differsIn: readonly string[];
}

// Every pair i < j, with what differs between them.
export function pairsOf<T>(cases: readonly T[], cmp: Comparator<T>): PairFound[] {
  const out: PairFound[] = [];
  for (let i = 0; i < cases.length; i++) {
    for (let j = i + 1; j < cases.length; j++) out.push({ i, j, differsIn: cmp.differsIn(cases[i]!, cases[j]!) });
  }
  return out;
}

export interface CrossingFound {
  // Two pairs, each differing in `setting` alone, making the same change...
  readonly first: readonly [number, number];
  readonly second: readonly [number, number];
  readonly setting: string;
  // ...under circumstances that differ in these settings.
  readonly circumstance: readonly string[];
}

// The same change in one setting tried under two circumstances: two pairs
// that each differ in that setting alone, with the same two values, whose
// circumstances differ in something else.
export function crossingsOf<T>(cases: readonly T[], cmp: Comparator<T>, pairs: readonly PairFound[] = pairsOf(cases, cmp)): CrossingFound[] {
  const single = pairs.filter((p) => p.differsIn.length === 1);
  const out: CrossingFound[] = [];
  for (let x = 0; x < single.length; x++) {
    for (let y = x + 1; y < single.length; y++) {
      const a = single[x]!;
      const b = single[y]!;
      const s = a.differsIn[0]!;
      if (b.differsIn[0] !== s) continue;
      const va = [cmp.valueOf(cases[a.i]!, s), cmp.valueOf(cases[a.j]!, s)].sort();
      const vb = [cmp.valueOf(cases[b.i]!, s), cmp.valueOf(cases[b.j]!, s)].sort();
      if (va[0] !== vb[0] || va[1] !== vb[1]) continue;
      // Compare a's first case with b's case that has the same value of s.
      const twin = cmp.valueOf(cases[b.i]!, s) === cmp.valueOf(cases[a.i]!, s) ? b.i : b.j;
      const circumstance = cmp.differsIn(cases[a.i]!, cases[twin]!).filter((k) => k !== s);
      if (circumstance.length === 0) continue;
      out.push({ first: [a.i, a.j], second: [b.i, b.j], setting: s, circumstance });
    }
  }
  return out;
}

// What one group of comparable cases shows, for deciding what it bears on.
export interface ComparisonSummary {
  readonly pairs: readonly PairFound[];
  readonly crossings: readonly CrossingFound[];
}

export function summarise<T>(cases: readonly T[], cmp: Comparator<T>): ComparisonSummary {
  const pairs = pairsOf(cases, cmp);
  return { pairs, crossings: crossingsOf(cases, cmp, pairs) };
}

// Design rule 2: whether evidence bears on a kind of claim, from what differs
// within it (SYSTEMS-REASONING-AND-PLAN-010.md section 5, Move 1):
//  - effect: a pair differing in one setting;
//  - condition: the same change tried under two circumstances;
//  - interaction: a pair differing in two settings, or the same change under
//    two circumstances (runs varying both);
//  - mechanism: a run plus what was seen during it over time (`seenOverTime`:
//    the student opened a display of change over time during or after it);
//  - whole: runs across the system brought together, read here as the cited
//    runs varying, between them, two or more different settings.
// Which setting a statement is about is not data anywhere in the stores, so an
// effect claim is not checked against the setting that differs.
export function bearsOnClaimKind(kind: ClaimKind, groups: readonly ComparisonSummary[], seenOverTime: boolean): boolean {
  const pairs = groups.flatMap((g) => g.pairs);
  const crossings = groups.flatMap((g) => g.crossings);
  switch (kind) {
    case "effect":
      return pairs.some((p) => p.differsIn.length === 1);
    case "condition":
      return crossings.length > 0;
    case "interaction":
      return crossings.length > 0 || pairs.some((p) => p.differsIn.length === 2);
    case "mechanism":
      return seenOverTime;
    case "whole":
      return new Set(pairs.flatMap((p) => p.differsIn)).size >= 2;
  }
}

// One completed run, as the run-set descriptors need it.
export interface RunView<T> {
  readonly run: number;
  readonly startedSeq: number;
  readonly endedSeq: number;
  readonly setup: T;
}

const pairDescriptor = (n: number): DescriptorId | null =>
  n === 0 ? null : n === 1 ? "ran-pair-differing-in-one-variable" : n === 2 ? "ran-pair-differing-in-two-variables" : "ran-pair-differing-in-several-variables";

const TOUCHED: Readonly<Record<Dimension, DescriptorId>> = {
  materials: "touched-materials-by-varying-a-setting",
  space: "touched-space-by-varying-a-setting",
  time: "touched-time-by-varying-a-setting",
};

const runSeqs = (...rs: readonly RunView<unknown>[]): number[] => rs.flatMap((r) => [r.startedSeq, r.endedSeq]);
const latestStart = (...rs: readonly RunView<unknown>[]): number => Math.max(...rs.map((r) => r.startedSeq));

export interface RunSetOptions<T> {
  // A setting's dimension, or null when it has none (or none is decided).
  readonly dimensionOf: (setting: string) => Dimension | null;
  // Settings varied inside one run (wildfire's zones); none by default.
  readonly variedWithin?: (run: RunView<T>) => readonly string[];
}

// The run-set descriptors over one page's completed runs, in order:
// ran-a-set-up, the pairs (one, two, several settings; a repeat), the same
// change under two circumstances, a return to an earlier set-up, and the
// dimensions touched by what each run varied (within it, or from the run
// before it on the page).
export function runSetDrafts<T>(runs: readonly RunView<T>[], cmp: Comparator<T>, opts: RunSetOptions<T>): ItemDraft[] {
  const out: ItemDraft[] = [];
  const setups = runs.map((r) => r.setup);
  const pairs = pairsOf(setups, cmp);
  for (const r of runs) out.push({ descriptor: "ran-a-set-up", seqs: runSeqs(r), act: r.startedSeq });
  for (const p of pairs) {
    const a = runs[p.i]!;
    const b = runs[p.j]!;
    const d = pairDescriptor(p.differsIn.length);
    if (d === null) out.push({ descriptor: "repeated-a-set-up", seqs: runSeqs(a, b), act: b.startedSeq });
    else out.push({ descriptor: d, seqs: runSeqs(a, b), act: b.startedSeq, facets: { differsIn: p.differsIn } });
  }
  for (const c of crossingsOf(setups, cmp, pairs)) {
    const rs = [...new Set([...c.first, ...c.second])].map((i) => runs[i]!);
    out.push({
      descriptor: "tried-same-change-under-two-circumstances",
      seqs: runSeqs(...rs),
      act: latestStart(...rs),
      key: `${c.first.join("-")}/${c.second.join("-")}`,
      facets: { change: [c.setting], circumstance: c.circumstance },
    });
  }
  // A return: a run alike to an earlier one that is not the run just before it,
  // when the run just before it differs.
  runs.forEach((r, k) => {
    if (k < 2) return;
    if (cmp.differsIn(runs[k - 1]!.setup, r.setup).length === 0) return;
    for (let j = 0; j < k - 1; j++) {
      if (cmp.differsIn(runs[j]!.setup, r.setup).length === 0) {
        out.push({ descriptor: "returned-to-an-earlier-set-up", seqs: runSeqs(runs[j]!, r), act: r.startedSeq });
        break;
      }
    }
  });
  runs.forEach((r, k) => {
    const within = opts.variedWithin?.(r) ?? [];
    const prev = k > 0 ? runs[k - 1]! : null;
    const between = prev ? cmp.differsIn(prev.setup, r.setup) : [];
    const byDim = new Map<Dimension, { settings: Set<string>; usesPrev: boolean }>();
    const note = (s: string, fromPrev: boolean) => {
      const d = opts.dimensionOf(s);
      if (d === null) return;
      const x = byDim.get(d) ?? { settings: new Set<string>(), usesPrev: false };
      x.settings.add(s);
      x.usesPrev ||= fromPrev;
      byDim.set(d, x);
    };
    for (const s of within) note(s, false);
    for (const s of between) note(s, true);
    for (const d of ["materials", "space", "time"] as const) {
      const x = byDim.get(d);
      if (!x) continue;
      out.push({
        descriptor: TOUCHED[d],
        seqs: x.usesPrev && prev ? runSeqs(prev, r) : runSeqs(r),
        act: r.startedSeq,
        facets: { dimension: [d], settings: [...x.settings].sort() },
      });
    }
  });
  return out;
}
