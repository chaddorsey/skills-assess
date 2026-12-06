#!/usr/bin/env node
// Plan 015, unit B1: renders docs/analysis/flood-data/B1-replay.md from tools/flood-data/b1-replay.template.md and the
// harness's aggregates (<root>/analysis/b1-out/b1-aggregates.json, curves.json). Aggregates only: every count of 1 to 4
// is written "fewer than 5", and a percentage whose numerator is 1 to 4 is not printed. Count columns end in " (n)".
//   node tools/flood-data/b1-render.mjs            # writes the doc
//   node tools/flood-data/b1-render.mjs --stdout   # prints it instead
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = '/Users/chaddorsey/hazbot-data/flood';
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..');
const A = JSON.parse(readFileSync(path.join(ROOT, 'analysis/b1-out/b1-aggregates.json'), 'utf8'));
const curves = JSON.parse(readFileSync(path.join(ROOT, 'analysis/b1-out/curves.json'), 'utf8'));
const P = A.pages;
const LENSES = ['L1', 'L2', 'L2late', 'L3'];

const c = (n) => (n === undefined || n === null ? 0 : n);
const n5 = (n) => { n = c(n); return n >= 1 && n <= 4 ? 'fewer than 5' : String(n); };
const pct = (n, d) => { n = c(n); return d > 0 && !(n >= 1 && n <= 4) ? `${((100 * n) / d).toFixed(1)}%` : (n === 0 ? '0.0%' : '-'); };
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
const sum = (xs) => xs.reduce((a, b) => a + c(b), 0);
const pagesAll = [...P, 'all'];
const studentsOn = (p) => (p === 'all' ? A.records : A.studentsAny[p]);

const T = {};

// Headline, per placement.
T.headline = table(
  ['page_id', 'students (n)', 'started a run (n)', 'any experience L1 (n)', 'any experience L3 (n)', 'claims in reach, students (n)', 'claims in reach per student (mean)', 'produced any claim L1 (n)', 'produced any claim L2 (n)', 'produced any claim L3 (n)', 'claims produced per student L1 (mean)', 'L2 (mean)', 'L3 (mean)'],
  pagesAll.map((p) => {
    const d = studentsOn(p);
    const rp = (l) => A.reachProduced[l][p] ?? {};
    const mean = (l, k) => (p === 'all' ? '-' : (c(rp(l)[k]) / d).toFixed(2));
    return [p, n5(d), n5(p === 'all' ? '-' : A.studentsStarted[p]), n5(A.anyExperience.L1[p]), n5(A.anyExperience.L3[p]), n5(rp('L1').reachStudents), mean('L1', 'reachClaimsSum'), n5(rp('L1').producedStudents), n5(rp('L2').producedStudents), n5(rp('L3').producedStudents), mean('L1', 'producedClaimsSum'), mean('L2', 'producedClaimsSum'), mean('L3', 'producedClaimsSum')];
  }).map((r) => r.map((x) => (x === 'NaN' ? '-' : x))),
);

// Runs read by each lens.
T.runs = table(
  ['page_id', 'runs started (n)', 'L1 read (n)', 'L2 read (n)', 'L2late read (n)', 'L3 past peak read (n)', 'students with a readable run L1 (n)', 'L2 (n)', 'L2late (n)', 'L3 (n)', 'students started (n)'],
  pagesAll.map((p) => {
    const g = (l) => (p === 'all' ? sum(P.map((q) => A.runsRead[l][q])) : A.runsRead[l][p]);
    const s = (l) => (p === 'all' ? '-' : n5(A.studentsWithReadableRun[l][p]));
    const started = p === 'all' ? sum(P.map((q) => A.factsVsTriggers[q].factsRunStarts)) : A.factsVsTriggers[p].factsRunStarts;
    return [p, n5(started), n5(g('L1')), n5(g('L2')), n5(g('L2late')), n5(g('L3')), s('L1'), s('L2'), s('L2late'), s('L3'), p === 'all' ? '-' : n5(A.studentsStarted[p])];
  }),
);
T.runsGroup = table(
  ['seen-enough group', 'runs read, all pages (n)'],
  ['L1', 'A', 'B', 'C', 'D', 'E'].map((g) => [g, n5(sum(P.map((p) => A.runsReadGroup[g][p])))]),
);

