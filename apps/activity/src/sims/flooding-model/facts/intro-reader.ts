// Plan 030, unit U6 (docs/plans/2026-12-10-030-intro-triads-investigation.md A5.3, B3.4): flood's reader port for the
// intro sequence (evidence/intro-sequence.ts IntroReader). The statement ids one run of `page` has shown enough of: the
// seen-enough moments of the flood snapshot's `seenEnough` part (claims/seen-enough-moments.ts deriveSeenEnough,
// unchanged, reached through ./snapshot.ts as every reader outside src/claims reaches it) whose run is that run. An
// intro sign is a one-run claim (IT4), so only the moment's own run is read (`with` is not). For a saved MOMENT
// (`pausedSeq`), only reads at or before the pause count. Pure.
//
// Plan 030 round 4 (docs/completion/030-R4.md; the owner's answers on round 3's results: R3-effect = intro-only, and
// Q2-M1, M2, G1, G2, G3 approved), two additions, both read ONLY through this port (the intro selection, the save
// nudge's "supports"), never by an ordinary card, triad, reach, tier or report:
//  1. INTRO-ONLY RUN CONDITIONS (`floodIntroReaderFor(rows)`): a row's `introHolds` replace the sign's G3 hold in a COPY
//     of the claims map handed to deriveSeenEnough (its `map` parameter), so its seen-enough condition is evaluated
//     exactly as before (ST-F-009 / ST-F-032: C, flooded at or after the run's own rain-stop hour) but without the
//     short-storm hold. FLOOD_CLAIM_MAP itself is never changed. Every live row naming a sign carries the same
//     condition (the authoring check's IT15), so the rows' conditions merge by sign.
//  2. INTRO-ONLY STATEMENTS (contracts INTRO_STATEMENTS, in no ordinary table): each read by its own reader over ONE
//     run's series (the read's `time-course` entry, as far as the read goes): "past-the-peak" (condition A without its
//     no-flood exception: a flooded peak, a lower area later, at or after the rain's stop hour), "floods-after-rain-
//     start" (at most 1 acre up to the rain's start hour plus delayHours, above 1 acre later), "peak-below-fraction"
//     (past a flooded peak, and the highest area of the series read below fraction x mapAcres); and only when the run's
//     settings meet the statement's `hold`.
import { FLOOD_CLAIM_MAP, FLOOD_STORM_LENGTHS, FLOOD_TIME_COURSE_FORMAT, INTRO_STATEMENTS, type ClaimMapRecord, type EvidenceEntry, type IntroHold, type IntroStatementRow, type IntroTriadRow } from "@hazbot/contracts";
import type { IntroReader } from "../../../evidence/intro-sequence";
import { upgradeEntry } from "../../../evidence/upgrade";
import { deriveLiveReads } from "./seen-enough";
import { buildFloodSnapshot, deriveFloodSeenEnough } from "./snapshot";

// The port with no intro-only condition and no intro-only statement (round 3's reader, unchanged).
export const floodIntroReader: IntroReader = (entries: readonly EvidenceEntry[], page: string, startedSeq: number, pausedSeq: number | null) => {
  const moments = buildFloodSnapshot(entries, page, undefined, { tiers: true }).seenEnough!.moments.filter((m) => m.startedSeq === startedSeq && (pausedSeq === null || m.seq <= pausedSeq));
  return [...new Set(moments.map((m) => m.claim))];
};

// The rows' intro-only holds, merged by sign (IT15 makes them agree).
export function introHoldsOf(rows: readonly Partial<Pick<IntroTriadRow, "introHolds">>[]): Readonly<Record<string, readonly IntroHold[]>> {
  const out: Record<string, readonly IntroHold[]> = {};
  for (const r of rows) for (const [id, h] of Object.entries(r.introHolds ?? {})) if (!(id in out)) out[id] = h;
  return out;
}

