#!/usr/bin/env node
// Plan 012, unit G13: the bank of family dispute triads for wildfire and flood
// (authored data in docs/pedagogy/store/authored/triads-wildfire.json and
// triads-flood.json), its check, and the owner's review sheet for each.
//   node scripts/pedagogy-triads.mjs            check, then write docs/pedagogy/review/triads-wildfire.md and triads-flood.md,
//                                                and docs/pedagogy/review/triad-experience-mapping.md
//   node scripts/pedagogy-triads.mjs --check    print the check's errors and exit 1 if any
//
// A triad is three statements, one per sibling, that a family dispute could put up
// at a claim, built so that picking any one and bolstering or refuting it with runs
// leads back to the triad's target claim. The bank is data for the owner's review:
// nothing on the page reads it, and no rule chooses a triad.
//
// Wording: an approved statement is referenced by its id and its words are read
// from the generated table (packages/contracts/src/statements/<sim>.ts) when the
// sheet is rendered; the authored file never holds approved wording (the check
// fails if any table wording appears in it as a string). A proposed statement is
// drafted in the file's `proposals`, marked PROPOSED, NOT APPROVED, and shown to
// no student.
//
// Inputs read (never written): the statement table, the approved-statements store
// (approve or edit decisions), G1's claim records (docs/pedagogy/store/authored/
// claims-<sim>.json: truth in the model, systems entries, learning points), the
// page ids (wildfire: WildfirePageId in packages/contracts/src/sims/wildfire-page-table.ts;
// flood: FLOOD_PAGE_IDS in packages/contracts/src/sims/flooding-model.ts), the
// settings (wildfire: FRAME_VARIABLES in packages/contracts/src/engine.ts and
// WILDFIRE_EXTRA_TARGETS in wildfire-page-table.ts; flood: FLOOD_SETTINGS in
// apps/activity/src/sims/flooding-model/reporting/dimensions.ts, a re-export since plan
// 011 F2, followed to its literal by exportedConstBody) and the sign-length
// snapshot (apps/activity/src/features/sign-length.statements.json: the statements
// plan 008 amendment 17 measured in the stagger layout). Output bytes depend on the
// inputs only.
//
// Plan 012 G13b (2026-12-03), after the owner's marks on the bank:
// - Sign wording. Every position says what its sibling's sign reads (`signWords`):
//   { source: "table" } (the approved wording, by reference), { source: "proposal" } (the
//   proposal's words) or { source: "signWording", id } (an entry of the file's
//   `signWordings`). No sign reads in the first person (I, me, my, we, our, us as whole
//   words): "the student is refuting the family member but taking on the claim" (the
//   owner). A statement or proposal written in the first person must use a sign wording.
//   Sign wordings are drafts (PROPOSED, NOT APPROVED, shown to no student); the statement
//   card keeps the approved wording.
// - The mechanism rule. A sign whose statement names a mechanism (G1 claimKind
//   "mechanism", or a proposal with namesMechanism: true) must say how a run settles it
//   (`mechanism`): { rule: "refutable", refutedBy, run } when it is false in the model and
//   the named G3 comparison refutes it (refutedBy is the sign's reveal); { rule: "shown",
//   shownBy, read } when it is true and a G3 read shows the mechanism itself (read is one of
//   that entry's read texts). A mechanism unknown in the model, or true and shown by no
//   run, is never on a sign. (G13b's first pass had a third rule, "awaiting-owner", for the one triad the
//   owner kept before the rule; the owner's answers of 2026-12-03 reworked that triad and the rule is gone.)
// - Owner's answers of 2026-12-03 ("Approve 1-15; A) yes; B) retire TR-W-19; C) rework; D) keep"): a
//   proposal or sign wording the owner approved says so (approved: true, approval, status APPROVED ... NOT IN
//   ANY TABLE) and is still shown to no student; a retired triad (retired: { date, by, how, why }) stays in
//   the file, is checked, but is left out of every count, of "claims served", of the alternatives and of the
//   proposals' use, and is listed at the end of the sheet.
// - Proposals the owner approved carry approved: true and an approval record; their status
//   says APPROVED and NOT IN ANY TABLE, and they are still shown to no student.
//
// Plan 012 G10b (2026-12-03): the experience mapping. The triads' experience names (`experiences`, used in
// `fits.holds.experiences` and `fits.notYet.experiences`) are not unit G4's experience ids. On the owner's answer
// "3) Create and I'll review." each file carries `experienceMapping`: for every name, the G4 experience or skill
// ids it corresponds to (several mean any one of them) or `noCounterpart` with a reason. It is PROPOSED data:
// `status` "proposed" until the owner approves it (then "approved", with an approval record). Checked here (every
// name used has an entry, every target id is an experience or skill of dependencies-<sim>.json) and rendered for
// the owner as docs/pedagogy/review/triad-experience-mapping.md. Plan 012 R1: the owner approved both mappings on
// 2026-12-04 (placed-levees changed by ruling 9 to EXP-F-ran-with-levee); each row now carries `owner`, the owner's
// answer verbatim, and may carry a `note`. Once approved, scripts/pedagogy-claims-paths-table.mjs copies the mapping
// into the contracts table and the menu (apps/activity/src/claims/menu.ts) evaluates the names against G7's facts
// (pinned by scripts/pedagogy-claims-paths-table.test.mjs and apps/activity/src/claims/menu.test.ts).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT } from './pedagogy/lib.mjs';
import { constBody, arrayStrings, exportedConstBody } from './pedagogy/ts-tables.mjs';
import { evoOwnerMarked } from './pedagogy-scaffold-wording.mjs'; // Plan 028 AP: the owner's mark (evo guards)

export const SIMS = {
  'wildfire-model': {
    short: 'wildfire', name: 'Wildfire', prefix: 'W',
    triads: 'docs/pedagogy/store/authored/triads-wildfire.json',
    claims: 'docs/pedagogy/store/authored/claims-wildfire.json',
    approved: 'docs/pedagogy/store/approved-statements.json',
    table: 'packages/contracts/src/statements/wildfire.ts',
    sheet: 'docs/pedagogy/review/triads-wildfire.md',
    reveal: 'docs/pedagogy/store/authored/reveal-wildfire.json',
    deps: 'docs/pedagogy/store/authored/dependencies-wildfire.json',
  },
  'flooding-model': {
    short: 'flood', name: 'Flood', prefix: 'F',
    triads: 'docs/pedagogy/store/authored/triads-flood.json',
    claims: 'docs/pedagogy/store/authored/claims-flood.json',
    approved: 'docs/pedagogy/store/approved-statements-flood.json',
    table: 'packages/contracts/src/statements/flood.ts',
    sheet: 'docs/pedagogy/review/triads-flood.md',
    reveal: 'docs/pedagogy/store/authored/reveal-flood.json',
    deps: 'docs/pedagogy/store/authored/dependencies-flood.json',
  },
};
export const SIGN_SNAPSHOT = 'apps/activity/src/features/sign-length.statements.json';
export const MAPPING_SHEET = 'docs/pedagogy/review/triad-experience-mapping.md';
export const MAPPING_STATUSES = ['proposed', 'approved'];
export const FORBIDDEN = ['correct', 'incorrect', 'wrong', 'failed', 'mistake', 'properly'];
export const KINDS = ['rival-pair-plus-third', 'two-rivals', 'three-conditions', 'interaction', 'whole-and-parts', 'fair-test', 'opinion', 'cannot-be-tested-here'];
export const STANCES = ['target', 'against', 'beside', 'untestable'];
export const TRUTHS = [true, false, 'unknown', 'not-a-claim', 'not-testable'];
export const ENDS = { target: 'confirms-target', beside: 'confirms-target', against: 'refutes-rival', untestable: 'cannot-be-tested' };
export const SYSTEMS = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'];
export const SIGN_FIT = { measured: 'measured: fits stagger', unmeasured: 'unmeasured', proposed: 'proposed: unmeasured' };
export const SIGN_SOURCES = ['table', 'proposal', 'signWording'];
export const MECHANISM_RULES = ['refutable', 'shown'];
// First person on a sign: I, me, my, we, our, us as whole words ("I" only as a capital; the others in any case).
export const firstPersonIn = (t) => [...new Set([...String(t).matchAll(/\b(I|[Mm][Ee]|[Mm][Yy]|[Ww][Ee]|[Oo][Uu][Rr]|[Uu][Ss])\b/g)].map((m) => m[1]))];

const readRoot = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const strip = (t) => t.replace(/\/\/[^\n]*/g, '');

// The generated statement table, as rows with their responses.
export function tableRows(text) {
  const rows = new Map();
  const re = /\{\s*id: "([^"]+)",\s*words: ("(?:[^"\\]|\\.)*"),\s*nodeId: "([^"]+)",\s*nodeKind: "([^"]+)",\s*pages: \[([^\]]*)\],\s*responses: \[([^\]]*)\]/g;
  for (const m of text.matchAll(re)) {
    rows.set(m[1], {
      id: m[1], words: JSON.parse(m[2]), nodeId: m[3], nodeKind: m[4],
      pages: [...m[5].matchAll(/"([^"]+)"/g)].map((x) => x[1]),
      responses: [...m[6].matchAll(/"([^"]+)"/g)].map((x) => x[1]),
    });
  }
  return rows;
}