// Cuts.
T.cuts = table(
  ['page_id', 'abandoned (n)', 'no outcome (n)', 'cut before rain (n)', 'cut during rain (n)', 'cut after rain stopped (n)', 'storm or hours unknown (n)', '>1 acre flooded at cut (n)', 'before first flooding (n)', 'past first flooding (n)', 'A past peak (n)', 'B (n)', 'C (n)', 'D (n)', 'E (n)'],
  pagesAll.map((p) => {
    const g = (k) => (p === 'all' ? sum(P.map((q) => A.cuts[q]?.[k])) : c(A.cuts[p]?.[k]));
    return [p, n5(g('abandoned')), n5(g('no-outcome')), n5(g('before-rain')), n5(g('during-rain')), n5(g('after-rain')), n5(g('storm-unknown') + g('hours-unknown')), n5(g('flooded>1')), n5(g('beforeFirstFlood')), n5(g('pastFirstFlood')), n5(g('seen:A')), n5(g('seen:B')), n5(g('seen:C')), n5(g('seen:D')), n5(g('seen:E'))];
  }),
);
T.cutHours = table(
  ['page_id', 'phase', 'runs (n)', 'cut hour q1', 'median', 'q3'],
  P.flatMap((p) => ['before-rain', 'during-rain', 'after-rain'].map((ph) => {
    const q = A.cutHours[p]?.[ph];
    if (!q) return [p, ph, '0', '-', '-', '-'];
    const small = q.n >= 1 && q.n <= 4;
    return [p, ph, n5(q.n), small ? '-' : q.q1, small ? '-' : q.median, small ? '-' : q.q3];
  })),
);

// Curves.
const cs = A.curvesSummary;
const top = [...curves].sort((a, b) => b.n - a.n || (a.key < b.key ? -1 : 1)).filter((x) => x.n >= 20);
T.curves = table(
  ['page, rain, storm days, water', 'outcomes (n)', 'hours observed (n)', 'peak hour', 'peak acres', 'peak bracketed', 'first hour >1 acre', 'rain stops (hour)'],
  top.map((x) => {
    const [p, r, s, w] = x.key.split('|');
    return [`${p}, ${r}, ${s}, ${w}`, n5(x.n), n5(x.hours), x.peakArea <= 1 ? 'never floods' : String(x.peakHour), String(Math.round(x.peakArea)), x.peakArea <= 1 ? '-' : x.bracketed ? 'yes' : 'no', x.firstFloodHour === null ? '-' : String(x.firstFloodHour), String(24 + 24 * Number(s))];
  }),
);

// Experiences.
const expIds = A.experienceIds;
const expTable = (lens) => table(
  ['experience', 'detectable', ...P.map((p) => `${p} (n)`), 'any page (n)'],
  expIds.map((x) => [x.id, x.detectable, ...P.map((p) => n5(A.experiences[lens][p]?.[x.id])), n5(A.experiencesOverall[lens][x.id])]),
);
T.expL1 = expTable('L1');
T.expL2 = expTable('L2');
T.expL3 = expTable('L3');
T.expDenoms = table(['', ...P.map((p) => `${p} (n)`), 'any page (n)'], [['students (denominator)', ...P.map((p) => n5(A.studentsAny[p])), n5(A.records)]]);

