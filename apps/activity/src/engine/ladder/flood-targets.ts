// Plan 018, unit L2 (plan 014 "Step 3 without step 4", L2; the owner's answers
// e6 "a ring on every pointing move, and a walk to the control where a clear
// standing spot exists", e7 "a wordless flood ladder (look, point, ring)", and
// D14 approved as recommended): the flood ladder's targets, for
// createLadder({ targets: FLOOD_LADDER_TARGET_TABLE, runLifecycle: floodRunLifecycle }).
// Used only by engine/external/flood.ts, and only behind `flood-ladder=1`.
//
// One target per affordance of the approved flood table (contracts
// claim-affordances.ts FLOOD_AFFORDANCES, generated from
// docs/pedagogy/store/authored/affordances-flood.json) that has an anchor and
// an observable use: ten (`time-period` and `map` have no anchor and are not
// observable). The id is `flood-<affordance id>` (FLOOD_LADDER_TARGET_IDS),
// so a moves-table row `ladder:flood-<affordance>` names it
// (claims/pick.ts reads a ladder-target move's target from its id).
//
// Rungs (D14), each wordless, each of tier `indicate`, nothing pressed:
//   1 look      lookAt the anchor.
//   2 point     pointAt the anchor from where Hazbot stands, then pulse it (the
//               ring, e6).
//   3 walk      where the anchor has a standing spot (a bottom-bar control:
//               FLOOD_BAR_ANCHORS, where features/actions.ts stands Hazbot
//               above the bar by features/bar-spot.ts, owner ruling 17):
//               moveTo it, pointAt it, pulse it. Where it has none (the
//               side-panel tabs): an encouraging emote (`react-positive`),
//               then pointAt and pulse again (rung 2 again with an encouraging
//               gesture).
//   4 to 7      none (rungs 4 and 5 would open or light a display, which on
//               flood is pressing a simulation control; 6 and 7 need words).
// So every pointAt is followed by a pulse on the same anchor. The episode
// clears the pulse when it ends (targets.ts cleanupFor).
//
// Uptake: the table's `use` rule read as a test of one entry, the student's own
// (targets.ts isUptake adds the actor test):
//   student-event      the named event (RainIntensityUpdated,
//                      StormDurationUpdated, StartingWaterLevelUpdated,
//                      LeveeAdded), with the named key when the rule names one;
//   flood-consulted    graph-tab: SidePanelTabChanged to "graph"; gauge-tab:
//                      SidePanelTabChanged to the gauge's tab ("gauge1"..);
//                      map-layer: MapLayerChanged with a non-empty value;
//                      time-slider: TimeSliderChanged.
// (The consulted fold, sims/flooding-model/facts/consulted.ts, also requires a
// tab change to a tab other than the current one; an entry alone cannot know
// the current tab, and the simulation logs SidePanelTabChanged only on a
// change, so the per-entry test is the same rule.)
import {
  FLOOD_AFFORDANCES,
  FLOOD_BAR_ANCHORS,
  FLOOD_LADDER_TARGET_IDS,
  type Action,
  type AffordanceEntry,
  type AnyAnchorId,
  type FloodLadderTargetId,
  type LadderRung,
  type Target,
} from "@hazbot/contracts";
import type { Observed } from "./ports";
import type { LadderTarget, LadderTargetTable } from "./targets";

// The highest rung a flood episode may reach (D14: wordless rungs 1 to 3).
export const FLOOD_LADDER_CEILING = 3 as const satisfies LadderRung;

// The encouraging gesture of rung 3 where there is no standing spot (D14).
export const FLOOD_LADDER_ENCOURAGE = "react-positive" as const;

export const floodLadderTargetId = (affordance: string): FloodLadderTargetId | null => {
  const id = `flood-${affordance}`;
  return (FLOOD_LADDER_TARGET_IDS as readonly string[]).includes(id) ? (id as FloodLadderTargetId) : null;
};
export const floodLadderAffordance = (id: FloodLadderTargetId): string => id.slice("flood-".length);
export const isFloodLadderTarget = (t: string): t is FloodLadderTargetId => (FLOOD_LADDER_TARGET_IDS as readonly string[]).includes(t);

