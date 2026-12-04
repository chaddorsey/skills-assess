#!/usr/bin/env node
// Plan 012, unit G14: affordance tours mapped to claim paths.
//   node scripts/pedagogy-affordances.mjs            writes the contracts table and the review sheet
//   node scripts/pedagogy-affordances.mjs --check    checks the authored files and that both outputs are current
//
// Inputs (read, never written), per simulation:
//  - docs/pedagogy/store/authored/affordances-<sim>.json (G14; APPROVED by the owner 2026-12-04, plan 012 R1): one entry per tool, control or display a
//    reveal condition names, with its targets, pages, wordless tour (or the reason it has none) and how the record
//    shows its use;
//  - docs/pedagogy/store/authored/reveal-<sim>.json (G3, owner-reviewed 2026-12-03): every claim's vary, hold and
//    read items, from which the claim -> affordances table is DERIVED here (never authored);
//  - the page tables (packages/contracts/src/sims/wildfire-page-table.ts, flood-page-table.ts), for the page ids.
// Outputs:
//  - packages/contracts/src/claims/claim-affordances.ts (GENERATED): ids, targets, pages, tour scripts and use
//    rules; no plain words, nothing shown to a student. Types in ./claim-affordance.ts;
//  - docs/pedagogy/review/affordance-tours.md (GENERATED): the owner's sheet, one row per affordance, in plain words,
//    with an owner column. Status PROPOSED until the owner marks it; the marks are then entered in the authored
//    files (status APPROVED, reviewed_by_owner, a `review` record with the answers to the sheet's general questions,
//    and each entry's `owner`: the answer for its row, verbatim), and the sheet prints them. Never edit the sheet.
//
// Which G3 items a claim needs (the derivation, stated once): every `vary` item (a setting or tool the student
// changes); every `hold` item that names `values` other than "not used" (a setting the student must set to a
// value, or a tool that must be used); every `read` display. A `hold` with `same: true` needs nothing (keeping a
// setting the same needs no control), and a tool held "not used" needs nothing. A claim whose reveal entry points at
// its counterpart (`seeCounterpart`) needs its counterpart's affordances; a claim the model cannot show needs none.
//
// Fails (exit 1), naming the item, if: an affordance id is duplicated or is no G3 item; a G3 item has no affordance;
// an entry has neither a tour nor a reason, or both; a tour step is not one of lookAt, pointAt, pulse, clearPulse,
// goHome or a wait; a tour target is not among the entry's targets; a tour does not end clearPulse, goHome; a page
// is not a page of the simulation; a use rule is malformed.
// Output bytes depend on the inputs only.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ROOT } from './pedagogy/lib.mjs';

export const DEFAULT_OUT = path.join(ROOT, 'packages', 'contracts', 'src', 'claims', 'claim-affordances.ts');
export const SHEET_OUT = path.join(ROOT, 'docs', 'pedagogy', 'review', 'affordance-tours.md');
export const SIMS = [
  { sim: 'wildfire-model', short: 'wildfire', title: 'Wildfire', tableName: 'WILDFIRE_AFFORDANCES', claimsName: 'WILDFIRE_CLAIM_AFFORDANCES' },
  { sim: 'flooding-model', short: 'flood', title: 'Flood', tableName: 'FLOOD_AFFORDANCES', claimsName: 'FLOOD_CLAIM_AFFORDANCES' },
];
export const inputsOf = (short) => ({
  affordances: `docs/pedagogy/store/authored/affordances-${short}.json`,
  reveal: `docs/pedagogy/store/authored/reveal-${short}.json`,
});

const { WILDFIRE_PAGE_TABLE } = await import(pathToFileURL(path.join(ROOT, 'packages/contracts/src/sims/wildfire-page-table.ts')).href);
const { FLOOD_PAGE_TABLE } = await import(pathToFileURL(path.join(ROOT, 'packages/contracts/src/sims/flood-page-table.ts')).href);
export const PAGE_IDS = {
  'wildfire-model': WILDFIRE_PAGE_TABLE.map((r) => r.id),
  'flooding-model': FLOOD_PAGE_TABLE.map((r) => r.id),
};

export const KINDS = ['setting', 'tool', 'display'];
export const TOUR_VERBS = ['lookAt', 'pointAt', 'pulse', 'clearPulse', 'goHome'];
export const USE_KINDS = ['student-event', 'flood-consulted', 'not-observable'];
export const FLOOD_CONSULTED = ['graph-tab', 'gauge-tab', 'time-slider', 'map-layer', 'places-layer', 'points-of-interest-layer', 'levee-mode', 'pause-mid-run'];

