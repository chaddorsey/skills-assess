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
  b.addEventListener("click", (ev) => {
    // Inside a run card's <summary> or <details>, a press must not open or close the card.
    ev.preventDefault();
    ev.stopPropagation();
    add({ kind: item.kind, ref: item.ref });
    b.dataset.added = "true";
    b.replaceChildren(icon(doc, CHECK));
    b.title = word("W-SB-added");
    if (timer !== null) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      delete b.dataset.added;
      b.replaceChildren(icon(doc, NOTEBOOK_PLUS));
      b.title = label;
    }, ADDED_MS);
  });
  return b;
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
