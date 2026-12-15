// The ladder's targets (plan KE7, REQ §5 "Targets, first list"): for each, what
// it realises at each rung (a list of actions, dispatched in order as source
// `rules` or the episode's source), and an uptake test — a pure function over
// record entries that says the student has now done the thing.
//
// Rung 0 realises nothing (wait and watch). Rungs 6 (ask) and 7 (tell) realise
// words SUPPLIED BY THE CALLER (the policy); the ladder never invents wording.
// Rung 8 does not exist (LADDER_RUNGS; owner decision 4).
//
// A rung whose realisation is `null` is not available for that target (and
// those options) and is skipped by the climb.
import {
  IDEA_TARGET_IDS,
  TEXT_MAX_LENGTH,
  type Action,
  type EngineTargetId,
  type FloodLadderTargetId,
  type LabLadderTargetId,
  type IdeaTargetId,
  type EvidenceEntry,
  type GraphSeries,
  type LadderRung,
  type Presenter,
  type Target,
} from "@hazbot/contracts";
import type { Observed } from "./ports";

// Words for rung 6 or 7. `hazbot` speaks them (`say`, a bubble at its head);
// `activity` puts them in the prompt area (`setPrompt`), where they stay until
// the episode ends and the ladder clears them.
export interface LadderWords {
  readonly presenter: Presenter;
  readonly text: string;
}

export interface RealiseOptions {
  readonly series?: GraphSeries;
  // A dispatcher target for the thinking box (LadderPorts.places).
  readonly thinkingBox?: Target;
  readonly ask?: LadderWords;
  readonly tell?: LadderWords;
  // The page's card is available (LadderPorts.card): `activity` words go there.
  readonly card?: boolean;
}

type WordlessRung = 1 | 2 | 3 | 4 | 5;

export interface LadderTarget {
  // An idea target (plan 007, T5) has its statement's id. Plan 018, unit L2: a
  // flood ladder target (flood-targets.ts) has a FLOOD_LADDER_TARGET_IDS id. Type only.
  // Plan 016, unit L8: a Lab ladder target (lab-targets.ts) has a LAB_LADDER_TARGET_IDS id. Type only.
  readonly id: LadderTargetId | IdeaTargetId | FloodLadderTargetId | LabLadderTargetId;
  // Set on an idea target only: it is realised at the ask rung alone, by the
  // page posing the statement (the engine does that; the ladder dispatches
  // nothing for it).
  readonly idea?: true;
  // Whether the record can ever show the student doing it (plan amendment 27).
  readonly observable: boolean;
  // The entry shows the thing done, BY ANYONE (actor not checked). Uptake is
  // this AND the entry is the student's (isUptake).
  shows(e: Observed): boolean;
  // Unobservable targets only: the next relevant student action, on which an
  // episode ends (recorded `timed-out`; never `taken`).
  movesOn(e: Observed): boolean;
  // Narrows uptake below `shows` (which also decides the assistance stamp).
  // Absent: every entry the target shows, by the student, is uptake.
  takes?(e: Observed): boolean;
  wordless(rung: WordlessRung, o: RealiseOptions): readonly Action[] | null;
}

// `instructions` is an engine target with no realisation and no observable
// uptake in this pass (no anchor, nothing logged); the ladder refuses it.
export const LADDER_TARGET_IDS = [
  "graph-tab",
  "graph-line",
  "thinking-box",
  "setup-button",
  "burned-region",
] as const satisfies readonly EngineTargetId[];
export type LadderTargetId = (typeof LADDER_TARGET_IDS)[number];

export const isLadderTarget = (t: string): t is LadderTargetId =>
  (LADDER_TARGET_IDS as readonly string[]).includes(t);

export const isIdeaTarget = (t: string): t is IdeaTargetId => (IDEA_TARGET_IDS as readonly string[]).includes(t);

const streamName = (e: Observed): string | null => (e.kind === "student-event" ? e.name : null);
const named =
  (...names: string[]) =>
  (e: Observed): boolean => {
    const n = streamName(e);
    return n !== null && names.includes(n);
  };
const never = (): boolean => false;

// The student did it: a thinking entry (always the student's), an answer to a
// posed statement (always the student's; plan 007), or a stream event the
// record attributes to the student. A Hazbot-caused echo is NEVER the
// student's uptake.
export const studentAuthored = (e: Observed): boolean =>
  e.kind === "thinking" ||
  (e.kind === "student-event" && e.actor === "student") ||
  (e.kind === "statement" && e.response !== null);

const TAB: Target = { kind: "anchor", id: "right-panel-tab" };
const SETUP: Target = { kind: "anchor", id: "terrain-button" };
const BURNED: Target = { kind: "region", region: { name: "burned" } };
const graph = (series: GraphSeries, stretch: "whole" | "steepest"): Target => ({ kind: "graph", series, stretch });

