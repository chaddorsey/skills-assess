// Plan 018, unit F4: the path position of each flood claim on a page (design
// section 6, "Positions on a path"; docs/plans/2026-12-05-018-feat-flood-engine-and-scaffolding-build-plan.md, F4).
// `deriveClaimPositions(entries, page, input)`.
//
// Which claims: those the page can reveal, i.e. the page is one of the
// `availableOn` pages of the claim's reveal (its counterpart's, for a claim read
// through its counterpart): E2's PAGE_CLAIMS (e2-offline.test.ts), here without
// its `CLAIM_SEEN` filter, which every claim with reveal conditions now passes
// (unit F1). For any other claim `path` is null.
//
// The path position (`path`), first rule that holds, in the order of E2's
// `positionOf` (docs/analysis/flood-data/E2-offline-check.md, "Path positions";
// the harness's `positionOf`), read live from the record:
//  P6  a stance linked to evidence that fits the claim's kind: an attested entry
//      of unit F3's tiers (a cited agree or disagree, on this page, whose cited
//      run held an exposed piece of the claim before the answer). The exposed
//      pieces are the claim's reveal design (a pair, the runs a condition or an
//      interaction needs, both arms of a period claim), so they fit the kind by
//      construction; a MECHANISM claim needs more: the design's kinds table
//      (section 6) gives its evidence as "a run plus what was seen during it,
//      over time", seen-enough "state reached and attended", so for a mechanism
//      claim at least one cited exposed piece must also be attended. Either
//      response counts: a disagree linked to evidence is a stance linked to
//      evidence (no label of error).
//  P5  an exposed piece of the claim on this page that is attended (F3).
//  P4  an exposed piece of the claim on this page (a produced piece or a
//      seen-enough moment, F3).
//  f5  an across-period claim (its reveal varies `time-period`) whose produced
//      heading says the arms are not all seen ("time-period arms not all seen",
//      claims/reveal.ts) and one of whose arm runs is on this page: P2 (owner
//      answer f5: "one arm alone is a P2 position, not exposure").
//  P0  no run started on this page.
//  P3  several settings moved together with no one-factor pair: among the runs
//      started on this page, two consecutive runs differ in two or more of rain,
//      storm length and starting water level, and no two runs differ in exactly
//      one (E2's `severalTogether`, the same three start values). Never a fault
//      (ruling S4); these runs are exposure for interaction claims.
//  P2  a run on this page met condition A ("past the flood's peak": a natural
//      end, or a pause or a cut whose series meets A), but nothing of this claim
//      was exposed (E2: "a condition met, not this claim's"; E2 counts a natural
//      end as met, `seenAtEndA`, and so does this module).
//  P1  otherwise: runs on this page, none past the peak.
//
// The position (`position`): `path`, except "stated-nothing-behind" when the
// record holds an agree or disagree (cited or not) on the claim's statement and
// no exposed piece of the claim on any page (design 6, last row: "a stance with
// no exposure piece"; E2's "nothing behind it"). A wonder or an opinion answer
// states nothing. `path` stays beside it: the path the student starts from.
//
// No score, no level, no verdict. A position says where on the path to testing
// the claim the student stands; positions are not compared across claims or
// students and never rank reach (plan 018, D17). Pure: no clock, no page.
import type { ClaimMap, ClaimMapRecord, ClaimEvidenceStates, EvidenceEntry, FloodClaimPosition, FloodPathPosition, FloodStance } from "@hazbot/contracts";
import { upgradeEntry } from "../evidence/upgrade";
import { onPage } from "../curricula/open-pages";
import { createFloodRunTracker } from "../sims/flooding-model/run-lifecycle";
import type { LiveRead } from "../sims/flooding-model/facts/seen-enough";
import { revealFor } from "./reveal";
import type { ClaimTiers, ExposedPiece } from "./tiers";

// The limit claims/reveal.ts writes for a period claim with runs in some arms only.
export const ARMS_NOT_ALL_SEEN = "time-period arms not all seen";

export interface PositionInput {
  readonly map: Pick<ClaimMap, "claims">;
  readonly tiers: readonly ClaimTiers[];
  readonly stances: readonly { readonly id: string; readonly stances: readonly FloodStance[] }[];
  readonly states: ClaimEvidenceStates;
  readonly reads: readonly LiveRead[];
}

const START_VALUES = ["rainIntensity", "stormDuration", "startingWaterLevel"] as const;

interface PageRun {
  readonly startedSeq: number;
  readonly values: readonly unknown[];
}

