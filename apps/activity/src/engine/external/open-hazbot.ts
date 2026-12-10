// Plan 021, unit OX4 (docs/plans/2026-12-09-021-feat-open-exploration-plan.md, section 4, OX-D2, D5, D6, D7 and the
// owner's answers of 2026-12-09; docs/completion/021-OX4.md): what Hazbot reads on the open page's VIEW PAGES
// (`open:<map>`, curricula/open-pages.ts) about the student's agenda. Pure: no DOM, no clock, no model. Every reading
// here is for a view page only; on any other page each function says "nothing to add" and the callers keep their rules
// exactly (the activity pages are unchanged: tools/audit/paths-offline.audit.ts, the a1p7…a5p5 rows).
//
// The situations and the scheduler read the record through the open view (sims/flooding-model/open-view.ts): every
// entry of the host page `open` carries the view page of the map in view as its rung. The question, the student's
// claims and their attachments are the HOST's (a question set on the past map is the question on every map), so these
// readings restamp each view page's entries back to the host (`hostEntries`) and read them with OX3's and OX2's folds.
//
//  - RELEVANCE (OX-D5 (a)): OX3's `openRelevance` on the host, at a seq (OX2's question in force at that seq). A card
//    sorts first when its claim is relevant (or when nothing is: no question, or one naming nothing, falls back to
//    every claim of the map in view, plan section 4.3 item 4). `floodOpenClaimOrder`.
//  - THE COUNTERCLAIM POOL (OX-D7 (b), widened by the owner): on a view page, a counterable claim of the map
//    (flood-situations.ts floodCounterable, PW1's rule unchanged) is raised when
//      (i)  it is RELEVANT to the question in force (all are, when relevance is null), with PW1's rule that the student
//           has no stance on it; or
//      (ii) the student has already TESTED it (a stance on it citing evidence, any page; or a claim of their own,
//           attached now to the question or a sub-question, whose sentence starter FD1's matcher matches to it, "same"
//           or "opposite") and it is ASSOCIATED with the current question or claims. Plan 020, round 3, OX4-assoc (the
//           owner: "narrow 'associated' to claims sharing a cause, or counterparts of claims the student holds";
//           docs/completion/020-SM1.md): it is a claim of the current set or shares a CAUSE (a setting id of the
//           claim map's `causes`) with one (`claimsAssociated`); or it is the COUNTERPART (the claim map's
//           `see-counterpart` pair, either direction) of a claim the student HOLDS (`heldClaims`: their latest answer
//           to it is "agree", or FD1 matches it "same" to a claim of their own attached now). Was (OX4): also a shared
//           non-null outcome, or a counterpart of a claim of the current set. The current set is the relevant claims
//           (which already hold the claims of the student's own attached claims' variables, OX3's widening) plus the
//           claims FD1 matches to the student's own claims attached to the question in force. Such a claim is raised
//           whatever the student's stance on it (revisiting it is the point: "revisiting former claims can reinforce
//           understanding").
//    PW1's other rules are unchanged: once per student, one per (view-page) visit, never during a run, never before a
//    run's close, after the card's quiet gap.
//  - THE QUESTION POINT (OX-D2 (b)): at a run's start on a view page, when no question is in force on the host.
//  - THE HOST VISIT (OX-D6 (c)): a view page's entry that is a MAP SWITCH continues the host's visit
//    (`floodOpenMapSwitch`: in the view, a switch is a `rung` entry whose seq is the record's TimePeriodChanged; a load
//    of the page is a `rung` entry in the record itself).
import { FLOOD_CLAIM_MAP, type EvidenceEntry } from "@hazbot/contracts";
import { parseViewPage } from "../../curricula/open-pages";
import { questionBoundAt, questionInForceAt, questionKey } from "../../evidence/question";
import { heldStarters, matchStarter } from "./flood-fade";
import { openRelevance } from "./open-relevance";

// The host page of a view page, or null for any other page.
export const openHostOf = (page: string | null): string | null => (page === null ? null : (parseViewPage(page)?.host ?? null));

// The entries with every view page of `host` restamped as `host` (rung and enteredRung). A copy; the rest unchanged.
export function hostEntries(entries: readonly EvidenceEntry[], host: string): EvidenceEntry[] {
  return entries.map((e) => {
    if (openHostOf(e.rung ?? null) !== host) return e;
    return (e.kind === "rung" ? { ...e, rung: host, enteredRung: host } : { ...e, rung: host }) as EvidenceEntry;
  });
}

