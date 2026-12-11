#!/usr/bin/env node
// Plan 012, unit G3: what in the simulation reveals each claim record, free of pages.
// Authored data: docs/pedagogy/store/authored/reveal-wildfire.json and reveal-flood.json (one
// entry per claim record of docs/pedagogy/store/authored/claims-<sim>.json); this file holds their
// check and the owner's review sheet for each.
//   node scripts/pedagogy-reveal.mjs            write docs/pedagogy/review/reveal-wildfire.md and reveal-flood.md
//   node scripts/pedagogy-reveal.mjs --check    print the check's errors and exit 1 if any
// `checkReveal` is also run by scripts/pedagogy-check.mjs, as every authored file there is.
//
// Vocabulary. Settings, outcomes, regions and controls are read from the code by
// `vocabularyOf` (scripts/pedagogy-claims.mjs, unit G1). Displays: wildfire's are the
// `WildfireDisplay` union of packages/contracts/src/sims/wildfire-page-table.ts; flood's are the
// side tabs the pages name (`tabs` in apps/activity/src/sims/flooding-model/pages.json). Places
// and times with no id in the code are declared in each reveal file's `named` list (the owner's
// ruling on G1's question 8: they are places and times in reveal conditions, not new settings).
//
// What each page offers. Wildfire: WILDFIRE_PAGE_TABLE (packages/contracts/src/sims/
// wildfire-page-table.ts, read through Node's type stripping). Flood: the page table
// (`FLOOD_PAGE_TABLE`, plan 011 unit F1) is on branch `flood-facts`, not in this worktree, so until
// the branches meet the offers are derived from pages.json and the defaults documented in
// docs/sims/flooding-model/INVENTORY.md (`floodPagesFromPagesJson`); every default used is quoted
// below and checked against that file. A test compares the derivation with FLOOD_PAGE_TABLE when
// that file is present.
// Output bytes depend on the inputs only.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ROOT } from './pedagogy/lib.mjs';
import { vocabularyOf, SIMS as CLAIM_SIMS } from './pedagogy-claims.mjs';
import { FORBIDDEN } from './pedagogy-ct-evidence.mjs';
import { evoOwnerMarked } from './pedagogy-scaffold-wording.mjs'; // Plan 028 AP: the owner's mark (evo guards)

export const REVEAL_SIMS = {
  'wildfire-model': { short: 'wildfire', name: 'Wildfire', reveal: 'docs/pedagogy/store/authored/reveal-wildfire.json', sheet: 'docs/pedagogy/review/reveal-wildfire.md' },
  'flooding-model': { short: 'flood', name: 'Flood', reveal: 'docs/pedagogy/store/authored/reveal-flood.json', sheet: 'docs/pedagogy/review/reveal-flood.md' },
};
export const COMPARISONS = ['zones', 'runs', 'zones-or-runs', 'within-run'];
export const NAMED_KINDS = ['place', 'time', 'display'];
// Plan 018 unit F1 (the owner's answer D13 of 2026-12-05, h8-moves: Approve): a flood entry's seen-enough condition,
// the moment a run has shown enough of the claim (design section 4.1): A past the flood's peak; B past the peak and still
// flooded; C flooded after the rain stopped; D the flood came and went; E past the peak with a gauge above its baseline;
// water-table-at-surface, the gauge's water-table line at the top of the ground (ST-F-034).
export const SEEN_ENOUGH = ['A', 'B', 'C', 'D', 'E', 'water-table-at-surface'];
export const SEEN_ENOUGH_WORDS = { A: 'past the flood\'s peak', B: 'past the peak and still flooded', C: 'flooded after the rain stopped', D: 'the flood came and went', E: 'past the peak with a gauge above its baseline', 'water-table-at-surface': 'the water-table line at the top of the ground at a gauge' };
export const TOOL_VALUES = ['not used', 'used', 'used at another place'];
export const LEVEE_VALUES = ['none', 'placed', 'placed on one bank', 'placed at another place'];
// Wildfire settings a run records as one value for the whole map (docs/research/pedagogy/12-presets.md 5.1).
export const PER_RUN_SETTINGS = ['wind-speed', 'wind-direction'];
// The fields of a reveal file's repeatedRuns record (plan 012 G5c), sorted.
export const REPEATED_RUNS_KEYS = ['basis', 'howMuchStronger', 'minimumRunsUnchanged', 'statement'];

const INV = 'docs/sims/flooding-model/INVENTORY.md';
// Flood's value spellings and the defaults the derivation uses, each with the INVENTORY passage that states it.
export const FLOOD_VALUES = {
  'rain-amount': ['light', 'medium', 'heavy', 'extreme'],
  'storm-length': ['short', 'medium', 'long', 'very long'],
  'starting-water-level': ['low', 'medium', 'high'],
  'time-period': ['past', 'present', 'future'],
};
export const FLOOD_SOURCES = [
  { what: 'rain amount, starting water level and time period spellings', file: INV, quote: 'light/medium/heavy/extreme; `startingWaterLevel` low/medium/high; `activeTimePeriod` is past/present/future' },
  { what: 'storm length words (lowercased here)', file: INV, quote: 'MUI Select, Short/Medium/Long/Very Long' },
  { what: 'extremeRain: default true; false removes Extreme', file: INV, quote: '| `extremeRain` | `true` | `false` removes the "Ext" mark' },
  { what: 'veryLongStorm: default true; false removes Very Long', file: INV, quote: '| `veryLongStorm` | `true` | `false` removes the "Very Long" menu item' },
  { what: 'maxLevees: default 10; 0 hides the levee control', file: INV, quote: '| `maxLevees` | `10` | levee budget; `0` hides the Levee control entirely' },
  { what: 'tabs: default all five side tabs', file: INV, quote: '| `tabs` | `["maps","graph","gauge1","gauge2","gauge3"]` | which side tabs exist' },
  { what: 'time period: only from the preset; past, present and future presets have no time-period buttons', file: INV, quote: 'Time period only comes from the preset.' },
  { what: 'the present preset turns the time-period buttons off', file: INV, quote: '| `present` | same map, `timePeriodButtons: false`' },
  { what: 'the past preset has no levees', file: INV, quote: '| `past` | past map, buttons off, **`maxLevees: 0`**' },
  { what: 'the future preset turns the buttons off', file: INV, quote: '| `future` | future map, buttons off |' },
  { what: 'a URL parameter wins over a preset (so timePeriodButtons=true shows the buttons on a named preset)', file: INV, quote: 'URL parameters win over presets, presets win over defaults.' },
  { what: 'timePeriodButtons shows the Past/Present/Future buttons', file: INV, quote: '| `timePeriodButtons` | `true` | show Past/Present/Future buttons in the Maps tab' },
];

const readRoot = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
const strip = (t) => t.replace(/\/\/[^\n]*/g, '');
const unionStrings = (text, name) => {
  const m = new RegExp(`export type ${name}\\s*=\\s*([^;]+);`).exec(strip(text));
  return m ? [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]) : [];
};
const parseList = (s) => String(s ?? '').replace(/^\s*\[|\]\s*$/g, '').split(',').map((x) => x.trim()).filter(Boolean);

// ---- What each page offers -------------------------------------------------------
const WILDFIRE_TABLE_FILE = 'packages/contracts/src/sims/wildfire-page-table.ts';
export const FLOOD_TABLE_FILE = 'packages/contracts/src/sims/flood-page-table.ts';
const { WILDFIRE_PAGE_TABLE } = await import(pathToFileURL(path.join(ROOT, WILDFIRE_TABLE_FILE)).href);

// One shape for both simulations: settings → offered values; tools; displays; zones.
export function wildfirePages(table = WILDFIRE_PAGE_TABLE) {
  return table.map((r) => ({
    id: r.id,
    title: r.title,
    values: {
      drought: [...r.offered.drought],
      vegetation: [...r.offered.vegetation],
      terrain: [...r.offered.terrain],
      'wind-speed': { min: r.offered['wind-speed'].min, max: r.offered['wind-speed'].max },
      'wind-direction': 'any',
      'spark-position': 'any',
    },
    tools: [...(r.tools.fireLine ? ['fireline-button'] : []), ...(r.tools.helitack ? ['helitack-button'] : [])],
    displays: [...r.displays],
    zoneCount: r.zoneCount,
    terrainEditable: r.offered.terrainEditable,
    zoneTerrains: r.start.zones.map((z) => z.terrain),
    towns: [...r.towns],
  }));
}

export function floodPagesFromPagesJson(pagesJson) {
  return pagesJson.map((p) => {
    const q = p.params || {};
    const preset = q.preset ?? 'default';
    // Plan 020, unit PA2: a page whose URL sets timePeriodButtons=true (a3p4, a5p4) shows the simulation's own Past /
    // Present / Future buttons (a URL value wins over the preset's), so it offers every map. Was: the preset's map only.
    const tp = ['past', 'present', 'future'].includes(preset) && q.timePeriodButtons !== 'true' ? [preset] : ['past', 'present', 'future'];
    const maxLevees = q.maxLevees === undefined ? 10 : Number(q.maxLevees);
    return {
      id: p.id,
      title: p.title,
      timePeriod: tp.join(', '),
      values: {
        'rain-amount': FLOOD_VALUES['rain-amount'].filter((v) => v !== 'extreme' || q.extremeRain !== 'false'),
        'storm-length': FLOOD_VALUES['storm-length'].filter((v) => v !== 'very long' || q.veryLongStorm !== 'false'),
        'starting-water-level': [...FLOOD_VALUES['starting-water-level']],
        'time-period': tp,
        levees: maxLevees > 0 ? [...LEVEE_VALUES] : ['none'],
      },
      leveesMax: maxLevees,
      tools: [],
      displays: q.tabs === undefined ? ['maps', 'graph', 'gauge1', 'gauge2', 'gauge3'] : parseList(q.tabs),
      zoneCount: 0,
    };
  });
}

