// Plan 012, unit G8: what is within reach. A pure function from the claims map
// (G1/G3), its paths (G4's edges, generated into claim-paths.ts), a student's
// state (G6's claim states and G7's experiences) and the current page, to
// facts about every claim: what the record holds under each heading, whether
// each gating edge's far end is observed (honouring "any of" routes), which
// edges that never gate are not yet observed, and whether the page can reveal
// it. A claim is within reach when (1) it is not yet evidenced, (2) every
// gating edge is observed and each "any of" group has a complete route, and
// (3) the page can reveal it. Mounted nowhere; nothing outside src/claims
// imports it (unchanged.test.ts).
//
// Decisions (docs/completion/012-G8.md):
//  - "Evidenced" and "observed" for a claim are the owner's answer 2 on G4: G6
//    lists anything under produced runs or under stated (a Wonder or a
//    Disagree included); a prediction alone, or a consulted display, does not.
//  - A `requires` edge gates only when the generated table says `gates`: the
//    owner kept it (D4). An edge awaiting that review would be reported under
//    `notGating`; none does since 2026-12-03 (plan 012 G10b: the owner dropped
//    DE-W-26, the one that did). Order-only edges never gate and are reported
//    there too.
//  - A route of an "any of" group is complete when every gating edge on it is
//    observed. A route whose edges are all non-gating would be complete at
//    once; none exists in the data today (reach.test.ts checks).
//  - The page: G3's availableOn for the claim, or its counterpart's for a
//    misconception that points at one (as G6 evaluates it). "part" counts only
//    where G6 makes a per-page piece of it: flood, a claim varying the time
//    period, the page missing only time periods (the owner's ruling 3 on G3).
//  - Plan 015 015-F1 (the owner's answer f4-reveal-026 of 2026-12-05): a page
//    G3 records in instructionCannotReveal (ST-F-026 on a5p2) cannot reveal
//    the claim (reveals "instruction-cannot-reveal"), so the claim is not
//    within reach there; the conditions are unchanged.
//  - Output order is the claims file's (the map's), stated in `order`; it
//    ranks nothing.
import type {
  ClaimDependencyEdge,
  ClaimEvidenceState,
  ClaimEvidenceStates,
  ClaimHeading,
  ClaimMap,
  ClaimMapRecord,
  ClaimPaths,
  ClaimReachFacts,
  ClaimsWithinReach,
  ClaimStatedPiece,
  ExperienceFact,
  ExperienceFacts,
  HeadingPresence,
  ReachEdgeFact,
  ReachGroupFact,
  ReachOutReason,
  ReachPageFact,
} from "@hazbot/contracts";
import { readingFlags } from "./curriculum";
import { parseViewPage, viewPagesOf } from "../curricula/open-pages";

const presence = (h: ClaimHeading<unknown>): HeadingPresence => (!h.derivable ? "not-derivable" : h.pieces.length > 0 ? "pieces" : "empty");

// The owner's answer 2 on G4: produced or stated pieces.
export function claimObserved(state: ClaimEvidenceState<ClaimStatedPiece>): boolean {
  return presence(state.produced) === "pieces" || presence(state.stated) === "pieces";
}

function experienceStatus(fact: ExperienceFact | undefined, id: string): Pick<ReachEdgeFact, "status" | "reason"> {
  if (!fact) return { status: "cannot-observe", reason: `${id} is not in G7's output` };
  if (!fact.observable) return { status: "cannot-observe", reason: fact.reason };
  return { status: fact.pieces.length > 0 ? "observed" : "not-observed", reason: null };
}

function edgeFact(e: ClaimDependencyEdge, states: ReadonlyMap<string, ClaimEvidenceState<ClaimStatedPiece>>, exp: ReadonlyMap<string, ExperienceFact>, skills: ReadonlyMap<string, ExperienceFact>): ReachEdgeFact {
  const base = { edge: e.id, to: e.to, toKind: e.toKind, strength: e.strength, gates: e.gates };
  if (e.toKind === "claim") {
    const s = states.get(e.to);
    if (!s) return { ...base, status: "cannot-observe", reason: `${e.to} is not in G6's output` };
    return { ...base, status: claimObserved(s) ? "observed" : "not-observed", reason: e.awaitingReview };
  }
  const st = experienceStatus((e.toKind === "experience" ? exp : skills).get(e.to), e.to);
  return { ...base, ...st, reason: st.reason ?? e.awaitingReview };
}

// Plan 019, unit F5: a view page of the open page (curricula/open-pages.ts) reveals what the best of its map's curriculum
// pages reveals (in this order: in full, a separate page piece, in part, ...), named as the view page. Every other page
// is read exactly as before (`pageFactOf`).
const PAGE_FACT_RANK: readonly string[] = ["in-full", "separate-page-piece", "in-part-only", "instruction-cannot-reveal", "not-offered", "no-page", "cannot-show"];
function pageFact(record: ClaimMapRecord, byId: ReadonlyMap<string, ClaimMapRecord>, sim: ClaimMap["sim"], page: string | null): ReachPageFact {
  if (page === null || parseViewPage(page) === null) return pageFactOf(record, byId, sim, page);
  const rank = (f: ReachPageFact): number => PAGE_FACT_RANK.indexOf(f.reveals);
  const best = viewPagesOf(page)
    .map((p) => pageFactOf(record, byId, sim, p))
    .reduce((a, b) => (rank(b) < rank(a) ? b : a));
  return { ...best, page };
}

