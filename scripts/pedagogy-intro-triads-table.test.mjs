// Plan 029, unit U4 (docs/plans/2026-12-10-029-intro-triads-investigation.md B7, U4 "Done when": "two runs give
// identical bytes; refuses (exit 1) any row failing U3").
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { INTRO_FILE } from './pedagogy-intro-triads.mjs';
import { INTRO_TABLE, checkIntroTableCommitted } from './pedagogy-intro-triads-table.mjs';

const gen = (...args) => spawnSync(process.execPath, ['scripts/pedagogy-intro-triads-table.mjs', ...args], { cwd: ROOT, encoding: 'utf8' });
const dir = mkdtempSync(path.join(tmpdir(), 'intro-table-'));

test('U4: two runs give identical bytes, equal to the committed table', () => {
  const a = path.join(dir, 'a.ts'), b = path.join(dir, 'b.ts');
  assert.equal(gen('--out', a).status, 0);
  assert.equal(gen('--out', b).status, 0);
  assert.ok(readFileSync(a).equals(readFileSync(b)));
  assert.ok(readFileSync(a).equals(readFileSync(path.join(ROOT, INTRO_TABLE))));
  assert.equal(gen('--check').status, 0);
  assert.deepEqual(checkIntroTableCommitted(), []);
});

test('U4: refuses (exit 1, nothing written) a file with a row failing the check', () => {
  const doc = JSON.parse(readFileSync(path.join(ROOT, INTRO_FILE), 'utf8'));
  // ST-F-004: G1 truth unknown (IT3).
  doc.curricula['geo-flood-678'].rows = [...doc.curricula['geo-flood-678'].rows, { id: 'IF-99', activity: 'a1', signs: ['ST-F-001', 'ST-F-002', 'ST-F-004'], why: 'fixture', status: 'PROPOSED' }];
  const input = path.join(dir, 'bad.json'), out = path.join(dir, 'never.ts');
  writeFileSync(input, JSON.stringify(doc));
  const r = gen('--in', input, '--out', out);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /IF-99: sign 3 \(ST-F-004\): IT3/);
  assert.match(r.stderr, /refused; nothing written/);
  assert.equal(existsSync(out), false);
});
