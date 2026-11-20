// The surface: the simulation is the main show (R5). Layout, as a 2×2 grid
// (styles in index.html):
//
//   ┌──────┬──────────────────────────────┐
//   │      │                              │
//   │      │        simulation (sim)      │
//   │ home │                              │
//   ├──────┼──────────────────────────────┤
//   │      │        prompt area           │
//   └──────┴──────────────────────────────┘
//
// `home` is Hazbot's resting place: the lower part of a quiet gutter to the
// lower-left of the simulation frame, off the terrain (plan "Interaction
// defaults"). The prompt area starts with no children and no text; nothing on
// the surface shows words at start.
import type { Rect, SurfaceId } from "@hazbot/contracts";

export interface Surface {
  readonly root: HTMLElement;
  // The simulation's iframe goes in here.
  readonly simSlot: HTMLElement;
  // Empty at start; units add prompts to it.
  readonly promptArea: HTMLElement;
  readonly home: HTMLElement;
  // The named place's rectangle in viewport pixels, measured now (plain data).
  rectOf(id: SurfaceId): Rect;
}

const div = (className: string, testId: string): HTMLDivElement => {
  const el = document.createElement("div");
  el.className = className;
  el.dataset.testid = testId;
  return el;
};

export function createSurface(root: HTMLElement): Surface {
  root.classList.add("surface");
  root.dataset.testid = "surface";

  const home = div("surface-home", "hazbot-home");
  home.setAttribute("aria-hidden", "true");
  const simSlot = div("surface-sim", "sim-slot");
  const promptArea = div("surface-prompt", "prompt-area");
  // Prompts announce themselves politely when units add them.
  promptArea.setAttribute("aria-live", "polite");

  root.replaceChildren(home, simSlot, promptArea);

  const byId: Record<SurfaceId, HTMLElement> = { home, prompt: promptArea, sim: simSlot };

  return {
    root,
    simSlot,
    promptArea,
    home,
    rectOf(id) {
      const r = byId[id].getBoundingClientRect();
      return { x: r.left, y: r.top, width: r.width, height: r.height };
    },
  };
}
