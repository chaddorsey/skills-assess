#!/usr/bin/env node
// Plan 015 unit E2: render the offline check's aggregates (analysis/e2-out/e2-aggregates.json, written by the gated
// harness apps/activity/src/sims/flooding-model/data-replay/e2-offline.test.ts) into the generated part of
// docs/analysis/flood-data/E2-offline-check.md. Aggregates only: counts of 1 to 4 print as "fewer than 5" (N), a
// header ending " (n)" is a count column, rows that partition a total withhold one more cell when exactly one is
// suppressed (partition). No id and no text is read or written.
//   node tools/flood-data/e2-render.mjs            # prints the tables to analysis/e2-out/tables.md only
//   node tools/flood-data/e2-render.mjs --report   # also splices them into the repository document
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { AN, N, table, partition, splice } from './c2-lib.mjs';

const a = JSON.parse(readFileSync(join(AN, 'e2-out/e2-aggregates.json'), 'utf8'));
const PAGES = ['a1p7', 'a2p1', 'a2p6', 'a3p4', 'a4p5', 'a4p7', 'a5p2', 'a5p4', 'a5p5'];
const VISITS = Object.values(a.visitsPerPage).reduce((s, x) => s + x, 0);
const STUDENTS = a.studentsWithEvents;
const pct = (k, n) => (!n ? '—' : k >= 1 && k <= 4 ? '—' : `${((100 * k) / n).toFixed(1)}%`);
const T = [];
const H = (s) => T.push(`\n### ${s}\n`);

H('E2.0 Coverage');
T.push(table(['what', 'count (n)', 'denominator'], [
  ['converted records read (B0)', N(a.records), `${N(a.records)} records; refusals ${N(a.refusals)}`],
  ['students with an event on a Flood Explorer page', N(STUDENTS), 'students with logs'],
  ['page visits to the nine Flood Explorer pages', N(VISITS), 'B0 visits'],
  ['settled answers (C1 episodes) in the merged codes', N(a.stanceCoverage.settledRows), 'all questions'],
  ['of which coded, substantive (stand-in stances)', N(a.stanceCoverage.settledCodedSubstantive), 'settled answers'],
  ['stances (claim x settled answer, claim not "not addressed")', N(a.stanceCoverage.stances), 'coded settled answers'],
  ['of which on fully coded questions', N(a.stanceCoverage.stancesFully), 'stances'],
  ['of which on partly coded questions (random samples)', N(a.stanceCoverage.stancesPartly), 'stances'],
  ['answers with a stance, saved during a Flood Explorer visit of the page', N(a.stanceCoverage.onPage), 'answers with a stance'],
  ['answers with a stance, saved elsewhere (another page, or no visit)', N(a.stanceCoverage.offPage), 'answers with a stance'],
]));
T.push('\n' + table(['page', 'visits (n)', 'students (n)'], PAGES.map((p) => [p, N(a.visitsPerPage[p] || 0), N(a.studentsPerPage[p] || 0)])));

H('E2.1 Triggers (the design\'s new triggers and the built ones), all pages');
const TRIG = ['page-entered', 'page-left', 'returned', 'run-started', 'run-ended', 'run-cut', 'run-cut, a condition met', 'paused-past-peak', 'seen-enough', 'stance-given'];
T.push(table(['trigger', 'fires (n)', 'visits with one (n)', 'share of visits', `students with one (n), of ${STUDENTS}`],
  TRIG.map((k) => { const r = a.triggers.all?.[k] || { fires: 0, visits: 0, students: 0 }; return [k, N(r.fires), N(r.visits), pct(r.visits, VISITS), N(r.students)]; })));
T.push(`\n"stance-given" here is the coded stand-in only (a coded settled answer on the page's own question saved during the visit); the live engine would fire it on card answers.`);
T.push('\nPer page (fires (n)):\n');
T.push(table(['trigger', ...PAGES.map((p) => `${p} (n)`)], ['run-started', 'run-ended', 'run-cut', 'paused-past-peak', 'seen-enough', 'stance-given', 'returned'].map((k) => [k, ...PAGES.map((p) => N(a.triggers[p]?.[k]?.fires || 0))])));
T.push('\nSeen-enough moments by how they were first met (fires (n)):\n');
T.push(table(['page', 'at a pause (n)', 'at a natural end (n)', 'at a cut (n)'], PAGES.map((p) => [p, ...partition(['pause', 'natural end', 'cut'].map((h) => a.seenHow[p]?.[h] || 0))])));

