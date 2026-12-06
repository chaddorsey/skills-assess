#!/usr/bin/env node
// Plan 015 unit C1 (coding harness): join the final codes back to every coded student answer-version.
//
// Final code of a text key = its pass-1 record, with the adjudicator's values where the adjudicator wrote them.
// Adjudication files (written by the adjudicator, Fable, on the data side): <root>/codes/adjudication/<q>.jsonl, one line
//   { "key": "<text key>", "set": { "<field>" or "<field>.<entry>": <value>, ... } }
//   e.g. { "key": "…", "set": { "correctness": "partially-correct", "claims.ST-F-013": "asserted", "completeness.P3": true } }
// Every adjudicated record is checked again with c1-validate's record check; an invalid one is not applied (counted).
// The written codes carry `support` DERIVED from the four coded support parts (c1-validate's deriveSupport, scheme
// C1-pilot-2), so readers of answer-codes.jsonl see the same support values as before the scheme change.
// Empty answers are coded automatically: an image answer with no text field -> image-text-absent (nothing else coded);
// an empty or whitespace text -> blank with SCHEME section 2's blank codes.
//
// Writes on the DATA SIDE:
//   <root>/codes/merged/answer-codes.jsonl  one row per coded answer-version (keymap.jsonl): student, learner run,
//       question, role (final | settled), episode, version index, time, dev flag, text key, code source
//       (pass1 | pass1+adjudicated | auto-blank | auto-image-text-absent | missing), the question's agreement verdict,
//       and the codes. STUDENT-LEVEL: the table units C2, C3 and D1 read.
//   <root>/codes/merged/coverage.json and distributions.md (aggregate code distributions over final answers)
// and, only with --report <file.md>, a copy of distributions.md (for the repository: docs/analysis/flood-data/C1-responses.md).
// Usage: node tools/flood-data/c1-merge.mjs [--pass pass1] [--agreement pass1-vs-pass2] [--root <dir>] [--report <file.md>]
//        [--require-complete]
// Exit 1 when an adjudication line is invalid or names an unknown key, or (with --require-complete) when any coded
// answer-version has no valid code. Prints counts only.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { recordSpec, validateRecord, readJsonl, DEFAULT_ROOT, deriveSupport } from './c1-validate.mjs';
import { loadPass } from './c1-agreement.mjs';

const N = (n) => (n >= 1 && n <= 4 ? 'fewer than 5' : String(n));
const P = (n, d) => (!d || (n >= 1 && n <= 4) ? '—' : `${((100 * n) / d).toFixed(1)}%`);

export function blankRecord(spec, status = 'blank') {
  return { key: null, response_status: status, claims: Object.fromEntries(spec.claims.map((c) => [c.id, 'not-addressed'])), misconceptions: [], other_idea_note: null, correctness: 'off-topic-or-blank',
    completeness: Object.fromEntries(spec.parts.map((p) => [p, false])), reports_observation: false, names_source: 'none', compares_conditions: false, mechanism_stated: false, factors_named: [], single_cause_for_multi_factor: 'not-applicable', ct_evidence: [],
    question_fields: Object.fromEntries(spec.qfields.map((f) => [f.name, f.multi ? [] : (f.values.find((v) => /^(not-stated|none-stated|no-relation-stated|cannot-tell|none)$/.test(v)) ?? null)])), coder_confidence: 'high', flag_personal_info: false, reports_technical_problem: false, coder_note: null };
}

function applySet(rec, set) {
  const r = JSON.parse(JSON.stringify(rec));
  for (const [path, v] of Object.entries(set)) {
    const parts = path.split('.'); let o = r;
    for (let i = 0; i < parts.length - 1; i++) { if (o[parts[i]] == null || typeof o[parts[i]] !== 'object') return null; o = o[parts[i]]; }
    if (parts.length > 1 && !(parts[parts.length - 1] in o)) return null; // never invent a map entry
    o[parts[parts.length - 1]] = v;
  }
  return r;
}

