#!/usr/bin/env node
// Builds extra-sections.json for the owner's round-9 page from docs/completion/030-WR2-rows.json and 030-LB2-rows.json
// (on main since merges 044c113d and b15a5921).
// Then: node docs/pedagogy/review/intro-round-9-2026-12-11/page/build-page.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const load = (f) => JSON.parse(readFileSync(path.join(HERE, '../../../completion', f), 'utf8')).sections[0];
const slug = (s) => s.split(':')[0].trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
const conv = (row) => {
  const choices = row.choices.map((c) => (typeof c === 'string' ? { id: slug(c), label: c } : c));
  return { id: row.id, text: row.text, context: row.context, choices, recommend: (choices.find((c) => c.id === row.recommend) ?? {}).id };
};
const wr = load('030-WR2-rows.json');
const lb = load('030-LB2-rows.json');
const out = {
  intro: [
    'Your round-8 answers are applied and merged to main (unpushed). The Lab\'s "Test this" point is now on by default. Nothing a wildfire student sees has changed.',
    'The first six rows are new student-facing wording, drafted for wildfire\'s intro page a2p3 and not yet approved: please read those closely. To edit one, choose edit and type the wording in the note. The dashed button is the recommendation. Answers save as you go.',
  ],
  first: [{ id: 'wr2', title: 'Wildfire: ' + wr.title, member: null, what: wr.what, rows: wr.rows.map(conv) }],
  sections: [{ id: 'lb2', title: 'The Lab: ' + lb.title, member: null, what: lb.what, rows: lb.rows.map(conv) }],
};
writeFileSync(path.join(HERE, 'extra-sections.json'), JSON.stringify(out));
console.log([...out.first, ...out.sections].flatMap((s) => s.rows).map((r) => r.id + ':' + r.recommend).join(' '));
