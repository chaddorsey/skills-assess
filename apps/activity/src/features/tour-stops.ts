// Plan 031, unit T (T2, T3; docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "Tours (unit
// T)"; docs/completion/031-T.md): how a page tour's text is shaped on the page before it plays, for every simulation
// family alike. Pure text in, text out; applied only on the page side with tour=1 (features/tour-mount.ts), so the
// simulations' own scripts (sims/*/scripts.ts, contracts EVO_PAGE_TOURS and LAB_PAGE_TOURS, also playable with
// `script=tour-<page>`) stay byte-identical, as plan 020 FR2's captions did (features/tour-captions.ts).
//
// A STOP is a run of lines about one target: a line naming a target (`lookAt T`, `pointAt T`, `moveTo T`, `stepTo T`,
// or `pulse A`, whose target is `anchor:A`) whose target differs from the current stop's starts a new stop; every other
// line (wait, clearPulse, caption, emote...) belongs to the stop it follows; comment lines go with the stop after them.
// The tour's TAIL is its last `goHome` and whatever follows it.
//
// Two shapings, in this order:
//  1. T2, `endOnPlay(text, play)`: the tour ends on the simulation's Play/Start control (the layout's `playControl`;
//     a family without one is left as it is). A stop that rings Play (`pulse <play>`) and is not the last stop is moved,
//     unchanged, to be the last stop before the tail. A tour that rings Play nowhere gets one more stop, the same five
//     steps the page tours use where no approved tour step exists (sims/flooding-model/scripts.ts `floodOpenTour`'s
//     `fiveSteps`: look, point, ring, wait 3 s, clear). Either way the last stop is preceded by a `clearPulse` when the
//     stop before it does not end with one, so no earlier ring stays on. No words are added (a caption for the Play stop
//     comes only from the page's approved caption table, features/tour-captions.ts).
//  2. T3, `withMoves(text)`: Hazbot floats to each stop he points at. In a stop about `anchor:X` that has a
//     `pointAt anchor:X` and no `moveTo`/`stepTo` before it, a `moveTo anchor:X` is put just before the `pointAt`.
//     Nothing else moves: in every approved page tour the ring (`pulse X`) comes after the point, so Hazbot stands at
//     the spot the page's standing rules choose for the control (features/actions.ts `standingSpot`: his pointing hand
//     just short of it) and points, THEN the ring and its gloss come on, and the gloss and caption are placed beside him,
//     clear of his body and reach (features/tour-mount.ts `placeAvoid`). A stop whose ring comes before its move (flood's
//     own `tour`, "pulse, moveTo, pointAt") is left so; there Hazbot's spot keeps clear of the ring, gloss and caption
//     instead (features/actions.ts `keepClear`). Region targets are not moved to (a region is a place in the model, and
//     standing beside its centre would cover it); `lookAt`-only stops are unchanged.
//     Measured, and why not "ring first": the first smoke run (docs/completion/031-T.md, run 1) moved each ring up
//     before the move so Hazbot would stand clear of the gloss; on flood and wildfire the gloss sits just above the
//     control, where his spot is, so the stand-aside rule lifted him above the gloss and his (horizontal) point no longer
//     aimed at the control (pictures 031-T-shots/run1-*).
// Rejected: rewriting the approved tours in their authored tables (affordances-*.json and the generators): the owner
// approved those tours' stops; the shaping changes only order and movement on the page, and is one family-neutral rule.

import { ACTION_SPECS } from "@hazbot/contracts";

const TARGET_LINE = /^(lookAt|pointAt|moveTo|stepTo)\s+(\S+)\s*$/;
const PULSE_LINE = /^pulse\s+(\S+)\s*$/;

// The target a line names, or null (wait, clearPulse, comments...).
export function lineTarget(line: string): string | null {
  const t = line.trim();
  const m = TARGET_LINE.exec(t);
  if (m) return m[2]!;
  const p = PULSE_LINE.exec(t);
  return p ? `anchor:${p[1]!}` : null;
}

export interface TourStop {
  // The target the stop is about (`anchor:play`, `region:field:0`), or null for lines before any target.
  readonly target: string | null;
  readonly lines: readonly string[];
}

export interface TourParts {
  readonly stops: readonly TourStop[];
  // The last `goHome` and everything after it (empty when the tour has no goHome).
  readonly tail: readonly string[];
}

const isComment = (l: string): boolean => l.trim().startsWith("#");
const isBlank = (l: string): boolean => l.trim() === "";

