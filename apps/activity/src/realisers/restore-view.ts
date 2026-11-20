// `restoreView` (plan Unit 10, R29): the "back to my view" button's
// restoration, as an action. Refuses when there is nothing to restore. The
// captured pose lives in the view director (view.ts), shared with `view`.
import type { Realiser } from "./types";
import type { ViewDirector } from "./view";

export const restoreViewRealiser = (director: ViewDirector): Realiser<"restoreView"> => () => director.restore();
