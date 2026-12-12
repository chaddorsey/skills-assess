#!/usr/bin/env node
// Plan 030, unit U3 (docs/plans/2026-12-10-030-intro-triads-investigation.md B1, B2): the INTRO TRIADS, a class of their
// own (never in triads-*.json, so G13's checks and the disagree rule keep guarding the dispute triads unchanged), their
// check IT1 to IT12, and the owner's review sheet.
//   node scripts/pedagogy-intro-triads.mjs            check, then write docs/pedagogy/review/intro-triads.md
//   node scripts/pedagogy-intro-triads.mjs --check    print the check's errors (and a stale sheet) and exit 1 if any
//
// The authored file (docs/pedagogy/store/authored/intro-triads.json) holds rows keyed by curriculum: { id, activity,
// signs: [three statement ids], why, status: PROPOSED | APPROVED, approval? (APPROVED only), mechanism? }. It never
// copies a statement's wording (as the triad bank). `mechanism` holds, for each sign whose G1 claim kind is
// "mechanism", how one run settles it (IT7, the rule of pedagogy-triads.mjs checkTriads lines 326-342, re-stated here
// for a sign that has no stance): { rule: "refutable", refutedBy, run } or { rule: "shown", shownBy, read }.
//
// THE RULES (B1's table; each checkable with no judgment). A sign's REVEAL is its G3 entry, followed through
// `seeCounterpart` to the counterpart's entry (a misconception read through its counterpart).
//   IT1  exactly three signs, three different ids;
//   IT2  every sign an approved statement of the curriculum's table (no PROP-*, no GAP-*);
//   IT3  every sign a G1 claim record with trueInModel exactly true or false (not unknown, not an "about" statement);
//   IT4  one run: the reveal is `within-run` with minimumRuns 1, or (wildfire only) `zones-or-runs` with minimumRuns at
//        most the PAGE'S ZONE COUNT (plan 030 WR2, the owner's round-8 WR-W-018-zones = tighten: "on wildfire, one run
//        means at most the page's zone count"; was: minimumRuns <= 3 on every page). Read as a sign rule against the
//        largest zone count of the row's activity's pages in the page order (wildfire-page-table.ts zoneCount), and per
//        page in IT13 (a page whose zone count is below the sign's minimumRuns is not achievable for it);
//   IT5  offered in full: the row's PAGES (the activity's pages, in the curriculum's page order, on which every sign's
//        reveal lists `offers: "all"`) are not empty, and include the activity's ANCHOR page (B3: the first page of the
//        activity on which at least one row of the activity passes IT5) -- a row that cannot be posed there never is;
//   IT6  a computable reader for every sign (scripts/pedagogy/reader-status.mjs, unit U2);
//   IT7  the mechanism rule, as above;
//   IT8  no first person on the sign (the sign reads its approved sign wording where it has one, else the table's words);
//   IT9  short: at most EVO_SIGN_BAR.maxWords (25) words on the sign (applied to every family). B1 also names the
//        sign-length snapshot's "too long"; the snapshot (apps/activity/src/features/sign-length.statements.json)
//        records no fit per statement, only the measured text, so there is nothing to read as "too long" and the
//        sheet reports "measured"/"unmeasured" instead (recorded in docs/completion/030-U1-U8.md);
//   IT10 not all three false (the owner's answer to B9 Q1, 2026-12-10: three true allowed, all-false not);
//   IT11 at most one sign whose reveal has a non-empty `vary` (needs a setting change from the page's defaults);
//        on WILDFIRE (plan 030 WR2, the owner's round-8 WR-W-IT11-IT12 = page-target: "a change the page asks for (its
//        targets and prescribed settings) counts as the page's run"): a vary entry counts as the page's own run, not as
//        a setting change, when its setting is one of the page's `targets`, or the page's `prescribed` entries for it
//        name two or more different values (a2p5: spark bottom in zone 1, top in zone 2). IT11 and IT12 are then read
//        page by page over the row's offered pages (IT5; the activity's pages when none) and must hold together on one
//        page. Flood and Evolution Readiness are read as before (unchanged: docs/completion/030-WR2.md shows it);
//   IT12 at least one TRUE sign whose reveal has an empty `vary` (the owner's addendum: "at least one statement that can
//        be supported by the run they have already saved"). B7 U3 lists IT1-IT11; B1 defines IT12 as a composition rule
//        too, and it is checkable, so it is checked (recorded as a choice in the completion note).
//   IT13 ACHIEVABLE (plan 030 round 2, the owner: "we want intro triads to be achievable"; docs/completion/030-R2.md
//        Part 2). On a page, a row is achievable when (a) every sign names, in the curriculum's authored `surfaces`
//        table, the on-screen surface(s) a student must see to find it supported or discounted (affordance ids), and
//        every one is a surface the PAGE OFFERS: an affordance of the simulation's G14 file (affordances-<sim>.json)
//        whose `pages` list the page (that list is derived from the page table, so no hand list of page surfaces is
//        kept here); and (b) ONE run settles every sign: each sign's reveal `hold` values (through its counterpart),
//        intersected over the three signs and with what the page's own run allows, leave a value for every setting.
//        THE PAGE'S RUN (pageRunOf): a setting the page asks the student to vary (`targets` of the page table) may take
//        any offered value; any other setting stays at the page's run value: the value the page tells the student to set
//        (`prescribed`), else the simulation's value at load (FLOOD_LOAD_DEFAULTS). So a row is checked against the run a
//        new student plausibly makes at the page's defaults and instructions, never against a run the page neither sets
//        up nor asks for. A simulation with no page-run table here (the Lab, Connected Bio today) fails IT13 with that
//        reason. Evolution Readiness: evoPageRun (plan 030 EP). Wildfire: wildfirePageRun (plan 030 WR2, the owner's
//        round-8 WR-W-IT13, built with the first wildfire intro rows, the WR2 drafts), from wildfire-page-table.ts. The row's PAGES (the generated `pages`) are the pages where IT5 and IT13 both pass.
//   IT14 IN SCOPE (plan 030 round 2, Part 3; the owner: "it should return to our prior paradigm after the first couple
//        pages"): the row is posable (IT5 and IT13) on a page of the intro scope, the curriculum's first
//        INTRO_SCOPE_MODEL_PAGES pages of its page order (the constant of apps/activity/src/evidence/intro-sequence.ts,
//        read here so the check and the page count the same pages), and that page is its activity's anchor. The
//        generated `pages` are the posable pages in scope.
//   Plan 030 round 4 (docs/completion/030-R4.md; the owner's answers on round 3's results, R3-effect = intro-only, and
//   Q2-M1, M2, G1, G2, G3 approved):
//   IT15 INTRO-ONLY RUN CONDITION. A row may carry `introConditions`: per sign { hold, ruling }. The hold REPLACES the
//        sign's G3 hold for IT13, the intro selection and the intro sequence's reading of a saved run (the generated
//        row's `introHolds`, read only by the intro reader port), and nothing else. Checked: the sign is a sign of the row
//        and a statement of the curriculum's table (an intro-only statement carries its own hold); hold is a list of
//        { setting, values }; `ruling` names the owner's ruling and cites the plan (docs/plans/...); every live row of
//        the curriculum naming the sign with a condition carries the same hold, and none names it without one.
//   IT16 INTRO-ONLY STATEMENTS. A curriculum may carry `statements` (with `statementsScope: "intro-only"`): owner-
//        approved statements that are NOT entered in the curriculum's statement table, approval store, G1 claims or G3
//        reveal (checked: no id or wording collides with them), so nothing but an intro row can pose or read them. Ids
//        ST-<prefix>I-nnn; each carries text (first person-free; within the sign bar IT9 and the curriculum's reading bar
//        READING_BARS, the list's mean too), trueInModel true or false with its evidence, surface (map or graph), a reader
//        of INTRO_READER_KINDS (one run's series, so IT4 and IT6 hold by construction), hold, learning points of the
//        lesson file with a flag for the owner, and approval { date, by, how }. As a sign: IT2 reads its approval, IT3 its
//        truth, IT5 its surfaces (offered in full on a page that offers every surface), IT13 its hold.
// A row may be WITHDRAWN (status "WITHDRAWN", with withdrawn: { date, by, reason }): kept in the file so its id and
// the reason stay readable (the store's mechanism for wording rows, scaffold-wording-flood.json "withdrawn"), never
// checked by IT1-IT13, never generated into the table, never posed.
// And the file's own rules: ids I<prefix>-<n> unique per file, the activity an `a<n>` of the curriculum, status
// PROPOSED or APPROVED (APPROVED needs approval {date, by, how}), a `why`, no "words"/"text" field, no approved wording
// copied in.
//
// Inputs read (never written): the authored file, the statement tables and approved stores (through
// pedagogy-triads.mjs loadContext), G1's claims, G3's reveal, the sign wordings (contracts sign-wordings.ts), the page
// order (the curriculum's index.ts), the reader status (U2). Output bytes depend on the inputs only.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './pedagogy/lib.mjs';
import { constBody, arrayStrings } from './pedagogy/ts-tables.mjs';
import { loadContext, loadEvoContext, firstPersonIn, EVO_SIGN_BAR, signFitOf } from './pedagogy-triads.mjs';
import { readerStatus, statusOf } from './pedagogy/reader-status.mjs';
import { checkList, measureList } from './pedagogy-reading.mjs';

