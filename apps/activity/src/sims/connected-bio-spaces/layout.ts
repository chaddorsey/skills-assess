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

import type { SimLayout } from "@hazbot/contracts";

export const cbioLayout: SimLayout & { readonly reachControls: true } = { barControls: [], panel: null, reachControls: true };
