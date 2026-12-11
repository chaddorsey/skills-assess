#!/usr/bin/env node
// Builds extra-sections.json for the owner's round-5 page from ./030-EP-rows.json (copied from branch intro-triads at 15533237)
// and two questions written here. Then: node docs/pedagogy/review/intro-round-5-2026-12-11/page/build-page.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ep = JSON.parse(readFileSync(path.join(HERE, '030-EP-rows.json'), 'utf8'));
const slug = (s) => s.split(':')[0].trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
const conv = (row) => {
  const choices = row.choices.map((c) => ({ id: slug(c), label: c }));
  return { id: row.id, text: row.text, context: row.context, choices, recommend: (choices.find((c) => c.id === row.recommend) ?? {}).id };
};
const ch = (...pairs) => pairs.map(([id, label]) => ({ id, label }));
const s = ep.sections[0];
const mine = {
  id: 'r5-orchestrator', title: 'Two more: covered controls, and merging the branch', member: null,
  what: 'From the same unit. The second row is the branch itself: merging it does not turn intro triads on.',
  rows: [
    { id: 'R5-covered', text: 'Evolution Readiness: on both intro pages the chick\'s intro sign covers model controls (Play on a1p3, the seed buttons on a1p4). Fix where the signs stand?',
      context: 'Seen in the browser run, not fixed (docs/completion/030-EP-shots/ on branch intro-triads). A student would have to answer or wait for the signs to leave before reaching those controls. Layout only. Behind intro=1 only.',
      choices: ch(['fix', 'Yes: place the signs clear of the model\'s controls'], ['leave', 'Leave it for now'], ['other', 'Something else (say what)']), recommend: 'fix' },
    { id: 'R5-merge', text: 'Merge branch intro-triads into main now, with intro triads still off (intro=1 in no defaults profile)?',
      context: 'The branch holds the flood intro sequence and arc, and evo\'s intro port. With intro off the unit reports behaviour equal to main (replay and flood pins match), with one exception: evo records the per-box reading for every student (row EP-E-places). Before merging I would run the other regression browser specs, which the unit did not run, and re-run every check on the merged tree. Turning intro=1 on stays a separate decision of yours.',
      choices: ch(['merge', 'Yes: merge after the regression run passes, intro still off'], ['wait', 'Not yet: keep it on the branch'], ['other', 'Something else (say what)']), recommend: 'merge' },
  ],
};
const out = {
  intro: [
    'Your round-4 answers are applied. The small fixes are on main. The two flood fixes and Evolution Readiness\'s intro port are on branch intro-triads, behind intro=1. Eight questions came out of that work.',
    'The dashed button is the recommendation. Answers save as you go.',
  ],
  first: [{ id: 'ep', title: s.title, member: null, what: s.what, rows: s.rows.map(conv) }],
  sections: [mine],
};
writeFileSync(path.join(HERE, 'extra-sections.json'), JSON.stringify(out));
console.log([...out.first, ...out.sections].reduce((n, x) => n + x.rows.length, 0), 'rows');
