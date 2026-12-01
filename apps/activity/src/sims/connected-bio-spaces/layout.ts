// Connected Bio's layout (plan 004, unit S12).
//
// Connected Bio has no bottom bar of the kind wildfire and flood have: each
// space's toolbar sits under its own model view, and the left panel ("Explore"
// and "Sample") runs down the frame's left edge (CBIO §1, §2). So there are no
// bar controls, and no side panel that slides or opens: the right-hand panel
// is part of each space's two-up display and is always shown. With an empty
// bar and no panel, Hazbot stands for every anchor by the page's rule for a
// control (features/actions.ts, `standingSpot`).
//
// Every id named here must be in `CBIO_ANCHORS` (K3); there are none.

import type { SimLayout } from "@hazbot/contracts";

export const cbioLayout: SimLayout = { barControls: [], panel: null };
