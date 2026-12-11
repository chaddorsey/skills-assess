// Plan 023, unit EC1: the Evolution Readiness curriculum inventory against its sources.
//  - curriculum-provisional.json: shape, the 21 pages of plan 023 section 2.1, evidence and confidence;
//  - inputs/messages.json: every string occurs in the pinned model source (whitespace normalised);
//  - inputs/model-rules/<id>.md: every fenced quotation equals the lines it names in the clone;
//  - CURRICULUM.md: the headings, PROVISIONAL in the first paragraph, the paper's file or the failed fetch;
//  - scripts/er-curriculum-reconcile.mjs: ABSENT with no export; a synthetic export that moves one page.
// Without the clone (npm run upstream:sync -- evolution-readiness) the clone checks skip and say so.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { incarnationIds } from './er-curriculum-reconcile.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SIMS = path.join(REPO, 'docs/sims/evolution-readiness');
const CLONE = path.join(REPO, 'upstream/evolution-readiness');
const MODELS = path.join(CLONE, 'interactives/models');
const SCRIPT = path.join(REPO, 'scripts/er-curriculum-reconcile.mjs');
const skip = existsSync(MODELS) ? false : `no clone at ${CLONE}: run npm run upstream:sync -- evolution-readiness`;
const IDS = incarnationIds();
const PROV = JSON.parse(readFileSync(path.join(SIMS, 'curriculum-provisional.json'), 'utf8'));
const norm = (s) => s.replace(/\s+/g, ' ').trim();

// Plan 023 section 2.1: page id -> incarnation (the 21 pages) and the three outside the sequence.
const SECTION_2_1 = {
  a1p3: 'five-sunlight-one-plant', a1p4: 'five-sunlight-three-plants-graph',
  a2p2: 'field-three-plants-breed-true', a2p7: 'three-sunlight', a3p2: 'three-sunlight', a4p2: 'field-one-plant-one-sunlight',
  a3p5: 'field-one-plant-variation', a4p3: 'mountain-sunlight-variation',
  a5p2: 'five-water-three-plants', a5p4: 'field-water-one-plant-variation', a6p2: 'rabbit-controllable',
  a6p4: 'rabbit-controllable-multi', a7p3: 'grass-variation', a7p5: 'grass-rabbits-variation',
  a8p4: 'dam-plants-rabbits', a8p6: 'dam-plants-rabbits-reverse', a9p4: 'hawk-controllable',
  a9p5: 'hawk-rabbit-evolution', a10p5: 'super-model-no-foxes', a10p8: 'super-model-foxes-open', a10p9: 'super-model-foxes-open',
};

test('the incarnation list is the contract\'s 24', () => { assert.equal(IDS.length, 24); });

