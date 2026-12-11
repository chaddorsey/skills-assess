#!/usr/bin/env node
// Builds extra-sections.json for the owner's round-6 page from docs/completion/030-EA-rows.json (on main since merge 60906935).
// Then: node docs/pedagogy/review/intro-round-6-2026-12-11/page/build-page.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ea = JSON.parse(readFileSync(path.join(HERE, '../../../completion/030-EA-rows.json'), 'utf8'));
const slug = (s) => s.split(':')[0].trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
const conv = (row) => {
  const choices = row.choices.map((c) => ({ id: slug(c), label: c }));
  return { id: row.id, text: row.text, context: row.context, choices, recommend: (choices.find((c) => c.id === row.recommend) ?? {}).id };
};
const s = ea.sections[0];
const out = {
  intro: [
    'Your round-5 answers are applied and branch intro-triads is merged to main (unpushed). Intro triads are on by default for flood and Evolution Readiness; intro=0 in the address turns them off. Evolution Readiness now also has the "Test this" point (a2p2, a2p7) and the words-box point (from a3p2).',
    'Seven questions came out of that work. Nothing here is approved until you answer. The dashed button is the recommendation. Answers save as you go.',
  ],
  first: [{ id: 'ea', title: 'Intro triads: decisions from the evo adapt and author points, and two of your round-5 answers as built', member: null,
    what: 'Details: docs/completion/030-EA.md. The last two rows check my reading of two of your round-5 answers.', rows: s.rows.map(conv) }],
  sections: [],
};
writeFileSync(path.join(HERE, 'extra-sections.json'), JSON.stringify(out));
console.log(out.first[0].rows.length, 'rows', out.first[0].rows.map((r) => r.id + ':' + r.recommend).join(' '));
