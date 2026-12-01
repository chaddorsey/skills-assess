import {
  NOTICING_TARGET_IDS,
  REASONING_DIMENSIONS,
  type CarriedState,
  type EvidenceItem,
  type IdeaItem,
  type IdeaNodeState,
  type LearnerState,
  type NoticingObservation,
  type NoticingState,
  type NoticingTargetId,
} from "@hazbot/contracts";
import { ideaNodeState } from "./ideas";
import { isEngineTarget, targetLadder, unobservableReason } from "./noticing";

// What persists from page to page (REQ §4.3 "state persists across pages";
// 8-geoscience-reasoning-frame.md §5 item 6):
//  - noticing and instrument fluency CARRY: first / first-by-student are the
//    earliest by seq on any page, latest the latest; the ladder is read over
//    every support on the target on every page, so fading (REQ §5 rule 5)
//    continues across pages;
//  - the support history CARRIES, each support labelled with its page;
//  - the reasoning record ACCUMULATES: each page's reasoning and claim
//    versions are kept, and the dimensions observed on any page are listed;
//  - IDEA ITEMS (plan 007) CARRY whole, when any page has `ideas`;
//  - the PROCESS AXIS DOES NOT CARRY: it resets with each page, and is absent.
// `states` are one per page, in the order the pages were visited; seqs are
// global to the record, so they stay comparable across pages. A page given
// twice is an error: deriveState already folds every visit to a page.
export function mergeAcrossPages(states: readonly LearnerState[]): CarriedState {
  const rungs = states.map((s) => s.rung);
  const twice = rungs.find((r, i) => rungs.indexOf(r) !== i);
  if (twice !== undefined) throw new Error(`mergeAcrossPages: page ${String(twice)} given twice`);

  const supports = states
    .flatMap((s) => s.help.supports.map((x) => ({ ...x, rung: s.rung })))
    .sort((a, b) => a.supportSeq - b.supportSeq);
  const elicitations = states
    .flatMap((s) => s.help.elicitations.map((x) => ({ ...x, rung: s.rung })))
    .sort((a, b) => a.askedSeq - b.askedSeq);

  const noticing = {} as { [T in NoticingTargetId]: NoticingState };
  for (const t of NOTICING_TARGET_IDS) {
    const ladder = targetLadder(isEngineTarget(t) ? supports.filter((s) => s.target === t) : []);
    const reason = unobservableReason(t);
    if (reason !== null) {
      noticing[t] = { status: "not-observable", reason, ...ladder };
      continue;
    }
    const done = states.map((s) => s.noticing[t]).flatMap((n) => (n.status === "done" ? [n] : []));
    if (done.length === 0) {
      noticing[t] = { status: "not-observed", ...ladder };
      continue;
    }
    const earliest = (os: (NoticingObservation | null)[]) =>
      os.filter((o): o is NoticingObservation => o !== null).reduce<NoticingObservation | null>((a, o) => (a === null || o.seq < a.seq ? o : a), null);
    noticing[t] = {
      status: "done",
      first: earliest(done.map((n) => n.first))!,
      firstByStudent: earliest(done.map((n) => n.firstByStudent)),
      latest: done.map((n) => n.latest).reduce((a, o) => (o.seq > a.seq ? o : a)),
      ...ladder,
    };
  }

  const bySeq = new Map<number, EvidenceItem>();
  for (const s of states) for (const e of s.evidence) bySeq.set(e.seq, e);

  const carried: CarriedState = {
    pages: rungs,
    noticing,
    help: { supports, elicitations },
    reasoning: {
      dimensionsObserved: REASONING_DIMENSIONS.filter((d) => states.some((s) => s.reasoning.dimensions[d].status === "observed")),
      pages: states.map((s) => ({ rung: s.rung, reasoning: s.reasoning, claims: s.claim?.history ?? [] })),
    },
    evidence: [...bySeq.values()].sort((a, b) => a.seq - b.seq),
  };
  // Idea items carry whole: every page's items for a node, sorted by seq; a
  // node is not observed only if it is not observed on every page. `ideas`
  // is absent unless some page's state has it.
  const withIdeas = states.flatMap((s) => (s.ideas === undefined ? [] : [s.ideas]));
  if (withIdeas.length === 0) return carried;
  const items = new Map<string, IdeaItem[]>();
  for (const pageIdeas of withIdeas) {
    for (const [node, st] of Object.entries(pageIdeas)) {
      const list = items.get(node) ?? [];
      if (st.status === "observed") list.push(...st.items);
      items.set(node, list);
    }
  }
  const ideas: { [nodeId: string]: IdeaNodeState } = {};
  for (const [node, list] of items) ideas[node] = ideaNodeState(list);
  return { ...carried, ideas };
}
