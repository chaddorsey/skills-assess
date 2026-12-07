// Plan 018, unit F4: the stance history per flood claim (design section 9,
// "stance history" and "rationale"; docs/plans/2026-12-05-018-feat-flood-engine-and-scaffolding-build-plan.md, F4).
// `deriveStances(entries, map)` lists, for each claim of the map, every answer
// to the claim's own statement (a claim's id is its statement's id) in record
// order: agree, disagree, wonder, or the opinion answer, each with its seq, its
// page, its posing, the form it came through, the runs it cited or its
// "no evidence" reason (unit I1), and its assistance stamp.
//  - revision: a later stance on the same claim names the one before it in
//    `revises` (design 9: "a later stance on the same claim is a revision").
//    What prompted it (the run of a `revisit-stance`) is unit I4's link; until
//    then nothing else is linked.
//  - rationale: every `rationale` entry (unit I1, TD3) whose `stanceSeq` is the
//    stance, as `{ seq, version }` in record order. The reply's words are never
//    copied (the snapshot carries no student-typed text). A skipped "Why?"
//    writes no entry, so it is simply an empty list (ruling S4: never negative).
// A stance on a rival statement is listed exactly like any other: no field
// marks a stance right, wrong or a misconception (design 9, "rival ideas
// shown ... recorded as the stance it is, with no label of error").
//
// Plan 018, unit I4 (docs/completion/018-I4.md; design section 5, "Bringing a
// claim back"): the link to what prompted a revision, `deriveRevisits(entries,
// map)`, and the rule it shares with the page, `revisitBasis(entries, claim,
// page, atSeq)`. A claim is brought back when the record holds a stance on it
// and, AFTER that stance, a seen-enough moment for it (unit F2) in a run on the
// page where it is posed again. The basis at a posing is:
//  - the earlier stance: the latest answer to the claim's statement (any
//    response, as `deriveStances` lists them) before the posing;
//  - the new run: the latest seen-enough moment for the claim on the posing's
//    page that became known after that stance and before the posing ("known":
//    its time-course entry, `courseSeq`, is in the record; a moment's read is
//    the end, pause or cut entry and its series follows it).
// The link joins the first answer to a posing that has a basis with the earlier
// stance: `{ claim, earlierSeq, seq, posedSeq, startedSeq, run, momentSeq,
// condition, how }`. Nothing in it judges the reply: no "changed its mind",
// no "matches the run"; agree after agree is linked exactly as disagree after
// agree is. The page (features/flood-statement.ts, `revisit`, behind
// `revisit=1`) poses a revisit only when this same basis holds and names the
// same run, so a revisit posing always yields a link. The record does not mark
// a posing as a revisit (no contract field was added): a plain posing of the
// same claim in the same situation is linked too, which reads as what it is, a
// later stance given after a later run met the claim. `run` is the run's number
// as the whole record knows it (null for a cut run, or one still open);
// `startedSeq` is the run's identity.
// Pure: no clock, no page.
import type { ClaimMap, EvidenceEntry, FloodSeenEnoughHow, FloodStance, NoEvidenceReason, SeenEnoughCondition, StatementAnsweredEntry, StatementPosedEntry, StatementResponse } from "@hazbot/contracts";
import { upgradeEntry } from "../evidence/upgrade";
// Plan 016, unit L6c (b): run numbers by kind (an `item` reference names a saved item, not a run of this simulation).
import { citedRunNumbers } from "../evidence/refs";
import { deriveLiveReads } from "../sims/flooding-model/facts/seen-enough";
import { deriveSeenEnoughMoments, type SeenEnoughMap } from "./seen-enough-moments";

const isAnswer = (e: EvidenceEntry): e is StatementAnsweredEntry => e.kind === "statement" && e.response !== null;

export interface ClaimStances {
  readonly id: string;
  readonly stances: readonly FloodStance[];
}

export function deriveStances(entries0: readonly EvidenceEntry[], map: Pick<ClaimMap, "claims">): ClaimStances[] {
  const entries = entries0.map(upgradeEntry);
  const rationales = new Map<number, { seq: number; version: number }[]>();
  for (const e of entries) {
    if (e.kind !== "rationale") continue;
    const list = rationales.get(e.stanceSeq) ?? [];
    list.push({ seq: e.seq, version: e.version });
    rationales.set(e.stanceSeq, list);
  }
  return map.claims.map((claim) => {
    const stances: FloodStance[] = [];
    let previous: number | null = null;
    for (const e of entries) {
      if (!isAnswer(e) || e.statementId !== claim.id) continue;
      const evidence = "evidence" in e ? e.evidence : [];
      stances.push({
        seq: e.seq,
        page: e.rung ?? "",
        posedSeq: e.posedSeq,
        response: e.response,
        form: "statement-card",
        citedRuns: citedRunNumbers(evidence),
        noEvidence: "noEvidence" in e ? e.noEvidence : null,
        assistance: e.assistance,
        supportSeq: e.supportSeq,
        revises: previous,
        rationales: [...(rationales.get(e.seq) ?? [])],
      });
      previous = e.seq;
    }
    return { id: claim.id, stances };
  });
}

// ---- Plan 018, unit I4: bringing a claim back -------------------------------------------

type Moment = ReturnType<typeof deriveSeenEnoughMoments>[number];

// Plan 019, unit F2: what a revisit reads of a seen-enough moment, whatever simulation's facts made it. Flood's moments
// (above) carry flood's condition and "how"; another simulation's carry its own (wildfire's, provisional, OD9:
// sims/wildfire-model/facts/seen-enough.ts). The rule below is the same for every simulation.
export interface RevisitMoment<C extends string = SeenEnoughCondition, H extends string = FloodSeenEnoughHow> {
  readonly claim: string;
  readonly page: string;
  readonly startedSeq: number;
  readonly run: number | null;
  readonly seq: number;
  readonly courseSeq: number;
  readonly condition: C;
  readonly how: H;
}

