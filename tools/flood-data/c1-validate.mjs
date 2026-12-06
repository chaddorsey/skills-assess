#!/usr/bin/env node
// Plan 015 unit C1 (coding harness): check a coder's output file against its batch, the rubric and the code scheme.
//
// Usage (from the repository root):
//   node tools/flood-data/c1-validate.mjs <batch.jsonl> <codes.jsonl>          one batch
//   node tools/flood-data/c1-validate.mjs --pass pass1 [--root <dir>]          every batch of a pass that has an output
//   node tools/flood-data/c1-validate.mjs --pass pass1 --require-all           ... and count batches with no output
//   add --keys to print up to 5 opaque text keys per problem kind (never any text)
// Exit 0: no errors. Exit 1: errors (listed by kind and count). Exit 2: usage or unreadable input.
// Prints kinds and counts only. Never prints a student's text, an id or a class id.
//
// Exports the record schema (FIELDS, recordSpec, validateRecord, deriveSupport) that c1-agreement.mjs and c1-merge.mjs share.
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
export const RUBRICS = join(here, 'rubrics');
export const DEFAULT_ROOT = '/Users/chaddorsey/hazbot-data/flood/analysis';
export const NOTE_MAX_WORDS = 20;
export const QUOTE_RUN = 5; // a note may not contain this many consecutive words of the coded text

export const scheme = JSON.parse(readFileSync(join(RUBRICS, 'scheme.json'), 'utf8'));
export const SCHEME_VERSION = scheme.version;
const rubricCache = new Map();
export function rubric(q) {
  const id = String(q).replace('managed_interactive_', '');
  if (!rubricCache.has(id)) rubricCache.set(id, JSON.parse(readFileSync(join(RUBRICS, `managed_interactive_${id}.json`), 'utf8')));
  return rubricCache.get(id);
}

// Every field of one coding record, in output order. `kind`: one (one value), many (array of distinct values),
// map (an object with fixed keys), bool, note (string or null), key.
// Scheme C1-pilot-2 (docs/analysis/flood-data/C1-pilot.md): `support` and `reasoning` are no longer coded. A coder codes
// the four parts reports_observation, names_source, compares_conditions and mechanism_stated; `support` is derived from
// them by deriveSupport() (SCHEME.md section 7), so every later reader keeps the same support values.
export const FIELDS = ['key', 'response_status', 'claims', 'misconceptions', 'other_idea_note', 'correctness', 'completeness',
  'reports_observation', 'names_source', 'compares_conditions', 'mechanism_stated', 'factors_named', 'single_cause_for_multi_factor',
  'ct_evidence', 'question_fields', 'coder_confidence', 'flag_personal_info', 'reports_technical_problem', 'coder_note'];
export const SUPPORT_PARTS = ['reports_observation', 'names_source', 'compares_conditions', 'mechanism_stated'];
export const NON_SUBSTANTIVE = ['blank', 'dont-know', 'copied-prompt', 'joke-or-refusal'];

// The closed lists for one question, from its rubric and the scheme.
export function recordSpec(q) {
  const r = rubric(q);
  return {
    question: r.answer_question_id.replace('managed_interactive_', ''),
    status: scheme.response_status,
    claims: r.claims.map((c) => ({ id: c.id, denial: c.denial_applicable !== false })),
    stance: scheme.claim_stance,
    misconceptions: [...r.misconceptions.map((m) => m.id), ...(r.misconceptions_other_allowed ? ['other-wrong-idea'] : [])],
    correctness: scheme.correctness,
    parts: r.completeness.map((p) => p.id),
    support: [...new Set([...r.support_allowed, 'none'])],
    sources: scheme.names_source.filter((v) => v === 'none' || (v === 'simulation' ? r.support_allowed.includes('cites-own-run') : r.support_allowed.includes('cites-given-material'))),
    factors: scheme.factors,
    singleCause: [...new Set([...r.single_cause_for_multi_factor.values, 'not-applicable'])],
    singleCauseApplicable: !!r.single_cause_for_multi_factor.applicable,
    ct: r.ct_evidence.filter((c) => c.kind !== 'E6').map((c) => c.id),
    qfields: (r.question_fields || []).map((f) => ({ name: f.name, values: f.values, multi: !!f.multi, monitored: !!f.monitored })),
    confidence: scheme.coder_confidence,
  };
}