export const INTRO_FILE = 'docs/pedagogy/store/authored/intro-triads.json';
// Plan 030 WR2: DRAFTED intro-only statements and rows, waiting for the owner (never generated, never posed).
export const DRAFTS_FILE = 'docs/pedagogy/store/authored/intro-drafts.json';
export const INTRO_SHEET = 'docs/pedagogy/review/intro-triads.md';
export const MECHANISM_RULES = ['refutable', 'shown'];
// Plan 030 EP (the owner's round-4 BR4-E-IE-* = candidate, "keep as a candidate until its reader exists"): a CANDIDATE row
// is posable with intro=1 alone once every sign has a computable reader (IT6); it is not approved, and carries
// candidate: { date, by, how } naming the owner's answer.
export const STATUSES = ['PROPOSED', 'CANDIDATE', 'APPROVED', 'WITHDRAWN'];
// IT16: the readers an intro-only statement may name, each over ONE run's series (apps/activity/src/sims/flooding-model/
// facts/intro-reader.ts implements exactly these; packages/contracts IntroStatementReader is their union).
export const INTRO_READER_KINDS = ['past-the-peak', 'floods-after-rain-start', 'peak-below-fraction'];
// Plan 030 WR2: wildfire's intro-only readers, each over ONE run's logged outcome (apps/activity/src/sims/wildfire-model/
// facts/intro-drafts.ts implements exactly these; its test keeps the two lists equal). Only DRAFTS name them so far.
export const WILDFIRE_INTRO_READER_KINDS = ['most-unburned', 'speeds-up', 'burns-out'];
// The reader kinds an intro-only statement of a curriculum may name (flood's for every curriculum but wildfire).
export const readerKindsOf = (curriculum) => (curriculum === 'wildfire-830' ? WILDFIRE_INTRO_READER_KINDS : INTRO_READER_KINDS);
export const INTRO_SURFACE_KINDS = ['map', 'graph'];
// IT16: the curriculum's reading bar (scripts/pedagogy-reading.mjs header: flood's statement table at 30e055d, 47
// strings, at most 23 words and 111 characters, mean index 4.74).
// Plan 030 EP: Evolution Readiness's bar is plan 023 D9's (scripts/pedagogy-reading.mjs header: each string <= 25 words
// and <= 118 characters; the statement table's mean <= 4.74). Evo has no intro-only statement, so today it reads nothing.
// Plan 030 WR2: wildfire's bar is its statement table's, as measured in scripts/pedagogy-reading.mjs's header
// (statements/wildfire.ts at 30e055d: 53 strings, at most 25 words and 118 characters, mean index 5.73).
export const READING_BARS = { 'geo-flood-678': { maxWords: 23, maxChars: 111, maxMean: 4.74 }, 'evolution-readiness-000': { maxWords: 25, maxChars: 118, maxMean: 4.74 }, 'wildfire-830': { maxWords: 25, maxChars: 118, maxMean: 5.73 } };
const live = (r) => r.status !== 'WITHDRAWN';

// IT13: the Flood Explorer's value of each setting at load, when neither the page nor the student sets it: the
// simulation's getDefaultConfig (docs/sims/flooding-model/INVENTORY.md:81-83, src/config.ts:86-90 upstream:
// rainIntensity "medium", rainDuration 2 days = the storm word "medium" (FLOOD_STORM_LENGTHS), startingWaterLevel
// "medium"). A fact of the simulation, not of any page: every page's own values come from the page table.
export const FLOOD_LOAD_DEFAULTS = { 'rain-amount': 'medium', 'storm-length': 'medium', 'starting-water-level': 'medium' };

// The curricula an intro row may name: its simulation (statement table, G1, G3), its id prefix, the reader table's
// simulation, where its page order and sign wordings are written. Evo, the Lab and Connected Bio join at plan 030 U9.
export const INTRO_CURRICULA = {
  'geo-flood-678': {
    sim: 'flooding-model', prefix: 'F', reader: 'flooding-model',
    pageOrder: ['apps/activity/src/curricula/geo-flood-678/index.ts', 'FLOOD_PAGE_ORDER'],
    signWordings: ['packages/contracts/src/statements/sign-wordings.ts', 'FLOOD_SIGN_WORDINGS'],
    affordances: 'docs/pedagogy/store/authored/affordances-flood.json', pageRun: 'flood',
  },
  // Plan 030 EP (the owner's round-4 BR4-E-mechanism = port, BR4-E-scope = confirm): Evolution Readiness. Its tables are
  // read through pedagogy-triads.mjs loadEvoContext (the owner's approved statements); its page order is the page
  // table's ER_PAGE_ORDER (a filter, so imported, not parsed); its page run is evoPageRun (below).
  'evolution-readiness-000': {
    sim: 'evolution-readiness', prefix: 'E', reader: 'evolution-readiness', context: 'evo',
    pageOrder: ['packages/contracts/src/sims/evolution-readiness-page-table.ts', 'ER_PAGE_ORDER'], pageOrderImported: true,
    signWordings: ['packages/contracts/src/statements/sign-wordings-evo.ts', 'EVO_SIGN_WORDINGS'],
    affordances: 'docs/pedagogy/store/authored/affordances-evo.json', pageRun: 'evo',
  },
  'wildfire-830': {
    sim: 'wildfire-model', prefix: 'W', reader: 'wildfire-model',
    pageOrder: ['apps/activity/src/curricula/wildfire-830/index.ts', 'WILDFIRE_PAGE_ORDER'],
    signWordings: ['packages/contracts/src/statements/sign-wordings.ts', 'WILDFIRE_SIGN_WORDINGS'],
    affordances: 'docs/pedagogy/store/authored/affordances-wildfire.json', pageRun: 'wildfire',
  },
};

const readRoot = (f) => readFileSync(path.join(ROOT, f), 'utf8');
export const wordCount = (t) => String(t).trim().split(/\s+/).filter(Boolean).length;
// The activity of a page id (`a1p7` -> `a1`): flood's K16 `questions.pages` says the same for every flood page.
export const activityOf = (page) => /^(a\d+)p\d+$/.exec(page)?.[1] ?? null;

function signWordingsOf(readFile, [file, name]) {
  const body = constBody(readFile(file), name);
  if (!body) throw new Error(`intro triads: ${name} not found in ${file}`);
  return new Map([...body.matchAll(/"([^"]+)":\s*("(?:[^"\\]|\\.)*")/g)].map((m) => [m[1], JSON.parse(m[2])]));
}

// Flood's page table (packages/contracts/src/sims/flood-page-table.ts, read through Node's type stripping, as
// scripts/pedagogy-reveal.mjs reads the wildfire table) and pages.json (each page's preset).
const { FLOOD_PAGE_TABLE } = await import(pathToFileURL(path.join(ROOT, 'packages/contracts/src/sims/flood-page-table.ts')).href);
// Plan 030 EP: Evolution Readiness's page table (no imports of its own), for its page order and page run.
const { ER_PAGE_TABLE, ER_PAGE_ORDER } = await import(pathToFileURL(path.join(ROOT, 'packages/contracts/src/sims/evolution-readiness-page-table.ts')).href);
// Plan 030 WR2: wildfire's page table (as scripts/pedagogy-reveal.mjs reads it).
const { WILDFIRE_PAGE_TABLE } = await import(pathToFileURL(path.join(ROOT, 'packages/contracts/src/sims/wildfire-page-table.ts')).href);