// The runs started on `page` in start order, the start seqs of those that ended
// by themselves, and every run's page.
function runsOf(entries: readonly EvidenceEntry[], page: string): { runs: PageRun[]; completed: Set<number>; pageOf: Map<number, string> } {
  const trackers = new Map<string, ReturnType<typeof createFloodRunTracker>>();
  const runs: PageRun[] = [];
  const completed = new Set<number>();
  const pageOf = new Map<number, string>();
  for (const e of entries) {
    // Plan 018, X1 Defect 1: a load of the page reaches every page's lifecycle (run-lifecycle.ts).
    if (e.kind === "session") for (const t of trackers.values()) t.observeSession?.(e.seq);
    if (e.kind !== "student-event" || e.rung === null) continue;
    let t = trackers.get(e.rung);
    if (t === undefined) trackers.set(e.rung, (t = createFloodRunTracker()));
    const x = t.observe(e.name, e.data, e.seq);
    if (x.kind === "started") {
      pageOf.set(x.startedSeq, e.rung);
      if (e.rung === page) {
        const d = (e.data ?? {}) as Record<string, unknown>;
        runs.push({ startedSeq: x.startedSeq, values: START_VALUES.map((k) => d[k]) });
      }
    } else if (x.kind === "completed" && e.rung === page) completed.add(x.startedSeq);
  }
  return { runs, completed, pageOf };
}

// E2's severalTogether.
function severalTogether(runs: readonly PageRun[]): boolean {
  let several = false;
  let one = false;
  for (let i = 0; i < runs.length; i++)
    for (let j = i + 1; j < runs.length; j++) {
      const d = runs[i]!.values.filter((x, k) => x !== runs[j]!.values[k]).length;
      if (d === 1) one = true;
      if (d >= 2 && j === i + 1) several = true;
    }
  return several && !one;
}

const piecePages = (x: ExposedPiece): string[] =>
  x.source === "seen-enough" ? [x.page] : x.piece.kind === "runs" ? x.piece.runs.map((r) => r.page) : [x.piece.run.page];

const pageCanReveal = (claim: ClaimMapRecord, all: readonly ClaimMapRecord[], page: string): boolean => {
  const rv = revealFor(claim, all);
  // Plan 019, unit F5: a view page of the open page by its map's pages (curricula/open-pages.ts); any other page as before.
  return !("cannot" in rv) && rv.reveal.availableOn.some((a) => onPage([a.page], page));
};

const variesPeriod = (claim: ClaimMapRecord, all: readonly ClaimMapRecord[]): boolean => {
  const rv = revealFor(claim, all);
  return !("cannot" in rv) && rv.reveal.vary.some((v) => v.id === "time-period");
};

export interface ClaimPosition extends FloodClaimPosition {
  readonly id: string;
}

export function deriveClaimPositions(entries0: readonly EvidenceEntry[], page: string, input: PositionInput): ClaimPosition[] {
  const entries = entries0.map(upgradeEntry);
  const { runs, completed, pageOf } = runsOf(entries, page);
  const pastPeak = completed.size > 0 || input.reads.some((r) => r.page === page && r.conditions.includes("A"));
  const several = severalTogether(runs);
  return input.map.claims.map((claim): ClaimPosition => {
    const tiers = input.tiers.find((t) => t.id === claim.id);
    const stances = input.stances.find((s) => s.id === claim.id)?.stances ?? [];
    const exposed = tiers?.exposed ?? [];
    const stated = stances.some((s) => s.response === "agree" || s.response === "disagree");
    const nothingBehind = stated && exposed.length === 0;
    if (!pageCanReveal(claim, input.map.claims, page)) {
      return { id: claim.id, pageCanReveal: false, path: null, position: nothingBehind ? "stated-nothing-behind" : null };
    }
    const path = ((): FloodPathPosition => {
      const attended = (tiers?.attended ?? []).map((a) => JSON.stringify(a.exposed));
      const fits = (pieces: readonly ExposedPiece[]) => claim.claimKind !== "mechanism" || pieces.some((x) => attended.includes(JSON.stringify(x)));
      if ((tiers?.attested ?? []).some((a) => a.page === page && fits(a.exposed))) return "P6";
      const here = exposed.filter((x) => piecePages(x).includes(page));
      if (here.length > 0) return here.some((x) => attended.includes(JSON.stringify(x))) ? "P5" : "P4";
      if (variesPeriod(claim, input.map.claims)) {
        const state = input.states.claims.find((c) => c.id === claim.id);
        const limit = state?.produced.derivable ? state.produced.limits.find((l) => l.what === ARMS_NOT_ALL_SEEN) : undefined;
        if (limit && limit.seqs.some((s) => pageOf.get(s) === page)) return "P2";
      }
      if (runs.length === 0) return "P0";
      if (several) return "P3";
      return pastPeak ? "P2" : "P1";
    })();
    return { id: claim.id, pageCanReveal: true, path, position: nothingBehind ? "stated-nothing-behind" : path };
  });
}