H('E2.2 Situations: how often each holds, per page visit and per student');
const SIT = [
  ['S8', 'claim stated, nothing behind it', 'coded stand-in'],
  ['S2', 'run ended or cut without the stance claim\'s evidence', 'coded stand-in + record'],
  ['S7', 'seen-enough moment, no stance on the claim', 'record (+ coded for "no stance")'],
  ['S9b', 'seen-enough moment for a claim with an earlier stance', 'coded stand-in + record'],
  ['S9', 'of S9b, the earlier stance disagrees with the run', 'coded stand-in + record'],
  ['S4', 'seen-enough moment with no attention signal (as proposed)', 'record'],
  ['S1', 'run cut before any condition', 'record'],
  ['S1 (left open, acted on at return)', 'page left with a run open not past the peak, student returned', 'record'],
  ['left a run open, not past the peak', '(fact; acted on only at a return)', 'record'],
  ['S3', 'several settings moved together, no one-factor pair', 'record (no move)'],
  ['S5', 'stance on the page with no run there yet', 'coded stand-in + record'],
  ['S6', 'single-factor stance after several moved together', 'coded stand-in + record'],
  ['P0 (no run yet, after a first act)', 'no run on the page yet at the student\'s first act', 'record'],
];
const flag = (v) => (v / VISITS < 0.05 ? 'under 5%' : v / VISITS > 0.6 ? 'over 60%' : '');
T.push(table(['situation', 'what', 'rests on', 'visits (n)', `share of ${VISITS} visits`, 'flag (design section 13: under 5% or over 60%)', `students (n), of ${STUDENTS}`, 'fires (n)'],
  SIT.map(([k, w, r]) => { const x = a.situations.all?.[k] || { fires: 0, visits: 0, students: 0 }; return [k, w, r, N(x.visits), pct(x.visits, VISITS), flag(x.visits), N(x.students), N(x.fires)]; })));
T.push('\nShare of each page\'s visits in which the situation holds:\n');
T.push(table(['situation', ...PAGES], SIT.map(([k]) => [k, ...PAGES.map((p) => pct(a.situations[p]?.[k]?.visits || 0, a.visitsPerPage[p]))])));
T.push(`\nS4 as proposed against S4 refined (the claim's display already showing counts as attention; the graph tab is open on load): proposed ${N(a.s4Variant.proposed.visits)} visits (${pct(a.s4Variant.proposed.visits, VISITS)}), ${N(a.s4Variant.proposed.fires)} moments; refined ${N(a.s4Variant.refined.visits)} visits (${pct(a.s4Variant.refined.visits, VISITS)}), ${N(a.s4Variant.refined.fires)} moments.`);
T.push(`\nPer student, all situations S1 to S9 summed: median ${a.perStudent.situations.median}, quartiles ${a.perStudent.situations.q1} to ${a.perStudent.situations.q3}, over ${N(a.perStudent.situations.n)} students.`);

H('E2.3 Moves against the budget (two engine moves a visit, one card, none while a run is in progress, 20 s of quiet)');
const KINDS = ['revisit-S9b', 'pose-card-S7', 'suggest-S2', 'point-display-S4', 'point-slider-S1', 'offer-first-run-P0'];
const REASONS = ['delivered', 'suppressed: budget (two moves already this visit)', 'suppressed: budget (one card already this visit)', 'suppressed: a run in progress until the student left', 'suppressed: no quiet moment before the student left', 'suppressed: student did it unaided first (a run started)', 'suppressed: student did it unaided first (looked)'];
const short = (r) => r.replace('suppressed: ', '').replace('budget (two moves already this visit)', 'two moves already').replace('budget (one card already this visit)', 'one card already').replace('student did it unaided first ', 'did it unaided ');
T.push(table(['move (situation)', 'candidates (n)', ...REASONS.map((r) => `${short(r)} (n)`), 'delivered with priority order (n)'],
  KINDS.map((k) => { const c = a.candidates[k] || {}; return [k, N(c.candidates || 0), ...partition(REASONS.map((r) => c[r] || 0)), N(a.priorityDelivered[k]?.delivered || 0)]; })));
