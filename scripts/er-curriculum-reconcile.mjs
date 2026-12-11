#!/usr/bin/env node
// Plan 023, unit EC1 (D12): compare an Evolution Readiness curriculum export with the PROVISIONAL table.
//   node scripts/er-curriculum-reconcile.mjs [--inputs <dir>] [--provisional <file>] [--out <file>]
// Reads docs/sims/evolution-readiness/inputs/ for concord-sequence-<n>.json (activities[].pages[]) and
// concord-activity-<n>.json (pages[]), each with embeddables under pages[].sections[].embeddables[]; activity-level
// exports are numbered by inputs/ACTIVITY-ORDER.json when present (plan 028 TE).
// No export: prints ABSENT and exits 0. An export: for each simulation page (an embed whose URL names one
// of the 24 incarnation ids, as scripts/pedagogy-te.mjs finds simulation pages) prints one line of
//   same | moved | missing | new     and writes RECONCILE.md; exit 0 if every line is `same`, 3 otherwise.
// What a `moved` page changes is one row of curriculum-provisional.json and the `pages` lists of the
// statements that name it; ids, statements and claims are untouched. No network.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SIMS = path.join(ROOT, 'docs/sims/evolution-readiness');

const arg = (name, dflt) => { const i = process.argv.indexOf(name); return i > 0 ? path.resolve(process.argv[i + 1]) : dflt; };