export function pagesOf(sim, readFile = readRoot) {
  if (sim === 'wildfire-model') return wildfirePages();
  return floodPagesFromPagesJson(JSON.parse(readFile('apps/activity/src/sims/flooding-model/pages.json')));
}

export function displaysOf(sim, readFile = readRoot) {
  if (sim === 'wildfire-model') return unionStrings(readFile(WILDFIRE_TABLE_FILE), 'WildfireDisplay');
  const pages = JSON.parse(readFile('apps/activity/src/sims/flooding-model/pages.json'));
  const out = [];
  for (const p of pages) for (const t of parseList(p.params?.tabs)) if (!out.includes(t)) out.push(t);
  return out;
}

// ---- Availability: which pages offer everything an entry needs ----------------------
const label = (x) => x.setting ?? x.tool;
function offersValue(page, setting, v) {
  const o = page.values[setting];
  if (o === undefined) return false;
  if (o === 'any') return true;
  if (o && typeof o === 'object' && !Array.isArray(o)) return typeof v === 'number' && v >= o.min && v <= o.max;
  return o.includes(v);
}

// Requirements of one entry on one page: [{ kind: 'vary' | 'hold' | 'read' | 'comparison', ok, what }].
export function requirements(entry, page, named) {
  const out = [];
  const namedDisplay = new Map(named.filter((n) => n.kind === 'display').map((n) => [n.id, n]));
  const vary = entry.vary || [];
  for (const [i, v] of vary.entries()) {
    if (v.tool) {
      // Items marked `either` join the tool item before them (plan 012 G10b): each is still listed on its own, and
      // is met when the page offers any tool of the group (every page with a tool offers both, so no availability
      // changed when the owner's ruling of 2026-12-03 was applied).
      let first = i;
      while (first > 0 && vary[first].either) first--;
      const group = [vary[first]];
      for (let j = first + 1; j < vary.length && vary[j].either; j++) group.push(vary[j]);
      const needsTool = v.compare.some((g) => g.some((x) => x !== 'not used'));
      out.push({ kind: 'vary', ok: !needsTool || group.some((c) => page.tools.includes(c.tool)), what: `tool ${v.tool}` });
    } else {
      const missing = v.compare.filter((g) => !g.some((x) => offersValue(page, v.setting, x)));
      // `anyTwo`: any two different groups make a comparison, so the page needs two of them, not all (plan 012 G10b).
      const ok = v.anyTwo ? v.compare.length - missing.length >= 2 : missing.length === 0;
      out.push({ kind: 'vary', ok, what: `${v.setting} ${missing.map((g) => g.join(' or ')).join('; ') || ''}`.trim() });
    }
  }
  for (const h of entry.hold || []) {
    if (!h.values) continue;
    if (h.tool) { out.push({ kind: 'hold', ok: h.values.every((x) => x === 'not used') || page.tools.includes(h.tool), what: `tool ${h.tool}` }); continue; }
    // A hold with several values means any one of them (held the same in every run compared), as a vary group
    // does (plan 012 G5c, 2026-12-03: ST-W-050 holds drought at Medium or Severe). Every hold before G5c named one value.
    const ok = h.values.some((x) => offersValue(page, h.setting, x));
    out.push({ kind: 'hold', ok, what: `${h.setting} at ${h.values.join(' or ')}` });
  }
  for (const r of entry.read || []) {
    const ok = namedDisplay.has(r.display) ? true : page.displays.includes(r.display);
    out.push({ kind: 'read', ok, what: `display ${r.display}` });
  }
  if (page.zoneCount && entry.comparison && entry.comparison !== 'within-run') {
    const modes = entry.comparison === 'zones-or-runs' ? ['zones', 'runs'] : [entry.comparison];
    const zonesOk = () => {
      if ((entry.vary || []).some((v) => v.tool || PER_RUN_SETTINGS.includes(v.setting))) return false;
      const groups = combinations(entry.vary);
      if (page.zoneCount < groups) return false;
      const terrainHold = (entry.hold || []).find((h) => h.setting === 'terrain');
      if (terrainHold && !page.terrainEditable) {
        const counts = {};
        for (const t of page.zoneTerrains) if (!terrainHold.values || terrainHold.values.includes(t)) counts[t] = (counts[t] || 0) + 1;
        if (!Object.values(counts).some((n) => n >= groups)) return false;
      }
      return true;
    };
    const ok = modes.some((m) => (m === 'runs' ? true : zonesOk()));
    out.push({ kind: 'comparison', ok, what: `a comparison between zones in one run (${page.zoneCount} zones${page.terrainEditable ? '' : ', terrain locked: ' + page.zoneTerrains.join('/')})` });
  }
  return out;
}

// How many set-ups a vary list names: the product of each item's groups, where an item marked
// `together` or `either` changes with the item before it (same number of groups) and adds no factor, and an
// item marked `anyTwo` (any two different groups make a comparison; plan 012 G10b) counts as two.
export function combinations(vary = []) {
  return vary.reduce((n, v) => (v.together || v.either ? n : n * (v.anyTwo ? 2 : v.compare?.length || 1)), 1);
}

// The availability an entry should list: every page that offers all ("all"), and every page that
// lacks exactly one of the things needed ("part", with what is missing).
export function deriveAvailability(entry, pages, named) {
  const out = [];
  if (!(entry.vary || []).length && !(entry.read || []).length) return out;
  for (const p of pages) {
    const reqs = requirements(entry, p, named);
    const miss = reqs.filter((r) => !r.ok).map((r) => r.what);
    const base = p.timePeriod !== undefined ? { page: p.id, timePeriod: p.timePeriod } : { page: p.id };
    if (!miss.length) out.push({ ...base, offers: 'all' });
    else if (miss.length === 1) out.push({ ...base, offers: 'part', missing: miss });
  }
  return out;
}

// ---- Sources and quotes -------------------------------------------------------------
// A data basis item: { kind: 'data', file, key, quote }. The quote must be in the file: for
// misconceptions.json, in the tested_by entry the key names (nodes[<id>].tested_by[<sim>]); for
// teacher-guidance.json, in the expects of the entry the key names (entries[<id>].expects);
// otherwise anywhere in the file, with runs of white space read as one space.
export function quoteError(b, sim, readFile, cache) {
  if (!b.file || !b.quote) return 'a data basis without a file or a quote';
  const get = (f) => { if (!cache.has(f)) { try { cache.set(f, readFile(f)); } catch { cache.set(f, null); } } return cache.get(f); };
  const text = get(b.file);
  if (text === null) return `${b.file} does not exist`;
  if (b.file.endsWith('misconceptions.json')) {
    const m = /^nodes\[([^\]]+)\]\.tested_by\[([^\]]+)\]$/.exec(b.key || '');
    if (!m) return `key "${b.key}" is not nodes[<id>].tested_by[<sim>]`;
    const node = JSON.parse(text).nodes.find((n) => n.id === m[1]);
    if (!node) return `${m[1]} is not a node of misconceptions.json`;
    const hit = (node.tested_by || []).filter((t) => t.sim === m[2]).some((t) => [t.experiment, t.needs, t.none_possible].some((s) => typeof s === 'string' && norm(s).includes(norm(b.quote))));
    return hit ? null : `quote not in ${m[1]}'s ${m[2]} tested_by: "${b.quote}"`;
  }
  if (b.file.endsWith('teacher-guidance.json')) {
    const m = /^entries\[([^\]]+)\]\.expects$/.exec(b.key || '');
    if (!m) return `key "${b.key}" is not entries[<id>].expects`;
    const e = JSON.parse(text).entries.find((x) => x.id === m[1]);
    if (!e) return `${m[1]} is not an entry of teacher-guidance.json`;
    if (e.module !== sim) return `${m[1]} is from ${e.module}, not ${sim}`;
    return Object.values(e.expects || {}).some((v) => norm(v).includes(norm(b.quote))) ? null : `quote not in ${m[1]}'s expects: "${b.quote}"`;
  }
  if (!norm(text).includes(norm(b.quote))) return `quote not in ${b.file}: "${b.quote}"`;
  // A key "line N" must point at the line where the quote starts (or a line just before, for a wrapped passage).
  const ln = /^line (\d+)$/.exec(b.key || '');
  if (ln) {
    const lines = text.split('\n');
    const n = Number(ln[1]);
    const near = norm(lines.slice(Math.max(0, n - 1), n + 3).join(' '));
    if (!near.includes(norm(b.quote).slice(0, 20))) return `quote is not at ${b.file} line ${n}: "${b.quote}"`;
  }
  return null;
}

function strings(x, out = []) {
  if (typeof x === 'string') out.push(x);
  else if (Array.isArray(x)) for (const y of x) strings(y, out);
  else if (x && typeof x === 'object') for (const v of Object.values(x)) strings(v, out);
  return out;
}

export function loadContext(sim, readFile = readRoot) {
  const vocab = vocabularyOf(sim, readFile);
  const claims = JSON.parse(readFile(CLAIM_SIMS[sim].claims));
  const table = new Map();
  const tableText = readFile(CLAIM_SIMS[sim].table);
  for (const m of tableText.matchAll(/\{\s*id: "([^"]+)",\s*words: ("(?:[^"\\]|\\.)*")/g)) table.set(m[1], JSON.parse(m[2]));
  return { sim, vocab, claims, words: table, pages: pagesOf(sim, readFile), displays: displaysOf(sim, readFile), misconceptions: JSON.parse(readFile('docs/pedagogy/store/misconceptions.json')), readFile };
}

