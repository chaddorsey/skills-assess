#!/usr/bin/env node
// Builds one pinned, patched simulation and copies it to apps/activity/public/sim/<key>/.
// Usage: build-sim.mjs [key]; no key means wildfire-model. The key must be an entry of
// upstream.lock.json; anything else exits non-zero and writes nothing. Only that key's
// folder is replaced, so another key's bundle stays (plan 004, unit S2; K8).
// Run `npm run upstream:sync -- <key>` first. Toolchain quirks are handled here through
// environment variables and flags, never by editing upstream.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { DEFAULT_SIM, defaultPaths } from './upstream-sync.mjs';

const KEY_SHAPE = /^[a-z0-9-]+$/;

// Lock entries that are pinned upstream code but not simulations: nothing to build.
// `lab-interactives-site` and `lab-framework` are pinned references for the Lab water model
// (plan 016, unit L0): the two interactive definitions the shell carries verbatim, and the
// Lab code whose messages and log payloads the shell reproduces (docs/sims/lab/INVENTORY.md).
// `populations-js` is the populations.js library source, pinned for reference only (plan 022, K1):
// the Evolution Readiness models run on the built library committed in their own repository.
export const NOT_A_SIMULATION = ['coachmarks', 'lab-interactives-site', 'lab-framework', 'populations-js'];

// Plan 016, unit L0 (option A): the Lab water model has no install and no build. Its
// CoffeeScript compiles in the browser and AgentScript is committed built, so the bundle is
// a copy of the pinned, patched files the model page loads, plus our shell
// (apps/activity/src/sims/lab/shell/), which serves as the bundle's index.html.
export const LAB_STATIC = {
  fromClone: [
    'water/lab-embeddable.html', 'water/css', 'water/img', 'water/js', 'water/state/low-res',
    'lib/agentscript/agentscript.js', 'lib/agentscript/coffee-script.js', 'lib/agentscript/LICENSE',
    'lib/iframe-phone/dist', 'lib/iframe-phone/LICENSE', 'lib/shutterbug.js/dist',
    'lib/import-export.coffee', 'lib/well.coffee',
    // Named by patches/lab/0001-local-jquery.patch in place of the CDN copies.
    'air-pollution/bower_components/jquery/dist/jquery.min.js',
    'air-pollution/bower_components/jqueryui/ui/minified/jquery-ui.min.js',
    'air-pollution/bower_components/jqueryui/themes/smoothness'
  ],
  fromRepo: 'apps/activity/src/sims/lab/shell',
  // The two interactive definitions, verbatim copies of the pinned lab-interactives-site files.
  definitions: { from: 'docs/sims/lab/inputs/interactives', to: 'interactives' },
  // A model page that still names a CDN was not patched: refuse it.
  cdnPattern: /\/\/(code\.jquery\.com|ajax\.googleapis\.com)\//
};

// Install and build commands (arguments to npm, run in the clone) when a key needs more than
// the default. The default is wildfire's, unchanged. Connected Bio installs with scripts
// disabled: its native modules (canvas, cypress) do not build on current Node and are not
// needed for the browser build (CBIO inventory section A.2, rows 1 and 2).
// Its `build:webpack` does not empty dist/ (upstream's full `build` does, with lint), so
// hashed bundles from an earlier build would be copied too; it asks for dist/ to be removed first.
// Plan 022 (K4), unit ER0: the Evolution Readiness models need no Brunch, no Bower, no Jade.
// The build compiles, with CoffeeScript 1.7.1 from the tool package `tools/populations-build/`
// (its own package.json and lock; installed with `npm ci` there when its stamp is stale), exactly
// the model, species and environment files the incarnations' pages load (the union of `scripts`
// in the manifest; `models/hawk-rabbit-experiments` is loaded by no page and is not built), and
// copies the clone's committed library `vendor.js` byte for byte to `js/vendor.js`.
export const ER_COMPILE_COPY = {
  tool: 'tools/populations-build',
  manifest: 'apps/activity/src/sims/evolution-readiness/incarnations.json',
  source: 'interactives',
  vendor: { from: 'vendor.js', to: 'js/vendor.js' }
};

