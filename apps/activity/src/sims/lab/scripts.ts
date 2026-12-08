// Plan 016, unit L7 (section 6b.3 L7; plan 019 S10 and OD11's pattern): the Lab water model's authored scripts, by the
// name a page asks for. Today only its two page tours, `tour-a2p5` and `tour-a3p2`, played by features/tour.ts when the
// page is entered with `tour=1` (features/tour-mount.ts).
//
// The tours are authored in docs/pedagogy/store/authored/affordances-lab.json (`pageTours`, APPROVED since plan 019 unit M2, the owner's G2 mark 4=A; was PROPOSED: the owner's sheet
// is docs/pedagogy/review/affordance-tours-lab.md) and generated into contracts `LAB_PAGE_TOURS`
// (packages/contracts/src/claims/claim-affordances-lab.ts) by scripts/pedagogy-affordances.mjs, which checks that every
// target is an anchor or region the page draws and that the follow button is pointed at, never ringed (it is disabled
// until the model runs: docs/completion/016-L0.md). Wordless: look, point, ring, then clear and go home; Hazbot presses
// nothing. The Lab has no predicates (K7), so no script here may `wait for`, use `on` or `hold`.
import { LAB_PAGE_TOURS, type SimScripts } from "@hazbot/contracts";

export const labScripts: SimScripts = { ...LAB_PAGE_TOURS };