function unionStrings(text, name) {
  const m = new RegExp(`export type ${name}\\s*=([^;]+);`).exec(strip(text));
  return m ? [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]) : [];
}

export function loadContext(sim, readFile = readRoot) {
  const s = SIMS[sim];
  const json = (f) => JSON.parse(readFile(f));
  const approved = json(s.approved).rows
    .filter((r) => r.id.startsWith('ST-') && (r.decision === 'approve' || r.decision === 'edit'))
    .map((r) => r.id);
  let pages, settings;
  if (sim === 'wildfire-model') {
    const pt = readFile('packages/contracts/src/sims/wildfire-page-table.ts');
    pages = unionStrings(pt, 'WildfirePageId');
    settings = [...arrayStrings(constBody(readFile('packages/contracts/src/engine.ts'), 'FRAME_VARIABLES')),
      ...arrayStrings(constBody(pt, 'WILDFIRE_EXTRA_TARGETS'))];
  } else {
    pages = arrayStrings(constBody(readFile('packages/contracts/src/sims/flooding-model.ts'), 'FLOOD_PAGE_IDS'));
    settings = arrayStrings(exportedConstBody(readFile, 'apps/activity/src/sims/flooding-model/reporting/dimensions.ts', 'FLOOD_SETTINGS')?.body);
  }
  const claimsDoc = json(s.claims);
  const snapshot = json(SIGN_SNAPSHOT);
  const reveal = json(s.reveal);
  const deps = json(s.deps);
  return {
    reveal: new Map((reveal.entries || []).map((r) => [r.id, r])),
    // Unit G4's experience and skill vocabulary (plan 012 G10b: the targets of the experience mapping).
    g4: new Map([...(deps.experiences || []), ...(deps.skills || [])].map((x) => [x.id, { plain: x.plain, detectable: x.detectable }])),
    sim, approved: new Set(approved), table: tableRows(readFile(s.table)),
    claims: new Map((claimsDoc.claims || []).map((c) => [c.id, c])),
    about: new Map((claimsDoc.about || []).map((a) => [a.id, a])),
    pages, settings,
    signs: new Map((snapshot.statements || []).map((r) => [r.id, r.text])),
  };
}

// Derived per statement: has its exact wording been measured on a stagger sign?
export function signFitOf(id, ctx) {
  const row = ctx.table.get(id);
  return row && ctx.signs.get(id) === row.words ? SIGN_FIT.measured : SIGN_FIT.unmeasured;
}
export const lacksOf = (row) => ['agree', 'disagree'].filter((r) => !row.responses.includes(r));

const posKey = (p) => p.statement ?? p.proposal;
const sentences = (t) => (t.match(/[.!?](?=\s|$)/g) || []).length;
function strings(x, out = []) {
  if (typeof x === 'string') out.push(x);
  else if (Array.isArray(x)) for (const y of x) strings(y, out);
  else if (x && typeof x === 'object') for (const v of Object.values(x)) strings(v, out);
  return out;
}
export const forbiddenIn = (t) => FORBIDDEN.filter((w) => new RegExp(`\\b${w}\\b`, 'i').test(t));

