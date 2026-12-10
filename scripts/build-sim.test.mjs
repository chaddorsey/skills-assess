// Offline tests for build-sim (plan 004, unit S2). The script is copied into a throwaway
// repo root with its own upstream.lock.json and fake clones, so nothing here touches the
// real apps/activity/public/sim/ or runs a real install.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ER_COMPILE_COPY, LAB_STATIC, compiledSources, installBundle, installCompiled, resolveBuild } from './build-sim.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..');
const SHA = 'a'.repeat(40);

// A repo root holding copies of the two scripts, a lock with two keys, and for each key
// a fake clone whose `build:webpack` writes dist/index.html naming the key. Its
// node_modules stamp matches its lock, so the script skips `npm ci` (no network).
const makeRoot = () => {
  // realpath: on macOS the temp dir is a symlink, and the script runs its main only when
  // argv[1] equals its own resolved path.
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'hazbot-build-sim-')));
  mkdirSync(path.join(root, 'scripts'));
  for (const f of ['build-sim.mjs', 'upstream-sync.mjs']) copyFileSync(path.join(HERE, f), path.join(root, 'scripts', f));
  const lock = {};
  for (const key of ['sim-a', 'sim-b']) {
    lock[key] = { url: `https://example.invalid/${key}.git`, commit: SHA };
    const clone = path.join(root, 'upstream', key);
    mkdirSync(path.join(clone, 'node_modules'), { recursive: true });
    const build = `node -e "require('fs').mkdirSync('dist',{recursive:true});require('fs').writeFileSync('dist/index.html','${key}')"`;
    writeFileSync(path.join(clone, 'package.json'), JSON.stringify({ name: key, private: true, scripts: { 'build:webpack': build } }));
    const lockText = JSON.stringify({ name: key, lockfileVersion: 3 });
    writeFileSync(path.join(clone, 'package-lock.json'), lockText);
    writeFileSync(path.join(clone, 'node_modules', '.hazbot-lock-hash'), createHash('sha256').update(lockText).digest('hex'));
  }
  writeFileSync(path.join(root, 'upstream.lock.json'), JSON.stringify(lock));
  return root;
};
const build = (root, ...args) =>
  spawnSync('node', [path.join(root, 'scripts', 'build-sim.mjs'), ...args], { encoding: 'utf8', env: { ...process.env, HAZBOT_UPSTREAM: '' } });
const simDir = (root) => path.join(root, 'apps', 'activity', 'public', 'sim');

test('no key means wildfire-model, written to public/sim/wildfire-model/', () => {
  const r = resolveBuild(REPO, undefined);
  assert.equal(r.ok, true);
  assert.equal(r.key, 'wildfire-model');
  assert.equal(r.outDir, path.join(REPO, 'apps', 'activity', 'public', 'sim', 'wildfire-model'));
});

test('a key not in upstream.lock.json is refused, naming the key', () => {
  for (const key of ['nope', '', '../x', 'constructor']) {
    const r = resolveBuild(REPO, key);
    assert.equal(r.ok, false, key);
    assert.ok(r.message.includes(`"${key}"`), r.message);
  }
});

test('the script with an unknown key exits non-zero and writes nothing', () => {
  const root = makeRoot();
  const r = build(root, 'nope');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /"nope" is not an entry of upstream\.lock\.json/);
  assert.equal(existsSync(path.join(root, 'apps')), false);
});

test('building one key writes only its folder and leaves another key in place', () => {
  const root = makeRoot();
  const a = build(root, 'sim-a');
  assert.equal(a.status, 0, a.stderr);
  assert.equal(readFileSync(path.join(simDir(root), 'sim-a', 'index.html'), 'utf8'), 'sim-a');
  const b = build(root, 'sim-b');
  assert.equal(b.status, 0, b.stderr);
  assert.deepEqual(readdirSync(simDir(root)).sort(), ['sim-a', 'sim-b']);
  assert.equal(readFileSync(path.join(simDir(root), 'sim-a', 'index.html'), 'utf8'), 'sim-a');
  assert.equal(readFileSync(path.join(simDir(root), 'sim-b', 'index.html'), 'utf8'), 'sim-b');
  // Rebuilding a key replaces its folder: a stale file in it goes.
  writeFileSync(path.join(simDir(root), 'sim-a', 'stale.js'), '');
  assert.equal(build(root, 'sim-a').status, 0);
  assert.deepEqual(readdirSync(path.join(simDir(root), 'sim-a')), ['index.html']);
  assert.deepEqual(readdirSync(simDir(root)).sort(), ['sim-a', 'sim-b']);
});

