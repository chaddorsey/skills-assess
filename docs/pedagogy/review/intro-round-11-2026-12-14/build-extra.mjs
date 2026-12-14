#!/usr/bin/env node
// Builds extra-sections.json for the owner's round-11 page from docs/completion/030-WA-rows.json (on main since merge 5347ca68).
// Then: node docs/pedagogy/review/intro-round-11-2026-12-14/page/build-page.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const wa = JSON.parse(readFileSync(path.join(HERE, '../../../completion/030-WA-rows.json'), 'utf8')).sections[0];
const slug = (s) => s.split(':')[0].trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
const conv = (row) => {
  const choices = row.choices.map((c) => (typeof c === 'string' ? { id: slug(c), label: c } : c));
  return { id: row.id, text: row.text, context: row.context, choices, recommend: (choices.find((c) => c.id === row.recommend) ?? {}).id };
};
const out = {
  intro: [
    'Your round-10 answers are applied and merged to main (unpushed). Wildfire now has the whole arc, on by default: the intro sequence on a2p3, the "Test this" point on a2p4 and the write-your-own point on a2p5. intro=0 in the address turns it off.',
    'Nine questions came out of building it. The third, about how a student reaches the adapt point on a2p4, is the one that changes what a student experiences. The dashed button is the recommendation. Answers save as you go.',
  ],
  first: [{ id: 'wa', title: 'Wildfire: ' + wa.title, member: null, what: wa.what, rows: wa.rows.map(conv) }],
  sections: [],
};
writeFileSync(path.join(HERE, 'extra-sections.json'), JSON.stringify(out));
console.log(out.first[0].rows.map((r) => r.id + ':' + r.recommend).join(' '));
