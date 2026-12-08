// Plan 016, unit L8 (section 6b.3 L8; section 4.4): the Lab situations rows on the guided Lab pages (a2p5, a3p2), read
// from a Lab record. Pure: entries in, candidates out; no DOM, no clock, no timer. Nothing here writes words: a candidate
// carries ids, closed names and numbers only. PROPOSED (the Lab face's rows, curricula/geo-flood-678/situations.ts
// LAB_SITUATION_ROWS). Plan 019, unit G2d: mounted on the guided Lab pages with situations=1 (and drafts=1, the rows
// being PROPOSED) through engine/external/lab-situations-reader.ts and the common source
// engine/external/rows-situations.ts (docs/completion/019-G2d.md); until G2d no page ran them (016-L8.md).
//
// What each row raises, exactly (the record is the Lab's own: a guided Lab page's record, or a companion's frame view):
//  - R-lab-card (S7): at the `time-course` entry (`sim: "lab"`) that is a Lab seen-enough moment of its page (the Lab
//    facts' first read at which a rule of LAB_SEEN_ENOUGH_RULES holds on the page: sims/lab/facts/fold.ts), for the
//    moment's claim (ST-F-034 on a2p5, ST-F-035 on a3p2), when no answer (agree, disagree or wonder) to that claim's
//    statement is in the record before the moment's entry: pose:flood-card on the claim, checked by the moment check.
//  - R-lab-tour (L-affordance): at the student-event that completes a span (the Lab's lifecycle: Reset or a template
//    change, `ReloadedModel`) on a page, for each claim the page reveals in full (LAB_CLAIM_MAP `availableOn`, offers
//    all) with no seen-enough moment before that entry, for each affordance its path needs (LAB_CLAIM_AFFORDANCES) that
//    has a tour on the page and a use the record can show (`use.kind` "student-event"), and that the student has not
//    used on the page before that entry: tour:affordance on that affordance, the claim named being the first such claim
//    in the map's order. An affordance whose use cannot be observed (model-view) is never raised (it would be raised at
//    every close).
// Narrowing, as flood's rows: one candidate per row and claim (R-lab-card) or affordance (R-lab-tour) per page visit (a
// `rung` entry starts a visit).
import {
  LAB_AFFORDANCES,
  LAB_CLAIM_AFFORDANCES,
  LAB_CLAIM_MAP,
  LAB_CLAIM_PATHS,
  LAB_PICK_MOVES,
  type Action,
  type ClaimsSnapshot,
  type EvidenceEntry,
  type LabSeenEnoughMoment,
  type MenuPick,
} from "@hazbot/contracts";
import type { LabSituationRow, LabSituationRowId } from "../curricula/geo-flood-678/situations";
import { LAB_SITUATION_ROWS } from "../curricula/geo-flood-678/situations";
import { labLadderTargetId } from "../engine/ladder/lab-targets";
import { createLabRunTracker } from "../sims/lab/run-lifecycle";
import { deriveLabFacts } from "../sims/lab/facts/fold";
import { checkMomentPick, checkPick, type Carried, type PickCheck } from "./pick";
import { buildClaimsPart, buildMomentMenus } from "./snapshot-part";

export interface LabCandidate {
  readonly row: LabSituationRowId;
  readonly situation: LabSituationRow["situation"];
  readonly move: LabSituationRow["move"];
  readonly claim: string;
  readonly page: string;
  // The entry that raised it (a decision key would be "<row>:<triggerSeq>", as flood's).
  readonly triggerSeq: number;
  readonly at: number;
  readonly card: boolean;
  readonly check: "moment" | "reach";
  readonly moment: { readonly claim: string } | null;
  // R-lab-tour: the affordance whose tour it would play.
  readonly points: readonly string[];
}

// The claims a Lab page reveals in full, in the map's order.
export function labPageClaims(page: string): string[] {
  return LAB_CLAIM_MAP.claims.filter((c) => c.reveal.kind === "conditions" && c.reveal.availableOn.some((a) => a.page === page && a.offers === "all")).map((c) => c.id);
}

