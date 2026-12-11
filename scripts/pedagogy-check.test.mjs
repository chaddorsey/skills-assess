import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkRegister } from './pedagogy-check.mjs';
import { urlsInText, cleanUrl } from './pedagogy/lib.mjs';

const CHECK = path.join(path.dirname(fileURLToPath(import.meta.url)), 'pedagogy-check.mjs');

test('the repository stores pass the check', () => {
  const r = spawnSync('node', [CHECK], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
});

test('URL extraction trims punctuation and unbalanced brackets', () => {
  assert.equal(cleanUrl('https://a.example/x).'), 'https://a.example/x');
  assert.equal(cleanUrl('https://en.wikipedia.org/wiki/A_(b)'), 'https://en.wikipedia.org/wiki/A_(b)');
  assert.deepEqual(urlsInText('see <a href="https://a.example/p?q=1&amp;r=2">x</a>'), ['https://a.example/p?q=1&r=2']);
});

test('a scanned URL missing from the register fails P0', () => {
  const errs = checkRegister(['https://a.example/'], [{ id: 'U001', url: 'https://b.example/', state: 'not fetched', extra: '' }]);
  assert.equal(errs.length, 1);
  assert.match(errs[0], /not a register row/);
});

test('after P2, a row left "not fetched" fails, and "not available" needs a status', () => {
  const rows = [
    { id: 'U001', url: 'https://a.example/', state: 'not fetched', extra: '' },
    { id: 'U002', url: 'https://b.example/', state: 'not available', extra: '' },
    { id: 'U003', url: 'https://c.example/', state: 'not available', extra: 'HTTP 404' },
  ];
  const errs = checkRegister(['https://a.example/', 'https://b.example/', 'https://c.example/'], rows, { p2: true });
  assert.equal(errs.length, 2);
});

test('P4: an anchor or action not in the code fails the surface check', async () => {
  const { checkSurface } = await import('./pedagogy-check.mjs');
  const { readFileSync } = await import('node:fs');
  const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const readFile = (f) => readFileSync(path.join(ROOT, f), 'utf8');
  const surface = JSON.parse(readFile('docs/pedagogy/store/surface.json'));
  assert.deepEqual(checkSurface(surface, readFile), []);
  const bad = structuredClone(surface);
  bad.sims['flooding-model'].anchors.push('no-such-anchor');
  bad.sims['flooding-model'].actions.fly = { tier: 'indicate', works: true };
  const errs = checkSurface(bad, readFile);
  assert.ok(errs.some((e) => e.includes('no-such-anchor')), errs.join('\n'));
  assert.ok(errs.some((e) => e.includes('"fly"')), errs.join('\n'));
});

test('P8: a dangling edge and a statement tied to two nodes both fail', async () => {
  const { checkGraphs } = await import('./pedagogy-check.mjs');
  const surface = { surface_ids: [], sims: { 'flooding-model': { anchors: ['rain-intensity'], regions: [], graph_series: [], actions: { pointAt: { works: true } } } } };
  const lesson = { pages: [{ id: 'lesson:F:a2p1' }], learning_points: [{ id: 'LP-F-C1' }] };
  const k = { nodes: [], edges: [{ from: 'K-a', type: 'requires', to: 'K-b' }] };
  const mc = { nodes: [], edges: [] };
  const st = { statements: [{ id: 'ST-1', knowledge: 'K-a', misconception: 'MC-a', responses: ['wonder and test'], basis: 'inferred', source: 'x', inferred_from: 'y' }] };
  const errs = checkGraphs(k, mc, st, surface, lesson, () => '');
  assert.ok(errs.some((e) => /dangling knowledge edge/.test(e)), errs.join('\n'));
  assert.ok(errs.some((e) => /exactly one node/.test(e)), errs.join('\n'));
});

test('P10: an operate action or an unknown target fails the scaffold check', async () => {
  const { checkScaffolds } = await import('./pedagogy-check.mjs');
  const surface = { surface_ids: ['prompt'], sims: { 'flooding-model': { pages: ['a2p1'], anchors: ['rain-intensity'], regions: [], graph_series: [], actions: { pointAt: { works: true }, operate: { works: false } } } } };
  const lesson = { pages: [{ id: 'lesson:F:a2p1', module: 'flooding-model' }] };
  const sc = { cards: [{ page: 'lesson:F:a2p1', ladder: [{ rung: 'glance', target: 'no-such', action: 'pointAt', withdraw: 'x' }, { rung: 'tell', target: 'rain-intensity', action: 'operate', withdraw: 'x' }] }] };
  const errs = checkScaffolds(sc, surface, lesson, { entries: [] }, { nodes: [] }, { statements: [] });
  assert.ok(errs.some((e) => /no-such/.test(e)), errs.join('\n'));
  assert.ok(errs.some((e) => /operates the simulation/.test(e)), errs.join('\n'));
});

test('C1: claim-kinds.json must cover statements.json exactly, each id once, with one of five kinds', async () => {
  const { checkClaimKinds } = await import('./pedagogy-check.mjs');
  const st = { statements: [{ id: 'ST-1' }, { id: 'ST-2' }, { id: 'ST-3' }] };
  const ck = {
    kinds: Object.fromEntries(['effect', 'condition', 'interaction', 'mechanism', 'whole'].map((k) => [k, { evidence: 'x' }])),
    unclassified_about: { procedure: 'x' },
    classified: { 'ST-1': { kind: 'effect', reason: 'r' }, 'ST-2': { kind: 'cause', reason: 'r' }, 'ST-9': { kind: 'whole', reason: 'r' } },
    unclassified: { 'ST-1': { about: 'procedure', reason: 'r' } },
  };
  const errs = checkClaimKinds(ck, st);
  assert.ok(errs.some((e) => /ST-3 is in statements.json but not/.test(e)), errs.join('\n'));
  assert.ok(errs.some((e) => /ST-9, which is not in statements.json/.test(e)), errs.join('\n'));
  assert.ok(errs.some((e) => /ST-1 is both/.test(e)), errs.join('\n'));
  assert.ok(errs.some((e) => /ST-2 kind "cause"/.test(e)), errs.join('\n'));
});

test('C1: a cell naming an unknown entry kind, or a needs missing from the closing list, fails', async () => {
  const { checkCtEvidence, evidenceKindsOf } = await import('./pedagogy-check.mjs');
  const { readFileSync } = await import('node:fs');
  const { render } = await import('./pedagogy-ct-evidence.mjs');
  const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const readFile = (f) => readFileSync(path.join(ROOT, f), 'utf8');
  const j = (f) => JSON.parse(readFile(f));
  const ev = j('docs/pedagogy/store/authored/ct-evidence.json');
  const inputs = { ev, claimKinds: j('docs/pedagogy/store/authored/claim-kinds.json'), statements: j('docs/pedagogy/store/statements.json') };
  const kinds = evidenceKindsOf(readFile('packages/contracts/src/evidence.ts'));
  assert.ok(kinds.includes('statement') && kinds.includes('student-event'));
  const md = render(inputs);
  assert.deepEqual(checkCtEvidence(ev, kinds, md, md, readFile), []);
  const bad = structuredClone(ev);
  const cell = bad.sims['flooding-model'].matrix['critical-thinking']['1.2'];
  cell.entry_kinds = ['no-such-kind'];
  bad.sims['flooding-model'].matrix['systems-reasoning'].S1.example = 'a run that was set up wrong';
  const errs = checkCtEvidence(bad, kinds, md, md, readFile);
  assert.ok(errs.some((e) => /entry kind "no-such-kind"/.test(e)), errs.join('\n'));
  assert.ok(errs.some((e) => /forbidden word "wrong"/.test(e)), errs.join('\n'));
  const cut = md.replace(/^- `needs:flood-words`.*$/m, '');
  const errs2 = checkCtEvidence(ev, kinds, cut, md, readFile);
  assert.ok(errs2.some((e) => /needs "flood-words" is in the closing list 0 times/.test(e)), errs2.join('\n'));
  assert.ok(errs2.some((e) => /not current/.test(e)), errs2.join('\n'));
});

test('P12: a needs marker listed twice, or not at all, fails', async () => {
  const { checkGaps, collectNeeds } = await import('./pedagogy-check.mjs');
  const markers = collectNeeds([{ a: 'needs:x', b: { needs: 'y' } }]);
  assert.deepEqual([...markers].sort(), ['needs:x', 'needs:y']);
  assert.equal(checkGaps('`needs:x` `needs:x`', markers).length, 2);
});

// Plan 023, unit EC2: the Evolution Readiness lines E1 (every store PROPOSED, nothing approved by the owner) and E2
// (ids, pages in the page table, the reading bar of D9). The 21 lines before them are unchanged.
test('E1: a PROPOSED store passes; an approved mark anywhere in it fails', async () => {
  const { checkEvoStore } = await import('./pedagogy-check.mjs');
  const ok = { _about: 'x', status: 'PROPOSED', claims: [{ id: 'ST-E-001', reviewed_by_owner: false }], triads: [{ approved: false }], rows: [{ status: 'draft' }] };
  assert.deepEqual(checkEvoStore('claims-evo.json', ok), []);
  const bad = (f) => { const d = structuredClone(ok); f(d); return checkEvoStore('claims-evo.json', d).join('\n'); };
  assert.match(bad((d) => { d.status = 'APPROVED'; }), /not PROPOSED/);
  assert.match(bad((d) => { d.claims[0].reviewed_by_owner = true; }), /\.claims\[0\]\.reviewed_by_owner is true/);
  assert.match(bad((d) => { d.triads[0].approved = true; }), /\.triads\[0\]\.approved is true/);
  assert.match(bad((d) => { d.rows[0].status = 'approved'; }), /\.rows\[0\]\.status is "approved"/);
  assert.match(bad((d) => { d.rows[0].decision = 'approve'; }), /decision is "approve"/);
  assert.match(bad((d) => { d.claims[0].approvedBy = 'x'; }), /only the owner approves/);
  assert.match(bad((d) => { delete d._about; }), /no _about/);
  // Plan 026, unit S2: with a reader of the repository's files, a row approved with the owner's mark on record (a sheet
  // under docs/completion/ that exists and names the row) is the one exception; without the mark it is still a problem.
  const { readFileSync } = await import('node:fs');
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  const sheet = 'docs/completion/026-OWNER-ANSWERS-2026-12-10.md';
  const row = (id, by) => ({ ...ok, rows: [{ id, status: 'approved', approvedBy: by }] });
  assert.deepEqual(checkEvoStore('scaffold-wording-evo.json', row('W16-film-time', { sheet, answer: 'row W16-film-time: choice a' }), read), []);
  assert.match(checkEvoStore('scaffold-wording-evo.json', row('W16-film-time', { sheet, answer: 'row W16-film-time: choice a' })).join('\n'), /only the owner approves/);
  assert.match(checkEvoStore('scaffold-wording-evo.json', row('W16-title-run', { sheet, answer: 'row W16-title-run: choice a' }), read).join('\n'), /\.rows\[0\]\.status is "approved"/);
  assert.match(checkEvoStore('scaffold-wording-evo.json', row('W16-film-time', { sheet: 'x', answer: 'row W16-film-time: a' }), read).join('\n'), /only the owner approves/);
});

test('E2: ST-E ids, lesson:E: pages of the page table, and the reading bar', async () => {
  const { checkEvoReading } = await import('./pedagogy-check.mjs');
  const st = (text, pages = ['lesson:E:a1p3'], id = 'ST-E-001') => ({ statements: [{ id, text, pages }] });
  assert.deepEqual(checkEvoReading({ statements: [] }, { questions: [] }), []);
  assert.deepEqual(checkEvoReading(st('A plant needs light.'), { questions: [{ text: 'Why does a plant grow well here?' }] }), []);
  assert.match(checkEvoReading(st('A plant needs light.', ['lesson:E:a11p1']), { questions: [] }).join('\n'), /is not lesson:E:/);
  assert.match(checkEvoReading(st('A plant needs light.', ['a1p3']), { questions: [] }).join('\n'), /is not lesson:E:/);
  assert.match(checkEvoReading(st('A plant needs light.', [], 'ST-E-1'), { questions: [] }).join('\n'), /is not ST-E-<nnn>/);
  const long = `${Array.from({ length: 26 }, () => 'cat').join(' ')}.`;
  assert.match(checkEvoReading(st(long), { questions: [] }).join('\n'), /26 words/);
  assert.match(checkEvoReading(st('Photosynthesis transforms sunlight.'), { questions: [] }).join('\n'), /mean readability index/);
  assert.match(checkEvoReading({ statements: [] }, { questions: [{ text: long }] }).join('\n'), /questions-evo\.json: 26 words/);
});

// Plan 028, unit SQ: the owner's one reading exception (plan 028 section 8b, CQ-E-a4's full real question). Honoured
// only when it names the question's exact text and its quote is in its source file (read through readFile); otherwise
// it is itself a problem and the bar applies. The real store passes with the exception and fails without it.
test('E2 (plan 028 SQ): an owner reading exception exempts exactly its text, only with the owner\'s words on disk', async () => {
  const { readFileSync } = await import('node:fs');
  const { checkEvoReading, EVO_READING_BAR } = await import('./pedagogy-check.mjs');
  const { ER_PAGE_TABLE } = await import('../packages/contracts/src/sims/evolution-readiness-page-table.ts');
  const long = `${Array.from({ length: 20 }, () => 'catch').join(' ')}?`; // 20 words, 120 characters
  const files = { 'plan.md': 'the owner said: keep the long one' };
  const read = (f) => { if (!(f in files)) throw new Error('no file'); return files[f]; };
  const q = (x) => ({ questions: [{ id: 'CQ-E-a4', text: long, ownerReadingException: x }] });
  const ok = { text: long, source: 'plan.md', quote: 'keep the long one' };
  const none = { statements: [] };
  assert.deepEqual(checkEvoReading(none, q(ok), ER_PAGE_TABLE, EVO_READING_BAR, read), []);
  assert.match(checkEvoReading(none, q(ok)).join('\n'), /120 characters/); // no reader: no exception
  assert.match(checkEvoReading(none, q({ ...ok, quote: 'not said' }), ER_PAGE_TABLE, EVO_READING_BAR, read).join('\n'), /ownerReadingException does not name its text/);
  assert.match(checkEvoReading(none, q({ ...ok, text: 'other' }), ER_PAGE_TABLE, EVO_READING_BAR, read).join('\n'), /120 characters/);
  const rootRead = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  const store = JSON.parse(rootRead('docs/pedagogy/store/authored/questions-evo.json'));
  assert.deepEqual(checkEvoReading(none, store, ER_PAGE_TABLE, EVO_READING_BAR, rootRead), []);
  // Plan 028, unit AP2 (named edit; was ['CQ-E-a4'] and, without a reader, /131 characters/): the owner edited CQ-E-a4's
  // student form in round 2 to 103 characters, so its exception is removed and no question needs one; the mechanism
  // stays (the synthetic cases above).
  assert.deepEqual(store.questions.filter((x) => x.ownerReadingException).map((x) => x.id), []);
  assert.deepEqual(checkEvoReading(none, store), []);
});

// Plan 023, unit EC5: six new lines name the -evo files, after the 23 lines before them, which print unchanged (the
// first 21 equal the block docs/completion/023-EC2.md saved before EC2's first edit).
test('EC5: the 21 old lines print as EC2 saved them; G1, G3, G2, G4, G6 and G8 lines name the -evo files, ok', async () => {
  const { readFileSync } = await import('node:fs');
  const r = spawnSync('node', [CHECK, '--list'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const lines = r.stdout.split('\n');
  const ec2 = readFileSync(path.join(path.dirname(CHECK), '..', 'docs', 'completion', '023-EC2.md'), 'utf8').split('\n');
  const start = ec2.indexOf('ok   P0 register covers every scanned URL');
  assert.deepEqual(lines.slice(0, 21), ec2.slice(start, start + 21));
  // Orchestrator, at the merge of EC5 after EC8 (was: lines.slice(23, 29), and 29 checks): EC8 added the line E8, so the
  // six lines are found by their names, in order, wherever later units' lines put them.
  const evo = lines.filter((l) => /^ok   G\d+ [a-z-]+-evo\.(json|ts):/.test(l)).slice(0, 6);
  const want = ['ok   G1 claims-evo.json:', 'ok   G3 reveal-evo.json:', 'ok   G2 gaps-evo.json:', 'ok   G4 dependencies-evo.json:', 'ok   G6 claim-map-evo.ts:', 'ok   G8 claim-paths-evo.ts:'];
  assert.equal(evo.length, want.length);
  want.forEach((w, i) => assert.ok(evo[i].startsWith(w), `${evo[i]} starts with ${w}`));
  assert.match(r.stdout, /pedagogy-check: \d+ check\(s\) passed, 0 skipped/);
});

// Plan 023, unit EC6: one new line, G13 naming triads-evo.json, ok; the old G13 line (wildfire and flood) is among the
// 21 that print as EC2 saved them, and the line count grows by one for it.
test('EC6: a G13 line names triads-evo.json, ok, after the old G13 line, which is unchanged', async () => {
  const { readFileSync } = await import('node:fs');
  const r = spawnSync('node', [CHECK, '--list'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const lines = r.stdout.split('\n');
  const ec2 = readFileSync(path.join(path.dirname(CHECK), '..', 'docs', 'completion', '023-EC2.md'), 'utf8').split('\n');
  const start = ec2.indexOf('ok   P0 register covers every scanned URL');
  assert.deepEqual(lines.slice(0, 21), ec2.slice(start, start + 21));
  const g13 = lines.filter((l) => /^\S+\s+G13 /.test(l));
  assert.equal(g13.length, 2);
  assert.ok(g13[0].startsWith('ok   G13 triads-wildfire.json and triads-flood.json:'), g13[0]);
  assert.ok(lines.indexOf(g13[0]) < 21);
  assert.ok(g13[1].startsWith('ok   G13 triads-evo.json:'), g13[1]);
  assert.match(g13[1], /every claim record served by a triad or given a reason/);
  assert.match(g13[1], /triads-evo\.ts and sign-wordings-evo\.ts are what the generators write/);
});