// ---- The check ---------------------------------------------------------------------
const FIELDS = ['vary', 'hold', 'read', 'minimumRuns', 'availableOn', 'cannotShow', 'settles'];

export function checkReveal(doc, ctx) {
  const errs = [];
  const sim = ctx.sim, S = REVEAL_SIMS[sim];
  const e = (m) => errs.push(`G3 ${S.short}: ${m}`);
  const cache = new Map();
  const checkBasis = (where, b) => {
    if (!b || typeof b !== 'object') { e(`${where}: no basis item`); return; }
    if (b.kind === 'data') { const q = quoteError(b, sim, ctx.readFile, cache); if (q) e(`${where}: ${q}`); }
    else if (b.kind === 'reading') { if (!b.reason || !String(b.reason).trim()) e(`${where}: a reading with no reason`); }
    else if (b.kind === 'derived') { if (!b.from) e(`${where}: derived with no "from"`); }
    else e(`${where}: basis kind "${b.kind}" is not data, reading or derived`);
  };
  if (doc.sim !== sim) e(`sim is "${doc.sim}", want "${sim}"`);
  if (doc.claims !== CLAIM_SIMS[sim].claims) e(`claims is "${doc.claims}", want "${CLAIM_SIMS[sim].claims}"`);
  for (const s of FLOOD_SOURCES) if (sim === 'flooding-model') { const q = quoteError({ file: s.file, quote: s.quote }, sim, ctx.readFile, cache); if (q) e(`flood default (${s.what}): ${q}`); }

  // named places, times and displays
  const named = doc.named || [];
  const namedIds = new Map();
  for (const n of named) {
    if (namedIds.has(n.id)) e(`named "${n.id}" is declared twice`);
    namedIds.set(n.id, n);
    if (!NAMED_KINDS.includes(n.kind)) e(`named "${n.id}" kind "${n.kind}" is not one of ${NAMED_KINDS.join(', ')}`);
    if (ctx.vocab.ids.has(n.id) || ctx.displays.includes(n.id)) e(`named "${n.id}" is already in the vocabulary: use it, do not declare it`);
    if (!n.plain) e(`named "${n.id}" has no plain wording`);
    if (!Array.isArray(n.basis) || !n.basis.length) e(`named "${n.id}" has no basis`);
    for (const b of n.basis || []) checkBasis(`named "${n.id}"`, b);
  }
  const isNamed = (id, kind) => namedIds.get(id)?.kind === kind;

  // The owner's rulings on this file (optional; plan 012 G5c, 2026-12-03): a list of plain sentences.
  if (doc.owner_rulings !== undefined && (!Array.isArray(doc.owner_rulings) || !doc.owner_rulings.length || doc.owner_rulings.some((r) => typeof r !== 'string' || !r.trim()))) e('owner_rulings is not a non-empty list of sentences');
  // repeatedRuns (optional; plan 012 G5c, the owner's ruling of 2026-12-03 on repeats): data only. It says that
  // repeated runs of the same comparison are stronger evidence than one run, that one run per condition still
  // counts as able to reveal (minimumRuns is unchanged), and that how much stronger is not decided. It holds no
  // number, threshold or level: a later unit that decides how much stronger changes this check with it.
  if (doc.repeatedRuns !== undefined) {
    const r = doc.repeatedRuns || {};
    const keys = Object.keys(r).sort().join(',');
    if (keys !== REPEATED_RUNS_KEYS.join(',')) e(`repeatedRuns has the fields ${keys || 'none'}, want ${REPEATED_RUNS_KEYS.join(', ')}`);
    if (typeof r.statement !== 'string' || !r.statement.trim()) e('repeatedRuns has no statement');
    if (r.minimumRunsUnchanged !== true) e('repeatedRuns.minimumRunsUnchanged is not true: one run per condition still counts as able to reveal');
    if (r.howMuchStronger !== 'not decided') e(`repeatedRuns.howMuchStronger is ${JSON.stringify(r.howMuchStronger)}, want "not decided" (no weight is decided)`);
    if (!Array.isArray(r.basis) || !r.basis.some((b) => b?.kind === 'data')) e('repeatedRuns has no data basis');
    for (const b of r.basis || []) checkBasis('repeatedRuns', b);
    const nums = (x) => (typeof x === 'number' ? 1 : x && typeof x === 'object' ? Object.values(x).reduce((n, v) => n + nums(v), 0) : 0);
    if (nums({ ...r, basis: undefined })) e('repeatedRuns holds a number: no threshold or weight is decided');
  }

  // one entry per claim record and back
  const records = new Map(ctx.claims.claims.map((r) => [r.id, r]));
  const entries = doc.entries || [];
  const count = new Map();
  for (const x of entries) count.set(x.id, (count.get(x.id) || 0) + 1);
  for (const [id, n] of count) if (n > 1) e(`${id} has ${n} entries`);
  for (const id of records.keys()) if (!count.has(id)) e(`${id} is a claim record with no reveal entry`);
  for (const id of count.keys()) if (!records.has(id)) e(`${id} has a reveal entry but is not a claim record of ${CLAIM_SIMS[sim].claims}`);
  const byId = new Map(entries.map((x) => [x.id, x]));
  const settings = new Set([...Object.values(ctx.vocab.sources)][0]);
  const controls = new Set(sim === 'wildfire-model' ? [...ctx.vocab.sources['ANCHOR_IDS (packages/contracts/src/sims/wildfire-model.ts)']] : []);

  const checkValue = (id, where, setting, v) => {
    if (sim === 'wildfire-model') {
      if (setting === 'wind-speed') { if (typeof v !== 'number' || v < 0 || v > 30) e(`${id} ${where}: wind-speed value ${JSON.stringify(v)} is not a number of mph from 0 to 30`); return; }
      const allowed = ctx.vocab.values[setting];
      if (!allowed) { e(`${id} ${where}: ${setting} has no list of values in the code; use "same"`); return; }
      if (!allowed.includes(v)) e(`${id} ${where}: "${v}" is not one of ${setting}'s values (${allowed.join(', ')})`);
    } else {
      const allowed = setting === 'levees' ? LEVEE_VALUES : FLOOD_VALUES[setting];
      if (!allowed.includes(v)) e(`${id} ${where}: "${v}" is not one of ${setting}'s values (${allowed.join(', ')})`);
    }
  };
  const checkToolValue = (id, where, v) => { if (!TOOL_VALUES.includes(v) && !isNamed(v, 'time')) e(`${id} ${where}: tool value "${v}" is neither one of ${TOOL_VALUES.join(', ')} nor a named time`); };
  const checkItemName = (id, where, x) => {
    if (x.setting && x.tool) e(`${id} ${where}: names both a setting and a tool`);
    else if (x.setting) { if (!settings.has(x.setting)) e(`${id} ${where}: setting "${x.setting}" is not in the ${S.short} vocabulary`); }
    else if (x.tool) { if (!controls.has(x.tool)) e(`${id} ${where}: tool "${x.tool}" is not a control of the ${S.short} vocabulary`); }
    else e(`${id} ${where}: names no setting or tool`);
  };

  for (const x of entries) {
    const id = x.id, r = records.get(id);
    if (!r) continue;
    const basis = x.basis || {};
    if (x.seenEnough !== undefined) {
      if (sim !== 'flooding-model') e(`${id}: seenEnough is a flood field`);
      if (!SEEN_ENOUGH.includes(x.seenEnough)) e(`${id}: seenEnough "${x.seenEnough}" is not one of ${SEEN_ENOUGH.join(', ')}`);
      if (x.cannotShow) e(`${id}: seenEnough on a claim the simulation cannot show`);
    }
    const hasConditions = (x.vary || []).length || (x.read || []).length;
    if (x.seeCounterpart) {
      const c = byId.get(x.seeCounterpart);
      if (r.nodeKind !== 'misconception') e(`${id} points at a counterpart but is not a misconception statement`);
      if (!(r.counterpart?.statements || []).some((s) => s.id === x.seeCounterpart)) e(`${id} points at ${x.seeCounterpart}, which is not its counterpart in ${CLAIM_SIMS[sim].claims}`);
      if (!c) e(`${id} points at ${x.seeCounterpart}, which has no reveal entry`);
      else if (c.seeCounterpart) e(`${id} points at ${x.seeCounterpart}, which itself points elsewhere`);
      if (hasConditions || x.minimumRuns != null || (x.availableOn || []).length || x.cannotShow) e(`${id} points at its counterpart and also has conditions of its own`);
      if (!x.why) e(`${id} points at its counterpart with no "why"`);
    } else if (x.cannotShow) {
      if (hasConditions) e(`${id} cannot be shown but has vary or read`);
      if (!x.cannotShow.reason) e(`${id} cannotShow has no reason`);
      if (!(basis.cannotShow || []).some((b) => b.kind === 'data')) e(`${id} cannotShow is not quoted from a source (basis.cannotShow has no data item)`);
      if ((x.availableOn || []).length) e(`${id} cannot be shown but lists pages`);
    } else {
      if (!(x.read || []).length) e(`${id} has no read`);
      if (!COMPARISONS.includes(x.comparison)) e(`${id} comparison "${x.comparison}" is not one of ${COMPARISONS.join(', ')}`);
      if (!Number.isInteger(x.minimumRuns) || x.minimumRuns < 1) e(`${id} minimumRuns ${JSON.stringify(x.minimumRuns)} is not a positive integer`);
      else {
        if (x.comparison !== 'within-run' && x.minimumRuns < 2) e(`${id} compares ${x.comparison} but minimumRuns is ${x.minimumRuns}`);
        if (x.comparison !== 'within-run' && !(x.vary || []).length) e(`${id} compares ${x.comparison} with nothing to vary`);
        const groups = combinations(x.vary);
        if (x.comparison !== 'within-run' && x.minimumRuns < groups) e(`${id} minimumRuns ${x.minimumRuns} is fewer than the ${groups} combinations its vary names`);
      }
      if (!x.minimumRunsReason) e(`${id} gives no reason for minimumRuns`);
      if (sim === 'flooding-model' && ['zones', 'zones-or-runs'].includes(x.comparison)) e(`${id}: flood has no zones`);
      if (x.comparison === 'zones' && (x.vary || []).some((v) => v.tool || PER_RUN_SETTINGS.includes(v.setting))) e(`${id} compares zones but varies ${x.vary.filter((v) => v.tool || PER_RUN_SETTINGS.includes(v.setting)).map(label).join(', ')}, which a run holds one value of for the whole map`);
    }
    if (r.trueInModel === true && !x.seeCounterpart && !hasConditions && !x.cannotShow) e(`${id} is true in the model with neither reveal conditions nor cannotShow`);
    if (r.trueInModel === 'unknown' && !(x.settles && x.settles.measure)) e(`${id} is unknown in the model with no "settles"`);
    if (r.trueInModel !== 'unknown' && x.settles) e(`${id} is ${r.trueInModel} in the model but has "settles"`);

    for (const [i, v] of (x.vary || []).entries()) {
      checkItemName(id, `vary[${i}]`, v);
      if (!Array.isArray(v.compare) || v.compare.length < 2 || v.compare.some((g) => !Array.isArray(g) || !g.length)) { e(`${id} vary[${i}] compare is not two or more non-empty groups`); continue; }
      if (v.together && (i === 0 || x.vary[i - 1].compare?.length !== v.compare.length)) e(`${id} vary[${i}] changes together with the item before it, which has a different number of groups or is missing`);
      // either (plan 012 G10b, the owner's ruling of 2026-12-03 on ST-W-041, 044, 045): a tool item that joins the
      // tool item before it with the same groups; a side that used either tool is on the used side.
      if (v.either !== undefined && v.either !== true) e(`${id} vary[${i}] either is not true`);
      if (v.either && v.together) e(`${id} vary[${i}] is marked both together and either`);
      if (v.either && (i === 0 || !v.tool || !x.vary[i - 1].tool || JSON.stringify(x.vary[i - 1].compare) !== JSON.stringify(v.compare))) e(`${id} vary[${i}] either must be a tool joining a tool item before it with the same groups`);
      // anyTwo (plan 012 G10b, the owner's ruling of 2026-12-03 on ST-W-001): any two different groups make a comparison.
      if (v.anyTwo !== undefined && v.anyTwo !== true) e(`${id} vary[${i}] anyTwo is not true`);
      if (v.anyTwo && (v.together || v.either || v.compare.length < 3)) e(`${id} vary[${i}] anyTwo needs three or more groups and an item of its own`);
      for (const g of v.compare) for (const val of g) v.tool ? checkToolValue(id, `vary[${i}]`, val) : checkValue(id, `vary[${i}]`, v.setting, val);
    }
    for (const [i, h] of (x.hold || []).entries()) {
      checkItemName(id, `hold[${i}]`, h);
      if (!!h.same === !!h.values) e(`${id} hold[${i}] must have exactly one of same or values`);
      for (const val of h.values || []) h.tool ? checkToolValue(id, `hold[${i}]`, val) : checkValue(id, `hold[${i}]`, h.setting, val);
      if ((x.vary || []).some((v) => label(v) === label(h))) e(`${id} holds ${label(h)}, which it also varies`);
    }
    for (const [i, rd] of (x.read || []).entries()) {
      if (!ctx.displays.includes(rd.display) && !isNamed(rd.display, 'display')) e(`${id} read[${i}]: display "${rd.display}" is neither a display of the page table nor a named display`);
      if (rd.outcome != null && !ctx.vocab.ids.has(rd.outcome)) e(`${id} read[${i}]: outcome "${rd.outcome}" is not in the ${S.short} vocabulary`);
      for (const a of rd.at || []) if (!ctx.vocab.ids.has(a) && !isNamed(a, 'place')) e(`${id} read[${i}]: place "${a}" is neither in the vocabulary nor a named place`);
      if (rd.when != null && !isNamed(rd.when, 'time')) e(`${id} read[${i}]: when "${rd.when}" is not a named time`);
      if (!rd.what) e(`${id} read[${i}] says nothing about what to read`);
    }
    // availability: what is listed is what the page tables give
    if (!x.seeCounterpart && !x.cannotShow) {
      const want = deriveAvailability(x, ctx.pages, named);
      const got = (x.availableOn || []).filter((a) => !a.authored).map(({ page, timePeriod, offers, missing }) => (offers === 'part' ? { page, ...(timePeriod !== undefined ? { timePeriod } : {}), offers, missing } : { page, ...(timePeriod !== undefined ? { timePeriod } : {}), offers }));
      if (JSON.stringify(got) !== JSON.stringify(want)) e(`${id} availableOn differs from the page tables: listed ${JSON.stringify(got)}, derived ${JSON.stringify(want)}`);
      for (const a of (x.availableOn || []).filter((a) => a.authored)) {
        if (!ctx.pages.some((p) => p.id === a.page)) e(`${id} availableOn names ${a.page}, which is not a page`);
        if (a.offers !== 'part' || !a.why) e(`${id} availableOn ${a.page}: an authored entry must be offers "part" with a why`);
        if (want.some((w) => w.page === a.page)) e(`${id} availableOn ${a.page} is authored but the tables already list it`);
      }
    }
    for (const f of Object.keys(basis)) if (!FIELDS.includes(f)) e(`${id} basis names "${f}", not one of ${FIELDS.join(', ')}`);
    for (const f of FIELDS) {
      const present = f === 'minimumRuns' ? x.minimumRuns != null : f === 'availableOn' ? (x.availableOn || []).length > 0 : f === 'vary' || f === 'hold' || f === 'read' ? (x[f] || []).length > 0 : !!x[f];
      if (present && !(basis[f] || []).length) e(`${id} has ${f} with no basis`);
      for (const b of basis[f] || []) checkBasis(`${id} basis.${f}`, b);
    }
    // instructionCannotReveal (plan 015 unit 015-F1, the owner's answer f4-reveal-026 of 2026-12-05: "Record the page
    // as unable to reveal the claim; do not loosen the condition."): pages that offer what the conditions need but
    // whose own instruction cannot meet them. Each names a page the tables list for the claim, says why, and quotes the
    // instruction (a data basis).
    if (x.instructionCannotReveal !== undefined) {
      if (!Array.isArray(x.instructionCannotReveal) || !x.instructionCannotReveal.length) e(`${id} instructionCannotReveal is not a non-empty list`);
      const listed = new Set((x.availableOn || []).map((a) => a.page));
      for (const [i, c] of (Array.isArray(x.instructionCannotReveal) ? x.instructionCannotReveal : []).entries()) {
        const where = `${id} instructionCannotReveal[${i}]`;
        if (x.seeCounterpart || x.cannotShow) e(`${where}: the entry has no conditions of its own`);
        if (!listed.has(c.page)) e(`${where}: page ${c.page} is not in the entry's availableOn`);
        if (!c.why || !String(c.why).trim()) e(`${where}: no why`);
        if (!(c.basis || []).some((b) => b?.kind === 'data')) e(`${where}: the instruction is not quoted (no data basis)`);
        for (const b of c.basis || []) checkBasis(where, b);
      }
    }
    if (x.partCannotShow) { if (!x.partCannotShow.what || !x.partCannotShow.reason) e(`${id} partCannotShow needs what and reason`); for (const b of x.partCannotShow.basis || []) checkBasis(`${id} partCannotShow`, b); if (!(x.partCannotShow.basis || []).some((b) => b.kind === 'data')) e(`${id} partCannotShow is not quoted from a source`); }
  }
  for (const s of strings(doc)) for (const w of FORBIDDEN) if (s.toLowerCase().includes(w)) e(`forbidden word "${w}" in "${s.slice(0, 80)}"`);
  return errs;
}

