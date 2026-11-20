// The simulation's iframe: same origin, at /sim/index.html?<rung parameters>.
// No `allowfullscreen`, and fullscreen denied by Permissions Policy (plan K1:
// Concord's fullscreen button must not render, so it cannot fullscreen the
// simulation out from under our overlays).

// Rung 1: Concord's Activity 2 page 3 parameters with `hazbotRules` removed
// (plan K5). A placeholder until Unit 6's rung table is swapped in at merge.
export const RUNG1_PARAMS =
  "preset=plainsTwoZone&helitackAvailable=false&fireLineAvailable=false&severeDroughtAvailable=false" +
  "&showBurnIndex=false&forestWithSuppressionAvailable=false&showZoneLines";

export const SIM_TITLE = "Wildfire simulation";

export const simUrl = (params: string): string => `/sim/index.html?${params}`;

// Creates the iframe inside `slot` with its `src` already set, which the LARA
// host needs (it takes the target origin from `src`). Create the host in the
// same task, before the simulation can say hello.
export function createSimFrame(slot: HTMLElement, params: string = RUNG1_PARAMS): HTMLIFrameElement {
  const iframe = document.createElement("iframe");
  iframe.className = "sim-frame";
  iframe.dataset.testid = "sim-frame";
  iframe.title = SIM_TITLE;
  // Leaving out `allowfullscreen` is not enough for a same-origin frame: the
  // Permissions Policy default for `fullscreen` is 'self', so the frame could
  // still go fullscreen and Concord's button would render. Deny it outright.
  iframe.allow = "fullscreen 'none'";
  iframe.src = simUrl(params);
  slot.appendChild(iframe);
  return iframe;
}