// OX3's relevance for the question in force on the view page's host at `seq` (default: after every entry); null on a
// page that is not a view page, and null when the question names nothing (the caller's fallback).
export function openRelevanceOn(entries: readonly EvidenceEntry[], page: string, seq: number = Infinity): string[] | null {
  const host = openHostOf(page);
  if (host === null) return null;
  return openRelevance(hostEntries(entries, host), host, seq);
}

// OX-D5 (a): a card's tier on a view page: 0 when its claim is relevant or relevance is null, 1 otherwise. `base` is
// the order on every other page (flood-situations.ts floodClaimOrder), used unchanged there.
export function floodOpenClaimOrder(relevance: (page: string) => readonly string[] | null, base: (claim: string, page: string) => number): (claim: string, page: string) => number {
  return (claim, page) => {
    if (openHostOf(page) === null) return base(claim, page);
    const rel = relevance(page);
    return rel === null || rel.includes(claim) ? 0 : 1;
  };
}

// ---- The counterclaim pool (OX-D7 (b), widened) --------------------------------------------------------------------

const claimRecord = (id: string) => FLOOD_CLAIM_MAP.claims.find((c) => c.id === id);
const counterpartOf = (id: string): string | null => {
  for (const c of FLOOD_CLAIM_MAP.claims) {
    if (c.reveal.kind !== "see-counterpart") continue;
    if (c.id === id) return c.reveal.counterpart;
    if (c.reveal.counterpart === id) return c.id;
  }
  return null;
};

// The claims the student holds attached now (to the question or any sub-question), by claim id (claim-<n>).
export function attachedNow(entries: readonly EvidenceEntry[]): Set<string> {
  const targets = new Map<string, Set<string>>();
  for (const e of entries) {
    if (e.kind !== "claim-attached" && e.kind !== "claim-detached") continue;
    const set = targets.get(e.claim) ?? targets.set(e.claim, new Set()).get(e.claim)!;
    if (e.kind === "claim-attached") set.add(e.target);
    else set.delete(e.target);
  }
  return new Set([...targets].filter(([, t]) => t.size > 0).map(([c]) => c));
}

// The claim-map claims FD1's matcher matches ("same" or "opposite") to the starters of the student's statements `claims`.
function matchedClaims(entries: readonly EvidenceEntry[], claims: ReadonlySet<string>): Set<string> {
  if (claims.size === 0) return new Set();
  const theirs = entries.filter((e) => e.kind === "thinking" && e.claim !== undefined && claims.has(e.claim));
  return new Set(heldStarters(theirs).flatMap((s) => matchStarter(s).map((m) => m.claim)));
}

// The claims the student has TESTED: a statement answer (agree or disagree) citing evidence, on any page; or a claim of
// their own attached now whose starter FD1 matches to it. Sorted.
export function testedClaims(entries: readonly EvidenceEntry[]): string[] {
  const out = new Set<string>();
  for (const e of entries) {
    if (e.kind !== "statement" || (e.response !== "agree" && e.response !== "disagree")) continue;
    const evidence = (e as { evidence?: readonly unknown[] }).evidence;
    if (Array.isArray(evidence) && evidence.length > 0) out.add(e.statementId);
  }
  for (const c of matchedClaims(entries, attachedNow(entries))) out.add(c);
  return [...out].sort();
}

// Whether claim `x` is associated with claim `y` of the current set in the claim map: the same claim, or a shared cause.
// Plan 020, round 3, OX4-assoc: was also a counterpart pair or a shared non-null outcome (almost every flood claim has
// the outcome `flood-area`, so that half made nearly every tested claim associated). Counterparts are now read against
// the claims the student holds (`heldClaims`), not the current set.
export function claimsAssociated(x: string, y: string): boolean {
  if (x === y) return true;
  const a = claimRecord(x);
  const b = claimRecord(y);
  if (a === undefined || b === undefined) return false;
  return a.causes.some((c) => b.causes.includes(c));
}