// ---- The Lab water model (plan 016, unit L5) ---------------------------------------------
// The Lab shares flood's claim records (one curriculum, geo-flood-678: plan 016 6b.2 Addition 1) and has its own
// reveal file, docs/pedagogy/store/authored/reveal-lab.json, with an entry only for the claims the Lab can show
// (section 2.3: "a claim may have a flood entry, a Lab entry, or both"). It is not in REVEAL_SIMS, so every loop over
// REVEAL_SIMS (flood's and wildfire's checks, sheets and the dependency check) is unchanged; pedagogy-check runs
// `checkLabReveal` inside G3. Its vocabulary: two settings (the Starting Water Level menu, a2p5 only; the Rain amount
// slider, both pages), displays that are the Lab's anchors and places that are its regions
// (packages/contracts/src/sims/lab.ts), and seen-enough conditions that must equal LAB_SEEN_ENOUGH_RULES
// (packages/contracts/src/sims/lab-facts.ts, unit L4).
export const LAB_REVEAL = { reveal: 'docs/pedagogy/store/authored/reveal-lab.json', claims: 'docs/pedagogy/store/authored/claims-flood.json', contracts: 'packages/contracts/src/sims/lab.ts', facts: 'packages/contracts/src/sims/lab-facts.ts', pages: 'apps/activity/src/sims/lab/pages.json' };
const LAB_INV = 'docs/sims/lab/INVENTORY.md';
export const LAB_VALUES = { 'starting-water-level': ['low', 'medium', 'high'], rain: 'any' };
export const LAB_SOURCES = [
  { what: 'the Starting Water Level menu: Low, Medium, High; on a2p5, not on a3p2', file: LAB_INV, quote: 'pulldown, label "Starting Water Level" on top; options Low, Medium, High' },
  { what: 'the rain slider: 0 to 1, on both pages', file: LAB_INV, quote: 'slider "Rain amount", 0 to 1 in 50 steps (0.02)' },
  { what: 'a3p2 has no Starting Water Level menu', file: LAB_INV, quote: 'a3p2 one row, `[rainSlider, playback, followRainButton]`' },
];
// Which page draws which region (contracts lab.ts: "A region of the other page's template does not currently exist").
export const LAB_PAGE_REGIONS = { 'water-table': ['river', 'left-bank', 'right-bank'], 'water-permeability': ['farm', 'pavement'] };

