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
//
// Plan 009, unit M2: the three pages' wordless tours (`tour-a2p3`, `tour-a2p4`,
// `tour-a2p5`) and the first completed run's reward (`first-run-reward`),
// played by features/tour.ts with `?tour=1`; and, with the owner's leave (plan
// 009 amendment 14), unit M5's `next-page` (`?script=next-page`).

import type { SimScripts } from "@hazbot/contracts";
import fixtureCross from "../../scripts/fixture-cross.hazbot?raw";
import familyDemo from "../../scripts/family-demo.hazbot?raw";
import changeMyMindDemo from "../../scripts/change-my-mind-demo.hazbot?raw";
import changeMyMindInPlace from "../../scripts/change-my-mind-in-place.hazbot?raw";
import nextPage from "../../scripts/next-page.hazbot?raw";
import tourA2p3 from "../../scripts/tour-a2p3.hazbot?raw";
import tourA2p4 from "../../scripts/tour-a2p4.hazbot?raw";
import tourA2p5 from "../../scripts/tour-a2p5.hazbot?raw";
import firstRunReward from "../../scripts/first-run-reward.hazbot?raw";

export const wildfireScripts: SimScripts = {
  "fixture-cross": fixtureCross,
  "family-demo": familyDemo,
  // Plan 021, unit T2: the table set-up (`?family=1&script=change-my-mind-demo`).
  "change-my-mind-demo": changeMyMindDemo,
  // Plan 021 amendment 1: the set-up from on the stage (`?family=1&script=change-my-mind-in-place`).
  "change-my-mind-in-place": changeMyMindInPlace,
  "next-page": nextPage,
  "tour-a2p3": tourA2p3,
  "tour-a2p4": tourA2p4,
  "tour-a2p5": tourA2p5,
  "first-run-reward": firstRunReward,
};