export function tourParts(text: string): TourParts {
  const lines = text.split("\n");
  let last = -1;
  for (let i = lines.length - 1; i >= 0; i--) {
    if (lines[i]!.trim() === "goHome") {
      last = i;
      break;
    }
  }
  const body = last === -1 ? lines : lines.slice(0, last);
  const tail = last === -1 ? [] : lines.slice(last);
  const stops: { target: string | null; lines: string[] }[] = [];
  let pending: string[] = [];
  for (const l of body) {
    if (isComment(l) || isBlank(l)) {
      pending.push(l);
      continue;
    }
    const target = lineTarget(l);
    const cur = stops.at(-1);
    if (target !== null && (cur === undefined || cur.target !== target)) {
      stops.push({ target, lines: [...pending, l] });
      pending = [];
      continue;
    }
    if (cur === undefined) {
      stops.push({ target: null, lines: [...pending, l] });
    } else {
      cur.lines.push(...pending, l);
    }
    pending = [];
  }
  // Comments after the last line of the body stay where they were (before the tail).
  if (pending.length > 0) {
    if (stops.length === 0) stops.push({ target: null, lines: pending });
    else stops.at(-1)!.lines.push(...pending);
  }
  return { stops, tail };
}

export const joinParts = (p: TourParts): string => [...p.stops.flatMap((s) => s.lines), ...p.tail].join("\n");

const rings = (s: TourStop, anchor: string): boolean => s.lines.some((l) => PULSE_LINE.exec(l.trim())?.[1] === anchor);
const lastLine = (s: TourStop): string => [...s.lines].reverse().find((l) => !isComment(l) && !isBlank(l))?.trim() ?? "";

// The five steps of a stop with no approved tour step (as sims/flooding-model/scripts.ts `fiveSteps`).
export const playStop = (play: string): readonly string[] => [`lookAt anchor:${play}`, `pointAt anchor:${play}`, `pulse ${play}`, "wait 3s", "clearPulse"];

export type EndOnPlay = "already" | "moved" | "added" | "no-play-control";

// T2: the tour with its last stop ringing `play`, and how it got there.
export function endOnPlay(text: string, play: string | null): { readonly text: string; readonly how: EndOnPlay } {
  if (play === null) return { text, how: "no-play-control" };
  const parts = tourParts(text);
  const stops = [...parts.stops];
  const at = stops.findIndex((s) => s.target === `anchor:${play}` && rings(s, play));
  // Lines that are not a stop's (a null-target stop at the end holds only comments) do not count as the last stop.
  const lastReal = (() => {
    for (let i = stops.length - 1; i >= 0; i--) if (stops[i]!.target !== null) return i;
    return -1;
  })();
  if (at !== -1 && at === lastReal) return { text, how: "already" };
  let stop: TourStop;
  let how: EndOnPlay;
  if (at !== -1) {
    stop = stops.splice(at, 1)[0]!;
    how = "moved";
  } else {
    stop = { target: `anchor:${play}`, lines: [`# Plan 031 (T2): the tour ends on ${play}, the five steps.`, ...playStop(play)] };
    how = "added";
  }
  const before = stops.filter((s) => s.target !== null).at(-1);
  const lead = before !== undefined && lastLine(before) !== "clearPulse" ? ["clearPulse"] : [];
  // A moved stop keeps its own lines, comments included; the clearPulse goes before them.
  stops.push({ target: stop.target, lines: [...lead, ...stop.lines] });
  return { text: joinParts({ stops, tail: parts.tail }), how };
}

// T3: Hazbot moves to each anchor he points at (a moveTo just before the pointAt).
export function withMoves(text: string): string {
  const parts = tourParts(text);
  const stops = parts.stops.map((s): TourStop => {
    if (s.target === null || !s.target.startsWith("anchor:")) return s;
    const trimmed = s.lines.map((l) => l.trim());
    const point = trimmed.indexOf(`pointAt ${s.target}`);
    if (point === -1) return s;
    const moved = trimmed.slice(0, point).some((l) => l === `moveTo ${s.target}` || l === `stepTo ${s.target}`);
    if (moved) return s;
    const out: string[] = [];
    s.lines.forEach((l, i) => {
      if (i === point) out.push(`moveTo ${s.target}`);
      out.push(l);
    });
    return { target: s.target, lines: out };
  });
  return joinParts({ stops, tail: parts.tail });
}

