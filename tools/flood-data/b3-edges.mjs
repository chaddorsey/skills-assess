#!/usr/bin/env node
// Plan 015, unit B3: does the flood claims map hold? Every edge of docs/pedagogy/store/authored/dependencies-flood.json
// (and its learning-point edges), and every experience the triads assume, tested against unit B1's per-student
// results (<root>/analysis/b1-out/students.jsonl) under the lenses L1, L2 and L3 (B1-replay.md section 2).
// Renders docs/analysis/flood-data/B3-claims-map.md from tools/flood-data/b3-claims-map.template.md; writes
// <root>/analysis/b3-out/b3-aggregates.json (counts only). Aggregates only; a count of 1 to 4 is "fewer than 5".
//   node tools/flood-data/b3-edges.mjs [--stdout]
// Reads the store; changes nothing in it.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = '/Users/chaddorsey/hazbot-data/flood';
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..');
const deps = JSON.parse(readFileSync(path.join(repo, 'docs/pedagogy/store/authored/dependencies-flood.json'), 'utf8'));
// The triad bank and the approved experience mapping as the readers see them (generated from triads-flood.json).
const { FLOOD_CLAIM_PATHS: triads } = await import(path.join(repo, 'packages/contracts/src/claims/claim-paths.ts'));
const A = JSON.parse(readFileSync(path.join(ROOT, 'analysis/b1-out/b1-aggregates.json'), 'utf8'));
const students = readFileSync(path.join(ROOT, 'analysis/b1-out/students.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const LENSES = ['L1', 'L2', 'L3'];
const PAGES = A.pages;

const n5 = (n) => (n >= 1 && n <= 4 ? 'fewer than 5' : String(n));
const pct = (n, d) => (d === 0 ? '-' : n >= 1 && n <= 4 ? '-' : `${((100 * n) / d).toFixed(0)}%`);
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
const claimIds = new Set(A.claimIds);
const expObservable = new Map(A.experienceIds.map((x) => [x.id, x.detectable]));
// What the data can observe of an experience (B0 section 4.2; B1's experience tables).
const EXP_CANNOT = {
  'EXP-F-predicted-then-ran': 'not observable in our own record either (no structured prediction on a simulation page)',
  'EXP-F-saw-flood-after-rain': 'needs a time course; the logs carry none (B0); B1 gives an analysis-only proxy',
  'EXP-F-answered-opening': 'no opening question existed in the module',
  'EXP-F-saw-other-bank-worse': 'not observable in our own record either',
  'EXP-F-compared-given-picture': 'not observable in our own record either',
  'EXP-F-met-flood-diamond': 'not observable in our own record either (A1P4 is outside the record)',
  'EXP-F-saw-levees-not-keep-dry': 'not observable in our own record either',
  'EXP-F-surprising-outcome': 'not observable in our own record either',
};

// First time (record seq) a student has the end of an edge, under a lens.
const firstOf = (s, lens, id) => (claimIds.has(id) ? s.lenses[lens].claimFirstProduced[id] : s.lenses[lens].expFirst[id]);

const edgeRows = [];
const agg = { edges: {}, triads: {}, lp: [] };
for (const e of deps.edges) {
  const row = { id: e.id, from: e.from, to: e.to, kind: e.kind, strength: e.strength, lens: {} };
  let untestable = null;
  if (!claimIds.has(e.to) && EXP_CANNOT[e.to]) untestable = `prerequisite ${e.to}: ${EXP_CANNOT[e.to]}`;
  const prodTot = (id) => A.claimsOverall.L3[id]?.produced ?? 0;
  if (!untestable && A.producedNotDerivable[e.from]) untestable = `dependent ${e.from}: produced heading not derivable (${A.producedNotDerivable[e.from]})`;
  if (!untestable && claimIds.has(e.to) && A.producedNotDerivable[e.to]) untestable = `prerequisite ${e.to}: produced heading not derivable (${A.producedNotDerivable[e.to]})`;
  for (const lens of LENSES) {
    const c = { dependent: 0, first: 0, same: 0, later: 0, never: 0 };
    if (!untestable) {
      for (const s of students) {
        const d = s.lenses[lens].claimFirstProduced[e.from];
        if (d === undefined) continue;
        c.dependent++;
        const p = firstOf(s, lens, e.to);
        if (p === undefined) c.never++;
        else if (p < d) c.first++;
        else if (p === d) c.same++;
        else c.later++;
      }
    }
    row.lens[lens] = c;
  }
  row.untestable = untestable;
  void prodTot;
  agg.edges[e.id] = row;
  edgeRows.push(row);
}

const verdict = (c) => {
  if (c.dependent === 0) return 'no student has the dependent claim';
  const shares = { first: c.first, 'same moment': c.same, later: c.later, never: c.never };
  const top = Object.entries(shares).sort((a, b) => b[1] - a[1])[0];
  return `${top[0]} (${pct(top[1], c.dependent)})`;
};
const T = {};
T.edges = table(
  ['edge', 'dependent (from)', 'prerequisite (to)', 'kind, strength', 'lens', 'students with the dependent (n)', 'prerequisite first (n)', 'same moment (n)', 'later (n)', 'never (n)', 'share first', 'largest group'],
  edgeRows.flatMap((r) =>
    r.untestable
      ? [[r.id, r.from, r.to, `${r.kind}, ${r.strength}`, 'all', '-', '-', '-', '-', '-', '-', `cannot test: ${r.untestable}`]]
      : LENSES.map((l) => {
          const c = r.lens[l];
          return [r.id, r.from, r.to, `${r.kind}, ${r.strength}`, l, n5(c.dependent), n5(c.first), n5(c.same), n5(c.later), n5(c.never), pct(c.first, c.dependent), verdict(c)];
        }),
  ),
);

// Learning-point edges.
T.lp = table(
  ['learning-point edge', 'disposition in the store', 'tested as', 'what the data can say'],
  deps.learningPointEdges.map((e) => [
    e.edge,
    e.disposition,
    e.disposition === 'pushed-down' ? e.edges.join(', ') : '-',
    e.disposition === 'pushed-down' ? `see the rows of ${e.edges.filter((x) => x.startsWith('DE-')).join(', ') || e.edges.join(', ')}${e.edges.some((x) => !x.startsWith('DE-')) ? ' (derived DD edges: not in the generated paths; not tested here)' : ''}` : `cannot test: ${e.reason.split('.')[0].replace(/\|/g, '/')}`,
  ]),
);

// Triads: each experience name (through the approved experienceMapping) on each page where a triad would be used.
const mapping = new Map(triads.experienceMapping.map((m) => [m.name, m.targets]));
const tlist = triads.triads;
const uses = new Map(); // name -> Map(page -> [triad ids])
for (const t of tlist) {
  if (t.retired) continue;
  const fits = t.fits ?? {};
  const names = [...(fits.holdsExperiences ?? []), ...(fits.notYetExperiences ?? [])];
  for (const nm of names) {
    for (const p of fits.pages ?? []) {
      const m = uses.get(nm) ?? new Map();
      m.set(p, [...(m.get(p) ?? []), t.id]);
      uses.set(nm, m);
    }
    if ((fits.pages ?? []).length === 0) {
      const m = uses.get(nm) ?? new Map();
      m.set('open exploration only', [...(m.get('open exploration only') ?? []), t.id]);
      uses.set(nm, m);
    }
  }
}
const triadRows = [];
for (const nm of [...uses.keys()].sort()) {
  const targets = mapping.get(nm) ?? [];
  const cannot = targets.length > 0 && targets.every((x) => EXP_CANNOT[x]);
  for (const [p, ids] of [...uses.get(nm)].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    if (p === 'open exploration only' || cannot) {
      triadRows.push([nm, targets.join(', ') || '(no mapping)', p, [...new Set(ids)].join(', '), '-', '-', '-', '-', '-', cannot ? `cannot: ${EXP_CANNOT[targets[0]]}` : 'no module page (open exploration)']);
      continue;
    }
    const cols = [];
    let den = 0;
    for (const lens of ['L1', 'L3']) {
      let before = 0;
      let by = 0;
      den = 0;
      for (const s of students) {
        const vs = s.visits[p];
        if (!vs || vs.length === 0) continue;
        den++;
        const t = Math.min(...targets.map((x) => s.lenses[lens].expFirst[x] ?? Infinity));
        if (t < vs[0][0]) before++;
        if (t <= vs[vs.length - 1][1]) by++;
      }
      cols.push(before, by);
      agg.triads[`${nm}|${p}|${lens}`] = { den, before, by };
    }
    triadRows.push([nm, targets.join(', '), p, [...new Set(ids)].join(', '), n5(den), n5(cols[0]), n5(cols[1]), n5(cols[2]), n5(cols[3]), `${pct(cols[1], den)} / ${pct(cols[3], den)} by leaving (L1 / L3)`]);
  }
}
T.triads = table(['experience name (triads)', 'G4 experience(s)', 'page', 'triads', 'students on the page (n)', 'had it before entering L1 (n)', 'by leaving L1 (n)', 'before entering L3 (n)', 'by leaving L3 (n)', 'note'], triadRows);

// A1's E1 to E3.
const e = (id) => agg.edges[id];
const line = (id, lens) => {
  const c = e(id).lens[lens];
  return `${lens}: ${n5(c.dependent)} with ${e(id).from}; ${e(id).to} first ${n5(c.first)}, same moment ${n5(c.same)}, later ${n5(c.later)}, never ${n5(c.never)}`;
};
// E2: K-LP-F-C8 requires K-LP-F-C7. C8 claims ST-F-026, ST-F-029, ST-F-031; C7 claims ST-F-014, ST-F-019.
const c8c7 = {};
for (const lens of LENSES) {
  for (const dep of ['ST-F-026', 'ST-F-029', 'ST-F-031']) {
    const c = { dependent: 0, first: 0, same: 0, later: 0, never: 0 };
    for (const s of students) {
      const d = s.lenses[lens].claimFirstProduced[dep];
      if (d === undefined) continue;
      c.dependent++;
      const ps = ['ST-F-014', 'ST-F-019'].map((x) => s.lenses[lens].claimFirstProduced[x]).filter((x) => x !== undefined);
      const p = ps.length ? Math.min(...ps) : undefined;
      if (p === undefined) c.never++;
      else if (p < d) c.first++;
      else if (p === d) c.same++;
      else c.later++;
    }
    c8c7[`${dep}|${lens}`] = c;
  }
}
agg.c8c7 = c8c7;
T.e2 = table(
  ['C8 claim (dependent)', 'lens', 'students with it (n)', 'a C7 claim (ST-F-014 or ST-F-019) first (n)', 'same moment (n)', 'later (n)', 'never (n)'],
  ['ST-F-026', 'ST-F-029', 'ST-F-031'].flatMap((dep) => LENSES.map((l) => {
    const c = c8c7[`${dep}|${l}`];
    return [dep, l, n5(c.dependent), n5(c.first), n5(c.same), n5(c.later), n5(c.never)];
  })),
);
const V = {
  students: students.length,
  e1L1: line('DE-F-05', 'L1'), e1L3: line('DE-F-05', 'L3'),
  e3: e('DE-F-21').untestable ?? line('DE-F-21', 'L3'),
};

mkdirSync(path.join(ROOT, 'analysis/b3-out'), { recursive: true });
writeFileSync(path.join(ROOT, 'analysis/b3-out/b3-aggregates.json'), JSON.stringify(agg, null, 2) + '\n');
const tpl = readFileSync(path.join(here, 'b3-claims-map.template.md'), 'utf8');
const out = tpl.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in T ? T[k] : k in V ? String(V[k]) : (() => { throw new Error(`unknown placeholder ${m}`); })()));
if (process.argv.includes('--stdout')) process.stdout.write(out);
else writeFileSync(path.join(repo, 'docs/analysis/flood-data/B3-claims-map.md'), out);
void expObservable;
void PAGES;