// Every check of unit G13 on one simulation's authored file. Returns a list of errors.
export function checkTriads(doc, ctx) {
  const errs = [];
  // Plan 023, unit EC6 (was: `const S = SIMS[ctx.sim];`): a context may carry its own record (`info`), so Evolution
  // Readiness is checked by this same function without joining SIMS (the old G13 line iterates SIMS).
  const S = ctx.info ?? SIMS[ctx.sim];
  const e = (m) => errs.push(`G13 ${S.short}: ${m}`);
  if (doc.sim !== ctx.sim) e(`sim is "${doc.sim}", want "${ctx.sim}"`);
  const triads = doc.triads || [], proposals = doc.proposals || [], none = doc.noTriad || [];
  const experiences = doc.experiences || {};

  // Approved wording is never copied into the authored file.
  const all = strings(doc);
  for (const row of ctx.table.values()) if (all.some((s) => s.includes(row.words))) e(`the wording of ${row.id} is copied into the file; refer to it by id`);
  if (triads.some((t) => 'words' in t || (t.positions || []).some((p) => 'words' in p || 'text' in p))) e('a triad or sign holds a "words" or "text" field; approved wording is referenced, proposed wording lives in proposals');

  // Proposals.
  const props = new Map();
  for (const p of proposals) {
    if (props.has(p.id)) e(`proposal ${p.id} is listed twice`);
    props.set(p.id, p);
    if (!new RegExp(`^(PROP-${S.prefix}-[A-Z]\\d+|GAP-${S.prefix}-\\d{2})$`).test(p.id || '')) e(`proposal id "${p.id}" is not PROP-${S.prefix}-<letter><n> or GAP-${S.prefix}-<nn>`);
    if (/^GAP-/.test(p.id || '') && !p.gapSource) e(`proposal ${p.id} is a G2 gap statement and must cite gapSource`);
    if (typeof p.words !== 'string' || !p.words.trim()) e(`proposal ${p.id} has no words`);
    if (p.shownToStudents !== false) e(`proposal ${p.id} must have shownToStudents: false`);
    if (p.approved === true) {
      const a = p.approval || {};
      if (!/^\d{4}-\d{2}-\d{2}$/.test(a.date || '') || !a.by || !a.how) e(`proposal ${p.id} is approved, so it needs approval: { date, by, how }`);
      if (!/^APPROVED/.test(p.status || '') || !/NOT IN ANY TABLE/.test(p.status || '')) e(`proposal ${p.id} is approved: its status must begin APPROVED and say NOT IN ANY TABLE`);
    } else if (p.approved !== false) e(`proposal ${p.id} must have approved: true or false`);
    else if (!/PROPOSED, NOT APPROVED/.test(p.status || '')) e(`proposal ${p.id} status must say PROPOSED, NOT APPROVED`);
    if (p.kind === 'claim' && typeof p.namesMechanism !== 'boolean') e(`proposal ${p.id} is a claim, so it must say namesMechanism: true or false`);
    const bad = forbiddenIn(p.words || '');
    if (bad.length) e(`proposal ${p.id} wording uses ${bad.join(', ')}`);
    if (!TRUTHS.includes(p.truth)) e(`proposal ${p.id} truth ${JSON.stringify(p.truth)} is not one of ${TRUTHS.join(', ')}`);
    if (!['opinion', 'claim'].includes(p.kind)) e(`proposal ${p.id} kind must be opinion or claim`);
    if (p.kind === 'opinion' && p.truth !== 'not-testable') e(`proposal ${p.id} is an opinion, so its truth must be not-testable`);
  }
  const used = new Set();

  // Sign wordings: drafts of how a statement or proposal reads on a sibling's sign.
  const sws = new Map(), swFor = new Map(), swUsed = new Set();
  for (const w of doc.signWordings || []) {
    const we = (m) => e(`sign wording ${w.id}: ${m}`);
    if (sws.has(w.id)) we('listed twice');
    sws.set(w.id, w);
    if (!new RegExp(`^SW-${S.prefix}-(\\d{3}|[A-Z]\\d+)$`).test(w.id || '')) we(`id is not SW-${S.prefix}-<nnn> or SW-${S.prefix}-<letter><n>`);
    if (!w.for || !(ctx.table.has(w.for) || props.has(w.for))) we(`for "${w.for}" is neither an approved ${S.short} statement nor a proposal`);
    if (swFor.has(w.for)) we(`${w.for} already has sign wording ${swFor.get(w.for)}`);
    swFor.set(w.for, w.id);
    if (typeof w.words !== 'string' || !w.words.trim()) we('has no words');
    const fp = firstPersonIn(w.words || '');
    if (fp.length) we(`words are in the first person (${fp.join(', ')})`);
    const bad = forbiddenIn(w.words || '');
    if (bad.length) we(`words use ${bad.join(', ')}`);
    const card = ctx.table.get(w.for)?.words ?? props.get(w.for)?.words;
    if (card && card === w.words) we('words equal the card wording; use source table or proposal instead');
    // Plan 012 G13d: a proposed sign wording is shown to no student; an approved one is shown by the sibling poser
    // (where a page uses it), so its shownToStudents is the data's to state truthfully, true or false.
    if (w.approved !== true && w.shownToStudents !== false) we('is not approved, so it must have shownToStudents: false');
    if (w.approved === true && typeof w.shownToStudents !== 'boolean') we('is approved: shownToStudents must be true or false');
    // forSiblingPoser: an approved sign wording no triad uses is allowed only when it says so (true, nothing else).
    if (w.forSiblingPoser !== undefined && w.forSiblingPoser !== true) we('forSiblingPoser must be true when present');
    if (w.forSiblingPoser === true && w.approved !== true) we('forSiblingPoser is only for an approved sign wording');
    if (w.approved === true) {
      const a = w.approval || {};
      if (!/^\d{4}-\d{2}-\d{2}$/.test(a.date || '') || !a.by || !a.how) we('is approved, so it needs approval: { date, by, how }');
      if (!/^APPROVED/.test(w.status || '') || !/NOT IN ANY TABLE/.test(w.status || '')) we('is approved: its status must begin APPROVED and say NOT IN ANY TABLE');
    } else if (w.approved !== false) we('must have approved: true or false');
    else if (!/PROPOSED, NOT APPROVED/.test(w.status || '')) we('status must say PROPOSED, NOT APPROVED');
    if (!w.why) we('has no why');
  }

  const ids = new Set();
  const byId = new Map(triads.map((t) => [t.id, t]));
  const served = new Map();
  for (const t of triads) {
    const te = (m) => e(`${t.id}: ${m}`);
    if (ids.has(t.id)) te('id listed twice');
    ids.add(t.id);
    if (!new RegExp(`^TR-${S.prefix}-\\d{2}$`).test(t.id || '')) te(`id is not TR-${S.prefix}-<nn>`);
    const retired = t.retired !== undefined;
    if (retired) {
      const r = t.retired || {};
      if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date || '') || !r.by || !r.how || !r.why) te('is retired, so it needs retired: { date, by, how, why }');
      if ((t.alternativeTo || []).length) te('a retired triad lists no alternatives');
    }
    if (!KINDS.includes(t.kind)) te(`kind "${t.kind}" is not one of ${KINDS.join(', ')}`);
    const ps = t.positions || [];
    if (ps.length !== 3) { te(`has ${ps.length} positions, want 3`); continue; }
    const keys = ps.map(posKey);
    if (new Set(keys).size !== 3) te('the same statement is on two signs');

    const truthOf = (p) => (p.statement && ctx.claims.has(p.statement) ? ctx.claims.get(p.statement).trueInModel : null);
    for (const [i, p] of ps.entries()) {
      const pe = (m) => te(`sign ${i + 1}: ${m}`);
      if (!!p.statement === !!p.proposal) { pe('needs exactly one of statement or proposal'); continue; }
      if (p.statement) {
        if (!ctx.table.has(p.statement) || !ctx.approved.has(p.statement)) pe(`${p.statement} is not in the approved ${S.short} table`);
        if (p.proposed) pe(`${p.statement} is approved, so proposed must be false`);
        const g1 = truthOf(p);
        if (g1 !== null && p.truth !== g1) pe(`${p.statement} truth ${JSON.stringify(p.truth)} differs from G1's record (${JSON.stringify(g1)})`);
        if (g1 === null && ctx.about.has(p.statement) && !['not-a-claim', 'not-testable'].includes(p.truth)) pe(`${p.statement} is an "about" statement in G1, so truth must be not-a-claim or not-testable`);
      } else {
        if (!retired) used.add(p.proposal);
        if (p.proposed !== true) pe(`${p.proposal} is a proposal, so proposed must be true`);
        if (!props.has(p.proposal)) pe(`proposal ${p.proposal} is not in proposals`);
        else if (p.truth !== props.get(p.proposal).truth) pe(`${p.proposal} truth differs from the proposal's`);
      }
      if (!STANCES.includes(p.stance)) pe(`stance "${p.stance}" is not one of ${STANCES.join(', ')}`);
      if (!TRUTHS.includes(p.truth)) pe(`truth ${JSON.stringify(p.truth)} is not one of ${TRUTHS.join(', ')}`);
      if (!p.role || typeof p.role !== 'string') pe('has no role');
      if (!p.leadsTo || typeof p.leadsTo !== 'string') pe('has no leadsTo');
      // Plan 012 R1 (2026-12-04): a leadsTo whose words the owner approved verbatim carries `leadsToApproval`
      // (date, by, how) and is kept as approved, whatever its length (TR-F-05's ST-F-026 note, ruling 3).
      else if (p.leadsToApproval !== undefined) {
        if (!(p.leadsToApproval.date && p.leadsToApproval.by && p.leadsToApproval.how)) pe('leadsToApproval has no date, by or how');
      } else if (sentences(p.leadsTo) > 2) pe(`leadsTo has ${sentences(p.leadsTo)} sentences, want one or two`);
      if (ENDS[p.stance] && p.endsAt !== ENDS[p.stance]) pe(`endsAt "${p.endsAt}" does not fit stance ${p.stance} (want ${ENDS[p.stance]})`);
      if (p.stance === 'against' && p.truth === true) pe('a position against the target is true in the model');
      if (p.stance === 'untestable' && p.truth !== 'not-testable') pe('an untestable position must have truth not-testable');
      if (p.stance !== 'untestable' && p.truth === 'not-testable') pe('truth not-testable needs stance untestable');
      if ((p.stance === 'target' || p.stance === 'beside') && p.truth === false) pe(`a ${p.stance} position is false in the model`);
      if (typeof p.established !== 'boolean') pe('established must be true or false');
      if (p.stance === 'untestable' && p.established !== false) pe('an untestable sign has no run result, so established must be false');
      if (!('reveal' in p)) pe('reveal must name the G3 entry its path uses, or be null');
      else if (p.reveal !== null && !ctx.reveal.has(p.reveal)) pe(`reveal ${p.reveal} is not an entry of ${S.reveal}`);
      else if (p.reveal && ctx.reveal.get(p.reveal).seeCounterpart) pe(`reveal ${p.reveal} only points at ${ctx.reveal.get(p.reveal).seeCounterpart}; name that entry`);

      // What the sign reads: never the first person.
      const key = posKey(p), sw = p.signWords || {};
      const card = p.statement ? ctx.table.get(p.statement)?.words : props.get(p.proposal)?.words;
      let signText = null;
      if (!SIGN_SOURCES.includes(sw.source)) pe(`signWords.source "${sw.source}" is not one of ${SIGN_SOURCES.join(', ')}`);
      else if (sw.source === 'table') { if (!p.statement) pe('signWords table needs an approved statement'); else signText = card; }
      else if (sw.source === 'proposal') { if (!p.proposal) pe('signWords proposal needs a proposal'); else signText = card; }
      else if (!sws.has(sw.id)) pe(`signWords names ${sw.id}, not a sign wording`);
      else if (sws.get(sw.id).for !== key) pe(`sign wording ${sw.id} is for ${sws.get(sw.id).for}, not ${key}`);
      else { if (!retired) swUsed.add(sw.id); signText = sws.get(sw.id).words; }
      if (signText !== null && firstPersonIn(signText).length) pe(`the sign reads in the first person (${firstPersonIn(signText).join(', ')}): ${key} needs a sign wording`);
      if (sw.source !== 'signWording' && swFor.has(key)) pe(`${key} has sign wording ${swFor.get(key)}, but this sign does not use it`);

      // The mechanism rule.
      const names = p.statement ? ctx.claims.get(p.statement)?.claimKind === 'mechanism' : props.get(p.proposal)?.namesMechanism === true;
      const m = p.mechanism;
      if (!names && m) pe(`${key} names no mechanism (G1 claim kind or namesMechanism), so it carries no mechanism record`);
      if (names) {
        if (!m || !MECHANISM_RULES.includes(m.rule)) pe(`${key} names a mechanism: the sign must say how a run settles it (mechanism.rule one of ${MECHANISM_RULES.join(', ')})`);
        else if (m.rule === 'refutable') {
          if (p.truth !== false) pe(`mechanism rule refutable needs a statement false in the model, not ${JSON.stringify(p.truth)}`);
          if (!m.refutedBy || m.refutedBy !== p.reveal) pe(`mechanism.refutedBy must name the sign's own G3 comparison (${p.reveal})`);
          if (!m.run || !String(m.run).trim()) pe('mechanism.run must say the run that refutes it');
        } else if (m.rule === 'shown') {
          if (p.truth !== true) pe(`mechanism rule shown needs a statement true in the model, not ${JSON.stringify(p.truth)}`);
          const r = ctx.reveal.get(m.shownBy);
          if (!r) pe(`mechanism.shownBy ${m.shownBy} is not a G3 entry`);
          else if (!(r.read || []).some((x) => x.what === m.read)) pe(`mechanism.read is not one of ${m.shownBy}'s reads in G3`);
        }
      }
    }

    // The target.
    const tgt = ps.filter((p) => p.stance === 'target');
    const without = typeof t.withoutTarget === 'string' && t.withoutTarget.trim();
    if (!without && tgt.length !== 1) te(`has ${tgt.length} target positions, want 1 (or 0 with a withoutTarget note)`);
    if (without && tgt.length !== 0) te('has a withoutTarget note but puts the target on a sign');
    const tkey = t.target?.statement ?? t.target?.proposal;
    if (!tkey) te('target names no statement or proposal');
    else if (tgt[0] && posKey(tgt[0]) !== tkey) te(`target ${tkey} is not the target position (${posKey(tgt[0])})`);
    if (t.target?.statement && !ctx.claims.has(t.target.statement)) te(`target ${t.target.statement} is not a claim record`);
    if (t.target?.proposal && !t.target.node) te('a proposed target must name the knowledge node it states');
    if (t.target?.proposal && !props.has(t.target.proposal)) te(`target ${t.target.proposal} is not in proposals`);
    const tTruth = tgt[0] ? tgt[0].truth : t.target?.statement ? ctx.claims.get(t.target.statement)?.trueInModel : props.get(t.target?.proposal)?.truth;
    if (!(tTruth === true || tTruth === 'unknown')) te(`the target must be true or unknown in the model, not ${JSON.stringify(tTruth)}`);
    const targetUnknown = tTruth === 'unknown';
    const hasUntestable = ps.some((p) => p.stance === 'untestable');
    const needsG15 = (t.needs || []).includes('G15');
    if (hasUntestable && !needsG15) te('a sign no run can settle needs the card\'s fourth answer: needs must include "G15"');
    if (!hasUntestable && needsG15) te('needs "G15" but no sign is untestable');
    for (const [i, p] of ps.entries()) {
      if (p.established && (p.truth === 'unknown' || (targetUnknown && p.endsAt === 'confirms-target'))) te(`sign ${i + 1}: established is true but G1 leaves this path's result unknown`);
    }

    // The disagree rule.
    const tv = ps.map((p) => p.truth);
    if (tv.every((v) => v === true) || tv.every((v) => v === false)) te(`all three statements are ${tv[0]} in the model: a dispute would have nothing to settle`);
    if (!ps.some((p) => p.stance === 'against' || p.stance === 'untestable')) te('no position pulls against the target (want an against or untestable position)');
    if (t.kind === 'opinion' && !ps.some((p) => p.stance === 'untestable')) te('an opinion triad needs an untestable position');
    if (t.kind !== 'opinion' && t.kind !== 'cannot-be-tested-here' && ps.some((p) => p.stance === 'untestable')) te(`a triad with an untestable position must be of kind opinion or cannot-be-tested-here`);
    if (t.kind === 'three-conditions' && !(typeof t.cannotAllHold === 'string' && t.cannotAllHold.trim())) te('a three-conditions triad must say why its members cannot all hold (cannotAllHold)');

    // Fits.
    const f = t.fits || {};
    for (const pg of f.pages || []) if (!ctx.pages.includes(pg)) te(`fits.pages names "${pg}", not a ${S.short} page (${ctx.pages.join(', ')})`);
    if (!(f.pages || []).length && !f.openExploration) te('fits names no page and no open exploration');
    for (const pg of f.pages || []) for (const p of ps) {
      const r = p.reveal && ctx.reveal.get(p.reveal);
      if (r && (r.availableOn || []).length && !r.availableOn.some((a) => a.page === pg && a.offers === 'all')) te(`fits.pages has ${pg}, but G3 does not list it as offering all of ${p.reveal}`);
    }
    const det = f.interest?.detectable || {}, rd = f.interest?.needsReader || {};
    for (const k of Object.keys(f.interest || {})) if (!['detectable', 'needsReader'].includes(k)) te(`fits.interest.${k}: interest is split into detectable and needsReader only`);
    for (const s of det.settingsVaried || []) if (!ctx.settings.includes(s)) te(`fits.interest.detectable.settingsVaried names "${s}", not a ${S.short} setting`);
    for (const id of [...(det.wonders || []), ...(f.holds?.statements || []), ...(f.notYet?.statements || [])]) if (!ctx.approved.has(id)) te(`fits names ${id}, not an approved ${S.short} statement`);
    if (rd.words && !Array.isArray(rd.words)) te('fits.interest.needsReader.words must be a list');
    for (const x of [...(f.holds?.experiences || []), ...(f.notYet?.experiences || [])]) if (!experiences[x]) te(`fits names experience "${x}", not in this file's experiences`);

    // Systems: only entries G1 records on the triad's approved claim statements.
    const g1ids = [...new Set([...ps.filter((p) => p.statement).map((p) => p.statement), ...(t.target?.statement ? [t.target.statement] : [])])];
    const g1sys = new Set(g1ids.filter((id) => ctx.claims.has(id)).flatMap((id) => ctx.claims.get(id).systems.map((s) => s.entry)));
    for (const s of t.systems || []) {
      if (!SYSTEMS.includes(s.entry)) te(`systems entry ${s.entry} is not S1..S6`);
      else if (!g1sys.has(s.entry)) te(`systems entry ${s.entry} is not in G1's records of this triad's statements`);
      if (!s.why) te(`systems entry ${s.entry} has no why`);
    }

    // Sign fit and responses, as the data has them.
    const want = Object.fromEntries(ps.map((p) => [posKey(p), p.statement ? signFitOf(p.statement, ctx) : SIGN_FIT.proposed]));
    if (JSON.stringify(t.signFit) !== JSON.stringify(want)) te(`signFit ${JSON.stringify(t.signFit)} differs from the sign-length data ${JSON.stringify(want)}`);
    const missing = ps.filter((p) => p.statement && ctx.table.has(p.statement) && lacksOf(ctx.table.get(p.statement)).length)
      .map((p) => ({ statement: p.statement, lacks: lacksOf(ctx.table.get(p.statement)) }));
    if (JSON.stringify(t.responses?.missing || []) !== JSON.stringify(missing)) te(`responses.missing differs from the table: ${JSON.stringify(missing)}`);
    if ((t.responses?.affected ?? null) !== missing.length > 0) te(`responses.affected must be ${missing.length > 0}`);

    // Alternatives: same target, both ways.
    for (const a of t.alternativeTo || []) {
      const o = byId.get(a.triad);
      if (!o) { te(`alternativeTo names ${a.triad}, not a triad`); continue; }
      if (o.retired !== undefined) { te(`alternativeTo names ${a.triad}, which is retired`); continue; }
      const ok = (o.target?.statement ?? o.target?.proposal) === tkey;
      if (!ok) te(`alternativeTo ${a.triad} has a different target`);
      if (!(o.alternativeTo || []).some((b) => b.triad === t.id)) te(`${a.triad} does not list ${t.id} back`);
      if (!a.differs) te(`alternativeTo ${a.triad} does not say what differs`);
    }

    // Serves: claim records this triad is an entry point for (the target or a sign).
    for (const id of retired ? [] : t.serves || []) {
      if (!ctx.claims.has(id)) te(`serves ${id}, not a claim record`);
      else if (!keys.includes(id) && id !== tkey) te(`serves ${id}, which is neither its target nor on a sign`);
      if (!served.has(id)) served.set(id, []);
      served.get(id).push(t.id);
    }
    const lp = t.target?.statement && ctx.claims.get(t.target.statement)?.learningPoint;
    if (lp && t.learningPoint !== lp) te(`learningPoint ${t.learningPoint} differs from G1's ${lp} for ${t.target.statement}`);
    if (!t.learningPoint) te('has no learningPoint');
    if (!(t.basis || []).length) te('has no basis');
  }

  for (const p of proposals) if (!used.has(p.id)) e(`proposal ${p.id} is on no triad`);
  // An approved sign wording may be on no sign only when it carries forSiblingPoser: true (it is for the sibling poser).
  for (const w of sws.values()) if (!swUsed.has(w.id) && !(w.approved === true && w.forSiblingPoser === true)) e(`sign wording ${w.id} is on no sign (an approved one may say forSiblingPoser: true)`);
  const noneIds = new Set();
  for (const n of none) {
    if (!ctx.claims.has(n.claim)) e(`noTriad names ${n.claim}, not a claim record`);
    if (!n.reason) e(`noTriad ${n.claim} gives no reason`);
    if (served.has(n.claim)) e(`${n.claim} is in noTriad but served by ${served.get(n.claim).join(', ')}`);
    noneIds.add(n.claim);
  }
  for (const id of ctx.claims.keys()) if (!served.has(id) && !noneIds.has(id)) e(`claim record ${id} has no triad and no stated reason`);
  errs.push(...checkExperienceMapping(doc, ctx).map((m) => `G13 ${S.short}: ${m}`));
  return errs;
}

