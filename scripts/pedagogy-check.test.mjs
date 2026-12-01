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

test('P12: a needs marker listed twice, or not at all, fails', async () => {
  const { checkGaps, collectNeeds } = await import('./pedagogy-check.mjs');
  const markers = collectNeeds([{ a: 'needs:x', b: { needs: 'y' } }]);
  assert.deepEqual([...markers].sort(), ['needs:x', 'needs:y']);
  assert.equal(checkGaps('`needs:x` `needs:x`', markers).length, 2);
});
