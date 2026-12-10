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
//
// Plan 023, orchestrator at EC9's merge (best guess BG44; was `{ ...EVO_PAGE_TOURS }` always): the tours are PROPOSED,
// and features/tour-mount.ts (shared code this plan does not edit) plays a page's script with `tour=1` alone. So the
// scripts are present only when the page's address carries drafts=1, by the rule and the one read of the address that
// the curriculum's questions member uses (curricula/evolution-readiness/index.ts ER_QUESTIONS_SHOWN, BG40). In Node
// (no page address) they are present.
import { EVO_PAGE_TOURS, type SimScripts } from "@hazbot/contracts";
import { ER_QUESTIONS_SHOWN } from "../../curricula/evolution-readiness/index";

export const erScripts: SimScripts = ER_QUESTIONS_SHOWN ? { ...EVO_PAGE_TOURS } : {};
