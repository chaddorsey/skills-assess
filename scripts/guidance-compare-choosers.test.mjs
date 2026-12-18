// Plan 033, unit R1 (docs/completion/033-R1.md): the comparison script reads recordings only and is deterministic.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { DIR, OUT, ROOT, load, report } from './guidance-compare-choosers.mjs';

const SCRIPT = path.join(ROOT, 'scripts/guidance-compare-choosers.mjs');
const run = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });

test('the local and scripted arms give identical bytes on two runs', () => {
  const a = run('--arms', 'local,scripted');
  const b = run('--arms', 'local,scripted');
  assert.equal(a.status, 0, a.stderr);
  assert.equal(a.stdout, b.stdout);
  assert.ok(a.stdout.length > 1000);
  assert.match(a.stdout, /\| `local` \| 19 \|/);
  assert.match(a.stdout, /\| `scripted` \| 19 \|/);
  assert.match(a.stdout, /The OpenAI arm is ABSENT/);
});

test('six fixtures, each with a local and a scripted recording; every recording is synthetic', () => {
  const all = load();
  const fixtures = [...new Set(all.map((r) => r.fixture))];
  assert.equal(fixtures.length, 6);
  for (const f of fixtures) for (const arm of ['local', 'scripted']) assert.ok(all.some((r) => r.fixture === f && r.arm === arm), `${f} ${arm}`);
  assert.ok(all.every((r) => r.synthetic === true));
});

test('the committed report is what the script makes from the committed recordings', () => {
  assert.equal(readFileSync(OUT, 'utf8'), report(load()));
});

test('the counts add up: every decision step is a wait, a wordless move, a worded move or no presentation', () => {
  const text = report(load());
  for (const row of text.split('\n').filter((l) => /^\| `/.test(l))) {
    const cells = row.split('|').map((c) => c.trim());
    const [steps, , wait, wordless, worded, none] = cells.slice(2, 8).map(Number);
    assert.equal(wait + wordless + worded + none, steps, row);
  }
});

test('refused: an arm named for the partner, a recording of another schema, a folder with no local arm', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'compare-choosers-'));
  try {
    cpSync(DIR, dir, { recursive: true });
    const first = readdirSync(dir).find((n) => n.endsWith('.scripted.recorded.json'));
    const p = path.join(dir, first);
    const r = JSON.parse(readFileSync(p, 'utf8'));
    writeFileSync(p, JSON.stringify({ ...r, arm: 'partner' }));
    assert.match(run('--dir', dir).stderr, /may not be named for the partner/);
    writeFileSync(p, JSON.stringify({ ...r, schema: 'something.else' }));
    assert.match(run('--dir', dir).stderr, /not a chooser.recording.v1 recording/);
    writeFileSync(p, JSON.stringify(r));
    assert.match(run('--dir', dir, '--arms', 'scripted').stderr, /needs the local arm/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