// The affordances R-lab-tour may raise for a claim on a page: needed by its path, with a tour on the page, and an
// observable use (a student-event), in the claim's order.
function tourableFor(claim: string, page: string): { readonly id: string; readonly event: string }[] {
  const needs = LAB_CLAIM_AFFORDANCES.find((c) => c.claim === claim)?.needs ?? [];
  return needs.flatMap((n) => {
    const a = LAB_AFFORDANCES.find((x) => x.id === n.affordance);
    if (a === undefined || a.tour === null || !a.pages.includes(page) || a.use.kind !== "student-event") return [];
    return [{ id: a.id, event: a.use.event }];
  });
}

export function deriveLabCandidates(entries: readonly EvidenceEntry[], rows: readonly LabSituationRow[] = LAB_SITUATION_ROWS): LabCandidate[] {
  const rowById = new Map(rows.map((r) => [r.id, r]));
  const cardRow = rowById.get("R-lab-card");
  const tourRow = rowById.get("R-lab-tour");
  // The moments of every page in the record (each moment is the FIRST read at which it holds, so the whole record's
  // moments are the prefix's at their own entry).
  const pages = [...new Set(entries.flatMap((e) => (e.rung !== null ? [e.rung] : [])))];
  const moments: { readonly m: LabSeenEnoughMoment; readonly page: string }[] = pages.flatMap((page) => deriveLabFacts(entries, page).moments.map((m) => ({ m, page })));

  const out: LabCandidate[] = [];
  const tracker = createLabRunTracker();
  let once = new Set<string>();
  const answered = new Set<string>();
  const used = new Set<string>(); // "<page>|<event>"

  const make = (row: LabSituationRow, claim: string, e: EvidenceEntry, page: string, extra: Partial<LabCandidate>): LabCandidate => ({
    row: row.id as LabSituationRowId,
    situation: row.situation,
    move: row.move,
    claim,
    page,
    triggerSeq: e.seq,
    at: e.at,
    card: row.card,
    check: row.check === "moment" ? "moment" : "reach",
    moment: null,
    points: [],
    ...extra,
  });
  const add = (key: string, c: LabCandidate) => {
    if (once.has(key)) return;
    once.add(key);
    out.push(c);
  };

  for (const e of entries) {
    if (e.kind === "rung") once = new Set();
    if (e.kind === "session") {
      tracker.observeSession?.(e.seq);
      continue;
    }
    // R-lab-card: the moment's read.
    if (cardRow !== undefined && e.kind === "time-course" && e.sim === "lab") {
      for (const { m, page } of moments) {
        if (m.courseSeq !== e.seq || answered.has(m.claim)) continue;
        add(`R-lab-card|${m.claim}`, make(cardRow, m.claim, e, page, { moment: { claim: m.claim } }));
      }
    }
    if (e.kind === "statement") {
      if (e.response !== null) answered.add(e.statementId);
      continue;
    }
    if (e.kind !== "student-event") continue;
    const t = tracker.observe(e.name, e.data, e.seq);
    const page = e.rung;
    if (page === null) continue;
    // R-lab-tour: a span completed on the page.
    if (tourRow !== undefined && t.kind === "completed") {
      const before = new Set(moments.filter((x) => x.m.courseSeq < e.seq && x.page === page).map((x) => x.m.claim));
      const raised = new Set<string>();
      for (const claim of labPageClaims(page)) {
        if (before.has(claim)) continue;
        for (const a of tourableFor(claim, page)) {
          if (used.has(`${page}|${a.event}`) || raised.has(a.id)) continue;
          raised.add(a.id);
          add(`R-lab-tour|${a.id}`, make(tourRow, claim, e, page, { points: [a.id] }));
        }
      }
    }
    if (e.actor === "student") used.add(`${page}|${e.name}`);
  }
  return out;
}

// ---- What a candidate is carried out as (a pick and its form), and the recorded-pick checks ("free" from plan 018 S1:
// claims/pick.ts checkPick and checkMomentPick) against a Lab claims part built with the Lab's moves (contracts
// LAB_PICK_MOVES) and the rule channel (the Lab face's claims.ruleMoves with `floodRules`).

