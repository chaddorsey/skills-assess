// Offline tests for upstream-sync: everything runs against throwaway local git repos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, copyFileSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { syncUpstream, readLock, DISABLED_PUSH_URL } from './upstream-sync.mjs';

const ID = {
  GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@invalid', GIT_AUTHOR_DATE: '2020-01-01T00:00:00Z',
  GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@invalid', GIT_COMMITTER_DATE: '2020-01-01T00:00:00Z'
};
const git = (cwd, ...args) =>
  execFileSync('git', ['-C', cwd, '-c', 'commit.gpgsign=false', ...args], {
    encoding: 'utf8', env: { ...process.env, ...ID }, stdio: ['ignore', 'pipe', 'pipe']
  }).trim();

// Builds: a local "upstream" repo with one commit, plus a patches dir holding a
// series of two valid patches and (optionally) one that cannot apply.
const makeWorld = () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'hazbot-sync-'));
  const origin = path.join(dir, 'origin');
  mkdirSync(origin);
  git(origin, 'init', '-q', '-b', 'main');
  writeFileSync(path.join(origin, 'a.txt'), 'one\ntwo\nthree\n');
  writeFileSync(path.join(origin, 'b.txt'), 'alpha\nbeta\n');
  git(origin, 'add', '.');
  git(origin, 'commit', '-q', '-m', 'base');
  const commit = git(origin, 'rev-parse', 'HEAD');
  // A later upstream commit that the pin must ignore.
  writeFileSync(path.join(origin, 'a.txt'), 'later\n');
  git(origin, 'commit', '-q', '-am', 'later');

  const work = path.join(dir, 'work');
  git(dir, 'clone', '-q', origin, work);
  git(work, 'checkout', '-q', '--detach', commit);
  const patchesDir = path.join(dir, 'patches');
  mkdirSync(patchesDir);
  writeFileSync(path.join(work, 'a.txt'), 'one\nTWO\nthree\n');
  git(work, 'commit', '-q', '-am', 'first');
  writeFileSync(path.join(work, 'b.txt'), 'alpha\nBETA\n');
  git(work, 'commit', '-q', '-am', 'second');
  const out = git(work, 'format-patch', '-2', '-o', patchesDir);
  const files = out.split('\n').map((p) => path.basename(p));
  return { dir, origin, commit, patchesDir, files, cloneDir: path.join(dir, 'clone') };
};

const opts = (w) => ({ cloneDir: w.cloneDir, patchesDir: w.patchesDir, url: w.origin, commit: w.commit });

test('sync leaves HEAD at the locked commit plus the series', () => {
  const w = makeWorld();
  const r = syncUpstream(opts(w));
  assert.equal(r.cloned, true);
  assert.deepEqual(r.applied, w.files);
  assert.equal(git(w.cloneDir, 'rev-parse', 'HEAD~2'), w.commit);
  assert.equal(git(w.cloneDir, 'rev-list', '--count', `${w.commit}..HEAD`), '2');
  assert.equal(readFileSync(path.join(w.cloneDir, 'a.txt'), 'utf8'), 'one\nTWO\nthree\n');
  assert.equal(readFileSync(path.join(w.cloneDir, 'b.txt'), 'utf8'), 'alpha\nBETA\n');
  assert.equal(git(w.cloneDir, 'remote', 'get-url', '--push', 'origin'), DISABLED_PUSH_URL);
});

test('sync twice yields the identical HEAD sha, and does not fetch when the pin is present', () => {
  const w = makeWorld();
  const a = syncUpstream(opts(w));
  const b = syncUpstream(opts(w));
  assert.equal(a.head, b.head);
  assert.equal(b.fetched, false);
  assert.equal(b.cloned, false);
  // Dirty state is cleaned on the next sync; ignored dirs survive.
  writeFileSync(path.join(w.cloneDir, 'a.txt'), 'dirty\n');
  writeFileSync(path.join(w.cloneDir, 'stray.txt'), 'x\n');
  const c = syncUpstream(opts(w));
  assert.equal(c.head, a.head);
});