export function merge({ root, pass = 'pass1', agreementDir = 'pass1-vs-pass2' }) {
  const keymap = readJsonl(join(root, 'c1-batches', 'keymap.jsonl')).rows;
  const texts = new Map(readJsonl(join(root, 'c1-batches', 'texts.jsonl')).rows.map((t) => [t.key, t]));
  const { recs, stat } = loadPass(root, pass);
  const adj = { lines: 0, applied: 0, invalid: 0, unknownKey: 0 };
  const final = new Map([...recs].map(([k, x]) => [k, { r: x.r, src: pass }]));
  const adjDir = join(root, 'codes', 'adjudication');
  if (existsSync(adjDir)) {
    for (const q of [...new Set([...texts.values()].map((t) => t.question))]) {
      const f = join(adjDir, `${q}.jsonl`); if (!existsSync(f)) continue;
      const spec = recordSpec(q);
      for (const l of readJsonl(f).rows) {
        adj.lines++;
        const cur = final.get(l.key); if (!cur || !texts.has(l.key)) { adj.unknownKey++; continue; }
        const next = applySet(cur.r, l.set || {});
        if (!next || validateRecord(next, spec, texts.get(l.key).text).some((p) => p.level === 'error')) { adj.invalid++; continue; }
        final.set(l.key, { r: next, src: `${pass}+adjudicated` }); adj.applied++;
      }
    }
  }
  let verdicts = {};
  const af = join(root, 'c1-agreement', agreementDir, 'agreement.json');
  if (existsSync(af)) verdicts = Object.fromEntries(Object.entries(JSON.parse(readFileSync(af, 'utf8')).questions).map(([q, v]) => [q, v.verdict]));
  const rows = []; const cov = { units: keymap.length, coded: 0, auto_blank: 0, auto_image: 0, missing: 0, adjudication: adj, pass_records: stat };
  const specs = new Map();
  for (const u of keymap) {
    const q = u.question_id.replace('managed_interactive_', '');
    if (!specs.has(q)) specs.set(q, recordSpec(q));
    let codes = null, src;
    if (u.auto_status === 'image-text-absent') { src = 'auto-image-text-absent'; codes = { response_status: 'image-text-absent' }; cov.auto_image++; }
    else if (u.auto_status === 'blank') { src = 'auto-blank'; const b = blankRecord(specs.get(q)); delete b.key; codes = { ...b, support: deriveSupport(b, specs.get(q)) }; cov.auto_blank++; }
    else if (final.has(u.key)) { const f = final.get(u.key); src = f.src; codes = { ...f.r, support: deriveSupport(f.r, specs.get(q)) }; delete codes.key; cov.coded++; }
    else { src = 'missing'; cov.missing++; }
    rows.push({ student_id: u.student_id, run_n: u.run_n, question_id: u.question_id, role: u.role, episode: u.episode, episodes: u.episodes, version_idx: u.version_idx, t: u.t, dev: u.dev, text_key: u.key, code_source: src, question_verdict: verdicts[q] || 'not-measured', codes });
  }
  return { rows, cov, specs, verdicts };
}