// Claims, overall.
T.claimsOverall = table(
  ['claim', 'seen-enough group', 'in reach on some page L1 (n)', 'L3 (n)', 'produced L1 (n)', 'L2 (n)', 'L2late (n)', 'L3 (n)', 'revealing pieces L1 (n)', 'L2 (n)', 'L3 (n)', 'consulted the display (n)', 'nothing under any heading on any page L1 (n)', 'L3 (n)'],
  A.claimIds.map((id) => {
    const o = (l) => A.claimsOverall[l][id] ?? {};
    return [id, A.claimSeen[id], n5(o('L1').reach), n5(o('L3').reach), n5(o('L1').produced), n5(o('L2').produced), n5(o('L2late').produced), n5(o('L3').produced), n5(o('L1').pieces), n5(o('L2').pieces), n5(o('L3').pieces), n5(o('L1').consulted), n5(o('L1').nothing), n5(o('L3').nothing)];
  }),
);
// Claims per page.
T.claimsByPage = P.map((p) => {
  const rows = A.claimIds.map((id) => {
    const r = (l) => A.claims[l][p]?.[id] ?? {};
    return [id, n5(r('L1').reach), n5(r('L3').reach), n5(r('L1').produced), n5(r('L2').produced), n5(r('L3').produced), n5(r('L1').pieces), n5(r('L2').pieces), n5(r('L3').pieces), n5(r('L1').consulted), n5(r('L1').nothing), n5(r('L3').nothing)];
  });
  const live = rows.filter((r) => r.slice(1, 10).some((x) => x !== '0'));
  const dead = rows.filter((r) => !r.slice(1, 10).some((x) => x !== '0')).map((r) => r[0]);
  return `#### ${p} (denominator: ${n5(A.studentsAny[p])} students with any event on the page)\n\n` +
    table(['claim', 'in reach L1 (n)', 'in reach L3 (n)', 'produced L1 (n)', 'L2 (n)', 'L3 (n)', 'pieces L1 (n)', 'L2 (n)', 'L3 (n)', 'consulted (n)', 'nothing L1 (n)', 'nothing L3 (n)'], live) +
    (dead.length ? `\n\nNever in reach, produced or consulted here under any lens (each "nothing" for every student): ${dead.join(', ')}.` : '');
}).join('\n\n');

// Reach versus produced.
T.reach = table(
  ['page_id', 'lens', 'students with a claim in reach (n)', 'claims in reach, student-claims (n)', 'produced, student-claims (n)', 'in reach on the page and produced there, student-claims (n)', 'students who produced a claim that was in reach (n)'],
  P.flatMap((p) => ['L1', 'L2', 'L3'].map((l) => {
    const r = A.reachProduced[l][p] ?? {};
    return [p, l, n5(r.reachStudents), n5(r.reachClaimsSum), n5(r.producedClaimsSum), n5(r.reachedAndProducedClaimsSum), n5(r.reachedAndProducedStudents)];
  })),
);

// Menu.
const moves = A.moves.filter((m) => m.flood && m.offered);
const menuTot = (lens, move, i) => sum(P.map((p) => A.menu[lens][p]?.[move]?.[i]));
T.menu = table(
  ['move', 'kind', 'offered L1 (n)', 'usable, chooser off L1 (n)', 'usable, chooser on L1 (n)', 'offered L3 (n)', 'usable, chooser off L3 (n)', 'usable, chooser on L3 (n)'],
  moves.map((m) => [m.id, m.kind, n5(menuTot('L1', m.id, 0)), n5(menuTot('L1', m.id, 1)), n5(menuTot('L1', m.id, 3)), n5(menuTot('L3', m.id, 0)), n5(menuTot('L3', m.id, 1)), n5(menuTot('L3', m.id, 3))]),
);
T.menuByPage = table(
  ['move', ...P.map((p) => `${p} offered (n)`), ...P.map((p) => `${p} usable, chooser on (n)`)],
  moves.map((m) => [m.id, ...P.map((p) => n5(A.menu.L1[p]?.[m.id]?.[0])), ...P.map((p) => n5(A.menu.L1[p]?.[m.id]?.[3]))]),
);

