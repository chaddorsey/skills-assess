#!/usr/bin/env node
// No-notification guard (requirement R1). Exits non-zero, naming each offender, if
//  (a) any git repository under the workspace has a remote whose PUSH url
//      mentions the upstream org or github.com; or
//  (b) host source / built host output contains a Concord host name.
// Usage: node scripts/check-no-notify.mjs [rootDir]
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Needles are built from parts so this file never matches itself.
const PUSH_NEEDLES = ['concord' + '-consortium', 'github' + '.com'];
const HOST_NEEDLES = ['concord' + '.org', 'concordqa' + '.org'];
const HOST_DIRS = ['packages', 'apps', 'scripts', 'spikes', 'fixtures', 'assets'];
const SKIP_DIRS = new Set(['node_modules', 'upstream', 'docs']);

const isDir = (p) => { try { return lstatSync(p).isDirectory(); } catch { return false; } };

// Find every git repository under root, never descending into node_modules or into a repo's .git.
const findRepos = (root, out = []) => {
  if (existsSync(path.join(root, '.git'))) out.push(root);
  let entries = [];
  try { entries = readdirSync(root, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    if (!e.isDirectory() || e.isSymbolicLink()) continue;
    if (e.name === 'node_modules' || e.name === '.git') continue;
    findRepos(path.join(root, e.name), out);
  }
  return out;
};

const git = (repo, args) =>
  execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

const checkRepo = (repo) => {
  const offenders = [];
  let remotes = [];
  try { remotes = git(repo, ['remote']).split('\n').filter(Boolean); } catch { return offenders; }
  for (const r of remotes) {
    let pushUrls = [];
    try { pushUrls = git(repo, ['remote', 'get-url', '--push', '--all', r]).split('\n').filter(Boolean); } catch { /* none */ }
    for (const u of pushUrls) {
      if (PUSH_NEEDLES.some((n) => u.includes(n))) {
        offenders.push(`${repo}: remote "${r}" has push url ${u}`);
      }
    }
  }
  return offenders;
};

const looksBinary = (buf) => buf.subarray(0, 8000).includes(0);

// Walk host dirs. `sim` directly under `public` or `dist` holds Concord's built simulations,
// one folder per lock key (`public/sim/<key>/`, plan 004 unit S2); none of it is scanned.
const walkHost = (dir, offenders) => {
  let entries = [];
  try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isSymbolicLink()) continue;
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name)) continue;
      const parent = path.basename(dir);
      if (e.name === 'sim' && (parent === 'public' || parent === 'dist')) continue;
      walkHost(full, offenders);
    } else if (e.isFile()) {
      let buf;
      try { buf = readFileSync(full); } catch { continue; }
      if (looksBinary(buf)) continue;
      const text = buf.toString('utf8');
      const hit = HOST_NEEDLES.find((n) => text.includes(n));
      if (hit) offenders.push(`${full}: contains "${hit}"`);
    }
  }
};

export const runGuard = (root) => {
  const offenders = [];
  const repos = new Set(findRepos(root));
  if (process.env.HAZBOT_UPSTREAM && isDir(process.env.HAZBOT_UPSTREAM)) {
    for (const r of findRepos(path.resolve(process.env.HAZBOT_UPSTREAM))) repos.add(r);
  }
  // The root's own upstream/ directory is covered by findRepos; make it explicit anyway.
  for (const repo of repos) offenders.push(...checkRepo(repo));
  for (const d of HOST_DIRS) {
    const full = path.join(root, d);
    if (isDir(full)) walkHost(full, offenders);
  }
  return { offenders, repos: [...repos] };
};

const main = () => {
  const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const root = path.resolve(process.argv[2] || here);
  const { offenders, repos } = runGuard(root);
  if (offenders.length) {
    console.error('check-no-notify: FAILED');
    for (const o of offenders) console.error(`  ${o}`);
    process.exit(1);
  }
  console.log(`check-no-notify: ok (${repos.length} git repo(s) checked)`);
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
