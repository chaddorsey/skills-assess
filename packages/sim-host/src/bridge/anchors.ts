// Where a control of the simulation is, in host-page viewport pixels: the
// element's rectangle inside the iframe plus the iframe's own position.
import type { AnchorLookup } from "@hazbot/contracts";
import type { ReachIn } from "./reach-in";

// A missing test id — or an element with a zero-size box, or a frame that
// cannot be read — is `{found:false}`. Never a zero rectangle: a caller that
// walked Hazbot to (0,0) would be pointing at the page corner.
// One computed corner radius ("8px", "8px 4px", "50%") as px, taking the
// horizontal component. Percentages are of the box's width; like CSS, a radius
// never exceeds half the shorter side. Unreadable -> 0.
function cornerPx(value: string, width: number, height: number): number {
  const n = Number.parseFloat(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  const px = value.trim().split(/\s+/)[0]!.endsWith("%") ? (n / 100) * width : n;
  return Math.min(px, Math.min(width, height) / 2);
}

function cornerRadii(el: Element, width: number, height: number): [number, number, number, number] | undefined {
  const view = el.ownerDocument?.defaultView;
  if (!view) return undefined;
  const cs = view.getComputedStyle(el);
  return [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius].map(
    (v) => cornerPx(v ?? "", width, height),
  ) as [number, number, number, number];
}

export function anchorRect(reach: ReachIn, testId: string): AnchorLookup {
  const el = reach.query(testId);
  if (!el.ok || !el.value) return { found: false, testId };
  const inner = el.value.getBoundingClientRect();
  if (!(inner.width > 0 && inner.height > 0)) return { found: false, testId };
  const frame = reach.frameRect();
  const radii = cornerRadii(el.value, inner.width, inner.height);
  return {
    found: true,
    testId,
    rect: { x: frame.x + inner.left, y: frame.y + inner.top, width: inner.width, height: inner.height },
    ...(radii ? { radii } : {}),
  };
}
