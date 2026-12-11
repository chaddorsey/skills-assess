// Plan 022, units ER6, ER7 and ER10: what the built bundle holds
// (apps/activity/public/sim/evolution-readiness/, git-ignored; `npm run build:sim -- evolution-readiness`).
//
//   ER6   no bundle file is an upstream agent image (sha-256 listed under `agents/` in
//         fixtures/evolution-readiness/upstream-images.sha256), and every `images/agents/…` string
//         in the bundle's .js files names a file the bundle holds.
//   ER7   the same for `environments/`.
//   ER10  no bundle file is any upstream image, and every `images/…` string in the bundle's .js
//         and .css files names a file sprites.json lists.
//
// With no bundle every test skips and says so.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUNDLE = path.join(REPO, 'apps', 'activity', 'public', 'sim', 'evolution-readiness');
const skip = existsSync(path.join(BUNDLE, 'index.html')) ? false : `SKIPPED: no bundle at ${BUNDLE} (npm run build:sim -- evolution-readiness)`;

const walk = (dir) => readdirSync(dir).flatMap((f) => {
  const p = path.join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
const upstream = () => readFileSync(path.join(REPO, 'fixtures', 'evolution-readiness', 'upstream-images.sha256'), 'utf8')
  .split('\n').filter(Boolean).map((l) => { const [sha, ...rest] = l.split(/\s+/); return { sha, file: rest.join(' ') }; });
const bundleShas = () => new Map(walk(BUNDLE).map((p) => [createHash('sha256').update(readFileSync(p)).digest('hex'), path.relative(BUNDLE, p)]));
// The `images/…` strings of the bundle's own code (vendor.js is the library: it names no image of ours).
const strings = (exts, re) => walk(BUNDLE)
  .filter((p) => exts.includes(path.extname(p)) && path.relative(BUNDLE, p) !== path.join('js', 'vendor.js'))
  .flatMap((p) => (readFileSync(p, 'utf8').match(re) ?? []).map((s) => ({ s, in: path.relative(BUNDLE, p) })));

const noUpstream = (under) => {
  const shas = bundleShas();
  const hits = upstream().filter((u) => (under ? u.file.startsWith(under) : true) && shas.has(u.sha)).map((u) => `${shas.get(u.sha)} is upstream's ${u.file}`);
  assert.deepEqual(hits, []);
};
const allExist = (re) => {
  const found = strings(['.js'], re);
  assert.ok(found.length > 0, 'no such string in the bundle at all');
  // A string with no extension is the start of a path a model completes (`"images/environments/dam-" + n + ".png"`):
  // some bundle file must begin with it.
  const files = walk(BUNDLE).map((p) => path.relative(BUNDLE, p));
  const there = (s) => (/\.[a-z]+$/.test(s) ? existsSync(path.join(BUNDLE, s)) : files.some((f) => f.startsWith(s)));
  const missing = found.filter(({ s }) => !there(s)).map(({ s, in: f }) => `${s} (in ${f})`);
  assert.deepEqual([...new Set(missing)], []);
};

test('the list of upstream images has 131 entries, some under each of agents/, environments/ and ui/', () => {
  const u = upstream();
  assert.equal(u.length, 131);
  for (const dir of ['agents/', 'environments/', 'ui/']) assert.ok(u.some((x) => x.file.startsWith(dir)), dir);
});

test('ER6: no bundle file is an upstream agent image', { skip }, () => noUpstream('agents/'));
test('ER6: every images/agents/… string in the bundle\'s .js files names a file in the bundle', { skip }, () => allExist(/images\/agents\/[^"']+/g));

// Plan 022, unit ER7.
test('ER7: no bundle file is an upstream environment image', { skip }, () => noUpstream('environments/'));
test('ER7: every images/environments/… string in the bundle\'s .js files names a file in the bundle', { skip }, () => allExist(/images\/environments\/[^"']+/g));
test('ER7: the bundle\'s images/ holds exactly what sprites.json lists, each under its group', { skip }, () => {
  const index = JSON.parse(readFileSync(path.join(REPO, 'assets', 'evolution-readiness', 'sprites', 'sprites.json'), 'utf8'));
  const want = Object.entries(index.files).map(([f, e]) => path.join(e.group, f)).sort();
  const have = walk(path.join(BUNDLE, 'images')).map((p) => path.relative(path.join(BUNDLE, 'images'), p)).sort();
  assert.deepEqual(have, want);
});

// Plan 022, unit ER10.
test('ER10: no bundle file is any upstream image', { skip }, () => noUpstream(null));
test('ER10: every images/… string in the bundle\'s .js and .css files names a file sprites.json lists', { skip }, () => {
  const index = JSON.parse(readFileSync(path.join(REPO, 'assets', 'evolution-readiness', 'sprites', 'sprites.json'), 'utf8'));
  const listed = Object.entries(index.files).map(([f, e]) => `images/${e.group}/${f}`);
  const found = strings(['.js', '.css'], /images\/[A-Za-z0-9_./-]+/g);
  assert.ok(found.length > 0);
  // As above: a string with no extension is the start of a path a model completes.
  const ok = (s) => (/\.[a-z]+$/.test(s) ? listed.includes(s) : listed.some((f) => f.startsWith(s)));
  assert.deepEqual([...new Set(found.filter(({ s }) => !ok(s)).map(({ s, in: f }) => `${s} (in ${f})`))], []);
});
