#!/usr/bin/env node
// Syncs the pinned upstream mirror and applies the private patch series.
//
// Network use: one anonymous read-only clone when the mirror is absent, and a
// fetch only when the pinned commit object is not already present locally.
// Every remote's PUSH url is replaced with an unusable value.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const DISABLED_PUSH_URL = 'DISABLED-no-push';
export const DEFAULT_SIM = 'wildfire-model';

// Fixed identity and dates make the series' commit shas reproducible.
const FIXED_IDENTITY = {
  GIT_AUTHOR_NAME: 'hazbot patches',
  GIT_AUTHOR_EMAIL: 'hazbot-patches@invalid',
  GIT_AUTHOR_DATE: '2026-01-01T00:00:00Z',
  GIT_COMMITTER_NAME: 'hazbot patches',
  GIT_COMMITTER_EMAIL: 'hazbot-patches@invalid',
  GIT_COMMITTER_DATE: '2026-01-01T00:00:00Z'
};

const git = (cloneDir, args, opts = {}) =>
  execFileSync('git', ['-C', cloneDir, '-c', 'commit.gpgsign=false', ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, ...FIXED_IDENTITY, GIT_TERMINAL_PROMPT: '0' },
    ...opts
  }).trim();

const tryGit = (cloneDir, args) => {
  try { return { ok: true, out: git(cloneDir, args) }; }
  catch (e) { return { ok: false, out: String(e.stderr || e.message) }; }
};

export const readLock = (lockPath, name = DEFAULT_SIM) => {
  const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
  const entry = lock[name];
  if (!entry || !/^[0-9a-f]{40}$/.test(entry.commit) || !entry.url) {
    throw new Error(`${lockPath}: entry "${name}" needs a url and a full 40-char commit sha`);
  }
  return entry;
};

export const disablePush = (cloneDir) => {
  const remotes = git(cloneDir, ['remote']).split('\n').filter(Boolean);
  for (const r of remotes) git(cloneDir, ['remote', 'set-url', '--push', r, DISABLED_PUSH_URL]);
  return remotes;
};

export const listPatches = (patchesDir) =>
  existsSync(patchesDir)
    ? readdirSync(patchesDir).filter((f) => f.endsWith('.patch')).sort()
    : [];

/**
 * @param {{cloneDir: string, patchesDir: string, url: string, commit: string, log?: (s: string) => void}} o
 * @returns {{head: string, applied: string[], fetched: boolean, cloned: boolean}}
 */
export const syncUpstream = ({ cloneDir, patchesDir, url, commit, log = () => {} }) => {
  let cloned = false;
  let fetched = false;

  if (!existsSync(path.join(cloneDir, '.git'))) {
    log(`cloning ${url} -> ${cloneDir}`);
    execFileSync('git', ['clone', '--quiet', url, cloneDir], {
      stdio: ['ignore', 'inherit', 'inherit'],
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }
    });
    cloned = true;
  }

  // Disable pushing before anything else can go wrong.
  disablePush(cloneDir);

  if (!tryGit(cloneDir, ['cat-file', '-e', `${commit}^{commit}`]).ok) {
    log(`pinned commit ${commit} not present; fetching`);
    git(cloneDir, ['fetch', '--quiet', 'origin'], { stdio: ['ignore', 'inherit', 'inherit'] });
    fetched = true;
    if (!tryGit(cloneDir, ['cat-file', '-e', `${commit}^{commit}`]).ok) {
      throw new Error(`pinned commit ${commit} not found in ${url}`);
    }
  }
  disablePush(cloneDir); // a fetch never adds remotes, but be explicit

  // Recover from any half-finished earlier run, then go to the pin.
  tryGit(cloneDir, ['am', '--abort']);
  git(cloneDir, ['checkout', '--quiet', '--force', '--detach', commit]);
  git(cloneDir, ['reset', '--quiet', '--hard', commit]);
  // -fd, no -x: ignored files (node_modules, dist) are kept.
  git(cloneDir, ['clean', '-fdq']);

  const applied = [];
  for (const file of listPatches(patchesDir)) {
    const full = path.join(patchesDir, file);
    try {
      git(cloneDir, ['am', '--quiet', '--whitespace=nowarn', '--committer-date-is-author-date', full]);
    } catch (e) {
      tryGit(cloneDir, ['am', '--abort']);
      git(cloneDir, ['reset', '--quiet', '--hard', commit]);
      git(cloneDir, ['clean', '-fdq']);
      const detail = String(e.stderr || e.stdout || e.message).trim().split('\n').slice(0, 6).join('\n');
      throw new Error(`patch ${file} does not apply to ${commit}; clone left at the pin.\n${detail}`);
    }
    applied.push(file);
    log(`applied ${file}`);
  }

  return { head: git(cloneDir, ['rev-parse', 'HEAD']), applied, fetched, cloned };
};

// One clone and one patch series per simulation, both named by its lock entry.
// HAZBOT_UPSTREAM overrides the clone path for the default simulation only.
export const defaultPaths = (repoRoot, name = DEFAULT_SIM) => ({
  cloneDir: (name === DEFAULT_SIM && process.env.HAZBOT_UPSTREAM) || path.join(repoRoot, 'upstream', name),
  patchesDir: path.join(repoRoot, 'patches', name),
  lockPath: path.join(repoRoot, 'upstream.lock.json')
});

const main = () => {
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  // Usage: upstream-sync.mjs [lock-entry-name]; defaults to wildfire-model.
  const name = process.argv[2] || DEFAULT_SIM;
  if (!/^[a-z0-9-]+$/.test(name)) {
    console.error(`[upstream-sync] FAILED: bad simulation name "${name}"`);
    process.exit(1);
  }
  const { cloneDir, patchesDir, lockPath } = defaultPaths(repoRoot, name);
  const { url, commit } = readLock(lockPath, name);
  try {
    const r = syncUpstream({ cloneDir, patchesDir, url, commit, log: (s) => console.log(`[upstream-sync] ${s}`) });
    console.log(`[upstream-sync] HEAD ${r.head} (pin ${commit} + ${r.applied.length} patch(es))`);
  } catch (e) {
    console.error(`[upstream-sync] FAILED: ${e.message}`);
    process.exit(1);
  }
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
