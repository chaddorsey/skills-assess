#!/usr/bin/env node
// Builds extra-sections.json for the owner's round-8 page from docs/completion/030-LB-rows.json and 030-WR-rows.json
// (both on main since merges ba228fbd and 9a787c4a) and one question written here.
// Then: node docs/pedagogy/review/intro-round-8-2026-12-11/page/build-page.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const load = (f) => JSON.parse(readFileSync(path.join(HERE, '../../../completion', f), 'utf8')).sections[0];
const slug = (s) => s.split(':')[0].trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
const conv = (row) => {
  const choices = row.choices.map((c) => ({ id: slug(c), label: c }));
  return { id: row.id, text: row.text, context: row.context, choices, recommend: (choices.find((c) => c.id === row.recommend) ?? {}).id };
};
const lb = load('030-LB-rows.json');
const wr = load('030-WR-rows.json');
const mine = { id: 'r8-test', title: 'One test question', member: null, what: 'Not about students.', rows: [
  { id: 'R8-ft2', text: 'The wildfire test in ft2-triads has been failing on main since 9 December. Fix the test in this session?',
    context: 'Since WF2 (commit 44545ff2) the wildfire engine poses a statement only after a run is completed during the current page visit. The test\'s second visit reloads the page and waits for the triad without running the model, so nothing is posed. The app behaves as intended; the test needs a run added in its second visit, and its expectations rechecked against the newer claim-card and starter work. It belongs to the wildfire work in your other session, so I have left it. Reasoned from the code and docs/completion/028-FIN.md; no browser run was made for the diagnosis.',
    choices: [{ id: 'here', label: 'Fix the test in this session' }, { id: 'other-session', label: 'Leave it for the other session' }], recommend: 'here' } ] };
const out = {
  intro: [
    'Both pieces are built and merged to main (unpushed). Neither changes what a student sees by default: the wildfire readers are read by nothing yet, and the Lab\'s "Test this" point is off by default and, as built, never reached in real use.',
    'The first Lab row and the first wildfire row are the ones that decide what happens next. The dashed button is the recommendation. Answers save as you go.',
  ],
  first: [{ id: 'lb', title: 'The Lab: ' + lb.title, member: null, what: lb.what, rows: lb.rows.map(conv) }],
  sections: [{ id: 'wr', title: 'Wildfire: ' + wr.title, member: null, what: wr.what, rows: wr.rows.map(conv) }, mine],
};
writeFileSync(path.join(HERE, 'extra-sections.json'), JSON.stringify(out));
console.log([...out.first, ...out.sections].flatMap((s) => s.rows).filter((r) => !r.recommend).map((r) => r.id), 'rows without a matched recommendation');