export function labVocabulary(readFile = readRoot) {
  const text = strip(readFile(LAB_REVEAL.contracts));
  const anchorsBlock = /export const LAB_ANCHORS = \{([^]*?)\n\} as const/.exec(text)?.[1] ?? '';
  const anchors = [...anchorsBlock.matchAll(/^\s*"?([a-z-]+)"?:\s*\{/gm)].map((m) => m[1]);
  const regions = [...(/export const LAB_REGION_NAMES = \[([^\]]*)\]/.exec(text)?.[1] ?? '').matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  const facts = strip(readFile(LAB_REVEAL.facts));
  const rulesBlock = /export const LAB_SEEN_ENOUGH_RULES[^=]*=\s*\[([^]*?)\];/.exec(facts)?.[1] ?? '';
  const seenEnough = new Map([...rulesBlock.matchAll(/claim:\s*"([^"]+)",\s*condition:\s*"([^"]+)"/g)].map((m) => [m[1], m[2]]));
  return { anchors, regions, seenEnough };
}

export function labPages(readFile = readRoot) {
  return JSON.parse(readFile(LAB_REVEAL.pages)).map((p) => {
    const regions = LAB_PAGE_REGIONS[p.params?.interactive] ?? [];
    return {
      id: p.id,
      values: { ...(p.params?.interactive === 'water-table' ? { 'starting-water-level': [...LAB_VALUES['starting-water-level']] } : {}), rain: 'any' },
      tools: [],
      displays: ['model-view'],
      regions,
      zoneCount: 0,
    };
  });
}

// A flood-style requirement list, plus one Lab rule: a read at a region is offered only where the page draws it.
export function labRequirements(entry, page) {
  const out = requirements(entry, page, []);
  for (const r of entry.read || []) {
    const missing = (r.at || []).filter((a) => !page.regions.includes(a));
    if (missing.length) out.push({ kind: 'read', ok: false, what: `region ${missing.join(' and ')}` });
  }
  return out;
}

export function deriveLabAvailability(entry, pages) {
  const out = [];
  for (const p of pages) {
    const miss = labRequirements(entry, p).filter((r) => !r.ok).map((r) => r.what);
    if (!miss.length) out.push({ page: p.id, offers: 'all' });
    else if (miss.length === 1) out.push({ page: p.id, offers: 'part', missing: miss });
  }
  return out;
}

export function loadLabContext(readFile = readRoot) {
  return { claims: JSON.parse(readFile(LAB_REVEAL.claims)), vocab: labVocabulary(readFile), pages: labPages(readFile), readFile };
}

export function checkLabReveal(doc, ctx) {
  const errs = [];
  const e = (m) => errs.push(`G3 lab: ${m}`);
  const cache = new Map();
  const checkBasis = (where, b) => {
    if (!b || typeof b !== 'object') { e(`${where}: no basis item`); return; }
    if (b.kind === 'data') { const q = quoteError(b, 'flooding-model', ctx.readFile, cache); if (q) e(`${where}: ${q}`); }
    else if (b.kind === 'reading') { if (!b.reason || !String(b.reason).trim()) e(`${where}: a reading with no reason`); }
    else if (b.kind === 'derived') { if (!b.from) e(`${where}: derived with no "from"`); }
    else e(`${where}: basis kind "${b.kind}" is not data, reading or derived`);
  };
  if (doc.sim !== 'lab') e(`sim is "${doc.sim}", want "lab"`);
  if (doc.claims !== LAB_REVEAL.claims) e(`claims is "${doc.claims}", want "${LAB_REVEAL.claims}"`);
  // OL13: the owner's alone. Until the owner's marks are applied the file says so.
  if (doc.reviewed_by_owner !== true && doc.status !== 'PROPOSED, NOT APPROVED') e('status is not "PROPOSED, NOT APPROVED" and the owner has not reviewed the file');
  for (const s of LAB_SOURCES) { const q = quoteError({ file: s.file, quote: s.quote }, 'lab', ctx.readFile, cache); if (q) e(`lab source (${s.what}): ${q}`); }
  if ((doc.named || []).length) e('named places, times or displays are not used: the Lab\'s places are its regions');
  const records = new Map(ctx.claims.claims.map((r) => [r.id, r]));
  const entries = doc.entries || [];
  const count = new Map();
  for (const x of entries) count.set(x.id, (count.get(x.id) || 0) + 1);
  for (const [id, n] of count) if (n > 1) e(`${id} has ${n} entries`);
  const { anchors, regions, seenEnough } = ctx.vocab;
  if (!anchors.length || !regions.length) e('the Lab vocabulary (anchors, regions) could not be read');
  for (const [claim, condition] of seenEnough) if (count.has(claim) && entries.find((x) => x.id === claim)?.seenEnough !== condition) e(`${claim}: seenEnough must be "${condition}" (LAB_SEEN_ENOUGH_RULES)`);
  for (const x of entries) {
    const id = x.id, r = records.get(id);
    if (!r) { e(`${id} has a reveal entry but is not a claim record of ${LAB_REVEAL.claims}`); continue; }
    if (x.cannotShow || x.seeCounterpart) e(`${id}: a Lab entry has conditions only (a claim the Lab cannot show has no entry)`);
    if (x.seenEnough !== undefined && seenEnough.get(id) !== x.seenEnough) e(`${id}: seenEnough "${x.seenEnough}" is not LAB_SEEN_ENOUGH_RULES's condition for it`);
    const basis = x.basis || {};
    if (!(x.read || []).length) e(`${id} has no read`);
    if (!COMPARISONS.includes(x.comparison) || ['zones', 'zones-or-runs'].includes(x.comparison)) e(`${id} comparison "${x.comparison}" is not runs or within-run`);
    if (!Number.isInteger(x.minimumRuns) || x.minimumRuns < 1) e(`${id} minimumRuns ${JSON.stringify(x.minimumRuns)} is not a positive integer`);
    else if (x.comparison === 'runs') {
      if (x.minimumRuns < combinations(x.vary)) e(`${id} minimumRuns ${x.minimumRuns} is fewer than the ${combinations(x.vary)} combinations its vary names`);
      if (!(x.vary || []).length) e(`${id} compares runs with nothing to vary`);
    }
    if (!x.minimumRunsReason) e(`${id} gives no reason for minimumRuns`);
    if (r.trueInModel === 'unknown' && !(x.settles && x.settles.measure)) e(`${id} is unknown in the model with no "settles"`);
    if (r.trueInModel !== 'unknown' && x.settles) e(`${id} is ${r.trueInModel} in the model but has "settles"`);
    for (const [i, it] of [...(x.vary || []).map((v) => ['vary', v]), ...(x.hold || []).map((h) => ['hold', h])].entries()) {
      const [where, item] = it;
      if (item.tool || !Object.hasOwn(LAB_VALUES, item.setting)) { e(`${id} ${where}: "${item.setting ?? item.tool}" is not a Lab setting (${Object.keys(LAB_VALUES).join(', ')})`); continue; }
      const allowed = LAB_VALUES[item.setting];
      const vals = where === 'vary' ? (item.compare || []).flat() : item.values || [];
      if (where === 'vary' && (!Array.isArray(item.compare) || item.compare.length < 2)) e(`${id} vary ${item.setting}: compare is not two or more groups`);
      if (where === 'hold' && !!item.same === !!item.values) e(`${id} hold ${item.setting}: exactly one of same or values`);
      for (const v of vals) if (allowed !== 'any' && !allowed.includes(v)) e(`${id} ${where} ${item.setting}: "${v}" is not one of ${allowed.join(', ')}`);
      void i;
    }
    for (const [i, rd] of (x.read || []).entries()) {
      if (!anchors.includes(rd.display)) e(`${id} read[${i}]: display "${rd.display}" is not an anchor of ${LAB_REVEAL.contracts}`);
      for (const a of rd.at || []) if (!regions.includes(a)) e(`${id} read[${i}]: place "${a}" is not a region of ${LAB_REVEAL.contracts}`);
      if (rd.outcome != null || rd.when != null) e(`${id} read[${i}]: the Lab has no outcome or named time`);
      if (!rd.what) e(`${id} read[${i}] says nothing about what to read`);
    }
    const want = deriveLabAvailability(x, ctx.pages);
    const got = (x.availableOn || []).map(({ page, offers, missing }) => (offers === 'part' ? { page, offers, missing } : { page, offers }));
    if (JSON.stringify(got) !== JSON.stringify(want)) e(`${id} availableOn differs from the Lab's page table: listed ${JSON.stringify(got)}, derived ${JSON.stringify(want)}`);
    for (const f of Object.keys(basis)) if (!FIELDS.includes(f)) e(`${id} basis names "${f}", not one of ${FIELDS.join(', ')}`);
    for (const f of FIELDS) {
      const present = f === 'minimumRuns' ? x.minimumRuns != null : f === 'availableOn' ? (x.availableOn || []).length > 0 : f === 'vary' || f === 'hold' || f === 'read' ? (x[f] || []).length > 0 : !!x[f];
      if (present && !(basis[f] || []).length) e(`${id} has ${f} with no basis`);
      for (const b of basis[f] || []) checkBasis(`${id} basis.${f}`, b);
    }
  }
  for (const s of strings(doc)) for (const w of FORBIDDEN) if (s.toLowerCase().includes(w)) e(`forbidden word "${w}" in "${s.slice(0, 80)}"`);
  return errs;
}

// ---- The review sheet -----------------------------------------------------------------
const tv =(t) => (t === true ? 'true' : t === false ? 'false' : 'unknown');
const fmtGroup = (g) => g.map((v) => (typeof v === 'number' ? `${v} mph` : v)).join(' or ');
const fmtItem = (x) => (x.setting ? `\`${x.setting}\`` : `the \`${x.tool}\` tool`);
const fmtBasis = (bs) => (bs || []).map((b) => (b.kind === 'data' ? `data: ${b.file}${b.key ? ' ' + b.key : ''}, "${b.quote}"` : b.kind === 'reading' ? `reading: ${b.reason}` : `derived: ${b.from}`)).join('; ');

export function summarise(doc, ctx) {
  const byId = new Map(doc.entries.map((x) => [x.id, x]));
  const resolve = (x) => (x.seeCounterpart ? byId.get(x.seeCounterpart) : x);
  const out = { revealable: [], cannot: [], unknown: [], nowhere: [], byPage: new Map(ctx.pages.map((p) => [p.id, []])), partByPage: new Map(ctx.pages.map((p) => [p.id, []])) };
  for (const r of ctx.claims.claims) {
    const x = byId.get(r.id); if (!x) continue;
    if (r.trueInModel === 'unknown') out.unknown.push(r.id);
    const c = resolve(x);
    if (!c || c.cannotShow) { out.cannot.push(r.id); continue; }
    out.revealable.push(r.id);
    const all = (c.availableOn || []).filter((a) => a.offers === 'all');
    if (!all.length) out.nowhere.push(r.id);
    for (const a of all) out.byPage.get(a.page).push(r.id);
    for (const a of (c.availableOn || []).filter((a) => a.offers === 'part')) out.partByPage.get(a.page).push(r.id);
  }
  return out;
}

export function renderSheet(doc, ctx) {
  const sim = ctx.sim, S = REVEAL_SIMS[sim];
  const recs = new Map(ctx.claims.claims.map((r) => [r.id, r]));
  const sum = summarise(doc, ctx);
  const named = new Map(doc.named.map((n) => [n.id, n]));
  const L = [];
  L.push(`# ${S.name}: what reveals each claim, for review (plan 012, unit G3)`);
  L.push('');
  L.push(`GENERATED by \`node scripts/pedagogy-reveal.mjs\` from \`${S.reveal}\`, the claim records \`${CLAIM_SIMS[sim].claims}\``);
  L.push(`and the page table (${sim === 'wildfire-model' ? '`' + WILDFIRE_TABLE_FILE + '`' : '`apps/activity/src/sims/flooding-model/pages.json` with the defaults in `' + INV + '`, until `' + FLOOD_TABLE_FILE + '` is on this branch'}). Do not edit except the \`Owner:\` lines.`);
  L.push('');
  L.push('**What this is.** For every claim record: what to change, what to hold the same, what to read and when, how many runs');
  L.push('(or zones) the comparison needs, and the pages that offer all of it; or why the simulation cannot show it. Nothing here');
  L.push('says what a run will show: the conditions are what would be compared. "data" quotes a file; "reading" is the drafting');
  L.push('agent\'s. A misconception statement is revealed by the comparison that tells it from its true counterpart; where that');
  L.push('comparison is the counterpart\'s, the block points there.');
  L.push('');
  L.push('**How to answer.** On each `Owner:` line keep `approve`, or write `change:` and what to change.');
  L.push('');
  L.push('## Summary');
  L.push('');
  L.push('| | Count | Claims |');
  L.push('|---|---|---|');
  L.push(`| Claim records | ${ctx.claims.claims.length} | |`);
  L.push(`| Revealable (conditions written, own or the counterpart's) | ${sum.revealable.length} | |`);
  L.push(`| Not showable in this simulation (cannotShow) | ${sum.cannot.length} | ${sum.cannot.join(', ')} |`);
  L.push(`| Unknown in the model (with what would settle it) | ${sum.unknown.length} | ${sum.unknown.join(', ')} |`);
  L.push(`| Revealable, but no page offers everything | ${sum.nowhere.length} | ${sum.nowhere.join(', ')} |`);
  L.push('');
  L.push('**By page.** "All": the page offers every setting, value, tool and display the claim\'s comparison needs. "Part": it lacks');
  L.push('exactly one of them; the claim\'s block says which.');
  L.push('');
  L.push(`| Page | ${sim === 'flooding-model' ? 'Time period | ' : ''}All: count | All: claims | Part: count |`);
  L.push(`|---|${sim === 'flooding-model' ? '---|' : ''}---|---|---|`);
  for (const p of ctx.pages) L.push(`| ${p.id} | ${sim === 'flooding-model' ? p.timePeriod + ' | ' : ''}${sum.byPage.get(p.id).length} | ${sum.byPage.get(p.id).join(', ')} | ${sum.partByPage.get(p.id).length} |`);
  L.push('');
  L.push('**Named places and times** (no id in the code; G1\'s question 8, the owner\'s ruling):');
  L.push('');
  for (const n of doc.named) L.push(`- \`${n.id}\` (${n.kind}${n.everyPage ? ', on every page' : ''}): ${n.plain} (${fmtBasis(n.basis)})`);
  L.push('');
  if (doc.repeatedRuns) {
    const r = doc.repeatedRuns;
    L.push(`**Repeated runs (the owner's ruling, 2026-12-03).** ${r.statement} One run per condition still counts as able to reveal a claim: \`minimumRuns\` is unchanged. How much stronger: ${r.howMuchStronger}. (${fmtBasis(r.basis)})`);
    L.push('');
  }
  if ((doc.owner_rulings || []).length) {
    L.push('**The owner\'s rulings on this file:**');
    L.push('');
    for (const r of doc.owner_rulings) L.push(`- ${r}`);
    L.push('');
  }
  const flagged = doc.entries.filter((x) => (x.flags || []).length);
  L.push(`**Flags:** ${flagged.length} claims carry at least one (${flagged.map((x) => x.id).join(', ') || 'none'}); each is in its block.`);
  L.push('');
  L.push('## Claims');
  L.push('');
  for (const r of ctx.claims.claims) {
    const x = doc.entries.find((y) => y.id === r.id);
    if (!x) continue;
    L.push(`### ${r.id} · ${r.claimKind} · ${r.nodeKind} · in the model: ${tv(r.trueInModel)}`);
    L.push('');
    L.push(`> ${ctx.words.get(r.id) ?? ''}`);
    L.push('');
    if (x.seeCounterpart) {
      L.push(`- **Revealed by the counterpart's comparison:** see ${x.seeCounterpart}. ${x.why}`);
    } else if (x.cannotShow) {
      L.push(`- **The simulation cannot show it:** ${x.cannotShow.reason} (${fmtBasis(x.basis.cannotShow)})`);
    } else {
      const cmp = { zones: 'between zones in one run', runs: 'between runs', 'zones-or-runs': 'between zones in one run or between runs', 'within-run': 'within one run' }[x.comparison];
      L.push(`- **Compare:** ${cmp}`);
      for (const v of x.vary || []) L.push(`- **Change:** ${fmtItem(v)}: ${v.compare.map(fmtGroup).join(' against ')}${v.together ? ' (changed together with the item above, not crossed with it)' : ''}${v.either ? ' (either tool counts: changed with the item above, not crossed with it; a run that used this tool, the one above or both is on the used side; the owner\'s ruling of 2026-12-03)' : ''}${v.anyTwo ? ' (any two different values are a comparison; the owner\'s ruling of 2026-12-03)' : ''}${v.note ? ` (${v.note})` : ''}`);
      if (!(x.vary || []).length) L.push('- **Change:** nothing; the comparison is between places or times in one run');
      L.push(`  - basis: ${fmtBasis(x.basis.vary) || 'none'}`);
      L.push(`- **Hold:** ${(x.hold || []).map((h) => `${fmtItem(h)} ${h.same ? 'the same' : 'at ' + fmtGroup(h.values)}`).join('; ') || 'nothing named'}`);
      if ((x.hold || []).length) L.push(`  - basis: ${fmtBasis(x.basis.hold)}`);
      for (const rd of x.read) {
        const at = (rd.at || []).map((a) => `\`${a}\``).join(', ');
        L.push(`- **Read:** ${rd.what} (display \`${rd.display}\`${rd.outcome ? `, outcome \`${rd.outcome}\`` : ''}${at ? `, at ${at}` : ''}${rd.when ? `, when \`${rd.when}\`: ${named.get(rd.when)?.plain}` : ''})`);
      }
      L.push(`  - basis: ${fmtBasis(x.basis.read)}`);
      L.push(`- **Runs or zones:** ${x.minimumRuns}. ${x.minimumRunsReason}`);
      const all = (x.availableOn || []).filter((a) => a.offers === 'all');
      const part = (x.availableOn || []).filter((a) => a.offers === 'part');
      L.push(`- **Offered in full on:** ${all.map((a) => a.page + (a.timePeriod ? ` (${a.timePeriod})` : '')).join(', ') || 'no page'}`);
      for (const a of part) L.push(`  - in part on ${a.page}${a.timePeriod ? ` (${a.timePeriod})` : ''}: ${a.authored ? a.why : 'missing ' + a.missing.join('; ')}`);
      for (const c of x.instructionCannotReveal || []) L.push(`- **The page's own instruction cannot reveal it (the owner's ruling of 2026-12-05):** ${c.page}: ${c.why} (${fmtBasis(c.basis)})`);
    }
    if (x.seenEnough) L.push(`- **Seen enough (plan 018 F1; the owner's answer D13):** ${x.seenEnough}, ${SEEN_ENOUGH_WORDS[x.seenEnough]}`);
    if (x.partCannotShow) L.push(`- **Part the simulation cannot show:** ${x.partCannotShow.what}: ${x.partCannotShow.reason} (${fmtBasis(x.partCannotShow.basis)})`);
    if (x.settles) L.push(`- **Would settle it (a measurement, not a prediction):** ${x.settles.measure}${x.basis.settles ? ` (${fmtBasis(x.basis.settles)})` : ''}`);
    for (const n of x.notes || []) L.push(`- Note: ${n}`);
    for (const f of x.flags || []) L.push(`- **Flag:** ${f}`);
    L.push('- Owner: approve | change:');
    L.push('');
  }
  return L.join('\n');
}

// ---- Plan 023, unit EC5: Evolution Readiness (new; the code above is unchanged) ------------------------------------
// One entry per claim record of claims-evo.json. An entry names its facts layer (`events`: the record's own events
// show it; `state`: it needs the model's state, plan 023 D6), the comparison (`within-run` or `runs`), the settings it
// varies or holds (ER_SETTING_IDS), what it reads (a display: `field`, `graph` or `message`; series of
// ER_GRAPH_SERIES; regions of ER_REGION_NAMES; an outcome), the events (ER_EVENTS) and controls (ER_ANCHORS) that
// bear on it, and `availableOn`, derived here: each of the statement's pages that offers everything ("all") or at
// least one read and every setting ("part", with what is missing). What a page offers: its incarnation's controls
// (ER_ANCHORS_BY_MODEL, apps/activity/src/sims/evolution-readiness/layout.ts), the field always, a graph where
// incarnations.json's `graph` is not "none", a message where messages.json holds strings for it, and the settings
// its controls set (SETTING_CONTROLS) or the reveal file's `pageSettings` names with a quoted basis.
export const EVO_REVEAL = { sim: 'evolution-readiness', short: 'evo', name: 'Evolution Readiness', reveal: 'docs/pedagogy/store/authored/reveal-evo.json', claims: 'docs/pedagogy/store/authored/claims-evo.json', sheet: 'docs/pedagogy/review/reveal-evo.md' };
export const EVO_LAYERS = ['events', 'state'];
export const EVO_DISPLAYS = ['field', 'graph', 'message'];
export const EVO_COMPARISONS = ['runs', 'within-run'];
// The settings a control sets (facts/settings.ts reads each from that control's ControlChanged).
export const EVO_SETTING_CONTROLS = { rain: ['water-level-select', 'rain-ok'], dam: ['build-button', 'remove-button'], 'mountain-height': ['mountains1', 'mountains2', 'mountains3', 'mountains4', 'mountains5'], steering: ['up', 'left', 'right', 'down'] };
const ER_CONTRACT = await import(pathToFileURL(path.join(ROOT, 'packages/contracts/src/sims/evolution-readiness.ts')).href);
const { ER_PAGE_TABLE } = await import(pathToFileURL(path.join(ROOT, 'packages/contracts/src/sims/evolution-readiness-page-table.ts')).href);
// Plan 023, orchestrator, after the session-2 merge of plan 022 (ccc32da4): layout.ts now imports
// `@hazbot/sim-host/sims/evolution-readiness` (ER4's graph read and region locator), which plain Node cannot resolve
// from a script (a workspace alias and extension-less TypeScript imports). Only the table of anchors per incarnation
// is read here, so that one specifier is answered with a stub while layout.ts loads (was: a bare import of layout.ts).
const { registerHooks } = await import('node:module');
const simHostStub = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '@hazbot/sim-host/sims/evolution-readiness') return { url: 'data:text/javascript,export const erGraphRead = null; export const erRegionLocator = null;', shortCircuit: true };
    return nextResolve(specifier, context);
  },
});
const { ER_ANCHORS_BY_MODEL } = await import(pathToFileURL(path.join(ROOT, 'apps/activity/src/sims/evolution-readiness/layout.ts')).href);
simHostStub.deregister();

