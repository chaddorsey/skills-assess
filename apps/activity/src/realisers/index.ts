// The realiser table: one entry for EVERY action type.
//
// ONLY apps/activity/src/actions/dispatcher.ts may import this module
// (actions/import-graph.test.ts fails otherwise). Sibling realiser files added
// by Unit 10 are imported HERE, never from anywhere else.

import type { ActionOf, Point, Target } from "@hazbot/contracts";
import {
  clearGraphHighlightRealiser,
  closeGraphRealiser,
  highlightGraphRealiser,
  openGraphRealiser,
  setGraphRangeRealiser,
} from "./graph";
import { createFamilyRealisers } from "./family";
import { createOwlRealisers } from "./owl";
import { createHighlighter } from "./highlight";
import { restoreViewRealiser } from "./restore-view";
import { createViewDirector } from "./view";
import type { PortResult, RealiserContext, RealiserResult, RealiserTable } from "./types";

const refuse = (reason: string): RealiserResult => ({ ok: false, reason });

const accept = (result: PortResult): RealiserResult =>
  result && typeof (result as Promise<void>).then === "function" ? { ok: true, done: result as Promise<void> } : { ok: true };

const describeTarget = (t: Target): string => {
  switch (t.kind) {
    case "region":
      return `region ${t.region.name}${t.region.index === undefined ? "" : `[${t.region.index}]`}`;
    case "graph":
      return `graph ${t.series} (${t.stretch})`;
    default:
      return `${t.kind} ${t.id}`;
  }
};

// The actions of the pedagogical engine plan (KE3) are in the vocabulary from
// Unit E0, validated and permitted like any other, but realised by later
// units. Until then each refuses, naming the unit, so the record says exactly
// why nothing happened.
const notYet = (type: string, unit: string) => (): RealiserResult =>
  refuse(`${type} is not realised yet (Unit ${unit})`);

const NO_CHARACTER = "no character is on the stage (character port not wired)";
const NO_SURFACE = "the surface is not available (surface port not wired)";
const NO_GATE = "covers and holds are not available (gate port not wired)";
const NO_PAGE_CHANGE = "the page change is not available (page change port not wired)";

// Resolves a target to viewport pixels, or says why it cannot be reached.
function locate(target: Target, context: RealiserContext): { point: Point } | { reason: string } {
  if (!context.resolveTarget) return { reason: "targets cannot be located (resolveTarget port not wired)" };
  const point = context.resolveTarget(target);
  if (point === null) return { reason: `${describeTarget(target)} does not currently exist` };
  return { point };
}

// moveTo / lookAt / pointAt share one shape: locate, then hand the point to the character.
const toward = (verb: "moveTo" | "stepTo" | "lookAt" | "pointAt") =>
  (action: ActionOf<"moveTo" | "stepTo" | "lookAt" | "pointAt">, context: RealiserContext): RealiserResult => {
    const character = context.character;
    if (!character) return refuse(NO_CHARACTER);
    // Plan 031 iteration 3, I3-T5 (the owner: "the Start button blinked ... at a point where it wasn't even activated"):
    // Hazbot does not point at, or move to, a disabled control. Looking stays allowed.
    if (verb !== "lookAt" && action.target.kind === "anchor" && context.anchorDisabled?.(action.target.id) === true) return refuse(`${describeTarget(action.target)} is disabled`);
    const where = locate(action.target, context);
    if ("reason" in where) return refuse(where.reason);
    return accept(character[verb](where.point));
  };

// Words go where their presenter is (R25): Hazbot speaks in a bubble at its
// head; the activity speaks in the prompt area.
const words = (action: ActionOf<"say" | "setPrompt">, context: RealiserContext): RealiserResult => {
  if (action.presenter === "hazbot") {
    if (!context.character) return refuse(NO_CHARACTER);
    return accept(context.character.say(action.text));
  }
  if (!context.surface) return refuse(NO_SURFACE);
  context.surface.setPrompt(action.text);
  return { ok: true };
};

