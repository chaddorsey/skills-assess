#!/usr/bin/env node
// Plan 033, unit G0 (docs/plans/2026-12-17-033-goal-G0-F2.md; docs/completion/033-G0.md): the guidance catalog.
// Authoring data (docs/pedagogy/guidance/*.json: teaching shapes, practice rules and task bindings, moves and their
// realizations, the producers of attention, the probe allowlist) is checked and compiled to one typed module,
// apps/activity/src/guidance/catalog.ts. The build fails for a dangling reference, a duplicate id, an unknown schema
// version, contradictory predicates, or a binding with no negative case.
//
//   node scripts/guidance-catalog.mjs            check, then write catalog.ts
//   node scripts/guidance-catalog.mjs --check    check, and fail if catalog.ts on disk is not what the data compiles to
//   --dir <folder>   read the authoring data from another folder (the tests' mutated copies)
//   --out <file>     write (or compare) another file
//   --root <folder>  the repository root that producers' files and native move ids are checked against
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, '..');
export const DATA_DIR = path.join(ROOT, 'docs/pedagogy/guidance');
export const OUT_FILE = path.join(ROOT, 'apps/activity/src/guidance/catalog.ts');
export const FILES = ['shapes', 'bindings', 'moves', 'producers', 'probes'];
export const SCHEMAS = {
  shapes: 'guidance.shapes.v1',
  bindings: 'guidance.bindings.v1',
  moves: 'guidance.moves.v1',
  producers: 'guidance.producers.v1',
  probes: 'guidance.probes.v1',
};
// The closed decision codes' forms (the governing document lists the exact strings).
const CODE = /^(pick|wait|defer|cancel|route|partner):[a-z0-9-]+$/;
const CASE_KINDS = ['positive', 'negative', 'unknown', 'silence'];
const STATUSES = ['reviewed', 'proposed', 'inventoried'];
const DELIVERIES = ['dispatcher', 'direct-dom'];
const SIMS = ['wildfire-model', 'flooding-model', 'lab', 'connected-bio-spaces', 'evolution-readiness'];

export function load(dir = DATA_DIR) {
  const data = {};
  for (const f of FILES) data[f] = JSON.parse(readFileSync(path.join(dir, `${f}.json`), 'utf8'));
  return data;
}

const dupes = (ids) => [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];

