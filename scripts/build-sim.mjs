#!/usr/bin/env node
// Builds the pinned, patched simulation and copies it to apps/activity/public/sim/.
// Run `npm run upstream:sync` first. Toolchain quirks are handled here through
// environment variables and flags, never by editing upstream.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cloneDir = process.env.HAZBOT_UPSTREAM || path.join(repoRoot, 'upstream', 'wildfire-model');
const outDir = path.join(repoRoot, 'apps', 'activity', 'public', 'sim');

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
  console.error(`[build-sim] no clone at ${cloneDir}; run npm run upstream:sync first`);
  process.exit(1);
}

// Skip `npm ci` when node_modules was installed from the current package-lock.json.
const lockHash = createHash('sha256').update(readFileSync(path.join(cloneDir, 'package-lock.json'))).digest('hex');
const stamp = path.join(cloneDir, 'node_modules', '.hazbot-lock-hash');
const installed = existsSync(stamp) && readFileSync(stamp, 'utf8') === lockHash;
if (!installed) {
  run('npm', ['ci'], env);
  writeFileSync(stamp, lockHash);
} else {
  console.log('[build-sim] node_modules matches package-lock.json; skipping npm ci');
}

run('npm', ['run', 'build:webpack'], env);

const dist = path.join(cloneDir, 'dist');
if (!existsSync(path.join(dist, 'index.html'))) {
  console.error(`[build-sim] build produced no ${dist}/index.html`);
  process.exit(1);
}
rmSync(outDir, { recursive: true, force: true });
mkdirSync(path.dirname(outDir), { recursive: true });
cpSync(dist, outDir, { recursive: true });
console.log(`[build-sim] copied ${dist} -> ${outDir}`);
