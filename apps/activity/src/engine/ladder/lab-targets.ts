// Plan 016, unit L8 (section 6b.3 L8: "labFace.ladder (wordless targets from L7)"): the Lab water model's ladder
// targets, for createLadder({ targets: LAB_LADDER_TARGET_TABLE, runLifecycle: labRunLifecycle }). The Lab face's
// `ladder` member names them (curricula/geo-flood-678/lab.ts). PROPOSED with the Lab's tours (unit L7's sheet,
// docs/pedagogy/review/affordance-tours-lab.md). No page mounts a Lab ladder yet (docs/completion/016-L8.md): this is
// the member and its table, tested at unit level.
//
// One target per affordance of the Lab's table (contracts claim-affordances-lab.ts LAB_AFFORDANCES) that has an anchor and
// an observable use: two, `starting-water-level` (anchor template-pulldown, use PulldownChanged) and `rain` (anchor
// rain-slider, use SliderChanged). `model-view` is left out: its use is not observable. The id is `lab-<affordance id>`
// (contracts LAB_LADDER_TARGET_IDS), so a moves-table row `ladder:lab-<affordance>` names it (contracts LAB_LADDER_MOVES).
//
// Rungs, each wordless, each of tier `indicate`, nothing pressed, exactly flood's (flood-targets.ts floodRungActions)
// for an anchor with no standing spot (no Lab control is a bottom-bar control):
//   1 look      lookAt the anchor.
//   2 point     pointAt the anchor, then pulse it (the ring).
//   3 again     an encouraging emote, then pointAt and pulse again.
//   4 to 7      none.
// Uptake: the affordance's `use` rule as a test of one entry: the named student-event (isUptake adds the actor test).
// On a companion page the Lab's events carry `frame` (plan 016 L3); the test reads the event's name only, so a companion
// ladder would be given the frame's view (evidence/frames.ts frameView), as every Lab member is.
import { LAB_AFFORDANCES, LAB_LADDER_TARGET_IDS, type AffordanceEntry, type LabLadderTargetId, type LadderRung } from "@hazbot/contracts";
import { anchorOf, floodRungActions } from "./flood-targets";
import type { Observed } from "./ports";
import type { LadderTarget, LadderTargetTable } from "./targets";

// The highest rung a Lab episode may reach (wordless rungs 1 to 3, as flood's D14).
export const LAB_LADDER_CEILING = 3 as const satisfies LadderRung;

export const labLadderTargetId = (affordance: string): LabLadderTargetId | null => {
  const id = `lab-${affordance}`;
  return (LAB_LADDER_TARGET_IDS as readonly string[]).includes(id) ? (id as LabLadderTargetId) : null;
};
export const labLadderAffordance = (id: LabLadderTargetId): string => id.slice("lab-".length);

function showsOf(a: AffordanceEntry): (e: Observed) => boolean {
  const u = a.use;
  if (u.kind !== "student-event") throw new Error(`lab-targets: ${a.id}'s use is ${u.kind}, not a student-event`);
  const has = (data: unknown, key: string): boolean => typeof data === "object" && data !== null && Object.hasOwn(data, key);
  return (e) => e.kind === "student-event" && e.name === u.event && (u.dataKey === null || has(e.data, u.dataKey));
}

function targetFor(id: LabLadderTargetId): LadderTarget {
  const a = LAB_AFFORDANCES.find((x) => x.id === labLadderAffordance(id));
  if (a === undefined) throw new Error(`lab-targets: no affordance ${labLadderAffordance(id)} in LAB_AFFORDANCES`);
  const anchor = anchorOf(a);
  if (anchor === null) throw new Error(`lab-targets: ${a.id} has no anchor`);
  return {
    id,
    observable: true,
    shows: showsOf(a),
    movesOn: () => false,
    wordless(rung) {
      // floodRungActions gives flood's rungs; for an anchor that is not a flood bar control (every Lab anchor) rung 3 is
      // the encouraging gesture, then point and ring again.
      return rung === 1 || rung === 2 || rung === 3 ? floodRungActions(anchor, rung) : null;
    },
  };
}

export const LAB_LADDER_TARGETS: { readonly [T in LabLadderTargetId]: LadderTarget } = Object.fromEntries(LAB_LADDER_TARGET_IDS.map((id) => [id, targetFor(id)])) as {
  readonly [T in LabLadderTargetId]: LadderTarget;
};

export const LAB_LADDER_TARGET_TABLE: LadderTargetTable<LabLadderTargetId> = { ids: LAB_LADDER_TARGET_IDS, targets: LAB_LADDER_TARGETS };
