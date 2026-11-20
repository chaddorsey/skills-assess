// The realiser table: one entry for EVERY action type.
//
// ONLY apps/activity/src/actions/dispatcher.ts may import this module
// (actions/import-graph.test.ts fails otherwise). Sibling realiser files added
// by Unit 10 are imported HERE, never from anywhere else.

import type { ActionOf, Point, Target } from "@hazbot/contracts";
import type { PortResult, RealiserContext, RealiserResult, RealiserTable } from "./types";

const refuse = (reason: string): RealiserResult => ({ ok: false, reason });

const accept = (result: PortResult): RealiserResult =>
  result && typeof (result as Promise<void>).then === "function" ? { ok: true, done: result as Promise<void> } : { ok: true };

const describeTarget = (t: Target): string =>
  t.kind === "region"
    ? `region ${t.region.name}${t.region.index === undefined ? "" : `[${t.region.index}]`}`
    : `${t.kind} ${t.id}`;

const NO_CHARACTER = "no character is on the stage (character port not wired)";
const NO_SURFACE = "the surface is not available (surface port not wired)";
const NO_GATE = "covers and holds are not available (gate port not wired)";

// Resolves a target to viewport pixels, or says why it cannot be reached.
function locate(target: Target, context: RealiserContext): { point: Point } | { reason: string } {
  if (!context.resolveTarget) return { reason: "targets cannot be located (resolveTarget port not wired)" };
  const point = context.resolveTarget(target);
  if (point === null) return { reason: `${describeTarget(target)} does not currently exist` };
  return { point };
}

// moveTo / lookAt / pointAt share one shape: locate, then hand the point to the character.
const toward = (verb: "moveTo" | "lookAt" | "pointAt") =>
  (action: ActionOf<"moveTo" | "lookAt" | "pointAt">, context: RealiserContext): RealiserResult => {
    const character = context.character;
    if (!character) return refuse(NO_CHARACTER);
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

// ---- UNIT 10 REPLACES THESE FOUR ---------------------------------------------
// `highlight`, `clearHighlight`, `view` and `restoreView` are realised by Unit
// 10 in sibling files (highlight.ts, view.ts, restore-view.ts). Until then
// each refuses, and the refusal is what the evidence record shows.
const notYetRealised = (type: string) => (): RealiserResult => refuse(`${type} is not yet realised (Unit 10)`);

export function createRealisers(_context: RealiserContext): RealiserTable {
  // `_context` is accepted so Unit 10's realisers can be built from the ports
  // (a blink timer, a captured camera pose); the simple ones below take the
  // context per call instead and hold no state.
  return {
    moveTo: toward("moveTo"),
    lookAt: toward("lookAt"),
    pointAt: toward("pointAt"),
    emote: (action, context) =>
      context.character ? accept(context.character.play(action.name)) : refuse(NO_CHARACTER),
    goHome: (_action, context) => (context.character ? accept(context.character.goHome()) : refuse(NO_CHARACTER)),
    pulse: (action, context) => (context.surface ? accept(context.surface.pulse(action.anchor)) : refuse(NO_SURFACE)),
    say: words,
    setPrompt: words,
    clearPrompt: (_action, context) => {
      if (!context.surface) return refuse(NO_SURFACE);
      context.surface.clearPrompt();
      return { ok: true };
    },

    // UNIT 10: replace.
    view: notYetRealised("view"),
    restoreView: notYetRealised("restoreView"),
    highlight: notYetRealised("highlight"),
    clearHighlight: notYetRealised("clearHighlight"),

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
  };
}