// Every problem as a sentence. Empty: the data may be compiled.
export function check(data, { root = ROOT } = {}) {
  const errs = [];
  const e = (m) => errs.push(m);
  for (const f of FILES) {
    const d = data[f];
    if (!d || typeof d !== 'object') { e(`${f}.json is missing or not an object`); continue; }
    if (d.schema !== SCHEMAS[f]) e(`${f}.json: unknown schema version ${JSON.stringify(d.schema)} (this build reads ${SCHEMAS[f]})`);
    if (!Number.isInteger(d.version) || d.version < 1) e(`${f}.json: version is not a whole number from 1`);
  }
  if (errs.length > 0) return errs;
  const { shapes, rules, bindings, moves, producers } = { shapes: data.shapes.shapes ?? [], rules: data.bindings.rules ?? [], bindings: data.bindings.bindings ?? [], moves: data.moves.moves ?? [], producers: data.producers.producers ?? [] };
  const realizations = moves.flatMap((m) => m.realizations ?? []);
  for (const [what, ids] of [['shape', shapes.map((s) => s.id)], ['rule', rules.map((r) => r.id)], ['binding', bindings.map((b) => b.id)], ['move', moves.map((m) => m.id)], ['realization', realizations.map((r) => r.id)], ['producer', producers.map((p) => p.id)]]) {
    for (const id of dupes(ids)) e(`duplicate ${what} id ${JSON.stringify(id)}`);
    for (const id of ids) if (typeof id !== 'string' || id.trim() === '') e(`a ${what} has no id`);
  }
  const shapeIds = new Set(shapes.map((s) => s.id));
  const practices = new Set(rules.map((r) => r.practice));
  const moveIds = new Set(moves.map((m) => m.id));
  const ruleById = new Map(rules.map((r) => [r.id, r]));
  const shapeById = new Map(shapes.map((s) => [s.id, s]));

  for (const s of shapes) {
    for (const p of s.practices ?? []) if (!practices.has(p)) e(`shape ${s.id}: dangling reference to practice ${JSON.stringify(p)}`);
    for (const p of s.prerequisites ?? []) if (!shapeIds.has(p)) e(`shape ${s.id}: dangling reference to prerequisite shape ${JSON.stringify(p)}`);
    for (const k of ['purpose', 'studentResponsibility', 'transferQuestion']) if (typeof s[k] !== 'string' || s[k].trim() === '') e(`shape ${s.id}: ${k} is empty`);
    for (const k of ['alternatives', 'evidenceFor', 'evidenceAgainst', 'validPaths', 'stopOrFade']) if (!Array.isArray(s[k]) || s[k].length === 0) e(`shape ${s.id}: ${k} is empty (every shape has a way to be wrong and a way to stop)`);
  }
  for (const r of rules) {
    if (typeof r.enabled !== 'boolean') e(`rule ${r.id}: enabled is not true or false`);
    for (const m of r.moves ?? []) if (!moveIds.has(m)) e(`rule ${r.id}: dangling reference to move ${JSON.stringify(m)}`);
    if (!(r.moves ?? []).includes('wait')) e(`rule ${r.id}: its moves do not include wait (silence is always a choice)`);
    const both = (r.requires ?? []).filter((p) => (r.waitWhen ?? []).includes(p));
    for (const p of both) e(`rule ${r.id}: contradictory predicates: ${JSON.stringify(p)} is both required and a reason to wait`);
    if (!Array.isArray(r.requires) || r.requires.length === 0) e(`rule ${r.id}: requires nothing`);
    if (!Array.isArray(r.waitWhen) || r.waitWhen.length === 0) e(`rule ${r.id}: has no reason to wait`);
    if (!shapes.some((s) => (s.practices ?? []).includes(r.practice))) e(`rule ${r.id}: no shape uses its practice`);
  }
  for (const b of bindings) {
    const r = ruleById.get(b.rule);
    const s = shapeById.get(b.shape);
    if (!r) e(`binding ${b.id}: dangling reference to rule ${JSON.stringify(b.rule)}`);
    if (!s) e(`binding ${b.id}: dangling reference to shape ${JSON.stringify(b.shape)}`);
    if (r && s && !(s.practices ?? []).includes(r.practice)) e(`binding ${b.id}: shape ${s.id} does not use the practice of rule ${r.id}`);
    if (!SIMS.includes(b.sim)) e(`binding ${b.id}: unknown simulation ${JSON.stringify(b.sim)}`);
    if (typeof b.studentFiguresOut !== 'string' || b.studentFiguresOut.trim() === '') e(`binding ${b.id}: does not say what the student should figure out`);
    const cases = b.cases ?? [];
    for (const kind of CASE_KINDS) if (!cases.some((c) => c.kind === kind)) e(`binding ${b.id}: has no ${kind} case`);
    for (const c of cases) {
      if (!CASE_KINDS.includes(c.kind)) e(`binding ${b.id}: case ${c.id} has unknown kind ${JSON.stringify(c.kind)}`);
      if (typeof c.expect !== 'string' || !CODE.test(c.expect)) e(`binding ${b.id}: case ${c.id} expects ${JSON.stringify(c.expect)}, not a decision code`);
      if (c.kind === 'positive' && !String(c.expect).startsWith('pick:')) e(`binding ${b.id}: positive case ${c.id} does not expect a pick`);
      if (c.kind !== 'positive' && String(c.expect).startsWith('pick:')) e(`binding ${b.id}: ${c.kind} case ${c.id} expects a pick`);
      if (String(c.expect).startsWith('pick:') && r && !(r.moves ?? []).includes(String(c.expect).slice(5))) e(`binding ${b.id}: case ${c.id} picks a move its rule does not offer`);
    }
  }
  for (const r of rules) {
    const has = bindings.some((b) => b.rule === r.id);
    if (r.enabled && !has) e(`rule ${r.id}: enabled with no task binding`);
    if (!r.enabled && has) e(`rule ${r.id}: disabled but bound (a disabled rule is a specification only)`);
  }
  const nativeText = existsSync(path.join(root, 'packages/contracts/src/claims/claim-moves.ts')) ? readFileSync(path.join(root, 'packages/contracts/src/claims/claim-moves.ts'), 'utf8') : null;
  for (const m of moves) {
    if (!Array.isArray(m.realizations) || m.realizations.length === 0) e(`move ${m.id}: has no realization`);
    if (!Number.isInteger(m.assistance) || m.assistance < 0) e(`move ${m.id}: assistance is not a whole number from 0`);
    for (const z of m.realizations ?? []) {
      if (!STATUSES.includes(z.status)) e(`realization ${z.id}: unknown status ${JSON.stringify(z.status)}`);
      if (z.channel === 'wordless' && z.nto !== null) e(`realization ${z.id}: a wordless realization carries a dialogue code (a gesture has none)`);
      if (z.status === 'reviewed' && z.channel === 'words' && (z.wording === null || z.wording === 'generated')) e(`realization ${z.id}: reviewed with words that are not approved rows`);
      for (const s of z.sims ?? []) if (!SIMS.includes(s)) e(`realization ${z.id}: unknown simulation ${JSON.stringify(s)}`);
      if (z.native !== null && nativeText !== null && !nativeText.includes(`"${z.native}"`)) e(`realization ${z.id}: dangling reference to native move ${JSON.stringify(z.native)} (not in claim-moves.ts)`);
    }
  }
  for (const p of producers) {
    if (!DELIVERIES.includes(p.delivery)) e(`producer ${p.id}: unknown delivery ${JSON.stringify(p.delivery)}`);
    const file = path.join(root, String(p.file));
    if (!existsSync(file)) { e(`producer ${p.id}: dangling reference to file ${p.file}`); continue; }
    if (typeof p.symbol !== 'string' || !readFileSync(file, 'utf8').includes(p.symbol)) e(`producer ${p.id}: symbol ${JSON.stringify(p.symbol)} is not in ${p.file}`);
  }
  const probes = data.probes;
  if (!Number.isInteger(probes.libraryTotal)) e('probes.json: libraryTotal is not a whole number');
  if (!Array.isArray(probes.deliverable)) e('probes.json: deliverable is not a list');
  for (const d of probes.deliverable ?? []) {
    if (!bindings.some((b) => b.id === d.binding)) e(`probe ${d.id}: dangling reference to binding ${JSON.stringify(d.binding)}`);
    if (d.reviewed !== true || typeof d.wordingRow !== 'string') e(`probe ${d.id}: on the allowlist without a review and an approved wording row`);
  }
  return errs;
}

