#!/usr/bin/env node
// Plan 015 unit B4, second half: Lab water model use (B4's lab-features.csv, lab-types.csv) against the coded answers on
// saturation and runoff (22293 on a2p5; 22320 on a3p3, after the a3p2 Lab model), and against what the student did
// and wrote at the next Flood Explorer placement (a2p6, a3p4). Codes, B2 types and Lab features only; no answer text.
// Student-level output: analysis/b4-out/b4b-joined.jsonl. Aggregates: analysis/b4-out/b4b-tables.md (the source of
// docs/analysis/flood-data/B4b-lab-and-mechanism-answers.md).
//   node tools/flood-data/b4b-lab-answers.mjs
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { AN, N, table, loadCodes, status, isSubst, rate, readCsv, b2, byClass, fmtOR, splice } from './c2-lib.mjs';

const rows = loadCodes();
const fin = new Map(rows.filter((r) => r.role === 'final').map((r) => [`${r.student_id}|${r.q}`, r]));
const feat = new Map(readCsv(join(AN, 'b4-out/lab-features.csv')).map((r) => [`${r.student_id}|${r.placement}`, r]));
const ltype = new Map(readCsv(join(AN, 'b4-out/lab-types.csv')).map((r) => [`${r.student_id}|${r.placement}`, r.type]));
const students = [...new Set(rows.map((r) => String(r.student_id)))];
const T = []; const H = (s) => T.push(`\n${s}\n`);
const LT = { L1: 'looked, did not run', L2: 'ran and watched, changed no control', L3: 'compared two conditions', L4: 'one run, rain changed while it ran', L5: 'one run, set up before it started', L6: 'ran again under the same set-up', L7: 'changed several things at once', none: 'no Lab-model event' };
const ok = (a) => a && a.coded && !a.empty && isSubst(a.codes);
const joined = [];

function block(lab, q, outcomes, flags) {
  const us = students.map((s) => ({ s, f: feat.get(`${s}|${lab}`) || null, t: ltype.get(`${s}|${lab}`) || 'none', a: fin.get(`${s}|${q}`) })).filter((u) => ok(u.a));
  joined.push(...us.map((u) => ({ s: u.s, lab, q, type: u.t, ...Object.fromEntries(outcomes.map(([k, , g]) => [k, g(u.a)])) })));
  H(`### ${q} (${status(q)} coded) against Lab-model use on ${lab}: by Lab type (Lab-type names from B4 section 5; "LT" to keep them apart from the lenses L1 to L3)`);
  T.push(`Denominator: students with a substantive coded final answer to ${q}: ${us.length}.`);
  T.push('\n' + table(['Lab type', 'students (n)', ...outcomes.map(([, n]) => n)], [...Object.keys(LT)].map((t) => { const s = us.filter((u) => u.t === t); return [`L${t.slice(1)}`.replace(/^L(\d)/, 'LT$1').replace('Lone', 'no Lab event') + (t === 'none' ? '' : ` ${LT[t]}`), N(s.length), ...outcomes.map(([, , g]) => rate(s.filter((u) => g(u.a)).length, s.length))]; })));
  H(`### ${q}: by Lab-model flag (B4 section 4)`);
  const fr = [];
  for (const [fk, fn] of flags) {
    for (const v of ['true', 'false']) { const s = us.filter((u) => u.f && u.f.ran === 'true' && u.f[fk] === v); fr.push([`${fn}: ${v === 'true' ? 'yes' : 'no'} (ran the model)`, N(s.length), ...outcomes.map(([, , g]) => rate(s.filter((u) => g(u.a)).length, s.length))]); }
  }
  const nr = us.filter((u) => !u.f || u.f.ran !== 'true'); fr.push(['did not run the model (no event, or no Start)', N(nr.length), ...outcomes.map(([, , g]) => rate(nr.filter((u) => g(u.a)).length, nr.length))]);
  T.push(table(['group', 'students (n)', ...outcomes.map(([, n]) => n)], fr));
  // class check on the first flag x first outcome
  const [fk, fn] = flags[0]; const [ok1, on1, g1] = outcomes[0];
  const b = byClass(us.filter((u) => u.f && u.f.ran === 'true').map((u) => ({ s: u.s, x: u.f[fk] === 'true', y: g1(u.a) })));
  T.push(`\nClass check (${fn} against "${on1}", students who ran the model): crude odds ratio ${fmtOR(b.crudeOR)}, Mantel-Haenszel by class ${fmtOR(b.orMH)}; classes with 10 or more such students and 3 or more in each arm: ${b.classesCompared}, same direction ${b.sameDirection}, opposite ${b.opposite}.`);
  const b2c = byClass(us.map((u) => ({ s: u.s, x: !!(u.f && u.f.ran === 'true'), y: g1(u.a) })));
  T.push(`Class check (ran the model or not, against "${on1}", all students with a coded answer): crude odds ratio ${fmtOR(b2c.crudeOR)}, Mantel-Haenszel by class ${fmtOR(b2c.orMH)}; classes compared ${b2c.classesCompared}, same direction ${b2c.sameDirection}, opposite ${b2c.opposite}.`);
  return us;
}
const mech = ['mech', 'states a mechanism', (a) => !!a.codes.mechanism_stated];
const corr = ['correct', 'correct', (a) => a.codes.correctness === 'correct'];
const u22293 = block('a2p5', '22293', [mech, ['s034', 'ST-F-034 (saturation) asserted', (a) => a.codes.claims?.['ST-F-034'] === 'asserted'], ['s011', 'ST-F-011 asserted', (a) => a.codes.claims?.['ST-F-011'] === 'asserted'], corr],
  [['compared_conditions', 'compared two conditions'], ['varied_water_table', 'ran under two or more water tables'], ['ran_all_three_water_levels', 'ran all three water tables'], ['watched_droplet', 'followed a droplet']]);