// Plan 012 G10b: the triads' experience names against unit G4's ids (see the header). Returns errors.
export function checkExperienceMapping(doc, ctx) {
  const errs = [];
  const e = (m) => errs.push(`experienceMapping: ${m}`);
  const m = doc.experienceMapping;
  if (!m || typeof m !== 'object') return ['experienceMapping is missing'];
  if (!MAPPING_STATUSES.includes(m.status)) e(`status "${m.status}" is not one of ${MAPPING_STATUSES.join(', ')}`);
  if (m.status === 'approved' && !(m.approval?.date && m.approval?.by && m.approval?.how)) e('approved with no approval record (date, by, how)');
  if (m.status === 'proposed' && m.approval !== undefined) e('proposed but carries an approval record');
  if (!m.date) e('has no date');
  if (!m.asked) e('says nothing of what the owner asked');
  const declared = doc.experiences || {};
  const used = new Set((doc.triads || []).flatMap((t) => [...(t.fits?.holds?.experiences || []), ...(t.fits?.notYet?.experiences || [])]));
  const seen = new Set();
  for (const x of m.entries || []) {
    if (seen.has(x.name)) e(`${x.name} has two entries`);
    seen.add(x.name);
    if (!declared[x.name]) e(`${x.name} is not an experience name of this file`);
    const hasTargets = Array.isArray(x.targets);
    if (hasTargets === (x.noCounterpart !== undefined)) { e(`${x.name} must have exactly one of targets or noCounterpart`); continue; }
    if (hasTargets) {
      if (!x.targets.length) e(`${x.name} has an empty targets list`);
      for (const id of x.targets) if (!ctx.g4.has(id)) e(`${x.name} names ${id}, not an experience or skill of ${(ctx.info ?? SIMS[ctx.sim]).deps}`);
      if (new Set(x.targets).size !== x.targets.length) e(`${x.name} names a target twice`);
    } else if (typeof x.noCounterpart !== 'string' || !x.noCounterpart.trim()) e(`${x.name} has no counterpart and gives no reason`);
    if (!x.why || !String(x.why).trim()) e(`${x.name} gives no why`);
    // Plan 012 R1 (2026-12-04): once approved, each row carries the owner's answer for it, verbatim.
    if (m.status === 'approved' && !(['approve', 'change'].includes(x.owner?.answer) && typeof x.owner?.note === 'string')) e(`${x.name} is in an approved mapping with no owner answer (approve or change, and the note)`);
    if (x.note !== undefined && (typeof x.note !== 'string' || !x.note.trim())) e(`${x.name} has an empty note`);
  }
  for (const n of used) if (!seen.has(n)) e(`the experience name "${n}" is used in fits but has no entry`);
  for (const n of Object.keys(declared)) if (!seen.has(n)) e(`the experience name "${n}" is declared but has no entry`);
  return errs;
}

