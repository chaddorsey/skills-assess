#!/usr/bin/env node
// Unit SK1 (docs/completion/SK1-skipped-checks.md). Some checks SKIP themselves when a git-ignored thing is absent (an
// upstream clone, a built bundle, the Evolution Readiness build tools) or when an opt-in variable is unset, so a failure
// can hide in a checkout that lacks it: scripts/flood-levee-banks.test.mjs failed unseen until 2026-12-10 because it
// only runs where upstream/flooding-model exists. This script lists every such check and says, for THIS checkout,
// whether its requirement is present (so the check runs) or absent (so it skips, or, where `absent` says so, fails).
// It changes nothing, uses no network, and always exits 0: skipping is reported here, not turned into a failure.
// The main checkout (docs/REVIEW-CHECKOUT.md) is where every path requirement should be present.
//
//   node scripts/skipped-checks.mjs          print the table for this checkout
//   node scripts/skipped-checks.mjs --json   the same rows as JSON
//   node scripts/skipped-checks.mjs --root /Users/chaddorsey/Dropbox/dev/hazbot   another checkout's state
//
// The rows are SK1's audit table. A check added later that skips itself belongs here; scripts/skipped-checks.test.mjs
// checks that each row's file still holds the tests the row names.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const ER_CLONE = 'upstream/evolution-readiness/interactives';
const RESVG = 'tools/populations-build/node_modules/@resvg/resvg-js';
const FLOOD_SRC = (f) => ({ path: `upstream/flooding-model/${f}`, env: 'HAZBOT_UPSTREAM', envPath: f });

// file: the test file; tests: the test names (a prefix is enough); needs: a path under the checkout (optionally
// overridden by env, the variable naming another root that holds envPath), or { optIn } for a variable that must be
// set; absent: what happens without it ("skips", or "FAILS" for a check that should skip but does not); owner.
export const CHECKS = [
  { file: 'scripts/flood-levee-banks.test.mjs', owner: 'flood', tests: ['f6: the committed table is a fresh derivation'], needs: FLOOD_SRC('src/models/utils/load-and-initialize-cells.ts') },
  { file: 'scripts/pedagogy-flood-stored-test.test.mjs', owner: 'flood', tests: ['f7: the cited code says what the correction says'], needs: FLOOD_SRC('src/models/engine/flooding-engine.ts') },
  { file: 'scripts/er-incarnations.test.mjs', owner: 'evolution-readiness', tests: ['for each id, scripts equal', 'every require in the compiled files', 'upstream-images.sha256 lists'], needs: { path: ER_CLONE } },
  { file: 'scripts/er-retained.test.mjs', owner: 'evolution-readiness', tests: ['species: speciesName', 'environments: grid'], needs: { path: ER_CLONE } },
  { file: 'scripts/er-curriculum-reconcile.test.mjs', owner: 'evolution-readiness', tests: ['messages.json: every string', 'messages.json: a spot check', 'model-rules: the 21 curriculum'], needs: { path: `${ER_CLONE}/models` } },
  { file: 'scripts/er-chrome.test.mjs', owner: 'evolution-readiness', tests: ['TOOLBARS names'], needs: { path: `${ER_CLONE}/models` } },
  { file: 'scripts/er-chrome.test.mjs', owner: 'evolution-readiness', tests: ['every icon rasterises'], needs: { path: RESVG } },
  { file: 'scripts/er-sheets.test.mjs', owner: 'evolution-readiness', tests: ['rasterise refuses an SVG', 'a rendered sheet has the drawing', 'writeSheet writes the PNG'], needs: { path: RESVG } },
  { file: 'scripts/er-art.test.mjs', owner: 'evolution-readiness', tests: ['the generator gives the committed bytes, twice'], needs: { path: RESVG }, absent: 'FAILS' },
  { file: 'scripts/er-bundle.test.mjs', owner: 'evolution-readiness', tests: ['ER6: no bundle file', 'ER6: every images/agents', 'ER7: no bundle file', 'ER7: every images/environments', 'ER7: the bundle', 'ER10: no bundle file', 'ER10: every images/'], needs: { path: 'apps/activity/public/sim/evolution-readiness/index.html' } },
  { file: 'scripts/build-sim.test.mjs', owner: 'evolution-readiness', tests: ['a compileCopy build compiles exactly', 'a compileCopy build with a script missing'], needs: { path: 'tools/populations-build/node_modules/coffee-script' } },
  { file: 'apps/activity/src/engine/replay/replay.test.ts', owner: 'common framework (research data)', tests: ['offline replay of the causal policy'], needs: { optIn: 'HAZBOT_ISLAND_REPLAY' } },
  { file: 'apps/activity/src/engine/facts/parity.test.ts', owner: 'common framework (research data)', tests: ['parity with rules.py'], needs: { optIn: 'HAZBOT_ISLAND_REPLAY' } },
  { file: 'apps/activity/src/sims/flooding-model/data-replay/b0-records.test.ts', owner: 'flood (student data)', tests: ['B0: converted flood records'], needs: { optIn: 'HAZBOT_FLOOD_DATA' } },
  { file: 'apps/activity/src/sims/flooding-model/data-replay/b1-replay.test.ts', owner: 'flood (student data)', tests: ['B1: replay of the converted flood records'], needs: { optIn: 'HAZBOT_FLOOD_DATA' } },
  { file: 'apps/activity/src/sims/flooding-model/data-replay/b2-features.test.ts', owner: 'flood (student data)', tests: ['B2: interaction features'], needs: { optIn: 'HAZBOT_FLOOD_DATA' } },
  { file: 'apps/activity/src/sims/flooding-model/data-replay/e2-offline.test.ts', owner: 'flood (student data)', tests: ['E2: offline check of the flood engine design'], needs: { optIn: 'HAZBOT_FLOOD_DATA' } },
];

export function skippedChecks(root = ROOT, env = process.env) {
  return CHECKS.map((c) => {
    const n = c.needs;
    let need;
    let ok;
    if (n.optIn) {
      need = `${n.optIn} set (opt-in)`;
      ok = Boolean(env[n.optIn]);
    } else if (n.env && env[n.env]) {
      need = `${n.env}/${n.envPath}`;
      ok = existsSync(path.join(env[n.env], n.envPath));
    } else {
      need = n.path;
      ok = existsSync(path.join(root, n.path));
    }
    return { file: c.file, owner: c.owner, tests: c.tests.length, need, present: ok, absent: c.absent ?? 'skips' };
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--root');
  const root = i > 0 ? path.resolve(process.argv[i + 1]) : ROOT;
  const rows = skippedChecks(root);
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(rows, null, 2));
  } else {
    for (const r of rows) console.log(`${r.present ? 'runs   ' : r.absent === 'FAILS' ? 'FAILS  ' : 'SKIPS  '}  ${r.file} (${r.tests} test${r.tests === 1 ? '' : 's'}; ${r.owner})${r.present ? '' : `\n           needs ${r.need}`}`);
    const off = rows.filter((r) => !r.present);
    const tests = off.reduce((s, r) => s + r.tests, 0);
    console.log(off.length ? `\n${off.length} of ${rows.length} self-skipping checks (${tests} tests) do not run here: ${root}` : `\nEvery self-skipping check runs here: ${root}`);
  }
}