export function evoPages(doc, readFile = readRoot) {
  const graph = Object.fromEntries(JSON.parse(readFile('apps/activity/src/sims/evolution-readiness/incarnations.json')).incarnations.map((i) => [i.id, i.graph]));
  const msgs = JSON.parse(readFile('docs/sims/evolution-readiness/inputs/messages.json')).incarnations;
  return ER_PAGE_TABLE.map((p) => {
    const controls = [...ER_ANCHORS_BY_MODEL[p.incarnation]];
    const displays = ['field', ...(graph[p.incarnation] !== 'none' ? ['graph'] : []), ...((msgs[p.incarnation]?.strings ?? []).length ? ['message'] : [])];
    const settings = [...Object.entries(EVO_SETTING_CONTROLS).filter(([, cs]) => cs.some((c) => controls.includes(c))).map(([s]) => s), ...(doc.pageSettings?.[p.incarnation]?.settings ?? [])];
    return { page: p.id, incarnation: p.incarnation, controls, displays, settings };
  });
}

export function deriveEvoAvailability(entry, statementPages, pages) {
  const out = [];
  for (const id of statementPages) {
    const p = pages.find((x) => x.page === id);
    if (!p) continue;
    const settingsMissing = [...(entry.vary ?? []), ...(entry.hold ?? [])].map((v) => v.setting).filter((s) => !p.settings.includes(s));
    const readsOffered = (entry.read ?? []).filter((r) => p.displays.includes(r.display));
    if (settingsMissing.length || !readsOffered.length) continue;
    const missing = [...(entry.read ?? []).filter((r) => !p.displays.includes(r.display)).map((r) => `display ${r.display}`), ...(entry.controls ?? []).filter((c) => !p.controls.includes(c)).map((c) => `control ${c}`)];
    out.push(missing.length ? { page: id, offers: 'part', missing } : { page: id, offers: 'all' });
  }
  return out;
}