test('a key in the lock with no clone exits non-zero and writes nothing', () => {
  const root = makeRoot();
  const lock = JSON.parse(readFileSync(path.join(root, 'upstream.lock.json'), 'utf8'));
  lock['sim-c'] = { url: 'https://example.invalid/c.git', commit: SHA };
  writeFileSync(path.join(root, 'upstream.lock.json'), JSON.stringify(lock));
  const r = build(root, 'sim-c');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /no clone at/);
  assert.equal(existsSync(path.join(root, 'apps')), false);
});

test('installBundle replaces only the target folder', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'hazbot-install-'));
  const dist = path.join(root, 'dist');
  mkdirSync(dist);
  writeFileSync(path.join(dist, 'index.html'), 'new');
  const other = path.join(root, 'sim', 'other');
  mkdirSync(other, { recursive: true });
  writeFileSync(path.join(other, 'index.html'), 'other');
  installBundle(dist, path.join(root, 'sim', 'mine'));
  assert.equal(readFileSync(path.join(root, 'sim', 'mine', 'index.html'), 'utf8'), 'new');
  assert.equal(readFileSync(path.join(other, 'index.html'), 'utf8'), 'other');
});

// Plan 004, unit S11: per-key install and build options, and the non-simulation lock entry.

test('wildfire keeps its install and build; Connected Bio installs without scripts', () => {
  const w = resolveBuild(REPO, undefined);
  assert.deepEqual([w.installArgs, w.buildArgs, w.cleanDist], [['ci'], ['run', 'build:webpack'], false]);
  const c = resolveBuild(REPO, 'connected-bio-spaces');
  assert.equal(c.ok, true);
  assert.equal(c.cloneDir, path.join(REPO, 'upstream', 'connected-bio-spaces'));
  assert.equal(c.outDir, path.join(REPO, 'apps', 'activity', 'public', 'sim', 'connected-bio-spaces'));
  assert.deepEqual([c.installArgs, c.buildArgs, c.cleanDist], [['ci', '--ignore-scripts'], ['run', 'build:webpack'], true]);
  // A key with no entry in the options table gets the default (flood is built that way).
  const f = resolveBuild(REPO, 'flooding-model');
  assert.deepEqual([f.installArgs, f.buildArgs], [['ci'], ['run', 'build:webpack']]);
});

test('coachmarks is a lock entry but not a simulation: refused, nothing written', () => {
  const r = resolveBuild(REPO, 'coachmarks');
  assert.equal(r.ok, false);
  assert.match(r.message, /"coachmarks" is a lock entry but not a simulation/);
  const root = makeRoot();
  const lock = JSON.parse(readFileSync(path.join(root, 'upstream.lock.json'), 'utf8'));
  lock.coachmarks = { url: 'https://example.invalid/coachmarks.git', commit: SHA };
  writeFileSync(path.join(root, 'upstream.lock.json'), JSON.stringify(lock));
  mkdirSync(path.join(root, 'upstream', 'coachmarks'), { recursive: true });
  const b = build(root, 'coachmarks');
  assert.notEqual(b.status, 0);
  assert.match(b.stderr, /not a simulation/);
  assert.equal(existsSync(path.join(root, 'apps')), false);
});

// A root whose `npm` is a stand-in that records its arguments, so the install step
// runs (no node_modules stamp) without touching the network.
test('the script runs each key\'s own npm commands, and Connected Bio starts from an empty dist', () => {
  const root = makeRoot();
  const bin = path.join(root, 'bin');
  mkdirSync(bin);
  const npmLog = path.join(root, 'npm.log');
  writeFileSync(path.join(bin, 'npm'), [
    '#!/usr/bin/env node',
    "const fs = require('fs');",
    `fs.appendFileSync(${JSON.stringify(npmLog)}, process.cwd().split('/').pop() + ': ' + process.argv.slice(2).join(' ') + '\\n');`,
    "if (process.argv[2] === 'run') { fs.mkdirSync('dist', { recursive: true }); fs.writeFileSync('dist/index.html', 'x'); fs.writeFileSync('dist/fresh.js', 'x'); }",
    ''
  ].join('\n'));
  chmodSync(path.join(bin, 'npm'), 0o755);
  const lock = JSON.parse(readFileSync(path.join(root, 'upstream.lock.json'), 'utf8'));
  for (const key of ['wildfire-model', 'connected-bio-spaces']) {
    lock[key] = { url: `https://example.invalid/${key}.git`, commit: SHA };
    const clone = path.join(root, 'upstream', key);
    mkdirSync(path.join(clone, 'dist'), { recursive: true });
    mkdirSync(path.join(clone, 'node_modules'), { recursive: true });
    writeFileSync(path.join(clone, 'package.json'), '{}');
    writeFileSync(path.join(clone, 'package-lock.json'), '{}');
    writeFileSync(path.join(clone, 'dist', 'stale.js'), 'old');
  }
  writeFileSync(path.join(root, 'upstream.lock.json'), JSON.stringify(lock));
  const env = { ...process.env, HAZBOT_UPSTREAM: '', PATH: `${bin}${path.delimiter}${process.env.PATH}` };
  for (const key of ['wildfire-model', 'connected-bio-spaces']) {
    const r = spawnSync('node', [path.join(root, 'scripts', 'build-sim.mjs'), key], { encoding: 'utf8', env });
    assert.equal(r.status, 0, r.stderr + r.stdout);
  }
  assert.equal(readFileSync(npmLog, 'utf8'), [
    'wildfire-model: ci', 'wildfire-model: run build:webpack',
    'connected-bio-spaces: ci --ignore-scripts', 'connected-bio-spaces: run build:webpack', ''
  ].join('\n'));
  // Wildfire's dist is not emptied (behaviour unchanged); Connected Bio's is.
  assert.deepEqual(readdirSync(path.join(simDir(root), 'wildfire-model')).sort(), ['fresh.js', 'index.html', 'stale.js']);
  assert.deepEqual(readdirSync(path.join(simDir(root), 'connected-bio-spaces')).sort(), ['fresh.js', 'index.html']);
});