const u22320 = block('a3p2', '22320', [mech, ['s035', 'ST-F-035 (runoff) asserted', (a) => a.codes.claims?.['ST-F-035'] === 'asserted'], ['s014', 'ST-F-014 asserted', (a) => a.codes.claims?.['ST-F-014'] === 'asserted'], corr],
  [['watched_droplet', 'followed a droplet'], ['followed_several_droplets', 'followed three or more droplets'], ['varied_rain', 'varied the rain']]);

// ---------------------------------------------------------------- stating the mechanism at the Lab model -> the next Flood Explorer placement
H('### Stating the mechanism at the Lab model, against what the student did and wrote at the next Flood Explorer placement');
const nx = [];
const later = (us, q0, pg, laterQs, claimLater) => {
  for (const [label, g] of [['stated a mechanism', (a) => !!a.codes.mechanism_stated], ['did not', (a) => !a.codes.mechanism_stated]]) {
    const s = us.filter((u) => g(u.a));
    const ty = s.map((u) => b2(u.s, pg)?.type || 'no-event');
    const row = [`${q0}: ${label}`, N(s.length), rate(ty.filter((t) => !['no-event', 'T1', 'T2'].includes(t)).length, s.length), rate(ty.filter((t) => ['T4', 'T5'].includes(t)).length, s.length)];
    for (const [q, c] of laterQs) { const as = s.map((u) => fin.get(`${u.s}|${q}`)).filter(ok); row.push(`${rate(as.filter((a) => (c ? a.codes.claims?.[c] === 'asserted' : a.codes.mechanism_stated)).length, as.length)}`); }
    nx.push(row);
  }
};
later(u22293, '22293', 'a2p6', [['22295', null], ['22305', 'ST-F-011'], ['22305', 'ST-F-034']]);
T.push(`Next placement a2p6 (and the question after it, 22305 on a2p7). 22295 is ${status('22295')} coded, 22305 ${status('22305')} coded.`);
T.push('\n' + table(['group', 'students (n)', 'started a run on a2p6', 'varied one factor and watched both (B2 T5) on a2p6', '22295 states a mechanism', '22305 asserts ST-F-011', '22305 asserts ST-F-034'], nx.splice(0)));
later(u22320, '22320', 'a3p4', [['22327', 'ST-F-035'], ['22327', null], ['22332', 'ST-F-035']]);
T.push(`\nNext placement a3p4. 22327 is ${status('22327')} coded and 22332 ${status('22332')} coded: rates on them are on a random sample of texts.`);
T.push('\n' + table(['group', 'students (n)', 'started a run on a3p4', 'varied one factor and watched both (B2 T5) on a3p4', '22327 asserts ST-F-035', '22327 states a mechanism', '22332 asserts ST-F-035'], nx));

writeFileSync(join(AN, 'b4-out/b4b-joined.jsonl'), joined.map((x) => JSON.stringify(x)).join('\n') + '\n');
writeFileSync(join(AN, 'b4-out/b4b-tables.md'), T.join('\n') + '\n');
splice('docs/analysis/flood-data/B4b-lab-and-mechanism-answers.md', T.join('\n'));
console.log(`b4b: ${u22293.length} answers to 22293, ${u22320.length} to 22320; tables -> ${join(AN, 'b4-out/b4b-tables.md')}`);
