// Plan 024, unit CM1 (CM-D6, CM-D7; docs/completion/024-CM1.md): the port `CmmResponder` of a "Change my mind"
// session, and the rule responder that implements it today.
//
// THE PORT (CM-D6). A snapshot in, one move of the closed menu out (or none: the sibling waits for the student). The
// snapshot holds the claim, the page, and every turn of the session so far: each student turn's text and the runs it
// attached, each run with its descriptors (its run number, page and set-up as the record holds them) and its seen-enough
// reading (the claims the flood seen-enough facts give that run a moment for). The menu is contracts' CMM_MOVES: the
// sibling never writes words; a move's words are its approved (or, under drafts=1, draft) row W-CM-move-<move>. A model
// responder (plan 017, on hold; unit CM3) returns a move from the same menu and its move is checked by `cmmMoveProblem`
// exactly as a rule responder's is, before anything is recorded or shown. Nothing here dispatches an action: the page
// (features/change-my-mind.ts) records the move and shows its words; the table is set up and packed up by the page's
// own rules, never by a responder.
//
// THE RULES (CM-D7). A run attached by the student SHOWS evidence against the claim when the record's seen-enough facts
// give that run a moment for the claim or for its counterpart (flood-situations.ts `floodCounterpart`): a moment is the
// claim's reveal record (reveal-flood.json, read by claims/reveal.ts through the flood snapshot) met by that run, its
// seen-enough condition and its holds, the same reading R-prove reads to decide when a counterclaim is due
// (`floodCounterclaimsAt`: a moment for the claim or its counterpart). For a pair claim the moment belongs to the later
// run and names the earlier in `with`; both runs count as showing it.
//  1. No turn yet: ask-for-run (the opening move, once the table is set).
//  2. After a student turn:
//     - a run that shows has been attached in the session, the sibling has not yet said reconsider: reconsider;
//     - it has said reconsider, and the student has written a reason (any turn): concede;
//     - it has said reconsider, and no reason yet (a run alone): ask-which;
//     - no run that shows yet, and this turn attached runs: not-yet;
//     - no run that shows yet, words only: ask-for-run.
//  3. After the sibling's own move: not-yet is followed by ask-for-run ("not-yet, plus ask-for-run"); reconsider is
//     followed by concede when a reason is already written (a run and a reason sent together); otherwise none.
//  4. A session that ended (concede, or the student closed it) gets nothing.
// The student's text is passed in the snapshot and kept in the record, never judged: the rules read only whether there
// is some. Reading it is a model's future job.
//
// Pure: no DOM, clock, timer or network (actions/import-graph.test.ts, the engine/external rule).
import { CMM_MOVES, type CmmMove, type EvidenceEntry, type EvidenceRef, type FloodSeenEnough } from "@hazbot/contracts";
import { deriveRunCores } from "../../evidence/runs";
import { buildFloodSnapshot } from "../../sims/flooding-model/facts/snapshot";
import { floodRunLifecycle } from "../../sims/flooding-model/run-lifecycle";
import { floodCounterpart } from "./flood-situations";

// One attached run, as the responder sees it.
export interface CmmRunReading {
  // How the student's turn cites it (as the record holds it).
  readonly ref: EvidenceRef;
  // The run's number among its page's completed runs, or null (a companion's saved run, or a run not found).
  readonly run: number | null;
  // The seq of the entry that opened it, or null.
  readonly startedSeq: number | null;
  // The page it was run on, or null.
  readonly page: string | null;
  // Its set-up: the data of the student-event that opened it, as recorded (flood: rain, storm length, water level,
  // levees, period), or null.
  readonly setup: unknown;
  // The claims the seen-enough facts give this run a moment for (sorted): the run met each claim's reveal record.
  readonly moments: readonly string[];
}

export interface CmmSnapshotTurn {
  readonly who: "student" | "sibling";
  readonly move: CmmMove | null;
  readonly text: string | null;
  readonly runs: readonly CmmRunReading[];
}

export interface CmmSnapshot {
  // The counterclaim at the table (a statement id) and the page (the view page on the open page).
  readonly claim: string;
  readonly page: string;
  readonly turns: readonly CmmSnapshotTurn[];
}

// The port. `id` names the responder in the debug handle and the completion note ("rules", "recorded", a model's id).
export interface CmmResponder {
  readonly id: string;
  respond(snapshot: CmmSnapshot): CmmMove | null;
}

// At most this many sibling moves answer one student turn (the rules give two at most: not-yet then ask-for-run, or
// reconsider then concede); the page stops asking after it, whatever a responder says.
export const CMM_MAX_REPLY_MOVES = 2;

const ended = (s: CmmSnapshot): boolean => s.turns.some((t) => t.move === "concede" || t.move === "close");