// The three wordless rungs that only draw attention to a place.
// Plan 031 iteration 3, I3-T5 (the owner: "the robot pointed at the Graph button, but there was no ring shown"): rung
// 2's point at a CONTROL (an anchor target: the Graph tab, Setup) comes with its ring, cleared with the episode as every
// ladder ring is; a point at a place (a graph line, the burn) has no anchor to ring. Was: moveTo and pointAt only.
const attend = (rung: 1 | 2, t: Target): readonly Action[] =>
  rung === 1
    ? [{ type: "lookAt", target: t }]
    : [
        { type: "moveTo", target: t },
        { type: "pointAt", target: t },
        ...(t.kind === "anchor" ? [{ type: "pulse", anchor: t.id } as Action] : []),
      ];

// Runs that change what the map or the graph shows.
const RUN_CHANGES = ["SimulationStarted", "SimulationRestarted", "SimulationReloaded"];

export const LADDER_TARGETS: { readonly [T in LadderTargetId]: LadderTarget } = {
  // The tab that opens the simulation's graph. Uptake: the student opens it
  // (ChartTabShown, actor student). Rung 5 needs a series.
  "graph-tab": {
    id: "graph-tab",
    observable: true,
    shows: named("ChartTabShown"),
    movesOn: never,
    wordless(rung, o) {
      switch (rung) {
        case 1:
        case 2:
          return attend(rung, TAB);
        case 3:
          return [{ type: "pulse", anchor: "right-panel-tab" }];
        case 4:
          // Reveal: open the graph, then show all the run's hours (Unit E11,
          // plan amendment 58). By default the graph shows only the last
          // twenty points, by which time a fire is often over and both lines
          // are flat (docs/completion/M2.md, "What the screenshots show").
          // Hazbot steps back beside the opened panel (it stood by the closed
          // tab, where the panel now is) before the range is pressed.
          return [{ type: "openGraph" }, { type: "moveTo", target: TAB }, { type: "setGraphRange", range: "all" }];
        case 5:
          // Focus: all the data shown first (Unit E11; nothing is pressed when
          // it already is — after rung 4, or a student's own press), so a
          // student who opened the graph themselves sees the whole run too;
          // then the zone's line lights up in the graph's own drawing, and
          // Hazbot points at its steepest stretch. The highlight is cleared
          // when the episode ends (plan amendment 31).
          return o.series
            ? [
                { type: "setGraphRange", range: "all" },
                // Owner, 2026-11-23: Hazbot goes right next to the line first,
                // then the line lights and Hazbot points at the same moment.
                { type: "moveTo", target: graph(o.series, "steepest") },
                { type: "highlightGraph", series: o.series, stretch: "whole" },
                { type: "pointAt", target: graph(o.series, "steepest") },
              ]
            : null;
      }
    },
  },
  // One zone's line inside the graph. Nothing inside the graph is logged, so
  // it is never observed as noticed (amendment 27): the episode ends on a
  // time-out or when the student moves on — closes the graph, toggles its
  // range, or starts / restarts / reloads a run. Every rung needs a series.
  "graph-line": {
    id: "graph-line",
    observable: false,
    shows: never,
    movesOn: named("ChartTabHidden", "GraphDataRangeToggled", ...RUN_CHANGES),
    wordless(rung, o) {
      if (!o.series) return null;
      switch (rung) {
        case 1:
        case 2:
          return attend(rung, graph(o.series, "whole"));
        case 3:
          return [{ type: "highlightGraph", series: o.series, stretch: "whole" }];
        case 4:
          // Reveal: bring the graph into view (idempotent if already open).
          return [{ type: "openGraph" }];
        case 5:
          return [
            { type: "highlightGraph", series: o.series, stretch: "steepest" },
            { type: "pointAt", target: graph(o.series, "steepest") },
          ];
      }
    },
  },
  // Our own thinking box (Unit E4). Uptake: a version of the `think` box,
  // changed or kept (plan amendment 42) — a `maybe` version is stamped with the
  // episode's assistance but does not end it. It has no dispatcher target
  // unless one is supplied (LadderPorts.places); without one only rungs 6–7 exist. Nothing to pulse (pulse takes anchors),
  // reveal or focus: it is always on screen.
  "thinking-box": {
    id: "thinking-box",
    observable: true,
    shows: (e) => e.kind === "thinking",
    takes: (e) => e.kind === "thinking" && e.box === "think",
    movesOn: never,
    wordless(rung, o) {
      if (!o.thinkingBox) return null;
      return rung === 1 || rung === 2 ? attend(rung, o.thinkingBox) : null;
    },
  },
  // The button labelled Setup (Concord anchor `terrain-button`). Uptake: the
  // student clicks it (TerrainPanelButtonClicked). No reveal: opening Setup is
  // pressing a simulation control, which only the graph tab and the graph's
  // range control may be (plan Boundaries, amendment 58).
  "setup-button": {
    id: "setup-button",
    observable: true,
    shows: named("TerrainPanelButtonClicked"),
    movesOn: never,
    wordless(rung) {
      switch (rung) {
        case 1:
        case 2:
          return attend(rung, SETUP);
        case 3:
          return [{ type: "pulse", anchor: "terrain-button" }];
        default:
          return null;
      }
    },
  },
  // The largest burned region on the map. Not observable (no pointer or camera
  // event over the map; amendment 27): ends on a time-out or when the map is
  // about to change — a run starts, restarts or reloads, or Setup is clicked.
  "burned-region": {
    id: "burned-region",
    observable: false,
    shows: never,
    movesOn: named(...RUN_CHANGES, "TerrainPanelButtonClicked"),
    wordless(rung) {
      switch (rung) {
        case 1:
        case 2:
          return attend(rung, BURNED);
        case 3:
          return [{ type: "highlight", region: { name: "burned" }, style: "outline" }];
        case 4:
          return [{ type: "view", region: { name: "burned" } }];
        default:
          return null;
      }
    },
  },
};

