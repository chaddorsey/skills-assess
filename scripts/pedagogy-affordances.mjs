#!/usr/bin/env node
// Plan 012, unit G14: affordance tours mapped to claim paths.
//   node scripts/pedagogy-affordances.mjs            writes the contracts table and the review sheet (and, plan 016 L7, the Lab's)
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
import { evoOwnerMarked } from './pedagogy-scaffold-wording.mjs'; // Plan 028 AP: the owner's mark (evo guards)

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
const { LAB_PAGE_IDS, LAB_ANCHORS } = await import(pathToFileURL(path.join(ROOT, 'packages/contracts/src/sims/lab.ts')).href);
export const PAGE_IDS = {
  'wildfire-model': WILDFIRE_PAGE_TABLE.map((r) => r.id),
  'flooding-model': FLOOD_PAGE_TABLE.map((r) => r.id),
  // Plan 016, unit L7: the Lab water model's two pages (read by the Lab's own block below; SIMS is unchanged).
  lab: [...LAB_PAGE_IDS],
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

// ---- Plan 016, unit L7: the Lab water model's tours ---------------------------------------------------------------
// The Lab is NOT in SIMS: wildfire's and flood's table (claim-affordances.ts) and sheet (affordance-tours.md) are
// approved and keep their bytes. The Lab has its own authored file (affordances-lab.json, PROPOSED), its own generated
// table (claim-affordances-lab.ts: LAB_AFFORDANCES, LAB_CLAIM_AFFORDANCES, the page tours LAB_PAGE_TOURS and the common
// model-tab tour MODEL_TAB_TOUR) and its own owner's sheet (affordance-tours-lab.md), on the pattern of unit L5's
// separate Lab tables. Beyond checkAffordances, the Lab file is checked for: every tour target (affordance, page and
// common tours) an anchor or region that exists on each page the tour plays on (the Starting Water Level menu only on
// a2p5; a region only on its page, as scripts/pedagogy-reveal.mjs LAB_PAGE_REGIONS has it); no pulse on the follow
// button (disabled until the model runs: docs/completion/016-L0.md); a page tour per Lab page named `tour-<page>`;
// every tour wordless and ending clearPulse, goHome; options with a best guess on every tour row.
export const LAB = { sim: 'lab', short: 'lab', title: 'Lab water model', tableName: 'LAB_AFFORDANCES', claimsName: 'LAB_CLAIM_AFFORDANCES' };
export const LAB_OUT = path.join(ROOT, 'packages', 'contracts', 'src', 'claims', 'claim-affordances-lab.ts');
export const LAB_SHEET_OUT = path.join(ROOT, 'docs', 'pedagogy', 'review', 'affordance-tours-lab.md');
// The anchors each Lab page draws: all of LAB_ANCHORS, except the Starting Water Level menu on a3p2 (docs/sims/lab/
// INVENTORY.md: a3p2 one row, `[rainSlider, playback, followRainButton]`). The regions each page draws, by its
// interactive (a2p5 water-table, a3p2 water-permeability; contracts lab.ts and pedagogy-reveal.mjs LAB_PAGE_REGIONS).
export const LAB_PAGE_ANCHORS = {
  a2p5: Object.keys(LAB_ANCHORS),
  a3p2: Object.keys(LAB_ANCHORS).filter((a) => a !== 'template-pulldown'),
};
export const LAB_PAGE_REGION_NAMES = { a2p5: ['river', 'left-bank', 'right-bank'], a3p2: ['farm', 'pavement'] };
// A pulse invites a press; the follow button cannot be pressed until the model runs.
export const LAB_NO_PULSE = ['follow-droplet'];
// The common model-tab tour's placeholder for a companion tab's id (`lab:a2p5`): its anchor is `model-tab:<tab>`.
export const TAB_PLACEHOLDER = '<tab>';

// A step's target on a Lab page: `anchor:<id>` or `region:<name>:<n>`, or a pulse's anchor.
function labStepTarget(line) {
  let m = /^(?:lookAt|pointAt) (anchor|region):([a-z0-9-]+)(?::\d+)?$/.exec(line);
  if (m) return { kind: m[1], id: m[2] };
  m = /^pulse ([a-z0-9-]+)$/.exec(line);
  if (m) return { kind: 'anchor', id: m[1], pulse: true };
  return null;
}

// The steps of one Lab tour, checked against the pages it plays on.
function checkLabSteps(where, tour, pages, errs) {
  if (!Array.isArray(tour) || tour.length === 0) {
    errs.push(`L7 lab ${where}: no tour`);
    return;
  }
  for (const line of tour) {
    if (parseStep(line) === null) errs.push(`L7 lab ${where}: tour step ${JSON.stringify(line)} is not lookAt, pointAt, pulse, clearPulse, goHome or a wait`);
    const t = labStepTarget(line);
    if (t === null) continue;
    if (t.pulse && LAB_NO_PULSE.includes(t.id)) errs.push(`L7 lab ${where}: pulses ${t.id}, which is disabled until the model runs (point at it, never ring it)`);
    for (const p of pages) {
      const known = t.kind === 'anchor' ? LAB_PAGE_ANCHORS[p] : LAB_PAGE_REGION_NAMES[p];
      if (!known?.includes(t.id)) errs.push(`L7 lab ${where}: ${t.kind} ${t.id} is not on page ${p}`);
    }
  }
  if (tour.slice(-2).join(' | ') !== 'clearPulse | goHome') errs.push(`L7 lab ${where}: the tour does not end clearPulse, goHome`);
  if (!tour.some((line) => labStepTarget(line) !== null)) errs.push(`L7 lab ${where}: the tour points at nothing`);
}

function checkOptions(where, x, errs) {
  const ids = Array.isArray(x.options) ? x.options.map((o) => o.id) : [];
  if (ids.length < 2 || !x.options.every((o) => typeof o.id === 'string' && typeof o.what === 'string' && o.what !== '')) errs.push(`L7 lab ${where}: needs at least two options, each with an id and what`);
  if (!ids.includes(x.bestGuess)) errs.push(`L7 lab ${where}: the best guess ${JSON.stringify(x.bestGuess)} is not one of its options`);
  if (typeof x.bestGuessWhy !== 'string' || x.bestGuessWhy === '') errs.push(`L7 lab ${where}: no reason for the best guess`);
}

export function checkLab(file, reveal) {
  const errs = checkAffordances(LAB.sim, file, reveal);
  // Plan 019, unit M2 (the owner's G2 mark 4=A, 2026-12-07; was: PROPOSED and reviewed_by_owner false required, "until the
  // owner's marks are entered (then this rule changes with them)"): either PROPOSED and unreviewed, or APPROVED and
  // reviewed (checkAffordances then asks for the review record and an owner answer on every affordance row); an
  // APPROVED file also needs an owner answer on every page tour and common tour, and an answer to every general row.
  const proposed = file.status === 'PROPOSED' && file.reviewed_by_owner === false;
  const approved = file.status === 'APPROVED' && file.reviewed_by_owner === true;
  if (!proposed && !approved) errs.push(`L7 lab: status ${file.status}, reviewed_by_owner ${file.reviewed_by_owner}: want PROPOSED and false, or APPROVED and true`);
  if (file.status === 'APPROVED') {
    const answered = (o) => ['approve', 'change'].includes(o?.answer) && typeof o?.note === 'string';
    for (const t of [...(file.pageTours ?? []), ...(file.commonTours ?? [])]) if (!answered(t.owner)) errs.push(`L7 lab: APPROVED with no owner answer for ${t.script ?? t.move ?? '?'}`);
    const answeredRows = new Set((file.review?.general ?? []).map((g) => g.row));
    for (const g of file.general ?? []) if (!answeredRows.has(g.row)) errs.push(`L7 lab: APPROVED with no owner answer for general row ${g.row}`);
  }
  for (const a of file.affordances) {
    if (Array.isArray(a.tour)) checkLabSteps(a.id, a.tour, a.pages, errs);
    checkOptions(a.id, a, errs);
  }
  const pageTours = Array.isArray(file.pageTours) ? file.pageTours : [];
  if (JSON.stringify(pageTours.map((t) => t.page)) !== JSON.stringify(PAGE_IDS.lab)) errs.push(`L7 lab: page tours for ${pageTours.map((t) => t.page).join(', ') || 'no page'}; want one per Lab page, in order (${PAGE_IDS.lab.join(', ')})`);
  for (const t of pageTours) {
    if (t.script !== `tour-${t.page}`) errs.push(`L7 lab page tour ${t.page}: script ${t.script}, want tour-${t.page}`);
    checkLabSteps(`page tour ${t.page}`, t.tour, [t.page], errs);
    if (typeof t.plain !== 'string' || t.plain === '') errs.push(`L7 lab page tour ${t.page}: no plain words`);
    checkOptions(`page tour ${t.page}`, t, errs);
  }
  const common = Array.isArray(file.commonTours) ? file.commonTours : [];
  if (JSON.stringify(common.map((t) => t.id)) !== '["model-tab"]') errs.push('L7 lab: commonTours must be exactly [model-tab]');
  for (const t of common) {
    const tour = Array.isArray(t.tour) ? t.tour : [];
    const tab = `model-tab:${TAB_PLACEHOLDER}`;
    const want = [`lookAt anchor:${tab}`, `pointAt anchor:${tab}`, `pulse ${tab}`];
    if (!want.every((w) => tour.includes(w))) errs.push(`L7 lab common tour ${t.id}: must look at, point at and ring anchor ${tab}`);
    for (const l of tour.filter((x) => !want.includes(x))) if (!['clearPulse', 'goHome'].includes(l) && !/^wait \d+(ms|s)$/.test(l)) errs.push(`L7 lab common tour ${t.id}: step ${JSON.stringify(l)} is not a wait, clearPulse or goHome`);
    if (tour.slice(-2).join(' | ') !== 'clearPulse | goHome') errs.push(`L7 lab common tour ${t.id}: the tour does not end clearPulse, goHome`);
    if (t.move !== `tour:${t.id}`) errs.push(`L7 lab common tour ${t.id}: move ${t.move}, want tour:${t.id}`);
    checkOptions(`common tour ${t.id}`, t, errs);
  }
  for (const g of file.general ?? []) if (!g.row || !g.question || !g.bestGuess) errs.push(`L7 lab: general ${g.row ?? '?'} needs row, question and bestGuess`);
  return errs;
}

export function buildLab(readFile = readRoot) {
  const f = inputsOf(LAB.short);
  const file = JSON.parse(readFile(f.affordances));
  const reveal = JSON.parse(readFile(f.reveal));
  const errs = checkLab(file, reveal);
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
  // Plan 016, unit L5m: reveal-lab.json's own status (APPROVED by the owner on 2026-12-07), for the notes that name it.
  return { ...LAB, file, table, claims: deriveClaimAffordances(reveal, ids), revealStatus: reveal.status };
}

export function renderLab(b) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-affordances.mjs` from `docs/pedagogy/store/authored/affordances-lab.json`',
    `// (plan 016 L7, lab ${b.file.status}) and \`reveal-lab.json\` (plan 016 L5, ${b.revealStatus}). Do not edit by hand: change the inputs and rerun.`,
    '//',
    "// Plan 016, unit L7: the Lab water model's affordances (G14's shape, ./claim-affordance.ts), the DERIVED table from",
    "// each claim the Lab reveals to the affordances its path needs, the two Lab pages' wordless tours (S10 scripts, by",
    '// script name; apps/activity/src/sims/lab/scripts.ts), and the common model-tab tour of a page with a companion',
    '// (apps/activity/src/features/companion.ts; `<tab>` stands for a companion tab\'s id, e.g. `lab:a2p5`). Ids, targets',
    b.file.status === 'APPROVED'
      ? `// and script lines only; nothing shown to a student. APPROVED by the owner on ${b.file.review.date}: docs/pedagogy/review/affordance-tours-lab.md.`
      : '// and script lines only; nothing shown to a student. PROPOSED: the owner reviews docs/pedagogy/review/affordance-tours-lab.md.',
    '',
    'import type { AffordanceEntry, ClaimAffordances } from "./claim-affordance";',
    '',
    `export const ${b.tableName}: readonly AffordanceEntry[] = [`,
  ];
  for (const a of b.table) L.push(`  ${JSON.stringify(a)},`);
  L.push('];', '');
  L.push(`export const ${b.claimsName}: readonly ClaimAffordances[] = [`);
  for (const c of b.claims) L.push(`  ${JSON.stringify(c)},`);
  L.push('];', '');
  L.push('export const LAB_PAGE_TOURS: { readonly [script: string]: string } = {');
  for (const t of b.file.pageTours) L.push(`  ${JSON.stringify(t.script)}: ${JSON.stringify(`${t.tour.join('\n')}\n`)},`);
  L.push('};', '');
  const tab = b.file.commonTours.find((t) => t.id === 'model-tab');
  L.push(`export const MODEL_TAB_TOUR_PLACEHOLDER = ${JSON.stringify(TAB_PLACEHOLDER)};`);
  L.push(`export const MODEL_TAB_TOUR: readonly string[] = ${JSON.stringify(tab.tour)};`, '');
  return L.join('\n');
}