// Plan 020, round 3, OX4-assoc: the claims the student HOLDS: a claim whose latest statement answer (any page, citing
// evidence or not; a posing, response null, is not an answer) is "agree"; or a claim FD1's matcher matches "same" to a claim of their own attached now (to the
// question or any sub-question). Sorted. Not held: a claim they disagreed with (that is not holding its counterpart:
// the pairs are knowledge and misconception, and disagreeing with one is not stating the other) and an "opposite" match.
export function heldClaims(entries: readonly EvidenceEntry[]): string[] {
  const latest = new Map<string, string>();
  for (const e of entries) if (e.kind === "statement" && e.response !== null) latest.set(e.statementId, e.response);
  const out = new Set([...latest].filter(([, r]) => r === "agree").map(([c]) => c));
  const mine = attachedNow(entries);
  const theirs = entries.filter((e) => e.kind === "thinking" && e.claim !== undefined && mine.has(e.claim));
  for (const s of heldStarters(theirs)) for (const m of matchStarter(s)) if (m.kind === "same") out.add(m.claim);
  return [...out].sort();
}

export interface OpenProvePool {
  // The relevant claims at the moment (null: none named, so every counterable claim of the map is relevant).
  readonly relevant: readonly string[] | null;
  // The current set (relevant claims and the claims matched to the student's own claims on the question in force).
  readonly current: readonly string[];
  // The claims the student holds (heldClaims; plan 020, round 3, OX4-assoc).
  readonly held: readonly string[];
  // The tested claims associated with the current set (a member or a shared cause), or counterparts of a held claim.
  readonly revisit: readonly string[];
}

// The pool's reading on view page `page` at `seq` (the moment's entry); null on any other page.
export function openProvePool(entries: readonly EvidenceEntry[], page: string, seq: number): OpenProvePool | null {
  const host = openHostOf(page);
  if (host === null) return null;
  const before = hostEntries(entries.filter((e) => e.seq < seq), host);
  const relevant = openRelevance(before, host);
  // The student's own claims attached to the question in force now (OX2: the attachments since that question was set).
  // An attachment belongs to the question bound at its seq (OX2's questionBoundAt), compared by OX2's questionKey.
  const key = questionKey(questionInForceAt(before, host, seq));
  const onQuestion = new Set<string>();
  for (const e of before) {
    if ((e.kind !== "claim-attached" && e.kind !== "claim-detached") || e.target !== "question") continue;
    if (e.kind === "claim-detached") onQuestion.delete(e.claim);
    else if (key === null || questionKey(questionBoundAt(before, host, e.seq)) === key) onQuestion.add(e.claim);
  }
  const current = [...new Set([...(relevant ?? []), ...matchedClaims(before, onQuestion)])].sort();
  const held = heldClaims(before);
  const revisit = testedClaims(before).filter((x) => current.some((y) => claimsAssociated(x, y)) || held.some((h) => counterpartOf(h) === x));
  return { relevant, current, held, revisit };
}

// Whether counterclaim `x` may be raised on the view page under the pool, given whether the student has a stance on it:
// (i) relevant with no stance, or (ii) tested and associated (whatever the stance).
export function openProveAllows(pool: OpenProvePool, x: string, stanced: boolean): boolean {
  if (pool.revisit.includes(x)) return true;
  return !stanced && (pool.relevant === null || pool.relevant.includes(x));
}

// ---- The question point (OX-D2 (b)) and the host visit (OX-D6 (c)) ------------------------------------------------

// Whether no question is in force on the view page's host at `seq`; false on any other page.
export function openNoQuestionAt(entries: readonly EvidenceEntry[], page: string, seq: number): boolean {
  const host = openHostOf(page);
  if (host === null) return false;
  return questionInForceAt(hostEntries(entries, host), host, seq) === null;
}

// Whether a view entry is a MAP SWITCH (it continues the host page's visit): a `rung` entry of a view page whose seq is,
// in the record itself (`raw`), not a `rung` entry (the record's TimePeriodChanged, sims/flooding-model/open-view.ts).
export function floodOpenMapSwitch(raw: readonly EvidenceEntry[], e: EvidenceEntry): boolean {
  if (e.kind !== "rung" || openHostOf(e.rung ?? null) === null) return false;
  let lo = 0;
  let hi = raw.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const s = raw[mid]!.seq;
    if (s === e.seq) return raw[mid]!.kind !== "rung";
    if (s < e.seq) lo = mid + 1;
    else hi = mid - 1;
  }
  return false;
}
