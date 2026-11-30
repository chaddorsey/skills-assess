#!/usr/bin/env node
// Builds one pinned, patched simulation and copies it to apps/activity/public/sim/<key>/.
// Usage: build-sim.mjs [key]; no key means wildfire-model. The key must be an entry of
// upstream.lock.json; anything else exits non-zero and writes nothing. Only that key's
// folder is replaced, so another key's bundle stays (plan 004, unit S2; K8).
// Run `npm run upstream:sync -- <key>` first. Toolchain quirks are handled here through
// environment variables and flags, never by editing upstream.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { DEFAULT_SIM, defaultPaths } from './upstream-sync.mjs';

const KEY_SHAPE = /^[a-z0-9-]+$/;

// Lock entries that are pinned upstream code but not simulations: nothing to build.
export const NOT_A_SIMULATION = ['coachmarks'];

// Install and build commands (arguments to npm, run in the clone) when a key needs more than
// the default. The default is wildfire's, unchanged. Connected Bio installs with scripts
// disabled: its native modules (canvas, cypress) do not build on current Node and are not
// needed for the browser build (CBIO inventory section A.2, rows 1 and 2).
// Its `build:webpack` does not empty dist/ (upstream's full `build` does, with lint), so
// hashed bundles from an earlier build would be copied too; it asks for dist/ to be removed first.
const DEFAULT_BUILD = { installArgs: ['ci'], buildArgs: ['run', 'build:webpack'], cleanDist: false };
const BUILD_OPTIONS = {
  'connected-bio-spaces': { installArgs: ['ci', '--ignore-scripts'], cleanDist: true }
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
  const { cloneDir, outDir, installArgs, buildArgs, cleanDist } = target;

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