const readRoot = (f) => readFileSync(path.join(ROOT, f), 'utf8');

// "anchor:x" -> {kind:anchor,id:x}; "region:name" -> {kind:region,name}; "graph" -> {kind:graph}.
export function parseTarget(s) {
  if (s === 'graph') return { kind: 'graph' };
  let m = /^anchor:([a-z0-9-]+)$/.exec(s);
  if (m) return { kind: 'anchor', id: m[1] };
  m = /^region:([a-z0-9-]+)$/.exec(s);
  if (m) return { kind: 'region', name: m[1] };
  return null;
}

// One step of a tour: a verb with an optional target, or a wait. Returns {verb, target} (target as the targets
// list spells it: `anchor:x`, `region:name`), or null.
export function parseStep(line) {
  if (/^wait \d+(ms|s)$/.test(line)) return { verb: 'wait', target: null };
  let m = /^(lookAt|pointAt) (anchor:[a-z0-9-]+|region:[a-z0-9-]+:\d+)$/.exec(line);
  if (m) return { verb: m[1], target: m[2].startsWith('region:') ? m[2].replace(/:\d+$/, '') : m[2] };
  m = /^pulse ([a-z0-9-]+)$/.exec(line);
  if (m) return { verb: 'pulse', target: `anchor:${m[1]}` };
  if (line === 'clearPulse' || line === 'goHome') return { verb: line, target: null };
  return null;
}

// The G3 items of one reveal entry a student needs to act on or look at, each with how G3 names it.
function ownNeeds(entry) {
  const needs = new Map();
  const add = (id, via) => {
    const n = needs.get(id) ?? new Set();
    n.add(via);
    needs.set(id, n);
  };
  for (const v of entry.vary ?? []) add(v.setting ?? v.tool, 'vary');
  for (const h of entry.hold ?? []) {
    if (h.same === true) continue;
    const values = (h.values ?? []).filter((x) => x !== 'not used');
    if (values.length > 0) add(h.setting ?? h.tool, 'hold');
  }
  for (const r of entry.read ?? []) add(r.display, 'read');
  return needs;
}

// Every G3 item id a reveal file names (vary, hold of any kind, read).
export function g3Items(reveal) {
  const ids = new Set();
  for (const e of reveal.entries) {
    for (const v of e.vary ?? []) ids.add(v.setting ?? v.tool);
    for (const h of e.hold ?? []) ids.add(h.setting ?? h.tool);
    for (const r of e.read ?? []) ids.add(r.display);
  }
  return ids;
}

const VIA_ORDER = ['vary', 'hold', 'read'];

// The derived table: one row per reveal entry (the claims file's order), its affordances in the affordance file's order.
export function deriveClaimAffordances(reveal, affordanceIds) {
  const byId = new Map(reveal.entries.map((e) => [e.id, e]));
  return reveal.entries.map((e) => {
    let from = null;
    let source = e;
    if (e.seeCounterpart) {
      from = e.seeCounterpart;
      source = byId.get(e.seeCounterpart);
      if (!source) throw new Error(`${e.id}: seeCounterpart ${e.seeCounterpart} has no reveal entry`);
    }
    const needs = e.cannotShow ? new Map() : ownNeeds(source);
    for (const id of needs.keys()) if (!affordanceIds.includes(id)) throw new Error(`${e.id}: needs ${id}, which has no affordance entry`);
    return {
      claim: e.id,
      from,
      needs: affordanceIds.filter((id) => needs.has(id)).map((id) => ({ affordance: id, via: VIA_ORDER.filter((v) => needs.get(id).has(v)) })),
    };
  });
}