// The owner's review sheet of both files' experience mappings (plan 012 G10b).
export function renderMappingSheet(pairs) {
  const L = [];
  L.push('# Triad experience names against unit G4\'s experience ids, for review (plan 012, unit G10b)', '');
  L.push(`Generated by \`node scripts/pedagogy-triads.mjs\` from the \`experienceMapping\` of ${pairs.map(([doc, ctx]) => `\`${SIMS[ctx.sim].triads}\``).join(' and ')}, with G4's descriptions read from ${pairs.map(([, ctx]) => `\`${SIMS[ctx.sim].deps}\``).join(' and ')}. Do not edit by hand.`, '');
  const allApproved = pairs.every(([doc]) => doc.experienceMapping?.status === 'approved');
  L.push(`**What this is.** The family dispute triads (unit G13) say what a student should already hold, or not yet have met, in their own experience names (\`compared-two-runs\`, \`placed-levees\`, ...). Unit G7 reads unit G4's experience ids (\`EXP-F-changed-one-setting\`, ...) from the record. ${allApproved ? 'This sheet is the mapping of one onto the other' : 'Nothing maps one onto the other, so the transition menu (unit G10) lists the triads\' names as not evaluated. This sheet proposes the mapping'}: for each name, the G4 id or ids it corresponds to (several mean any one of them), or no counterpart with a reason.`, '');
  if (allApproved) {
    L.push('**Status.** APPROVED by the owner on 2026-12-04 (docs/pedagogy/review/answers-2026-12-04-mapping/responses.json; docs/completion/OWNER-RULINGS-2026-12-04.md, rulings 8 and 9). Every row was approved except `placed-levees`, which the owner marked change and then settled by ruling 9 ("Yes, require a completed run with a levee in place"): it now maps to `EXP-F-ran-with-levee`. The Owner column is the owner\'s answer for each row, verbatim. Wired in plan 012 R1 (docs/completion/012-R1-review-answers.md): `scripts/pedagogy-claims-paths-table.mjs` copies an approved mapping into `packages/contracts/src/claims/claim-paths.ts`, and the transition menu (`apps/activity/src/claims/menu.ts`), given G7\'s facts, sets each triad\'s names against them (`holdsExperiences`, `notYetExperiences`: observed when G7 shows any target, not observed when it can read every target and shows none). A name stays under `experiencesNotEvaluated` when the menu is given no facts, or when a target is one G7 cannot observe and none is observed.', '');
  } else {
    L.push('**Status.** PROPOSED, NOT APPROVED: no code reads this mapping. Until the owner approves it the menu keeps listing the names under `experiencesNotEvaluated` (a test pins that). On approval the files\' `status` becomes "approved" with the approval record, and a later unit wires it into the menu.', '');
    L.push('**How to answer.** In the Owner column keep `approve`, or write `change:` and what to change, for each row.', '');
  }
  for (const [doc, ctx] of pairs) {
    const m = doc.experienceMapping || {};
    const usedBy = new Map();
    for (const t of doc.triads || []) {
      if (t.retired) continue;
      for (const k of ['holds', 'notYet']) for (const n of t.fits?.[k]?.experiences || []) usedBy.set(n, [...(usedBy.get(n) || []), `${t.id} (${k === 'holds' ? 'already holds' : 'not yet'})`]);
    }
    L.push(`## ${SIMS[ctx.sim].name}`, '');
    L.push(`Status: ${m.status === 'approved' ? `APPROVED ${m.approval.date} by ${m.approval.by}` : 'PROPOSED, NOT APPROVED'}. Drafted ${m.date}. ${m.asked}`, '');
    L.push('| Triad name | Its words | Used by (active triads) | G4 id(s) | G4 description | G4: detectable | Why | Owner |', '|---|---|---|---|---|---|---|---|');
    for (const x of m.entries || []) {
      const words = (doc.experiences || {})[x.name]?.words ?? '';
      const by = (usedBy.get(x.name) || []).join(', ') || 'none';
      const ids = x.targets ? x.targets.map((id) => `\`${id}\``).join(' or ') : 'no counterpart';
      const plain = x.targets ? x.targets.map((id) => ctx.g4.get(id)?.plain ?? '?').join('; or ') : cell(x.noCounterpart);
      const det = x.targets ? x.targets.map((id) => ctx.g4.get(id)?.detectable ?? '?').join('; ') : '';
      const owner = x.owner ? `${x.owner.answer}${x.owner.note ? `: "${cell(x.owner.note)}"` : ''}` : 'approve \\| change:';
      const why = x.note ? `${cell(x.why)} **Note.** ${cell(x.note)}` : cell(x.why);
      L.push(`| \`${x.name}\` | ${cell(words)} | ${by} | ${ids} | ${cell(plain)} | ${det} | ${why} | ${owner} |`);
    }
    L.push('');
  }
  return L.join('\n');
}

// ------------------------------------------------------------------ the sheet

const q = (t) => `"${t}"`;
const truthWords = (v) => (v === true ? 'true in the model' : v === false ? 'false in the model' : v === 'unknown' ? 'unknown in the model' : v === 'not-a-claim' ? 'not a claim (an "about" statement)' : 'no run can settle it');
const cell = (t) => String(t).replace(/\|/g, '\\|').replace(/\n/g, ' ');

export function summarize(doc, ctx) {
  // Retired triads (the owner's answer of 2026-12-03) are left out of every count below; `retired` lists them.
  const retired = (doc.triads || []).filter((t) => t.retired);
  const triads = (doc.triads || []).filter((t) => !t.retired);
  const propOf = new Map((doc.proposals || []).map((p) => [p.id, p]));
  const swOf = new Map((doc.signWordings || []).map((w) => [w.id, w]));
  // The wording each active triad's signs use: a table statement, wording the owner approved that no table holds
  // (an approved proposal or sign wording), or anything still proposed.
  const stillProposed = (t) => t.positions.some((p) => (p.proposal && !propOf.get(p.proposal)?.approved) || (p.signWords?.source === 'signWording' && !swOf.get(p.signWords.id)?.approved));
  const usesApprovedNotInTable = (t) => !stillProposed(t) && t.positions.some((p) => p.proposal || p.signWords?.source === 'signWording');
  const usingProposed = triads.filter(stillProposed);
  const usingApprovedNotInTable = triads.filter(usesApprovedNotInTable);
  const allTable = triads.filter((t) => !stillProposed(t) && !usesApprovedNotInTable(t));
  const allApproved = triads.filter((t) => t.positions.every((p) => p.statement));
  const needing = triads.filter((t) => t.positions.some((p) => p.proposal));
  const per = new Map();
  for (const t of triads) for (const id of t.serves || []) per.set(id, [...(per.get(id) || []), t.id]);
  const byTarget = new Map();
  for (const t of triads) { const k = t.target.statement ?? t.target.proposal; byTarget.set(k, [...(byTarget.get(k) || []), t.id]); }
  const opinion = triads.filter((t) => t.positions.some((p) => p.stance === 'untestable'));
  const stmts = [...new Set(triads.flatMap((t) => t.positions.filter((p) => p.statement).map((p) => p.statement)))].sort();
  const unmeasured = stmts.filter((id) => signFitOf(id, ctx) !== SIGN_FIT.measured);
  const affected = triads.filter((t) => t.responses?.affected);
  const without = triads.filter((t) => t.withoutTarget);
  const g15 = triads.filter((t) => (t.needs || []).includes('G15'));
  const swSigns = triads.filter((t) => t.positions.some((p) => p.signWords?.source === 'signWording'));
  const mech = triads.filter((t) => t.positions.some((p) => p.mechanism));
  return { triads, allApproved, needing, per, byTarget, opinion, stmts, unmeasured, affected, without, g15, swSigns, mech, retired, usingProposed, usingApprovedNotInTable, allTable };
}

