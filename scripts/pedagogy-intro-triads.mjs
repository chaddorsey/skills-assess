#!/usr/bin/env node
// Plan 029, unit U3 (docs/plans/2026-12-10-029-intro-triads-investigation.md B1, B2): the INTRO TRIADS, a class of their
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
//   IT4  one run: the reveal is `within-run` with minimumRuns 1, or (wildfire only) `zones-or-runs` with minimumRuns <= 3;
//   IT5  offered in full: the row's PAGES (the activity's pages, in the curriculum's page order, on which every sign's
//        reveal lists `offers: "all"`) are not empty, and include the activity's ANCHOR page (B3: the first page of the
//        activity on which at least one row of the activity passes IT5) -- a row that cannot be posed there never is;
//   IT6  a computable reader for every sign (scripts/pedagogy/reader-status.mjs, unit U2);
//   IT7  the mechanism rule, as above;
//   IT8  no first person on the sign (the sign reads its approved sign wording where it has one, else the table's words);
//   IT9  short: at most EVO_SIGN_BAR.maxWords (25) words on the sign (applied to every family). B1 also names the
//        sign-length snapshot's "too long"; the snapshot (apps/activity/src/features/sign-length.statements.json)
//        records no fit per statement, only the measured text, so there is nothing to read as "too long" and the
//        sheet reports "measured"/"unmeasured" instead (recorded in docs/completion/029-U1-U8.md);
//   IT10 not all three false (the owner's answer to B9 Q1, 2026-12-10: three true allowed, all-false not);
//   IT11 at most one sign whose reveal has a non-empty `vary` (needs a setting change from the page's defaults);
//   IT12 at least one TRUE sign whose reveal has an empty `vary` (the owner's addendum: "at least one statement that can
//        be supported by the run they have already saved"). B7 U3 lists IT1-IT11; B1 defines IT12 as a composition rule
//        too, and it is checkable, so it is checked (recorded as a choice in the completion note).
// And the file's own rules: ids I<prefix>-<n> unique per file, the activity an `a<n>` of the curriculum, status
// PROPOSED or APPROVED (APPROVED needs approval {date, by, how}), a `why`, no "words"/"text" field, no approved wording
// copied in.
//
// Inputs read (never written): the authored file, the statement tables and approved stores (through
// pedagogy-triads.mjs loadContext), G1's claims, G3's reveal, the sign wordings (contracts sign-wordings.ts), the page
// order (the curriculum's index.ts), the reader status (U2). Output bytes depend on the inputs only.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { constBody, arrayStrings } from './pedagogy/ts-tables.mjs';
import { loadContext, firstPersonIn, EVO_SIGN_BAR, signFitOf } from './pedagogy-triads.mjs';
import { readerStatus, statusOf } from './pedagogy/reader-status.mjs';

export const INTRO_FILE = 'docs/pedagogy/store/authored/intro-triads.json';
export const INTRO_SHEET = 'docs/pedagogy/review/intro-triads.md';
export const MECHANISM_RULES = ['refutable', 'shown'];
export const STATUSES = ['PROPOSED', 'APPROVED'];