test('curriculum-provisional.json: status, 10 activities, 21 pages of section 2.1, evidence and confidence', () => {
  const state = JSON.parse(readFileSync(path.join(SIMS, 'inputs/STATE.json'), 'utf8')).state;
  assert.equal(PROV.status, state === 'PRESENT' ? 'FROM-EXPORT' : 'PROVISIONAL');
  assert.deepEqual(PROV.activities.map((a) => a.number), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(PROV.pages.length, 21);
  assert.deepEqual(Object.fromEntries(PROV.pages.map((p) => [p.id, p.incarnation])), SECTION_2_1);
  assert.equal(new Set(PROV.pages.map((p) => p.incarnation)).size, 19); // plan 028 RN: three-sunlight and super-model-foxes-open each stand on two pages
  for (const p of PROV.pages) {
    assert.ok(IDS.includes(p.incarnation), p.id);
    assert.ok(['high', 'medium'].includes(p.confidence), p.id);
    assert.ok(p.evidence && p.evidence.path && p.evidence.locator, `${p.id} evidence`);
    assert.ok(existsSync(path.join(REPO, p.evidence.path)), `${p.id} evidence path exists`);
    assert.equal(p.provisional, true);
    assert.equal(p.id.match(/^a(\d+)p(\d+)$/)[1], String(p.activity));
  }
  for (const a of PROV.activities) assert.deepEqual(a.pages, PROV.pages.filter((p) => p.activity === a.number).map((p) => p.id));
  assert.deepEqual(PROV.page_order, PROV.pages.filter((p) => !p.open).map((p) => p.id));
  assert.deepEqual([...PROV.not_in_sequence].sort(), IDS.filter((i) => !PROV.pages.some((p) => p.incarnation === i)).sort());
});

test('messages.json: every string occurs in the pinned model source', { skip }, () => {
  const M = JSON.parse(readFileSync(path.join(SIMS, 'inputs/messages.json'), 'utf8'));
  assert.deepEqual(Object.keys(M.incarnations).sort(), [...IDS].sort());
  const all = norm(readdirSync(MODELS).filter((f) => f.endsWith('.coffee')).map((f) => readFileSync(path.join(MODELS, f), 'utf8')).join('\n'));
  let n = 0;
  for (const [id, v] of Object.entries(M.incarnations)) {
    const file = path.join(CLONE, v.model_file);
    assert.ok(existsSync(file), `${id}: ${v.model_file}`);
    const src = norm(readFileSync(file, 'utf8'));
    for (const s of v.strings) {
      assert.ok(s.text.length > 0, id);
      assert.ok(all.includes(norm(s.text)), `${id}: not in models/: ${s.text}`);
      assert.ok(src.includes(norm(s.text)), `${id}: not in ${v.model_file}: ${s.text}`);
      n++;
    }
  }
  assert.ok(n >= 40, `only ${n} strings`);
});

test('messages.json: a spot check of the strings the plan names', { skip }, () => {
  const M = JSON.parse(readFileSync(path.join(SIMS, 'inputs/messages.json'), 'utf8')).incarnations;
  const has = (id, t) => M[id].strings.some((s) => s.text.includes(t));
  assert.ok(has('mountain-sunlight-variation', 'Great job! The mountains grew slowly enough so that the plants could evolve.'));
  assert.ok(has('hawk-controllable', 'You caught #{@whiteEaten} white rabbits and #{@brownEaten} brown rabbits.'));
  assert.ok(has('hawk-controllable', 'Take a picture of the graph. Then continue on.'));
});

test('model-rules: the 21 curriculum incarnations, every fenced quotation equals the clone', { skip }, () => {
  const dir = path.join(SIMS, 'inputs/model-rules');
  // Plan 028 INT2 (was every page's incarnation, 21 then): since plan 028 RN, 19 distinct incarnations stand on the 21
  // pages and the two of the dropped pages (provisional a1p2, provisional a4p2; now in not_in_sequence) keep their rules files.
  const want = [...new Set([...PROV.pages.map((p) => p.incarnation), 'five-sunlight-three-plants', 'mountain-sunlight-variation-chart'])].sort();
  assert.deepEqual(readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.md$/, '')).sort(), want);
  let blocks = 0;
  for (const id of want) {
    const text = readFileSync(path.join(dir, `${id}.md`), 'utf8');
    assert.ok(/PROVISIONAL/.test(text.split('\n')[0]), `${id}: first line says PROVISIONAL`);
    const re = /```coffee path=(\S+) lines=(\d+)-(\d+)\n([\s\S]*?)\n```/g;
    let m; let k = 0;
    while ((m = re.exec(text))) {
      const [, p, a, b, body] = m; const lines = readFileSync(path.join(CLONE, p), 'utf8').split('\n');
      assert.ok(Number(b) <= lines.length && Number(a) >= 1, `${id}: ${p}:${a}-${b}`);
      assert.equal(body, lines.slice(Number(a) - 1, Number(b)).join('\n'), `${id}: ${p}:${a}-${b}`);
      k++; blocks++;
    }
    assert.ok(k >= 2, `${id}: ${k} quotations`);
    assert.equal((text.match(/```/g) || []).length, k * 2, `${id}: every fence is a checked quotation`);
  }
  assert.ok(blocks >= 60);
});

test('CURRICULUM.md: headings, PROVISIONAL, the paper', () => {
  const t = readFileSync(path.join(SIMS, 'CURRICULUM.md'), 'utf8');
  const heads = t.split('\n').filter((l) => /^#{2,3} /.test(l)).map((l) => l.replace(/^#+ /, ''));
  const want = ['0 ', '1 ', '1a ', '2 ', '3 ', '4 ', '5 ', '6 '];
  want.forEach((w, i) => assert.ok(heads[i] && heads[i].startsWith(w), `heading ${i}: ${heads[i]}`));
  assert.equal(heads.length, 8);
  assert.match(heads[0], /What the curriculum is and how it was found/);
  assert.match(heads[1], /Activities and pages/);
  assert.match(heads[2], /Exact page URLs and what each model switches on/);
  assert.match(heads[3], /Simulation pages/);
  assert.match(heads[4], /How the experience progresses/);
  assert.match(heads[5], /Simulation source and version/);
  assert.match(heads[6], /Teacher materials/);
  assert.match(heads[7], /Sources read, and what was not retrieved/);
  const first = t.split(/\n\s*\n/).find((p) => !p.startsWith('#'));
  assert.match(first, /PROVISIONAL/);
  const paper = path.join(REPO, 'docs/inputs/papers/horwitz-2013-evolution-readiness.txt');
  if (existsSync(paper)) {
    const p = readFileSync(paper, 'utf8');
    assert.ok(p.includes('Virtual Greenhouse') && p.includes('Experiment with Ecosystems'));
  } else {
    const log = readFileSync(path.join(REPO, 'docs/pedagogy/fetch-log.tsv'), 'utf8');
    assert.ok(log.split('\n').some((l) => l.includes('link.springer.com/article/10.1186/1936-6434-6-21') && !/\t200\t\d+\t\S/.test(l)), 'a failed row in the fetch log');
    const sec6 = t.slice(t.indexOf('## 6 '));
    assert.match(sec6, /could not be fetched|not retrieved|not saved/);
  }
});

// A synthetic export built from the provisional table, in the shape of a sequence export.
function syntheticExport(move) {
  const acts = PROV.activities.map((a) => ({ name: a.title, pages: [] }));
  // The moved page goes to the end of its new activity, so no other page changes position.
  const ordered = [...PROV.pages.filter((p) => !(move && move.id === p.id)), ...PROV.pages.filter((p) => move && move.id === p.id)];
  for (const p of ordered) {
    const to = move && move.id === p.id ? move.toActivity : p.activity;
    acts[to - 1].pages.push({ name: p.id, sections: [{ embeddables: [{ type: 'MwInteractive', url: `https://example.invalid/sim/evolution-readiness/index.html?model=${p.incarnation}` }] }] });
  }
  return { activities: acts };
}
function run(dir) {
  const out = path.join(dir, 'RECONCILE.md');
  const r = spawnSync(process.execPath, [SCRIPT, '--inputs', dir, '--out', out], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout, md: existsSync(out) ? readFileSync(out, 'utf8') : null };
}

test('reconcile: ABSENT with an empty inputs folder, exit 0; and with the repo\'s own inputs while STATE says ABSENT', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'er-rec-'));
  const r = run(dir);
  assert.equal(r.code, 0); assert.match(r.out, /^ABSENT/); assert.equal(r.md, null);
  const state = JSON.parse(readFileSync(path.join(SIMS, 'inputs/STATE.json'), 'utf8')).state;
  if (state === 'ABSENT') {
    const real = spawnSync(process.execPath, [SCRIPT], { encoding: 'utf8', cwd: REPO });
    assert.equal(real.status, 0); assert.match(real.stdout, /ABSENT/);
  }
});