export function renderSheet(doc, ctx) {
  const S = ctx.info ?? SIMS[ctx.sim]; // Plan 023, unit EC6 (was: SIMS[ctx.sim])
  const words = (id) => ctx.table.get(id)?.words ?? '(not in the table)';
  const props = new Map((doc.proposals || []).map((p) => [p.id, p]));
  const sum = summarize(doc, ctx);
  const L = [];
  const label = (p) => (p.statement ? p.statement : `${p.proposal} (${props.get(p.proposal)?.approved ? 'APPROVED, NOT IN ANY TABLE' : 'PROPOSED, NOT APPROVED'})`);
  const sws = new Map((doc.signWordings || []).map((w) => [w.id, w]));
  const propState = (pr) => (pr?.approved ? `APPROVED ${pr.approval.date}, NOT IN ANY TABLE` : 'PROPOSED, NOT APPROVED');
  const cardText = (p) => (p.statement ? q(words(p.statement)) : `${propState(props.get(p.proposal))}: ${q(props.get(p.proposal)?.words ?? '?')}`);
  const signText = (p) => {
    const w = p.signWords?.source === 'signWording' ? sws.get(p.signWords.id) : null;
    return w ? `Card: ${cardText(p)} **On the sign (${w.id}, ${w.approved ? `APPROVED ${w.approval.date}, NOT IN ANY TABLE` : 'PROPOSED, NOT APPROVED'}):** ${q(w.words)}` : cardText(p);
  };
  const mechText = (m) => (!m ? '' : m.rule === 'refutable' ? ` Mechanism named, false in the model: refuted by ${m.refutedBy}, ${m.run}.` : m.rule === 'shown' ? ` Mechanism named, true in the model: shown by ${m.shownBy} ("${m.read}").` : '');
  const tKey = (t) => t.target.statement ?? t.target.proposal;

  L.push(`# Family dispute triads: ${S.name} (plan 012, unit G13)`, '');
  L.push(`Generated by \`node scripts/pedagogy-triads.mjs\` from \`${S.triads}\`. Do not edit by hand. Approved wording is quoted from \`${S.table}\` at render time; wording marked PROPOSED, NOT APPROVED is a draft that no student is shown, and wording marked APPROVED, NOT IN ANY TABLE is approved but shown to no student until it is in a table (an approved sign wording is shown only on a sibling's sign, by the sibling poser, where a page uses it). Nothing here is on the page, and no rule chooses a triad. ${doc.review ? `Reviewed by ${doc.review.by} on ${doc.review.date}: ${doc.review.how} ${doc.review.applied}` : 'Not reviewed by the owner.'}`, '');
  L.push('**On the sign.** A sibling holds the sign, so no sign reads in the first person (I, me, my, we, our, us). Where the approved statement is in the first person, the Wording cell gives the card wording and then what the sign would read, a sign wording marked PROPOSED, NOT APPROVED. **Mechanisms.** A sign that names a mechanism says how a run settles it: refuted by a named comparison (false in the model) or shown by a named read (true); a true mechanism no run shows is on no sign. **Retired** triads are listed at the end and left out of every count.', '');
  L.push('A triad is three signs, one per sibling. The student picks one sign and tries to bolster or refute it with runs; every sign is meant to lead back to the target claim, by confirming it or by refuting a rival of it. "True in the model" is G1\'s record (`' + S.claims + '`), never a reading of our own.', '');

  L.push('## Summary', '');
  const list = (a) => (a.length ? a.join(', ') : 'none');
  L.push('| | |', '|---|---|');
  L.push(`| Triads (active) | ${sum.triads.length} |`);
  L.push(`| Triads retired by the owner (left out of every count here) | ${sum.retired.length}: ${list(sum.retired.map((t) => t.id))} |`);
  L.push(`| Made entirely of statements in the table, no sign wording | ${sum.allTable.length}: ${list(sum.allTable.map((t) => t.id))} |`);
  L.push(`| Using wording the owner approved that is in no table (an approved proposal or sign wording), nothing still proposed | ${sum.usingApprovedNotInTable.length}: ${list(sum.usingApprovedNotInTable.map((t) => t.id))} |`);
  L.push(`| Using anything still proposed | ${sum.usingProposed.length}: ${list(sum.usingProposed.map((t) => t.id))} |`);
  L.push(`| Made entirely of approved statements (every sign a statement id, a sign wording or not) | ${sum.allApproved.length}: ${list(sum.allApproved.map((t) => t.id))} |`);
  L.push(`| Naming a proposal (approved or proposed) on a sign | ${sum.needing.length}: ${list(sum.needing.map((t) => `${t.id} (${t.positions.filter((p) => p.proposal).map((p) => p.proposal).join(', ')})`))} |`);
  L.push(`| With the target claim on a sign | ${sum.triads.length - sum.without.length} |`);
  L.push(`| Without the target on a sign (every sign a rival or untestable; why is on each) | ${sum.without.length}: ${list(sum.without.map((t) => t.id))} |`);
  L.push(`| Needing the card's fourth answer, "Can't test -- this statement is an opinion." (unit G15, not built) | ${sum.g15.length}: ${list(sum.g15.map((t) => t.id))} |`);
  L.push(`| Claim records | ${ctx.claims.size} |`);
  L.push(`| Claim records served by a triad | ${sum.per.size} |`);
  L.push(`| Targets with several triads | ${list([...sum.byTarget].filter(([, v]) => v.length > 1).map(([k, v]) => `${k} (${v.join(', ')})`))} |`);
  L.push(`| Claim records with no triad | ${list((doc.noTriad || []).map((n) => n.claim))} (reasons below) |`);
  L.push(`| Triads with a sign no run can settle (opinion or outside the model) | ${list(sum.opinion.map((t) => `${t.id} (${t.kind})`))} |`);
  L.push(`| Statements on a sign, unmeasured for stagger sign fit | ${sum.unmeasured.length} of ${sum.stmts.length}${sum.unmeasured.length ? `: ${sum.unmeasured.join(', ')}` : ''} |`);
  L.push(`| Triads with a sign whose statement lacks agree or disagree | ${list(sum.affected.map((t) => `${t.id} (${t.responses.missing.map((m) => `${m.statement} has no ${m.lacks.join(' or ')}`).join('; ')})`))} |`);
  L.push(`| Proposals | ${(doc.proposals || []).length}: ${list((doc.proposals || []).map((p) => `${p.id} (${p.kind}; ${p.approved ? 'approved, not in any table' : 'proposed'})`))} |`);
  L.push(`| Triads with a sign in a sign wording (first person on the card) | ${sum.swSigns.length}: ${list(sum.swSigns.map((t) => t.id))} |`);
  L.push(`| Sign wordings | ${(doc.signWordings || []).length}: ${(doc.signWordings || []).filter((w) => w.approved).length} approved (shown only on a sibling's sign by the poser, where a page has the family; ${(doc.signWordings || []).filter((w) => w.forSiblingPoser === true).length} for the sibling poser only, on no triad), ${(doc.signWordings || []).filter((w) => !w.approved).length} PROPOSED, NOT APPROVED${(doc.signWordings || []).some((w) => !w.approved) ? `: ${list((doc.signWordings || []).filter((w) => !w.approved).map((w) => w.id))}` : ''} |`);
  L.push(`| Triads with a sign that names a mechanism | ${sum.mech.length}: ${list(sum.mech.map((t) => t.id))} |`, '');

  L.push('How to mark: on each triad\'s `Owner:` line keep one of `keep`, `change:` (say what) or `drop`. Proposed wording is marked again in the list at the end.', '');

  const lps = [...new Set(sum.triads.map((t) => t.learningPoint))].sort();
  for (const lp of lps) {
    L.push(`## Learning point ${lp}`, '');
    const inLp = sum.triads.filter((t) => t.learningPoint === lp);
    const targets = [...new Set(inLp.map(tKey))].sort();
    for (const tk of targets) {
      const first = inLp.find((t) => tKey(t) === tk);
      const tp = first.target.statement ? `${tk}: ${q(words(tk))}` : `${tk} (PROPOSED, NOT APPROVED): ${q(props.get(tk)?.words ?? '?')}; it would state ${first.target.node}`;
      L.push(`### Target ${tp}`, '');
      for (const t of inLp.filter((x) => tKey(x) === tk).sort((a, b) => a.id.localeCompare(b.id))) {
        L.push(`#### ${t.id} · ${t.kind}`, '');
        L.push(`Serves claim records: ${list(t.serves || [])}.${(t.needs || []).length ? ` Needs: ${t.needs.map((n) => (n === 'G15' ? 'G15 (the card\'s fourth answer, "Can\'t test -- this statement is an opinion.", not built)' : n)).join(', ')}.` : ''}`, '');
        if (t.withoutTarget) L.push(`Without the target on a sign: ${t.withoutTarget}`, '');
        L.push('| Sign | Wording | Role | In the model | Picking it leads to | G3 comparison |', '|---|---|---|---|---|---|');
        for (const [i, p] of t.positions.entries()) {
          const est = p.established || p.stance === 'untestable' ? '' : ' (result not established)';
          L.push(`| ${i + 1}. ${label(p)} | ${cell(signText(p))} | ${cell(p.role)} | ${cell(truthWords(p.truth))} | ${cell(p.leadsTo)} Ends at: ${p.endsAt}${est}.${cell(mechText(p.mechanism))} | ${p.reveal ?? 'none'} |`);
        }
        L.push('');
        if (t.cannotAllHold) L.push(`Why these cannot all hold: ${t.cannotAllHold}`, '');
        const f = t.fits || {};
        const ib = [];
        const det = f.interest?.detectable || {}, rd = f.interest?.needsReader || {};
        if ((det.settingsVaried || []).length) ib.push(`varied ${det.settingsVaried.join(', ')} (in the record)`);
        if ((det.wonders || []).length) ib.push(`a Wonder on ${det.wonders.join(', ')} (in the record)`);
        if ((rd.words || []).length) ib.push(`words in an open answer, NEEDS A READER (human or model): ${rd.words.join(', ')}`);
        const exp = (x) => `${(doc.experiences || {})[x]?.words ?? x}`;
        L.push(`- **Fits a student who shows interest by:** ${ib.length ? ib.join('; ') : 'nothing named'}.`);
        const hb = [...(f.holds?.statements || []).map((s) => `${s} (has evidence for it)`), ...(f.holds?.experiences || []).map(exp), ...(f.holds?.note ? [f.holds.note] : [])];
        L.push(`- **Already holds:** ${hb.length ? hb.join('; ') : 'nothing required'}.`);
        const nb = [...(f.notYet?.statements || []).map((s) => `${s} not yet answered`), ...(f.notYet?.experiences || []).map(exp), ...(f.notYet?.note ? [f.notYet.note] : [])];
        L.push(`- **Not yet:** ${nb.length ? nb.join('; ') : 'nothing named'}.`);
        L.push(`- **Where:** ${(f.pages || []).length ? f.pages.join(', ') : 'no single page'}${f.pagesNote ? `. ${f.pagesNote}` : ''}${f.openExploration ? `. Open exploration: ${f.openExploration}` : ''}.`);
        if (f.basis) L.push(`- **Basis of these conditions:** ${f.basis}`);
        L.push(`- **Systems (from G1's records):** ${(t.systems || []).length ? t.systems.map((s) => `${s.entry}: ${s.why}`).join(' ') : 'none'}`);
        const fl = [];
        for (const [k, v] of Object.entries(t.signFit || {})) if (v !== SIGN_FIT.measured) fl.push(`${k} sign fit ${v}`);
        for (const m of t.responses?.missing || []) fl.push(`${m.statement} allows no ${m.lacks.join(' or ')} on the card, so it cannot be both bolstered and refuted`);
        for (const x of t.flags || []) fl.push(x.replace(/\.$/, ''));
        L.push(`- **Flags:** ${fl.length ? fl.join('; ') : 'none'}.`);
        if ((t.alternativeTo || []).length) L.push(`- **Other triads for this target:** ${t.alternativeTo.map((a) => `${a.triad} (${a.differs})`).join('; ')}`);
        if ((t.notes || []).length) L.push(`- **Notes:** ${t.notes.join(' ')}`);
        L.push(`- **Basis:** ${t.basis.join(' ')}`);
        L.push('', 'Owner: keep | change: | drop', '');
      }
    }
  }

  L.push('## Claim records with no triad', '');
  if (!(doc.noTriad || []).length) L.push('None.', '');
  for (const n of doc.noTriad || []) {
    L.push(`- **${n.claim}** ${q(words(n.claim))}: ${n.reason}${n.needs ? ` Needs: ${n.needs}` : ''}`);
  }
  L.push('');

  L.push('## Proposals (approved ones are in no table; none is shown to any student)', '');
  L.push('| Id | Kind | State | Wording | In the model | Why | On triads | Owner |', '|---|---|---|---|---|---|---|---|');
  for (const p of doc.proposals || []) {
    const on = sum.triads.filter((t) => t.positions.some((x) => x.proposal === p.id)).map((t) => t.id);
    const hist = [...(p.history || []), ...(p.previous || [])].map((h) => ` Earlier: ${q(h.words)} (${h.decision}, ${h.date}).`).join('');
    L.push(`| ${p.id} | ${p.kind} | ${cell(p.status)} | ${propState(p)}: ${cell(q(p.words))}${cell(hist)} | ${cell(truthWords(p.truth))}${p.truthNote ? `: ${cell(p.truthNote)}` : ''} | ${cell(p.why)} | ${on.join(', ')} | ${p.approved ? 'approved' : 'approve \\| change: \\| drop'} |`);
  }
  L.push('');
  L.push('## Sign wordings (approved ones are in no statement table; each is shown only on the sign a sibling holds, by the poser, where a page has the family; the card keeps its approved wording)', '');
  if (!(doc.signWordings || []).length) L.push('None.', '');
  else {
    L.push('| Id | For | Card wording | On the sign | Why | On triads | Owner |', '|---|---|---|---|---|---|---|');
    for (const w of doc.signWordings) {
      const on = sum.triads.filter((t) => t.positions.some((x) => x.signWords?.id === w.id)).map((t) => t.id);
      const card = ctx.table.get(w.for)?.words ?? props.get(w.for)?.words ?? '?';
      const extra = [w.changesMeaning ? ` CHANGES THE MEANING: ${w.changesMeaning}` : '', w.needsOwnersEye ? ` NEEDS THE OWNER'S EYE: ${w.needsOwnersEye}` : ''].join('');
      L.push(`| ${w.id} | ${w.for} | ${cell(q(card))} | ${w.approved ? `APPROVED ${w.approval.date}, NOT IN ANY TABLE` : 'PROPOSED, NOT APPROVED'}: ${cell(q(w.words))} | ${cell(w.why + extra)} | ${on.join(', ')} | ${w.approved ? 'approved' : 'approve \\| change: \\| drop'} |`);
    }
    L.push('');
  }

  L.push('## Kinds, roles and terms', '');
  for (const [k, v] of Object.entries(doc.kinds || {})) L.push(`- **${k}**: ${v}`);
  L.push('');
  for (const [k, v] of Object.entries(doc.stances || {})) L.push(`- stance **${k}**: ${v}`);
  L.push('');
  L.push('Experiences named in "Already holds" and "Not yet" (whether the record can detect each is the inventory\'s reading, `docs/REPORT-2026-12-02-claims-map-inventory.md` 8.6, not re-verified here; unit G4 owns this vocabulary):', '');
  for (const [k, v] of Object.entries(doc.experiences || {})) L.push(`- \`${k}\`: ${v.words}. Detectable today: ${v.detectable}.`);
  L.push('');

  L.push('## Retired', '');
  if (!sum.retired.length) L.push('None.', '');
  for (const t of sum.retired) {
    const tk = tKey(t);
    L.push(`- **${t.id}** (${t.kind}; target ${tk}${t.target.statement ? ` ${q(words(tk))}` : ''}; signs ${t.positions.map(posKey).join(', ')}): retired ${t.retired.date} by ${t.retired.by}: ${t.retired.how} ${t.retired.why}`);
  }
  L.push('');
  return L.join('\n');
}

