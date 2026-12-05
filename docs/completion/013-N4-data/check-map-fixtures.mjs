#!/usr/bin/env node
// Plan 013, unit N4 (the orchestrator's fixture rule, amendment 2026-12-05):
// every change under fixtures/ between a base commit and the working tree must
// be, in a file under fixtures/claims-map/reach/, either
//  (a) an added menu item `{"move": "tour:affordance", "about": ["map"], ...}`, or
//  (b) an existing `tour:affordance` item whose `about` gains "map" and/or whose
//      `feeds` gains entries, every value present before still present and in
//      the same order.
// Nothing may be dropped or reworded; every other value must be deep-equal.
// Exits 1 on any other change (naming it), 0 otherwise.
//   node docs/completion/013-N4-data/check-map-fixtures.mjs [base]   (base defaults to HEAD)
// Run from the repository root.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const base = process.argv[2] ?? 'HEAD';
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' });
const changed = git('diff', '--name-only', base, '--', 'fixtures/').split('\n').filter(Boolean);
const untracked = git('ls-files', '--others', '--exclude-standard', '--', 'fixtures/').split('\n').filter(Boolean);
const errors = [];
const accepted = [];
for (const f of untracked) errors.push(`${f}: new file`);

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// `before` as an ordered subsequence of `after`; returns the added elements, or null if not a subsequence.
function added(before, after) {
  const extra = [];
  let i = 0;
  for (const x of after) {
    if (i < before.length && same(before[i], x)) i++;
    else extra.push(x);
  }
  return i === before.length ? extra : null;
}

const isAddedMapTour = (x) => x && x.move === 'tour:affordance' && same(x.about, ['map']);

function compare(b, a, path, file) {
  if (Array.isArray(b) && Array.isArray(a) && path.endsWith('.items')) {
    const extra = added(b.map((x) => x.move), a.map((x) => x.move));
    // Match items by order of `move`; the extra ones must be rule (a).
    let j = 0;
    for (const item of a) {
      if (j < b.length && b[j].move === item.move) {
        compare(b[j], item, `${path}[${j}]`, file);
        j++;
      } else if (isAddedMapTour(item)) {
        accepted.push(`${file} ${path}: (a) added tour:affordance about ["map"]`);
      } else {
        errors.push(`${file} ${path}: added item ${JSON.stringify(item.move)} is not a tour:affordance about ["map"]`);
      }
    }
    if (j !== b.length || extra === null) errors.push(`${file} ${path}: an item was dropped or reordered`);
    return;
  }
  if (b && a && typeof b === 'object' && typeof a === 'object' && !Array.isArray(b) && !Array.isArray(a)) {
    const keys = new Set([...Object.keys(b), ...Object.keys(a)]);
    for (const k of keys) {
      if (!(k in a)) { errors.push(`${file} ${path}.${k}: dropped`); continue; }
      if (!(k in b)) { errors.push(`${file} ${path}.${k}: added key`); continue; }
      if (b.move === 'tour:affordance' && (k === 'about' || k === 'feeds') && !same(b[k], a[k])) {
        const extra = added(b[k], a[k]);
        if (extra === null) errors.push(`${file} ${path}.${k}: a previous value was dropped or reordered`);
        else if (k === 'about' && !extra.every((x) => x === 'map')) errors.push(`${file} ${path}.about: gained ${JSON.stringify(extra)}, not only "map"`);
        else accepted.push(`${file} ${path}.${k}: (b) gained ${JSON.stringify(extra)}`);
        continue;
      }
      compare(b[k], a[k], `${path}.${k}`, file);
    }
    return;
  }
  if (!same(b, a)) errors.push(`${file} ${path}: ${JSON.stringify(b)} -> ${JSON.stringify(a)}`);
}

for (const f of changed) {
  if (!f.startsWith('fixtures/claims-map/reach/') || !f.endsWith('.json')) {
    errors.push(`${f}: a change outside fixtures/claims-map/reach/*.json`);
    continue;
  }
  let before, after;
  try {
    before = JSON.parse(git('show', `${base}:${f}`));
    after = JSON.parse(readFileSync(f, 'utf8'));
  } catch (e) {
    errors.push(`${f}: cannot read before and after (${e.message.split('\n')[0]})`);
    continue;
  }
  compare(before, after, '', f);
}

for (const a of accepted) console.log(`ok   ${a}`);
for (const e of errors) console.log(`FAIL ${e}`);
console.log(`check-map-fixtures: ${changed.length} changed file(s), ${accepted.length} accepted change(s), ${errors.length} other change(s)`);
process.exit(errors.length > 0 ? 1 : 0);
