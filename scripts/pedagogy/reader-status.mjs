// Plan 029, unit U2 (docs/plans/2026-12-10-029-intro-triads-investigation.md B2): the reader-status table, per
// simulation: which statements a computable reader settles from one run's facts. Derived where a rule exists (flood:
// reveal-flood.json's seenEnough; the Lab: LAB_SEEN_ENOUGH_RULES), authored where none does
// (docs/pedagogy/store/authored/reader-status.json: evolution-readiness, wildfire). Pure over the files read.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib.mjs';

export const READER_STATUS_FILE = 'docs/pedagogy/store/authored/reader-status.json';
export const READER_STATUSES = ['computable', 'approximate', 'none'];
export const READER_SIMS = ['flooding-model', 'lab', 'evolution-readiness', 'wildfire-model'];

const readRoot = (f) => readFileSync(path.join(ROOT, f), 'utf8');

// The Lab's rule claims, read from the contracts source (the `claim: "..."` of each LAB_SEEN_ENOUGH_RULES row).
function labRuleClaims(readFile) {
  const text = readFile('packages/contracts/src/sims/lab-facts.ts');
  const m = /export const LAB_SEEN_ENOUGH_RULES[^=]*=\s*\[([\s\S]*?)\n\];/.exec(text);
  if (!m) throw new Error('reader-status: LAB_SEEN_ENOUGH_RULES not found in packages/contracts/src/sims/lab-facts.ts');
  return [...m[1].matchAll(/claim:\s*"([^"]+)"/g)].map((x) => x[1]);
}

// { computable: Set, approximate: Set } per simulation.
export function readerStatus(readFile = readRoot) {
  const doc = JSON.parse(readFile(READER_STATUS_FILE));
  const out = {};
  for (const sim of READER_SIMS) {
    const s = doc.sims?.[sim];
    if (!s) throw new Error(`reader-status: ${READER_STATUS_FILE} has no entry for ${sim}`);
    if (s.rule === 'derived') {
      let ids;
      if (sim === 'flooding-model') ids = JSON.parse(readFile('docs/pedagogy/store/authored/reveal-flood.json')).entries.filter((e) => typeof e.seenEnough === 'string').map((e) => e.id);
      else if (sim === 'lab') ids = labRuleClaims(readFile);
      else throw new Error(`reader-status: no derivation rule for ${sim}`);
      out[sim] = { computable: new Set(ids), approximate: new Set() };
    } else if (s.rule === 'authored') {
      out[sim] = { computable: new Set(s.computable || []), approximate: new Set(s.approximate || []) };
    } else throw new Error(`reader-status: ${sim} rule "${s.rule}" is not derived or authored`);
  }
  return out;
}

export const statusOf = (table, sim, id) => (table[sim]?.computable.has(id) ? 'computable' : table[sim]?.approximate.has(id) ? 'approximate' : 'none');
