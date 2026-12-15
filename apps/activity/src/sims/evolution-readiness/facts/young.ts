// Plan 030 EA (docs/completion/030-EA.md; the owner's round-4 answer BR4-E-adapt = after-intro): readers of what ONE
// Evolution Readiness run showed about the leaf sizes of the young of ONE parent, for two a2 statements that had no
// reader (BR4-E-adapt's list: ST-E-011, 013, 014, 015, 016, 017, 019). Used only by the arc (R-author; R-adapt retired, plan 031 M2) and "Change my mind" (plan 031 M1) with
// intro on; NOT added to facts/shown.ts ER_SHOWN_RULES, whose claims list the ordinary nudges read (R-er-revisit,
// R-er-suggest), so nothing else changes. Pure: entries in, plain data out.
//
// What they read: the model's own state at the run's readings (./fold.ts `states`: a reading at each Start, pause and
// the closing act), the focus trait's counts (`size` of the varied plants on three-sunlight, a2p7 and a3p2). The state
// holds no parentage, so a rule reads only a run whose FIRST reading counts exactly one plant of the focus species: that
// plant is the one parent (three-sunlight's seed pack has limit 1; reveal-evo.json "the leaf sizes of the young").
// The young at a later reading are that reading's plants less the parent, counted at the parent's size. A run whose
// parent died before the reading is read with one young too few of the parent's size: a rule may then miss what the run
// showed (never shows what it did not).
//
//  - ST-E-014 (true): "A few young plants have leaves a bit bigger or smaller than their parent's." Shown when, at a
//    later reading, some young have a size other than the parent's, every such size is one step from it, and they are
//    fewer than the young of the parent's size.
//  - ST-E-015 (misconception): "All the young of one plant are just like each other." Shown (as evidence against it)
//    when, at a later reading, the young hold two or more sizes.
// Status of both: computable for a one-parent run (what the statement says is what the counts show); a run with more
// than one plant at its first reading shows nothing here.
//
// Left without a reader, and why (each listed in docs/completion/030-EA.md):
//  - ST-E-011 ("A plant that makes no flower leaves no young"): the state is read only at Starts and pauses, so whether a
//    plant never flowered between two readings is not in it.
//  - ST-E-013, 016, 017 (one plant's root or leaf size before and after a move, or early and late): the state counts
//    sizes and holds no organism's identity; the reveal reads them with the info tool (events), not the state.
//    Plan 030 ER2 (EA-E-inspect = fund): now read over the info tool's records, ./inspect.ts.
//  - ST-E-019 ("A young plant that differs from its parent can grow well where the parent would wilt"): needs leaf size
//    and health together per box; the state counts each trait apart. Plan 030 ER2 (EA-E-places-three = fund): the shell
//    now records three-sunlight's places; read in ./young-places.ts.
import type { EvidenceEntry } from "@hazbot/contracts";
import { deriveErFacts, type ErRunFacts, type ErStateAt } from "./fold";
import { shownPagesOf } from "./shown";

export const ER_YOUNG_CLAIMS = ["ST-E-014", "ST-E-015"] as const;
export type ErYoungClaim = (typeof ER_YOUNG_CLAIMS)[number];

type Counts = { readonly [value: string]: number };

const readingsOf = (run: ErRunFacts): readonly ErStateAt[] => (!run.closed || run.atEnd === null ? [] : [...run.states].sort((a, b) => a.seq - b.seq));

// The one parent's size and the young at each later reading, or null (not a one-parent run of a focus trait).
function youngOf(run: ErRunFacts): { readonly parent: string; readonly at: readonly { readonly seq: number; readonly young: Counts }[]; readonly firstSeq: number } | null {
  const rs = readingsOf(run);
  if (rs.length < 2) return null;
  const f = rs[0]!.state.focus;
  if (f === null) return null;
  const first = rs[0]!.state.counts[f.species]?.by[f.trait] ?? {};
  const sizes = Object.keys(first).filter((v) => (first[v] ?? 0) > 0);
  if ((rs[0]!.state.counts[f.species]?.total ?? 0) !== 1 || sizes.length !== 1) return null;
  const parent = sizes[0]!;
  const at = rs.slice(1).map((r) => {
    const c: Record<string, number> = { ...(r.state.counts[f.species]?.by[f.trait] ?? {}) };
    if ((c[parent] ?? 0) > 0) c[parent] = c[parent]! - 1;
    return { seq: r.seq, young: c };
  });
  return { parent, at, firstSeq: rs[0]!.seq };
}

const present = (c: Counts): string[] => Object.keys(c).filter((v) => (c[v] ?? 0) > 0).sort();

export interface ErYoungRule {
  readonly claim: ErYoungClaim;
  read(run: ErRunFacts): { readonly seqs: readonly number[]; readonly detail: readonly string[] } | null;
}

export const ER_YOUNG_RULES: readonly ErYoungRule[] = [
  {
    claim: "ST-E-014",
    read(run) {
      const y = youngOf(run);
      if (y === null) return null;
      const p = Number(y.parent);
      for (const r of y.at) {
        const other = present(r.young).filter((v) => v !== y.parent);
        if (other.length === 0 || !Number.isFinite(p)) continue;
        if (!other.every((v) => Math.abs(Number(v) - p) === 1)) continue;
        const n = other.reduce((s, v) => s + r.young[v]!, 0);
        if (n < (r.young[y.parent] ?? 0)) return { seqs: [y.firstSeq, r.seq], detail: [`parent size ${y.parent}`, `young at #${r.seq}: ${present(r.young).map((v) => `${v}: ${r.young[v]}`).join(", ")}`] };
      }
      return null;
    },
  },
  {
    claim: "ST-E-015",
    read(run) {
      const y = youngOf(run);
      if (y === null) return null;
      const r = y.at.find((x) => present(x.young).length >= 2);
      return r === undefined ? null : { seqs: [y.firstSeq, r.seq], detail: [`parent size ${y.parent}`, `young at #${r.seq} of sizes ${present(r.young).join(", ")}`] };
    },
  },
];

// Whether the young readers read `claim` on `page` (its reveal's pages).
export const erYoungReads = (claim: string, page: string): boolean => (ER_YOUNG_CLAIMS as readonly string[]).includes(claim) && shownPagesOf(claim).includes(page);

// The young claims ONE closed run of `page` (started at `startedSeq`) showed.
export function erYoungShown(entries: readonly EvidenceEntry[], page: string, startedSeq: number): string[] {
  const run = deriveErFacts(entries, page).runs.find((r) => r.startedSeq === startedSeq);
  if (run === undefined) return [];
  return ER_YOUNG_RULES.filter((r) => shownPagesOf(r.claim).includes(page) && r.read(run) !== null).map((r) => r.claim);
}
