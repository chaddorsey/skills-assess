// Plan 025, unit SB-A: the four stand-ins main.ts passes to the storyboard until SB-B (cards), SB-C (annotator) and
// SB-D (sources) merge. The integration unit (SB-E) swaps them here, in one place. Each draws only what the contract
// promises (a plain paper card naming the block's kind and reference); none shows a student-facing word of its own
// beyond the kind and reference, which are data.
import type { CardBlock, DrawShapes, DrawerItem, OpenAnnotator, RenderCard, RenderDrawerItem, StorySources } from "./types";

const refOf = (b: CardBlock): string => (b.kind === "claim" ? b.claim : b.item);

export const placeholderRenderCard: RenderCard = (block) => {
  const el = document.createElement("div");
  el.className = "sb-placeholder-card";
  el.dataset.kind = block.kind;
  const kind = document.createElement("div");
  kind.className = "sb-placeholder-kind";
  kind.textContent = block.kind;
  const ref = document.createElement("div");
  ref.className = "sb-placeholder-ref";
  ref.textContent = refOf(block);
  el.append(kind, ref);
  return el;
};

export const placeholderRenderDrawerItem: RenderDrawerItem = (item: DrawerItem) => {
  const el = document.createElement("div");
  el.className = "sb-placeholder-tile";
  el.dataset.kind = item.kind;
  const kind = document.createElement("div");
  kind.className = "sb-placeholder-kind";
  kind.textContent = item.kind;
  const ref = document.createElement("div");
  ref.className = "sb-placeholder-ref";
  ref.textContent = item.ref;
  el.append(kind, ref);
  return el;
};

export const placeholderAnnotate: OpenAnnotator = (_host, _shapes, on) => {
  queueMicrotask(() => on.cancel());
  return { destroy() {} };
};

export const placeholderDrawShapes: DrawShapes = (host) => {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "sb-shapes");
  host.append(svg);
  return svg;
};

export const emptySources: StorySources = {
  claims: () => [],
  claim: () => null,
  runs: () => [],
  run: () => null,
  replay: () => {},
  subscribe: () => () => {},
};
