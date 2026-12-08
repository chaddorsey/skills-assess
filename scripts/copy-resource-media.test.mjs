// Offline tests for copy-resource-media (plan 019, unit R2). A throwaway source and target root: nothing here reads
// the real media folders or writes apps/activity/public/resource-media.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { TARGET, copyMedia, parseManifest } from './copy-resource-media.mjs';

const fixture = () => {
  const from = mkdtempSync(path.join(tmpdir(), 'hazbot-media-from-'));
  const root = mkdtempSync(path.join(tmpdir(), 'hazbot-media-root-'));
  mkdirSync(path.join(from, 'wildfire-media'));
  mkdirSync(path.join(from, 'flood-media'));
  writeFileSync(path.join(from, 'wildfire-media', 'manifest.tsv'), 'CI-1\ta.png\tpicture\thttps://example.invalid/a.png\nCI-2\tb.mp4\tvideo\thttps://example.invalid/b.mp4\n');
  writeFileSync(path.join(from, 'wildfire-media', 'a.png'), 'A');
  writeFileSync(path.join(from, 'wildfire-media', 'b.mp4'), 'B');
  writeFileSync(path.join(from, 'flood-media', 'manifest.tsv'), 'CI-3\tc.jpg\tphotograph\thttps://example.invalid/c.jpg\t200\timage/jpeg\nCI-4\tgone.png\tdata graph\thttps://example.invalid/gone.png\t403\ttext/xml\n');
  writeFileSync(path.join(from, 'flood-media', 'c.jpg'), 'C');
  return { from, root };
};

test('parseManifest reads id, file and kind from each non-blank row', () => {
  assert.deepEqual(parseManifest('X\tx.png\tpicture\turl\n\nY\ty.mp4\tvideo\turl\t200\n'), [
    { id: 'X', file: 'x.png', kind: 'picture' },
    { id: 'Y', file: 'y.mp4', kind: 'video' },
  ]);
});

test('copies each listed file that exists, byte for byte, into the target sub-folders; reports the rest missing', () => {
  const { from, root } = fixture();
  const r = copyMedia({ from, root });
  assert.deepEqual(r.copied, ['wildfire-media/a.png', 'wildfire-media/b.mp4', 'flood-media/c.jpg']);
  assert.deepEqual(r.missing, ['flood-media/gone.png']);
  assert.equal(readFileSync(path.join(root, TARGET, 'wildfire', 'a.png'), 'utf8'), 'A');
  assert.equal(readFileSync(path.join(root, TARGET, 'flood', 'c.jpg'), 'utf8'), 'C');
});

test('--check copies nothing', () => {
  const { from, root } = fixture();
  const r = copyMedia({ from, root, check: true });
  assert.equal(r.copied.length, 3);
  assert.equal(existsSync(path.join(root, TARGET)), false);
});
