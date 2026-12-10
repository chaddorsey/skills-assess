// Plan 023, unit EC2 (decision D10; gate O's additive check, plan section 8): the shared stores that merge every
// curriculum may only GAIN Evolution Readiness records. For each, the current file with every Evolution Readiness record
// removed is deep-equal to the file at B0 (`git show B0:<path>`), B0 being the merge commit named at the top of
// docs/completion/023-EC0.md (`**B0 = \`<sha>\`**`); ER_ADDITIVE_BASE=<commit> overrides it (for a later base B).
//
// An Evolution Readiness record is: an object whose `id` begins ST-E-, MC-E-, LP-E-, K-LP-E- (or lesson:E:, the lesson
// store's page ids), or whose `module` or `sim` is "evolution-readiness"; an edge whose `from` or `to` is such an id;
// a key of a map that is such an id or "evolution-readiness" (claim-kinds.json's `classified`, lesson.json's `modules`,
// surface.json's `sims`); a string element that is such an id. In the two generated TypeScript tables, a line that
// names such an id in quotes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const JSON_STORES = [
  'docs/pedagogy/store/lesson.json',
  'docs/pedagogy/store/knowledge.json',
  'docs/pedagogy/store/misconceptions.json',
  'docs/pedagogy/store/statements.json',
  'docs/pedagogy/store/surface.json',
  'docs/pedagogy/store/authored/claim-kinds.json',
];
export const TS_STORES = ['packages/contracts/src/claims/claim-kinds.ts', 'packages/reporting/src/claim-kinds.generated.ts'];

const EVO_ID = /^(ST-E-|MC-E-|LP-E-|K-LP-E-|lesson:E:)/;
const EVO_KEY = 'evolution-readiness';
const isEvoId = (x) => typeof x === 'string' && (EVO_ID.test(x) || x === EVO_KEY);
const isEvoRecord = (x) =>
  x !== null && typeof x === 'object' && !Array.isArray(x) &&
  (isEvoId(x.id) || x.module === EVO_KEY || x.sim === EVO_KEY || isEvoId(x.from) || isEvoId(x.to));

// The value with every Evolution Readiness record removed (see the header).
export function stripEvo(v) {
  if (Array.isArray(v)) return v.filter((x) => !isEvoRecord(x) && !isEvoId(x)).map(stripEvo);
  if (v !== null && typeof v === 'object') return Object.fromEntries(Object.entries(v).filter(([k]) => !isEvoId(k)).map(([k, x]) => [k, stripEvo(x)]));
  return v;
}

// A generated table's text with every line naming an Evolution Readiness id in quotes removed.
export const stripEvoLines = (text) => text.split('\n').filter((l) => !/"(ST-E-|MC-E-|LP-E-|K-LP-E-)[^"]*"/.test(l)).join('\n');

export function baseCommit() {
  if (process.env.ER_ADDITIVE_BASE) return process.env.ER_ADDITIVE_BASE;
  // At the merge with main (2026-12-09; main had moved 138 commits and changed surface.json for other curricula): a later
  // base, when docs/completion/023-QUEUE.md names one (`**Additive base = \`<sha>\`**`), stands in for B0.
  const later = /\*\*Additive base = `([0-9a-f]{7,40})`\*\*/.exec(readFileSync(path.join(ROOT, 'docs', 'completion', '023-QUEUE.md'), 'utf8'));
  if (later) return later[1];
  const m = /\*\*B0 = `([0-9a-f]{7,40})`\*\*/.exec(readFileSync(path.join(ROOT, 'docs', 'completion', '023-EC0.md'), 'utf8'));
  if (!m) throw new Error('docs/completion/023-EC0.md names no B0');
  return m[1];
}
const atBase = (rel) => {
  const r = spawnSync('git', ['show', `${baseCommit()}:${rel}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`git show ${baseCommit()}:${rel}: ${r.stderr}`);
  return r.stdout;
};
const now = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');

test('B0 is the merge commit named in 023-EC0.md, and git knows it', () => {
  const r = spawnSync('git', ['cat-file', '-t', baseCommit()], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.stdout.trim(), 'commit');
});

for (const rel of JSON_STORES) {
  test(`${rel}: with every Evolution Readiness record removed, deep-equal to B0`, () => {
    assert.deepStrictEqual(stripEvo(JSON.parse(now(rel))), JSON.parse(atBase(rel)));
  });
}

for (const rel of TS_STORES) {
  test(`${rel}: with every line naming an Evolution Readiness id removed, the same text as at B0`, () => {
    assert.equal(stripEvoLines(now(rel)), atBase(rel));
  });
}

test('stripEvo: added records come out; a changed record of another curriculum does not', () => {
  const base = {
    modules: { 'flooding-model': { notes: [] } },
    nodes: [{ id: 'K-LP-F-C1' }, { id: 'MC-X-single-run' }],
    edges: [{ from: 'MC-F-a', to: 'K-LP-F-C1' }],
    classified: { 'ST-F-001': { kind: 'effect' } },
    pages: [{ id: 'lesson:F:a1p7', learning_points: ['LP-F-C1'] }],
  };
  const grown = structuredClone(base);
  grown.modules[EVO_KEY] = { notes: [] };
  grown.nodes.splice(1, 0, { id: 'K-LP-E-C1' }, { id: 'MC-E-all-the-same' });
  grown.edges.push({ from: 'MC-X-single-run', to: 'K-LP-E-C1' }, { from: 'K-LP-E-C2', type: 'requires', to: 'K-LP-E-C1' });
  grown.classified['ST-E-001'] = { kind: 'mechanism' };
  grown.pages.push({ id: 'lesson:E:a1p1', module: EVO_KEY, learning_points: ['LP-E-C1'] });
  assert.deepStrictEqual(stripEvo(grown), base);
  const changed = structuredClone(grown);
  changed.nodes[0].id = 'K-LP-F-C9';
  assert.notDeepStrictEqual(stripEvo(changed), base);
  const text = '{\n  "ST-F-001": { claim: "effect" },\n};\n';
  assert.equal(stripEvoLines(text.replace('};', '  "ST-E-001": { claim: "whole" },\n};')), text);
});
