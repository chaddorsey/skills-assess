// Plan 021, unit OX5 (OX-D14 (a), the owner's best guess, 2026-12-09: "A wordless open-page tour (`tour-open`): the
// question field, the time-period buttons, the notebook, the Lab tab ... behind `tour=1`"; docs/completion/021-OX5.md):
// PAGE ANCHORS, the controls of OUR page (not of any simulation) that Hazbot may look at, point at and ring. Common: no
// simulation is named; any page with the control has the anchor.
//
// Each is an anchor `page:<name>` added to the page's vocabulary (the dispatcher's, so its actions validate, and the
// tour's), located on our page by a CSS selector, and at no model (features/companion.ts `modelOf`: never refused as
// "that model is not in view"). The pattern is plan 016 L7's model-tab anchors (`model-tab:<tab>`, features/companion.ts),
// which are located the same way. A page anchor whose control is not on the page (the switch that makes it is off) is
// simply not found: lookAt/pointAt/pulse at it are refused by their realisers as for any absent control.
//
// Only with `tour=1` (features/tour.ts), or on the open page where Hazbot's question point uses `page:question` (plan 021
// OX4, `withPageTargets`'s `also`; features/question-point.ts reads the anchor id and selector from here): without them nothing here is created and the page's vocabulary, the dispatcher
// and every lookup are exactly as before. Rejected: adding them on every page (no move but the tour uses them yet, and
// an always-larger vocabulary reaches every flood and wildfire page for nothing); a new `surface` target id (contracts
// SURFACE_IDS is a published enum; `pulse` takes an anchor, not a surface target).
import type { AnchorLookup, AnchorLocator, SimVocabulary } from "@hazbot/contracts";
import type { CompanionTargets } from "./actions";
import { tourOn } from "./tour";
import { GUIDANCE_PAGE_ANCHORS } from "../guidance/page-anchors";

export const PAGE_ANCHOR_PREFIX = "page:";
// Plan 031 iteration 3 (I3-N9; docs/completion/031-N.md "Iteration 3"): the first-time flow's anchors (unit F) are named
// by the control they ring, `claim:*`, `runs:*` and `storyboard:*` (FLOW_PAGE_ANCHORS), and are page anchors too.
export const FLOW_ANCHOR_PREFIXES: readonly string[] = ["claim:", "runs:", "storyboard:"];
export const isPageAnchor = (id: string): boolean => id.startsWith(PAGE_ANCHOR_PREFIX) || FLOW_ANCHOR_PREFIXES.some((p) => id.startsWith(p));
// An anchor located on our page rather than in a simulation's frame: a page anchor, or a model tab (features/companion.ts
// MODEL_TAB_PREFIX, "model-tab:", repeated here so this module stays free of the companion's; page-anchors.test.ts holds
// the two equal). A tour's readiness (features/tour-ready.ts `placed`) asks only that such a target resolve, as for a
// `surface` target, since it lies outside the simulation's frame by design.
export const OUR_PAGE_PREFIXES: readonly string[] = [PAGE_ANCHOR_PREFIX, "model-tab:", ...FLOW_ANCHOR_PREFIXES];
export const onOurPage = (id: string): boolean => OUR_PAGE_PREFIXES.some((p) => id.startsWith(p));

// The table: our page's controls, by the test ids their features give them.
//  - page:question: the central question's band (features/question.ts, question=1): on the open page it holds the
//    student's question field (`cq-input`) or, once a question is set, the question and its Change control; the band is
//    there in both states, so Hazbot points at the band.
//  - page:notebook: the notebook's tab strip, "My claims" / "My runs" (features/notebook.ts, notebook=1): the top of the
//    notebook, where its two tabs are.
export const PAGE_ANCHORS: Readonly<Record<string, AnchorLocator>> = {
  "page:question": { by: "css", selector: '[data-testid="central-question"]' },
  "page:notebook": { by: "css", selector: '[data-testid="notebook-tabs"]' },
};

