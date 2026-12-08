// Plan 019, unit G9 (docs/completion/019-G9.md; the owner, 2026-12-08, verbatim: "Can you give me a switch to display a
// subtle button at lower left to trigger a family dispute at any given time?", then "actually lower right"): the
// `dispute=1` switch's parsing only. The button itself (features/dispute.ts) is loaded on demand by main.ts through
// `loadDispute`, so without the switch none of it exists and nothing on the page changes.
//
// A TESTING CONTROL: in no defaults profile (defaults.ts), never default-on.
//
// The family: a dispute is the family's (a triad: three siblings, each holding one sign), so `dispute=1` implies
// `family=1` when the URL (merged with the defaults profile) names no `family` at all. A URL that names it, even
// empty (`family=`, which turns the family off), keeps its own value; the button then shows the triad poser's own
// refusal ("triads=1 is refused: it needs a family on the page (family=)").
//
// Not implied: `triads=1`. Flood's and wildfire's defaults profiles carry it; on the Lab the triads are drafts
// (curricula: `labFace.drafts` keeps "triads"; defaults.ts leaves triads=1 out of the Lab's profile) and the existing
// gating is respected. Without a triad poser the button says why.

export const DISPUTE_PARAM = "dispute";
export const disputeOn = (search: string): boolean => new URLSearchParams(search).get(DISPUTE_PARAM) === "1";

// `search` with `family=1` appended when the dispute switch is on and the parameters name no `family`; otherwise
// `search` unchanged, byte for byte (so without the switch nothing changes).
export function withDisputeFamily(search: string): string {
  if (!disputeOn(search)) return search;
  if (new URLSearchParams(search).has("family")) return search;
  return search === "" || search === "?" ? "?family=1" : `${search}&family=1`;
}

// Loads the button's module only with the switch on (main.ts passes `() => import("./features/dispute")`); null,
// and the loader never called, without it.
export function loadDispute<T>(search: string, load: () => Promise<T>): Promise<T> | null {
  return disputeOn(search) ? load() : null;
}
