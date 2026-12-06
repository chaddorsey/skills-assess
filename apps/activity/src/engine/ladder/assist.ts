// The record's `assist` hook (plan KE4; createRecord({ assist })): the help a
// `student-event` or `thinking` entry was produced under, decided at append
// time, before the entry has a seq.
//
// For an entry that the target's test says shows the thing done (graph tab
// opened, Setup clicked, thinking box saved), in this order:
//  1. An episode on that target is open and has realised a rung: the state
//     its highest realised rung records (LADDER_RUNGS[r].records) and that
//     rung's support seq — `cued` (1–3), `revealed` (4–5), `prompted-content`
//     (6), `told` (7). This holds for the student's own act AND for a
//     Hazbot-caused echo (the graph Hazbot opened at rung 4 is `revealed`),
//     but only the student's act ends the episode as uptake.
//  2. The last episode on that target ended no more than
//     LADDER_TIMING.uptakeGraceMs ago and realised rung 1 or above: that
//     episode's stamp, as in 1.
//  3. The entry is the student's and the target has needed support before
//     (a `support` at rung ≥ 1, in the history or this session):
//     `unaided-after-support`, supportSeq = the latest such support.
//  4. Otherwise `unaided`, supportSeq null.
// A rung-0 episode records `unaided`: inside one, the student's act is
// `unaided-after-support` (supportSeq = the rung-0 support) if the target
// needed support before, else `unaided`.
//
// A Hazbot-caused entry that a target shows, outside 1–2, is `revealed` / null
// (plan amendment 38); one that no target shows, and any activity-caused
// entry, is `unaided` / null — with one exception (Unit E11): Hazbot showing
// all the graph's data (GraphDataRangeToggled, showAll true) brought more of
// the run into view, so it is `revealed`, naming the open episode's highest
// realised support (rung 4 or 5 on the graph tab) or null outside any
// episode. No target shows it (it is not the uptake of anything), and
// Hazbot showing only the recent data again hides, so that stays `unaided`.
import { LADDER_RUNGS, type AssistanceStamp, type LadderRung } from "@hazbot/contracts";
import type { Episode } from "./episode";
import type { TargetMemory } from "./fade";
import type { LadderSubject } from "./ports";
import { studentAuthored, WILDFIRE_LADDER_TARGET_TABLE, type LadderTargetTable } from "./targets";

// Who the student sees giving support at a rung (LADDER_RUNGS' presenter column).
export const presenterOf = (rung: LadderRung): "hazbot" | "activity" =>
  LADDER_RUNGS.find((r) => r.rung === rung)?.presenter ?? "activity";

export const UNAIDED: AssistanceStamp = { assistance: "unaided", supportSeq: null };
export const REVEALED_UNSUPPORTED: AssistanceStamp = { assistance: "revealed", supportSeq: null };

export interface AssistView {
  readonly open: Episode | null;
  // The most recently ended episode per target.
  readonly lastEnded: ReadonlyMap<string, Episode>;
  readonly memory: ReadonlyMap<string, TargetMemory>;
  readonly now: number;
  readonly graceMs: number;
  // Plan 018 unit L1: the ladder's target table; wildfire's by default.
  readonly table?: LadderTargetTable;
}

function stampOf(
  h: { readonly rung: LadderRung; readonly seq: number },
  student: boolean,
  memory: TargetMemory | undefined,
): AssistanceStamp {
  const records = LADDER_RUNGS[h.rung].records;
  if (records !== "unaided") return { assistance: records, supportSeq: h.seq };
  if (student && memory?.lastNeededSeq != null) return { assistance: "unaided-after-support", supportSeq: h.seq };
  return UNAIDED;
}

// Unit E11: Hazbot pressed the graph's Show All Data control.
const hazbotShowedAllData = (subject: LadderSubject): boolean =>
  subject.kind === "student-event" &&
  subject.actor === "hazbot" &&
  subject.name === "GraphDataRangeToggled" &&
  (subject.data as { showAll?: unknown } | null | undefined)?.showAll === true;

export function assistFor(subject: LadderSubject, view: AssistView): AssistanceStamp {
  const student = studentAuthored(subject);
  const table: LadderTargetTable = view.table ?? WILDFIRE_LADDER_TARGET_TABLE;
  const shown = table.ids.filter((t) => table.targets[t]!.shows(subject));
  if (shown.length === 0) {
    if (hazbotShowedAllData(subject)) {
      const h = view.open && !view.open.ended ? view.open.highest() : null;
      return { assistance: "revealed", supportSeq: h?.seq ?? null };
    }
    return UNAIDED;
  }
  // The open episode's target first, then the table's order.
  // An open episode on an idea (plan 007, T5) is about no target an entry here can show.
  const openId = view.open && !view.open.ended ? view.open.target.id : null;
  const openTarget = openId !== null && table.ids.includes(openId) ? openId : null;
  const order = openTarget && shown.includes(openTarget) ? [openTarget, ...shown.filter((t) => t !== openTarget)] : shown;

  for (const t of order) {
    const memory = view.memory.get(t);
    if (t === openTarget) {
      const h = view.open!.highest();
      if (h) return stampOf(h, student, memory);
    }
    const last = view.lastEnded.get(t);
    const lh = last?.highest();
    const at = last?.endedAt();
    if (lh && lh.rung >= 1 && at != null && view.now - at <= view.graceMs) return stampOf(lh, student, memory);
    if (student && memory?.lastNeededSeq != null) {
      return { assistance: "unaided-after-support", supportSeq: memory.lastNeededSeq };
    }
  }
  // Plan amendment 38: something Hazbot did outside any episode (a scripted
  // `openGraph`, say) brought the thing into view — `revealed`, with no
  // support to name. Never `unaided`: the student did not do it.
  if (subject.kind === "student-event" && subject.actor === "hazbot") return REVEALED_UNSUPPORTED;
  return UNAIDED;
}
