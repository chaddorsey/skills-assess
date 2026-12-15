// Plan 025, unit SB-D (docs/plans/2026-12-10-025-feat-storyboard-plan.md, SB-D7; docs/completion/025-SBD.md): the
// "Add to storyboard" button on a notebook claim card (features/claim-cards.ts) and run card (features/saved-runs.ts).
// A small quiet icon button (a notebook with a plus); a press hands the item to the storyboard's drawer and shows a
// check for about 1.2 s. It exists only when the feature is given `addToStoryboard` (the storyboard switch,
// storyboard=1); without it nothing here is called and the cards are byte-identical.
//
// It writes nothing to the record: the drawer lives in the storyboard's own document (SB-D1).
import type { DrawerItem, StoryWords } from "./types";
import { storyWord } from "./words";

// The unit's words, now only its tests' fixture: unit SB-G entered them as approved rows (storyboard/words.ts).
export const ADD_WORDS: StoryWords = {
  "W-SB-add": "Add to storyboard",
  "W-SB-added": "Added to storyboard",
};

export const STORY_ADD_STYLE_ID = "story-add-style";
export const ADDED_MS = 1200;

const SVG = "http://www.w3.org/2000/svg";
// A notebook with a plus; and a check (the "added" state).
const NOTEBOOK_PLUS = "M4 2.5h7.5a1 1 0 0 1 1 1V9M4 2.5v11h5M4 2.5H3M4 13.5H3M6.5 5.5h3M12.5 10.5v4M10.5 12.5h4";
const CHECK = "M3.5 8.5l3 3 6-7";

function icon(doc: Document, d: string): SVGSVGElement {
  const svg = doc.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const p = doc.createElementNS(SVG, "path");
  p.setAttribute("d", d);
  p.setAttribute("fill", "none");
  p.setAttribute("stroke", "currentColor");
  p.setAttribute("stroke-width", "1.5");
  p.setAttribute("stroke-linecap", "round");
  p.setAttribute("stroke-linejoin", "round");
  svg.append(p);
  return svg;
}

// Plan 031 iteration 2 (I2-N5; docs/completion/031-N.md): the "storyboard-check" state. The storyboard, once mounted
// (storyboard/shell.ts), tells this module how to ask whether an item is in its drawer (`setStoryDrawerProbe`) and when
// the drawer changes (`notifyStoryDrawer`); every button then shows, while its item is in the drawer, a notebook with a
// check and the accessible name "Added to storyboard" (W-SB-added, approved), else the notebook with a plus and "Add to
// storyboard". Without a probe (no storyboard mounted, a test) a button is exactly as before.
let probe: ((item: DrawerItem) => boolean) | null = null;
const live = new Set<() => void>();
export function setStoryDrawerProbe(p: ((item: DrawerItem) => boolean) | null): void {
  probe = p;
  notifyStoryDrawer();
}
export function notifyStoryDrawer(): void {
  for (const f of [...live]) f();
}

