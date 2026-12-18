// Plan 033, unit M1 (docs/completion/033-M1.md): the TARGETS guidance may name on a page, finer than the ladder's own
// (a zone's line on the graph, a zone's drought control, one saved run, one storyboard frame), and whether each is on
// the page NOW. A target is a truthful statement that a place exists: it resolves to an existing anchor of the
// simulation, an element of our own page, or a line of the graph, or it is reported absent with the reason. Nothing
// here invents an anchor: a place the page has no anchor for is listed with `by: "none"`, and is never on a menu.
//
// Pure data and pure functions; the page hands in how to look (`TargetPorts`), so a test can say what is there.
import { GUIDANCE_PAGE_ANCHORS } from "./page-anchors";
import type { Investigation } from "./read";

export { GUIDANCE_PAGE_ANCHORS };

export type TargetLocator =
  // A control of the simulation, by its id in the page's vocabulary.
  | { readonly by: "anchor"; readonly id: string }
  // An element of our own page.
  | { readonly by: "css"; readonly selector: string }
  // One series' line on the simulation's graph.
  | { readonly by: "graph"; readonly series: string }
  // No anchor exists for this place.
  | { readonly by: "none"; readonly why: string };

export interface TargetSpec {
  readonly id: string;
  // Plain language, for a chooser and a reviewer.
  readonly what: string;
  readonly locator: TargetLocator;
  // The engine ladder's own target for this place (a bounded ladder start can go there), when it has one.
  readonly ladder?: string;
  // The guidance page anchor Hazbot can attend to outside the ladder (GUIDANCE_PAGE_ANCHORS), when it has one.
  readonly pageAnchor?: string;
}
export interface TargetPorts {
  // The simulation's control is on the page now.
  anchor(id: string): boolean;
  // An element of our page matches, is connected and has a size.
  element(selector: string): boolean;
  // That series' line is drawn on the graph now.
  graphLine(series: string): boolean;
}

const css = (anchor: keyof typeof GUIDANCE_PAGE_ANCHORS & string): string => (GUIDANCE_PAGE_ANCHORS[anchor] as { selector: string }).selector;

const STATIC: Readonly<Record<string, readonly TargetSpec[]>> = {
  "wildfire-model/a2p3": [
    { id: "graph-tab", what: "the Graph tab", locator: { by: "anchor", id: "right-panel-tab" }, ladder: "graph-tab" },
    { id: "setup-button", what: "the Setup button", locator: { by: "anchor", id: "terrain-button" }, ladder: "setup-button" },
    { id: "graph-line-zone1", what: "zone 1's line on the graph", locator: { by: "graph", series: "zone1" } },
    { id: "graph-line-zone2", what: "zone 2's line on the graph", locator: { by: "graph", series: "zone2" } },
    { id: "drought-zone1", what: "zone 1's drought control", locator: { by: "none", why: "no-anchor-for-a-zones-drought-control" } },
    { id: "drought-zone2", what: "zone 2's drought control", locator: { by: "none", why: "no-anchor-for-a-zones-drought-control" } },
  ],
  "flooding-model/a2p1": [
    { id: "saved-runs-shelf", what: "the shelf of saved runs", locator: { by: "css", selector: css("page:saved-runs") }, pageAnchor: "page:saved-runs" },
    { id: "story-frames", what: "the frames on the storyboard's paper", locator: { by: "css", selector: css("page:story-paper") }, pageAnchor: "page:story-paper" },
  ],
};

// A value safe inside a double-quoted CSS attribute selector (ids are the product's own; anything else is refused).
const attr = (v: string): string | null => (/^[A-Za-z0-9:_.-]{1,120}$/.test(v) ? v : null);

// Every target of this page: the fixed ones, then one per saved run and one per storyboard frame, named by the state
// packet's aliases (`s1`, `f1`: guidance/state.ts), never by a native id.
export function targetsFor(inv: Pick<Investigation, "sim" | "page" | "shelf" | "story">): TargetSpec[] {
  const out: TargetSpec[] = [...(STATIC[`${inv.sim}/${inv.page}`] ?? [])];
  inv.shelf.forEach((s, i) => {
    const item = attr(s.item);
    out.push({ id: `saved-run:s${i + 1}`, what: `saved run s${i + 1}`, locator: item === null ? { by: "none", why: "saved-item-id-not-addressable" } : { by: "css", selector: `[data-testid="saved-card"][data-item="${item}"]` } });
  });
  (inv.story?.frames ?? []).forEach((f, i) => {
    const block = attr(f.block);
    out.push({ id: `story-frame:f${i + 1}`, what: `storyboard frame f${i + 1}`, locator: block === null ? { by: "none", why: "frame-id-not-addressable" } : { by: "css", selector: `[data-block-id="${block}"]` } });
  });
  return out;
}
export const targetById = (inv: Pick<Investigation, "sim" | "page" | "shelf" | "story">, id: string): TargetSpec | null => targetsFor(inv).find((t) => t.id === id) ?? null;

export type Resolved = { readonly present: true } | { readonly present: false; readonly why: string };
export function resolveTarget(spec: TargetSpec, ports: TargetPorts | null): Resolved {
  if (spec.locator.by === "none") return { present: false, why: spec.locator.why };
  if (ports === null) return { present: false, why: "the-page-cannot-be-looked-at" };
  const found = spec.locator.by === "anchor" ? ports.anchor(spec.locator.id) : spec.locator.by === "css" ? ports.element(spec.locator.selector) : ports.graphLine(spec.locator.series);
  return found ? { present: true } : { present: false, why: spec.locator.by === "graph" ? "line-not-drawn" : "not-on-the-page" };
}
// Every target with whether it is there now: what resolves, and what is reported absent and why.
export const resolveTargets = (inv: Pick<Investigation, "sim" | "page" | "shelf" | "story">, ports: TargetPorts | null): { readonly id: string; readonly what: string; readonly resolved: Resolved }[] =>
  targetsFor(inv).map((t) => ({ id: t.id, what: t.what, resolved: resolveTarget(t, ports) }));

// The target a reviewed wordless realization goes to (the catalog's realization id -> a target id of this file).
export const REALIZATION_TARGETS: Readonly<Record<string, string>> = {
  "glance-graph-tab": "graph-tab",
  "glance-setup-button": "setup-button",
  "glance-evidence-shelf": "saved-runs-shelf",
  "glance-story-frames": "story-frames",
};