// Plan 016, unit L0: the Lab water model is a static copy (no install, no build), and its two
// reference entries are not simulations.
test('lab copies the pinned model files and our shell; no npm runs', () => {
  const r = resolveBuild(REPO, 'lab');
  assert.equal(r.ok, true);
  assert.equal(r.staticCopy, LAB_STATIC);
  assert.equal(r.outDir, path.join(REPO, 'apps', 'activity', 'public', 'sim', 'lab'));
  for (const ref of ['lab-interactives-site', 'lab-framework']) {
    const x = resolveBuild(REPO, ref);
    assert.equal(x.ok, false, ref);
    assert.match(x.message, /is a lock entry but not a simulation/);
  }
});

const makeLabRoot = (pageHtml) => {
  const root = makeRoot();
  const lock = JSON.parse(readFileSync(path.join(root, 'upstream.lock.json'), 'utf8'));
  lock.lab = { url: 'https://example.invalid/lab.git', commit: SHA };
  writeFileSync(path.join(root, 'upstream.lock.json'), JSON.stringify(lock));
  const clone = path.join(root, 'upstream', 'lab');
  for (const p of LAB_STATIC.fromClone) {
    const full = path.join(clone, p);
    if (/\.[a-z]+$/.test(p) || p.endsWith('LICENSE')) {
      mkdirSync(path.dirname(full), { recursive: true });
      writeFileSync(full, p.endsWith('.html') ? pageHtml : p);
    } else {
      mkdirSync(full, { recursive: true });
      writeFileSync(path.join(full, 'f.txt'), p);
    }
  }
  // A submodule's .git file and a file not listed: neither is copied.
  writeFileSync(path.join(clone, 'lib', 'iframe-phone', '.git'), 'gitdir: x');
  mkdirSync(path.join(clone, 'lib', 'iframe-phone', 'dist', '.git'), { recursive: true });
  writeFileSync(path.join(clone, 'water', 'index-hi-res.html'), 'not copied');
  const shell = path.join(root, LAB_STATIC.fromRepo);
  mkdirSync(shell, { recursive: true });
  writeFileSync(path.join(shell, 'index.html'), 'shell');
  writeFileSync(path.join(shell, 'core.js'), 'core');
  writeFileSync(path.join(shell, 'core.d.ts'), 'types');
  const defs = path.join(root, LAB_STATIC.definitions.from);
  mkdirSync(defs, { recursive: true });
  writeFileSync(path.join(defs, 'water-table.json'), '{}');
  return root;
};

test('the lab build writes the listed files and the shell, without .git or type declarations', () => {
  const root = makeLabRoot('<script src="../air-pollution/bower_components/jquery/dist/jquery.min.js"></script>');
  const r = build(root, 'lab');
  assert.equal(r.status, 0, r.stderr);
  const out = path.join(simDir(root), 'lab');
  assert.equal(readFileSync(path.join(out, 'index.html'), 'utf8'), 'shell');
  assert.equal(existsSync(path.join(out, 'core.js')), true);
  assert.equal(existsSync(path.join(out, 'core.d.ts')), false);
  assert.equal(existsSync(path.join(out, 'interactives', 'water-table.json')), true);
  for (const p of LAB_STATIC.fromClone) assert.equal(existsSync(path.join(out, p)), true, p);
  assert.equal(existsSync(path.join(out, 'lib', 'iframe-phone', 'dist', '.git')), false);
  assert.equal(existsSync(path.join(out, 'water', 'index-hi-res.html')), false);
});

