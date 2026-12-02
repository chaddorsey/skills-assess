import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { run, buildNames, EXCLUDED, EXCLUDED_GROUPS } from './reporting-name-list.mjs';

const SRC = 'Maria\nSam\nWill\nMark\nsam\nJune\nZed\n';

test('the generator writes identical bytes on two runs from the same source (a temporary source, not the system file)', () => {
  const d = mkdtempSync(path.join(tmpdir(), 'name-list-'));
  writeFileSync(path.join(d, 'src.txt'), SRC);
  run(path.join(d, 'src.txt'), path.join(d, 'a.ts'));
  run(path.join(d, 'src.txt'), path.join(d, 'b.ts'));
  assert.deepEqual(readFileSync(path.join(d, 'a.ts')), readFileSync(path.join(d, 'b.ts')));
});

test('names are lower-cased, de-duplicated, sorted, and the exclusion list is applied', () => {
  const { kept, removed, sourceCount } = buildNames(SRC);
  assert.deepEqual(kept, ['maria', 'sam', 'zed']);
  assert.deepEqual(removed, ['june', 'mark', 'will']);
  assert.equal(sourceCount, 6);
});

test('every exclusion group has a reason and words', () => {
  for (const g of EXCLUDED_GROUPS) assert.ok(g.reason.length > 10 && g.words.length > 0);
  assert.ok(EXCLUDED.has('will') && EXCLUDED.has('rich') && EXCLUDED.has('dale'));
});
