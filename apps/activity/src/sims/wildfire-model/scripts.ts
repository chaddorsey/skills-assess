// Wildfire's authored scripts (plan 004, unit S6), by the name a page asks for
// with `?script=<name>`. `features/script.ts` runs one from the page's
// simulation's `scripts` member and from nowhere else.
//
// The source file stays at `apps/activity/src/scripts/fixture-cross.hazbot`
// (milestone M1's script): moving it is not in S6's Files list, and
// `docs/completion/M1.md` cites that path.
//
// Plan 008, unit A5: `family-demo` drives the family (it needs `?family=`:
// `?family=1&script=family-demo`); it lives beside fixture-cross.

import type { SimScripts } from "@hazbot/contracts";
import fixtureCross from "../../scripts/fixture-cross.hazbot?raw";
import familyDemo from "../../scripts/family-demo.hazbot?raw";

export const wildfireScripts: SimScripts = { "fixture-cross": fixtureCross, "family-demo": familyDemo };