export function renderLabSheet(b) {
  const f = b.file;
  // Plan 019, unit M2: an APPROVED file prints the owner's answers (each row's `owner`, and `review.general`).
  const approved = f.status === 'APPROVED';
  const L = [
    "# The Lab water model's tours (plan 016, unit L7): what Hazbot looks at, points at and rings",
    '',
    ...(approved
      ? [
          `**Status: APPROVED** by the owner on ${f.review.date}: the G2 review page's item 4, "4=A", approved as the sheet`,
          "proposes (every row at its best guess; `docs/completion/019-G2-review.md`, \"Owner's answers\"; entered by plan 019",
          'unit M2, `docs/completion/019-M2.md`). Generated by `node scripts/pedagogy-affordances.mjs` from',
          '`docs/pedagogy/store/authored/affordances-lab.json`; do not edit this file (the script rewrites it). The last column',
          "is the owner's answer for each row, as the authored file records it; the general questions end with theirs.",
        ]
      : [
          '**Status: PROPOSED.** Not reviewed by the owner. Generated by `node scripts/pedagogy-affordances.mjs` from',
          '`docs/pedagogy/store/authored/affordances-lab.json`; do not edit this file (the script rewrites it). Each row is one',
          "tour, with its options and the agent's best guess. Mark each row in the last column (`approve`, a letter from the",
          'options, or `change:` with what to change), and answer the general questions at the end. The orchestrator records',
          'the marks verbatim in `docs/completion/016-L7.md` and enters them in the authored file (status APPROVED, each row\'s',
          'answer), as plan 012 R1 did for the flood and wildfire tours.',
        ]),
    '',
    'What a tour is (as on the approved sheet `affordance-tours.md`): Hazbot, without words, looks at a control or a place',
    'in the model, points at it and, where it is a control, makes a ring pulse on it; then the ring is cleared and Hazbot',
    'goes back home. It never presses anything, never holds the student back and never covers anything. No tour here has',
    'a word. An affordance tour plays when a chooser picks it (today the page address `affordance=<id>`, with `drafts=1`);',
    'a page tour plays when the page is entered with `tour=1`; the model-tab tour plays with `tour=model-tab` on a page',
    'that shows the model tabs.',
    '',
    `## Affordance tours (${f.affordances.length})`,
    '',
    `An affordance is a setting or display that a Lab reveal condition names (\`reveal-lab.json\`, unit L5, itself ${b.revealStatus === 'PROPOSED, NOT APPROVED' ? 'PROPOSED' : b.revealStatus}).`,
    '',
    '| # | Affordance | Looks at | Points at | Rings | Pages | Claims that need it | Record shows use by | Options | Best guess | Owner (approve \\| letter \\| change:) |',
    '|---|---|---|---|---|---|---|---|---|---|---|',
  ];
  const opts = (x) => x.options.map((o) => `${o.id}: ${o.what}`).join(' ');
  const guess = (x) => `**${x.bestGuess}**. ${x.bestGuessWhy}`;
  const owner = (x) => (x.owner ? ` ${cell(`${x.owner.answer}${x.owner.letter ? ` (${x.owner.letter})` : ''}${x.owner.note ? `: "${x.owner.note}"` : ''}`)} ` : ' ');
  let n = 0;
  for (const a of f.affordances) {
    n += 1;
    const need = b.claims.filter((c) => c.needs.some((x) => x.affordance === a.id)).map((c) => c.claim.replace(/^ST-F-/, ''));
    const pages = a.pages.length === PAGE_IDS.lab.length ? `both pages (${a.pages.join(', ')})` : a.pages.join(', ');
    const use = a.use.kind === 'student-event' ? `${a.use.event}${a.use.dataKey ? ` (${a.use.dataKey})` : ''}` : `cannot tell: ${a.use.reason}`;
    L.push(`| ${n} | **${cell(a.id)}**: ${cell(a.name)} | ${cell(a.plain.looks)} | ${cell(a.plain.points)} | ${cell(a.plain.pulses)} | ${cell(pages)} | ${need.length ? cell(need.join(', ')) : '(none)'} | ${cell(use)} | ${cell(opts(a))} | ${cell(guess(a))} |${owner(a)}|`);
  }
  L.push('');
  const notes = f.affordances.filter((a) => a.notes.length > 0);
  if (notes.length > 0) {
    L.push('Notes:', '');
    for (const a of notes) for (const x of a.notes) L.push(`- **${a.id}**: ${x}`);
    L.push('');
  }
  L.push(`## Page tours (${f.pageTours.length})`, '', "Each plays once when its page is entered with `tour=1`, and stops at the student's first act on the model (general question 2).", '');
  L.push('| # | Page | What Hazbot does | Why | Options | Best guess | Owner (approve \\| letter \\| change:) |', '|---|---|---|---|---|---|---|');
  for (const t of f.pageTours) {
    n += 1;
    L.push(`| ${n} | **${t.page}** (\`${t.script}\`) | ${cell(t.plain)} | ${cell(t.basis)} | ${cell(opts(t))} | ${cell(guess(t))} |${owner(t)}|`);
  }
  L.push('');
  L.push(`## The model tab (${f.commonTours.length})`, '');
  L.push('| # | Tour | Where | What Hazbot does | Why | Options | Best guess | Owner (approve \\| letter \\| change:) |', '|---|---|---|---|---|---|---|---|');
  for (const t of f.commonTours) {
    n += 1;
    L.push(`| ${n} | **${t.move}** | ${cell(t.where)} | ${cell(t.plain)} | ${cell(t.basis)} | ${cell(opts(t))} | ${cell(guess(t))} |${owner(t)}|`);
  }
  L.push('');
  L.push('## The tour scripts', '');
  for (const a of f.affordances) L.push(`- **${a.id}**: \`${a.tour.join('; ')}\``);
  for (const t of f.pageTours) L.push(`- **${t.script}**: \`${t.tour.join('; ')}\``);
  for (const t of f.commonTours) L.push(`- **${t.move}** (once per companion tab; \`${TAB_PLACEHOLDER}\` is the tab's id, e.g. \`lab:a2p5\`): \`${t.tour.join('; ')}\``);
  L.push('');
  L.push('## General questions', '');
  const answerOf = (row) => (f.review?.general ?? []).find((g) => g.row === row);
  f.general.forEach((g, i) => {
    const a = answerOf(g.row);
    L.push(`${i + 1}. **${g.row}**: ${g.question} Best guess: ${g.bestGuess}. Owner: ${a ? `${a.answer}${a.note ? `: "${a.note}"` : ''}.` : ''}`);
  });
  L.push('');
  return L.join('\n');
}

