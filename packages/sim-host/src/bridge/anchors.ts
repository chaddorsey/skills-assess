// Where a control of the simulation is, in host-page viewport pixels: the
// element's rectangle inside the iframe plus the iframe's own position.
import type { AnchorLookup } from "@hazbot/contracts";
import type { ReachIn } from "./reach-in";

// A missing test id — or an element with a zero-size box, or a frame that
// cannot be read — is `{found:false}`. Never a zero rectangle: a caller that
// walked Hazbot to (0,0) would be pointing at the page corner.
export function anchorRect(reach: ReachIn, testId: string): AnchorLookup {
  const el = reach.query(testId);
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