// Plan 022 (K5), unit ER1: our shell (apps/activity/src/sims/evolution-readiness/shell/, its
// index.html the bundle's page; tests are not copied). For the "before" pictures, IN ER1 TO ER5
// ONLY, the look is upstream's: the clone's `interactives/assets/images/` is copied to `images/`
// (the path the models name), and the original stylesheet, which `master` does not hold, is
// extracted from the 2018 `gh-pages` deploy commit to `css/upstream.css` (fetched anonymously
// through the clone when the object is absent). ER5 drops `upstreamCss`; ER6 and ER7 stop copying
// the images. Nothing upstream is copied into the repository itself: the bundle is git-ignored.
// Plan 022, unit ER5 (draft): `upstreamCss` is gone from the spec (was: {commit
// '706e1eb8594d68e1750519fbd0562a656f3675d8', path 'css/vendor.css', to 'css/upstream.css'}), so
// the bundle has no `css/upstream.css`: the look is the shell's tokens.css and shell.css. `icons`
// copies our hand-written SVG icons (assets/evolution-readiness/icons/*.svg, nothing else from
// that folder) to the bundle's `icons/`.
export const ER_SHELL = {
  fromRepo: 'apps/activity/src/sims/evolution-readiness/shell',
  // ER6: our redrawn sprites (assets/evolution-readiness/sprites/, listed in its sprites.json) go
  // to `images/<group>/<file>`: `images/agents/` and `images/environments/`. The clone's agent
  // images are no longer copied; until ER7 its environment images still are.
  sprites: { fromRepo: 'assets/evolution-readiness/sprites', index: 'sprites.json', to: 'images' },
  upstreamImages: { from: 'interactives/assets/images/environments', to: 'images/environments' },
  icons: { fromRepo: 'assets/evolution-readiness/icons', to: 'icons' }
};

const DEFAULT_BUILD = { installArgs: ['ci'], buildArgs: ['run', 'build:webpack'], cleanDist: false };
const BUILD_OPTIONS = {
  'connected-bio-spaces': { installArgs: ['ci', '--ignore-scripts'], cleanDist: true },
  lab: { staticCopy: LAB_STATIC },
  'evolution-readiness': { compileCopy: ER_COMPILE_COPY, shell: ER_SHELL }
};

// The clone to build and the folder to write, for `key` (null or undefined: the default).
// Returns {ok:false, message} for a key that is malformed or not in the lock file.
export const resolveBuild = (repoRoot, key) => {
  const name = key ?? DEFAULT_SIM;
  const { cloneDir, lockPath } = defaultPaths(repoRoot, name);
  if (!KEY_SHAPE.test(name)) return { ok: false, message: `bad simulation key "${name}"` };
  if (NOT_A_SIMULATION.includes(name)) {
    return { ok: false, message: `"${name}" is a lock entry but not a simulation; there is nothing to build` };
  }
  const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
  if (!Object.hasOwn(lock, name)) {
    return { ok: false, message: `"${name}" is not an entry of upstream.lock.json (entries: ${Object.keys(lock).join(', ')})` };
  }
  return { ok: true, key: name, cloneDir, ...DEFAULT_BUILD, ...BUILD_OPTIONS[name], outDir: path.join(repoRoot, 'apps', 'activity', 'public', 'sim', name) };
};