export const words = (s) => String(s ?? '').toLowerCase().match(/[a-z0-9À-ɏ]+(?:'[a-z]+)?/g) || [];
export function quotes(note, text, n = QUOTE_RUN) {
  const t = words(text), w = words(note);
  if (w.length < n || t.length < n) return false;
  const grams = new Set();
  for (let i = 0; i + n <= t.length; i++) grams.add(t.slice(i, i + n).join(' '));
  for (let i = 0; i + n <= w.length; i++) if (grams.has(w.slice(i, i + n).join(' '))) return true;
  return false;
}

// The derived support value (SCHEME.md section 7, scheme.json support_derivation): the first step that applies and whose
// value the rubric allows. Never coded; computed from the record's status, correctness and the four support parts.
export function deriveSupport(rec, spec) {
  const ok = (v) => spec.support.includes(v);
  const s = rec.response_status;
  if (!['substantive', 'non-english'].includes(s) || rec.correctness === 'off-topic-or-blank' || (s === 'non-english' && rec.correctness === 'cannot-tell')) return 'none';
  if (rec.compares_conditions === true && ok('cites-comparison')) return 'cites-comparison';
  if (rec.reports_observation === true) {
    if (rec.names_source === 'given-material' && ok('cites-given-material')) return 'cites-given-material';
    if (ok('cites-own-run')) return 'cites-own-run';
    if (ok('cites-given-material')) return 'cites-given-material';
  }
  if (rec.mechanism_stated === true && ok('mechanism-only')) return 'mechanism-only';
  return 'assertion-only';
}

// Validate one record. Returns [{kind, field, level}] (level 'error' or 'warning'). `text` is the coded text (for the
// quoting guard); it is never returned.
export function validateRecord(rec, spec, text) {
  const P = [];
  const err = (kind, field) => P.push({ kind, field, level: 'error' });
  const warn = (kind, field) => P.push({ kind, field, level: 'warning' });
  if (!rec || typeof rec !== 'object' || Array.isArray(rec)) { err('not-an-object', '-'); return P; }
  for (const f of FIELDS) if (!(f in rec)) err('missing-field', f);
  for (const f of Object.keys(rec)) if (!FIELDS.includes(f)) err('unknown-field', f);
  const inList = (v, list, field) => { if (v !== undefined && !list.includes(v)) err('value-not-in-closed-list', field); };
  const manyOf = (v, list, field) => {
    if (v === undefined) return;
    if (!Array.isArray(v)) { err('not-an-array', field); return; }
    if (new Set(v).size !== v.length) err('duplicate-value', field);
    for (const x of v) if (!list.includes(x)) err('value-not-in-closed-list', field);
  };
  const mapOf = (v, keys, check, field) => {
    if (v === undefined) return;
    if (!v || typeof v !== 'object' || Array.isArray(v)) { err('not-an-object', field); return; }
    for (const k of keys) if (!(k in v)) err('missing-map-entry', field);
    for (const k of Object.keys(v)) if (!keys.includes(k)) err('unknown-map-entry', field); else check(v[k], k);
  };
  const bool = (v, field) => { if (v !== undefined && typeof v !== 'boolean') err('not-a-boolean', field); };
  const note = (v, field) => {
    if (v === undefined || v === null) return;
    if (typeof v !== 'string') { err('note-not-a-string', field); return; }
    if (words(v).length > NOTE_MAX_WORDS) err('note-too-long', field);
    if (/["“”]/.test(v)) warn('note-has-quotation-marks', field);
    if (text && quotes(v, text)) err('note-quotes-text', field);
  };
  if (rec.key !== undefined && typeof rec.key !== 'string') err('bad-key', 'key');
  inList(rec.response_status, spec.status, 'response_status');
  if (rec.response_status === 'image-text-absent') err('status-impossible-for-a-text', 'response_status');
  mapOf(rec.claims, spec.claims.map((c) => c.id), (v, k) => {
    if (!spec.stance.includes(v)) err('value-not-in-closed-list', 'claims');
    else if (v === 'denied' && !spec.claims.find((c) => c.id === k).denial) err('denied-where-not-applicable', 'claims');
  }, 'claims');
  manyOf(rec.misconceptions, spec.misconceptions, 'misconceptions');
  note(rec.other_idea_note, 'other_idea_note');
  if (Array.isArray(rec.misconceptions) && rec.misconceptions.includes('other-wrong-idea') && !(typeof rec.other_idea_note === 'string' && rec.other_idea_note.trim()))
    err('other-wrong-idea-without-note', 'other_idea_note');
  inList(rec.correctness, spec.correctness, 'correctness');
  mapOf(rec.completeness, spec.parts, (v) => { if (typeof v !== 'boolean') err('not-a-boolean', 'completeness'); }, 'completeness');
  bool(rec.reports_observation, 'reports_observation');
  inList(rec.names_source, spec.sources, 'names_source');
  bool(rec.compares_conditions, 'compares_conditions');
  bool(rec.mechanism_stated, 'mechanism_stated');
  manyOf(rec.factors_named, spec.factors, 'factors_named');
  inList(rec.single_cause_for_multi_factor, spec.singleCause, 'single_cause_for_multi_factor');
  manyOf(rec.ct_evidence, spec.ct, 'ct_evidence');
  mapOf(rec.question_fields, spec.qfields.map((f) => f.name), (v, k) => {
    const f = spec.qfields.find((x) => x.name === k);
    if (f.multi) { if (!Array.isArray(v)) err('not-an-array', `question_fields.${k}`); else { if (new Set(v).size !== v.length) err('duplicate-value', `question_fields.${k}`); for (const x of v) if (!f.values.includes(x)) err('value-not-in-closed-list', `question_fields.${k}`); } }
    else if (!f.values.includes(v)) err('value-not-in-closed-list', `question_fields.${k}`);
  }, 'question_fields');
  inList(rec.coder_confidence, spec.confidence, 'coder_confidence');
  bool(rec.flag_personal_info, 'flag_personal_info');
  bool(rec.reports_technical_problem, 'reports_technical_problem');
  note(rec.coder_note, 'coder_note');

  // consistency with the response status (SCHEME.md section 2)
  const s = rec.response_status;
  const allClaims = (val) => rec.claims && typeof rec.claims === 'object' && Object.values(rec.claims).every((v) => v === val);
  if (NON_SUBSTANTIVE.includes(s)) {
    if (rec.correctness !== 'off-topic-or-blank') err('status-inconsistent:correctness', 'correctness');
    if (!allClaims('not-addressed')) err('status-inconsistent:claims', 'claims');
    for (const f of ['misconceptions', 'factors_named', 'ct_evidence']) if (Array.isArray(rec[f]) && rec[f].length) err(`status-inconsistent:${f}`, f);
    if (rec.completeness && typeof rec.completeness === 'object' && Object.values(rec.completeness).some((v) => v === true)) err('status-inconsistent:completeness', 'completeness');
    if (rec.single_cause_for_multi_factor !== undefined && rec.single_cause_for_multi_factor !== 'not-applicable') err('status-inconsistent:single_cause', 'single_cause_for_multi_factor');
  }
  if (s === 'refers-elsewhere') {
    if (rec.correctness !== 'cannot-tell') err('status-inconsistent:correctness', 'correctness');
    if (!allClaims('not-addressed')) err('status-inconsistent:claims', 'claims');
  }
  // the support parts (SCHEME.md section 7): all off when nothing is coded or the answer is off the question
  if (NON_SUBSTANTIVE.includes(s) || s === 'refers-elsewhere' || rec.correctness === 'off-topic-or-blank') {
    if (rec.reports_observation === true || rec.compares_conditions === true || rec.mechanism_stated === true || (rec.names_source !== undefined && rec.names_source !== 'none')) err('support-parts-must-be-off', 'support parts');
  }
  // names_source and compares_conditions only qualify a reported observation (steps 2 and 3)
  if (rec.reports_observation === false && rec.names_source !== undefined && rec.names_source !== 'none') err('source-without-observation', 'names_source');
  if (rec.reports_observation === false && rec.compares_conditions === true) err('comparison-without-observation', 'compares_conditions');
  if (s === 'substantive' && !spec.singleCauseApplicable && rec.single_cause_for_multi_factor !== undefined && rec.single_cause_for_multi_factor !== 'not-applicable') err('value-not-in-closed-list', 'single_cause_for_multi_factor');
  return P;
}

export function readJsonl(path) {
  const out = []; let bad = 0;
  for (const l of readFileSync(path, 'utf8').split('\n')) { if (!l.trim()) continue; try { out.push(JSON.parse(l)); } catch { bad++; } }
  return { rows: out, bad };
}

// Validate one coder output against its batch. Returns { tally: Map(kind -> {n, keys[]}), errors, warnings, coded }.
export function validateBatch(batchPath, codesPath) {
  const tally = new Map();
  const add = (kind, key, level = 'error') => { const k = `${level}|${kind}`; if (!tally.has(k)) tally.set(k, { n: 0, keys: [] }); const t = tally.get(k); t.n++; if (key && t.keys.length < 5) t.keys.push(key); };
  const batch = readJsonl(batchPath).rows;
  const q = batch[0]?.question;
  if (!q) { add('batch-unreadable', null); return { tally, coded: 0 }; }
  const spec = recordSpec(q);
  const texts = new Map(batch.map((b) => [b.key, b.text]));
  if (!existsSync(codesPath)) { add('output-missing', null); return { tally, coded: 0, spec }; }
  const { rows, bad } = readJsonl(codesPath);
  for (let i = 0; i < bad; i++) add('bad-json-line', null);
  const seen = new Map();
  for (const rec of rows) {
    const key = rec && rec.key;
    if (!texts.has(key)) { add('unknown-key', null); continue; }
    seen.set(key, (seen.get(key) || 0) + 1);
    for (const p of validateRecord(rec, spec, texts.get(key))) add(p.field === '-' ? p.kind : `${p.kind} (${p.field})`, key, p.level);
  }
  for (const [k, n] of seen) if (n > 1) add('duplicate-key', k);
  for (const k of texts.keys()) if (!seen.has(k)) add('missing-key', k);
  return { tally, coded: seen.size, spec, expected: texts.size };
}

function main() {
  const a = process.argv.slice(2);
  const opt = (n) => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : null; };
  const showKeys = a.includes('--keys');
  const root = opt('--root') || DEFAULT_ROOT;
  let pairs = [];
  const pass = opt('--pass');
  if (pass) {
    const mf = join(root, 'c1-batches', pass, 'manifest.json');
    if (!existsSync(mf)) { console.error(`no manifest for pass ${pass}`); process.exit(2); }
    const man = JSON.parse(readFileSync(mf, 'utf8'));
    let absent = 0;
    for (const b of man.batches) { if (existsSync(b.output) || a.includes('--require-all')) pairs.push([b.batch, b.output]); else absent++; }
    console.log(`pass ${pass}: ${man.batches.length} batches in the manifest; ${pairs.length} checked; ${absent} without an output yet (not checked)`);
  } else {
    const pos = a.filter((x, i) => !x.startsWith('--') && !(i > 0 && ['--root'].includes(a[i - 1])));
    if (pos.length !== 2) { console.error('usage: c1-validate.mjs <batch.jsonl> <codes.jsonl> | --pass <name> [--root dir] [--require-all] [--keys]'); process.exit(2); }
    pairs = [pos];
  }
  const total = new Map(); let coded = 0, expected = 0, failing = 0;
  for (const [b, c] of pairs) {
    const r = validateBatch(b, c);
    coded += r.coded || 0; expected += r.expected || 0;
    let errs = 0;
    for (const [k, v] of r.tally) { if (k.startsWith('error|')) errs += v.n; const t = total.get(k) || { n: 0, keys: [], batches: 0 }; t.n += v.n; t.batches++; t.keys.push(...v.keys.slice(0, 5 - t.keys.length)); total.set(k, t); }
    if (errs) failing++;
  }
  console.log(`records checked: ${coded} of ${expected} expected texts; batches with errors: ${failing} of ${pairs.length}`);
  const rows = [...total].sort((x, y) => (x[0] < y[0] ? -1 : 1));
  let nErr = 0;
  for (const [k, v] of rows) {
    const [level, kind] = k.split('|'); if (level === 'error') nErr += v.n;
    console.log(`  ${level.padEnd(7)} ${kind}: ${v.n} (in ${v.batches} batch${v.batches === 1 ? '' : 'es'})${showKeys && v.keys.length ? `  keys: ${v.keys.join(' ')}` : ''}`);
  }
  console.log(nErr ? `FAIL: ${nErr} errors` : 'OK: no errors');
  process.exit(nErr ? 1 : 0);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
