// Plan 023, unit EC9 (plan 019 S10, the Lab's sims/lab/scripts.ts pattern): Evolution Readiness's authored scripts, by
// the name a page asks for. Today one wordless page tour per curriculum page, `tour-a1p3` … `tour-a10p9`, played by
// features/tour.ts when the page is entered with `tour=1` (features/tour-mount.ts).
//
// The tours are authored in docs/pedagogy/store/authored/affordances-evo.json (`pageTours`; the owner's sheet is
// docs/pedagogy/review/affordance-tours-evo.md) and generated into contracts `EVO_PAGE_TOURS`
// (packages/contracts/src/claims/claim-affordances-evo.ts) by scripts/pedagogy-affordances.mjs, which checks that every
// target is an anchor the page's incarnation draws (layout.ts ER_ANCHORS_BY_MODEL) or the region `field`, and that
// each tour ends `clearPulse`, `goHome`. Wordless: look, point, ring, then clear and go home; Hazbot presses nothing.
// The simulation has no predicates, so no script here may `wait for`, use `on` or `hold`.
//
// Plan 023, orchestrator at EC9's merge (best guess BG44; was `{ ...EVO_PAGE_TOURS }` always): features/tour-mount.ts
// (shared code) plays a page's script with `tour=1` alone and reads no curriculum's `drafts`, so a PROPOSED tour is
// present only when the page's address carries drafts=1.
// Plan 028, unit AP (the owner's DEC-drafts-guards yes, 2026-12-10; was `ER_QUESTIONS_SHOWN ? { ...EVO_PAGE_TOURS } :
// {}`, the guard borrowed from the questions member, which no longer has one): the tours the owner APPROVED
// (contracts EVO_PAGE_TOURS_APPROVED: 19 of the 21; the tours of a3p2 and a10p9 are new since the owner's review) are
// always present; the others only with drafts=1. The address is read ONCE, when this module loads, by the rule of
// features/scaffold-words.ts `draftsOn` (restated so this module imports no feature); in Node (no page address) every
// tour is present. `globalThis.location` is read, not the page global by name (src/actions/import-graph.test.ts).
import { EVO_PAGE_TOURS, EVO_PAGE_TOURS_APPROVED, type SimScripts } from "@hazbot/contracts";

export function erScriptsAt(search: string | null): SimScripts {
  const drafts = search === null || new URLSearchParams(search).get("drafts") === "1";
  return Object.fromEntries(Object.entries(EVO_PAGE_TOURS).filter(([name]) => drafts || EVO_PAGE_TOURS_APPROVED.includes(name)));
}
const LOADED_AT: string | null = (globalThis as { location?: { search?: unknown } }).location?.search === undefined ? null : String((globalThis as { location: { search: unknown } }).location.search);
export const erScripts: SimScripts = erScriptsAt(LOADED_AT);