// The button for one item. `word` defaults to the wording store's approved rows (unit SB-G; was ADD_WORDS).
export function storyAddButton(item: DrawerItem, add: (item: DrawerItem) => void, o: { doc?: Document; word?: (id: string) => string } = {}): HTMLButtonElement {
  const doc = o.doc ?? document;
  injectStyle(doc);
  const word = o.word ?? storyWord("");
  const b = doc.createElement("button");
  b.type = "button";
  b.className = "story-add";
  b.dataset.testid = "story-add";
  b.dataset.storyKind = item.kind;
  b.dataset.storyRef = item.ref;
  const label = word("W-SB-add");
  b.setAttribute("aria-label", label);
  b.title = label;
  b.append(icon(doc, NOTEBOOK_PLUS));
  let timer: ReturnType<typeof setTimeout> | null = null;
  // Plan 031 iteration 2: the drawn state, from the probe (see above); a button no longer on the page stops listening.
  const draw = (): void => {
    if (!b.isConnected && b.dataset.drawn === "true") {
      live.delete(draw);
      return;
    }
    b.dataset.drawn = "true";
    if (timer !== null) return;
    const inIt = probe !== null && probe(item);
    if (inIt) b.dataset.inStoryboard = "true";
    else delete b.dataset.inStoryboard;
    const now = inIt ? word("W-SB-added") : label;
    b.setAttribute("aria-label", now);
    b.title = now;
    b.replaceChildren(inIt ? checkedIcon(doc) : icon(doc, NOTEBOOK_PLUS));
  };
  if (probe !== null) {
    live.add(draw);
    draw();
  } else live.add(draw);
  b.addEventListener("click", (ev) => {
    // Inside a run card's <summary> or <details>, a press must not open or close the card.
    ev.preventDefault();
    ev.stopPropagation();
    // Plan 031 iteration 2 (I2-N4 e): the whole item (a question carries its words); was { kind, ref } only, which left
    // a question's drawer tile blank.
    add({ ...item });
    b.dataset.added = "true";
    b.replaceChildren(icon(doc, CHECK));
    b.title = word("W-SB-added");
    if (timer !== null) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      delete b.dataset.added;
      b.replaceChildren(icon(doc, NOTEBOOK_PLUS));
      b.title = label;
      if (probe !== null) draw();
    }, ADDED_MS);
  });
  return b;
}

// Plan 031 iteration 3 (I3-N3; the owner: "there should be a clear checkmark superimposed on the storyboard add icon"):
// the add icon (the notebook with a plus) with a solid green badge holding a white check over its lower right. The
// badge carries its own colours (green #1e7b34, white check: about 5.6:1; a white rim keeps it clear on any card or a
// dark page), so it reads the same in light and dark themes.
function checkedIcon(doc: Document): SVGSVGElement {
  const svg = icon(doc, NOTEBOOK_PLUS);
  const badge = doc.createElementNS(SVG, "circle");
  badge.setAttribute("cx", "11.5");
  badge.setAttribute("cy", "11.5");
  badge.setAttribute("r", "4.3");
  badge.setAttribute("fill", "#1e7b34");
  badge.setAttribute("stroke", "#ffffff");
  badge.setAttribute("stroke-width", "1.2");
  badge.setAttribute("data-badge", "check");
  const tick = doc.createElementNS(SVG, "path");
  tick.setAttribute("d", "M9.6 11.6l1.3 1.3 2.6-2.8");
  tick.setAttribute("fill", "none");
  tick.setAttribute("stroke", "#ffffff");
  tick.setAttribute("stroke-width", "1.5");
  tick.setAttribute("stroke-linecap", "round");
  tick.setAttribute("stroke-linejoin", "round");
  svg.append(badge, tick);
  return svg;
}

function injectStyle(doc: Document): void {
  if (doc.getElementById(STORY_ADD_STYLE_ID)) return;
  const style = doc.createElement("style");
  style.id = STORY_ADD_STYLE_ID;
  style.textContent = STORY_ADD_CSS;
  doc.head.append(style);
}

export const STORY_ADD_CSS = `
.story-add {
  position: absolute;
  top: 5px;
  right: 6px;
  z-index: 2;
  display: inline-grid;
  place-items: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: #6b6157;
  cursor: pointer;
  opacity: 0.7;
}
.story-add svg {
  width: 15px;
  height: 15px;
}
.story-add:hover,
.story-add:focus-visible {
  opacity: 1;
  color: #2f2a24;
  background: rgba(255, 255, 255, 0.85);
  box-shadow: 0 0 0 1px rgba(52, 44, 34, 0.25);
}
.story-add[data-in-storyboard] {
  opacity: 1;
  color: #2f2a24;
}
.story-add[data-in-storyboard] svg {
  width: 18px;
  height: 18px;
  overflow: visible;
}
.story-add[data-added] {
  opacity: 1;
  color: #2c7a3f;
}
.claim-card[data-story-add] {
  padding-right: 30px;
}
.saved-card[data-story-add] > .story-add {
  right: 28px;
}
.saved-runs .saved-card[data-story-add] .saved-card-summary .saved-card-words {
  margin-right: 50px;
}
`;
