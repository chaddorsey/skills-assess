#!/usr/bin/env node
// Builds extra-sections.json for the owner's round-7 page from docs/completion/030-ER2-rows.json (on main since merge 0f09adce).
// Then: node docs/pedagogy/review/intro-round-7-2026-12-11/page/build-page.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const er = JSON.parse(readFileSync(path.join(HERE, '../../../completion/030-ER2-rows.json'), 'utf8'));
const slug = (s) => s.split(':')[0].trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
const conv = (row) => {
  const choices = row.choices.map((c) => ({ id: slug(c), label: c }));
  return { id: row.id, text: row.text, context: row.context, choices, recommend: (choices.find((c) => c.id === row.recommend) ?? {}).id };
};
const s = er.sections[0];
const out = {
  intro: [
    'Your round-6 answers are applied and merged to main (unpushed): readers for ST-E-019, 013, 016 and 017, each confirmed on a real recorded run, and the intro signs on a1p3 and a1p4 no longer overlap.',
    'Three questions came out of building the readers. The dashed button is the recommendation. Answers save as you go.',
  ],
  first: [{ id: 'er2', title: s.title, member: null, what: 'Details: docs/completion/030-ER2.md.', rows: s.rows.map(conv) }],
  sections: [],
};
writeFileSync(path.join(HERE, 'extra-sections.json'), JSON.stringify(out));
console.log(out.first[0].rows.map((r) => r.id + ':' + r.recommend + ' [' + r.choices.map((c) => c.id) + ']').join('\n'));
