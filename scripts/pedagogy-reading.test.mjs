// Plan 023, unit EC2 (decision D9): the reading check, pinned to the numbers the plan measured at 30e055d, and its
// command line's exit codes on a passing list and on a list with one 26-word string.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { measure, measureList, checkList, stringsOf } from './pedagogy-reading.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = path.join(ROOT, 'scripts', 'pedagogy-reading.mjs');
const tableOf = (name) => {
  const f = path.join(ROOT, 'packages', 'contracts', 'src', 'statements', name);
  return measureList(stringsOf(f, readFileSync(f, 'utf8')));
};
const run = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });

test('wildfire.ts: 53 words strings, mean index 5.73, at most 25 words and 118 characters (D9)', () => {
  const m = tableOf('wildfire.ts');
  assert.equal(m.count, 53);
  assert.equal(m.mean.toFixed(2), '5.73');
  assert.equal(m.maxWords, 25);
  assert.equal(m.maxChars, 118);
});

test('flood.ts: 47 words strings, mean index 4.74, at most 23 words and 111 characters (D9)', () => {
  const m = tableOf('flood.ts');
  assert.equal(m.count, 47);
  assert.equal(m.mean.toFixed(2), '4.74');
  assert.equal(m.maxWords, 23);
  assert.equal(m.maxChars, 111);
});

test('the formula: 4.71 x letters-and-digits per word + 0.5 x words per sentence - 21.43', () => {
  // "A cat sat." : 3 words, 7 letters, 1 sentence -> 4.71*7/3 + 0.5*3 - 21.43
  assert.ok(Math.abs(measure('A cat sat.').index - (4.71 * (7 / 3) + 1.5 - 21.43)) < 1e-9);
  // Two sentences halve the second term; a full stop inside a number is not a sentence end.
  assert.ok(Math.abs(measure('A cat sat. It ran.').index - (4.71 * (12 / 5) + 0.5 * (5 / 2) - 21.43)) < 1e-9);
  assert.equal(measure('It grew 2.5 cm').words, 4);
  assert.ok(Math.abs(measure('It grew 2.5 cm').index - (4.71 * (10 / 4) + 0.5 * 4 - 21.43)) < 1e-9);
  assert.equal(measure('').index, 0);
});

test('checkList: an empty list passes; a long string and a high mean fail', () => {
  assert.deepEqual(checkList([], { maxWords: 25, maxChars: 118, maxMean: 4.74 }).errs, []);
  const long = Array.from({ length: 26 }, () => 'cat').join(' ');
  assert.equal(checkList([long], { maxWords: 25 }).errs.length, 1);
  assert.equal(checkList(['x'.repeat(119)], { maxChars: 118 }).errs.length, 1);
  assert.equal(checkList(['Photosynthesis transforms sunlight.'], { maxMean: 4.74 }).errs.length, 1);
});

test('stringsOf: a JSON array, a store with records, a .ts table, plain lines', () => {
  assert.deepEqual(stringsOf('a.json', '["one", "two"]'), ['one', 'two']);
  assert.deepEqual(stringsOf('a.json', JSON.stringify({ statements: [{ id: 'ST-E-001', text: 'one' }], questions: [{ text: 'two?' }] })), ['one', 'two?']);
  assert.deepEqual(stringsOf('a.ts', 'x = [{ words: "one \\"q\\"" }, { words: "two" }]'), ['one "q"', 'two']);
  assert.deepEqual(stringsOf('a.txt', 'one\n\n two \n'), ['one', 'two']);
  assert.throws(() => stringsOf('a.json', '{"x": 1}'), /no list of strings/);
});

test('command line: exit 0 on a passing list, 1 on a list with one 26-word string, 2 with no file', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'pedagogy-reading-'));
  const ok = path.join(dir, 'ok.json');
  const bad = path.join(dir, 'bad.json');
  const pass = ['Plants grow in the sun.', 'A rabbit eats grass.', 'Some young are a little different.'];
  writeFileSync(ok, JSON.stringify(pass));
  writeFileSync(bad, JSON.stringify([...pass, Array.from({ length: 26 }, () => 'cat').join(' ') + '.']));
  const bar = ['--max-words', '25', '--max-chars', '118', '--max-mean', '4.74'];
  const a = run([...bar, ok]);
  assert.equal(a.status, 0, a.stderr);
  const b = run([...bar, bad]);
  assert.equal(b.status, 1);
  assert.match(b.stderr, /26 words \(more than 25\)/);
  assert.equal(run(bar).status, 2);
});

// Plan 023, unit EC6: a triad file's sign wordings and proposals are read, and Evolution Readiness's pass the bar.
// Plan 028, unit AP (named edit; was 6 strings): PROP-E-R1 is entered as statement ST-E-051 and its record has no words
// of its own (triads-evo.json enteredProposals), so the five sign wordings are read.
// Plan 028, unit AP2 (named edit; was 5 strings): the owner rejected SW-E-036 in round 2; it is withdrawn
// (triads-evo.json withdrawnSignWordings, words shown to no one), so the four sign wordings are read.
test('EC6: triads-evo.json: the sign wordings are read (4 strings) and pass --max-words 25 --max-chars 118', async () => {
  const { spawnSync } = await import('node:child_process');
  const { fileURLToPath } = await import('node:url');
  const root = fileURLToPath(new URL('..', import.meta.url));
  const r = spawnSync('node', ['scripts/pedagogy-reading.mjs', '--max-words', '25', '--max-chars', '118', '--json', 'docs/pedagogy/store/authored/triads-evo.json'], { cwd: root, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const out = JSON.parse(r.stdout);
  assert.equal(out.count, 4);
  assert.ok(out.maxWords <= 25 && out.maxChars <= 118);
});
