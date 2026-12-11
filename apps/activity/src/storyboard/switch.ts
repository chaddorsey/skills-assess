// Plan 025, unit SB-A (docs/plans/2026-12-10-025-feat-storyboard-plan.md, SB-D3): the `storyboard=1` switch's parsing
// only. The storyboard itself (storyboard/shell.ts) is loaded on demand by main.ts through `loadStoryboard`, so
// without the switch none of it exists and nothing on the page changes (no element, no style, no storage read).
// Plan 025, unit SB-G (round 5, SB-profile): in flood's defaults profile (defaults.ts), the W-SB words approved.
// Was: "In no defaults profile yet (SB-Q4 ...); test with `&storyboard=1&drafts=1`".

export const STORYBOARD_PARAM = "storyboard";
export const storyboardOn = (search: string): boolean => new URLSearchParams(search).get(STORYBOARD_PARAM) === "1";

// Loads the storyboard's modules only with the switch on; null, and the loader never called, without it.
export function loadStoryboard<T>(search: string, load: () => Promise<T>): Promise<T> | null {
  return storyboardOn(search) ? load() : null;
}