// Plan 030, unit U7 (docs/plans/2026-12-10-030-intro-triads-investigation.md A5.2, B3.2): the intro sequence's page
// anchor, only with intro=1 (features/intro-sequence.ts, evidence/intro-sequence.ts INTRO_SAVE_ANCHOR):
//  - page:save-run: "Save this run" (features/saved-runs.ts `saved-runs-save-run`), on the shelf or, with notebook=1, in
//    the notebook's footer (the same element, moved): the wordless point of R-intro-save.
// A table of its own, not a row of PAGE_ANCHORS: tour=1 (flood's profile) adds PAGE_ANCHORS to the vocabulary, and
// without intro=1 that vocabulary must stay exactly as it was (page-anchors.test.ts pins PAGE_ANCHORS).
export const INTRO_PAGE_ANCHORS: Readonly<Record<string, AnchorLocator>> = {
  "page:save-run": { by: "css", selector: '[data-testid="saved-runs-save-run"]' },
};

// Plan 030, Part C (units C-U3, C-U5; docs/plans/2026-12-10-030-intro-triads-investigation.md C3): the arc's page anchors,
// only with intro=1, beside INTRO_PAGE_ANCHORS (and for the same reason a table of their own):
//  - page:words: the words box, the claim composer (features/words-box.ts, `flood-words`): the wordless point of R-author.
// Plan 031 unit M (M2; the owner, 2026-12-15: "Retire the nudge"; docs/completion/031-M.md): `page:test-this` (the card's
// "Test this", the point of the retired R-adapt) is removed.
export const ARC_PAGE_ANCHORS: Readonly<Record<string, AnchorLocator>> = {
  // Plan 030 WA (the owner's round-10 R10-wf-arc = here): wildfire's words box too (features/wildfire-claims.ts, the same
  // words-box component with the name "wildfire-words"; one box per page, so the list finds the page's). Was flood's only.
  // Plan 031 unit N (N9; docs/completion/031-N.md): with pinned claims filling My Claims, the claim-making section is
  // collapsed (hidden) and the ring goes on its link "Make another claim" (claim-cards' `claim-make-another`); opening
  // the section is NOT done for the student. Only the one of the two that is not hidden matches. Was: the box alone.
  "page:words": { by: "css", selector: '[data-testid="claim-make-another"]:not([hidden]), [data-testid="flood-words"]:not([hidden]), [data-testid="wildfire-words"]:not([hidden])' },
};

// The vocabulary with the page anchors added; refused when an id is already one of its anchors.
// Plan 030 U7: `extra` (INTRO_PAGE_ANCHORS with intro=1) is added after them; default none, exactly as before.
// Plan 031 iteration 2, I2-P1 (features/next-point.ts): the "Next page" button, the place of Hazbot's next-page point,
// only with next=1.
export const NEXT_PAGE_ANCHORS: Readonly<Record<string, AnchorLocator>> = {
  "page:next": { by: "css", selector: '[data-testid="page-change-next"]' },
};

// Plan 031 iteration 3 (I3-N9): stable anchors for the first-time flow's rings (unit F, branch ux031-flow), each the
// element carrying `data-anchor="<name>"` (set by its feature; the first in the document where several match, so the
// top pinned claim's), only with intro=1 (the flow's switch), beside INTRO_PAGE_ANCHORS:
//  - claim:attach-open  a pinned claim's "Attach saved runs" button (features/attach-control.ts, claim cards);
//  - claim:runs-box     its picker's list of saved runs;
//  - claim:run-choose   the stance pulldown ("choose…") of a run that is CHECKED (the attribute moves with the check);
//  - claim:attach       its picker's Attach button;
//  - claim:post         its "Post My Claim" (features/claim-cards.ts `claim-make`);
//  - claim:posted-pill  the newest posted claim's pill under the central question (`cq-claim`);
//  - runs:save          "Save this run" (features/saved-runs.ts);
//  - storyboard:open    the storyboard's button (storyboard/shell.ts `storyboard-toggle`).
export const FLOW_ANCHOR_NAMES = ["claim:attach-open", "claim:runs-box", "claim:run-choose", "claim:attach", "claim:post", "claim:posted-pill", "runs:save", "storyboard:open"] as const;
export const FLOW_PAGE_ANCHORS: Readonly<Record<string, AnchorLocator>> = Object.fromEntries(
  FLOW_ANCHOR_NAMES.map((n) => [n, { by: "css", selector: `[data-anchor="${n}"]:not([hidden])` } as AnchorLocator]),
);