export function distributions({ rows, cov, specs, verdicts }) {
  const L = [];
  L.push('# C1: code distributions per question (final answers)');
  L.push('');
  L.push('Generated by `tools/flood-data/c1-merge.mjs`. Aggregates only: no text, no id. Denominator per question: students with a final answer (one learner run per student and question, as in C1-text-sizing.md). A count of 1 to 4 is written "fewer than 5"; a column whose header ends in " (n)" is a count column. Codes are pass 1 with adjudicated values where the adjudicator wrote them; empty answers are coded automatically (blank, or image-text-absent for a drawing with no text). The verdict is the question\'s agreement verdict (c1-agreement.mjs); a question "not reliably codable" is excluded from Stage D.');
  L.push('');
  L.push(`Coverage over all coded answer-versions (finals and settled episode answers): ${cov.units} in all; coded from a text ${cov.coded}; automatic blank ${cov.auto_blank}; automatic image-text-absent ${cov.auto_image}; **missing (no valid code yet) ${cov.missing}**. Adjudication lines applied ${cov.adjudication.applied}, rejected as invalid ${cov.adjudication.invalid}.`);
  L.push('');
  const T = (h, rs) => { L.push(`| ${h.join(' | ')} |`); L.push(`|${h.map(() => '---').join('|')}|`); for (const r of rs) L.push(`| ${r.join(' | ')} |`); L.push(''); };
  const finals = rows.filter((r) => r.role === 'final');
  const qs = [...specs.keys()].sort();
  const status = ['substantive', 'blank', 'dont-know', 'copied-prompt', 'refers-elsewhere', 'joke-or-refusal', 'non-english', 'image-text-absent'];
  const corr = ['correct', 'partially-correct', 'incorrect', 'off-topic-or-blank', 'cannot-tell'];
  L.push('## 1. Status and correctness');
  L.push('');
  T(['Q', 'verdict', 'students with a final (n)', 'missing code (n)', ...status.map((s) => `${s} (n)`), ...corr.map((c) => `${c} (n)`), 'low confidence (n)', 'personal info flagged (n)', 'technical problem (n)'],
    qs.map((q) => { const F = finals.filter((r) => r.question_id.endsWith(q)); const c = F.filter((r) => r.codes); const cnt = (f) => N(c.filter(f).length);
      return [q, verdicts[q] || 'not-measured', N(F.length), N(F.length - c.length), ...status.map((s) => cnt((r) => r.codes.response_status === s)), ...corr.map((x) => cnt((r) => r.codes.correctness === x)), cnt((r) => r.codes.coder_confidence === 'low'), cnt((r) => r.codes.flag_personal_info === true), cnt((r) => r.codes.reports_technical_problem === true)]; }));
  L.push('## 2. Claims, misconceptions, support and question fields');
  L.push('');
  for (const q of qs) {
    const spec = specs.get(q); const F = finals.filter((r) => r.question_id.endsWith(q) && r.codes && r.codes.claims); const d = F.length;
    L.push(`### ${q} (final answers with codes: ${N(d)})`);
    L.push('');
    const rs = [];
    for (const c of spec.claims) for (const s of ['asserted', 'hedged', 'denied', 'not-addressed']) { const n = F.filter((r) => r.codes.claims[c.id] === s).length; if (n) rs.push([`claim ${c.id}`, s, N(n), P(n, d)]); }
    for (const m of spec.misconceptions) { const n = F.filter((r) => r.codes.misconceptions.includes(m)).length; if (n) rs.push(['misconception', m, N(n), P(n, d)]); }
    for (const s of spec.support) { const n = F.filter((r) => r.codes.support === s).length; if (n) rs.push(['support', s, N(n), P(n, d)]); }
    for (const p of spec.parts) { const n = F.filter((r) => r.codes.completeness[p] === true).length; if (n) rs.push(['completeness part present', p, N(n), P(n, d)]); }
    for (const f of spec.qfields) for (const v of f.values) { const n = F.filter((r) => (f.multi ? (r.codes.question_fields[f.name] || []).includes(v) : r.codes.question_fields[f.name] === v)).length; if (n) rs.push([`${f.name}${f.monitored ? ' (monitored)' : ''}`, v, N(n), P(n, d)]); }
    if (rs.length) T(['field', 'value', 'final answers (n)', '% of coded finals'], rs); else { L.push('No codes yet.'); L.push(''); }
  }
  return L.join('\n') + '\n';
}

function main() {
  const a = process.argv.slice(2);
  const opt = (n) => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : null; };
  const root = opt('--root') || DEFAULT_ROOT;
  const m = merge({ root, pass: opt('--pass') || 'pass1', agreementDir: opt('--agreement') || 'pass1-vs-pass2' });
  const dir = join(root, 'codes', 'merged'); mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'answer-codes.jsonl'), m.rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  writeFileSync(join(dir, 'coverage.json'), JSON.stringify(m.cov, null, 1) + '\n');
  const md = distributions(m); writeFileSync(join(dir, 'distributions.md'), md);
  if (opt('--report')) writeFileSync(opt('--report'), md);
  const c = m.cov;
  console.log(`answer-versions ${c.units}: coded ${c.coded}, auto blank ${c.auto_blank}, auto image-text-absent ${c.auto_image}, missing ${c.missing}; adjudication lines ${c.adjudication.lines} (applied ${c.adjudication.applied}, invalid ${c.adjudication.invalid}, unknown key ${c.adjudication.unknownKey}); pass records valid ${c.pass_records.records}, invalid ${c.pass_records.invalid}`);
  console.log(`written: ${dir}${opt('--report') ? ` and ${opt('--report')}` : ''}`);
  process.exit(c.adjudication.invalid || c.adjudication.unknownKey || (a.includes('--require-complete') && c.missing) ? 1 : 0);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