// Plan 018 unit L1 (plan 014 "Step 3 without step 4", L1; the owner's answer e7): the table a ladder works
// over, its target ids in order and each id's target. createLadder takes one (LadderOptions.targets); without
// it, wildfire's, exactly as before. The ids key the ladder's memory, its assistance stamps and state().targets.
export interface LadderTargetTable<Id extends string = string> {
  readonly ids: readonly Id[];
  readonly targets: { readonly [T in Id]: LadderTarget };
}

export const WILDFIRE_LADDER_TARGET_TABLE: LadderTargetTable<LadderTargetId> = { ids: LADDER_TARGET_IDS, targets: LADDER_TARGETS };

// The ask rung, the only rung of an idea target (plan 007, owner decision E6:
// statements stop at `ask`).
export const IDEA_RUNG = 6 as const;

// An idea target (plan 007, unit T5): a statement the page poses as the ask
// rung's support. Uptake is an answer to that statement (agree, disagree or
// wonder; any answer, none of them right or wrong; plan 012 G15: an `opinion`
// answer is an answer too, and is uptake like the others). It has no wordless rung,
// and its ask rung dispatches nothing: the posing and the card are the page's.
export function ideaTarget(id: IdeaTargetId): LadderTarget {
  return {
    id,
    idea: true,
    observable: true,
    shows: (e) => e.kind === "statement" && e.response !== null && e.statementId === id,
    movesOn: never,
    wordless: () => null,
  };
}

// Words are usable when they are a non-empty string within the contracts' limit.
export function wordsProblem(w: LadderWords | undefined): string | null {
  if (w === undefined) return null;
  if (typeof w.text !== "string" || w.text.trim() === "") return "words are empty";
  if (w.text.length > TEXT_MAX_LENGTH) return `words are longer than ${TEXT_MAX_LENGTH} characters`;
  if (w.presenter !== "hazbot" && w.presenter !== "activity") return "words have no presenter";
  return null;
}

const speak = (w: LadderWords): Action =>
  w.presenter === "hazbot"
    ? { type: "say", presenter: "hazbot", text: w.text }
    : { type: "setPrompt", presenter: "activity", text: w.text };

// The actions for `rung` on `target`, or null when the rung is not available.
// Rung 0 is available everywhere and realises nothing.
export function realisation(target: LadderTarget, rung: LadderRung, o: RealiseOptions): readonly Action[] | null {
  if (target.idea) return rung === IDEA_RUNG ? [] : null;
  if (rung === 0) return [];
  if (rung === 6 || rung === 7) {
    const w = rung === 6 ? o.ask : o.tell;
    if (!w || wordsProblem(w) !== null) return null;
    // Shown in the page's card by the episode itself (cardWords): no action.
    return cardWords(rung, o) !== null ? [] : [speak(w)];
  }
  return target.wordless(rung, o);
}

// The sentence the page's card shows at `rung`, or null when the rung has no
// words or they go through an action (`say`, `setPrompt`) instead.
export function cardWords(rung: LadderRung, o: RealiseOptions): string | null {
  const w = rung === 6 ? o.ask : rung === 7 ? o.tell : undefined;
  return w && o.card && w.presenter === "activity" && wordsProblem(w) === null ? w.text : null;
}

// The student has done the thing (REQ §5 rule 2).
export const isUptake = (target: LadderTarget, e: Observed): boolean =>
  target.shows(e) && studentAuthored(e) && (target.takes?.(e) ?? true);

// The uptake test over the entries since a support: the first entry that is
// the student's uptake, or null.
export function uptakeIn(target: LadderTarget, entries: readonly EvidenceEntry[], sinceSeq: number): EvidenceEntry | null {
  return entries.find((e) => e.seq > sinceSeq && isUptake(target, e)) ?? null;
}

// What an episode must undo when it ends: the graph highlight (plan amendment
// 31), a map highlight, words put in the prompt area. An opened graph is NOT
// closed, a graph showing all the data is NOT set back to recent (Unit E11),
// and a directed camera is NOT restored: the student may be looking.
export function cleanupFor(action: Action): Action | null {
  switch (action.type) {
    case "highlightGraph":
      return { type: "clearGraphHighlight" };
    case "highlight":
      return { type: "clearHighlight" };
    case "setPrompt":
      return { type: "clearPrompt" };
    case "pulse":
      return { type: "clearPulse" };
    default:
      return null;
  }
}
