import type { EvidenceRef } from "@hazbot/contracts";

// Evidence references (contracts EvidenceRef), read by kind (plan 016, unit L6c (b)). Every reader of an answer's or a
// version's evidence that wants the RUN NUMBERS it cites goes through `refRun`, so each kind is handled by name here
// and a new kind is a compile error until it is:
//  - `run`: the run number of the page's own simulation (the record's run tracker for entries with no `frame`);
//  - `item` (the owner, 2026-12-07): a saved item by its id, which may be a companion simulation's run (the companion
//    page's card). It is NOT a run number of the page's own simulation, so it is not read as one; a reader that wants
//    saved items reads `refItem` (claims/linked.ts, the inspector);
//  - `runPoint` (plan 020 PA4): an UNFINISHED run of the page's own simulation, by `startedSeq` and `atSeq`. It has no
//    run number, so `refRun` reads none; a reader that wants it reads `refPoint`;
//  - `graph`, `snapshot`: reserved, no fields; never filled yet.
// On every record written before L6c (b) only `run` occurs, so these read exactly as the `kind === "run"` tests they
// replace.

export function refRun(r: EvidenceRef): number | null {
  switch (r.kind) {
    case "run":
      return r.run;
    case "item":
    case "runPoint":
    case "graph":
    case "snapshot":
      return null;
    default: {
      const unhandled: never = r;
      return unhandled;
    }
  }
}

// The saved item a reference names, or null.
export const refItem = (r: EvidenceRef): string | null => (r.kind === "item" ? r.item : null);

// The run numbers `refs` cite, in order (repeats kept, as before).
export const citedRunNumbers = (refs: readonly EvidenceRef[]): number[] => refs.flatMap((r) => {
  const n = refRun(r);
  return n === null ? [] : [n];
});

// The saved items `refs` cite, in order.
export const citedItems = (refs: readonly EvidenceRef[]): string[] => refs.flatMap((r) => {
  const i = refItem(r);
  return i === null ? [] : [i];
});

// Plan 020, unit PA4: the unfinished run a reference names (contracts engine.ts `runPoint`), or null.
export const refPoint = (r: EvidenceRef): { readonly startedSeq: number; readonly atSeq: number } | null =>
  r.kind === "runPoint" ? { startedSeq: r.startedSeq, atSeq: r.atSeq } : null;
