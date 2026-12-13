#!/usr/bin/env node
// Builds extra-sections.json for the owner's round-10 page from docs/completion/030-WP-rows.json (on main since merge
// 44e0396a) and one question written here.
// Then: node docs/pedagogy/review/intro-round-10-2026-12-12/page/build-page.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const wp = JSON.parse(readFileSync(path.join(HERE, '../../../completion/030-WP-rows.json'), 'utf8')).sections[0];
const slug = (s) => s.split(':')[0].trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
const conv = (row) => {
  const choices = row.choices.map((c) => (typeof c === 'string' ? { id: slug(c), label: c } : c));
  return { id: row.id, text: row.text, context: row.context, choices, recommend: (choices.find((c) => c.id === row.recommend) ?? {}).id };
};
const mine = { id: 'r10-next', title: 'What comes next on wildfire', member: null, what: 'The last unbuilt piece of the arc.', rows: [
  { id: 'R10-wf-arc', text: 'Wildfire\'s adapt point (a2p4) and write-your-own point (a2p5) are not built. Who builds them?',
    context: 'They need three things wildfire lacks: "Test this" on wildfire\'s statement card, a wildfire reader for the arc, and an anchor for its words box to ring. Your other session\'s WF3, WF5 and WF7 already built wildfire\'s claim cards and starter. A scoped proposal saying what exists and what is missing is in docs/completion/030-WP.md. You earlier set this as a later unit, after the claim readers (C-wildfire-pieces); the readers now exist, including the two-run wind reader for a2p4.',
    choices: [{ id: 'here', label: 'Build it in this session now' }, { id: 'other-session', label: 'The other (wildfire) session builds it, from the proposal' }, { id: 'later', label: 'Not yet' }], recommend: 'here' } ] };
const out = {
  intro: [
    'Your round-9 answers are applied and merged to main (unpushed). Wildfire\'s intro sequence works on a2p3 with intro=1 in the address; it is off by default until you answer the first row.',
    'The dashed button is the recommendation. Answers save as you go.',
  ],
  first: [{ id: 'wp', title: 'Wildfire: ' + wp.title, member: null, what: wp.what, rows: wp.rows.map(conv) }],
  sections: [mine],
};
writeFileSync(path.join(HERE, 'extra-sections.json'), JSON.stringify(out));
console.log([...out.first, ...out.sections].flatMap((s) => s.rows).map((r) => r.id + ':' + r.recommend).join(' '));