// Triggers.
const TR = ['run-started', 'run-ended', 'setting-changed', 'graph-shown', 'tab-shown', 'map-layer-shown', 'levee-added', 'thinking-saved'];
T.triggers = table(
  ['page_id', 'trigger', 'student-pages with at least one (n)', 'fires per student-page: q1', 'median', 'q3', 'max', 'total fires (n)'],
  P.flatMap((p) => TR.map((t) => {
    const q = A.triggers[p][t];
    return [p, t, n5(q.atLeastOne), q.q1, q.median, q.q3, q.max, n5(q.sum)];
  })),
);
T.triggerRunEndedL2 = table(['page_id', 'run-ended as built (n)', 'run-ended on the L2 record (n)'], P.map((p) => [p, n5(A.triggers[p]['run-ended'].sum), n5(A.triggerRunEndedL2[p])]));

// Facts versus triggers.
T.factsVsTriggers = table(
  ['page_id', 'visits (n)', 'student-pages with more than one visit (n)', 'facts: runs started (n)', 'triggers: run-started (n)', 'facts: completed (n)', 'triggers: run-ended (n)', 'student-pages where the two disagree (n)'],
  pagesAll.map((p) => {
    const g = (k) => (p === 'all' ? sum(P.map((q) => A.factsVsTriggers[q][k])) : c(A.factsVsTriggers[p][k]));
    return [p, n5(g('visits')), n5(g('studentPagesMoreThanOneVisit')), n5(g('factsRunStarts')), n5(g('triggerRunStarted')), n5(g('factsCompleted')), n5(g('triggerRunEnded')), n5(g('studentPagesAnyDiffer'))];
  }),
);

// Attended.
T.attended = table(
  ['claim', 'displays read', 'exposed L3 (n)', 'any signal (n)', 'share', 'display opened (n)', 'time slider (n)', 'paused at a seen-enough state (n)', 'returned and ran again (n)', 'any on-page signal (n)'],
  A.claimIds.map((id) => {
    const r = A.attended[id] ?? {};
    return [id, A.claimDisplays[id].join(', ') || '-', n5(r.exposed), n5(r.any), pct(r.any, c(r.exposed)), n5(r.display), n5(r.slider), n5(r.pause), n5(r.return), n5(r.anyOnPage)];
  }),
);

T.proxy = table(
  ['page_id', 'students (n)', 'an outcome after the rain stopped with >1 acre flooded (n)', 'of which at a natural end (n)', 'at a pause (n)', 'EXP-F-saw-flood-after-rain, our reader (n)'],
  P.map((p) => [p, n5(A.studentsAny[p]), n5(A.floodAfterRainProxy[p]?.any), n5(A.floodAfterRainProxy[p]?.naturalEnd), n5(A.floodAfterRainProxy[p]?.pause), n5(A.experiences.L1[p]?.['EXP-F-saw-flood-after-rain'])]),
);

T.notDerivable = table(['claim', 'produced heading not derivable because'], Object.entries(A.producedNotDerivable).map(([k, v]) => [k, v]));

const V = {
  records: A.records, refusals: A.refusals, studentPages: A.studentPages,
  curveKeys: cs.keys, curveObs: cs.observations, curveBracketed: cs.bracketed, curveNever: cs.neverFloods, curveCells: cs.cells, curveCellsOne: cs.cellsWithOneValue,
  curveCellsPct: ((100 * cs.cellsWithOneValue) / cs.cells).toFixed(1),
  runsL1: sum(P.map((p) => A.runsRead.L1[p])), runsL2: sum(P.map((p) => A.runsRead.L2[p])), runsL2late: sum(P.map((p) => A.runsRead.L2late[p])), runsL3: sum(P.map((p) => A.runsRead.L3[p])),
  started: sum(P.map((p) => A.factsVsTriggers[p].factsRunStarts)),
  fvDiffer: sum(P.map((p) => A.factsVsTriggers[p].studentPagesAnyDiffer)),
};

const tpl = readFileSync(path.join(here, 'b1-replay.template.md'), 'utf8');
const out = tpl.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in T ? T[k] : k in V ? String(V[k]) : (() => { throw new Error(`unknown placeholder ${m}`); })()));
if (process.argv.includes('--stdout')) process.stdout.write(out);
else writeFileSync(path.join(repo, 'docs/analysis/flood-data/B1-replay.md'), out);
