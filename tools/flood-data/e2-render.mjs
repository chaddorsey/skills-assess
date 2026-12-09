#!/usr/bin/env node
// Plan 015 unit E2: render the offline check's aggregates (analysis/e2-out/e2-aggregates.json, written by the gated
// harness apps/activity/src/sims/flooding-model/data-replay/e2-offline.test.ts) into the generated part of
// docs/analysis/flood-data/E2-offline-check.md. Aggregates only: counts of 1 to 4 print as "fewer than 5" (N), a
// header ending " (n)" is a count column, rows that partition a total withhold one more cell when exactly one is
// suppressed (partition). No id and no text is read or written.
//   node tools/flood-data/e2-render.mjs            # prints the tables to analysis/e2-out/tables.md only
//   node tools/flood-data/e2-render.mjs --report   # also splices them into the repository document
// Plan 018 unit H1 (the fixes as switches; the harness writes analysis/e3-out/<fixes>/ when HAZBOT_E2_FIXES is set):
//   --dir <dir>       read <dir>/e2-aggregates.json and write <dir>/tables.md (relative to analysis/; default e2-out)
//   --only <a>-<b>    only tables E2.<a> to E2.<b>
//   --checks <dir>    put the per-fix regression checks (plan 018's fixes table) over <dir>/<fixes>/ first
//   --doc <path>      with --report, splice into this repository document instead of E2-offline-check.md
// Without these options the output is E2's, byte for byte.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { AN, N, table, partition, splice } from './c2-lib.mjs';

const opt = (k) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : null; };
const DIR = opt('--dir') ?? 'e2-out';
const ONLY = opt('--only') ? opt('--only').split('-').map(Number) : null;
const CHECKS = opt('--checks');
const DOC = opt('--doc') ?? 'docs/analysis/flood-data/E2-offline-check.md';
const a = JSON.parse(readFileSync(join(AN, DIR, 'e2-aggregates.json'), 'utf8'));
const PAGES = ['a1p7', 'a2p1', 'a2p6', 'a3p4', 'a4p5', 'a4p7', 'a5p2', 'a5p4', 'a5p5'];
const VISITS = Object.values(a.visitsPerPage).reduce((s, x) => s + x, 0);
const STUDENTS = a.studentsWithEvents;
const pct = (k, n) => (!n ? '—' : k >= 1 && k <= 4 ? '—' : `${((100 * k) / n).toFixed(1)}%`);
const SECTIONS = [];
let T = [];
const H = (s) => { T = [`\n### ${s}\n`]; SECTIONS.push({ n: Number(/^E2\.(\d)/.exec(s)[1]), lines: T }); };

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
// H1, M6: a card held by a run at leave and offered at the next entry (a column only when it occurs).
if (KINDS.some((k) => a.candidates[k]?.['suppressed: held: offered at the next entry'])) REASONS.splice(4, 0, 'suppressed: held: offered at the next entry');
// Plan 020, unit PA1: D4 per run (flood's default) adds the per-run reasons (columns only when they occur).
for (const [i, r] of [[3, 'suppressed: budget (one card already this run)'], [3, 'suppressed: budget (two moves already this run)']]) if (KINDS.some((k) => a.candidates[k]?.[r])) REASONS.splice(i, 0, r);
const short = (r) => r.replace('suppressed: ', '').replace('budget (two moves already this visit)', 'two moves already').replace('budget (one card already this visit)', 'one card already').replace('budget (two moves already this run)', 'two moves already this run').replace('budget (one card already this run)', 'one card already this run').replace('student did it unaided first ', 'did it unaided ');
T.push(table(['move (situation)', 'candidates (n)', ...REASONS.map((r) => `${short(r)} (n)`), 'delivered with priority order (n)'],
  KINDS.map((k) => { const c = a.candidates[k] || {}; return [k, N(c.candidates || 0), ...partition(REASONS.map((r) => c[r] || 0)), N(a.priorityDelivered[k]?.delivered || 0)]; })));