test('an unpatched model page (a CDN url) is refused and nothing is written', () => {
  const root = makeLabRoot('<script src="//ajax.googleapis.com/ajax/libs/jquery/1.11.3/jquery.min.js"></script>');
  const r = build(root, 'lab');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /still loads from a CDN/);
  assert.equal(existsSync(path.join(simDir(root), 'lab')), false);
});

// Plan 022, unit ER0 (K1, K4): Evolution Readiness is compiled and copied (no Brunch, no Bower);
// populations-js is a reference entry, refused as coachmarks is.
test('evolution-readiness builds by compileCopy; populations-js is not a simulation', () => {
  const r = resolveBuild(REPO, 'evolution-readiness');
  assert.equal(r.ok, true);
  assert.equal(r.compileCopy, ER_COMPILE_COPY);
  assert.equal(r.cloneDir, path.join(REPO, 'upstream', 'evolution-readiness'));
  assert.equal(r.outDir, path.join(REPO, 'apps', 'activity', 'public', 'sim', 'evolution-readiness'));
  const p = resolveBuild(REPO, 'populations-js');
  assert.equal(p.ok, false);
  assert.match(p.message, /"populations-js" is a lock entry but not a simulation/);
});

// A throwaway root with a manifest naming two scripts, a fake clone holding them and a vendor.js,
// and the real compiler (tools/populations-build), reached by a relative path from the root.
const TOOL = path.join(REPO, 'tools', 'populations-build');
const toolMissing = existsSync(path.join(TOOL, 'node_modules', 'coffee-script')) ? false : 'tools/populations-build is not installed (npm ci there)';
const makeErRoot = () => {
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'hazbot-er-')));
  const clone = path.join(root, 'clone');
  mkdirSync(path.join(clone, 'interactives', 'models'), { recursive: true });
  mkdirSync(path.join(clone, 'interactives', 'species'), { recursive: true });
  writeFileSync(path.join(clone, 'interactives', 'models', 'm.coffee'), 'x = require "species/s"\nwindow.model = {x}\n');
  writeFileSync(path.join(clone, 'interactives', 'models', 'not-loaded.coffee'), 'y = 1\n');
  writeFileSync(path.join(clone, 'interactives', 'species', 's.coffee'), 'require.register "species/s", (exports, require, module) ->\n  module.exports = 1\n');
  writeFileSync(path.join(clone, 'vendor.js'), '// vendor\n');
  mkdirSync(path.join(root, 'm'));
  writeFileSync(path.join(root, 'm', 'incarnations.json'), JSON.stringify({ incarnations: [{ id: 'a', scripts: ['species/s.js', 'models/m.js'] }, { id: 'b', scripts: ['models/m.js'] }] }));
  const spec = { ...ER_COMPILE_COPY, tool: path.relative(root, TOOL), manifest: 'm/incarnations.json' };
  return { root, clone, spec, out: path.join(root, 'out') };
};

test('a compileCopy build compiles exactly the scripts the manifest names and copies vendor.js byte for byte', { skip: toolMissing }, () => {
  const { root, clone, spec, out } = makeErRoot();
  assert.deepEqual(compiledSources(root, spec), ['species/s.coffee', 'models/m.coffee']);
  mkdirSync(out);
  writeFileSync(path.join(out, 'stale.js'), '');
  assert.deepEqual(installCompiled(root, clone, spec, out), ['species/s.js', 'models/m.js']);
  assert.deepEqual(readdirSync(out).sort(), ['js', 'models', 'species']);
  assert.deepEqual(readdirSync(path.join(out, 'models')), ['m.js']);
  assert.equal(readFileSync(path.join(out, 'js', 'vendor.js'), 'utf8'), '// vendor\n');
  assert.match(readFileSync(path.join(out, 'species', 's.js'), 'utf8'), /require\.register\("species\/s", function\(exports, require, module\)/);
  const first = readFileSync(path.join(out, 'models', 'm.js'));
  installCompiled(root, clone, spec, out);
  assert.ok(first.equals(readFileSync(path.join(out, 'models', 'm.js'))), 'a second build gives the same bytes');
});

test('a compileCopy build with a script missing in the clone throws and writes nothing', { skip: toolMissing }, () => {
  const { root, clone, spec, out } = makeErRoot();
  rmSync(path.join(clone, 'interactives', 'species', 's.coffee'));
  assert.throws(() => installCompiled(root, clone, spec, out), /missing in the clone: species\/s\.coffee/);
  assert.equal(existsSync(out), false);
});
