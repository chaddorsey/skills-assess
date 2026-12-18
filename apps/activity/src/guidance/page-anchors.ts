// Plan 033, unit M1 (docs/completion/033-M1.md): the places of OUR page Hazbot may attend to for guidance, as page
// anchors. Data only, and small on purpose: features/page-anchors.ts imports it statically and adds these to the
// page's vocabulary ONLY when the URL carries a guidance mode (guidance/mode.ts `mounted`); without one the
// vocabulary, the dispatcher and every lookup are exactly as before. Each names an element that already exists.
import type { AnchorLocator } from "@hazbot/contracts";

export const GUIDANCE_PAGE_ANCHORS: Readonly<Record<string, AnchorLocator>> = {
  // The shelf of saved runs (features/saved-runs.ts).
  "page:saved-runs": { by: "css", selector: '[data-testid="saved-runs-shelf"]' },
  // The storyboard's paper, where its frames are (storyboard/editor.ts); it has no size while the storyboard is shut.
  "page:story-paper": { by: "css", selector: '[data-testid="storyboard-paper"]' },
};
