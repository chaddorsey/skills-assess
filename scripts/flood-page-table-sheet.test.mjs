// Plan 011, F1: the flood page table sheet generator. Tests write only under os.tmpdir().
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadTable, renderSheet, DEFAULT_SHEET } from './flood-page-table-sheet.mjs';

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'flood-page-table-sheet.mjs');
const sha = (b) => createHash('sha1').update(b).digest('hex');

test('two renders and two command-line runs give identical bytes', async () => {
  const t = await loadTable();
  assert.equal(renderSheet(t), renderSheet(t));
  const dir = mkdtempSync(path.join(os.tmpdir(), 'flood-table-'));
  const a = path.join(dir, 'a.md'), b = path.join(dir, 'b.md');
  for (const o of [a, b]) {
    const r = spawnSync(process.execPath, [SCRIPT, o], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
  }
  assert.equal(sha(readFileSync(a)), sha(readFileSync(b)));
  assert.equal(readFileSync(a, 'utf8'), renderSheet(t));
});

test('one section per page, every flag and the unknown carry an Owner line, no carriage returns', async () => {
  const t = await loadTable();
  const text = renderSheet(t);
  assert.equal(text.includes('\r'), false);
  assert.equal(t.FLOOD_PAGE_TABLE.length, 9);
  for (const r of t.FLOOD_PAGE_TABLE) assert.ok(text.includes(`\n## ${r.id}: ${r.title}\n`), r.id);
  const flags = t.FLOOD_PAGE_TABLE.reduce((n, r) => n + r.flags.length, 0);
  const sections = t.FLOOD_PAGE_TABLE.length * 6; // asks, targets, prescribed, offered, displays and levees, compares with
  const owners = text.split('\nOwner: approve | change:\n').length - 1;
  assert.equal(owners, flags + sections + t.FLOOD_PAGE_TABLE_UNKNOWNS.length);
  for (const r of t.FLOOD_PAGE_TABLE) for (const f of r.flags) assert.ok(text.includes(f.text), f.text.slice(0, 40));
});

test('the default output is a new file, not one of the existing review sheets', () => {
  assert.equal(path.basename(DEFAULT_SHEET), 'flood-page-table.md');
  assert.ok(!['flood-statements.md', 'wildfire-statements.md'].includes(path.basename(DEFAULT_SHEET)));
  assert.ok(existsSync(path.join(path.dirname(DEFAULT_SHEET), 'flood-statements.md')));
});