T.push(`\nCards delivered while a run was in progress: ${a.cardsDuringRun} (the scheduler holds a card until the run pauses or ends, so zero by construction; the cost shows as "a run in progress until the student left").`);
const hist = (d) => ['0', '1', '2'].map((k) => N(d.hist[k] || 0));
T.push('\nEngine moves delivered per visit (first come, first served):\n');
T.push(table(['page', 'visits (n)', 'none (n)', 'one (n)', 'two (n)', 'moves delivered (n)'], [...PAGES.map((p) => { const d = a.deliveredPerVisitByPage[p]; return [p, N(d.n), ...hist(d), N(d.sum)]; }), ['all', N(a.deliveredPerVisit.n), ...hist(a.deliveredPerVisit), N(a.deliveredPerVisit.sum)]]));
T.push(`\nCandidates per visit before the budget: median ${a.candidatesPerVisit.median}, quartiles ${a.candidatesPerVisit.q1} to ${a.candidatesPerVisit.q3}, ${N(a.candidatesPerVisit.sum)} in all. Per student, moves delivered: median ${a.perStudent.delivered.median}, quartiles ${a.perStudent.delivered.q1} to ${a.perStudent.delivered.q3}.`);

H('E2.4 Plan 014\'s chooser on the delivered moves (the claims menu: within reach, on the menu, usable now)');
const bucket = (r) => r === 'accepted' ? 'accepted' : r === 'new-move-claim-in-reach' ? 'new move (not on the menu), claim within reach' : r.startsWith('not-now') ? 'on the menu, not usable now (statement not on the page)' : /evidenced/.test(r) ? 'refused: claim already evidenced (reach excludes it)' : /page/.test(r) && !/requires|any-of/.test(r) ? 'refused: page cannot reveal the claim' : 'refused: a gating prerequisite unmet';
const BUCKETS = ['accepted', 'new move (not on the menu), claim within reach', 'on the menu, not usable now (statement not on the page)', 'refused: claim already evidenced (reach excludes it)', 'refused: a gating prerequisite unmet', 'refused: page cannot reveal the claim'];
for (const L of ['L1', 'L3']) {
  T.push(`\nReaders ${L === 'L1' ? 'as built (L1: natural ends only)' : 'with seen-enough cuts (L3, B1)'}:\n`);
  T.push(table(['move', 'menu move', 'delivered (n)', ...BUCKETS.map((b) => `${b} (n)`)], KINDS.map((k) => {
    const r = a.chooser[L]?.[k] || {}; const b = {}; let n = 0;
    for (const [x, c] of Object.entries(r)) { b[bucket(x)] = (b[bucket(x)] || 0) + c; n += c; }
    return [k, { 'pose-card-S7': 'pose:flood-card', 'point-display-S4': 'attend:hazbot', 'point-slider-S1': 'attend:hazbot' }[k] || 'none yet', N(n), ...partition(BUCKETS.map((x) => b[x] || 0))];
  })));
}

H('E2.5 What the delivered moves are about');
const KIND_ORDER = ['effect', 'condition', 'interaction', 'mechanism', 'whole', 'no claim named'];
T.push(table(['move', ...KIND_ORDER.map((k) => `${k} (n)`)], KINDS.map((k) => [k, ...KIND_ORDER.map((x) => N(a.deliveredByKindClaimKind[k]?.[x] || 0))])));
T.push('\nPath position of the claim when the move was delivered:\n');
T.push(table(['move', 'P0 (n)', 'P1 (n)', 'P2 (n)', 'P3 (n)', 'P4 (n)', 'P5 (n)', 'P6 (n)', 'no claim named (n)'], KINDS.map((k) => [k, ...['P0', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'no claim named'].map((x) => N(a.deliveredByKindPosition[k]?.[x] || 0))])));
const claims = [...new Set(Object.values(a.deliveredByClaim).flatMap((o) => Object.keys(o)))].sort();
T.push('\nPer claim:\n');
T.push(table(['claim', 'kind', ...KINDS.filter((k) => a.deliveredByClaim[k]).map((k) => `${k} (n)`)], claims.map((c) => [c, a.claimKinds[c] || '', ...KINDS.filter((k) => a.deliveredByClaim[k]).map((k) => N(a.deliveredByClaim[k][c] || 0))])));

H('E2.6 The interface\'s "Why?" prompt (answer e2) and evidence request (answer e1), from the coded stand-in stances');
const W = (c) => a.why[`answers|${c}`] || {};
T.push(table(['coding of the question', 'answers with a stance: "Why?" asked (n)', 'answer already gives a reason (n)', 'share already giving a reason', 'saved during a Flood Explorer visit (n)'],
  ['fully', 'partly'].map((c) => [c, N(W(c).answers || 0), N(W(c).alreadyGivesAReason || 0), pct(W(c).alreadyGivesAReason || 0, W(c).answers || 0), N(W(c).onSimulationPage || 0)])));