export function checkAffordances(sim, file, reveal) {
  const errs = [];
  const at = (a, what) => errs.push(`G14 ${sim} ${a?.id ?? '?'}: ${what}`);
  if (file.sim !== sim) errs.push(`G14 ${sim}: the file's sim is ${file.sim}`);
  if (file.status !== 'PROPOSED' && file.reviewed_by_owner !== true) errs.push(`G14 ${sim}: status ${file.status} without reviewed_by_owner`);
  // Plan 012 R1 (2026-12-04): an approved file carries the owner's review record and an answer on every row.
  if (!['PROPOSED', 'APPROVED'].includes(file.status)) errs.push(`G14 ${sim}: status ${file.status} is not PROPOSED or APPROVED`);
  const answer = (o) => ['approve', 'change'].includes(o?.answer) && typeof o?.note === 'string';
  if (file.status === 'APPROVED') {
    if (!(file.review?.date && file.review?.by && file.review?.how)) errs.push(`G14 ${sim}: APPROVED with no review record (date, by, how)`);
    for (const g of file.review?.general ?? []) if (!g.row || !g.question || !answer(g)) errs.push(`G14 ${sim}: review.general ${g.row ?? '?'} needs row, question, answer and note`);
    for (const a of file.affordances) if (!answer(a.owner)) errs.push(`G14 ${sim} ${a.id}: APPROVED with no owner answer for the row (approve or change, and the note)`);
  }
  const items = g3Items(reveal);
  const seen = new Set();
  const pages = PAGE_IDS[sim];
  for (const a of file.affordances) {
    if (seen.has(a.id)) at(a, 'duplicate id');
    seen.add(a.id);
    if (!items.has(a.id)) at(a, 'is not an item any G3 reveal condition names');
    if (!KINDS.includes(a.kind)) at(a, `kind ${a.kind}`);
    if (typeof a.name !== 'string' || a.name === '') at(a, 'no name');
    const targets = Array.isArray(a.targets) ? a.targets : [];
    for (const t of targets) if (parseTarget(t) === null) at(a, `target ${JSON.stringify(t)} is not anchor:<id>, region:<name> or graph`);
    if (!Array.isArray(a.pages)) at(a, 'pages is not a list');
    else for (const p of a.pages) if (!pages.includes(p)) at(a, `page ${p} is not a page of ${sim}`);
    const hasTour = Array.isArray(a.tour);
    const hasReason = typeof a.noTour === 'string' && a.noTour !== '';
    if (hasTour === hasReason) at(a, 'needs exactly one of a tour and a stated reason it has none (noTour)');
    if (hasTour) {
      if (targets.length === 0) at(a, 'has a tour but no targets');
      if (a.pages.length === 0) at(a, 'has a tour but no pages');
      if (!a.plain || !['looks', 'points', 'pulses'].every((k) => typeof a.plain[k] === 'string' && a.plain[k] !== '')) at(a, 'plain needs looks, points and pulses');
      const steps = a.tour.map((line) => ({ line, step: parseStep(line) }));
      for (const { line, step } of steps) {
        if (step === null) at(a, `tour step ${JSON.stringify(line)} is not lookAt, pointAt, pulse, clearPulse, goHome or a wait`);
        else if (step.target !== null && !targets.includes(step.target)) at(a, `tour step ${JSON.stringify(line)} points outside the entry's targets`);
      }
      if (a.tour.slice(-2).join(' | ') !== 'clearPulse | goHome') at(a, 'the tour does not end clearPulse, goHome');
      if (!steps.some(({ step }) => step && step.target !== null)) at(a, 'the tour points at nothing');
    } else {
      if (a.tour !== null || a.plain !== null) at(a, 'with no tour, tour and plain are null');
      if (targets.length > 0) at(a, 'with no tour (no anchor), targets must be empty');
    }
    const u = a.use ?? {};
    if (!USE_KINDS.includes(u.kind)) at(a, `use kind ${u.kind}`);
    if (u.kind === 'student-event' && (typeof u.event !== 'string' || !(u.dataKey === null || typeof u.dataKey === 'string'))) at(a, 'student-event use needs event and dataKey (or null)');
    if (u.kind === 'flood-consulted' && (sim !== 'flooding-model' || !FLOOD_CONSULTED.includes(u.consulted) || !(u.which === null || typeof u.which === 'string'))) at(a, 'flood-consulted use needs a consulted kind and which (or null), on flood');
    if (u.kind === 'not-observable' && (typeof u.reason !== 'string' || u.reason === '')) at(a, 'not-observable use needs a reason');
  }
  for (const id of items) if (!seen.has(id)) errs.push(`G14 ${sim}: G3 item ${id} has no affordance entry`);
  return errs;
}

const useOut = (u) =>
  u.kind === 'student-event'
    ? { kind: u.kind, event: u.event, dataKey: u.dataKey }
    : u.kind === 'flood-consulted'
      ? { kind: u.kind, consulted: u.consulted, which: u.which }
      : { kind: u.kind };

export function buildSim(s, readFile = readRoot) {
  const f = inputsOf(s.short);
  const file = JSON.parse(readFile(f.affordances));
  const reveal = JSON.parse(readFile(f.reveal));
  const errs = checkAffordances(s.sim, file, reveal);
  if (errs.length > 0) throw new Error(errs.join('\n'));
  const ids = file.affordances.map((a) => a.id);
  const table = file.affordances.map((a) => ({
    id: a.id,
    kind: a.kind,
    targets: a.targets.map(parseTarget),
    pages: [...a.pages],
    tour: Array.isArray(a.tour) ? `${a.tour.join('\n')}\n` : null,
    use: useOut(a.use),
  }));
  return { ...s, file, table, claims: deriveClaimAffordances(reveal, ids) };
}