test('reconcile: a synthetic export equal to the table is all `same`, exit 0', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'er-rec-'));
  writeFileSync(path.join(dir, 'concord-sequence-1.json'), JSON.stringify(syntheticExport(null)));
  const r = run(dir);
  assert.equal(r.code, 0, r.out);
  assert.equal(r.out.trim().split('\n').filter((l) => l.startsWith('same\t')).length, 21);
});

test('reconcile: a synthetic export that moves one page exits 3 with one `moved` line', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'er-rec-'));
  writeFileSync(path.join(dir, 'concord-sequence-1.json'), JSON.stringify(syntheticExport({ id: 'a5p4', toActivity: 3 })));
  const r = run(dir);
  assert.equal(r.code, 3, r.out);
  const lines = r.out.trim().split('\n');
  assert.equal(lines.filter((l) => l.startsWith('moved\t')).length, 1);
  assert.match(lines.find((l) => l.startsWith('moved\t')), /^moved\ta5p4\tfield-water-one-plant-variation\t/);
  assert.equal(lines.filter((l) => l.startsWith('same\t')).length, 20);
  assert.match(r.md, /moved 1/);
});

test('reconcile: a missing page and a new page are reported', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'er-rec-'));
  const ex = syntheticExport(null);
  ex.activities[0].pages.pop();
  ex.activities[0].pages.push({ name: 'extra', sections: [{ embeddables: [{ type: 'MwInteractive', url: 'https://example.invalid/x?model=dam-plants' }] }] });
  writeFileSync(path.join(dir, 'concord-sequence-1.json'), JSON.stringify(ex));
  const r = run(dir);
  assert.equal(r.code, 3);
  assert.match(r.out, /^missing\ta1p4\t/m);
  assert.match(r.out, /^new\t-\tdam-plants\t/m);
});