// Plan 030 WR2 (the owner's round-8 WR-W-IT13 = after-rows, "build them together with the first wildfire intro rows"):
// IT13 (b) on WILDFIRE: what the page's own run allows, per setting, from wildfire-page-table.ts. A TARGET (the page asks
// the student to vary it) may take any value the page offers (drought: Setup's levels; wind speed 0..30 mph; spark
// position: the target's values, else any place); a setting the page PRESCRIBES takes the values it names; any other
// setting keeps the page's START value (the preset's zones, wind). Zone settings are the union over the start's zones.
// Wind speed is in mph as the screen shows it (as the reveal's holds name it). Null for a page not in the table.
const ZONE_SETTINGS = { drought: 'drought', vegetation: 'vegetation', terrain: 'terrain' };
export function wildfirePageRun(page, table = WILDFIRE_PAGE_TABLE) {
  const row = table.find((r) => r.id === page);
  if (!row) return null;
  const out = {};
  const presc = (v) => [...new Set(row.prescribed.filter((p) => p.variable === v).flatMap((p) => p.values))];
  for (const [s, key] of Object.entries(ZONE_SETTINGS)) {
    const start = [...new Set(row.start.zones.map((z) => z[key]))];
    if (row.targets.includes(s)) out[s] = { allowed: [...(row.targetValues[s] ?? row.offered[s])], value: start[0], why: 'the page asks the student to vary it' };
    else if (presc(s).length) out[s] = { allowed: presc(s), value: presc(s)[0], why: 'the page tells the student to set it' };
    else out[s] = { allowed: start, value: start[0], why: "the page's start (its preset)" };
  }
  const mph = Array.from({ length: row.offered['wind-speed'].max - row.offered['wind-speed'].min + 1 }, (_, i) => row.offered['wind-speed'].min + i);
  if (row.targets.includes('wind-speed')) out['wind-speed'] = { allowed: mph, value: row.start.wind.mph, why: 'the page asks the student to vary it' };
  else if (presc('wind-speed').length) out['wind-speed'] = { allowed: presc('wind-speed'), value: presc('wind-speed')[0], why: 'the page tells the student to set it' };
  else out['wind-speed'] = { allowed: [row.start.wind.mph], value: row.start.wind.mph, why: "the page's start (its preset)" };
  out['wind-direction'] = row.targets.includes('wind-direction') ? { allowed: ['any angle'], value: row.start.wind.direction, why: 'the page asks the student to vary it' } : { allowed: [row.start.wind.direction], value: row.start.wind.direction, why: "the page's start (its preset)" };
  const sp = row.targets.includes('spark-position') ? [...(row.targetValues['spark-position'] ?? ['any place'])] : presc('spark-position').length ? presc('spark-position') : ['any place'];
  out['spark-position'] = { allowed: sp, value: sp[0], why: row.targets.includes('spark-position') ? 'the page asks the student to vary it' : presc('spark-position').length ? 'the page tells the student to set it' : 'the page names no place' };
  return out;
}
// Plan 030 WR2: the page's zone count (IT4 on wildfire), and the settings whose change the page itself asks for (IT11,
// IT12 on wildfire): its targets, and a setting the page prescribes two or more different values for.
export const wildfireZoneCount = (page, table = WILDFIRE_PAGE_TABLE) => table.find((r) => r.id === page)?.zoneCount ?? null;
export function wildfirePageAsks(page, table = WILDFIRE_PAGE_TABLE) {
  const row = table.find((r) => r.id === page);
  if (!row) return [];
  const many = [...new Set(row.prescribed.map((p) => p.variable))].filter((v) => new Set(row.prescribed.filter((p) => p.variable === v).flatMap((p) => p.values)).size >= 2);
  return [...new Set([...row.targets, ...many])];
}

// Plan 030 EP, IT13 (b) on Evolution Readiness: what the page's own run allows, per setting. The flower-box pages that
// hold intro rows (a1p3, a1p4) have no control of their own: what a run shows depends only on where the student plants,
// which every page of the table lets the student do and the reveal names as no setting (every a1 sign's G3 `vary` and
// `hold` are empty). So the page run has no setting to hold, and IT13 (b) passes when no sign holds a setting; a sign
// that held one would fail with "no one run settles every sign". Null (no page run) for a page not in the table or open.
export function evoPageRun(page, table = ER_PAGE_TABLE) {
  const row = table.find((r) => r.id === page);
  return row && !row.open ? {} : null;
}

// IT13: what the page's own run allows, per setting: { allowed: [values], value: the page's run value }.
export function floodPageRun(page, readFile = readRoot, table = FLOOD_PAGE_TABLE) {
  const row = table.find((r) => r.id === page);
  if (!row) return null;
  const pj = JSON.parse(readFile('apps/activity/src/sims/flooding-model/pages.json')).find((p) => p.id === page);
  const out = {};
  for (const s of ['rain-amount', 'storm-length', 'starting-water-level']) {
    const presc = row.prescribed.find((x) => x.setting === s);
    const value = presc?.values[0] ?? FLOOD_LOAD_DEFAULTS[s];
    if (row.targets.includes(s)) out[s] = { allowed: [...row.offered[s]], value, why: 'the page asks the student to vary it' };
    else if (presc) out[s] = { allowed: [...presc.values], value, why: 'the page tells the student to set it' };
    else out[s] = { allowed: [value], value, why: "the simulation's value at load" };
  }
  const periods = [...row.offered['time-period']];
  const preset = pj?.params?.preset;
  const tp = periods.includes(preset) ? preset : periods[0];
  out['time-period'] = row.targets.includes('time-period') ? { allowed: periods, value: tp, why: 'the page asks the student to vary it' } : { allowed: [tp], value: tp, why: "the page's map" };
  out.levees = row.targets.includes('levees') || row.leveesAvailable && row.prescribed.some((x) => x.setting === 'levees')
    ? { allowed: ['none', 'placed', 'placed on one bank', 'placed at another place'], value: 'none', why: 'the page asks the student to place levees' }
    : { allowed: ['none'], value: 'none', why: 'the page asks for no levee' };
  return out;
}

// The context of one curriculum (cached per readFile). `surfaces`: the file's authored surface table for it.
export function loadIntroContext(curriculum, readFile = readRoot, readers = readerStatus(readFile), surfaces = undefined, statements = undefined, rows = undefined) {
  const c = INTRO_CURRICULA[curriculum];
  if (!c) return null;
  const base = c.context === 'evo' ? loadEvoContext(readFile) : loadContext(c.sim, readFile);
  const order = c.pageOrderImported ? [...ER_PAGE_ORDER] : arrayStrings(constBody(readFile(c.pageOrder[0]), c.pageOrder[1]));
  if (!order.length) throw new Error(`intro triads: ${c.pageOrder[1]} not found in ${c.pageOrder[0]}`);
  const affordances = new Map(JSON.parse(readFile(c.affordances)).affordances.map((a) => [a.id, a]));
  const entry = JSON.parse(readFile(INTRO_FILE)).curricula?.[curriculum] ?? {};
  const surf = surfaces ?? entry.surfaces ?? {};
  const stmts = statements ?? entry.statements ?? [];
  const lesson = JSON.parse(readFile(`docs/pedagogy/store/authored/lesson-${c.sim}.json`));
  const ctx = { ...base, curriculum, info: c, pageOrder: order, scope: introScopeSize(readFile), signWordings: signWordingsOf(readFile, c.signWordings), readers, affordances, surfaces: surf, pageRun: (p) => (c.pageRun === 'flood' ? floodPageRun(p, readFile) : c.pageRun === 'evo' ? evoPageRun(p) : c.pageRun === 'wildfire' ? wildfirePageRun(p) : null) };
  // Plan 030 WR2: wildfire's zone counts (IT4) and page-asked settings (IT11, IT12); null elsewhere (unchanged rules).
  if (c.pageRun === 'wildfire') { ctx.zoneCount = (p) => wildfireZoneCount(p); ctx.pageAsks = (p) => wildfirePageAsks(p); }
  ctx.introStatements = new Map((Array.isArray(stmts) ? stmts : []).filter((x) => x && typeof x.id === 'string').map((x) => [x.id, x]));
  ctx.learningPoints = new Set((lesson.learning_points || []).map((l) => l.id));
  ctx.introConditions = conditionsOf(rows ?? entry.rows ?? []);
  return ctx;
}

// IT15: the intro-only run conditions of a curriculum's live rows, merged by sign (IT15 makes them agree): sign -> hold.
export function conditionsOf(rows) {
  const out = {};
  for (const r of (rows || []).filter((x) => x && live(x))) for (const [id, c] of Object.entries(r.introConditions || {})) if (Array.isArray(c?.hold) && !(id in out)) out[id] = c.hold;
  return out;
}
export const isIntroStatement = (id, ctx) => !!ctx.introStatements?.has(id);

// IT13 (a): the surfaces a page offers: the affordances whose `pages` list it.
export const pageOffers = (ctx, page) => [...ctx.affordances.values()].filter((a) => (a.pages || []).includes(page)).map((a) => a.id);

// IT13 on one page: { ok, recipe, reasons }. `recipe`: setting -> the value the one run takes.
export function achievableOn(signs, page, ctx) {
  const reasons = [];
  const offers = new Set(pageOffers(ctx, page));
  for (const id of signs) {
    const sf = ctx.surfaces[id];
    if (!sf || !Array.isArray(sf.shows) || !sf.shows.length) { reasons.push(`${id} names no surface (surfaces.${id}.shows)`); continue; }
    for (const x of sf.shows) {
      if (!ctx.affordances.has(x)) reasons.push(`${id}'s surface "${x}" is not an affordance of ${ctx.info.affordances}`);
      else if (!offers.has(x)) reasons.push(`${id}'s surface "${x}" is not on ${page} (the page offers ${[...offers].filter((o) => ctx.affordances.get(o).kind === 'display').join(', ')})`);
    }
  }
  // Plan 030 WR2 (IT4 tightened, per page): on wildfire a sign whose one run needs more zones than the page has.
  if (ctx.zoneCount) for (const id of signs) {
    const rv = revealOf(id, ctx);
    if (rv && rv.comparison === 'zones-or-runs' && rv.minimumRuns > (ctx.zoneCount(page) ?? 0)) reasons.push(`${id} needs ${rv.minimumRuns} zones in one run; ${page} has ${ctx.zoneCount(page)}`);
  }
  const run = ctx.pageRun(page);
  if (!run) return { ok: false, recipe: null, reasons: [...reasons, `no page-run table for ${ctx.info.sim} (IT13 (b) cannot be checked)`] };
  const recipe = {};
  for (const [setting, r] of Object.entries(run)) {
    let ok = [...r.allowed];
    const by = [];
    for (const id of signs) {
      const h = holdOf(id, ctx).find((x) => x.setting === setting && Array.isArray(x.values));
      if (!h) continue;
      by.push(`${id} holds ${h.values.join('/')}`);
      ok = ok.filter((v) => h.values.includes(v));
    }
    if (!ok.length) reasons.push(`no one run settles every sign: ${setting}: ${by.join(', ')}; the page's run allows ${r.allowed.join('/')} (${r.why})`);
    else recipe[setting] = ok.includes(r.value) ? r.value : ok[0];
  }
  return { ok: reasons.length === 0, recipe, reasons };
}
export const recipeText = (rc) => (rc ? Object.entries(rc).map(([k, v]) => `${k} ${v}`).join(', ') : 'none');