export function loadEvoRevealContext(readFile = readRoot) {
  const doc = JSON.parse(readFile(EVO_REVEAL.reveal));
  const claims = JSON.parse(readFile(EVO_REVEAL.claims));
  const settings = arrayStringsOf(readFile('apps/activity/src/sims/evolution-readiness/facts/settings.ts'), 'ER_SETTING_IDS');
  const outcomes = [...arrayStringsOf(readFile('apps/activity/src/sims/evolution-readiness/facts/verdicts.ts'), 'ER_VERDICT_OUTCOMES'), ...arrayStringsOf(readFile('apps/activity/src/sims/evolution-readiness/facts/state-read.ts'), 'ER_STATE_OUTCOMES')];
  return {
    claims, pages: evoPages(doc, readFile), settings, outcomes,
    events: [...ER_CONTRACT.ER_EVENTS], controls: Object.keys(ER_CONTRACT.ER_ANCHORS), regions: [...ER_CONTRACT.ER_REGION_NAMES], series: [...ER_CONTRACT.ER_GRAPH_SERIES],
    readFile: (f) => { try { return readFile(f); } catch { return null; } },
  };
}
function arrayStringsOf(text, name) {
  const m = new RegExp(`export const ${name}\\s*=\\s*\\[([^\\]]*)\\]`).exec(text);
  return m ? [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]) : [];
}

