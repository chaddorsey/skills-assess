// Where a control of the simulation is, in host-page viewport pixels: the
// element's rectangle inside the iframe plus the iframe's own position.
//
// Plan 004, unit S7 (K3): an anchor is found by the locator its simulation's
// vocabulary gives it — a test id (all of wildfire's), a CSS selector, or a
// role plus visible text (flood's tabs, FLOOD §5). The lookup reports the
// anchor id it was asked for in `testId` (for wildfire the id is the test id).
import type { AnchorLocator, AnchorLookup } from "@hazbot/contracts";
import type { ReachIn } from "./reach-in";

// A missing test id — or an id with no locator, a locator naming no element or
// more than one, an element with a zero-size box, or a frame that cannot be
// read — is `{found:false}`. Never a zero rectangle: a caller that walked
// Hazbot to (0,0) would be pointing at the page corner.
export function anchorRect(reach: ReachIn, testId: string, locator: AnchorLocator | undefined): AnchorLookup {
  if (!locator) return { found: false, testId };
  const el = reach.find(locator);
  if (!el.ok || !el.value) return { found: false, testId };
  const inner = el.value.getBoundingClientRect();
  if (!(inner.width > 0 && inner.height > 0)) return { found: false, testId };
  const frame = reach.frameRect();
  return {
    found: true,
    testId,
    rect: { x: frame.x + inner.left, y: frame.y + inner.top, width: inner.width, height: inner.height },
  };
}