// A sign's reveal: its own G3 entry, or its counterpart's.
export function revealOf(id, ctx) {
  // IT16: an intro-only statement's own reveal: one run, read by its intro reader, offered where its surfaces are.
  const st = ctx.introStatements?.get(id);
  if (st) {
    const shows = ctx.surfaces[id]?.shows ?? [];
    const availableOn = ctx.pageOrder.filter((p) => shows.length > 0 && shows.every((x) => pageOffers(ctx, p).includes(x))).map((page) => ({ page, offers: 'all', missing: [] }));
    return { id, comparison: 'within-run', minimumRuns: 1, minimumRunsReason: `one run's series, read by the intro reader ${st.reader?.kind}`, vary: [], hold: st.hold || [], read: [], availableOn, seenEnough: `intro reader ${st.reader?.kind}`, intro: true };
  }
  let r = ctx.reveal.get(id);
  if (r && r.seeCounterpart) r = ctx.reveal.get(r.seeCounterpart);
  return r ?? null;
}
export const signText = (id, ctx) => ctx.signWordings.get(id) ?? ctx.table.get(id)?.words ?? ctx.introStatements?.get(id)?.text ?? null;
// IT13 (b), with IT15: the hold one run must meet for sign `id`: the row's intro-only condition when it carries one,
// else the reveal's (an intro-only statement's own hold).
export const holdOf = (id, ctx) => (ctx.introConditions && id in ctx.introConditions ? ctx.introConditions[id] : revealOf(id, ctx)?.hold) || [];
// IT3: a sign's truth: its G1 record's, or an intro-only statement's own.
export const truthOf = (id, ctx) => (isIntroStatement(id, ctx) ? ctx.introStatements.get(id).trueInModel : ctx.claims.get(id)?.trueInModel);
const offersAll = (r, page) => !!r && (r.availableOn || []).some((a) => a.page === page && a.offers === 'all');

// IT14: the intro scope's size, as the page reads it.
export function introScopeSize(readFile = readRoot) {
  const m = /export const INTRO_SCOPE_MODEL_PAGES = (\d+);/.exec(readFile('apps/activity/src/evidence/intro-sequence.ts'));
  if (!m) throw new Error('intro triads: INTRO_SCOPE_MODEL_PAGES not found in apps/activity/src/evidence/intro-sequence.ts');
  return Number(m[1]);
}
export const scopePagesOf = (ctx) => ctx.pageOrder.slice(0, ctx.scope);

// The activity's pages on which every sign is offered in full (IT5), in page order.
export function offeredPagesOf(row, ctx) {
  return ctx.pageOrder.filter((p) => activityOf(p) === row.activity && row.signs.every((s) => offersAll(revealOf(s, ctx), p)));
}
// The row's PAGES: offered in full (IT5) and achievable (IT13), in page order.
export function pagesOf(row, ctx) {
  return offeredPagesOf(row, ctx).filter((p) => achievableOn(row.signs, p, ctx).ok);
}
// The row's pages in the intro scope (IT14): what the generator writes as `pages`.
// Plan 030 WP (the owner's round-9 WR2-a2p4 = a2p3-only): a row's authored `onlyPages` (with `onlyPagesWhy`, the
// owner's ruling) limits them further; IT14 checks that each page it names is one of the row's posable in-scope pages.
export const scopedPagesOf = (row, ctx) => pagesOf(row, ctx).filter((p) => scopePagesOf(ctx).includes(p) && (!Array.isArray(row.onlyPages) || row.onlyPages.includes(p)));
// B3's anchor page of an activity, as scoped by round 2: the first page of the intro scope on which any live row of
// `rows` is posable.
export function anchorPageOf(activity, rows, ctx) {
  const pages = new Set(rows.filter((r) => live(r) && r.activity === activity && Array.isArray(r.signs) && r.signs.length === 3).flatMap((r) => pagesOf(r, ctx)));
  return scopePagesOf(ctx).find((p) => pages.has(p)) ?? null;
}

function strings(x, out = []) {
  if (typeof x === 'string') out.push(x);
  else if (Array.isArray(x)) for (const y of x) strings(y, out);
  else if (x && typeof x === 'object') for (const v of Object.values(x)) strings(v, out);
  return out;
}