export function runLab(out = LAB_OUT, sheet = LAB_SHEET_OUT, readFile = readRoot) {
  const b = buildLab(readFile);
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, renderLab(b));
  mkdirSync(path.dirname(sheet), { recursive: true });
  writeFileSync(sheet, renderLabSheet(b));
  return [out, sheet];
}

// For pedagogy-check: the authored files pass the checks, and both committed outputs are what the generator writes now.
// Plan 016, unit L7: and the Lab's file passes its checks, and its two outputs are what the generator writes now.
export function checkCommitted(readFile = readRoot) {
  let built;
  let lab;
  try {
    built = build(readFile);
    lab = buildLab(readFile);
  } catch (e) {
    return e.message.split('\n');
  }
  const errs = [];
  for (const [file, want] of [
    [DEFAULT_OUT, render(built)],
    [SHEET_OUT, renderSheet(built)],
    [LAB_OUT, renderLab(lab)],
    [LAB_SHEET_OUT, renderLabSheet(lab)],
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

// ---- Plan 023, unit EC9: Evolution Readiness's tours ------------------------------------------------------------------
// Evolution Readiness is NOT in SIMS (wildfire's and flood's table and sheet keep their bytes), nor the Lab's block: it
// has its own authored file (affordances-evo.json, PROPOSED), its own generated table (claim-affordances-evo.ts:
// EVO_AFFORDANCES, EVO_CLAIM_AFFORDANCES and the page tours EVO_PAGE_TOURS, played as S10 scripts `tour-<page>` from
// apps/activity/src/sims/evolution-readiness/scripts.ts) and its own sheet (affordance-tours-evo.md), checked by a NEW
// pedagogy-check line (G14 naming affordances-evo.json) so the old G14 line's text is unchanged. Beyond checkAffordances
// (run with the 21 curriculum pages as the simulation's pages), the file is checked for: PROPOSED and not reviewed (or
// APPROVED and reviewed); every tour target an anchor of contracts ER_ANCHORS that the incarnation of EVERY page the
// entry lists draws (apps/activity/src/sims/evolution-readiness/layout.ts ER_ANCHORS_BY_MODEL, read through
// scripts/pedagogy-reveal.mjs `evoPages`), or the region `field` (every incarnation has it: sim-host's
// sims/evolution-readiness/regions.ts) of ER_REGION_NAMES; no entry carries `needs` (the plan allows `"022 ER4"` only
// while the merged adapter lacks `regions` or `graphRead`; it has both since ER4's merge); one page tour per curriculum
// page, in the page table's order, named `tour-<page>`, each on its own page's targets and ending `clearPulse`,
// `goHome`; a general row has row, question and bestGuess; every option list has a best guess among its options.
// Each edit is marked `Plan 023, unit EC9`; nothing above this block changed.
export const EVO = { sim: 'evolution-readiness', short: 'evo', title: 'Evolution Readiness', tableName: 'EVO_AFFORDANCES', claimsName: 'EVO_CLAIM_AFFORDANCES' };
export const EVO_OUT = path.join(ROOT, 'packages', 'contracts', 'src', 'claims', 'claim-affordances-evo.ts');
export const EVO_SHEET_OUT = path.join(ROOT, 'docs', 'pedagogy', 'review', 'affordance-tours-evo.md');
const { ER_ANCHORS: EVO_ANCHORS, ER_REGION_NAMES: EVO_REGION_NAMES } = await import(pathToFileURL(path.join(ROOT, 'packages/contracts/src/sims/evolution-readiness.ts')).href);
const { ER_CURRICULUM_PAGE_IDS: EVO_PAGE_IDS } = await import(pathToFileURL(path.join(ROOT, 'packages/contracts/src/sims/evolution-readiness-page-table.ts')).href);
const { evoPages: evoRevealPages } = await import('./pedagogy-reveal.mjs');
// Plan 023, unit EC9: the 21 curriculum pages, for checkAffordances (a new key; the three above unchanged).
PAGE_IDS['evolution-readiness'] = [...EVO_PAGE_IDS];
// The one region every Evolution Readiness incarnation has (regions.ts: "field: the whole canvas, on every incarnation").
export const EVO_TOUR_REGIONS = ['field'];

// A step's target on an Evolution Readiness page: `anchor:<id>` or `region:<name>:<n>`, or a pulse's anchor.
function evoStepTarget(line) {
  let m = /^(?:lookAt|pointAt) anchor:([a-z0-9-]+)$/.exec(line);
  if (m) return { kind: 'anchor', id: m[1] };
  m = /^(?:lookAt|pointAt) region:([a-z0-9-]+):\d+$/.exec(line);
  if (m) return { kind: 'region', name: m[1] };
  m = /^pulse ([a-z0-9-]+)$/.exec(line);
  if (m) return { kind: 'anchor', id: m[1] };
  return null;
}

// The steps of one tour, against every page it plays on.
function checkEvoSteps(where, tour, pages, controlsOf, errs) {
  if (!Array.isArray(tour) || tour.length === 0) return errs.push(`EC9 evo ${where}: no tour`);
  for (const line of tour) {
    if (parseStep(line) === null) errs.push(`EC9 evo ${where}: step ${JSON.stringify(line)} is not lookAt, pointAt, pulse, clearPulse, goHome or a wait`);
    const t = evoStepTarget(line);
    if (t === null) continue;
    if (t.kind === 'anchor') {
      if (!Object.hasOwn(EVO_ANCHORS, t.id)) errs.push(`EC9 evo ${where}: ${t.id} is not in ER_ANCHORS`);
      for (const p of pages) if (!(controlsOf.get(p) ?? []).includes(t.id)) errs.push(`EC9 evo ${where}: ${t.id} is not drawn on ${p} (ER_ANCHORS_BY_MODEL of its incarnation)`);
    } else {
      if (!EVO_REGION_NAMES.includes(t.name)) errs.push(`EC9 evo ${where}: region ${t.name} is not in ER_REGION_NAMES`);
      if (!EVO_TOUR_REGIONS.includes(t.name)) errs.push(`EC9 evo ${where}: region ${t.name} is not on every incarnation (only ${EVO_TOUR_REGIONS.join(', ')} is)`);
    }
  }
  if (tour.slice(-2).join(' | ') !== 'clearPulse | goHome') errs.push(`EC9 evo ${where}: the tour does not end clearPulse, goHome`);
}

function checkEvoOptions(where, x, errs) {
  const ids = Array.isArray(x.options) ? x.options.map((o) => o.id) : [];
  if (ids.length < 2 || !x.options.every((o) => typeof o.id === 'string' && typeof o.what === 'string' && o.what !== '')) errs.push(`EC9 evo ${where}: needs at least two options, each with an id and what`);
  if (!ids.includes(x.bestGuess)) errs.push(`EC9 evo ${where}: the best guess ${JSON.stringify(x.bestGuess)} is not one of its options`);
  if (typeof x.bestGuessWhy !== 'string' || x.bestGuessWhy === '') errs.push(`EC9 evo ${where}: no reason for the best guess`);
}

export function checkEvo(file, reveal, readFile = readRoot) {
  const errs = checkAffordances(EVO.sim, file, reveal);
  const proposed = file.status === 'PROPOSED' && file.reviewed_by_owner === false;
  const approved = file.status === 'APPROVED' && file.reviewed_by_owner === true;
  if (!proposed && !approved) errs.push(`EC9 evo: status ${file.status}, reviewed_by_owner ${file.reviewed_by_owner}: want PROPOSED and false, or APPROVED and true`);
  const controlsOf = new Map(evoRevealPages(reveal, readFile).map((p) => [p.page, p.controls]));
  for (const a of file.affordances) {
    if (Array.isArray(a.tour)) checkEvoSteps(a.id, a.tour, a.pages, controlsOf, errs);
    if ('needs' in a) errs.push(`EC9 evo ${a.id}: needs ${JSON.stringify(a.needs)}; the merged adapter has regions and graphRead (plan 022 ER4), so no entry carries needs`);
    checkEvoOptions(a.id, a, errs);
  }
  const pageTours = Array.isArray(file.pageTours) ? file.pageTours : [];
  if (JSON.stringify(pageTours.map((t) => t.page)) !== JSON.stringify([...EVO_PAGE_IDS])) errs.push(`EC9 evo: page tours for ${pageTours.map((t) => t.page).join(', ') || 'no page'}; want one per curriculum page, in the page table's order (${EVO_PAGE_IDS.join(', ')})`);
  for (const t of pageTours) {
    if (t.script !== `tour-${t.page}`) errs.push(`EC9 evo page tour ${t.page}: script ${t.script}, want tour-${t.page}`);
    checkEvoSteps(`page tour ${t.page}`, t.tour, [t.page], controlsOf, errs);
    if (typeof t.plain !== 'string' || t.plain === '') errs.push(`EC9 evo page tour ${t.page}: no plain words`);
    checkEvoOptions(`page tour ${t.page}`, t, errs);
  }
  for (const g of file.general ?? []) if (!g.row || !g.question || !g.bestGuess) errs.push(`EC9 evo: general ${g.row ?? '?'} needs row, question and bestGuess`);
  // Plan 028, unit AP (the owner's DEC-guards yes, 2026-12-10): an affordance, page tour or general row may carry the
  // owner's mark (status "approved" and approvedBy, evoOwnerMarked); nothing else may say it is approved. The file stays
  // PROPOSED and unreviewed: the marks are per item.
  for (const x of [...file.affordances, ...pageTours, ...(file.general ?? [])]) {
    if (x.status === undefined && x.approvedBy === undefined) continue;
    if (x.status !== 'approved' || !evoOwnerMarked(x, readFile)) errs.push(`EC9 evo ${x.id ?? x.page ?? x.row}: status ${JSON.stringify(x.status)} without the owner's mark`);
  }
  return errs;
}

export function buildEvo(readFile = readRoot) {
  const f = inputsOf(EVO.short);
  const file = JSON.parse(readFile(f.affordances));
  const reveal = JSON.parse(readFile(f.reveal));
  const errs = checkEvo(file, reveal, readFile);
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
  return { ...EVO, file, table, claims: deriveClaimAffordances(reveal, ids) };
}

export function renderEvo(b) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-affordances.mjs` from `docs/pedagogy/store/authored/affordances-evo.json`',
    `// (plan 023 EC9, evo ${b.file.status}) and \`reveal-evo.json\` (plan 023 EC5, PROPOSED). Do not edit by hand: change the inputs and rerun.`,
    '//',
    "// Plan 023, unit EC9: Evolution Readiness's affordances (G14's shape, ./claim-affordance.ts), the DERIVED table from",
    "// each claim to the affordances its path needs, and the 21 curriculum pages' wordless tours (S10 scripts, by script",
    '// name; apps/activity/src/sims/evolution-readiness/scripts.ts). Ids, targets and script lines only; nothing shown to a',
    '// student. PROPOSED (plan 023 D3): the owner reviews docs/pedagogy/review/affordance-tours-evo.md.',
    '',
    'import type { AffordanceEntry, ClaimAffordances } from "./claim-affordance";',
    '',
    `export const ${b.tableName}: readonly AffordanceEntry[] = [`,
  ];
  for (const a of b.table) L.push(`  ${JSON.stringify(a)},`);
  L.push('];', '');
  L.push(`export const ${b.claimsName}: readonly ClaimAffordances[] = [`);
  for (const c of b.claims) L.push(`  ${JSON.stringify(c)},`);
  L.push('];', '');
  L.push('export const EVO_PAGE_TOURS: { readonly [script: string]: string } = {');
  for (const t of b.file.pageTours) L.push(`  ${JSON.stringify(t.script)}: ${JSON.stringify(`${t.tour.join('\n')}\n`)},`);
  L.push('};', '');
  // Plan 028, unit AP (the owner's DEC-drafts-guards yes): the page tours the owner approved (status "approved" with the
  // mark), by script name. sims/evolution-readiness/scripts.ts plays these without drafts=1 and the others only with it.
  L.push('// Plan 028, unit AP: the page tours the owner approved (docs/completion/EVO-OWNER-ANSWERS-2026-12-10.md), by script.');
  L.push(`export const EVO_PAGE_TOURS_APPROVED: readonly string[] = ${JSON.stringify(b.file.pageTours.filter((t) => t.status === 'approved').map((t) => t.script))};`, '');
  return L.join('\n');
}

export function renderEvoSheet(b) {
  const f = b.file;
  const L = [
    "# Evolution Readiness's tours (plan 023, unit EC9): what Hazbot looks at, points at and rings",
    '',
    '**Status: PROPOSED.** Not reviewed by the owner. Generated by `node scripts/pedagogy-affordances.mjs` from',
    '`docs/pedagogy/store/authored/affordances-evo.json`; do not edit this file (the script rewrites it). Each row is one',
    "tour, with its options and the agent's best guess. Mark each row in the last column (`approve`, a letter from the",
    'options, or `change:` with what to change), and answer the general questions at the end. The sequence of pages is',
    'PROVISIONAL (no Concord export; plan 023 section 1.2).',
    '',
    'What a tour is (as on the approved sheet `affordance-tours.md`): Hazbot, without words, looks at a control or a place',
    'in the model, points at it and, where it is a control, makes a ring pulse on it; then the ring is cleared and Hazbot',
    'goes back home. It never presses anything, never holds the student back and never covers anything. No tour here has',
    'a word. An affordance tour plays when a chooser picks it (today the page address `affordance=<id>`, with `drafts=1`);',
    'a page tour plays when the page is entered with `tour=1`.',
    '',
    `## Affordance tours (${f.affordances.length})`,
    '',
    'An affordance is a setting or display that an Evolution Readiness reveal condition names (`reveal-evo.json`, unit EC5, PROPOSED).',
    '',
    '| # | Affordance | Looks at | Points at | Rings | Pages | Claims that need it | Record shows use by | Options | Best guess | Owner (approve \\| letter \\| change:) |',
    '|---|---|---|---|---|---|---|---|---|---|---|',
  ];
  const opts = (x) => x.options.map((o) => `${o.id}: ${o.what}`).join(' ');
  const guess = (x) => `**${x.bestGuess}**. ${x.bestGuessWhy}`;
  let n = 0;
  for (const a of f.affordances) {
    n += 1;
    const need = b.claims.filter((c) => c.needs.some((x) => x.affordance === a.id)).map((c) => c.claim.replace(/^ST-E-/, ''));
    const pages = a.pages.length === EVO_PAGE_IDS.length ? 'all 21 pages' : a.pages.length > 0 ? a.pages.join(', ') : '(none)';
    const use = a.use.kind === 'student-event' ? `${a.use.event}${a.use.dataKey ? ` (${a.use.dataKey})` : ''}` : `cannot tell: ${a.use.reason}`;
    const looks = a.plain ? a.plain.looks : `(no tour) ${a.noTour}`;
    L.push(`| ${n} | **${cell(a.id)}**: ${cell(a.name)} | ${cell(looks)} | ${cell(a.plain ? a.plain.points : '')} | ${cell(a.plain ? a.plain.pulses : '')} | ${cell(pages)} | ${need.length ? cell(need.join(', ')) : '(none)'} | ${cell(use)} | ${cell(opts(a))} | ${cell(guess(a))} | |`);
  }
  L.push('');
  const notes = f.affordances.filter((a) => a.notes.length > 0);
  if (notes.length > 0) {
    L.push('Notes:', '');
    for (const a of notes) for (const x of a.notes) L.push(`- **${a.id}**: ${x}`);
    L.push('');
  }
  L.push(`## Page tours (${f.pageTours.length})`, '', "Each plays once when its page is entered with `tour=1`, and stops at the student's first act on the model.", '');
  L.push('| # | Page | What Hazbot does | Why | Options | Best guess | Owner (approve \\| letter \\| change:) |', '|---|---|---|---|---|---|---|');
  for (const t of f.pageTours) {
    n += 1;
    L.push(`| ${n} | **${t.page}** (\`${t.script}\`) | ${cell(t.plain)} | ${cell(t.basis)} | ${cell(opts(t))} | ${cell(guess(t))} | |`);
  }
  L.push('');
  L.push('## The tour scripts', '');
  for (const a of f.affordances) if (Array.isArray(a.tour)) L.push(`- **${a.id}**: \`${a.tour.join('; ')}\``);
  for (const t of f.pageTours) L.push(`- **${t.script}**: \`${t.tour.join('; ')}\``);
  L.push('');
  L.push('## General questions', '');
  f.general.forEach((g, i) => L.push(`${i + 1}. **${g.row}**: ${g.question} Best guess: ${g.bestGuess}. Owner: `));
  L.push('');
  return L.join('\n');
}

export function runEvo(out = EVO_OUT, sheet = EVO_SHEET_OUT, readFile = readRoot) {
  const b = buildEvo(readFile);
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, renderEvo(b));
  mkdirSync(path.dirname(sheet), { recursive: true });
  writeFileSync(sheet, renderEvoSheet(b));
  return [out, sheet];
}