// Unit E1 (pedagogical engine plan): the real series has three patches. A third
// valid patch, numbered after the first two, is applied last, on top of them.
test('a three-patch series applies in file-name order, reproducibly', () => {
  const w = makeWorld();
  const third = path.join(w.patchesDir, '0003-third.patch');
  writeFileSync(third, [
    'From 0000000000000000000000000000000000000000 Mon Sep 17 00:00:00 2001',
    'From: t <t@invalid>', 'Date: Wed, 1 Jan 2020 00:00:00 +0000', 'Subject: [PATCH] third', '', '---',
    'diff --git a/a.txt b/a.txt', '--- a/a.txt', '+++ b/a.txt', '@@ -1,3 +1,3 @@', ' one', '-TWO', '+2', ' three', '-- ', '2.0', ''
  ].join('\n'));
  const a = syncUpstream(opts(w));
  assert.deepEqual(a.applied, [...w.files, '0003-third.patch']);
  assert.equal(git(w.cloneDir, 'rev-list', '--count', `${w.commit}..HEAD`), '3');
  assert.equal(readFileSync(path.join(w.cloneDir, 'a.txt'), 'utf8'), 'one\n2\nthree\n');
  assert.equal(syncUpstream(opts(w)).head, a.head);
});

test('a patch that does not apply fails sync, names the file, and leaves the clone at the pin', () => {
  const w = makeWorld();
  // Third patch edits a line the first patch already changed, so it cannot apply.
  const bad = path.join(w.patchesDir, '0003-conflicting.patch');
  writeFileSync(bad, [
    'From 0000000000000000000000000000000000000000 Mon Sep 17 00:00:00 2001',
    'From: t <t@invalid>', 'Date: Wed, 1 Jan 2020 00:00:00 +0000', 'Subject: [PATCH] conflicting', '', '---',
    ' a.txt | 2 +-', ' 1 file changed, 1 insertion(+), 1 deletion(-)', '',
    'diff --git a/a.txt b/a.txt', '--- a/a.txt', '+++ b/a.txt', '@@ -1,3 +1,3 @@', ' one', '-two', '+NOPE', ' three', '-- ', '2.0', ''
  ].join('\n'));
  assert.throws(() => syncUpstream(opts(w)), (e) => {
    assert.match(e.message, /0003-conflicting\.patch/);
    return true;
  });
  assert.equal(git(w.cloneDir, 'rev-parse', 'HEAD'), w.commit);
  assert.equal(git(w.cloneDir, 'status', '--porcelain'), '');
  // A fixed series syncs cleanly afterwards.
  rmSync(bad);
  assert.equal(syncUpstream(opts(w)).applied.length, 2);
});

// Plan 004, unit S11 (K10): the Connected Bio series is exactly two patches, and each stays
// inside the files K10 names. Read from disk, so no clone and no network is needed.
const CBIO_PATCHES = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'patches', 'connected-bio-spaces');
const patchFiles = (name) =>
  readFileSync(path.join(CBIO_PATCHES, name), 'utf8').split('\n')
    .filter((l) => l.startsWith('diff --git ')).map((l) => l.split(' b/')[1]);
const addedLines = (name) =>
  readFileSync(path.join(CBIO_PATCHES, name), 'utf8').split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++'));

test('connected-bio-spaces has exactly the two patches K10 names', () => {
  assert.deepEqual(readdirSync(CBIO_PATCHES).sort(), ['0001-build-on-current-node.patch', '0002-log-student-actions.patch']);
});

test('patch 0001 touches only package.json, package-lock.json and three Sass files, and swaps node-sass for dart-sass', () => {
  assert.deepEqual(patchFiles('0001-build-on-current-node.patch').sort(), [
    'package-lock.json', 'package.json',
    'src/components/spaces/breeding/breeding-view.pea.sass',
    'src/components/spaces/organisms/chromosome-viewer.sass',
    'src/components/spaces/organisms/organisms-container.sass'
  ]);
  assert.ok(addedLines('0001-build-on-current-node.patch').includes('+    "node-sass": "npm:sass@^1.108.2",'));
});

