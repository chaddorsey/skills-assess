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
// Plan 028, unit AP2-approve (the owner's "I approve the alt text and page tours.", 2026-12-11, plan 028 section 11b; was:
// the tours the owner had approved (EVO_PAGE_TOURS_APPROVED, 19 of the 21) always present and the other two, a3p2 and
// a10p9, only with drafts=1, the guard of plan 028 unit AP's DEC-drafts-guards): every one of the 21 page tours is
// approved, so every one is present and `tour=1` alone plays it (features/tour-mount.ts reads no curriculum's `drafts`).
import { EVO_PAGE_TOURS, type SimScripts } from "@hazbot/contracts";

export const erScripts: SimScripts = { ...EVO_PAGE_TOURS };