// The 24 ids, read from the contract file so there is one list.
export function incarnationIds(root = ROOT) {
  const t = readFileSync(path.join(root, 'packages/contracts/src/sims/evolution-readiness.ts'), 'utf8');
  const m = t.match(/ER_INCARNATION_IDS = \[([\s\S]*?)\] as const/);
  return [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
}

// The incarnation an embed URL names: the longest id that stands alone (not inside a longer id).
export function incarnationOf(url, ids) {
  let best = null;
  for (const id of ids) {
    const re = new RegExp(`(?<![A-Za-z0-9-])${id}(?![A-Za-z0-9-])`);
    if (re.test(String(url || '')) && (!best || id.length > best.length)) best = id;
  }
  return best;
}

// One export's simulation embeds, in order: [{activity (1-based or null), incarnation}].
export function embedsOf(json, ids) {
  const acts = Array.isArray(json.activities) ? json.activities : Array.isArray(json.pages) ? [json] : [];
  const out = [];
  acts.forEach((a, ai) => {
    for (const p of a.pages || []) {
      for (const sec of p.sections || []) {
        for (const e of sec.embeddables || []) {
          if (e.type !== 'MwInteractive') continue;
          const inc = incarnationOf(e.url, ids);
          if (inc) out.push({ activity: Array.isArray(json.activities) ? ai + 1 : null, incarnation: inc, page: p.name ?? null });
        }
      }
    }
  });
  return out;
}

export function reconcile(prov, exportsJson, ids, order = null) {
  const embeds = [];
  for (const j of exportsJson) {
    const list = embedsOf(j, ids);
    const at = order && !Array.isArray(j.activities) ? order.indexOf(j.id) : -1;
    if (at >= 0) {
      // Plan 028 TE: an activity-level export named in ACTIVITY-ORDER.json is that activity of the real sequence.
      for (const e of list) e.activity = at + 1;
    } else if (!Array.isArray(j.activities)) {
      // An activity-level export has no activity number: it is the provisional activity that holds most of its models.
      const tally = new Map();
      for (const e of list) { const p = prov.pages.find((x) => x.incarnation === e.incarnation); if (p) tally.set(p.activity, (tally.get(p.activity) || 0) + 1); }
      const best = [...tally.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
      for (const e of list) e.activity = best ? best[0] : 0;
    }
    embeds.push(...list);
  }
  // Rank within an activity = order of simulation embeds in that activity.
  const rank = new Map(); const exp = [];
  for (const e of embeds) { const r = (rank.get(e.activity) || 0) + 1; rank.set(e.activity, r); exp.push({ ...e, ordinal: r }); }
  const provRank = (p) => prov.pages.filter((x) => x.activity === p.activity && x.ordinal < p.ordinal).length + 1;
  // Plan 028 INT2: an incarnation may stand on two pages (three-sunlight on a2p7 and a3p2, super-model-foxes-open on
  // a10p8 and a10p9, since plan 028 RN). Pages are matched to embeds in two passes: first an embed of the same
  // incarnation in the page's own activity, then any embed of that incarnation left over; each in the table's order.
  // A single first-come pass would hand a3p2's embed to a2p7 when a2p7's own embed is missing, and report the wrong
  // page as missing.
  const rows = []; const used = new Set(); const match = new Map();
  for (const sameActivity of [true, false]) {
    for (const p of prov.pages) {
      if (match.has(p.id)) continue;
      const k = exp.findIndex((e, i) => !used.has(i) && e.incarnation === p.incarnation && (!sameActivity || e.activity === p.activity));
      if (k >= 0) { used.add(k); match.set(p.id, k); }
    }
  }
  for (const p of prov.pages) {
    const k = match.get(p.id);
    if (k === undefined) { rows.push({ status: 'missing', page: p.id, incarnation: p.incarnation, detail: `provisional activity ${p.activity}; no embed in the export` }); continue; }
    const e = exp[k];
    if (e.activity === p.activity && e.ordinal === provRank(p)) rows.push({ status: 'same', page: p.id, incarnation: p.incarnation, detail: `activity ${p.activity}, position ${e.ordinal}` });
    else rows.push({ status: 'moved', page: p.id, incarnation: p.incarnation, detail: `activity ${p.activity} position ${provRank(p)} -> activity ${e.activity} position ${e.ordinal}` });
  }
  exp.forEach((e, i) => { if (!used.has(i)) rows.push({ status: 'new', page: '-', incarnation: e.incarnation, detail: `activity ${e.activity} position ${e.ordinal}; not a provisional page` }); });
  return rows;
}

export function main(argv = process.argv) {
  const inputs = arg('--inputs', path.join(SIMS, 'inputs'));
  const provFile = arg('--provisional', path.join(SIMS, 'curriculum-provisional.json'));
  const outFile = arg('--out', path.join(SIMS, 'RECONCILE.md'));
  const files = existsSync(inputs) ? readdirSync(inputs).filter((f) => /^concord-(sequence|activity)-.*\.json$/.test(f)).sort() : [];
  if (files.length === 0) { console.log('ABSENT: no concord-sequence-*.json or concord-activity-*.json in ' + path.relative(ROOT, inputs) + '; the provisional table stands'); return 0; }
  const prov = JSON.parse(readFileSync(provFile, 'utf8'));
  const ids = incarnationIds();
  // ACTIVITY-ORDER.json ({"order": [<activity id>, ...], "source": "..."}) numbers activity-level exports by their
  // place in the real sequence; without it each is guessed from the provisional table (a tie goes to the lower number).
  const orderFile = path.join(inputs, 'ACTIVITY-ORDER.json');
  const order = existsSync(orderFile) ? JSON.parse(readFileSync(orderFile, 'utf8')).order : null;
  const exportsJson = files.map((f) => JSON.parse(readFileSync(path.join(inputs, f), 'utf8')));
  if (order) exportsJson.sort((a, b) => (order.indexOf(a.id) + 1 || 1e9) - (order.indexOf(b.id) + 1 || 1e9));
  const rows = reconcile(prov, exportsJson, ids, order);
  for (const r of rows) console.log(`${r.status}\t${r.page}\t${r.incarnation}\t${r.detail}`);
  const count = (s) => rows.filter((r) => r.status === s).length;
  const md = ['# Evolution Readiness: export against the provisional table', '',
    `Generated by \`node scripts/er-curriculum-reconcile.mjs\` from ${files.map((f) => '`' + f + '`').join(', ')}${order ? ', activities numbered by `ACTIVITY-ORDER.json`' : ''}.`,
    `same ${count('same')}, moved ${count('moved')}, missing ${count('missing')}, new ${count('new')}.`, '',
    '| Status | Page | Incarnation | Detail |', '|---|---|---|---|',
    ...rows.map((r) => `| ${r.status} | ${r.page} | ${r.incarnation} | ${r.detail} |`), ''].join('\n');
  writeFileSync(outFile, md);
  return rows.every((r) => r.status === 'same') ? 0 : 3;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main();
