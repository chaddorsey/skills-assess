// Connected Bio's layout (plan 004, unit S12).
//
// Connected Bio has no bottom bar of the kind wildfire and flood have: each
// space's toolbar sits under its own model view, and the left panel ("Explore"
// and "Sample") runs down the frame's left edge (CBIO §1, §2). So there are no
// bar controls, and no side panel that slides or opens: the right-hand panel
// is part of each space's two-up display and is always shown. With an empty
// bar and no panel, every anchor is a control to `standingSpot`
// (features/actions.ts). `reachControls` (plan 004 amendment 95(b)) makes
// Hazbot stand so its hand ends beside the control's edge: the page's default
// rule for a control was written for a bottom bar and left the hand 25-73 px
// away here (measured, docs/completion/S12.md).
//
// Every id named here must be in `CBIO_ANCHORS` (K3); there are none.
//
// `familyGround` (plan 008 amendment 16, the owner's ruling of 2026-12-01:
// "Raise the family on CBio"): the family's feet stand 77 % of the way down the
// frame, not the default 82 % (features/family.ts, `slotsOver`). At 82 % the
// crocodile's body covered Reset by 65.1 x 31.0 px on A2P1 (008-A4.md). The
// toolbar's top is y 643.8 on A2P1 and A11P2 (frame y 16, height 802, at
// 1440 x 900); a sibling's body box ends at most 1.3 px below its feet; with
// an 8 px margin the feet must be at y <= 634.5, ground <= 0.7712; 0.77 puts
// them at y 633.5, the body boxes >= 8.9 px above the toolbar.

import type { SimLayout } from "@hazbot/contracts";

export const cbioLayout: SimLayout & { readonly reachControls: true; readonly familyGround: number } = {
  barControls: [],
  panel: null,
  reachControls: true,
  familyGround: 0.77,
};