// For pedagogy-check's new G14 line (affordances-evo.json): the file passes its checks, and both outputs are current.
export function checkEvoCommitted(readFile = readRoot) {
  let b;
  try {
    b = buildEvo(readFile);
  } catch (e) {
    return e.message.split('\n');
  }
  const errs = [];
  for (const [file, want] of [
    [EVO_OUT, renderEvo(b)],
    [EVO_SHEET_OUT, renderEvoSheet(b)],
  ]) {
    let have = null;
    try {
      have = readFile(path.relative(ROOT, file));
    } catch {
      errs.push(`G14 evo: ${path.relative(ROOT, file)} is missing (run node scripts/pedagogy-affordances.mjs)`);
      continue;
    }
    if (have !== want) errs.push(`G14 evo: ${path.relative(ROOT, file)} differs from what the generator writes (rerun node scripts/pedagogy-affordances.mjs)`);
  }
  return errs;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.includes('--check')) {
      // Plan 023, unit EC9: and Evolution Readiness's (was `const errs = checkCommitted();`).
      const errs = [...checkCommitted(), ...checkEvoCommitted()];
      for (const e of errs) console.error(e);
      if (errs.length > 0) process.exit(1);
      console.log('pedagogy-affordances: check passed');
    } else {
      // Plan 023, unit EC9: and Evolution Readiness's two outputs (was `[...run(), ...runLab()]`).
      for (const f of [...run(), ...runLab(), ...runEvo()]) console.log(`wrote ${path.relative(ROOT, f)}`);
    }
  } catch (e) {
    console.error(`pedagogy-affordances: ${e.message}`);
    process.exit(1);
  }
}