// ---- Plan 023, unit EC6: Evolution Readiness (new; wildfire's and flood's code paths, sheets and SIMS are unchanged) ----
// The family's triads and sign wordings of docs/pedagogy/store/authored/triads-evo.json, checked by `checkTriads`
// itself (through a context that carries its own record, `info`) and by the rules below that only this curriculum has.
// Kept out of SIMS on purpose: the old line "G13 triads-wildfire.json and triads-flood.json" iterates SIMS, and
// pedagogy-check.mjs has a new line "G13 triads-evo.json" (the EVO_CLAIMS precedent of unit EC5).
//
// What differs from wildfire and flood, and why:
//  - every statement is PROPOSED (plan 023 D3): the "approved table" of the context is the generated table
//    packages/contracts/src/statements/evolution.ts, whose rows have decision "proposed" in
//    docs/pedagogy/store/proposed-statements-evo.json; a sign names one by id, its words are never copied;
//  - the claim records (claims-evo.json) hold no `systems` entries, so a triad lists none;
//  - pages are the 21 of the curriculum page table; settings are ER_SETTING_IDS (the facts fold's);
//  - the sign-length snapshot (plan 008's, measured in the browser) holds no Evolution Readiness statement, so every
//    statement is "unmeasured" in `signFit`; the fit itself is asserted in Node by
//    apps/activity/src/curricula/evolution-readiness/sign-fit.test.ts.
export const EVO_TRIADS = {
  sim: 'evolution-readiness', short: 'evo', name: 'Evolution Readiness', prefix: 'E',
  triads: 'docs/pedagogy/store/authored/triads-evo.json',
  claims: 'docs/pedagogy/store/authored/claims-evo.json',
  // Plan 028, unit AP (G-ST2; the owner's DEC-guards yes): the owner's decisions (pedagogy-review-read.mjs --module
  // evo). Old value: 'docs/pedagogy/store/proposed-statements-evo.json' (the agent review, every row "proposed").
  approved: 'docs/pedagogy/store/approved-statements-evo.json',
  table: 'packages/contracts/src/statements/evolution.ts',
  sheet: 'docs/pedagogy/review/triads-evo.md',
  reveal: 'docs/pedagogy/store/authored/reveal-evo.json',
  deps: 'docs/pedagogy/store/authored/dependencies-evo.json',
  pages: 'packages/contracts/src/sims/evolution-readiness-page-table.ts',
  settings: 'apps/activity/src/sims/evolution-readiness/facts/settings.ts',
};
// The reading bar of plan 023 D9 for one string (the table mean is the statement table's, not a sign's).
export const EVO_SIGN_BAR = { maxWords: 25, maxChars: 118 };
// Plan 023 section 2.3, BG8: our words never say "evolve" or "adapt".
export const EVO_BARRED_WORDS = /\b(evolv\w*|evolution\w*|adapt\w*)\b/i;

