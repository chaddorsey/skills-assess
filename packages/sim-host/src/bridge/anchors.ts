// Where a control of the simulation is, in host-page viewport pixels: the
// element's rectangle inside the iframe plus the iframe's own position.
//
// Plan 004, unit S7 (K3): an anchor is found by the locator its simulation's
// vocabulary gives it — a test id (all of wildfire's), a CSS selector, or a
// role plus visible text (flood's tabs, FLOOD §5). The lookup reports the
// anchor id it was asked for in `testId` (for wildfire the id is the test id).
import type { AnchorLocator, AnchorLookup } from "@hazbot/contracts";
import type { ReachIn } from "./reach-in";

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

// A missing test id — or an id with no locator, a locator naming no element or
// more than one, an element with a zero-size box, or a frame that cannot be
// read — is `{found:false}`. Never a zero rectangle: a caller that walked
// Hazbot to (0,0) would be pointing at the page corner.
// Plan 031 iteration 3, I3-T5: whether the control is disabled: the element itself, or (a wrapper) the one button,
// input or select inside it, is `:disabled` or aria-disabled="true".
export function controlDisabled(el: Element): boolean {
  const off = (x: Element): boolean => {
    try {
      if (x.matches(":disabled")) return true;
    } catch {
      // A document without :disabled support.
    }
    return x.getAttribute("aria-disabled") === "true";
  };
  if (off(el)) return true;
  const inner = el.querySelectorAll("button, input, select, textarea");
  return inner.length === 1 && off(inner[0]!);
}

export function anchorRect(reach: ReachIn, testId: string, locator: AnchorLocator | undefined): AnchorLookup {
  if (!locator) return { found: false, testId };
  const el = reach.find(locator);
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
    ...(controlDisabled(el.value) ? { disabled: true } : {}),
  };
}