T.push(`\nCards delivered while a run was in progress: ${a.cardsDuringRun} (the scheduler holds a card until the run pauses or ends, so zero by construction; the cost shows as "a run in progress until the student left").`);
const hist = (d) => ['0', '1', '2'].map((k) => N(d.hist[k] || 0));
T.push('\nEngine moves delivered per visit (first come, first served):\n');
T.push(table(['page', 'visits (n)', 'none (n)', 'one (n)', 'two (n)', 'moves delivered (n)'], [...PAGES.map((p) => { const d = a.deliveredPerVisitByPage[p]; return [p, N(d.n), ...hist(d), N(d.sum)]; }), ['all', N(a.deliveredPerVisit.n), ...hist(a.deliveredPerVisit), N(a.deliveredPerVisit.sum)]]));
T.push(`\nCandidates per visit before the budget: median ${a.candidatesPerVisit.median}, quartiles ${a.candidatesPerVisit.q1} to ${a.candidatesPerVisit.q3}, ${N(a.candidatesPerVisit.sum)} in all. Per student, moves delivered: median ${a.perStudent.delivered.median}, quartiles ${a.perStudent.delivered.q1} to ${a.perStudent.delivered.q3}.`);

H('E2.4 Plan 014\'s chooser on the delivered moves (the claims menu: within reach, on the menu, usable now)');
const bucket = (r) => r === 'accepted' ? 'accepted' : r === 'new-move-claim-in-reach' ? 'new move (not on the menu), claim within reach' : r === 'new-move-at-moment' ? 'new move (not on the menu), moment check passed' : r === 'not-on-menu' ? 'refused: not on the claim\'s menu' : r.startsWith('not-now') ? 'on the menu, not usable now (statement not on the page)' : /evidenced/.test(r) ? 'refused: claim already evidenced (reach excludes it)' : /page/.test(r) && !/requires|any-of/.test(r) ? 'refused: page cannot reveal the claim' : 'refused: a gating prerequisite unmet';
const BUCKETS = ['accepted', 'new move (not on the menu), claim within reach', 'on the menu, not usable now (statement not on the page)', 'refused: claim already evidenced (reach excludes it)', 'refused: a gating prerequisite unmet', 'refused: page cannot reveal the claim'];
// H1, M1: the moment check's results (columns only when they occur).
const used = (x) => ['L1', 'L3'].some((L) => Object.values(a.chooser[L] || {}).some((r) => Object.keys(r).some((k) => bucket(k) === x)));
for (const x of ['new move (not on the menu), moment check passed', 'refused: not on the claim\'s menu']) if (used(x)) BUCKETS.splice(2, 0, x);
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
T.push(`\n"Why?" per student (all coded questions): median ${a.perStudent.why.median}, quartiles ${a.perStudent.why.q1} to ${a.perStudent.why.q3}; fully coded questions only: median ${a.perStudent.whyFully.median}, quartiles ${a.perStudent.whyFully.q1} to ${a.perStudent.whyFully.q3}. ${a.fixes ? 'No "Why?" at the opening (the owner\'s D16); plus one per delivered revisit.' : 'Plus one at the opening per student (not in the data) and one per delivered revisit.'}`);
const KINDS2 = ['effect', 'condition', 'interaction', 'mechanism', 'whole', 'no kind (an about statement)'];
T.push('\nStances the "Why?" would follow, by claim kind and by the stance taken:\n');
T.push(table(['coding', ...KINDS2.map((k) => `${k} (n)`), 'asserted (n)', 'denied (n)', 'hedged (n)'], ['fully', 'partly'].map((c) => [c, ...KINDS2.map((k) => N(a.why[`byKind|${c}`]?.[k] || 0)), ...['asserted', 'denied', 'hedged'].map((s) => N(a.why[`byStance|${c}`]?.[s] || 0))])));
T.push('\nPath position of the claim on its page when the stance was taken:\n');
const POS2 = ['P0', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'no page that can reveal it'];
T.push(table(['coding', ...POS2.map((p) => `${p} (n)`)], ['fully', 'partly'].map((c) => [c, ...POS2.map((p) => N(a.why[`byPosition|${c}`]?.[p] || 0))])));
T.push('\nThe evidence request (after an agree or disagree):\n');
const E = (c) => a.evidence[c] || {};
if (a.h1) T.push(`\nOf the requests "about a claim no Flood Explorer run can show", about ST-F-034 (which a run can show by the water-table line, the owner's A2b ruling (2)): fully ${N(a.h1.noRunCanShowByClaim?.fully?.['ST-F-034'] || 0)} of ${N(a.evidence.fully?.claimNoRunHereCanShow || 0)}; partly ${N(a.h1.noRunCanShowByClaim?.partly?.['ST-F-034'] || 0)} of ${N(a.evidence.partly?.claimNoRunHereCanShow || 0)}.\n`);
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

