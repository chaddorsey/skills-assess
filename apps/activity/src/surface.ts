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
// With `engine=causal` the left gutter widens and holds the thinking box above
// `home` (Unit E4); without it the thinking region is empty and takes no space.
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
  // The thinking box's region (Unit E4). Has no children unless the URL
  // carries `engine=causal`; then it sits in the left gutter, above `home`.
  readonly thinking: HTMLElement;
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

  const thinking = div("surface-thinking", "thinking-region");

  root.replaceChildren(home, simSlot, promptArea, thinking);

  const byId: Record<Exclude<SurfaceId, "tray-card">, HTMLElement> = { home, prompt: promptArea, sim: simSlot, thinking };
  // Plan 018, unit RC1: `tray-card` is the item the resource tray marks as ushered (features/resources.ts creates the
  // tray only with resources=1 on a flood page, so without it nothing here changes the page). With no tray, or no
  // item marked, its rectangle is empty and the target does not currently exist (features/actions.ts).
  const trayCard = (): Element | null => root.querySelector(".surface-tray [data-ushered]");

  return {
    root,
    simSlot,
    promptArea,
    home,
    thinking,
    rectOf(id) {
      if (id === "tray-card") {
        const el = trayCard();
        if (el === null) return { x: 0, y: 0, width: 0, height: 0 };
        const t = el.getBoundingClientRect();
        return { x: t.left, y: t.top, width: t.width, height: t.height };
      }
      const r = byId[id].getBoundingClientRect();
      return { x: r.left, y: r.top, width: r.width, height: r.height };
    },
  };
}