function pageFactOf(record: ClaimMapRecord, byId: ReadonlyMap<string, ClaimMapRecord>, sim: ClaimMap["sim"], page: string | null): ReachPageFact {
  let reveal = record.reveal;
  let via: string | null = null;
  if (reveal.kind === "see-counterpart") {
    via = reveal.counterpart;
    reveal = byId.get(reveal.counterpart)?.reveal ?? { kind: "cannot-show", reason: `counterpart ${reveal.counterpart} is not in the map` };
  }
  if (reveal.kind !== "conditions") return { page, reveals: "cannot-show", via, missing: [], inFullOn: [] };
  const inFullOn = reveal.availableOn.filter((a) => a.offers === "all").map((a) => a.page);
  if (page === null) return { page, reveals: "no-page", via, missing: [], inFullOn };
  const offer = reveal.availableOn.find((a) => a.page === page);
  if (!offer) return { page, reveals: "not-offered", via, missing: [], inFullOn };
  // Plan 015 015-F1 (f4): G3 records that the page's own instruction cannot meet the conditions.
  if (reveal.instructionCannotReveal.includes(page)) return { page, reveals: "instruction-cannot-reveal", via, missing: [], inFullOn };
  if (offer.offers === "all") return { page, reveals: "in-full", via, missing: [], inFullOn };
  const variesTime = reveal.vary.some((v) => v.id === "time-period");
  const onlyTime = offer.missing.length > 0 && offer.missing.every((m) => m.startsWith("time-period"));
  return { page, reveals: readingFlags(sim).fixedPerPage.includes("time-period") && variesTime && onlyTime ? "separate-page-piece" : "in-part-only", via, missing: offer.missing, inFullOn };
}

export function deriveClaimsWithinReach(
  map: ClaimMap,
  paths: ClaimPaths,
  // Plan 012 G16: G6's states, or the same with readings of open answers added (@hazbot/reporting, claim-reading.ts).
  states: ClaimEvidenceStates<ClaimStatedPiece>,
  experiences: ExperienceFacts,
  page: string | null,
): ClaimsWithinReach {
  if (paths.sim !== map.sim || states.sim !== map.sim || experiences.sim !== map.sim) {
    throw new Error(`deriveClaimsWithinReach: the map is of ${map.sim}, the paths of ${paths.sim}, the states of ${states.sim}, the experiences of ${experiences.sim}`);
  }
  const stateOf = new Map(states.claims.map((c) => [c.id, c]));
  const expOf = new Map(experiences.experiences.map((x) => [x.id, x]));
  const skillOf = new Map(experiences.skills.map((x) => [x.id, x]));
  const byId = new Map(map.claims.map((c) => [c.id, c]));

  const claims = map.claims.map((record): ClaimReachFacts => {
    const state = stateOf.get(record.id);
    if (!state) throw new Error(`deriveClaimsWithinReach: ${record.id} has no G6 state`);
    const evidence = {
      predicted: presence(state.predicted),
      produced: presence(state.produced),
      consulted: presence(state.consulted),
      stated: presence(state.stated),
    };
    const edges = paths.edges.filter((e) => e.from === record.id).map((e) => ({ e, f: edgeFact(e, stateOf, expOf, skillOf) }));
    const requires = edges.filter(({ e }) => e.gates && e.route === null).map(({ f }) => f);
    const notGating = edges.filter(({ e }) => !e.gates).map(({ f }) => f);
    const anyOf = paths.anyOf
      .filter((g) => g.from === record.id)
      .map((g): ReachGroupFact => {
        const routes = g.routes.map((route) => {
          const onRoute = edges.filter(({ e }) => e.gates && e.route?.group === g.id && e.route.route === route).map(({ f }) => f);
          return { route, edges: onRoute, complete: onRoute.every((f) => f.status === "observed") };
        });
        return { group: g.id, routes, completeRoutes: routes.filter((r) => r.complete).map((r) => r.route) };
      });
    const pageF = pageFact(record, byId, map.sim, page);

    const out: ReachOutReason[] = [];
    const evidencedBy = (["produced", "stated"] as const).filter((h) => evidence[h] === "pieces");
    if (evidencedBy.length > 0) out.push({ kind: "evidenced", headings: evidencedBy });
    for (const f of requires) if (f.status !== "observed") out.push({ kind: "requires", edge: f.edge, to: f.to, status: f.status });
    for (const g of anyOf) if (g.completeRoutes.length === 0) out.push({ kind: "any-of", group: g.group });
    if (pageF.reveals !== "in-full" && pageF.reveals !== "separate-page-piece") out.push({ kind: "page", reveals: pageF.reveals });

    return { id: record.id, inReach: out.length === 0, evidence, requires, anyOf, notGating, page: pageF, outOfReachBecause: out };
  });

  return { sim: map.sim, page, order: "claims-file", withinReach: claims.filter((c) => c.inReach).map((c) => c.id), claims };
}