export function createRealisers(context: RealiserContext): RealiserTable {
  // Unit 10's realisers hold state (a blink timer, a captured camera pose), so
  // they are built once from the ports; the simple ones below take the
  // context per call instead and hold no state.
  const highlighter = createHighlighter(context);
  context.exposeHighlight?.(highlighter.hook);
  const director = createViewDirector(context);
  return {
    moveTo: toward("moveTo"),
    lookAt: toward("lookAt"),
    pointAt: toward("pointAt"),
    emote: (action, context) =>
      context.character ? accept(context.character.play(action.name)) : refuse(NO_CHARACTER),
    goHome: (_action, context) => (context.character ? accept(context.character.goHome()) : refuse(NO_CHARACTER)),
    // Plan 031 iteration 3, I3-T5: no ring on a disabled control.
    pulse: (action, context) => {
      if (!context.surface) return refuse(NO_SURFACE);
      if (context.anchorDisabled?.(action.anchor) === true) return refuse(`anchor ${action.anchor} is disabled`);
      return accept(context.surface.pulse(action.anchor));
    },
    // Plan 031 iteration 3, I3-T1 (the owner: "The robot stays pointing right after the tour"): a point's hold ends with
    // its ring, so clearing the rings also puts Hazbot back in his neutral pose facing forward (every point path: the
    // tour's stops, the arc's, the intro's, the first-run nudge's, the next-page point's). He is never left pointing.
    clearPulse: (_action, context) => {
      if (!context.surface) return refuse(NO_SURFACE);
      const r = accept(context.surface.clearPulse());
      context.character?.faceForward?.();
      return r;
    },
    say: words,
    setPrompt: words,
    clearPrompt: (_action, context) => {
      if (!context.surface) return refuse(NO_SURFACE);
      context.surface.clearPrompt();
      return { ok: true };
    },

    // Unit 10 (highlight.ts, view.ts, restore-view.ts).
    view: (action) => director.view(action),
    restoreView: restoreViewRealiser(director),
    highlight: (action) => highlighter.highlight(action),
    clearHighlight: () => highlighter.clearHighlight(),

    // Unit E1: the graph (graph.ts, patch 0003). Unit E2: walking as a gait.
    openGraph: openGraphRealiser,
    closeGraph: closeGraphRealiser,
    highlightGraph: highlightGraphRealiser,
    clearGraphHighlight: clearGraphHighlightRealiser,
    // Unit E11: show all the data (plan amendment 58).
    setGraphRange: setGraphRangeRealiser,
    stepTo: toward("stepTo"),

    cover: (action, context) => (context.gate ? context.gate.cover(action.anchor) : refuse(NO_GATE)),
    uncover: (action, context) => (context.gate ? context.gate.uncover(action.anchor) : refuse(NO_GATE)),
    hold: (action, context, meta) => {
      if (!context.gate) return refuse(NO_GATE);
      const started = context.gate.hold(action, meta.owner);
      if (!started.ok) return started;
      return { ok: true, done: started.ended, recorded: (seq) => started.bind(seq) };
    },

    // In the vocabulary, off for every source by default (D7), so unreachable
    // under DEFAULT_PERMISSIONS. No port drives the simulation's controls.
    operate: () => refuse("operate is not realised: nothing here drives the simulation's controls"),

    // Plan 008, unit A2 (family.ts): the family's actions, through the
    // page's family port. Without one (no `family=` in the URL) each is
    // refused, "this page has no family" (amendment 9). Pointing and looking
    // locate their target exactly as Hazbot's pointAt does.
    ...createFamilyRealisers(locate),

    // The owl (owl.ts; docs/completion/034-OWL.md): the question it holds, through the page's owl port. Without one
    // (no `owl=1` in the URL) each is refused, "this page has no owl".
    ...createOwlRealisers(),

    // Plan 009, unit M5: the page change, through the page's own change (the
    // one the student's button makes). Refused now, with the page's reason,
    // when the change is refused; otherwise the change runs once the
    // `action-dispatched` entry is written, so that entry precedes the
    // change's `rung` entry.
    nextPage: (_action, context) => {
      const port = context.pageChange;
      if (!port) return refuse(NO_PAGE_CHANGE);
      const why = port.blocked();
      if (why !== null) return refuse(why);
      return { ok: true, recorded: () => port.change() };
    },

    // Plan 020, unit FR2: a caption is drawn by a page tour itself (features/tour-captions.ts), which dispatches
    // nothing for it; one that reaches the dispatcher (a script played by name, a proposal) is refused, so no words
    // are ever shown through here.
    caption: () => refuse("caption is not realised here: a caption is drawn only by a page tour (features/tour-captions.ts, tour=1)"),
  };
}