// A copy of the claims map whose records named in `holds` carry that hold in place of their own. Nothing else differs.
export function claimMapWithIntroHolds(holds: Readonly<Record<string, readonly IntroHold[]>>): { readonly claims: readonly ClaimMapRecord[] } {
  if (Object.keys(holds).length === 0) return FLOOD_CLAIM_MAP;
  return {
    claims: FLOOD_CLAIM_MAP.claims.map((c) => {
      const h = holds[c.id];
      if (h === undefined || c.reveal.kind !== "conditions") return c;
      return { ...c, reveal: { ...c.reveal, hold: h.map((x) => ({ item: x.item, id: x.id, values: [...x.values] })) } } as ClaimMapRecord;
    }),
  };
}

const FLOODED = FLOOD_TIME_COURSE_FORMAT.floodedAboveAcres;
const lengthOf = (word: string | null) => FLOOD_STORM_LENGTHS.find((l) => l.word === word) ?? null;

// Whether ONE series (its hours 0 to its last point) shows intro-only statement `s`, for a run of `values`. Pure.
export function introStatementShown(s: Pick<IntroStatementRow, "reader" | "hold">, area: readonly (number | null | undefined)[], values: Readonly<Record<string, string | null>>): boolean {
  for (const h of s.hold) if (!h.values.includes(values[h.id] ?? "")) return false;
  const length = lengthOf(values["storm-length"] ?? null);
  const flooded = (a: number | null | undefined): boolean => a !== null && a !== undefined && a > FLOODED;
  // Condition A without its no-flood exception: past a flooded peak (at or after the rain's stop hour when known).
  const pastPeak = (): boolean => {
    let v = Number.NEGATIVE_INFINITY;
    let p = -1;
    for (let h = 0; h < area.length; h++) {
      const a = area[h];
      if (a !== null && a !== undefined && a > v) {
        v = a;
        p = h;
      }
      if (v > FLOODED && p < h && a !== null && a !== undefined && a < v && (length === null || h >= length.rainStopHour)) return true;
    }
    return false;
  };
  switch (s.reader.kind) {
    case "past-the-peak":
      return pastPeak();
    case "peak-below-fraction": {
      if (!pastPeak()) return false;
      let max = Number.NEGATIVE_INFINITY;
      for (const a of area) if (a !== null && a !== undefined && a > max) max = a;
      return max < s.reader.fraction * s.reader.mapAcres;
    }
    case "floods-after-rain-start": {
      if (length === null) return false;
      const until = length.rainStartHour + s.reader.delayHours;
      if (area.length <= until) return false;
      for (let h = 0; h <= until; h++) if (flooded(area[h])) return false;
      for (let h = until + 1; h < area.length; h++) if (flooded(area[h])) return true;
      return false;
    }
    // Plan 030 WP: wildfire's kinds (contracts IntroStatementReader) are not read over a flood series; only a row naming
    // the statement brings it here, and no flood row names a wildfire statement.
    default:
      return false;
  }
}

// The port for the page's intro rows: round 3's reading with the rows' intro-only holds applied to their signs, plus
// the intro-only statements the rows name, each read over the run's reads (at or before `pausedSeq` for a saved moment).
export function floodIntroReaderFor(rows: readonly (Pick<IntroTriadRow, "signs"> & Partial<Pick<IntroTriadRow, "introHolds">>)[], statements: readonly IntroStatementRow[] = INTRO_STATEMENTS): IntroReader {
  const map = claimMapWithIntroHolds(introHoldsOf(rows));
  const named = new Set(rows.flatMap((r) => r.signs));
  const mine = statements.filter((s) => named.has(s.id));
  return (entries, page, startedSeq, pausedSeq) => {
    const moments = deriveFloodSeenEnough(entries, page, map).moments.filter((m) => m.startedSeq === startedSeq && (pausedSeq === null || m.seq <= pausedSeq));
    const out = new Set(moments.map((m) => m.claim));
    if (mine.length > 0) {
      const reads = deriveLiveReads(entries, page).reads.filter((r) => r.page === page && r.startedSeq === startedSeq && (pausedSeq === null || r.seq <= pausedSeq));
      const bySeq = new Map(entries.map((e) => [e.seq, e]));
      for (const r of reads) {
        const e = bySeq.get(r.courseSeq);
        if (e === undefined) continue;
        const tc = upgradeEntry(e);
        if (tc.kind !== "time-course") continue;
        for (const s of mine) if (introStatementShown(s, tc.area ?? [], r.values)) out.add(s.id);
      }
    }
    return [...out];
  };
}
