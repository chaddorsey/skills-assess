// Plan 020, unit PA2 (fix 5; the owner, 2026-12-08, verbatim: "And do 5's suggestions."; the path audit's fix 5,
// docs/completion/020-PA0-path-audit.md section 8: `facts=1` and `tiers=1` "retire as switches (imply from
// situations=1)"; plan 020's reading: "Fold `facts` and `tiers` into `situations`, so they are implied").
//
// `situations=1` implies `facts=1` and `tiers=1`, the two switches it cannot work without (features/engine.ts
// `floodSituationsMissing`). A URL that NAMES either switch still decides it, as before PA2: `facts=1` turns the facts
// mount on without situations=1, and `facts=0` (or `facts=`) turns it off even with situations=1 (then situations=1 is
// refused for want of it, as before). So the defaults profile (src/defaults.ts) no longer lists `facts` or `tiers`.
//
// An implied switch is silent where it does not apply: a mount that would refuse a NAMED switch (e.g. `facts=1` on a
// simulation that is not flood's) refuses an implied one without saying so (see `situationsImplied`'s "implied").
//
// Pure: reads only the query string it is given. Imported by features/flood-facts.ts, features/engine.ts and
// features/lab-facts.ts, which keep their exported names (`floodFactsOn`, `floodTiersOn`).
export const SITUATIONS_SWITCH = "situations";
// The switches situations=1 implies, in the order floodSituationsMissing names them.
export const SITUATIONS_IMPLIES = ["facts", "tiers"] as const;
export type ImpliedSwitch = (typeof SITUATIONS_IMPLIES)[number];

// "named": the URL names the switch with the value 1. "implied": the URL does not name it and carries situations=1.
// null: off (named with any other value, or neither named nor implied).
export function situationsImplied(search: string, key: ImpliedSwitch): "named" | "implied" | null {
  const q = new URLSearchParams(search);
  const v = q.get(key);
  if (v !== null) return v === "1" ? "named" : null;
  return q.get(SITUATIONS_SWITCH) === "1" ? "implied" : null;
}

export const impliedSwitchOn = (search: string, key: ImpliedSwitch): boolean => situationsImplied(search, key) !== null;
