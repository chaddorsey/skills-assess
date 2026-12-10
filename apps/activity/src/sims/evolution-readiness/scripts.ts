// Plan 023, unit EC9 (plan 019 S10, the Lab's sims/lab/scripts.ts pattern): Evolution Readiness's authored scripts, by
// the name a page asks for. Today one wordless page tour per curriculum page, `tour-a1p1` … `tour-a10p2`, played by
// features/tour.ts when the page is entered with `tour=1` (features/tour-mount.ts).
//
// The tours are authored in docs/pedagogy/store/authored/affordances-evo.json (`pageTours`, PROPOSED: the owner's sheet
// is docs/pedagogy/review/affordance-tours-evo.md) and generated into contracts `EVO_PAGE_TOURS`
// (packages/contracts/src/claims/claim-affordances-evo.ts) by scripts/pedagogy-affordances.mjs, which checks that every
// target is an anchor the page's incarnation draws (layout.ts ER_ANCHORS_BY_MODEL) or the region `field`, and that
// each tour ends `clearPulse`, `goHome`. Wordless: look, point, ring, then clear and go home; Hazbot presses nothing.
// The simulation has no predicates, so no script here may `wait for`, use `on` or `hold`.
import { EVO_PAGE_TOURS, type SimScripts } from "@hazbot/contracts";

export const erScripts: SimScripts = { ...EVO_PAGE_TOURS };
