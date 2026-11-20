import {
  ENGINE_TARGET_IDS,
  NOTICING_TARGET_IDS,
  type EngineTargetId,
  type EvidenceEntry,
  type Facts,
  type LadderRung,
  type NoticingObservation,
  type NoticingState,
  type NoticingTargetId,
  type StudentEventEntry,
  type SupportFact,
  type TargetLadder,
  type ThinkingEntry,
} from "@hazbot/contracts";

// Noticing and instrument fluency (REQ §4.3), per target: whether it has been
// found or used, by whom first, the help the first time the student did it
// and the latest time, and the support ladder on it. The help is the
// assistance stamp of the entry itself (plan amendment 16): a graph Hazbot
// opened is an entry with actor "hazbot", stamped by the ladder (e.g.
// "revealed"); it is never the student's own noticing, so `firstByStudent`
// stays null until the student does it themselves.

// Which entries show each target found or used. A target with no logged
// event of its own cannot be observed in this pass.
const SHOWN_BY: { readonly [T in NoticingTargetId]: readonly string[] | { readonly notObservable: string } } = {
  // The simulation logs ChartTabShown for every showing of the graph.
  "graph-tab": ["ChartTabShown"],
  "graph-line": {
    notObservable:
      "nothing the student does inside the graph is logged; a line in view is not a line noticed (Unit E1's highlight is ours)",
  },
  // Any saved version of either box (thinking entries; see below).
  "thinking-box": [],
  // Each click on the Setup button (LOGGED-EVENTS.md TerrainPanelButtonClicked).
  "setup-button": ["TerrainPanelButtonClicked"],
  "burned-region": {
    notObservable: "the simulation logs no pointer or camera event over the map, so looking at a burned region is not recorded",
  },
  instructions: { notObservable: "the page logs no reading of, or scrolling to, the instructions in this pass" },
  "vegetation-key": ["VegetationKeyShown"],
};

// Why a target cannot be observed in this pass; null when it can.
export function unobservableReason(t: NoticingTargetId): string | null {
  const how = SHOWN_BY[t];
  return Array.isArray(how) ? null : (how as { notObservable: string }).notObservable;
}

const observation = (e: StudentEventEntry | ThinkingEntry): NoticingObservation => ({
  seq: e.seq,
  // A thinking-box save is the student's own act.
  actor: e.kind === "student-event" ? e.actor : "student",
  assistance: e.assistance,
  supportSeq: e.supportSeq,
});

// The ladder on one target, from its supports. An episode is a climb: a run
// of supports on the target whose rungs rise; a new episode starts after a
// support whose uptake was `taken`, or when the rung does not rise (REQ §5
// rules 2, 4, 5). Because rungs rise within an episode, the highest rung of
// the most recent episode is the rung of the target's latest support.
export function targetLadder(supports: readonly SupportFact[]): TargetLadder {
  const sorted = [...supports].sort((a, b) => a.supportSeq - b.supportSeq);
  if (sorted.length === 0) return { highestRungReached: null, lastRungReached: null };
  return {
    highestRungReached: Math.max(...sorted.map((s) => s.ladderRung)) as LadderRung,
    lastRungReached: sorted.at(-1)!.ladderRung,
  };
}

export const isEngineTarget = (t: NoticingTargetId): t is EngineTargetId => (ENGINE_TARGET_IDS as readonly string[]).includes(t);

export function noticingState(
  facts: Facts,
  entries: readonly EvidenceEntry[],
): { [T in NoticingTargetId]: NoticingState } {
  const events = entries.filter((e): e is StudentEventEntry => e.kind === "student-event");
  const thinking = entries.filter((e): e is ThinkingEntry => e.kind === "thinking");
  const bySeq = new Map(entries.map((e) => [e.seq, e]));
  // Facts point at the first showing and the first by the student for the
  // graph and the vegetation key; the observation is read from that entry.
  const pointed: { [T in NoticingTargetId]?: { first: number | null; firstByStudent: number | null } } = {
    "graph-tab": { first: facts.view.graph.first.firstSeq, firstByStudent: facts.view.graph.firstByStudentSeq },
    "vegetation-key": {
      first: facts.view.vegetationKey.first.firstSeq,
      firstByStudent: facts.view.vegetationKey.firstByStudentSeq,
    },
  };
  const at = (seq: number | null) => {
    const e = seq === null ? undefined : bySeq.get(seq);
    return e && (e.kind === "student-event" || e.kind === "thinking") ? observation(e) : null;
  };

  const out = {} as { [T in NoticingTargetId]: NoticingState };
  for (const t of NOTICING_TARGET_IDS) {
    const ladder = targetLadder(isEngineTarget(t) ? facts.supports.filter((s) => s.target === t) : []);
    const reason = unobservableReason(t);
    if (reason !== null) {
      out[t] = { status: "not-observable", reason, ...ladder };
      continue;
    }
    const how = SHOWN_BY[t] as readonly string[];
    const shows: (StudentEventEntry | ThinkingEntry)[] =
      t === "thinking-box" ? thinking : events.filter((e) => how.includes(e.name));
    if (shows.length === 0) {
      out[t] = { status: "not-observed", ...ladder };
      continue;
    }
    const p = pointed[t];
    out[t] = {
      status: "done",
      first: (p ? at(p.first) : null) ?? observation(shows[0]!),
      firstByStudent: p ? at(p.firstByStudent) : (shows.map(observation).find((o) => o.actor === "student") ?? null),
      latest: observation(shows.at(-1)!),
      ...ladder,
    };
  }
  return out;
}
