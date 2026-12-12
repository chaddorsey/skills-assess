#!/usr/bin/env node
// Plan 030 WR2: the intro-triad check on wildfire after WR2 (wildfirePageRun, IT4 at the page's zone count, IT11/IT12
// page-target), printed as JSON. Writes nothing. Run from the repo root:
//   node docs/completion/030-WR2-data/it-drafts.mjs > docs/completion/030-WR2-data/it-drafts.out.json
//  - `drafts`: scripts/pedagogy-intro-triads.mjs checkIntroDrafts on docs/pedagogy/store/authored/intro-drafts.json:
//    per draft row, rule by rule, AS DRAFTED and WITH THE DRAFTS APPROVED AS WRITTEN (the errors, verbatim);
//  - `approved`: every three-sign row of the wildfire statements with a computable reader (reader-status.json), activity
//    a2, checked by checkIntroRows as WR's it-probe.mjs did (a mechanism sign given its IT7 record), counted by the
//    rules that fail, and the rows that pass.
//  - `pageRun`: wildfirePageRun and the zone count / page-asked settings of wildfire's three ordered pages.
import { loadIntroContext, checkIntroRows, revealOf, checkIntroDrafts, readDraftsFile, wildfirePageRun, wildfireZoneCount, wildfirePageAsks, ruleOfError } from '../../../scripts/pedagogy-intro-triads.mjs';
import { readerStatus } from '../../../scripts/pedagogy/reader-status.mjs';

const W = 'wildfire-830';
const ctx = loadIntroContext(W);
const ids = [...readerStatus()['wildfire-model'].computable].sort();
const rows = [];
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) for (let k = j + 1; k < ids.length; k++) {
  const signs = [ids[i], ids[j], ids[k]];
  const mechanism = {};
  for (const s of signs) if (ctx.claims.get(s)?.claimKind === 'mechanism') mechanism[s] = { rule: 'refutable', refutedBy: revealOf(s, ctx).id, run: 'probe: the comparison of its G3 entry' };
  const errs = checkIntroRows(W, [{ id: 'IW-99', activity: 'a2', signs, why: 'probe', status: 'PROPOSED', ...(Object.keys(mechanism).length ? { mechanism } : {}) }], ctx);
  rows.push({ signs, fails: [...new Set(errs.map(ruleOfError))].sort(), errors: errs });
}
const byFails = {};
for (const r of rows) { const key = r.fails.join('+') || 'PASS'; byFails[key] = (byFails[key] || 0) + 1; }
const { errors, report } = checkIntroDrafts(readDraftsFile());
console.log(JSON.stringify({
  about: 'Plan 030 WR2: the intro-triad check on wildfire after WR2. drafts = checkIntroDrafts; approved = all three-sign rows of the wildfire statements with a computable reader, activity a2.',
  pageRun: Object.fromEntries(['a2p3', 'a2p4', 'a2p5'].map((p) => [p, { zones: wildfireZoneCount(p), asks: wildfirePageAsks(p), run: wildfirePageRun(p) }])),
  drafts: { errors, rows: report[W] },
  approved: { readers: ids, rows: rows.length, byFails, passing: rows.filter((r) => !r.fails.length).map((r) => r.signs), all: rows },
}, null, 1));
