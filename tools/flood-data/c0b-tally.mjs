#!/usr/bin/env node
// Plan 015 unit C0b: tally the development-sample codes (written by hand on the data side, one CSV per rubric under
// /Users/chaddorsey/hazbot-data/flood/analysis/c0-dev/codes/) into aggregate tables. Prints markdown to stdout:
// counts only, 1 to 4 written "fewer than 5". Never reads or prints answer text (the code files hold codes and short
// notes in the coder's own words). Run from the repository root: node tools/flood-data/c0b-tally.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { loadRubrics, AN, N, table } from './c1-lib.mjs';

const dir = join(AN, 'c0-dev/codes');
const rubrics = loadRubrics();
const parse = (t) => { const [h, ...rows] = t.trim().split('\n'); const k = h.split(','); return rows.map((r) => { const v = r.split(','); return Object.fromEntries(k.map((x, i) => [x, i === k.length - 1 ? v.slice(i).join(',') : v[i]])); }); };
const ST = ['substantive', 'blank', 'dont-know', 'copied-prompt', 'refers-elsewhere', 'joke-or-refusal', 'non-english', 'image-text-absent'];
const CO = ['correct', 'partially-correct', 'incorrect', 'off-topic-or-blank', 'cannot-tell'];
const tierOrder = { 'tier-1': 1, 'tier-2': 2, 'optional-off-placement': 3 };
const files = readdirSync(dir).filter((f) => /^\d+\.csv$/.test(f));
const rows = []; const tot = { st: {}, co: {}, coAs: {}, moved: 0, final: 0 };
const per = [];
for (const f of files) {
  const q = f.replace('.csv', ''); const r = rubrics[`managed_interactive_${q}`];
  const xs = parse(readFileSync(join(dir, f), 'utf8')).filter((x) => x.status !== 'no-final');
  const st = Object.fromEntries(ST.map((s) => [s, xs.filter((x) => x.status === s).length]));
  const coded = xs.filter((x) => x.status !== 'image-text-absent');
  const co = Object.fromEntries(CO.map((c) => [c, coded.filter((x) => x.revised === c).length]));
  const coAs = Object.fromEntries(CO.map((c) => [c, coded.filter((x) => x.correctness === c).length]));
  const moved = coded.filter((x) => x.correctness !== x.revised).length;
  const nonSub = xs.length - st.substantive - st['non-english'];
  per.push({ q, r, n: xs.length, st, co, coAs, moved, nonSub });
  tot.final += xs.length; tot.moved += moved;
  for (const s of ST) tot.st[s] = (tot.st[s] || 0) + st[s];
  for (const c of CO) { tot.co[c] = (tot.co[c] || 0) + co[c]; tot.coAs[c] = (tot.coAs[c] || 0) + coAs[c]; }
}
per.sort((a, b) => (tierOrder[a.r.tier] - tierOrder[b.r.tier]) || (a.q < b.q ? -1 : 1));
console.log(table(['Q', 'tier', 'dev students with a final (n)', 'substantive (n)', 'no codable text: blank, dont-know, copied, refers-elsewhere, joke (n)', 'image text absent (n)', 'correct (n)', 'partially-correct (n)', 'incorrect (n)', 'off-topic-or-blank (n)', 'cannot-tell (n)', 'code moved by the revision (n)'],
  per.map((p) => [p.q, p.r.tier.replace('optional-off-placement', 'optional'), N(p.n), N(p.st.substantive + p.st['non-english']), N(p.nonSub - p.st['image-text-absent']), N(p.st['image-text-absent']), ...CO.map((c) => N(p.co[c])), N(p.moved)])));
console.log('');
console.log(`TOTAL dev answers with a final: ${tot.final}; statuses ${ST.map((s) => `${s} ${N(tot.st[s])}`).join(', ')}.`);
console.log(`Correctness under the revised rubrics (coded answers): ${CO.map((c) => `${c} ${N(tot.co[c])}`).join(', ')}; as written: ${CO.map((c) => `${c} ${N(tot.coAs[c])}`).join(', ')}; codes moved by the revision: ${tot.moved}.`);
// basis tallies for the two rubrics where the coder recorded it
for (const q of ['22327', '22384']) {
  const xs = parse(readFileSync(join(dir, `${q}.csv`), 'utf8'));
  const b = {}; for (const x of xs) if (x.basis) b[x.basis] = (b[x.basis] || 0) + 1;
  console.log(`${q} basis: ${Object.entries(b).map(([k, v]) => `${k} ${N(v)}`).join(', ')}`);
}
