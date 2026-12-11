#!/usr/bin/env node
// Builds the owner's sign-off page: page/index.html = page/template.html with the review rows put in.
//   node docs/pedagogy/review/evo-out-of-draft-2026-12-10/page/build-page.mjs
// Rows come from ../items.json (written by ../build-items.mjs) and, if present, ../extra-sections.json
// (sections added by hand: pictures, the opening, parity decisions). Same inputs, same bytes.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => JSON.parse(readFileSync(path.join(HERE, '..', f), 'utf8'));
const items = existsSync(path.join(HERE, '..', 'items.json')) ? read('items.json') : { generated: '2026-12-10', sections: [] };
const extra = existsSync(path.join(HERE, '..', 'extra-sections.json')) ? read('extra-sections.json') : { sections: [] };
// The decisions come first: the plan's, then the content's; the content sections follow in the order built.
const isDecisions = (s) => s.id === 'decisions';
const sections = [...(extra.first ?? []), ...items.sections.filter(isDecisions), ...(extra.sections ?? []), ...items.sections.filter((s) => !isDecisions(s))];

// Flags added after the rows were built (extra-sections.json addFlags): appended to a row's flag, or set.
for (const s of sections) for (const r of s.rows) {
  const add = (extra.addFlags ?? {})[r.id];
  if (add) r.flag = r.flag ? `${r.flag} Also: ${add}` : add;
}
const seen = new Set();
for (const s of sections) for (const r of s.rows) {
  if (!/^[A-Za-z0-9._:-]+$/.test(r.id)) throw new Error(`row id not usable as a document id: ${r.id}`);
  if (seen.has(r.id)) throw new Error(`row id used twice: ${r.id}`);
  seen.add(r.id);
}
const data = {
  title: 'Evolution Readiness round 3, and three intro-triad questions',
  generated: items.generated,
  intro: extra.intro ?? [
    'Everything in Evolution Readiness is still a proposal and shows to students only with drafts=1. Your answers here release it.',
    'Rows with an amber stripe need a close read and are listed first in each section. For the rest, one button approves the whole section; you can still change any single row afterwards.',
    'Answers save as you go.'
  ],
  sections
};
const json = JSON.stringify(data).replace(/</g, '\\u003c');
const html = readFileSync(path.join(HERE, 'template.html'), 'utf8').replace('/*__DATA__*/', () => json);
writeFileSync(path.join(HERE, 'index.html'), html);
const flagged = sections.reduce((n, s) => n + s.rows.filter((r) => r.flag).length, 0);
console.log(`${sections.length} sections, ${seen.size} rows, ${flagged} flagged, ${Math.round(html.length / 1024)} KB`);