// The curricula an intro row may name: its simulation (statement table, G1, G3), its id prefix, the reader table's
// simulation, where its page order and sign wordings are written. Evo, the Lab and Connected Bio join at plan 029 U9.
export const INTRO_CURRICULA = {
  'geo-flood-678': {
    sim: 'flooding-model', prefix: 'F', reader: 'flooding-model',
    pageOrder: ['apps/activity/src/curricula/geo-flood-678/index.ts', 'FLOOD_PAGE_ORDER'],
    signWordings: ['packages/contracts/src/statements/sign-wordings.ts', 'FLOOD_SIGN_WORDINGS'],
  },
  'wildfire-830': {
    sim: 'wildfire-model', prefix: 'W', reader: 'wildfire-model',
    pageOrder: ['apps/activity/src/curricula/wildfire-830/index.ts', 'WILDFIRE_PAGE_ORDER'],
    signWordings: ['packages/contracts/src/statements/sign-wordings.ts', 'WILDFIRE_SIGN_WORDINGS'],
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

// The context of one curriculum (cached per readFile).
export function loadIntroContext(curriculum, readFile = readRoot, readers = readerStatus(readFile)) {
  const c = INTRO_CURRICULA[curriculum];
  if (!c) return null;
  const base = loadContext(c.sim, readFile);
  const order = arrayStrings(constBody(readFile(c.pageOrder[0]), c.pageOrder[1]));
  if (!order.length) throw new Error(`intro triads: ${c.pageOrder[1]} not found in ${c.pageOrder[0]}`);
  return { ...base, curriculum, info: c, pageOrder: order, signWordings: signWordingsOf(readFile, c.signWordings), readers };
}

// A sign's reveal: its own G3 entry, or its counterpart's.
export function revealOf(id, ctx) {
  let r = ctx.reveal.get(id);
  if (r && r.seeCounterpart) r = ctx.reveal.get(r.seeCounterpart);
  return r ?? null;
}
export const signText = (id, ctx) => ctx.signWordings.get(id) ?? ctx.table.get(id)?.words ?? null;
const offersAll = (r, page) => !!r && (r.availableOn || []).some((a) => a.page === page && a.offers === 'all');

// The activity's pages on which every sign is offered in full (IT5), in page order.
export function pagesOf(row, ctx) {
  return ctx.pageOrder.filter((p) => activityOf(p) === row.activity && row.signs.every((s) => offersAll(revealOf(s, ctx), p)));
}
// B3's anchor page of an activity: the first page in page order on which any of `rows` passes IT5.
export function anchorPageOf(activity, rows, ctx) {
  const pages = new Set(rows.filter((r) => r.activity === activity && Array.isArray(r.signs)).flatMap((r) => pagesOf(r, ctx)));
  return ctx.pageOrder.find((p) => pages.has(p)) ?? null;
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
    if (!STATUSES.includes(r.status)) re(`status "${r.status}" is not PROPOSED or APPROVED`);
    if (r.status === 'APPROVED') {
      const a = r.approval || {};
      if (!/^\d{4}-\d{2}-\d{2}$/.test(a.date || '') || !a.by || !a.how) re('is APPROVED, so it needs approval: { date, by, how }');
    } else if (r.approval !== undefined) re('is not APPROVED, so it carries no approval');
    if (typeof r.why !== 'string' || !r.why.trim()) re('has no why');
    if (!ctx.pageOrder.some((p) => activityOf(p) === r.activity)) re(`activity "${r.activity}" has no page in the curriculum's page order`);
    const signs = Array.isArray(r.signs) ? r.signs : [];
    // IT1.
    if (signs.length !== 3) { re(`IT1: has ${signs.length} signs, want 3`); continue; }
    if (new Set(signs).size !== 3) re('IT1: the same statement is on two signs');
    const truth = new Map();
    for (const [i, id] of signs.entries()) {
      const se = (m) => re(`sign ${i + 1} (${id}): ${m}`);
      // IT2.
      if (/^(PROP|GAP)-/.test(id) || !ctx.table.has(id) || !ctx.approved.has(id)) { se(`IT2: not an approved statement of the ${ctx.info.sim} table`); continue; }
      // IT3.
      const g1 = ctx.claims.get(id);
      if (!g1) se(ctx.about.has(id) ? 'IT3: an "about" statement in G1, not a claim' : 'IT3: no G1 claim record');
      else if (g1.trueInModel !== true && g1.trueInModel !== false) se(`IT3: G1 truth is ${JSON.stringify(g1.trueInModel)}, want true or false`);
      else truth.set(id, g1.trueInModel);
      // IT4.
      const rv = revealOf(id, ctx);
      if (!rv || rv.cannotShow) se('IT4: no G3 reveal entry a run can show');
      else {
        const one = (rv.comparison === 'within-run' && rv.minimumRuns === 1) || (ctx.info.sim === 'wildfire-model' && rv.comparison === 'zones-or-runs' && rv.minimumRuns <= 3);
        if (!one) se(`IT4: not one run (comparison ${rv.comparison}, minimumRuns ${rv.minimumRuns})`);
      }
      // IT6.
      if (statusOf(ctx.readers, ctx.info.reader, id) !== 'computable') se(`IT6: no computable reader (${statusOf(ctx.readers, ctx.info.reader, id)})`);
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
    // IT5.
    const pages = pagesOf(r, ctx);
    if (pages.length === 0) re(`IT5: no page of activity ${r.activity} offers every sign in full`);
    else {
      const anchor = anchorPageOf(r.activity, rows, ctx);
      if (!pages.includes(anchor)) re(`IT5: not offered in full on ${anchor}, activity ${r.activity}'s first model page (offered on ${pages.join(', ')})`);
    }
    // IT10, IT11, IT12 (over the signs whose truth is known).
    if (truth.size === 3 && [...truth.values()].every((v) => v === false)) re('IT10: all three statements are false in the model');
    const varies = signs.filter((s) => (revealOf(s, ctx)?.vary || []).length > 0);
    if (varies.length > 1) re(`IT11: ${varies.length} signs need a setting change (${varies.join(', ')}), at most 1`);
    if (truth.size === 3 && !signs.some((s) => truth.get(s) === true && (revealOf(s, ctx)?.vary || []).length === 0)) re('IT12: no true sign a run with the page\'s default settings can support');
  }
  return errs;
}

// The whole file: every curriculum's rows.
export function checkIntroTriads(doc, readFile = readRoot) {
  const errs = [];
  const readers = readerStatus(readFile);
  if (!doc || typeof doc !== 'object' || !doc.curricula || typeof doc.curricula !== 'object') return ['IT: the file has no curricula object'];
  for (const [cur, entry] of Object.entries(doc.curricula)) {
    const ctx = loadIntroContext(cur, readFile, readers);
    if (!Array.isArray(entry?.rows)) { errs.push(`IT ${cur}: rows must be a list`); continue; }
    errs.push(...checkIntroRows(cur, entry.rows, ctx));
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
    const ctx = loadIntroContext(cur, readFile, readers);
    for (const r of entry.rows) out.push({ id: r.id, curriculum: cur, activity: r.activity, signs: [...r.signs], status: r.status, pages: pagesOf(r, ctx), truths: r.signs.map((x) => ctx.claims.get(x).trueInModel === true) });
  }
  return out;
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
  return `${via}${rv.comparison}, minimumRuns ${rv.minimumRuns} ("${rv.minimumRunsReason}"); seen-enough condition ${rv.seenEnough ?? own?.seenEnough ?? 'none'}; ${vary}${hold.length ? `; G3 holds ${hold.join(', ')}` : ''}`;
}

export function renderIntroSheet(doc, readFile = readRoot) {
  const readers = readerStatus(readFile);
  const L = [];
  L.push('# Intro triads: owner review sheet');
  L.push('');
  L.push(`Generated by \`node scripts/pedagogy-intro-triads.mjs\` from \`${INTRO_FILE}\` (plan 029, docs/plans/2026-12-10-029-intro-triads-investigation.md). Do not edit by hand.`);
  L.push('');
  L.push('Every row is PROPOSED, NOT APPROVED unless it says otherwise, and is posed only with `intro=1` (in no defaults profile) and, while PROPOSED, `drafts=1`. A sign shows an approved statement in its approved words (its approved sign wording where it has one); this sheet quotes them, and the authored file holds ids only. No row writes a new word.');
  L.push('');
  for (const [cur, entry] of Object.entries(doc.curricula)) {
    const ctx = loadIntroContext(cur, readFile, readers);
    L.push(`## ${cur}`);
    L.push('');
    if (!entry.rows.length) { L.push('No rows.'); L.push(''); continue; }
    const errs = checkIntroRows(cur, entry.rows, ctx);
    for (const r of entry.rows) {
      const pages = pagesOf(r, ctx);
      const anchor = anchorPageOf(r.activity, entry.rows, ctx);
      L.push(`### ${r.id} (activity ${r.activity}; posed on ${anchor ?? 'no page'}) ${r.status === 'APPROVED' ? 'APPROVED' : 'PROPOSED, NOT APPROVED'}`);
      L.push('');
      L.push(`Offered in full on: ${pages.join(', ') || 'none'}.`);
      L.push('');
      L.push('| Sign | Statement | Reads on the sign | Truth (G1) | Reader | Why one run settles it |');
      L.push('|---|---|---|---|---|---|');
      for (const [i, id] of r.signs.entries()) {
        const g1 = ctx.claims.get(id);
        const text = signText(id, ctx) ?? '(not in the table)';
        const sw = ctx.signWordings.has(id) ? ' (its approved sign wording)' : '';
        const fit = ctx.table.has(id) ? signFitOf(id, ctx) : '';
        L.push(`| ${i + 1} | ${id} | ${text.replace(/\|/g, '\\|')}${sw} | ${truthWord(g1?.trueInModel)} | ${statusOf(readers, ctx.info.reader, id)}; sign ${fit} | ${workableOf(id, ctx).replace(/\|/g, '\\|')} |`);
      }
      L.push('');
      L.push(`Why: ${r.why}`);
      L.push('');
      if (r.flag) { L.push(`Flag: ${r.flag}`); L.push(''); }
      for (const [id, m] of Object.entries(r.mechanism || {})) L.push(`- Mechanism ${id}: ${m.rule}${m.rule === 'shown' ? ` by ${m.shownBy}'s read "${m.read}"` : ` by ${m.refutedBy}: ${m.run}`}.`);
      if (Object.keys(r.mechanism || {}).length) L.push('');
      const mine = errs.filter((x) => x.includes(`: ${r.id}:`));
      L.push(mine.length ? `Check: FAILS\n\n${mine.map((x) => `- ${x}`).join('\n')}` : 'Check: IT1 to IT12 pass.');
      L.push('');
    }
  }
  return `${L.join('\n').trimEnd()}\n`;
}

export function readIntroFile(readFile = readRoot) {
  return JSON.parse(readFile(INTRO_FILE));
}

// What scripts/pedagogy-check.mjs runs: the rows' check, and the owner sheet is what the script writes.
export function checkIntroCommitted(readFile = readRoot) {
  const doc = readIntroFile(readFile);
  const errs = checkIntroTriads(doc, readFile);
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
