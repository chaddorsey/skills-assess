#!/usr/bin/env node
// Plan 030 WR: every three-sign row of wildfire statements that now have a computable reader, checked by the intro-triad
// check itself (scripts/pedagogy-intro-triads.mjs checkIntroRows, rules IT1..IT14) on wildfire's activity a2 (the
// owner's C-wildfire: intro a2p3). Writes nothing; prints JSON. Run from the repo root:
//   node docs/completion/030-WR-data/it-probe.mjs > docs/completion/030-WR-data/it-probe.out.json
// A mechanism sign is given the record IT7 asks for (refutable, by its own G3 comparison), so IT7 is not what fails.
import { loadIntroContext, checkIntroRows, revealOf, offeredPagesOf } from '../../../scripts/pedagogy-intro-triads.mjs';
import { readerStatus } from '../../../scripts/pedagogy/reader-status.mjs';

const W = 'wildfire-830';
const ctx = loadIntroContext(W);
const ids = [...readerStatus()['wildfire-model'].computable].sort();
const rule = (e) => (/ (IT\d+):/.exec(e) || [])[1] || 'other';
const rows = [];
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) for (let k = j + 1; k < ids.length; k++) {
  const signs = [ids[i], ids[j], ids[k]];
  const mechanism = {};
  for (const s of signs) if (ctx.claims.get(s)?.claimKind === 'mechanism') mechanism[s] = { rule: 'refutable', refutedBy: revealOf(s, ctx).id, run: 'probe: the comparison of its G3 entry' };
  const row = { id: 'IW-99', activity: 'a2', signs, why: 'probe', status: 'PROPOSED', ...(Object.keys(mechanism).length ? { mechanism } : {}) };
  const errs = checkIntroRows(W, [row], ctx);
  rows.push({ signs, offeredOn: offeredPagesOf(row, ctx), fails: [...new Set(errs.map(rule))].sort(), errors: errs });
}
const byFails = {};
for (const r of rows) { const k = r.fails.join('+') || 'PASS'; byFails[k] = (byFails[k] || 0) + 1; }
const nonIT13 = rows.filter((r) => r.fails.every((f) => f === 'IT13'));
const it6 = rows.filter((r) => r.fails.includes('IT6'));
console.log(JSON.stringify({
  about: 'Plan 030 WR: all C(11,3) rows of the eleven wildfire statements with a reader, activity a2, checked by checkIntroRows. fails = the rules named in the errors.',
  readers: ids,
  scopePages: ctx.pageOrder.slice(0, ctx.scope),
  counts: { rows: rows.length, byFails, failingIT6: it6.length, failingOnlyIT13: nonIT13.length },
  perSign: Object.fromEntries(ids.map((id) => { const r = revealOf(id, ctx); return [id, { truth: ctx.claims.get(id)?.trueInModel, kind: ctx.claims.get(id)?.claimKind, reveal: r?.id, comparison: r?.comparison, minimumRuns: r?.minimumRuns, vary: (r?.vary || []).map((v) => v.setting || v.tool), a2p3: (r?.availableOn || []).find((a) => a.page === 'a2p3')?.offers ?? 'none', a2p4: (r?.availableOn || []).find((a) => a.page === 'a2p4')?.offers ?? 'none', a2p5: (r?.availableOn || []).find((a) => a.page === 'a2p5')?.offers ?? 'none' }]; })),
  rows,
}, null, 1));