export function loadEvoContext(readFile = readRoot) {
  const s = EVO_TRIADS;
  const json = (f) => JSON.parse(readFile(f));
  const table = tableRows(readFile(s.table));
  // Plan 028, unit AP: the owner's approve and edit rows (old value: the agent review's "proposed" rows).
  const proposed = new Set((json(s.approved).rows || []).filter((r) => r.decision === 'approve' || r.decision === 'edit').map((r) => r.id));
  const claimsDoc = json(s.claims);
  const reveal = json(s.reveal);
  const deps = json(s.deps);
  const pages = [...new Set([...readFile(s.pages).matchAll(/\bid: "(a\d+p\d+)"/g)].map((m) => m[1]))];
  return {
    sim: s.sim, info: s,
    // "Approved" in checkTriads' sense is "in this curriculum's statement table": since plan 028 unit AP, the owner's.
    approved: new Set([...table.keys()].filter((id) => proposed.has(id))), table,
    claims: new Map((claimsDoc.claims || []).map((c) => [c.id, { ...c, systems: c.systems || [] }])),
    about: new Map((claimsDoc.about || []).map((a) => [a.id, a])),
    reveal: new Map((reveal.entries || []).map((r) => [r.id, r])),
    g4: new Map([...(deps.experiences || []), ...(deps.skills || [])].map((x) => [x.id, { plain: x.plain, detectable: x.detectable }])),
    pages, settings: arrayStrings(constBody(readFile(s.settings), 'ER_SETTING_IDS')),
    signs: new Map(),
  };
}

const wordCount = (t) => String(t).trim().split(/\s+/).filter(Boolean).length;

// checkTriads, and the rules of plan 023, unit EC6 ("Done when"). Returns a list of errors, each beginning "G13 evo:".
export function checkEvoTriads(doc, ctx) {
  const errs = checkTriads(doc, ctx);
  const e = (m) => errs.push(`G13 evo: ${m}`);
  if (doc.status !== 'PROPOSED') e(`status is "${doc.status}", not PROPOSED (plan 023 D3)`);
  if (doc.reviewed_by_owner !== false) e('reviewed_by_owner must be false (plan 023 D3)');
  // Plan 028, unit AP (the owner's DEC-guards yes, 2026-12-10): a triad, sign wording or proposal may be approved when
  // it carries the owner's mark (evoOwnerMarked: approvedBy names docs/completion/EVO-OWNER-ANSWERS-2026-12-10.md, which
  // names its row). Old value: "approved" had to be false on every one. The file stays PROPOSED with
  // reviewed_by_owner false: the marks are per item, as the wording rows' are (plan 026 S2).
  for (const t of doc.triads || []) {
    if (t.approved !== false && !(t.approved === true && evoOwnerMarked(t))) e(`${t.id}: "approved" must be false, or true with the owner's mark (plan 023 D3: only the owner approves)`);
    if (t.retired !== undefined) e(`${t.id}: a proposed triad is not retired; take it out`);
    if (t.withoutTarget !== undefined) e(`${t.id}: every Evolution Readiness triad puts its target on a sign`);
    const st = (t.positions || []).map((p) => p.stance);
    if (st.filter((x) => x === 'target').length !== 1) e(`${t.id}: wants exactly one target sign`);
    if (!st.some((x) => x === 'against')) e(`${t.id}: wants a rival (a sign with stance against)`);
    if (st.length === 3 && st.filter((x) => x !== 'target').length !== 2) e(`${t.id}: wants a target, a rival and a companion`);
    if ((t.systems || []).length) e(`${t.id}: lists systems entries, but the Evolution Readiness claim records hold none`);
  }
  for (const w of [...(doc.signWordings || []), ...(doc.proposals || [])]) {
    if (w.approved !== false && !(w.approved === true && evoOwnerMarked(w))) e(`${w.id}: "approved" must be false, or true with the owner's mark (plan 023 D3)`);
    const text = String(w.words ?? '');
    if (wordCount(text) > EVO_SIGN_BAR.maxWords) e(`${w.id}: ${wordCount(text)} words, more than ${EVO_SIGN_BAR.maxWords} (plan 023 D9)`);
    if (text.length > EVO_SIGN_BAR.maxChars) e(`${w.id}: ${text.length} characters, more than ${EVO_SIGN_BAR.maxChars} (plan 023 D9)`);
    if (EVO_BARRED_WORDS.test(text)) e(`${w.id}: the words say "${EVO_BARRED_WORDS.exec(text)[0]}" (plan 023 section 2.3, BG8)`);
  }
  for (const w of doc.signWordings || []) {
    const m = /^ST-E-(\d{3})$/.exec(w.for || '');
    if (m && w.id !== `SW-E-${m[1]}`) e(`${w.id}: the sign wording of ${w.for} is named SW-E-${m[1]}`);
  }
  return errs;
}

// The owner's sheet: renderSheet's body under a heading of its own (every wording here is PROPOSED), then the
// experience mapping (wildfire's and flood's are on a sheet of their own, which this curriculum does not join).
export function renderEvoSheet(doc, ctx) {
  const S = EVO_TRIADS;
  const L = renderSheet(doc, ctx).split('\n');
  L[0] = '# Family dispute triads: Evolution Readiness (plan 023, unit EC6)';
  L[2] = `Generated by \`node scripts/pedagogy-triads.mjs\` from \`${S.triads}\`. Do not edit by hand. **Everything here is PROPOSED, NOT APPROVED (plan 023 D3)**: the triads, the sign wordings, the proposals, and the statements themselves, whose words are quoted from \`${S.table}\` at render time (that table is generated from \`${S.approved}\`, every row reviewed by an agent and by no owner). Where this sheet's fixed words say "approved statement" or "the table", read "a statement of that PROPOSED table". The curriculum lists \`triads\` and \`statements\` in \`drafts\`, so nothing here is shown to a student without drafts=1. Not reviewed by the owner.`;
  const m = doc.experienceMapping || {};
  L.push('## Experience names against the dependency store (PROPOSED, NOT APPROVED)', '');
  L.push(`Drafted ${m.date}. ${m.asked}`, '');
  L.push('| Triad name | Its words | Id(s) in `' + S.deps + '` | Why | Owner |', '|---|---|---|---|---|');
  for (const x of m.entries || []) {
    L.push(`| \`${x.name}\` | ${cell((doc.experiences || {})[x.name]?.words ?? '')} | ${x.targets ? x.targets.map((id) => `\`${id}\``).join(' or ') : `no counterpart: ${cell(x.noCounterpart)}`} | ${cell(x.why)} | approve \\| change: |`);
  }
  L.push('');
  return L.join('\n');
}

export function run({ check = false, readFile = readRoot, write = true, outDir = null } = {}) {
  const errors = [], sheets = {}, pairs = [];
  for (const sim of Object.keys(SIMS)) {
    const ctx = loadContext(sim, readFile);
    const doc = JSON.parse(readFile(SIMS[sim].triads));
    errors.push(...checkTriads(doc, ctx));
    if (!check) sheets[sim] = renderSheet(doc, ctx);
    pairs.push([doc, ctx]);
  }
  // Plan 023, unit EC6: Evolution Readiness's file, checked and printed beside the two (its own context and rules).
  let evoSheet = null;
  {
    const ctx = loadEvoContext(readFile);
    const doc = JSON.parse(readFile(EVO_TRIADS.triads));
    errors.push(...checkEvoTriads(doc, ctx));
    if (!check) evoSheet = renderEvoSheet(doc, ctx);
  }
  const mapping = check ? null : renderMappingSheet(pairs);
  if (!check && write && !errors.length) {
    {
      const out = outDir ? path.join(outDir, path.basename(EVO_TRIADS.sheet)) : path.join(ROOT, EVO_TRIADS.sheet);
      mkdirSync(path.dirname(out), { recursive: true });
      writeFileSync(out, evoSheet);
    }
    for (const [sim, text] of Object.entries(sheets)) {
      const out = outDir ? path.join(outDir, path.basename(SIMS[sim].sheet)) : path.join(ROOT, SIMS[sim].sheet);
      mkdirSync(path.dirname(out), { recursive: true });
      writeFileSync(out, text);
    }
    const out = outDir ? path.join(outDir, path.basename(MAPPING_SHEET)) : path.join(ROOT, MAPPING_SHEET);
    writeFileSync(out, mapping);
  }
  return { errors, sheets, mapping, evoSheet };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const { errors } = run({ check });
  for (const m of errors) console.error(m);
  if (errors.length) { console.error(`pedagogy-triads: ${errors.length} error(s)`); process.exit(1); }
  console.log(check ? 'pedagogy-triads: check ok' : `pedagogy-triads: check ok; wrote ${[...Object.values(SIMS).map((s) => s.sheet), MAPPING_SHEET, EVO_TRIADS.sheet].join(', ')}`);
}