export function build(readFile = readRoot) {
  return SIMS.map((s) => buildSim(s, readFile));
}

export function render(built) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-affordances.mjs` from `docs/pedagogy/store/authored/affordances-<sim>.json`',
    `// (G14, ${built.map((b) => `${b.short} ${b.file.status}`).join(', ')}) and \`reveal-<sim>.json\` (G3, owner-reviewed). Do not edit by hand: change the inputs and rerun.`,
    '//',
    '// Plan 012, unit G14: the affordances a reveal condition names (each with the targets that stand for it, the pages',
    '// where they exist, its wordless tour as a script, or null when it cannot be pointed at, and how the record shows',
    '// its use), and the DERIVED table from each claim to the affordances its path needs (vary, hold with a value, read;',
    "// a counterpart's for a claim that points at one). Ids, targets and script lines only; nothing shown to a student.",
    '// The types are in ./claim-affordance.ts.',
    '',
    'import type { AffordanceEntry, ClaimAffordances } from "./claim-affordance";',
    '',
  ];
  for (const b of built) {
    L.push(`export const ${b.tableName}: readonly AffordanceEntry[] = [`);
    for (const a of b.table) L.push(`  ${JSON.stringify(a)},`);
    L.push('];', '');
    L.push(`export const ${b.claimsName}: readonly ClaimAffordances[] = [`);
    for (const c of b.claims) L.push(`  ${JSON.stringify(c)},`);
    L.push('];', '');
  }
  return L.join('\n');
}

const cell = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');