// Replaces `outDir` with a copy of `dist`, touching nothing beside it.
// Copies a static bundle (LAB_STATIC's shape) into `outDir`, replacing it; returns the
// copied paths. Writes nothing when a source is missing or the model page names a CDN.
export const installStatic = (repoRoot, cloneDir, spec, outDir) => {
  const missing = spec.fromClone.filter((p) => !existsSync(path.join(cloneDir, p)));
  const shell = path.join(repoRoot, spec.fromRepo);
  if (!existsSync(path.join(shell, 'index.html'))) missing.push(spec.fromRepo + '/index.html');
  if (spec.definitions && !existsSync(path.join(repoRoot, spec.definitions.from))) missing.push(spec.definitions.from);
  if (missing.length) throw new Error(`missing in the clone or the repo: ${missing.join(', ')}`);
  for (const p of spec.fromClone.filter((f) => f.endsWith('.html'))) {
    if (spec.cdnPattern.test(readFileSync(path.join(cloneDir, p), 'utf8'))) {
      throw new Error(`${p} still loads from a CDN: run npm run upstream:sync -- lab (patches/lab/)`);
    }
  }
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  const noGit = (src) => path.basename(src) !== '.git';
  for (const p of spec.fromClone) {
    mkdirSync(path.dirname(path.join(outDir, p)), { recursive: true });
    cpSync(path.join(cloneDir, p), path.join(outDir, p), { recursive: true, filter: noGit });
  }
  // Our shell: everything but type declarations.
  cpSync(shell, outDir, { recursive: true, filter: (src) => !src.endsWith('.d.ts') });
  if (spec.definitions) cpSync(path.join(repoRoot, spec.definitions.from), path.join(outDir, spec.definitions.to), { recursive: true });
  return spec.fromClone.slice();
};

// The coffee files a compileCopy build compiles: every script the manifest's incarnations
// load, each once, in first-seen order, as paths under the clone's `source` folder.
export const compiledSources = (repoRoot, spec) => {
  const manifest = JSON.parse(readFileSync(path.join(repoRoot, spec.manifest), 'utf8'));
  const seen = [];
  for (const inc of manifest.incarnations) {
    for (const s of inc.scripts) {
      const rel = s.replace(/\.js$/, '.coffee');
      if (!seen.includes(rel)) seen.push(rel);
    }
  }
  return seen;
};