// ---- H1: the regression check of each fix (plan 018, the fixes table's "Regression check" column), measured.
// --checks label=dir,label=dir,... : sets of e3-out runs (relative to analysis/), the first judged against the plan's
// cells, the last the current HEAD; --anchors label=sha1,... : the no-fix sha1 expected for each set. A movement table
// lists every cell that differs between consecutive sets (orchestrator's addition to amendment 2026-12-05, H1).
const CH = [];
const SETS = CHECKS ? CHECKS.split(',').map((x) => x.split('=')) : [];
const ANCHORS = Object.fromEntries((opt('--anchors') || '').split(',').filter(Boolean).map((x) => x.split('=')));
const loadSet = (dir) => (d) => { const f = join(AN, dir, d, 'e2-aggregates.json'); return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null; };
const KK = ['revisit-S9b', 'pose-card-S7', 'suggest-S2', 'point-display-S4', 'point-slider-S1', 'offer-first-run-P0'];
const held = (a) => ['revisit-S9b', 'pose-card-S7', 'suggest-S2'].reduce((t, k) => t + (a.candidates[k]?.['suppressed: a run in progress until the student left'] || 0), 0);
function checkRows(dir, anchor) {
  const L = loadSet(dir);
  const rows = [];
  const row = (fix, what, expected, measured, met) => rows.push([fix, what, expected, measured, met === 'superseded' ? 'superseded (amendment 2026-12-05)' : met === 'recorded' ? 'recorded' : met === null ? 'not run' : met ? 'met' : '**not met**']);
  const f0 = join(AN, dir, 'none', 'e2-aggregates.json');
  const s0 = existsSync(f0) ? createHash('sha1').update(readFileSync(f0)).digest('hex') : null;
  row('none', 'sha1 of e2-aggregates.json', anchor ?? '—', s0 ?? '—', s0 === null ? null : anchor ? s0 === anchor : 'recorded');
  const ev = (x, L2, k) => Object.entries(x.chooser[L2]?.[k] || {}).filter(([r]) => /evidenced/.test(r)).reduce((t, [, c]) => t + c, 0);
  const inBucket = (x, L2, k, b) => Object.entries(x.chooser[L2]?.[k] || {}).filter(([r]) => bucket(r) === b).reduce((t, [, c]) => t + c, 0);
  let x = L('M1');
  if (x) {
    for (const L2 of ['L1', 'L3']) for (const k of ['revisit-S9b', 'pose-card-S7', 'point-display-S4']) row('M1', `${L2} ${k}: refused, claim already evidenced`, '0', N(ev(x, L2, k)), ev(x, L2, k) === 0);
    const acc = inBucket(x, 'L3', 'point-display-S4', 'accepted');
    // Printed as a comparison only: the exact count beside E2.4's delivered count would reveal a count under 5.
    row('M1', 'L3 point-display-S4: accepted', 'greater than 0', acc > 0 ? 'greater than 0' : N(acc), acc > 0);
  }
  x = L('M2');
  const exp2 = { 'revisit-S9b': 348, 'pose-card-S7': 188, 'suggest-S2': 532, 'point-display-S4': 416, 'point-slider-S1': 115, 'offer-first-run-P0': 433 };
  if (x) for (const [k, e] of Object.entries(exp2)) { const m = x.candidates[k]?.delivered || 0; row('M2', `${k}: delivered`, String(e), N(m), m === e && (x.priorityDelivered[k]?.delivered || 0) === e); }
  x = L('M3');
  if (x) {
    // Amendment 2026-12-05 (H1), by the orchestrator: ST-F-034 keeps the request (the owner's A2b ruling (2)); the
    // check is the residual excluding ST-F-034. The first cells (2,539 / 1,088 / 0) are kept as superseded rows.
    for (const [c, e] of [['fully', 2739], ['partly', 1106]]) { const m = x.evidence[c]?.asked || 0; row('M3', `evidence request asked (${c})`, String(e), N(m), m === e); }
    for (const [c, e] of [['fully', 2539], ['partly', 1088]]) row('M3 (superseded)', `evidence request asked (${c}): the harness's reading, not the product's`, String(e), N(x.evidence[c]?.asked || 0), 'superseded');
    for (const c of ['fully', 'partly']) {
      const m = x.evidence[c]?.claimNoRunHereCanShow || 0; const f34 = x.h1?.noRunCanShowByClaim?.[c]?.['ST-F-034'] || 0;
      row('M3 (superseded)', `asked about a claim no Flood Explorer run can show (${c}), all claims`, '0', N(m), 'superseded');
      row('M3', `asked about a claim no Flood Explorer run can show (${c}), excluding ST-F-034 (ST-F-034 in brackets)`, '0', `${N(m - f34)} [${N(f34)}]`, m - f34 === 0);
    }
    for (const [c, e] of [['fully', 3073], ['partly', 1536]]) { const m = x.why[`answers|${c}`]?.answers || 0; row('M3', `"Why?" answers with a stance (${c})`, String(e), N(m), m === e); }
  }
  x = L('M4');
  if (x) {
    for (const k of ['candidatesS7', 'candidatesS4', 'deliveredS7', 'deliveredS4']) { const m = x.h1.pairBothAtOneMoment[k]; row('M4', `visits with ${k.replace('candidates', 'candidate ').replace('delivered', 'delivered ')} moves for both members of a pair at one moment`, '0', N(m), m === 0); }
    const m = x.candidates['pose-card-S7']?.candidates || 0;
    row('M4', 'pose-card-S7 candidates', 'fewer than 1170', N(m), m < 1170);
  }
  x = L('M5');
  if (x) { const r = x.situations.all?.S4 || {}; row('M5', 'S4 visits', '307', N(r.visits || 0), r.visits === 307); row('M5', 'S4 moments (fires)', '833', N(r.fires || 0), r.fires === 833); }
  x = L('M6');
  if (x) {
    const m = held(x);
    row('M6', 'cards held by a run in progress until the student left (three card rows)', 'fewer than 456', N(m), m < 456);
    row('M6', 'cards delivered while a run was running (not paused)', '0', N(x.cardsDuringRun), x.cardsDuringRun === 0);
  }
  x = L('M7');
  if (x) {
    for (const s2 of ['S9', 'S6']) { const m = x.h1.deliveredBySituation[s2] || 0; row('M7', `delivered moves naming ${s2} as their situation`, '0', N(m), m === 0); }
    for (const [s2, e] of [['S9', 30], ['S6', 102]]) { const m = x.situations.all?.[s2]?.fires || 0; row('M7', `${s2} fact (fires)`, String(e), N(m), m === e); }
    const m = x.candidates['revisit-S9b']?.candidates || 0;
    row('M7', 'revisit-S9b candidates', '504', N(m), m === 504);
  }
  x = L('M8');
  if (x) { const m = x.candidates['offer-first-run-P0']?.delivered || 0; row('M8', 'offer-first-run-P0 delivered', '503', N(m), m === 503); }
  x = L('M9');
  if (x) {
    for (const L2 of ['L1', 'L3']) { const m = inBucket(x, L2, 'suggest-S2', 'refused: page cannot reveal the claim'); row('M9', `${L2} suggest-S2: refused, page cannot reveal the claim`, '0', N(m), m === 0); }
    // Amendment 2026-12-05: M9 = narrowing + reach's page test. Candidate components, per visit, distinct claims.
    const e0 = L('none')?.candidates['suggest-S2']?.candidates; const nw = L('M9-narrow');
    const s2 = x.h1.s2; const pt = Object.values(s2.pageTestOut).reduce((a2, b) => a2 + b, 0); const m = x.candidates['suggest-S2']?.candidates || 0;
    const want = e0 - s2.narrowRemoved + s2.narrowAdded - pt;
    if (e0 !== undefined) row('M9', 'suggest-S2 candidates = no-fix candidates − removed by the narrowing + added by the narrowing − removed by the page test', `${e0} − ${s2.narrowRemoved} + ${s2.narrowAdded} − ${pt} = ${want}`, N(m), m === want);
    if (nw) { const ref = ['L1', 'L3'].map((L2) => inBucket(nw, L2, 'suggest-S2', 'refused: page cannot reveal the claim')); row('M9', 'candidates removed by the page test, against the moves refused for that reason under the narrowing alone (delivered, L1 / L3), as the amendment phrased it', `${ref[0]} / ${ref[1]}`, N(pt), pt === ref[0] && pt === ref[1]); }
  }
  return rows;
}
function extraRows(dir) {
  const L = loadSet(dir); const rows = [];
  const a1 = L('all'), a2 = L('all+D8-strict'), a3 = L('M1+M2+M3+M4+M5+M6+M7+M8+M9-narrow'), sg = L('all+D7-signs')?.h1?.signs;
  if (sg) { rows.push(['E3.1', 'S7 cards delivered that an approved sibling sign pair would replace', N(sg.s7DeliveredWithAPair)], ['E3.1', 'S7 cards delivered (every fix on)', N(sg.s7Delivered)], ['E3.1', 'S7 candidates with such a pair', N(sg.s7CandidatesWithAPair)], ['E3.1', 'S7 candidates', N(sg.s7Candidates)]); }
  for (const [lab, a] of [['all', a1], ['all + D8-strict', a2]]) if (a) {
    for (const k of KK) rows.push(['E3.2', `${lab}: ${k} candidates`, N(a.candidates[k]?.candidates || 0)]);
    for (const k of KK) rows.push(['E3.2', `${lab}: ${k} delivered`, N(a.candidates[k]?.delivered || 0)]);
    rows.push(['E3.2', `${lab}: moves delivered, all kinds`, N(KK.reduce((t, k) => t + (a.candidates[k]?.delivered || 0), 0))]);
    rows.push(['E3.2', `${lab}: cards delivered at a pause past the peak`, N(a.h1.cardsDeliveredAtAPause.pastThePeak)]);
    rows.push(['E3.2', `${lab}: cards delivered at a pause not past the peak (or a run left open)`, N(a.h1.cardsDeliveredAtAPause.notPastThePeak)]);
    rows.push(['E3.2', `${lab}: cards delivered while a run was running`, N(a.cardsDuringRun)]);
    rows.push(['E3.2', `${lab}: cards held by a run until the student left (three card rows)`, N(held(a))]);
    rows.push(['E3.2', `${lab}: cards held to the next entry (M6)`, N(a.h1.heldToTheNextEntry)]);
  }
  // The chooser's results (E2.4's buckets) with no fix and with every fix on: what reach changes move.
  for (const [lab, a] of [['no fix', L('none')], ['all', a1]]) if (a) for (const L2 of ['L1', 'L3']) for (const k of KK) {
    const bk = {}; for (const [r, c] of Object.entries(a.chooser[L2]?.[k] || {})) bk[bucket(r)] = (bk[bucket(r)] || 0) + c;
    for (const [bn, c] of Object.entries(bk).sort()) rows.push(['E2.4', `${lab}, ${L2}, ${k}: ${bn}`, N(c)]);
  }
  if (a1 && a3) {
    const pt = a1.h1.s2.pageTestOut;
    rows.push(['E3.3', 'suggest-S2 candidates the page test removes, in-part-only', N(pt['in-part-only'] || 0)], ['E3.3', 'suggest-S2 candidates the page test removes, instruction-cannot-reveal', N(pt['instruction-cannot-reveal'] || 0)], ['E3.3', 'suggest-S2 delivered, every fix on but the page test (M1 to M8, M9-narrow)', N(a3.candidates['suggest-S2']?.delivered || 0)], ['E3.3', 'suggest-S2 delivered, every fix on', N(a1.candidates['suggest-S2']?.delivered || 0)]);
  }
  return rows;
}
if (SETS.length) {
  const C = SETS.map(([lab, dir]) => ({ lab, dir, checks: checkRows(dir, ANCHORS[lab]), extra: extraRows(dir) }));
  const first = C[0], last = C[C.length - 1];
  CH.push(`\n### E3.0 Each fix alone against its regression check, inputs at \`${first.lab}\` (comparable with E2; the exact cells are judged here)\n`);
  CH.push(table(['fix', 'check', 'expected (plan 018)', 'measured', 'result'], first.checks));
  if (C.length > 1) {
    CH.push(`\n### E3.0b The same checks, inputs at \`${last.lab}\` (current HEAD; informative, the plan's cells are judged on \`${first.lab}\`)\n`);
    CH.push(table(['fix', 'check', 'expected (plan 018)', 'measured', 'result'], last.checks));
  }
  const ex = (c, sec) => c.extra.filter((r) => r[0] === sec);
  const twoCol = (sec, title, note) => {
    if (!ex(first, sec).length) return;
    CH.push(`\n### ${title}\n`);
    if (note) CH.push(note + '\n');
    CH.push(table(['figure', ...C.filter((c, i) => i === 0 || i === C.length - 1).map((c) => `at \`${c.lab}\` (n)`)], ex(first, sec).map((r, i) => [r[1], r[2], ...(C.length > 1 ? [ex(last, sec)[i]?.[2] ?? '—'] : [])])));
  };
  twoCol('E3.1', 'E3.1 D7, second half: an approved sibling sign pair in place of the card (with every fix on)');
  twoCol('E3.2', 'E3.2 Every fix on, with and without the product\'s pause rule (D8-strict); the HEAD column\'s "all + D8-strict" rows are H2\'s regression values', 'E2\'s harness treats every pause, and a run left open, as "not running". `D8-strict` holds a card while the page\'s run is open unless it was paused past the peak (C4 with D8).');
  twoCol('E3.3', 'E3.3 Rejected alternative for M9 (owner decision D17): S2 also on pages that reveal the claim only in part');
  if (C.length > 2 || C.length === 2) {
    // Movement between consecutive input sets, attributed by the --moves option (label=cause for each step).
    const CAUSE = Object.fromEntries((opt('--moves') || '').split(',').filter(Boolean).map((x) => x.split('=')));
    const mv = [];
    const key = (r) => `${r[0]}|${r[1]}`;
    for (let i = 1; i < C.length; i++) {
      const a0 = new Map([...C[i - 1].checks.map((r) => [key(r), r[3]]), ...C[i - 1].extra.map((r) => [key(r), r[2]])]);
      for (const r of [...C[i].checks.map((r2) => [r2[0], r2[1], r2[3]]), ...C[i].extra.map((r2) => [r2[0], r2[1], r2[2]])]) {
        const o = a0.get(key(r));
        if (o !== undefined && o !== r[2]) mv.push([r[0], r[1], `\`${C[i - 1].lab}\` → \`${C[i].lab}\``, o, r[2], CAUSE[C[i].lab] || '—']);
      }
    }
    CH.push(`\n### E3.4 Cells that moved between input sets (${C.map((c) => `\`${c.lab}\``).join(' → ')})\n`);
    CH.push(mv.length ? table(['fix or table', 'cell', 'between', 'before', 'after', 'moved by'], mv) : 'None.');
  }
}

const HEAD_LABEL = opt('--label');
const ALSO = opt('--also') ? opt('--also').split('=') : null; // dir=label: that run's tables too, after these
const own = SECTIONS.filter((s) => !ONLY || (s.n >= ONLY[0] && s.n <= ONLY[1])).flatMap((s) => s.lines);
let also = [];
if (ALSO) {
  execFileSync(process.execPath, [process.argv[1], '--dir', ALSO[0], ...(ONLY ? ['--only', ONLY.join('-')] : [])], { stdio: 'ignore' });
  also = [`\n## Every fix on, inputs at \`${ALSO[1]}\`\n`, readFileSync(join(AN, ALSO[0], 'tables.md'), 'utf8').trimEnd()];
}
const body = [...CH, ...(HEAD_LABEL ? [`\n## Every fix on, inputs at \`${HEAD_LABEL}\`\n`] : []), ...own, ...also].join('\n') + '\n';
writeFileSync(join(AN, DIR, 'tables.md'), body);
const spliced = splice(DOC, body);
console.log(`e2-render: tables -> ${join(AN, DIR, 'tables.md')}${spliced ? `; spliced into ${DOC}` : ''}`);