// The proposal check (plan 017's, for this menu): why `move` may not be taken now, or null. Every responder's move is
// checked here before the page records it.
export function cmmMoveProblem(snapshot: CmmSnapshot, move: unknown): string | null {
  if (move === null) return null;
  if (typeof move !== "string" || !(CMM_MOVES as readonly string[]).includes(move)) return `${JSON.stringify(move)} is not a move of the menu (${CMM_MOVES.join(", ")})`;
  if (ended(snapshot)) return "the session has ended";
  let run = 0;
  for (let i = snapshot.turns.length - 1; i >= 0 && snapshot.turns[i]!.who === "sibling"; i--) run++;
  if (run >= CMM_MAX_REPLY_MOVES) return `the sibling has already made ${CMM_MAX_REPLY_MOVES} moves since the student's last turn`;
  return null;
}

// Whether a run shows evidence against `claim` (see the header): a moment for the claim or for its counterpart.
export function cmmRunShows(claim: string, reading: Pick<CmmRunReading, "moments">): boolean {
  const cp = floodCounterpart(claim);
  return reading.moments.includes(claim) || (cp !== null && reading.moments.includes(cp));
}

// The rule responder (CM-D7).
export const CMM_RULE_RESPONDER: CmmResponder = {
  id: "rules",
  respond(s: CmmSnapshot): CmmMove | null {
    if (ended(s)) return null;
    const last = s.turns.at(-1);
    if (last === undefined) return "ask-for-run";
    const student = s.turns.filter((t) => t.who === "student");
    const evidence = student.some((t) => t.runs.some((r) => cmmRunShows(s.claim, r)));
    const reason = student.some((t) => t.text !== null && t.text.trim() !== "");
    const reconsidered = s.turns.some((t) => t.who === "sibling" && t.move === "reconsider");
    if (last.who === "sibling") {
      if (last.move === "not-yet") return "ask-for-run";
      if (last.move === "reconsider" && evidence && reason) return "concede";
      return null;
    }
    if (evidence) {
      if (!reconsidered) return "reconsider";
      return reason ? "concede" : "ask-which";
    }
    return last.runs.length > 0 ? "not-yet" : "ask-for-run";
  },
};

// A recorded stand-in (plan 017's pattern: every model call in tests is a recording): answers each snapshot with the
// move recorded for exactly that snapshot (compared as JSON), and throws on a snapshot it has no recording for, so a
// test that drifts from its recording fails loudly. A future model responder is tested by recording its answers once
// and replaying them through this.
export function recordedCmmResponder(recording: readonly { readonly snapshot: CmmSnapshot; readonly move: CmmMove | null }[], id = "recorded"): CmmResponder {
  const table = new Map(recording.map((r) => [JSON.stringify(r.snapshot), r.move]));
  return {
    id,
    respond(snapshot) {
      const key = JSON.stringify(snapshot);
      if (!table.has(key)) throw new Error(`recorded responder ${id}: no recording for this snapshot`);
      return table.get(key)!;
    },
  };
}

// ---- Reading the record (the page builds the snapshot with these) --------------------------------------------------

// The seen-enough facts of `page` (the flood snapshot with tiers, as flood-triggers.ts reads them).
const seenEnoughOf = (entries: readonly EvidenceEntry[], page: string): FloodSeenEnough => buildFloodSnapshot(entries, page, undefined, { tiers: true }).seenEnough!;

// Each cited reference read: its run, page, set-up and moments. `factsPage(runPage)` gives the entries and page the
// seen-enough facts are read on for a run of `runPage` (the open view maps the host page to its view page).
export function cmmRunReadings(
  entries: readonly EvidenceEntry[],
  refs: readonly EvidenceRef[],
  factsPage: (runPage: string) => { readonly entries: readonly EvidenceEntry[]; readonly page: string } = (p) => ({ entries, page: p }),
): CmmRunReading[] {
  const runs = deriveRunCores(entries, floodRunLifecycle);
  const facts = new Map<string, FloodSeenEnough>();
  return refs.map((ref): CmmRunReading => {
    // A run of the page's simulation is cited by its number (the page's proveRefs makes every such saved run a `run`
    // reference); a saved item (a companion's run) has no flood reading.
    const found = ref.kind === "run" ? runs.find((r) => r.core.run === ref.run) : undefined;
    if (found === undefined) return { ref, run: null, startedSeq: null, page: null, setup: null, moments: [] };
    const page = found.core.rung;
    let moments: string[] = [];
    if (page !== null) {
      const at = factsPage(page);
      const key = at.page;
      let se = facts.get(key);
      if (se === undefined) facts.set(key, (se = seenEnoughOf(at.entries, at.page)));
      const started = found.core.startedSeq;
      moments = [...new Set(se.moments.filter((m) => m.startedSeq === started || m.with.includes(started)).map((m) => m.claim))].sort();
    }
    return { ref, run: found.core.run, startedSeq: found.core.startedSeq, page, setup: found.start.kind === "student-event" ? found.start.data : null, moments };
  });
}