test('patch 0002 touches only src/index.tsx, forwards the allow-list, and exposes nothing on window', () => {
  const name = '0002-log-student-actions.patch';
  assert.deepEqual(patchFiles(name), ['src/index.tsx']);
  const added = addedLines(name).join('\n');
  assert.match(added, /phone\.post\("log", \{action: `\$\{storeName\}\.\$\{call\.name\}`, data: \{path: call\.path, args: call\.args\}\}\)/);
  // Dropped by omission: chart ticks, view heights, hovers, mode side effects.
  for (const noise of ['addDataPoint', 'setViewHeight', 'setHoveredOrganelle', 'setHoveredZoomTarget', 'setPaused', 'deselectMouse']) {
    assert.equal(added.includes(`"${noise}"`), false, noise);
  }
  // The population model's play, pause and reset, and a student move from each of the other stores, are kept.
  for (const kept of ['"togglePlay"', '"play"', '"pause"', '"reset"', '"setInvestigationPanelSpace"', '"addCollectedMouse"', '"breedLitter"', '"addSubstance"']) {
    assert.ok(added.includes(kept), kept);
  }
  assert.equal(/window/.test(added), false, 'the stores are not exposed on window');
});

// Plan 016, unit L0: a lock entry may name the submodules it needs, by path, with an https url
// (the Lab water model's repository declares agentscript at a git:// url GitHub no longer serves).
// Only the named submodules are checked out, each at the commit the superproject records.
const makeSubmoduleWorld = () => {
  const w = makeWorld();
  const subs = {};
  for (const name of ['lib-a', 'lib-b']) {
    const sub = path.join(w.dir, name);
    mkdirSync(sub);
    git(sub, 'init', '-q', '-b', 'main');
    writeFileSync(path.join(sub, 'x.txt'), `${name} one\n`);
    git(sub, 'add', '.');
    git(sub, 'commit', '-q', '-m', 'one');
    subs[name] = { dir: sub, first: git(sub, 'rev-parse', 'HEAD') };
    writeFileSync(path.join(sub, 'x.txt'), `${name} two\n`);
    git(sub, 'commit', '-q', '-am', 'two');
  }
  // The superproject records each submodule at its FIRST commit, under a url nobody can reach.
  const work = path.join(w.dir, 'super-work');
  git(w.dir, 'clone', '-q', w.origin, work);
  for (const name of ['lib-a', 'lib-b']) {
    execFileSync('git', ['-C', work, '-c', 'protocol.file.allow=always', 'submodule', 'add', '-q', subs[name].dir, `lib/${name}`], { env: { ...process.env, ...ID }, stdio: 'ignore' });
    git(path.join(work, 'lib', name), 'checkout', '-q', subs[name].first);
    git(work, 'config', '-f', '.gitmodules', `submodule.lib/${name}.url`, `git://unreachable.invalid/${name}.git`);
  }
  git(work, 'add', '.');
  git(work, 'commit', '-q', '-m', 'submodules');
  const commit = git(work, 'rev-parse', 'HEAD');
  git(work, 'push', '-q', w.origin, 'HEAD:refs/heads/with-subs');
  rmSync(w.patchesDir, { recursive: true });
  return { ...w, commit, subs };
};