export function withPageAnchors(vocabulary: SimVocabulary, extra: Readonly<Record<string, AnchorLocator>> = {}): { readonly ok: true; readonly vocabulary: SimVocabulary } | { readonly ok: false; readonly reason: string } {
  for (const id of [...Object.keys(PAGE_ANCHORS), ...Object.keys(extra)]) {
    if (Object.hasOwn(vocabulary.anchors, id)) return { ok: false, reason: `the page anchor "${id}" is already an anchor of the page` };
  }
  return { ok: true, vocabulary: { ...vocabulary, anchors: { ...vocabulary.anchors, ...PAGE_ANCHORS, ...extra } } };
}

// A page anchor's rectangle on our page, in viewport pixels; not found when the control is absent, hidden or empty.
export function pageAnchorRect(id: string, doc: Document = document): AnchorLookup {
  const loc = PAGE_ANCHORS[id] ?? INTRO_PAGE_ANCHORS[id] ?? ARC_PAGE_ANCHORS[id] ?? NEXT_PAGE_ANCHORS[id] ?? FLOW_PAGE_ANCHORS[id] ?? GUIDANCE_PAGE_ANCHORS[id];
  if (loc === undefined || loc.by !== "css") return { found: false, testId: id };
  const el = doc.querySelector(loc.selector);
  if (!el || !el.isConnected) return { found: false, testId: id };
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return { found: false, testId: id };
  // Plan 031 iteration 3, I3-T5: and whether it is disabled (a disabled Next page button is not pointed at).
  const disabled = (el as HTMLElement).matches?.(":disabled") === true || el.getAttribute("aria-disabled") === "true";
  return { found: true, testId: id, rect: { x: r.left, y: r.top, width: r.width, height: r.height }, ...(disabled ? { disabled: true } : {}) };
}

// The targets handed to the actions (features/actions.ts): with `tour=1`, the companion's (when there is one) with the
// page anchors added; without it, the companion's exactly (undefined on a page without one). Refused (the page anchors
// left out, the reason returned) only if an id collides.
export function withPageTargets(
  base: CompanionTargets | undefined,
  vocabulary: SimVocabulary,
  search: string,
  doc?: Document,
  // Plan 021, unit OX4 (merged): also without tour=1, when the page shows Hazbot's question point (main.ts: question=1
  // and open-statements=1 on an open page; features/question-point.ts). Default false: exactly as OX5 built it.
  also: boolean = false,
  // Plan 030, unit U7: with intro=1, the intro anchors too (INTRO_PAGE_ANCHORS), with the page anchors. Default false.
  intro: boolean = false,
  // Plan 031 iteration 2, I2-P1: with next=1, the Next page button (NEXT_PAGE_ANCHORS), with the page anchors. Default false.
  next: boolean = false,
  // Plan 033, unit M1: with a guidance mode on the page, the places Hazbot may attend to for guidance
  // (guidance/page-anchors.ts GUIDANCE_PAGE_ANCHORS), with the page anchors. Default false: exactly as before.
  guidance: boolean = false,
): { readonly targets: CompanionTargets | undefined; readonly refused: string | null } {
  if (!tourOn(search) && !also && !intro && !next && !guidance) return { targets: base, refused: null };
  // Plan 030 Part C: the arc's anchors with the intro's (intro=1 only). Plan 031 I2-P1: the Next page button (next=1).
  const added = withPageAnchors(base?.vocabulary ?? vocabulary, { ...(intro ? { ...INTRO_PAGE_ANCHORS, ...ARC_PAGE_ANCHORS, ...FLOW_PAGE_ANCHORS } : {}), ...(next ? NEXT_PAGE_ANCHORS : {}), ...(guidance ? GUIDANCE_PAGE_ANCHORS : {}) });
  if (!added.ok) return { targets: base, refused: added.reason };
  return {
    refused: null,
    targets: {
      vocabulary: added.vocabulary,
      anchorRect: (id) => (isPageAnchor(id) ? pageAnchorRect(id, doc) : (base?.anchorRect(id) ?? null)),
      inView: (action) => base?.inView(action) ?? null,
    },
  };
}