export interface RevisitBasis<C extends string = SeenEnoughCondition, H extends string = FloodSeenEnoughHow> {
  readonly claim: string;
  // The latest stance on the claim before the posing.
  readonly earlier: {
    readonly seq: number;
    readonly response: StatementResponse;
    readonly citedRuns: readonly number[];
    readonly noEvidence: NoEvidenceReason | null;
  };
  // The latest seen-enough moment for the claim on the page, known after the earlier stance.
  readonly moment: {
    readonly startedSeq: number;
    readonly run: number | null;
    readonly seq: number;
    readonly courseSeq: number;
    readonly condition: C;
    readonly how: H;
    readonly page: string;
  };
}

export interface RevisitLink<C extends string = SeenEnoughCondition, H extends string = FloodSeenEnoughHow> {
  readonly claim: string;
  // The earlier stance and the reply, a new stance (the literal linked pair).
  readonly earlierSeq: number;
  readonly seq: number;
  // The posing the reply answered.
  readonly posedSeq: number;
  // The new run: its start, its number (null if cut or open) and the moment that made it new.
  readonly startedSeq: number;
  readonly run: number | null;
  readonly momentSeq: number;
  readonly condition: C;
  readonly how: H;
}

const allMoments = (entries: readonly EvidenceEntry[], map: SeenEnoughMap): Moment[] => deriveSeenEnoughMoments(deriveLiveReads(entries, "").reads, map);

function basisOf<C extends string, H extends string>(entries: readonly EvidenceEntry[], moments: readonly RevisitMoment<C, H>[], claim: string, page: string, atSeq: number): RevisitBasis<C, H> | null {
  let earlier: StatementAnsweredEntry | null = null;
  for (const e of entries) if (e.seq < atSeq && isAnswer(e) && e.statementId === claim) earlier = e;
  if (earlier === null) return null;
  const after = earlier.seq;
  let moment: RevisitMoment<C, H> | null = null;
  for (const m of moments) if (m.claim === claim && m.page === page && m.courseSeq > after && m.courseSeq < atSeq && (moment === null || m.courseSeq >= moment.courseSeq)) moment = m;
  if (moment === null) return null;
  const evidence = "evidence" in earlier ? earlier.evidence : [];
  return {
    claim,
    earlier: {
      seq: earlier.seq,
      response: earlier.response,
      citedRuns: citedRunNumbers(evidence),
      noEvidence: "noEvidence" in earlier ? earlier.noEvidence : null,
    },
    moment: { startedSeq: moment.startedSeq, run: moment.run, seq: moment.seq, courseSeq: moment.courseSeq, condition: moment.condition, how: moment.how, page: moment.page },
  };
}

// The basis for bringing `claim` back on `page` at `atSeq` (default: now, after every entry), or null.
export function revisitBasis(entries0: readonly EvidenceEntry[], claim: string, page: string, map: SeenEnoughMap, atSeq = Number.POSITIVE_INFINITY): RevisitBasis | null {
  const entries = entries0.map(upgradeEntry);
  return basisOf(entries, allMoments(entries, map), claim, page, atSeq);
}

// Every linked pair in the record, in the order of the replies.
export function deriveRevisits(entries0: readonly EvidenceEntry[], map: SeenEnoughMap): RevisitLink[] {
  const entries = entries0.map(upgradeEntry);
  return linksOf(entries, new Set(map.claims.map((c) => c.id)), allMoments(entries, map));
}

// Plan 019, unit F2: the same two rules over moments a simulation's facts member made (`moments`, read from the same
// record), for a simulation whose seen-enough moments are not flood's (wildfire's, provisional: OD9).
export function revisitBasisFrom<C extends string, H extends string>(entries0: readonly EvidenceEntry[], moments: readonly RevisitMoment<C, H>[], claim: string, page: string, atSeq = Number.POSITIVE_INFINITY): RevisitBasis<C, H> | null {
  return basisOf(entries0.map(upgradeEntry), moments, claim, page, atSeq);
}

export function deriveRevisitsFrom<C extends string, H extends string>(entries0: readonly EvidenceEntry[], claims: Iterable<string>, moments: readonly RevisitMoment<C, H>[]): RevisitLink<C, H>[] {
  return linksOf(entries0.map(upgradeEntry), new Set(claims), moments);
}

function linksOf<C extends string, H extends string>(entries: readonly EvidenceEntry[], claims: ReadonlySet<string>, moments: readonly RevisitMoment<C, H>[]): RevisitLink<C, H>[] {
  const links: RevisitLink<C, H>[] = [];
  for (const e of entries) {
    if (!isAnswer(e) || !claims.has(e.statementId)) continue;
    // Only the first answer to a posing is its reply; a further answer to the same card revises it as any stance does.
    const first = entries.find((x) => isAnswer(x) && x.posedSeq === e.posedSeq);
    if (first?.seq !== e.seq) continue;
    const posing = entries.find((x): x is StatementPosedEntry => x.seq === e.posedSeq && x.kind === "statement" && x.response === null);
    if (posing === undefined) continue;
    const b = basisOf(entries, moments, e.statementId, posing.rung ?? "", posing.seq);
    if (b === null) continue;
    links.push({
      claim: e.statementId,
      earlierSeq: b.earlier.seq,
      seq: e.seq,
      posedSeq: posing.seq,
      startedSeq: b.moment.startedSeq,
      run: b.moment.run,
      momentSeq: b.moment.seq,
      condition: b.moment.condition,
      how: b.moment.how,
    });
  }
  return links;
}