export type LabProposal = { readonly pick: MenuPick; readonly intent: { readonly name: "rival" | "compare" | "notice"; readonly target: string; readonly rung: number } } | { readonly pick: MenuPick; readonly actions: readonly Action[] };

// The card's posing rung (flood's FLOOD_POSING_RUNG: the ask rung).
export const LAB_POSING_RUNG = 6;

// One line of a Lab affordance tour (contracts LAB_AFFORDANCES `tour`) as an action; `wait` lines are timing, not actions.
function tourActions(script: string): Action[] {
  const out: Action[] = [];
  for (const line of script.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const [verb, arg] = line.split(/\s+/);
    if (verb === "wait") continue;
    if ((verb === "lookAt" || verb === "pointAt") && arg?.startsWith("anchor:")) out.push({ type: verb, target: { kind: "anchor", id: arg.slice("anchor:".length) } } as Action);
    else if (verb === "pulse" && arg) out.push({ type: "pulse", anchor: arg } as Action);
    else if (verb === "clearPulse" || verb === "goHome") out.push({ type: verb } as Action);
    else throw new Error(`lab-situations: no action for the tour line "${line}"`);
  }
  return out;
}

export function labProposalOf(c: LabCandidate, opts: { readonly ladder?: boolean } = {}): LabProposal {
  if (c.move === "pose:flood-card") {
    const kind = LAB_CLAIM_MAP.claims.find((x) => x.id === c.claim)?.nodeKind;
    return { pick: { claim: c.claim, move: c.move }, intent: { name: kind === "misconception" ? "rival" : "compare", target: c.claim, rung: LAB_POSING_RUNG } };
  }
  const affordance = c.points[0]!;
  if (opts.ladder === true) {
    const t = labLadderTargetId(affordance);
    if (t !== null) return { pick: { claim: c.claim, move: `ladder:${t}` }, intent: { name: "notice", target: t, rung: 1 } };
  }
  const a = LAB_AFFORDANCES.find((x) => x.id === affordance);
  if (a === undefined || a.tour === null) throw new Error(`lab-situations: ${affordance} has no Lab tour`);
  return { pick: { claim: c.claim, move: c.move }, actions: tourActions(a.tour) };
}

const carriedOf = (p: LabProposal): Carried =>
  "intent" in p ? { form: "intent", target: p.intent.target } : { form: "actions", types: p.actions.map((a) => a.type), targets: p.actions.map((a) => ("target" in a ? a.target : a.type === "pulse" ? { kind: "anchor", id: a.anchor } : null)) };

// The Lab claims part a pick is held to, on `page`, over the record so far, with the picked claim's menu.
export function labClaimsPart(entries: readonly EvidenceEntry[], page: string, menusFor: readonly string[]): ClaimsSnapshot {
  return buildClaimsPart(entries, page, { map: LAB_CLAIM_MAP, paths: LAB_CLAIM_PATHS, moves: LAB_PICK_MOVES, floodRules: true, menusFor: menusFor.filter((id) => LAB_CLAIM_MAP.claims.some((c) => c.id === id)) });
}

// A candidate's pick checked as the page would check it at its trigger: the moment check for R-lab-card, checkPick for
// R-lab-tour, over the record up to and including the triggering entry, channel `rule`.
export function checkLabCandidate(entries: readonly EvidenceEntry[], c: LabCandidate, proposal: LabProposal = labProposalOf(c)): PickCheck {
  const upTo = entries.filter((e) => e.seq <= c.triggerSeq);
  const carried = carriedOf(proposal);
  if (c.check === "moment" && c.moment !== null) {
    const part = labClaimsPart(upTo, c.page, []);
    const menus = buildMomentMenus(upTo, c.page, [proposal.pick.claim], { map: LAB_CLAIM_MAP, paths: LAB_CLAIM_PATHS, moves: LAB_PICK_MOVES, floodRules: true });
    return checkMomentPick(part, proposal.pick, carried, c.moment, menus, LAB_PICK_MOVES, "rule");
  }
  return checkPick(labClaimsPart(upTo, c.page, [proposal.pick.claim]), proposal.pick, carried, LAB_PICK_MOVES, "rule");
}