// Every rule on one curriculum's rows. `rows` are the authored rows; returns a list of errors, each naming the rule.
export function checkIntroRows(curriculum, rows, ctx) {
  const errs = [];
  const e = (m) => errs.push(`IT ${curriculum}: ${m}`);
  if (!ctx) { e(`not a curriculum an intro triad may name (${Object.keys(INTRO_CURRICULA).join(', ')})`); return errs; }
  const P = ctx.info.prefix;
  const all = strings(rows);
  for (const row of ctx.table.values()) if (all.some((s) => s.includes(row.words))) e(`the wording of ${row.id} is copied into the file; refer to it by id`);
  for (const [id, w] of ctx.signWordings) if (all.some((s) => s.includes(w))) e(`the sign wording of ${id} is copied into the file; refer to it by id`);
  const ids = new Set();
  for (const r of rows) {
    const re = (m) => e(`${r.id}: ${m}`);
    if (ids.has(r.id)) re('id listed twice');
    ids.add(r.id);
    if (!new RegExp(`^I${P}-\\d+$`).test(r.id || '')) re(`id is not I${P}-<n>`);
    if ('words' in r || 'text' in r) re('holds a "words" or "text" field; statements are referenced by id');
    if (!STATUSES.includes(r.status)) re(`status "${r.status}" is not PROPOSED, APPROVED or WITHDRAWN`);
    if (r.status === 'WITHDRAWN') {
      const w = r.withdrawn || {};
      if (!/^\d{4}-\d{2}-\d{2}$/.test(w.date || '') || !w.by || !w.reason) re('is WITHDRAWN, so it needs withdrawn: { date, by, reason }');
      if (typeof r.why !== 'string' || !r.why.trim()) re('has no why');
      continue;
    }
    if (r.withdrawn !== undefined) re('is not WITHDRAWN, so it carries no withdrawn record');
    if (r.status === 'APPROVED') {
      const a = r.approval || {};
      if (!/^\d{4}-\d{2}-\d{2}$/.test(a.date || '') || !a.by || !a.how) re('is APPROVED, so it needs approval: { date, by, how }');
    } else if (r.approval !== undefined) re('is not APPROVED, so it carries no approval');
    // Plan 030 EP: a CANDIDATE row names the owner's answer that keeps it a candidate.
    if (r.status === 'CANDIDATE') {
      const c = r.candidate || {};
      if (!/^\d{4}-\d{2}-\d{2}$/.test(c.date || '') || !c.by || !c.how) re('is a CANDIDATE, so it needs candidate: { date, by, how }');
    } else if (r.candidate !== undefined) re('is not a CANDIDATE, so it carries no candidate record');
    if (typeof r.why !== 'string' || !r.why.trim()) re('has no why');
    if (!ctx.pageOrder.some((p) => activityOf(p) === r.activity)) re(`activity "${r.activity}" has no page in the curriculum's page order`);
    const signs = Array.isArray(r.signs) ? r.signs : [];
    // IT1.
    if (signs.length !== 3) { re(`IT1: has ${signs.length} signs, want 3`); continue; }
    if (new Set(signs).size !== 3) re('IT1: the same statement is on two signs');
    const truth = new Map();
    for (const [i, id] of signs.entries()) {
      const se = (m) => re(`sign ${i + 1} (${id}): ${m}`);
      // IT2 (IT16: or an intro-only statement of the file's own table, approved by its own record).
      const intro = isIntroStatement(id, ctx);
      if (intro) {
        const a = ctx.introStatements.get(id).approval || {};
        if (!/^\d{4}-\d{2}-\d{2}$/.test(a.date || '') || !a.by || !a.how) { se('IT2: an intro-only statement with no approval { date, by, how }'); continue; }
      } else if (/^(PROP|GAP)-/.test(id) || !ctx.table.has(id) || !ctx.approved.has(id)) { se(`IT2: not an approved statement of the ${ctx.info.sim} table, nor an intro-only statement of this file`); continue; }
      // IT3.
      const g1 = intro ? { trueInModel: ctx.introStatements.get(id).trueInModel, claimKind: 'intro' } : ctx.claims.get(id);
      if (!g1) se(ctx.about.has(id) ? 'IT3: an "about" statement in G1, not a claim' : 'IT3: no G1 claim record');
      else if (g1.trueInModel !== true && g1.trueInModel !== false) se(`IT3: G1 truth is ${JSON.stringify(g1.trueInModel)}, want true or false`);
      else truth.set(id, g1.trueInModel);
      // IT4.
      const rv = revealOf(id, ctx);
      if (!rv || rv.cannotShow) se('IT4: no G3 reveal entry a run can show');
      else {
        // Plan 030 WR2: on wildfire, at most the zone count of the activity's pages (was: <= 3).
        const zones = ctx.zoneCount ? Math.max(0, ...ctx.pageOrder.filter((p) => activityOf(p) === r.activity).map((p) => ctx.zoneCount(p) ?? 0)) : 0;
        const one = (rv.comparison === 'within-run' && rv.minimumRuns === 1) || (ctx.info.sim === 'wildfire-model' && rv.comparison === 'zones-or-runs' && rv.minimumRuns <= zones);
        if (!one) se(`IT4: not one run (comparison ${rv.comparison}, minimumRuns ${rv.minimumRuns}${ctx.zoneCount ? `; the pages of ${r.activity} have at most ${zones} zones` : ''})`);
      }
      // IT6.
      if (intro ? !readerKindsOf(curriculum).includes(ctx.introStatements.get(id).reader?.kind) : statusOf(ctx.readers, ctx.info.reader, id) !== 'computable') se(`IT6: no computable reader (${intro ? `intro reader ${ctx.introStatements.get(id).reader?.kind}` : statusOf(ctx.readers, ctx.info.reader, id)})`);
      // IT7.
      const m = r.mechanism?.[id];
      const names = g1?.claimKind === 'mechanism';
      if (!names && m) se('IT7: names no mechanism (G1 claim kind), so it carries no mechanism record');
      if (names) {
        if (!m || !MECHANISM_RULES.includes(m.rule)) se('IT7: names a mechanism: the row must say how a run settles it (mechanism.<id>.rule refutable or shown)');
        else if (m.rule === 'refutable') {
          if (g1.trueInModel !== false) se(`IT7: rule refutable needs a statement false in the model, not ${JSON.stringify(g1.trueInModel)}`);
          if (!rv || m.refutedBy !== rv.id) se(`IT7: mechanism.refutedBy must name the sign's own G3 comparison (${rv?.id})`);
          if (!m.run || !String(m.run).trim()) se('IT7: mechanism.run must say the run that refutes it');
        } else {
          if (g1.trueInModel !== true) se(`IT7: rule shown needs a statement true in the model, not ${JSON.stringify(g1.trueInModel)}`);
          const sr = ctx.reveal.get(m.shownBy);
          if (!sr) se(`IT7: mechanism.shownBy ${m.shownBy} is not a G3 entry`);
          else if (!(sr.read || []).some((x) => x.what === m.read)) se(`IT7: mechanism.read is not one of ${m.shownBy}'s reads in G3`);
        }
      }
      // IT8, IT9.
      const text = signText(id, ctx);
      if (text !== null && firstPersonIn(text).length) se(`IT8: the sign reads in the first person (${firstPersonIn(text).join(', ')}); it needs a sign wording`);
      if (text !== null && wordCount(text) > EVO_SIGN_BAR.maxWords) se(`IT9: the sign has ${wordCount(text)} words, more than ${EVO_SIGN_BAR.maxWords}`);
    }
    for (const id of Object.keys(r.mechanism || {})) if (!signs.includes(id)) re(`mechanism names ${id}, not a sign of the row`);
    // IT15.
    for (const [id, c] of Object.entries(r.introConditions || {})) {
      if (!signs.includes(id)) re(`IT15: introConditions names ${id}, not a sign of the row`);
      else if (isIntroStatement(id, ctx)) re(`IT15: ${id} is an intro-only statement; its hold is its own (statements[].hold), not an introCondition`);
      else if (!ctx.table.has(id)) re(`IT15: ${id} is not a statement of the ${ctx.info.sim} table`);
      if (!Array.isArray(c?.hold) || c.hold.some((h) => typeof h?.setting !== 'string' || !Array.isArray(h.values) || !h.values.length)) re(`IT15: introConditions.${id}.hold must be a list of { setting, values }`);
      if (typeof c?.ruling !== 'string' || !/owner/i.test(c.ruling) || !/docs\/plans\//.test(c.ruling)) re(`IT15: introConditions.${id}.ruling must record the owner's ruling and cite the plan (docs/plans/...)`);
      if (Object.keys(c || {}).some((k) => !['hold', 'ruling'].includes(k))) re(`IT15: introConditions.${id} holds only hold and ruling (the seen-enough condition is never changed here)`);
    }
    const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
    for (const id of signs) {
      const mine = r.introConditions?.[id]?.hold;
      for (const o of rows) {
        if (o === r || !live(o) || !Array.isArray(o.signs) || !o.signs.includes(id)) continue;
        if (!same(mine, o.introConditions?.[id]?.hold)) { re(`IT15: ${id}'s intro-only condition differs from ${o.id}'s (every live row naming a sign carries the same one, or none)`); break; }
      }
    }
    // IT5.
    const offered = offeredPagesOf(r, ctx);
    if (offered.length === 0) re(`IT5: no page of activity ${r.activity} offers every sign in full`);
    else {
      // IT13.
      const pages = pagesOf(r, ctx);
      if (pages.length === 0) for (const p of offered) for (const why of achievableOn(signs, p, ctx).reasons) re(`IT13: not achievable on ${p}: ${why}`);
      else {
        // IT14.
        // Plan 030 EP (the owner's round-4 BR4-E-scope = confirm: evo's intro pages are a1p3 AND a1p4, both activity a1):
        // each intro-scope page offering a row poses its own; was: the row also had to be posable on its activity's
        // ANCHOR (the first such page), which no a1p4 row is. Flood's rows each sit on one scope page, so unchanged.
        const scoped = scopedPagesOf(r, ctx);
        if (r.onlyPages !== undefined) {
          // Plan 030 WP: `onlyPages`, the owner's limit of the row's pages (each a posable page in scope), and why.
          const inScope = pages.filter((p) => scopePagesOf(ctx).includes(p));
          if (!Array.isArray(r.onlyPages) || !r.onlyPages.length) re('IT14: onlyPages must be a non-empty list of pages');
          else for (const p of r.onlyPages) if (!inScope.includes(p)) re(`IT14: onlyPages names ${p}, where the row is not posable in the intro scope (posable in scope: ${inScope.join(', ') || 'none'})`);
          if (typeof r.onlyPagesWhy !== 'string' || !r.onlyPagesWhy.trim()) re('IT14: onlyPages needs onlyPagesWhy (the ruling that limits the row\'s pages)');
        }
        if (!scoped.length) re(`IT14: posable only on ${pages.join(', ')}, past the intro scope (the first ${ctx.scope} model pages: ${scopePagesOf(ctx).join(', ')})`);
      }
    }
    // IT10, IT11, IT12 (over the signs whose truth is known).
    if (truth.size === 3 && [...truth.values()].every((v) => v === false)) re('IT10: all three statements are false in the model');
    if (ctx.pageAsks) {
      // Plan 030 WR2 (WR-W-IT11-IT12 = page-target): on wildfire, page by page; a change the page asks for is its run.
      const pages = offered.length ? offered : ctx.pageOrder.filter((p) => activityOf(p) === r.activity);
      const per = pages.map((p) => {
        const asks = ctx.pageAsks(p);
        const varies = signs.filter((s) => (revealOf(s, ctx)?.vary || []).some((v) => !v.setting || !asks.includes(v.setting)));
        const it11 = varies.length <= 1;
        const it12 = truth.size !== 3 || signs.some((s) => truth.get(s) === true && !varies.includes(s));
        return { p, varies, it11, it12 };
      });
      if (!per.some((x) => x.it11 && x.it12)) {
        const say = per.map((x) => `${x.p}: ${x.varies.length ? x.varies.join(', ') : 'none'}`).join('; ');
        if (!per.some((x) => x.it11)) re(`IT11: on every page more than one sign needs a setting change the page does not ask for (${say}), at most 1`);
        if (!per.some((x) => x.it12)) re(`IT12: on no page does a true sign need no setting change beyond what the page asks for (${say})`);
        if (per.some((x) => x.it11) && per.some((x) => x.it12)) re(`IT11: IT11 and IT12 hold on no page together (${say})`);
      }
    } else {
      const varies = signs.filter((s) => (revealOf(s, ctx)?.vary || []).length > 0);
      if (varies.length > 1) re(`IT11: ${varies.length} signs need a setting change (${varies.join(', ')}), at most 1`);
      if (truth.size === 3 && !signs.some((s) => truth.get(s) === true && (revealOf(s, ctx)?.vary || []).length === 0)) re('IT12: no true sign a run with the page\'s default settings can support');
    }
  }
  return errs;
}

// IT16: the file's intro-only statement table of one curriculum.
export function checkIntroStatements(curriculum, entry, ctx) {
  const errs = [];
  const e = (m) => errs.push(`IT ${curriculum}: statements: ${m}`);
  const list = entry?.statements;
  if (list === undefined) return errs;
  if (!Array.isArray(list)) return [`IT ${curriculum}: statements must be a list`];
  if (entry.statementsScope !== 'intro-only') e('a curriculum carrying statements must say statementsScope: "intro-only"');
  const P = ctx.info.prefix;
  const ids = new Set();
  const bar = READING_BARS[curriculum];
  for (const s of list) {
    const se = (m) => e(`${s?.id}: ${m}`);
    if (!new RegExp(`^ST-${P}I-\\d{3}$`).test(s?.id || '')) se(`id is not ST-${P}I-nnn`);
    if (ids.has(s.id)) se('id listed twice');
    ids.add(s.id);
    // The scope: nothing of the ordinary bank holds it.
    if (ctx.table.has(s.id) || ctx.approved.has(s.id) || ctx.claims.has(s.id) || ctx.about.has(s.id) || ctx.reveal.has(s.id) || ctx.signWordings.has(s.id)) se(`is entered in the ${ctx.info.sim} statement table, approval store, G1 claims, G3 reveal or sign wordings: an intro-only statement is in none of them`);
    const text = typeof s.text === 'string' ? s.text.trim() : '';
    if (!text) { se('has no text'); continue; }
    for (const row of ctx.table.values()) if (row.words === text) se(`its text is ${row.id}'s wording`);
    if (firstPersonIn(text).length) se(`IT8: reads in the first person (${firstPersonIn(text).join(', ')})`);
    if (wordCount(text) > EVO_SIGN_BAR.maxWords) se(`IT9: ${wordCount(text)} words on the sign, more than ${EVO_SIGN_BAR.maxWords}`);
    if (bar) for (const x of checkList([text], { maxWords: bar.maxWords, maxChars: bar.maxChars }).errs) se(`reading bar: ${x}`);
    if (typeof s.draft !== 'string' || !s.draft) se('names no draft (the wording the owner approved)');
    if (s.trueInModel !== true && s.trueInModel !== false) se('IT3: trueInModel must be true or false');
    if (typeof s.evidence !== 'string' || !s.evidence.trim()) se('has no truth evidence');
    if (!INTRO_SURFACE_KINDS.includes(s.surface)) se(`surface must be one of ${INTRO_SURFACE_KINDS.join(', ')}`);
    if (!ctx.surfaces[s.id]) se(`IT13: has no surfaces.${s.id} entry`);
    const rd = s.reader || {};
    if (!readerKindsOf(curriculum).includes(rd.kind)) se(`IT6: reader kind "${rd.kind}" is not one of ${readerKindsOf(curriculum).join(', ')}`);
    if (rd.kind === 'peak-below-fraction' && !(rd.fraction > 0 && rd.fraction <= 0.5 && rd.mapAcres > 0)) se('reader peak-below-fraction needs 0 < fraction <= 0.5 and mapAcres');
    if (rd.kind === 'floods-after-rain-start' && !(Number.isInteger(rd.delayHours) && rd.delayHours > 0)) se('reader floods-after-rain-start needs delayHours, a positive integer');
    if (typeof rd.why !== 'string' || !rd.why.trim()) se('reader has no why');
    if (!Array.isArray(s.hold) || s.hold.some((h) => !ctx.settings.includes(h?.setting) || !Array.isArray(h.values) || !h.values.length)) se('hold must be a list of { setting (a setting of the simulation), values }');
    if (!Array.isArray(s.learningPoints) || !s.learningPoints.length || s.learningPoints.some((l) => !ctx.learningPoints.has(l))) se('learningPoints must list learning points of the lesson file');
    if (typeof s.learningPointFlag !== 'string' || !s.learningPointFlag.trim()) se('has no learningPointFlag (the link is the build\'s choice, for the owner)');
    const a = s.approval || {};
    if (!/^\d{4}-\d{2}-\d{2}$/.test(a.date || '') || !a.by || !a.how) se('needs approval: { date, by, how }');
  }
  if (bar) {
    const m = measureList(list.map((s) => s?.text).filter((t) => typeof t === 'string'));
    if (m.mean !== null && Number(m.mean.toFixed(2)) > bar.maxMean) e(`reading bar: the list's mean index ${m.mean.toFixed(2)} is above ${bar.maxMean}`);
  }
  return errs;
}

// The authored surface table: { <statement id>: { shows: [affordance ids], why } }, ids only (no wording copied).
export function checkSurfaces(curriculum, surfaces, ctx) {
  const errs = [];
  const e = (m) => errs.push(`IT ${curriculum}: surfaces: ${m}`);
  if (surfaces === undefined) return errs;
  if (!surfaces || typeof surfaces !== 'object' || Array.isArray(surfaces)) return [`IT ${curriculum}: surfaces must be an object`];
  const all = strings(surfaces);
  for (const row of ctx.table.values()) if (all.some((s) => s.includes(row.words))) e(`the wording of ${row.id} is copied; refer to it by id`);
  for (const [id, sf] of Object.entries(surfaces)) {
    if (!ctx.table.has(id) && !isIntroStatement(id, ctx)) e(`${id} is not a statement of the ${ctx.info.sim} table nor an intro-only statement`);
    if (!Array.isArray(sf?.shows) || !sf.shows.length) e(`${id}: shows must list one or more affordance ids`);
    else for (const x of sf.shows) if (!ctx.affordances.has(x)) e(`${id}: "${x}" is not an affordance of ${ctx.info.affordances}`);
    if (typeof sf?.why !== 'string' || !sf.why.trim()) e(`${id}: has no why`);
  }
  return errs;
}

// The whole file: every curriculum's rows.
export function checkIntroTriads(doc, readFile = readRoot) {
  const errs = [];
  const readers = readerStatus(readFile);
  if (!doc || typeof doc !== 'object' || !doc.curricula || typeof doc.curricula !== 'object') return ['IT: the file has no curricula object'];
  for (const [cur, entry] of Object.entries(doc.curricula)) {
    const ctx = loadIntroContext(cur, readFile, readers, entry?.surfaces ?? {}, entry?.statements ?? [], entry?.rows ?? []);
    if (!Array.isArray(entry?.rows)) { errs.push(`IT ${cur}: rows must be a list`); continue; }
    errs.push(...checkIntroRows(cur, entry.rows, ctx));
    if (ctx) errs.push(...checkSurfaces(cur, entry.surfaces, ctx));
    if (ctx) errs.push(...checkIntroStatements(cur, entry, ctx));
  }
  return errs;
}

// The generated table's rows (the contracts type IntroTriadRow), in file order: curricula in the file's order, rows in
// authored order. Throws on a file that fails the check (the generator refuses it).
export function introTableRows(doc, readFile = readRoot) {
  const errs = checkIntroTriads(doc, readFile);
  if (errs.length) throw Object.assign(new Error(`intro triads: the check fails:\n${errs.join('\n')}`), { errs });
  const readers = readerStatus(readFile);
  const out = [];
  for (const [cur, entry] of Object.entries(doc.curricula)) {
    const ctx = loadIntroContext(cur, readFile, readers, entry.surfaces ?? {}, entry.statements ?? [], entry.rows);
    for (const r of entry.rows.filter(live)) out.push({ id: r.id, curriculum: cur, activity: r.activity, signs: [...r.signs], status: r.status, pages: scopedPagesOf(r, ctx), truths: r.signs.map((x) => truthOf(x, ctx) === true), introHolds: Object.fromEntries(Object.entries(r.introConditions || {}).map(([id, c]) => [id, c.hold.map(claimMapHold)])) });
  }
  return out;
}

// A hold in the claims map's spelling (scripts/pedagogy-claims-map-table.mjs revealOf): { item: "setting", id, values }.
const claimMapHold = (h) => ({ item: 'setting', id: h.setting, values: [...h.values] });

// IT16: the generated intro-only statement table's rows (contracts IntroStatementRow), in file order. Throws as
// introTableRows does.
export function introStatementRows(doc, readFile = readRoot) {
  const errs = checkIntroTriads(doc, readFile);
  if (errs.length) throw Object.assign(new Error(`intro triads: the check fails:\n${errs.join('\n')}`), { errs });
  const out = [];
  for (const [cur, entry] of Object.entries(doc.curricula)) for (const s of entry.statements ?? []) {
    const { why: _w, ...reader } = s.reader;
    out.push({ id: s.id, curriculum: cur, words: s.text, trueInModel: s.trueInModel, reader, hold: s.hold.map(claimMapHold) });
  }
  return out;
}

// ---- Plan 030 WR2: the DRAFTS (docs/pedagogy/store/authored/intro-drafts.json), checked and reported, never generated.
// A draft statement is an intro-only statement with status PROPOSED and NO approval. Its check is IT16 with the approval
// set aside (a provisional record, used for the check only); a draft row's report runs the whole row check (IT1 to
// IT14) twice: AS DRAFTED (every draft sign then fails IT2, "no approval", which is the expected state) and WITH THE
// DRAFTS' APPROVAL ASSUMED (what the row's check would say if the owner approved its drafted statements as written).
export const IT_RULES = ['IT1', 'IT2', 'IT3', 'IT4', 'IT5', 'IT6', 'IT7', 'IT8', 'IT9', 'IT10', 'IT11', 'IT12', 'IT13', 'IT14'];
const PROVISIONAL = { date: '0000-00-00', by: 'nobody: a provisional record for the drafts check only (plan 030 WR2)', how: 'not approved' };
export const ruleOfError = (e) => (/ (IT\d+)[:]/.exec(e) || [])[1] || 'other';

export function readDraftsFile(readFile = readRoot) {
  try { return JSON.parse(readFile(DRAFTS_FILE)); } catch { return null; }
}

// { errors, rows: [{ id, signs, asDrafted: { rule: [errors] }, approved: { rule: [errors] } }] } per curriculum.
export function checkIntroDrafts(drafts, readFile = readRoot, intro = readIntroFile(readFile)) {
  const errors = [];
  const report = {};
  if (!drafts) return { errors, report };
  if (!drafts.curricula || typeof drafts.curricula !== 'object') return { errors: ['IT drafts: the file has no curricula object'], report };
  const readers = readerStatus(readFile);
  for (const [cur, entry] of Object.entries(drafts.curricula)) {
    const e = (m) => errors.push(`IT drafts ${cur}: ${m}`);
    const base = intro?.curricula?.[cur] ?? {};
    const list = Array.isArray(entry?.statements) ? entry.statements : [];
    for (const st of list) {
      if (st?.status !== 'PROPOSED') e(`${st?.id}: a draft's status is PROPOSED`);
      if (st?.approval !== undefined) e(`${st?.id}: a draft carries no approval (an approved statement moves to ${INTRO_FILE})`);
      if ((base.statements || []).some((x) => x.id === st?.id)) e(`${st?.id}: the id is already an intro-only statement of ${INTRO_FILE}`);
    }
    // Plan 030 WP: a dropped draft's id is retired: { id, draft, date, by, reason }, and no intro-only statement of either
    // file may take it again.
    const dropped = entry?.dropped ?? [];
    if (!Array.isArray(dropped)) e('dropped must be a list');
    else for (const x of dropped) {
      if (!/^ST-[A-Z]+I-\d{3}$/.test(x?.id || '') || !/^\d{4}-\d{2}-\d{2}$/.test(x?.date || '') || !x?.by || !x?.reason) e(`dropped ${x?.id}: needs { id, date, by, reason }`);
      if ([...(base.statements || []), ...list].some((st) => st?.id === x?.id)) e(`${x?.id}: a dropped draft's id is retired, never reused`);
    }
    for (const r of entry?.rows || []) {
      if (r?.status !== 'PROPOSED') e(`${r?.id}: a draft row's status is PROPOSED`);
      if ((base.rows || []).some((x) => x.id === r?.id)) e(`${r?.id}: the id is already a row of ${INTRO_FILE}`);
    }
    const surfaces = { ...(base.surfaces || {}), ...(entry?.surfaces || {}) };
    const statements = [...(base.statements || []), ...list];
    const approvedAll = [...(base.statements || []), ...list.map(({ status: _s, ...x }) => ({ ...x, approval: PROVISIONAL }))];
    const ctxAs = loadIntroContext(cur, readFile, readers, surfaces, statements, [...(base.rows || []), ...(entry?.rows || [])]);
    const ctxOk = loadIntroContext(cur, readFile, readers, surfaces, approvedAll, [...(base.rows || []), ...(entry?.rows || [])]);
    if (!ctxAs) { e('not a curriculum an intro triad may name'); continue; }
    // IT16 on the drafts, the approval set aside.
    const it16 = checkIntroStatements(cur, { statementsScope: entry.statementsScope, statements: list.map(({ status: _s, ...x }) => ({ ...x, approval: PROVISIONAL })) }, ctxOk);
    errors.push(...it16.map((x) => `IT drafts ${cur}: ${x}`));
    errors.push(...checkSurfaces(cur, entry?.surfaces, ctxOk).map((x) => `IT drafts ${cur}: ${x}`));
    const byRule = (errs, row) => Object.fromEntries([...IT_RULES, 'other'].map((k) => [k, errs.filter((x) => x.includes(`: ${row.id}:`) && ruleOfError(x) === k)]).filter(([k, v]) => k !== 'other' || v.length));
    report[cur] = (entry?.rows || []).map((row) => {
      const asDrafted = checkIntroRows(cur, [row], ctxAs);
      const approved = checkIntroRows(cur, [row], ctxOk);
      return { id: row.id, signs: row.signs, offeredOn: offeredPagesOf(row, ctxOk), posedOn: scopedPagesOf(row, ctxOk), recipe: Object.fromEntries(offeredPagesOf(row, ctxOk).map((p) => [p, achievableOn(row.signs, p, ctxOk).recipe])), asDrafted: byRule(asDrafted, row), approved: byRule(approved, row) };
    });
  }
  return { errors, report };
}

// The sheet's section for the drafts.
function renderDrafts(drafts, readFile) {
  const L = [];
  const { errors, report } = checkIntroDrafts(drafts, readFile);
  for (const [cur, entry] of Object.entries(drafts.curricula || {})) {
    L.push(`## Drafts: ${cur} (NOT APPROVED; from \`${DRAFTS_FILE}\`; never generated or posed)`);
    L.push('');
    L.push('| Id | Draft | Wording (DRAFT) | Truth | Surface | Reader | Hold |');
    L.push('|---|---|---|---|---|---|---|');
    for (const st of entry.statements || []) L.push(`| ${st.id} | ${st.draft} | ${st.text} | ${truthWord(st.trueInModel)} | ${st.surface} (${(entry.surfaces?.[st.id]?.shows || []).join(' + ')}) | ${st.reader?.kind} | ${(st.hold || []).length ? st.hold.map((h) => `${h.setting} ${h.values.join('/')}`).join(', ') : 'none'} |`);
    L.push('');
    for (const st of entry.statements || []) L.push(`- ${st.id} evidence: ${st.evidence}`);
    L.push('');
    for (const r of report[cur] || []) {
      L.push(`### ${r.id} (activity a2): ${r.signs.join(' / ')}. PROPOSED, NOT APPROVED`);
      L.push('');
      L.push(`Offered in full on: ${r.offeredOn.join(', ') || 'none'}; posable (IT5, IT13, IT14) with the drafts approved: ${r.posedOn.join(', ') || 'none'}.${Object.entries(r.recipe).map(([p, rc]) => ` ${p}'s one run: ${recipeText(rc)}.`).join('')}`);
      L.push('');
      L.push('As drafted, the check stops at IT2 for each unapproved draft sign, so that sign\'s IT3 to IT9 are read only in the right-hand column.');
      L.push('');
      L.push('| Rule | As drafted | With the drafts approved as written |');
      L.push('|---|---|---|');
      for (const k of IT_RULES) {
        const cell = (x) => (x[k] || []).length ? `fails: ${x[k].map((m) => m.replace(/^IT [^:]+: [^:]+: /, '')).join('; ').replace(/\|/g, '\\|')}` : 'passes';
        L.push(`| ${k} | ${cell(r.asDrafted)} | ${cell(r.approved)} |`);
      }
      L.push('');
    }
  }
  L.push(errors.length ? `Drafts check: FAILS\n\n${errors.map((x) => `- ${x}`).join('\n')}` : 'Drafts check: the drafts pass IT16 with the approval set aside, and their surfaces and ids pass.');
  L.push('');
  return L;
}

// ---- The owner's review sheet.

const truthWord = (v) => (v === true ? 'TRUE in the model' : v === false ? 'FALSE in the model' : `truth ${JSON.stringify(v)}`);
// Why one run settles a sign: its reveal's comparison, its seen-enough condition, its settings and how it is read.
export function workableOf(id, ctx) {
  const own = ctx.reveal.get(id);
  const rv = revealOf(id, ctx);
  if (!rv) return 'no G3 entry';
  const via = own && own.seeCounterpart ? `read through its counterpart ${own.seeCounterpart}'s entry; ` : '';
  const vary = (rv.vary || []).length ? `needs a setting change (${rv.vary.map((v) => v.setting).join(', ')})` : "no setting change from the page's defaults";
  const hold = (rv.hold || []).filter((h) => Array.isArray(h.values)).map((h) => `${h.setting} ${h.values.join('/')}`);
  return `${via}${rv.comparison}, minimumRuns ${rv.minimumRuns} ("${rv.minimumRunsReason}"); seen-enough condition ${rv.seenEnough ?? own?.seenEnough ?? 'none'}; ${vary}${hold.length ? `; ${rv.intro ? 'its own hold' : 'G3 holds'} ${hold.join(', ')}` : ''}`;
}

export function renderIntroSheet(doc, readFile = readRoot) {
  const readers = readerStatus(readFile);
  const L = [];
  L.push('# Intro triads: owner review sheet');
  L.push('');
  L.push(`Generated by \`node scripts/pedagogy-intro-triads.mjs\` from \`${INTRO_FILE}\` (plan 030, docs/plans/2026-12-10-030-intro-triads-investigation.md). Do not edit by hand.`);
  L.push('');
  L.push('Every row is PROPOSED, NOT APPROVED unless it says otherwise, and is posed only with intro on (`intro=1`; in the flood and Evolution Readiness defaults profiles since plan 030 EA, `intro=0` turns it off) and, while PROPOSED, `drafts=1`. A sign shows an approved statement in its approved words (its approved sign wording where it has one); this sheet quotes them, and the authored file holds ids only. No row writes a new word.');
  L.push('');
  for (const [cur, entry] of Object.entries(doc.curricula)) {
    const ctx = loadIntroContext(cur, readFile, readers, entry.surfaces ?? {}, entry.statements ?? [], entry.rows);
    L.push(`## ${cur}`);
    L.push('');
    if (!entry.rows.filter(live).length) L.push('No row may be posed (every row is withdrawn, or there is none).\n');
    const errs = checkIntroRows(cur, entry.rows, ctx);
    if ((entry.statements || []).length) {
      L.push(`### Intro-only statements (IT16; scope "${entry.statementsScope}": in no ordinary table, posed only through an intro row)`);
      L.push('');
      L.push('| Id | Draft | Wording (approved) | Truth | Surface | Reader | Hold | Learning points (for the owner to confirm) |');
      L.push('|---|---|---|---|---|---|---|---|');
      for (const s of entry.statements) L.push(`| ${s.id} | ${s.draft} | ${s.text} | ${truthWord(s.trueInModel)} | ${s.surface} (${(ctx.surfaces[s.id]?.shows || []).join(' + ')}) | ${s.reader.kind}${s.reader.fraction ? ` ${s.reader.fraction} of ${s.reader.mapAcres} acres` : ''}${s.reader.delayHours ? ` ${s.reader.delayHours} h` : ''}: ${s.reader.why.replace(/\|/g, '\\|')} | ${s.hold.length ? s.hold.map((h) => `${h.setting} ${h.values.join('/')}`).join(', ') : 'none'} | ${s.learningPoints.join(', ')}: ${s.learningPointFlag.replace(/\|/g, '\\|')} |`);
      L.push('');
      for (const s of entry.statements) L.push(`- ${s.id} evidence: ${s.evidence} Approval: ${s.approval.date}, ${s.approval.by}: ${s.approval.how}`);
      L.push('');
      const se = checkIntroStatements(cur, entry, ctx);
      L.push(se.length ? `Check: FAILS\n\n${se.map((x) => `- ${x}`).join('\n')}` : 'Check: IT16 passes.');
      L.push('');
    }
    for (const r of entry.rows.filter((x) => !live(x))) {
      L.push(`### ${r.id} (activity ${r.activity}) WITHDRAWN`);
      L.push('');
      L.push(`Signs: ${(r.signs || []).join(', ')}. Withdrawn ${r.withdrawn?.date} by ${r.withdrawn?.by}: ${r.withdrawn?.reason}`);
      L.push('');
      L.push(`Why it was proposed: ${r.why}`);
      L.push('');
    }
    for (const r of entry.rows.filter(live)) {
      const pages = pagesOf(r, ctx);
      const posed = scopedPagesOf(r, ctx);
      L.push(`### ${r.id} (activity ${r.activity}; posed on ${posed.join(', ') || 'no page'}) ${r.status === 'APPROVED' ? 'APPROVED' : r.status === 'CANDIDATE' ? 'CANDIDATE (posable with intro=1), NOT APPROVED' : 'PROPOSED, NOT APPROVED'}`);
      L.push('');
      L.push(`Offered in full on: ${offeredPagesOf(r, ctx).join(', ') || 'none'}. Achievable (IT13) on: ${pages.join(', ') || 'none'}.`);
      L.push('');
      for (const p of offeredPagesOf(r, ctx)) {
        const a = achievableOn(r.signs, p, ctx);
        L.push(`- ${p}: ${a.ok ? `the one run: ${recipeText(a.recipe)}` : `not achievable: ${a.reasons.join('; ')}`}.`);
      }
      L.push('');
      L.push('| Sign | Statement | Reads on the sign | Truth (G1) | Reader | Surface (IT13) | Why one run settles it |');
      L.push('|---|---|---|---|---|---|---|');
      for (const [i, id] of r.signs.entries()) {
        const g1 = isIntroStatement(id, ctx) ? { trueInModel: truthOf(id, ctx) } : ctx.claims.get(id);
        const text = signText(id, ctx) ?? '(not in the table)';
        const sw = ctx.signWordings.has(id) ? ' (its approved sign wording)' : '';
        const fit = ctx.table.has(id) ? signFitOf(id, ctx) : 'unmeasured';
        const reader = isIntroStatement(id, ctx) ? `intro reader ${ctx.introStatements.get(id).reader.kind}` : statusOf(readers, ctx.info.reader, id);
        const cond = r.introConditions?.[id] ? `; INTRO-ONLY CONDITION (IT15): hold ${JSON.stringify(r.introConditions[id].hold)} in place of G3's, for the intro checks, selection and sequence only.` : '';
        L.push(`| ${i + 1} | ${id}${isIntroStatement(id, ctx) ? ' (intro-only)' : ''} | ${text.replace(/\|/g, '\\|')}${sw} | ${truthWord(g1?.trueInModel)} | ${reader}; sign ${fit} | ${ctx.surfaces[id]?.shows?.join(' + ') ?? 'none named'} | ${workableOf(id, ctx).replace(/\|/g, '\\|')}${cond} |`);
      }
      L.push('');
      L.push(`Why: ${r.why}`);
      L.push('');
      if (r.candidate) { L.push(`Candidate: ${r.candidate.date}, ${r.candidate.by}: ${r.candidate.how}`); L.push(''); }
      if (r.flag) { L.push(`Flag: ${r.flag}`); L.push(''); }
      for (const [id, m] of Object.entries(r.mechanism || {})) L.push(`- Mechanism ${id}: ${m.rule}${m.rule === 'shown' ? ` by ${m.shownBy}'s read "${m.read}"` : ` by ${m.refutedBy}: ${m.run}`}.`);
      if (Object.keys(r.mechanism || {}).length) L.push('');
      for (const [id, c] of Object.entries(r.introConditions || {})) L.push(`- Intro-only condition ${id} (IT15): hold ${JSON.stringify(c.hold)}. ${c.ruling}`);
      if (Object.keys(r.introConditions || {}).length) L.push('');
      const mine = errs.filter((x) => x.includes(`: ${r.id}:`));
      L.push(mine.length ? `Check: FAILS\n\n${mine.map((x) => `- ${x}`).join('\n')}` : 'Check: IT1 to IT15 pass.');
      L.push('');
    }
  }
  // Plan 030 WR2: the drafts, after every curriculum (so the curricula's own sections are unchanged).
  const drafts = readDraftsFile(readFile);
  if (drafts) L.push(...renderDrafts(drafts, readFile));
  return `${L.join('\n').trimEnd()}\n`;
}

export function readIntroFile(readFile = readRoot) {
  return JSON.parse(readFile(INTRO_FILE));
}

// What scripts/pedagogy-check.mjs runs: the rows' check, and the owner sheet is what the script writes.
export function checkIntroCommitted(readFile = readRoot) {
  const doc = readIntroFile(readFile);
  const errs = checkIntroTriads(doc, readFile);
  // Plan 030 WR2: the drafts' own check (not the rule report: a draft row may fail rules; that is what the sheet shows).
  errs.push(...checkIntroDrafts(readDraftsFile(readFile), readFile, doc).errors);
  let current = null;
  try { current = readFile(INTRO_SHEET); } catch { current = null; }
  if (current !== renderIntroSheet(doc, readFile)) errs.push(`IT: ${INTRO_SHEET} is not what the script writes; run node scripts/pedagogy-intro-triads.mjs`);
  return errs;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const doc = readIntroFile();
  if (process.argv.includes('--check')) {
    const errs = checkIntroCommitted();
    for (const x of errs) console.error(x);
    if (errs.length) process.exit(1);
    console.log('pedagogy-intro-triads: check ok');
  } else {
    const errs = checkIntroTriads(doc);
    const sheet = renderIntroSheet(doc);
    for (const x of errs) console.error(x);
    mkdirSync(path.dirname(path.join(ROOT, INTRO_SHEET)), { recursive: true });
    writeFileSync(path.join(ROOT, INTRO_SHEET), sheet);
    console.log(`pedagogy-intro-triads: wrote ${INTRO_SHEET}${errs.length ? ` (${errs.length} error(s))` : ''}`);
    if (errs.length) process.exit(1);
  }
}