// Builds a compileCopy bundle (ER_COMPILE_COPY's shape) into `outDir`, replacing it. Compiles
// into a temporary folder first, so a failure writes nothing. `ensureTool` installs the tool
// package when needed (the script passes one; tests pass a no-op). Returns the compiled paths.
export const installCompiled = (repoRoot, cloneDir, spec, outDir, ensureTool = () => {}) => {
  const rels = compiledSources(repoRoot, spec);
  const missing = rels.filter((r) => !existsSync(path.join(cloneDir, spec.source, r)));
  if (!existsSync(path.join(cloneDir, spec.vendor.from))) missing.push(spec.vendor.from);
  if (missing.length) throw new Error(`missing in the clone: ${missing.join(', ')}`);
  ensureTool();
  const tmp = mkdtempSync(path.join(tmpdir(), 'hazbot-er-build-'));
  try {
    execFileSync(process.execPath, [path.join(repoRoot, spec.tool, 'compile.mjs'), path.join(cloneDir, spec.source), tmp, ...rels],
      { stdio: ['ignore', 'inherit', 'inherit'] });
    mkdirSync(path.join(tmp, path.dirname(spec.vendor.to)), { recursive: true });
    cpSync(path.join(cloneDir, spec.vendor.from), path.join(tmp, spec.vendor.to));
    rmSync(outDir, { recursive: true, force: true });
    mkdirSync(path.dirname(outDir), { recursive: true });
    cpSync(tmp, outDir, { recursive: true });
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  return rels.map((r) => r.replace(/\.coffee$/, '.js'));
};

// Adds the Evolution Readiness shell (ER_SHELL's shape) to a compiled bundle in `outDir`: the
// shell's files but its tests and type declarations, then, when the spec names them, the clone's
// images and the extracted stylesheet. Returns the files written. Throws (writing nothing more)
// when the shell has no index.html, the images are missing, the stylesheet cannot be read, or
// (ER5) the spec names an icons folder that holds no .svg (a missing folder throws too).
export const installErShell = (repoRoot, cloneDir, spec, outDir, fetchCommit = fetchIntoClone) => {
  const shell = path.join(repoRoot, spec.fromRepo);
  if (!existsSync(path.join(shell, 'index.html'))) throw new Error(`missing in the repo: ${spec.fromRepo}/index.html`);
  let css = null;
  if (spec.upstreamCss) {
    const { commit, path: file } = spec.upstreamCss;
    const show = () => execFileSync('git', ['-C', cloneDir, 'show', `${commit}:${file}`], { stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
    try {
      css = show();
    } catch {
      fetchCommit(cloneDir, commit);
      css = show();
    }
  }
  if (spec.upstreamImages && !existsSync(path.join(cloneDir, spec.upstreamImages.from))) {
    throw new Error(`missing in the clone: ${spec.upstreamImages.from}`);
  }
  const icons = spec.icons ? readdirSync(path.join(repoRoot, spec.icons.fromRepo)).filter((f) => f.endsWith('.svg')).sort() : [];
  if (spec.icons && icons.length === 0) throw new Error(`no icon in the repo: ${spec.icons.fromRepo}/*.svg`);
  const written = [];
  const notTest = (src) => !/\.test\.ts$|\.d\.ts$/.test(src);
  cpSync(shell, outDir, { recursive: true, filter: notTest });
  written.push(...readdirSync(shell).filter((f) => notTest(f)));
  if (spec.upstreamImages) {
    const to = path.join(outDir, spec.upstreamImages.to);
    cpSync(path.join(cloneDir, spec.upstreamImages.from), to, { recursive: true, filter: (src) => path.basename(src) !== '.DS_Store' });
    written.push(spec.upstreamImages.to + '/');
  }
  if (spec.sprites) {
    // Only what sprites.json lists is copied, each file checked against its recorded sha-256.
    const from = path.join(repoRoot, spec.sprites.fromRepo);
    const index = JSON.parse(readFileSync(path.join(from, spec.sprites.index), 'utf8'));
    for (const [file, entry] of Object.entries(index.files).sort(([a], [b]) => (a < b ? -1 : 1))) {
      const bytes = readFileSync(path.join(from, file));
      if (createHash('sha256').update(bytes).digest('hex') !== entry.sha256) throw new Error(`${spec.sprites.fromRepo}/${file} is not the file ${spec.sprites.index} lists (run node scripts/er-art.mjs)`);
      const to = path.join(outDir, spec.sprites.to, entry.group);
      mkdirSync(to, { recursive: true });
      writeFileSync(path.join(to, file), bytes);
    }
    written.push(`${spec.sprites.to}/agents/`, `${spec.sprites.to}/environments/`);
  }
  if (spec.icons) {
    mkdirSync(path.join(outDir, spec.icons.to), { recursive: true });
    for (const f of icons) cpSync(path.join(repoRoot, spec.icons.fromRepo, f), path.join(outDir, spec.icons.to, f));
    written.push(spec.icons.to + '/');
  }
  if (css) {
    mkdirSync(path.dirname(path.join(outDir, spec.upstreamCss.to)), { recursive: true });
    writeFileSync(path.join(outDir, spec.upstreamCss.to), css);
    written.push(spec.upstreamCss.to);
  }
  return written;
};

// An anonymous, read-only fetch of one commit of the clone's own origin (a public repository;
// push URLs stay disabled by upstream-sync).
const fetchIntoClone = (cloneDir, commit) => {
  console.log(`[build-sim] fetching ${commit} into ${cloneDir}`);
  execFileSync('git', ['-C', cloneDir, '-c', 'credential.helper=', 'fetch', '--quiet', 'origin', commit], {
    stdio: ['ignore', 'inherit', 'inherit'],
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }
  });
};

// Installs the tool package from its own lock when node_modules was not installed from it.
const ensureToolInstalled = (toolDir) => () => {
  const lockHash = createHash('sha256').update(readFileSync(path.join(toolDir, 'package-lock.json'))).digest('hex');
  const stamp = path.join(toolDir, 'node_modules', '.hazbot-lock-hash');
  if (existsSync(stamp) && readFileSync(stamp, 'utf8') === lockHash) return;
  console.log(`[build-sim] npm ci (in ${toolDir})`);
  execFileSync('npm', ['ci', '--no-audit', '--no-fund'], { cwd: toolDir, stdio: 'inherit' });
  writeFileSync(stamp, lockHash);
};

export const installBundle = (dist, outDir) => {
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(path.dirname(outDir), { recursive: true });
  cpSync(dist, outDir, { recursive: true });
};

const main = () => {
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const target = resolveBuild(repoRoot, process.argv[2]);
  if (!target.ok) {
    console.error(`[build-sim] FAILED: ${target.message}`);
    process.exit(1);
  }
  const { cloneDir, outDir, installArgs, buildArgs, cleanDist, staticCopy, compileCopy, shell } = target;

  if (compileCopy) {
    let built;
    try {
      built = installCompiled(repoRoot, cloneDir, compileCopy, outDir, ensureToolInstalled(path.join(repoRoot, compileCopy.tool)));
    } catch (e) {
      console.error(`[build-sim] FAILED: ${e.message}`);
      process.exit(1);
    }
    console.log(`[build-sim] compiled ${built.length} file(s) and copied ${compileCopy.vendor.from} -> ${outDir} (no Brunch, no Bower)`);
    if (shell) {
      let added;
      try {
        added = installErShell(repoRoot, cloneDir, shell, outDir);
      } catch (e) {
        // A bundle without its page is no bundle: remove it rather than leave half of one.
        rmSync(outDir, { recursive: true, force: true });
        console.error(`[build-sim] FAILED: ${e.message}`);
        process.exit(1);
      }
      console.log(`[build-sim] added the shell -> ${outDir}: ${added.join(', ')}`);
    }
    return;
  }

  if (staticCopy) {
    try {
      installStatic(repoRoot, cloneDir, staticCopy, outDir);
    } catch (e) {
      console.error(`[build-sim] FAILED: ${e.message}`);
      process.exit(1);
    }
    console.log(`[build-sim] copied the pinned files and the shell -> ${outDir} (no install, no build)`);
    return;
  }

  const run = (cmd, args, env = {}) => {
    console.log(`[build-sim] ${cmd} ${args.join(' ')}`);
    execFileSync(cmd, args, { cwd: cloneDir, stdio: 'inherit', env: { ...process.env, ...env } });
  };

  // Upstream's webpack 5 build uses md4 hashing, which OpenSSL 3 (Node 17+) rejects unless the
  // legacy provider is on. Upstream CI installs with --legacy-peer-deps (react-chartjs-2 peers react<=17).
  const env = {
    NODE_OPTIONS: [process.env.NODE_OPTIONS, '--openssl-legacy-provider'].filter(Boolean).join(' '),
    npm_config_legacy_peer_deps: 'true',
    npm_config_audit: 'false',
    npm_config_fund: 'false'
  };

  if (!existsSync(path.join(cloneDir, 'package.json'))) {
    console.error(`[build-sim] no clone at ${cloneDir}; run npm run upstream:sync -- ${target.key} first`);
    process.exit(1);
  }

  // Skip the install when node_modules was installed from the current package-lock.json.
  const lockHash = createHash('sha256').update(readFileSync(path.join(cloneDir, 'package-lock.json'))).digest('hex');
  const stamp = path.join(cloneDir, 'node_modules', '.hazbot-lock-hash');
  const installed = existsSync(stamp) && readFileSync(stamp, 'utf8') === lockHash;
  if (!installed) {
    run('npm', installArgs, env);
    writeFileSync(stamp, lockHash);
  } else {
    console.log('[build-sim] node_modules matches package-lock.json; skipping install');
  }

  const dist = path.join(cloneDir, 'dist');
  if (cleanDist) rmSync(dist, { recursive: true, force: true });
  run('npm', buildArgs, env);

  if (!existsSync(path.join(dist, 'index.html'))) {
    console.error(`[build-sim] build produced no ${dist}/index.html`);
    process.exit(1);
  }
  installBundle(dist, outDir);
  console.log(`[build-sim] copied ${dist} -> ${outDir}`);
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