export function renderSheet(built) {
  const approved = built.every((b) => b.file.status === 'APPROVED');
  const L = [
    '# Affordance tours (plan 012, unit G14): what each tour looks at, points at and pulses',
    '',
    ...(approved
      ? [
          `**Status: APPROVED** by the owner on ${built[0].file.review.date} (27 of 27 rows approved; the answers are saved in`,
          '`docs/pedagogy/review/answers-2026-12-04-tours/responses.json`; docs/completion/OWNER-RULINGS-2026-12-04.md, ruling',
          '8). Generated by `node scripts/pedagogy-affordances.mjs` from `docs/pedagogy/store/authored/affordances-wildfire.json`',
          'and `affordances-flood.json`; do not edit this file (the script rewrites it). The last column is the owner\'s answer',
          'for each row, verbatim, as the authored files record it. Plan 012 unit G14 stays unticked: a visibility follow-up',
          '(docs/completion/012-G14.md) is open.',
        ]
      : [
          '**Status: PROPOSED.** Not reviewed by the owner. Generated by `node scripts/pedagogy-affordances.mjs` from',
          '`docs/pedagogy/store/authored/affordances-wildfire.json` and `affordances-flood.json`; do not edit this file (the',
          'script rewrites it). Mark each row in the last column (`approve` or `change:` with what to change); the marks are',
          "copied into the unit's completion note and the authored files are changed to match.",
        ]),
    '',
    'What a tour is: Hazbot, without words, looks at a control or display, points at it and, where it is a control,',
    'makes a ring pulse on it; then the ring is cleared and Hazbot goes back home. It never presses anything, never',
    'holds the student back and never covers anything. A tour plays only when a chooser (a script chosen at page load,',
    'or on wildfire a recorded or model proposal) picks it from the menu of moves for a claim; nothing plays a tour by',
    'rule. The menu offers the tour for an affordance that a claim within reach needs and that the record does not',
    'show the student has used.',
    '',
    'An affordance is a setting, tool or display named by a reveal condition of unit G3. "Claims that need it" are',
    'derived from G3 (a setting or tool varied, a setting held at a value or a tool held used, a display read; a',
    "claim that points at its counterpart needs its counterpart's).",
    '',
  ];
  for (const b of built) {
    const title = b.title;
    L.push(`## ${title} (${b.file.affordances.length} affordances)`, '');
    L.push('| # | Affordance | Looks at | Points at | Pulses | Pages | Claims that need it | Record shows use by | Owner (approve \\| change:) |');
    L.push('|---|---|---|---|---|---|---|---|---|');
    b.file.affordances.forEach((a, i) => {
      const need = b.claims.filter((c) => c.needs.some((n) => n.affordance === a.id)).map((c) => c.claim.replace(/^ST-[WF]-/, ''));
      const pages = a.pages.length === PAGE_IDS[b.sim].length ? `every page (${a.pages.length})` : a.pages.length === 0 ? 'none' : a.pages.join(', ');
      const use = a.use.kind === 'student-event' ? `${a.use.event}${a.use.dataKey ? ` (${a.use.dataKey})` : ''}` : a.use.kind === 'flood-consulted' ? `consulted: ${a.use.consulted}${a.use.which ? ` ${a.use.which}` : ''}` : `cannot tell: ${a.use.reason}`;
      const tour = a.plain ? [a.plain.looks, a.plain.points, a.plain.pulses] : [`**No tour.** ${a.noTour}`, '', ''];
      const owner = a.owner ? `${a.owner.answer}${a.owner.note ? `: "${cell(a.owner.note)}"` : ''}` : '';
      L.push(`| ${i + 1} | **${cell(a.id)}**: ${cell(a.name)} | ${tour.map(cell).join(' | ')} | ${cell(pages)} | ${need.length ? cell(need.join(', ')) : '(none)'} | ${cell(use)} | ${owner} |`);
    });
    L.push('');
    const notes = b.file.affordances.filter((a) => a.notes.length > 0);
    if (notes.length > 0) {
      L.push('Notes:', '');
      for (const a of notes) for (const n of a.notes) L.push(`- **${a.id}**: ${n}`);
      L.push('');
    }
    L.push(`### ${title}: the tour scripts`, '');
    for (const a of b.file.affordances.filter((x) => Array.isArray(x.tour))) L.push(`- **${a.id}**: \`${a.tour.join('; ')}\``);
    L.push('');
  }
  L.push(
    '## Questions for the owner',
    '',
    '1. Wildfire drought, vegetation, terrain, wind speed and wind direction share one tour (the Setup button): the',
    '   controls themselves are inside Setup, which Hazbot cannot open without pressing it. Approve, or say what the',
    '   tour should do instead.',
    '2. Tours for displays the record cannot show the student used (wildfire map and town markers) are offered',
    '   whenever a claim within reach needs them, because the record never shows them used. Approve, or say they',
    '   should never be offered.',
    '3. Three affordances cannot be pointed at (wildfire burn index, flood time period, flood map). Each would need',
    '   a new anchor or region, which is a change to the simulation or its adapter, not made here.',
    '',
  );
  if (approved) {
    // Plan 012 R1: the owner's answers to the general rows of the review page (each file's review.general).
    const seen = new Set();
    L.push("## The owner's answers on the general rows (2026-12-04)", '');
    for (const b of built) {
      for (const g of b.file.review.general ?? []) {
        if (seen.has(g.row)) continue;
        seen.add(g.row);
        L.push(`- **${g.row}**: ${g.question} Owner: ${g.answer}${g.note ? `: "${g.note}"` : ''}.`);
      }
    }
    L.push('');
  }
  return L.join('\n');
}

export function run(out = DEFAULT_OUT, sheet = SHEET_OUT, readFile = readRoot) {
  const built = build(readFile);
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, render(built));
  mkdirSync(path.dirname(sheet), { recursive: true });
  writeFileSync(sheet, renderSheet(built));
  return [out, sheet];
}

// For pedagogy-check: the authored files pass the checks, and both committed outputs are what the generator writes now.
export function checkCommitted(readFile = readRoot) {
  let built;
  try {
    built = build(readFile);
  } catch (e) {
    return e.message.split('\n');
  }
  const errs = [];
  for (const [file, want] of [
    [DEFAULT_OUT, render(built)],
    [SHEET_OUT, renderSheet(built)],
  ]) {
    let have = null;
    try {
      have = readFile(path.relative(ROOT, file));
    } catch {
      errs.push(`G14: ${path.relative(ROOT, file)} is missing (run node scripts/pedagogy-affordances.mjs)`);
      continue;
    }
    if (have !== want) errs.push(`G14: ${path.relative(ROOT, file)} differs from what the generator writes (rerun node scripts/pedagogy-affordances.mjs)`);
  }
  return errs;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.includes('--check')) {
      const errs = checkCommitted();
      for (const e of errs) console.error(e);
      if (errs.length > 0) process.exit(1);
      console.log('pedagogy-affordances: check passed');
    } else {
      for (const f of run()) console.log(`wrote ${path.relative(ROOT, f)}`);
    }
  } catch (e) {
    console.error(`pedagogy-affordances: ${e.message}`);
    process.exit(1);
  }
}