// The anchors with a standing spot: the bottom bar's controls (D14: "the standing spot, bar-spot.ts for bar controls").
export const hasStandingSpot = (anchor: string): boolean => Object.hasOwn(FLOOD_BAR_ANCHORS, anchor);

const valueOf = (e: Observed): unknown => (e.kind === "student-event" ? (e.data as { value?: unknown } | null | undefined)?.value : undefined);
const hasKey = (data: unknown, key: string): boolean => typeof data === "object" && data !== null && Object.hasOwn(data, key);

// The use rule as a test of one entry (by anyone; isUptake adds "the student's").
function showsOf(a: AffordanceEntry): (e: Observed) => boolean {
  const u = a.use;
  switch (u.kind) {
    case "student-event":
      return (e) => e.kind === "student-event" && e.name === u.event && (u.dataKey === null || hasKey(e.data, u.dataKey));
    case "flood-consulted":
      switch (u.consulted) {
        case "graph-tab":
          return (e) => e.kind === "student-event" && e.name === "SidePanelTabChanged" && valueOf(e) === "graph";
        case "gauge-tab":
          return (e) => e.kind === "student-event" && e.name === "SidePanelTabChanged" && u.which !== null && valueOf(e) === u.which;
        case "map-layer": {
          return (e) => {
            const v = valueOf(e);
            return e.kind === "student-event" && e.name === "MapLayerChanged" && typeof v === "string" && v !== "" && (u.which === null || v === u.which);
          };
        }
        case "time-slider":
          return (e) => e.kind === "student-event" && e.name === "TimeSliderChanged";
        default:
          throw new Error(`flood-targets: no per-entry test for the consulted kind ${String(u.consulted)} (affordance ${a.id})`);
      }
    case "not-observable":
      throw new Error(`flood-targets: ${a.id} is not observable`);
  }
}

// The wordless rungs on one anchor (D14).
export function floodRungActions(anchorId: string, rung: 1 | 2 | 3): readonly Action[] {
  // The anchor ids come from the approved affordance table; the dispatcher's validator checks them against the
  // page's vocabulary when the action is dispatched.
  const anchor = anchorId as AnyAnchorId;
  const t = { kind: "anchor", id: anchor } as Target;
  switch (rung) {
    case 1:
      return [{ type: "lookAt", target: t }];
    case 2:
      return [
        { type: "pointAt", target: t },
        { type: "pulse", anchor },
      ];
    case 3:
      return hasStandingSpot(anchor)
        ? [
            { type: "moveTo", target: t },
            { type: "pointAt", target: t },
            { type: "pulse", anchor },
          ]
        : [
            { type: "emote", name: FLOOD_LADDER_ENCOURAGE },
            { type: "pointAt", target: t },
            { type: "pulse", anchor },
          ];
  }
}

// The affordance's anchor (its first anchor target), or null.
export function anchorOf(a: AffordanceEntry): string | null {
  const t = a.targets.find((x) => x.kind === "anchor");
  return t !== undefined && t.kind === "anchor" ? t.id : null;
}

function targetFor(id: FloodLadderTargetId): LadderTarget {
  const a = FLOOD_AFFORDANCES.find((x) => x.id === floodLadderAffordance(id));
  if (a === undefined) throw new Error(`flood-targets: no affordance ${floodLadderAffordance(id)} in FLOOD_AFFORDANCES`);
  const anchor = anchorOf(a);
  if (anchor === null) throw new Error(`flood-targets: ${a.id} has no anchor`);
  return {
    id,
    observable: true,
    shows: showsOf(a),
    movesOn: () => false,
    wordless(rung) {
      return rung === 1 || rung === 2 || rung === 3 ? floodRungActions(anchor, rung) : null;
    },
  };
}

export const FLOOD_LADDER_TARGETS: { readonly [T in FloodLadderTargetId]: LadderTarget } = Object.fromEntries(
  FLOOD_LADDER_TARGET_IDS.map((id) => [id, targetFor(id)]),
) as { readonly [T in FloodLadderTargetId]: LadderTarget };

export const FLOOD_LADDER_TARGET_TABLE: LadderTargetTable<FloodLadderTargetId> = { ids: FLOOD_LADDER_TARGET_IDS, targets: FLOOD_LADDER_TARGETS };
