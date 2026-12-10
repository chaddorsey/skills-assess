// PA3 one-off: re-derive reveal-flood.json availableOn (as PA2 did) and drop instructionCannotReveal entries on retired pages.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const ROOT = process.argv[2];
const { pagesOf, deriveAvailability } = await import(pathToFileURL(path.join(ROOT, 'scripts/pedagogy-reveal.mjs')).href);
const F = path.join(ROOT, 'docs/pedagogy/store/authored/reveal-flood.json');
const d = JSON.parse(readFileSync(F, 'utf8'));
const pages = pagesOf('flooding-model');
const retired = { a4p7: 'a4p5', a5p4: 'a5p5' };
for (const x of d.entries) {
  if (!x.seeCounterpart && !x.cannotShow && x.availableOn) x.availableOn = deriveAvailability(x, pages, d.named || []);
  if (x.instructionCannotReveal) {
    const seen = new Set();
    x.instructionCannotReveal = x.instructionCannotReveal.filter((c) => { const p = retired[c.page] ?? c.page; if (seen.has(p) || retired[c.page]) { seen.add(p); return !retired[c.page] && !seen.has(p); } seen.add(p); return true; });
  }
}
writeFileSync(F, JSON.stringify(d, null, 1) + '\n');
