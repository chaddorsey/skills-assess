// Unit SK1: scripts/skipped-checks.mjs lists the self-skipping checks; these tests keep the list true to the files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHECKS, skippedChecks } from './skipped-checks.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('every row names a file that exists and holds each test it names', () => {
  for (const c of CHECKS) {
    const text = readFileSync(path.join(ROOT, c.file), 'utf8');
    for (const t of c.tests) assert.ok(text.includes(t), `${c.file}: "${t}"`);
  }
});

test('every row needs a path or an opt-in variable, and says what happens without it', () => {
  for (const c of CHECKS) {
    assert.ok(Boolean(c.needs.path) !== Boolean(c.needs.optIn), c.file);
    assert.ok(['skips', 'FAILS'].includes(c.absent ?? 'skips'), c.file);
  }
});

test('in an empty checkout with no variables every row is absent; a path or a variable makes its row present', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'skipped-checks-'));
  try {
    assert.deepEqual(skippedChecks(root, {}).filter((r) => r.present), []);
    mkdirSync(path.join(root, 'apps/activity/public/sim/evolution-readiness'), { recursive: true });
    writeFileSync(path.join(root, 'apps/activity/public/sim/evolution-readiness/index.html'), '');
    const rows = skippedChecks(root, { HAZBOT_FLOOD_DATA: '/x' });
    assert.deepEqual(rows.filter((r) => r.present).map((r) => r.file).sort(), [
      'apps/activity/src/sims/flooding-model/data-replay/b0-records.test.ts',
      'apps/activity/src/sims/flooding-model/data-replay/b1-replay.test.ts',
      'apps/activity/src/sims/flooding-model/data-replay/b2-features.test.ts',
      'apps/activity/src/sims/flooding-model/data-replay/e2-offline.test.ts',
      'scripts/er-bundle.test.mjs',
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('HAZBOT_UPSTREAM stands in for upstream/flooding-model, as the two flood tests read it', () => {
  const up = mkdtempSync(path.join(tmpdir(), 'skipped-checks-up-'));
  try {
    mkdirSync(path.join(up, 'src/models/utils'), { recursive: true });
    writeFileSync(path.join(up, 'src/models/utils/load-and-initialize-cells.ts'), '');
    const rows = skippedChecks(path.join(up, 'no-checkout'), { HAZBOT_UPSTREAM: up });
    assert.deepEqual(rows.filter((r) => r.present).map((r) => r.file), ['scripts/flood-levee-banks.test.mjs']);
  } finally {
    rmSync(up, { recursive: true, force: true });
  }
});