T.push(`\n"Why?" per student (all coded questions): median ${a.perStudent.why.median}, quartiles ${a.perStudent.why.q1} to ${a.perStudent.why.q3}; fully coded questions only: median ${a.perStudent.whyFully.median}, quartiles ${a.perStudent.whyFully.q1} to ${a.perStudent.whyFully.q3}. Plus one at the opening per student (not in the data) and one per delivered revisit.`);
const KINDS2 = ['effect', 'condition', 'interaction', 'mechanism', 'whole', 'no kind (an about statement)'];
T.push('\nStances the "Why?" would follow, by claim kind and by the stance taken:\n');
T.push(table(['coding', ...KINDS2.map((k) => `${k} (n)`), 'asserted (n)', 'denied (n)', 'hedged (n)'], ['fully', 'partly'].map((c) => [c, ...KINDS2.map((k) => N(a.why[`byKind|${c}`]?.[k] || 0)), ...['asserted', 'denied', 'hedged'].map((s) => N(a.why[`byStance|${c}`]?.[s] || 0))])));
T.push('\nPath position of the claim on its page when the stance was taken:\n');
const POS2 = ['P0', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'no page that can reveal it'];
T.push(table(['coding', ...POS2.map((p) => `${p} (n)`)], ['fully', 'partly'].map((c) => [c, ...POS2.map((p) => N(a.why[`byPosition|${c}`]?.[p] || 0))])));
T.push('\nThe evidence request (after an agree or disagree):\n');
const E = (c) => a.evidence[c] || {};
T.push(table(['coding', 'asked (n)', 'about a claim no Flood Explorer run can show (n)', 'claim exposed before the stance (n)', 'of which the answer reports an observation (n)', 'nothing behind it (n)'],
  ['fully', 'partly'].map((c) => [c, N(E(c).asked || 0), ...partition([E(c).claimNoRunHereCanShow || 0, E(c).exposedBefore || 0, E(c).nothingBehindIt || 0]).slice(0, 2), N(E(c).exposedBeforeAndReportsObservation || 0), partition([E(c).claimNoRunHereCanShow || 0, E(c).exposedBefore || 0, E(c).nothingBehindIt || 0])[2]])));
T.push('\nWhere "nothing behind it" stances stood on the claim\'s path (the run the request\'s "I haven\'t seen it yet" would lead to):\n');
T.push(table(['coding', 'P0 (n)', 'P1 (n)', 'P2 (n)', 'P3 (n)'], ['fully', 'partly'].map((c) => [c, ...partition(['P0', 'P1', 'P2', 'P3'].map((p) => a.evidence[`nothingBehindIt|position|${c}`]?.[p] || 0))])));
T.push('\nEvidence requests by claim kind:\n');
T.push(table(['coding', ...KINDS2.map((k) => `${k} (n)`)], ['fully', 'partly'].map((c) => [c, ...KINDS2.map((k) => N(a.evidence[`byKind|${c}`]?.[k] || 0))])));

H('E2.7 Path positions at page exit (end of the student\'s last visit to the page), per claim the page can reveal');
const POS = ['P0', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6'];
const rows = [];
for (const p of PAGES) for (const c of a.pageClaims[p] || []) {
  const d = a.positionsAtExit[p]?.[c] || {}; const n = POS.reduce((s, x) => s + (d[x] || 0), 0);
  rows.push([p, c, a.claimKinds[c] || '', N(n), ...partition(POS.map((x) => d[x] || 0)), N(a.statedNothing[p]?.[c] || 0)]);
}
T.push(table(['page', 'claim', 'kind', 'students (n)', ...POS.map((x) => `${x} (n)`), 'stated with nothing behind it on this page\'s questions (n)'], rows));
T.push('\nPaths by claim kind (per student: the best position reached on any page for any claim of that kind; "followed" = reached the evidence, P4 or above):\n');
const KP = ['followed (best P6)', 'followed (best P5)', 'followed (best P4)', 'left at P3', 'left at P2', 'left at P1', 'left at P0'];
T.push(table(['kind', 'students (n)', ...KP.map((x) => `${x} (n)`)], ['effect', 'condition', 'interaction', 'mechanism', 'whole'].map((k) => { const d = a.kindPaths[k] || {}; return [k, N(KP.reduce((s, x) => s + (d[x] || 0), 0)), ...partition(KP.map((x) => d[x] || 0))]; })));

const body = T.join('\n') + '\n';
writeFileSync(join(AN, 'e2-out/tables.md'), body);
const spliced = splice('docs/analysis/flood-data/E2-offline-check.md', body);
console.log(`e2-render: tables -> ${join(AN, 'e2-out/tables.md')}${spliced ? '; spliced into docs/analysis/flood-data/E2-offline-check.md' : ''}`);
