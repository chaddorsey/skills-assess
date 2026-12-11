#!/usr/bin/env node
// The owner, 2026-12-10: "We want one place for all of this, since we'll ultimately be putting this up in a central
// online place for review and testing". That place is the MAIN CHECKOUT (docs/REVIEW-CHECKOUT.md). Several things a
// checkout needs to serve every simulation are git-ignored, so they never arrive with a merge. This script lists them
// and says which are missing or stale. It changes nothing and uses no network.
//
//   node scripts/review-checkout.mjs          print the state of each piece; exit 1 if any is missing or stale
//
// Pieces (each with how to make it):
//  - a built bundle per simulation of upstream.lock.json, in apps/activity/public/sim/<key>/ (scripts/build-sim.mjs
//    <key>, after `npm run upstream:sync -- <key>`, which needs the network; or copy the folder from a worktree whose
//    bundle was built from the same lock entry);
//  - the Lab bundle's shell files equal to their source (apps/activity/src/sims/lab/shell/): a stale copy is reported;
//  - (removed by plan 019, unit AM1: the module pictures, apps/activity/public/resource-media, are now committed with
//    their sources in that folder's SOURCES.md, so a merge brings them; docs/completion/019-AM1.md. Was: "the module
//    pictures (apps/activity/public/resource-media; scripts/copy-resource-media.mjs)".)
//  - the Evolution Readiness build tools (tools/populations-build/node_modules; `npm ci` in that folder, network).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NOT_A_SIMULATION } from './build-sim.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (...p) => path.join(ROOT, ...p);

export function reviewState(root = ROOT) {
  const r = (...p) => path.join(root, ...p);
  const lock = JSON.parse(readFileSync(r('upstream.lock.json'), 'utf8'));
  const keys = Object.keys(lock.sims ?? lock).filter((k) => !NOT_A_SIMULATION.includes(k));
  const rows = [];
  for (const k of keys) {
    const dir = r('apps/activity/public/sim', k);
    const ok = existsSync(path.join(dir, 'index.html'));
    rows.push({ piece: `bundle ${k}`, ok, fix: ok ? '' : `node scripts/build-sim.mjs ${k} (after upstream:sync), or copy apps/activity/public/sim/${k} from a worktree that has it` });
  }
  const shell = r('apps/activity/src/sims/lab/shell');
  if (existsSync(shell) && existsSync(r('apps/activity/public/sim/lab'))) {
    const stale = readdirSync(shell).filter((f) => !f.endsWith('.d.ts')).filter((f) => {
      const b = r('apps/activity/public/sim/lab', f);
      return !existsSync(b) || !readFileSync(b).equals(readFileSync(path.join(shell, f)));
    });
    rows.push({ piece: 'bundle lab: shell files current', ok: stale.length === 0, fix: stale.length ? `stale: ${stale.join(', ')}; rebuild the lab bundle` : '' });
  }
  // Plan 019, unit AM1 (named edit; the plan's amendment of 2026-12-11): the "module pictures (resource-media)" row is
  // removed, because the pictures are committed now and arrive with every merge. Was: a row checking that
  // apps/activity/public/resource-media/{flood,wildfire} exist, fixed by `node scripts/copy-resource-media.mjs`.
  const pb = existsSync(r('tools/populations-build/node_modules'));
  rows.push({ piece: 'Evolution Readiness build tools', ok: pb, fix: pb ? '' : 'npm ci in tools/populations-build (network)' });
  return rows;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rows = reviewState();
  for (const x of rows) console.log(`${x.ok ? 'ok     ' : 'MISSING'}  ${x.piece}${x.ok ? '' : `\n           -> ${x.fix}`}`);
  const bad = rows.filter((x) => !x.ok).length;
  console.log(bad ? `\n${bad} piece(s) missing or stale in ${ROOT}` : `\nThis checkout can serve every simulation: ${ROOT}`);
  process.exit(bad ? 1 : 0);
}