test('reconcile (plan 028 TE): activity-level exports are numbered by ACTIVITY-ORDER.json, not guessed', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'er-rec-'));
  // Plan 028 INT2 (was written for the provisional ids, where field-one-plant-one-sunlight was provisional a3p1 in activity 3; after
  // the rename both of export 20's models are in activity 4, so the tie is now export 10's): export 10 holds
  // three-sunlight (first on a2p7, activity 2) and field-one-plant-variation (a3p5, activity 3): guessing ties to 2.
  const act = (id, incs) => ({ id, pages: incs.map((inc) => ({ name: inc, sections: [{ embeddables: [{ type: 'MwInteractive', url: `https://example.invalid/populations/${inc}.html` }] }] })) });
  writeFileSync(path.join(dir, 'concord-activity-20.json'), JSON.stringify(act(20, ['field-one-plant-one-sunlight', 'mountain-sunlight-variation'])));
  writeFileSync(path.join(dir, 'concord-activity-10.json'), JSON.stringify(act(10, ['three-sunlight', 'field-one-plant-variation'])));
  const guessed = run(dir).out;
  assert.match(guessed, /^moved\ta3p5\tfield-one-plant-variation\tactivity 3 position 2 -> activity 2 position 2$/m);
  writeFileSync(path.join(dir, 'ACTIVITY-ORDER.json'), JSON.stringify({ order: [1, 2, 10, 20] }));
  const r = run(dir);
  assert.equal(r.code, 3);
  assert.match(r.out, /^same\ta3p2\tthree-sunlight\tactivity 3, position 1$/m);
  assert.match(r.out, /^same\ta3p5\tfield-one-plant-variation\tactivity 3, position 2$/m);
  assert.match(r.out, /^same\ta4p2\tfield-one-plant-one-sunlight\tactivity 4, position 1$/m);
  assert.match(r.out, /^missing\ta2p7\tthree-sunlight\t/m);
  assert.match(r.md, /numbered by `ACTIVITY-ORDER.json`/);
});

test('reconcile (plan 028 INT2): an incarnation on two pages is matched in its own activity first', () => {
  // three-sunlight stands on a2p7 and a3p2. Without a2p7's embed, a3p2 still matches its own (activity 3) and a2p7 is
  // the page reported missing; a first-come match would have moved a2p7 to activity 3 and called a3p2 missing.
  const dir = mkdtempSync(path.join(os.tmpdir(), 'er-rec-'));
  const ex = syntheticExport(null);
  const a2 = ex.activities[1];
  a2.pages = a2.pages.filter((p) => p.name !== 'a2p7');
  writeFileSync(path.join(dir, 'concord-sequence-1.json'), JSON.stringify(ex));
  const r = run(dir);
  assert.equal(r.code, 3, r.out);
  const lines = r.out.trim().split('\n');
  assert.deepEqual(lines.filter((l) => !l.startsWith('same\t')).map((l) => l.split('\t').slice(0, 2).join(' ')), ['missing a2p7']);
  assert.match(r.out, /^same\ta3p2\tthree-sunlight\tactivity 3, position 1$/m);
  assert.equal(lines.filter((l) => l.startsWith('same\t')).length, 20);
});