test('named submodules are checked out at the recorded commits from the lock\'s urls; others stay absent', () => {
  const w = makeSubmoduleWorld();
  const o = { cloneDir: w.cloneDir, patchesDir: w.patchesDir, url: w.origin, commit: w.commit, submodules: { 'lib/lib-a': w.subs['lib-a'].dir } };
  const a = syncUpstream(o);
  assert.deepEqual(a.submoduleHeads, { 'lib/lib-a': w.subs['lib-a'].first });
  assert.equal(readFileSync(path.join(w.cloneDir, 'lib', 'lib-a', 'x.txt'), 'utf8'), 'lib-a one\n');
  assert.deepEqual(readdirSync(path.join(w.cloneDir, 'lib', 'lib-b')), []);
  assert.equal(git(path.join(w.cloneDir, 'lib', 'lib-a'), 'remote', 'get-url', '--push', 'origin'), DISABLED_PUSH_URL);
  // Twice: the same heads, and a dirtied submodule is cleaned.
  writeFileSync(path.join(w.cloneDir, 'lib', 'lib-a', 'x.txt'), 'dirty\n');
  const b = syncUpstream(o);
  assert.equal(b.head, a.head);
  assert.deepEqual(b.submoduleHeads, a.submoduleHeads);
  assert.equal(readFileSync(path.join(w.cloneDir, 'lib', 'lib-a', 'x.txt'), 'utf8'), 'lib-a one\n');
});

test('a submodule path that is not a submodule at the pin fails the sync, naming it', () => {
  const w = makeSubmoduleWorld();
  assert.throws(
    () => syncUpstream({ cloneDir: w.cloneDir, patchesDir: w.patchesDir, url: w.origin, commit: w.commit, submodules: { 'a.txt': w.subs['lib-a'].dir } }),
    /submodule a\.txt is not a submodule at HEAD/
  );
});

test('readLock accepts submodules only as relative paths to https urls', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'hazbot-lock-'));
  const lockPath = path.join(dir, 'lock.json');
  const sha = 'b'.repeat(40);
  const write = (submodules) => writeFileSync(lockPath, JSON.stringify({ k: { url: 'https://example.invalid/k.git', commit: sha, submodules } }));
  write({ 'lib/x': 'https://example.invalid/x.git' });
  assert.deepEqual(readLock(lockPath, 'k').submodules, { 'lib/x': 'https://example.invalid/x.git' });
  for (const bad of [{ 'lib/x': 'git://example.invalid/x.git' }, { '../x': 'https://example.invalid/x.git' }, ['lib/x'], null]) {
    write(bad);
    assert.throws(() => readLock(lockPath, 'k'), /submodules must map relative paths to https urls/);
  }
});

test('the real lock pins the Lab water model with exactly the three submodules its page loads', () => {
  const lock = JSON.parse(readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'upstream.lock.json'), 'utf8'));
  assert.equal(lock.lab.url, 'https://github.com/concord-consortium/agentscript-models.git');
  assert.equal(lock.lab.commit, 'bf713f1392aaf3da13dbe8cde1f3790b4fc5a84e');
  assert.deepEqual(Object.keys(lock.lab.submodules).sort(), ['lib/agentscript', 'lib/iframe-phone', 'lib/shutterbug.js']);
  assert.deepEqual(readdirSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'patches', 'lab')), ['0001-local-jquery.patch', '0002-seeded-draws.patch']); // Plan 016 L6 (named by the orchestrator, 2026-12-07; was ['0001-local-jquery.patch'])
});

// Plan 022, unit ER0 (K1): the Evolution Readiness models and, as a reference only, the library
// source, at the commits of plan 022 section 1. No patch exists yet (K6 names three, written later).
test('the real lock pins evolution-readiness and populations-js at plan 022\'s commits', () => {
  const lock = JSON.parse(readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'upstream.lock.json'), 'utf8'));
  assert.deepEqual(lock['evolution-readiness'], { url: 'https://github.com/concord-consortium/populations-models.git', commit: '867018e52db0fbb886c4e8dc91b96006390d94c6' });
  assert.deepEqual(lock['populations-js'], { url: 'https://github.com/concord-consortium/populations.js.git', commit: '604c76a026d185f57f4151dce77db85dc4061508' });
  assert.equal(readLock(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'upstream.lock.json'), 'evolution-readiness').commit, '867018e52db0fbb886c4e8dc91b96006390d94c6');
});