// Plan 031, unit S (S2; docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "Iteration 8", "Unit
// S"; docs/completion/031-S.md): ONE RULE FOR EVERY TOUR IN EVERY FAMILY: a tour stop that neither rings a control (a
// `pulse` line) nor shows words (a line whose verb is word-bearing, ACTION_SPECS `words`: a `caption`, a `say`...) is not
// played. The owner (2026-12-15, verbatim in the plan): "In the middle of the first tour on floods, Hazbot turns to the
// left and motions twice toward something that's not there or highlighted -- can we remove that?" (flood a1p7's two
// gauge-region motions, the approved "map" affordance tour), and wildfire's "the Hazbot gestures at something (setup?)
// that it doesn't ring or caption before it moves to the spark ... can we skip it?".
// A stop's lines go with it, its comments included. When a dropped stop held a `clearPulse` (a2p3's last stop, which
// clears the Spark's ring), one `clearPulse` is put at the end of the stop kept before it, unless that stop already ends
// with one, so no ring is left on. Lines before any target (comments, a leading wait) are not a stop and are kept.
// Captions come only after a ring (features/tour-captions.ts, features/tour-words.ts), so a stop with no ring cannot gain
// words later: the rule may run before they are put in. Applied on the page side (`shapeTour`, tour=1) and again by
// features/tour.ts to every script it plays (the companion's model-tab tour, an affordance tour), so it holds for every
// tour; the simulations' own scripts (`script=tour-<page>`) stay byte-identical.
const isWordLine = (l: string): boolean => {
  const verb = l.trim().split(/\s+/)[0] ?? "";
  return Object.hasOwn(ACTION_SPECS, verb) && (ACTION_SPECS as Record<string, { readonly words?: boolean }>)[verb]!.words === true;
};
const ringsAny = (s: TourStop): boolean => s.lines.some((l) => PULSE_LINE.test(l.trim()));
const showsWords = (s: TourStop): boolean => s.lines.some((l) => !isComment(l) && isWordLine(l));
export const silentStop = (s: TourStop): boolean => s.target !== null && !ringsAny(s) && !showsWords(s);

export function dropSilentStops(text: string): { readonly text: string; readonly dropped: readonly string[] } {
  const parts = tourParts(text);
  if (!parts.stops.some(silentStop)) return { text, dropped: [] };
  const kept: TourStop[] = [];
  const dropped: string[] = [];
  for (const s of parts.stops) {
    if (!silentStop(s)) {
      kept.push(s);
      continue;
    }
    dropped.push(s.target!);
    if (!s.lines.some((l) => l.trim() === "clearPulse")) continue;
    let i = kept.length - 1;
    while (i >= 0 && kept[i]!.target === null) i--;
    if (i >= 0 && lastLine(kept[i]!) !== "clearPulse") kept[i] = { target: kept[i]!.target, lines: [...kept[i]!.lines, "clearPulse"] };
  }
  return { text: joinParts({ stops: kept, tail: parts.tail }), dropped };
}

// The shapings, S2 then T2 then T3. Plan 031, unit S: S2 first (was T2 then T3), so a dropped stop is never the stop
// T2 counts as the last.
export function shapeTour(text: string, play: string | null): { readonly text: string; readonly endOnPlay: EndOnPlay } {
  const ended = endOnPlay(dropSilentStops(text).text, play);
  return { text: withMoves(ended.text), endOnPlay: ended.how };
}

// Plan 031 iteration 3, I3-T1: the tour without its closing `clearPulse` (the last line of its last stop) and its tail
// (`goHome` and after), so its last ring and point stand when it finishes (features/tour.ts `linger`). Used only on a
// tour that ends on Play.
export function holdLastStop(text: string): string {
  const parts = tourParts(text);
  const stops = [...parts.stops];
  const last = stops.length - 1;
  if (last < 0) return text;
  const lines = [...stops[last]!.lines];
  for (let i = lines.length - 1; i >= 0; i--) {
    const t = lines[i]!.trim();
    if (t === "" || t.startsWith("#")) continue;
    if (t === "clearPulse") lines.splice(i, 1);
    break;
  }
  stops[last] = { target: stops[last]!.target, lines };
  return joinParts({ stops, tail: [] });
}

// Every `tour-*` script of `scripts` shaped (any other script unchanged), and how each came to end on Play.
export function shapeTours(scripts: { readonly [name: string]: string }, play: string | null): { readonly scripts: { readonly [name: string]: string }; readonly endOnPlay: { readonly [name: string]: EndOnPlay } } {
  const out: Record<string, string> = {};
  const how: Record<string, EndOnPlay> = {};
  for (const [name, text] of Object.entries(scripts)) {
    if (!name.startsWith("tour-")) {
      out[name] = text;
      continue;
    }
    const s = shapeTour(text, play);
    out[name] = s.text;
    how[name] = s.endOnPlay;
  }
  return { scripts: out, endOnPlay: how };
}

// The anchor a layout names as its Play/Start control (`playControl`), or null. Read from the layout, as the page
// surface reads its own extensions of contracts' SimLayout (features/actions.ts `SurfaceLayout`).
export const playControlOf = (layout: unknown): string | null => {
  const p = (layout as { readonly playControl?: unknown } | null | undefined)?.playControl;
  return typeof p === "string" && p !== "" ? p : null;
};
