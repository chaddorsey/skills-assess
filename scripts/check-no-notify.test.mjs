import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const GUARD = path.join(path.dirname(fileURLToPath(import.meta.url)), 'check-no-notify.mjs');
// Built from parts so this file never contains the needles itself.
const HOST_BAD = 'logger.' + 'concord' + '.org';
const PUSH_BAD = 'https://github' + '.com/concord' + '-consortium/wildfire-model.git';

const run = (root) => spawnSync('node', [GUARD, root], { encoding: 'utf8' });
const tmp = () => mkdtempSync(path.join(tmpdir(), 'hazbot-guard-'));
const git = (cwd, ...a) => execFileSync('git', ['-C', cwd, ...a], { stdio: 'ignore' });

test('a clean workspace passes', () => {
  const root = tmp();
  mkdirSync(path.join(root, 'packages', 'x'), { recursive: true });
  writeFileSync(path.join(root, 'packages', 'x', 'a.ts'), 'export const a = 1;\n');
  git(root, 'init', '-q');
  git(root, 'remote', 'add', 'origin', PUSH_BAD);
  git(root, 'remote', 'set-url', '--push', 'origin', 'DISABLED-no-push');
  const r = run(root);
  assert.equal(r.status, 0, r.stderr);
});

test('a nested clone with a real push url fails the guard and is named', () => {
  const root = tmp();
  const clone = path.join(root, 'upstream', 'wildfire-model');
  mkdirSync(clone, { recursive: true });
  git(clone, 'init', '-q');
  git(clone, 'remote', 'add', 'origin', PUSH_BAD); // push url defaults to the fetch url
  const r = run(root);
  assert.notEqual(r.status, 0);
  assert.ok(r.stderr.includes(clone), r.stderr);
  assert.ok(r.stderr.includes('push url'), r.stderr);
});

test('a host file containing a Concord logging host fails the guard and is named', () => {
  const root = tmp();
  mkdirSync(path.join(root, 'apps', 'activity', 'src'), { recursive: true });
  const bad = path.join(root, 'apps', 'activity', 'src', 'x.ts');
  writeFileSync(bad, `fetch("https://${HOST_BAD}/log");\n`);
  const r = run(root);
  assert.notEqual(r.status, 0);
  assert.ok(r.stderr.includes(bad), r.stderr);
});

test('the same string inside the built simulation, upstream, docs, or node_modules is ignored', () => {
  const root = tmp();
  for (const d of [
    'apps/activity/public/sim', 'apps/activity/public/sim/wildfire-model', 'apps/activity/public/sim/flooding-model/js',
    'apps/activity/dist/sim', 'apps/activity/dist/sim/wildfire-model', 'upstream/wildfire-model/src', 'docs',
    'packages/p/node_modules/q'
  ]) {
    mkdirSync(path.join(root, d), { recursive: true });
    writeFileSync(path.join(root, d, 'f.js'), `x("${HOST_BAD}")\n`);
  }
  const r = run(root);
  assert.equal(r.status, 0, r.stderr);
});

test('binary files are not scanned', () => {
  const root = tmp();
  mkdirSync(path.join(root, 'assets'), { recursive: true });
  writeFileSync(path.join(root, 'assets', 'b.bin'), Buffer.concat([Buffer.from([0, 1, 2]), Buffer.from(HOST_BAD)]));
  assert.equal(run(root).status, 0);
});

test('a folder named sim that is not directly under public or dist is still scanned', () => {
  const root = tmp();
  const dir = path.join(root, 'apps', 'activity', 'src', 'sims', 'sim');
  mkdirSync(dir, { recursive: true });
  const bad = path.join(dir, 'x.ts');
  writeFileSync(bad, `fetch("https://${HOST_BAD}/log");\n`);
  const r = run(root);
  assert.notEqual(r.status, 0);
  assert.ok(r.stderr.includes(bad), r.stderr);
});