// The compiled module: the data as it is (authoring `source` notes left out), with a digest of the five files.
export function compile(data) {
  const strip = ({ source: _source, ...rest }) => rest;
  const catalog = {
    shapes: strip(data.shapes),
    bindings: strip(data.bindings),
    moves: strip(data.moves),
    producers: strip(data.producers),
    probes: strip(data.probes),
  };
  const digest = createHash('sha256').update(FILES.map((f) => JSON.stringify(data[f])).join('\n')).digest('hex').slice(0, 16);
  return [
    '// GENERATED by scripts/guidance-catalog.mjs from docs/pedagogy/guidance/*.json (plan 033, unit G0). Do not edit by',
    '// hand: change the authoring data and rerun the script. `node scripts/guidance-catalog.mjs --check` fails when this',
    '// file is not what the data compiles to.',
    `export const GUIDANCE_CATALOG_DIGEST = ${JSON.stringify(digest)};`,
    `export const GUIDANCE_CATALOG = ${JSON.stringify(catalog, null, 2)} as const;`,
    '',
  ].join('\n');
}

function main(argv) {
  const opt = (flag) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : undefined);
  const dir = opt('--dir') ? path.resolve(opt('--dir')) : DATA_DIR;
  const out = opt('--out') ? path.resolve(opt('--out')) : OUT_FILE;
  const root = opt('--root') ? path.resolve(opt('--root')) : ROOT;
  let data;
  try {
    data = load(dir);
  } catch (err) {
    console.error(`guidance-catalog: cannot read the authoring data: ${err.message}`);
    return 1;
  }
  const errs = check(data, { root });
  if (errs.length > 0) {
    for (const m of errs) console.error(`guidance-catalog: ${m}`);
    return 1;
  }
  const text = compile(data);
  if (argv.includes('--check')) {
    if (!existsSync(out) || readFileSync(out, 'utf8') !== text) {
      console.error(`guidance-catalog: ${path.relative(ROOT, out)} is not what the authoring data compiles to; run node scripts/guidance-catalog.mjs`);
      return 1;
    }
    console.log(`guidance-catalog: ${data.shapes.shapes.length} shapes, ${data.bindings.rules.length} rules (${data.bindings.rules.filter((r) => r.enabled).length} enabled), ${data.bindings.bindings.length} bindings, ${data.moves.moves.length} moves, ${data.producers.producers.length} producers, ${data.probes.deliverable.length} of ${data.probes.libraryTotal} probes deliverable. OK.`);
    return 0;
  }
  writeFileSync(out, text);
  console.log(`guidance-catalog: wrote ${path.relative(ROOT, out)}`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