export function checkEvoReveal(doc, ctx) {
  const errs = [];
  const e = (m) => errs.push(`G3 evo: ${m}`);
  if (doc.status !== 'PROPOSED') e(`status is ${JSON.stringify(doc.status)}, not PROPOSED`);
  if (doc.reviewed_by_owner !== false) e('reviewed_by_owner is not false');
  // Plan 028, unit AP (G-CL; the owner's DEC-guards yes, 2026-12-10): a record may be reviewed by the owner when it
  // carries the owner's mark (evoOwnerMarked; approvedBy names docs/completion/EVO-OWNER-ANSWERS-2026-12-10.md). The
  // file stays PROPOSED with reviewed_by_owner false: the marks are per item. Old value: reviewed_by_owner false on
  // every record.
  for (const x of doc.entries ?? []) if (x.reviewed_by_owner !== undefined && !(x.reviewed_by_owner === true && evoOwnerMarked(x))) e(`${x.id} reviewed_by_owner is set without the owner's mark`);
  const claims = ctx.claims.claims ?? [];
  const ids = (doc.entries ?? []).map((x) => x.id);
  if (JSON.stringify(ids) !== JSON.stringify(claims.map((c) => c.id))) e(`the entries' ids (${ids.length}) are not the claim records' ids in order (${claims.length})`);
  const pageIds = ctx.pages.map((p) => p.page);
  for (const [inc, ps] of Object.entries(doc.pageSettings ?? {})) {
    for (const s of ps.settings ?? []) if (!ctx.settings.includes(s)) e(`pageSettings ${inc}: "${s}" is not in ER_SETTING_IDS`);
    if (!(ps.basis ?? []).length) e(`pageSettings ${inc} has no basis`);
    for (const b of ps.basis ?? []) { const t = ctx.readFile(b.file); if (t === null || !t.includes(b.quote)) e(`pageSettings ${inc}: quote ${JSON.stringify(b.quote)} is not in ${b.file}`); }
  }
  for (const x of doc.entries ?? []) {
    const id = x.id, c = claims.find((r) => r.id === id);
    if (!EVO_LAYERS.includes(x.layer)) e(`${id} layer ${JSON.stringify(x.layer)} is not events or state`);
    if (typeof x.layerWhy !== 'string' || !x.layerWhy.trim()) e(`${id} says no reason for its layer`);
    if (!EVO_COMPARISONS.includes(x.comparison)) e(`${id} comparison ${JSON.stringify(x.comparison)} is not ${EVO_COMPARISONS.join(' or ')}`);
    if (x.comparison === 'within-run' && (x.vary ?? []).length) e(`${id} is within-run and varies a setting (a run records its settings once)`);
    if (x.comparison === 'runs' && !(x.vary ?? []).length) e(`${id} compares runs and varies nothing`);
    for (const v of x.vary ?? []) {
      if (!ctx.settings.includes(v.setting)) e(`${id} vary ${JSON.stringify(v.setting)} is not a setting of ER_SETTING_IDS`);
      if (!Array.isArray(v.compare) || v.compare.length < 2 || v.compare.some((g) => !Array.isArray(g) || !g.length)) e(`${id} vary ${v.setting} compare is not two or more groups`);
      if (typeof v.together !== 'boolean' || typeof v.either !== 'boolean') e(`${id} vary ${v.setting} together and either must be booleans`);
    }
    for (const h of x.hold ?? []) {
      if (!ctx.settings.includes(h.setting)) e(`${id} hold ${JSON.stringify(h.setting)} is not a setting of ER_SETTING_IDS`);
      if (!(h.same === true || (Array.isArray(h.values) && h.values.length))) e(`${id} hold ${h.setting} has neither same nor values`);
    }
    if (!(x.read ?? []).length) e(`${id} reads nothing`);
    for (const r of x.read ?? []) {
      if (!EVO_DISPLAYS.includes(r.display)) e(`${id} display ${JSON.stringify(r.display)} is not one of ${EVO_DISPLAYS.join(', ')}`);
      if (r.outcome !== undefined && r.outcome !== null && !ctx.outcomes.includes(r.outcome)) e(`${id} outcome ${JSON.stringify(r.outcome)} is not an Evolution Readiness outcome`);
      for (const a of r.at ?? []) if (!ctx.regions.includes(a)) e(`${id} region ${JSON.stringify(a)} is not in ER_REGION_NAMES`);
      for (const s of r.series ?? []) if (!ctx.series.includes(s)) e(`${id} series ${JSON.stringify(s)} is not in ER_GRAPH_SERIES`);
      if (r.series && r.display !== 'graph') e(`${id} names series on the ${r.display} display`);
      if (typeof r.what !== 'string' || !r.what.trim()) e(`${id} a read says nothing of what is read`);
    }
    for (const ev of x.events ?? []) if (!ctx.events.includes(ev)) e(`${id} event ${JSON.stringify(ev)} is not in ER_EVENTS`);
    for (const k of x.controls ?? []) if (!ctx.controls.includes(k)) e(`${id} control ${JSON.stringify(k)} is not in ER_ANCHORS`);
    if (!Number.isInteger(x.minimumRuns) || x.minimumRuns < (x.comparison === 'runs' ? 2 : 1)) e(`${id} minimumRuns ${x.minimumRuns} is too small for a ${x.comparison} comparison`);
    for (const a of x.availableOn ?? []) if (!pageIds.includes(a.page)) e(`${id} page ${a.page} is not one of the ${pageIds.length} curriculum pages`);
    if (c) {
      const want = deriveEvoAvailability(x, c.pages, ctx.pages);
      if (JSON.stringify(x.availableOn) !== JSON.stringify(want)) e(`${id} availableOn ${JSON.stringify(x.availableOn)} differs from the derivation ${JSON.stringify(want)}`);
      if (!want.length) e(`${id} no page of the statement offers it`);
    }
    if (JSON.stringify(x.flags ?? []) !== JSON.stringify(c?.flags?.length ? c.flags : [])) e(`${id} flags differ from the claim record's`);
  }
  for (const s of strings(doc)) for (const w of FORBIDDEN) if (new RegExp(`\\b${w}\\b`, 'i').test(s)) e(`forbidden word "${w}" in "${s.slice(0, 60)}"`);
  return errs;
}

export function renderEvoRevealSheet(doc, ctx) {
  const L = [];
  L.push('# Evolution Readiness: what reveals each claim (plan 023, unit EC5)');
  L.push('');
  L.push(`GENERATED by \`node scripts/pedagogy-reveal.mjs\` from \`${EVO_REVEAL.reveal}\`. Do not edit except the \`Owner:\` lines.`);
  L.push('');
  L.push('**PROPOSED, NOT APPROVED (plan 023 D3).** For each claim: the facts layer it needs (`events`: the record\'s own');
  L.push('events show it; `state`: it needs what the model holds, plan 023 D6), the comparison, the settings varied or held,');
  L.push('what is read and where, and the pages that offer it ("part": the page lacks what is listed).');
  L.push('');
  L.push('| Layer | Claims |');
  L.push('|---|---|');
  for (const l of EVO_LAYERS) L.push(`| ${l} | ${doc.entries.filter((x) => x.layer === l).length} |`);
  L.push('');
  const words = new Map((ctx.claims.claims ?? []).map((c) => [c.id, c.relation.plain]));
  for (const x of doc.entries) {
    L.push(`## ${x.id}`);
    L.push('');
    L.push(`${words.get(x.id) ?? ''}`);
    L.push('');
    L.push(`- Layer: **${x.layer}**. ${x.layerWhy}`);
    L.push(`- Comparison: ${x.comparison}; at least ${x.minimumRuns} run(s). ${x.minimumRunsReason ?? ''}`.trimEnd());
    for (const v of x.vary) L.push(`- Varies \`${v.setting}\`: ${v.compare.map((g) => g.join(' or ')).join(' against ')}.`);
    for (const h of x.hold) L.push(`- Holds \`${h.setting}\`: ${h.same ? 'the same' : h.values.join(' or ')}.`);
    for (const r of x.read) L.push(`- Reads the ${r.display}: ${r.what}${r.series ? ` (series ${r.series.join(', ')})` : ''}${r.at?.length ? ` at ${r.at.join(', ')}` : ''}${r.outcome ? `; outcome \`${r.outcome}\`` : ''}.`);
    if (x.events.length) L.push(`- Events: ${x.events.join(', ')}.`);
    if (x.controls.length) L.push(`- Controls: ${x.controls.join(', ')}.`);
    L.push(`- Pages: ${x.availableOn.map((a) => (a.offers === 'all' ? a.page : `${a.page} (part; lacks ${a.missing.join(', ')})`)).join(', ')}.`);
    for (const f of x.flags ?? []) L.push(`- **Flag:** ${f}`);
    L.push('- Owner: approve | change:');
    L.push('');
  }
  return L.join('\n');
}

export function run({ check = false, readFile = readRoot, write = true, outDir = null } = {}) {
  const errs = [], sheets = {};
  for (const sim of Object.keys(REVEAL_SIMS)) {
    const ctx = loadContext(sim, readFile);
    const doc = JSON.parse(readFile(REVEAL_SIMS[sim].reveal));
    errs.push(...checkReveal(doc, ctx));
    if (!check) sheets[sim] = renderSheet(doc, ctx);
  }
  // Plan 023, unit EC5: Evolution Readiness's reveal entries and sheet.
  {
    const ctx = loadEvoRevealContext(readFile);
    const doc = JSON.parse(readFile(EVO_REVEAL.reveal));
    errs.push(...checkEvoReveal(doc, ctx));
    if (!check) sheets[EVO_REVEAL.sim] = renderEvoRevealSheet(doc, ctx);
  }
  if (check || errs.length) return { errs, sheets };
  if (write) for (const [sim, md] of Object.entries(sheets)) {
    const sheet = sim === EVO_REVEAL.sim ? EVO_REVEAL.sheet : REVEAL_SIMS[sim].sheet;
    const out = outDir ? path.join(outDir, path.basename(sheet)) : path.join(ROOT, sheet);
    mkdirSync(path.dirname(out), { recursive: true });
    writeFileSync(out, md);
  }
  return { errs, sheets };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const { errs } = run({ check });
  for (const x of errs) console.error(x);
  if (errs.length) { console.error(`${errs.length} problem(s)`); process.exit(1); }
  console.log(check ? 'pedagogy-reveal: check passed' : `pedagogy-reveal: wrote ${[...Object.values(REVEAL_SIMS).map((s) => s.sheet), EVO_REVEAL.sheet].join(', ')}`);
}
