#!/usr/bin/env node
// Plan 015 unit C1 (coding harness): end-to-end smoke test with INVENTED texts only (the rubrics' own invented examples)
// and invented students. Reads no student data. Runs batch -> hand-written fake coder output -> validate -> agreement ->
// merge, plus a deliberately broken coder output that the validator must reject, and checks each step.
// Writes only under /Users/chaddorsey/hazbot-data/flood/analysis/c1-smoke/ (cleared first).
// Usage (from the repository root): node tools/flood-data/c1-smoke.mjs      exit 0 = every check passed
import { writeFileSync, mkdirSync, rmSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { loadRubrics, here, AN } from './c1-lib.mjs';
import { run } from './c1-batch.mjs';
import { readJsonl } from './c1-validate.mjs';
import { agreement } from './c1-agreement.mjs';
import { merge, blankRecord } from './c1-merge.mjs';
import { recordSpec, deriveSupport } from './c1-validate.mjs';

const ROOT = join(AN, 'c1-smoke');
rmSync(ROOT, { recursive: true, force: true }); mkdirSync(ROOT, { recursive: true });
const Qs = ['22268', '22269', '22295'];
const all = loadRubrics();
const rubrics = Object.fromEntries(Object.entries(all).filter(([k]) => [...Qs, '22300'].some((q) => k.endsWith(q))));
const ex = (q) => rubrics[`managed_interactive_${q}`].invented_examples.map((e) => e.text);

// ---- invented students and answers
const items = []; const T0 = Date.parse('2030-01-01T00:00:00Z');
const at = (s, k) => new Date(T0 + s * 3600e3 + k * 60e3).toISOString();
const S = Array.from({ length: 12 }, (_, i) => `smoke-${String(i + 1).padStart(2, '0')}`);
const mk = (student, q, type, versions, settledIdx, dev = false) => { const vs = versions.map((v, i) => ({ ...v, question_type: type, t: v.t })); items.push({ student_id: student, run_n: 1, question_id: `managed_interactive_${q}`, question_type: type, versions: vs, final: vs[vs.length - 1], settledIdx, dev }); };
S.forEach((s, i) => {
  const dev = i < 2;
  for (const q of Qs) {
    const t = ex(q);
    if (i < 10) {
      const text = q === '22268' && i === 1 ? 'INVENTED dev-only text: rain and time together' : t[i % 5];
      mk(s, q, 'open_response', [{ t: at(i, 5), answer_text: text }], [0], dev);
    } else if (i === 10) mk(s, q, 'open_response', [{ t: at(i, 5), answer_text: '   ' }], [0]);
    else mk(s, q, 'open_response', [{ t: at(i, 5), answer_text: t[1] }, { t: at(i, 30), answer_text: t[0] }], [0, 1]);
  }
  // the paired choice for 22295 (22300): option 3 for the first five, option 1 for the rest (so one text gets two keys)
  mk(s, '22300', 'multiple_choice', [{ t: at(i, 1), answer_json: JSON.stringify({ choice_ids: [i < 5 ? '3' : '1'] }) }], [0], dev);
});

const checks = []; const check = (name, ok) => { checks.push([name, !!ok]); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`); };
const hashDir = (d) => { const h = createHash('sha1'); const walk = (p) => { for (const f of readdirSync(p, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) { const fp = join(p, f.name); if (f.isDirectory()) walk(fp); else h.update(f.name).update(readFileSync(fp)); } }; walk(d); return h.digest('hex'); };

// ---- 1. batch (twice, for determinism)
const r1 = run({ root: ROOT, inputs: { rubrics, items }, size: 4, pilot: ['22268', '22295'], quiet: true });
const h1 = hashDir(join(ROOT, 'c1-batches'));
const r2 = run({ root: ROOT, inputs: { rubrics, items }, size: 4, pilot: ['22268', '22295'], quiet: true });
check('batch: identical bytes on two runs', h1 === hashDir(join(ROOT, 'c1-batches')));
const texts = readJsonl(join(ROOT, 'c1-batches', 'texts.jsonl')).rows;
check('batch: 22268 has 6 distinct texts (5 invented + 1 dev-only)', texts.filter((t) => t.question === '22268').length === 6);
check('batch: 22295 has 10 keys (5 texts x 2 paired choices)', texts.filter((t) => t.question === '22295').length === 10);
check('batch: the dev-only text is flagged and kept out of the pass-2 sample', texts.some((t) => t.dev_only && !t.in_pass2_sample) && !texts.some((t) => t.dev_only && t.in_pass2_sample));
check('batch: pass 1 covers every key', r2.man.pass1.texts === texts.length);
const lines = r2.man.pass1.batches.flatMap((b) => readJsonl(b.batch).rows);
check('batch: lines carry only key, question, text, paired_choice', lines.every((l) => Object.keys(l).every((k) => ['key', 'question', 'text', 'paired_choice'].includes(k))));
check('batch: 22295 lines carry the paired choice, others do not', lines.every((l) => (l.question === '22295') === !!l.paired_choice));
check('batch: at most 4 texts per batch (size 4), sizes within a question differ by at most one', Object.values(r2.man).every((m) => m.batches.every((b) => b.n <= 4 && m.batches.filter((c) => c.question === b.question).every((c) => Math.abs(c.n - b.n) <= 1))));
const keymap = readJsonl(join(ROOT, 'c1-batches', 'keymap.jsonl')).rows;
check('batch: keymap has the blank final as auto blank', keymap.some((u) => u.student_id === 'smoke-11' && u.auto_status === 'blank'));
check('batch: keymap has two settled episodes and the final for the reviser', keymap.filter((u) => u.student_id === 'smoke-12' && u.question_id.endsWith('22268')).length === 3);
check('batch: pilot pass 1 and pass 2 hold the same texts', JSON.stringify(r2.man['pilot-pass1'].batches.flatMap((b) => readJsonl(b.batch).rows.map((l) => l.key)).sort()) === JSON.stringify(r2.man['pilot-pass2'].batches.flatMap((b) => readJsonl(b.batch).rows.map((l) => l.key)).sort()));

// ---- 2. hand-written fake coder output: codes per invented example (what each example's `why` says)
const H = {
  22268: [
    { correctness: 'correct', claims: { 'ST-F-008': 'asserted', 'ST-F-007': 'asserted' }, reports_observation: true, names_source: 'simulation', compares_conditions: true, mechanism_stated: false, factors_named: ['rain-amount', 'storm-length'], single_cause_for_multi_factor: 'no', completeness: { P1: true, P2: true, P3: true }, question_fields: { relation_form: 'interaction' } },
    { correctness: 'partially-correct', claims: { 'ST-F-008': 'hedged' }, reports_observation: false, factors_named: ['rain-amount', 'storm-length'], single_cause_for_multi_factor: 'no', completeness: { P1: true }, question_fields: { relation_form: 'additive' } },
    { correctness: 'incorrect', claims: { 'ST-F-008': 'denied' }, misconceptions: ['MC-F-heavy-rain-always-floods'], reports_observation: false, factors_named: ['rain-amount'], single_cause_for_multi_factor: 'yes', question_fields: { relation_form: 'one-factor' } },
    { response_status: 'joke-or-refusal' },
    { correctness: 'cannot-tell', reports_observation: false, single_cause_for_multi_factor: 'no', coder_confidence: 'low', question_fields: { relation_form: 'no-relation-stated' } },
  ],
  22269: [
    { correctness: 'correct', claims: { 'ST-F-008': 'asserted' }, reports_observation: true, names_source: 'simulation', compares_conditions: true, factors_named: ['storm-length'], completeness: { P1: true, P2: true, P3: true }, question_fields: { durations_named_as_not_flooding: ['short'] } },
    { correctness: 'partially-correct', claims: { 'ST-F-008': 'asserted' }, reports_observation: false, factors_named: ['storm-length'], completeness: { P1: true }, question_fields: { durations_named_as_not_flooding: ['short', 'medium'] } },
    { correctness: 'incorrect', claims: { 'ST-F-008': 'denied' }, misconceptions: ['MC-F-heavy-rain-always-floods'], reports_observation: false, factors_named: ['rain-amount'], question_fields: { durations_named_as_not_flooding: ['none-all-flood'] } },
    { response_status: 'copied-prompt' },
    { correctness: 'cannot-tell', reports_observation: false, coder_confidence: 'low', question_fields: { durations_named_as_not_flooding: [] } },
  ],
  22295: [
    { correctness: 'correct', claims: { 'ST-F-013': 'asserted', 'ST-F-022': 'asserted', 'PROV-C8': 'asserted' }, reports_observation: true, names_source: 'simulation', factors_named: ['people-and-property'], ct_evidence: ['CT-2.1', 'CT-3.2'], completeness: { P1: true, P2: true, P3: true, P4: true }, question_fields: { risk_basis: 'both', area_named_in_text: 'gauge-3' } },
    { correctness: 'partially-correct', misconceptions: ['MC-R-risk-is-people-only'], reports_observation: false, factors_named: ['people-and-property'], completeness: { P1: true, P3: true }, question_fields: { risk_basis: 'population-only', area_named_in_text: 'gauge-3' } },
    { correctness: 'incorrect', misconceptions: ['MC-R-risk-is-flood-size-only'], reports_observation: true, names_source: 'simulation', completeness: { P1: true, P2: true }, question_fields: { risk_basis: 'exposure-or-extent-based', area_named_in_text: 'gauge-1' } },
    { response_status: 'copied-prompt', question_fields: { risk_basis: 'cannot-tell', area_named_in_text: 'none-stated' } },
    { correctness: 'cannot-tell', reports_observation: false, coder_confidence: 'low', coder_note: 'no area and no readable reason', question_fields: { risk_basis: 'cannot-tell', area_named_in_text: 'none-stated' } },
  ],
};
function code(line, variant) {
  const spec = recordSpec(line.question); const i = ex(line.question).indexOf(line.text);
  const h = i >= 0 ? H[line.question][i] : { correctness: 'partially-correct', claims: { 'ST-F-008': 'asserted' }, reports_observation: false, single_cause_for_multi_factor: 'no', question_fields: { relation_form: 'additive' } };
  const base = blankRecord(spec, h.response_status || 'substantive');
  if (!h.response_status) Object.assign(base, { correctness: 'cannot-tell' });
  const r = { ...base, ...h, key: line.key, claims: { ...base.claims, ...(h.claims || {}) }, completeness: { ...base.completeness, ...(h.completeness || {}) }, question_fields: { ...base.question_fields, ...(h.question_fields || {}) } };
  delete r.response_status; r.response_status = h.response_status || 'substantive';
  if (variant === 'B' && line.question === '22268' && i === 1) r.correctness = 'incorrect';            // a disagreement on correctness
  if (variant === 'B' && line.question === '22268' && i === 1) r.claims['ST-F-008'] = 'asserted';      // hedged vs asserted
  if (variant === 'B' && line.question === '22295' && i === 0) r.compares_conditions = true;            // a support disagreement (derived)
  const out = {}; for (const f of ['key', 'response_status', 'claims', 'misconceptions', 'other_idea_note', 'correctness', 'completeness', 'reports_observation', 'names_source', 'compares_conditions', 'mechanism_stated', 'factors_named', 'single_cause_for_multi_factor', 'ct_evidence', 'question_fields', 'coder_confidence', 'flag_personal_info', 'reports_technical_problem', 'coder_note']) out[f] = r[f];
  return out;
}
for (const [pass, variant] of [['pass1', 'A'], ['pass2', 'B'], ['pilot-pass1', 'A'], ['pilot-pass2', 'B']]) {
  for (const b of r2.man[pass].batches) { mkdirSync(join(b.output, '..'), { recursive: true }); writeFileSync(b.output, readJsonl(b.batch).rows.map((l) => JSON.stringify(code(l, variant))).join('\n') + '\n'); }
}

// ---- 3. validate (as the orchestrator would, through the command line)
const V = (args) => spawnSync(process.execPath, [join(here, 'c1-validate.mjs'), ...args], { encoding: 'utf8' });
for (const p of ['pass1', 'pass2', 'pilot-pass1', 'pilot-pass2']) { const v = V(['--pass', p, '--root', ROOT, '--require-all']); check(`validate ${p}: exit 0`, v.status === 0); if (v.status !== 0) console.log(v.stdout); }
// a broken output: one record quoting the text in a note, one value off the closed list, one key missing, one duplicated
const b0 = r2.man.pass1.batches.find((b) => b.question === '22268' && readJsonl(b.batch).rows.some((l) => l.text.split(' ').length >= 6));
const good = readJsonl(b0.output).rows; const bl = readJsonl(b0.batch).rows;
const brk = good.map((r) => ({ ...r }));
const long = bl.find((l) => l.text.split(' ').length >= 6); const bi = brk.findIndex((r) => r.key === long.key);
brk[bi].coder_note = `student says ${long.text.split(' ').slice(0, 6).join(' ')}`;
brk[bi === 0 ? 1 : 0].correctness = 'mostly-right';
Object.assign(brk[bi], { reports_observation: false, names_source: 'simulation' });                     // a source with no reported observation
brk.pop(); brk.push({ ...brk[0] });
const brokenPath = join(ROOT, 'broken-output.jsonl'); writeFileSync(brokenPath, brk.map((r) => JSON.stringify(r)).join('\n') + '\n');
const vb = V([b0.batch, brokenPath]);
check('validate broken output: exit 1', vb.status === 1);
for (const k of ['note-quotes-text', 'value-not-in-closed-list (correctness)', 'missing-key', 'duplicate-key', 'source-without-observation']) check(`validate broken output: reports ${k}`, vb.stdout.includes(k));
check('validate output prints no text', !bl.some((l) => vb.stdout.includes(l.text)));

// ---- 4. agreement
const ag = agreement({ root: ROOT, a: 'pass1', b: 'pass2' });
const q68 = ag.out.questions['22268'];
check('agreement: 22268 compared on the sample', q68 && q68.n > 0);
check('agreement: correctness disagreement found on 22268', ag.dis['22268'].some((d) => d.fields.correctness));
check('agreement: hedged vs asserted disagrees 4-way but agrees collapsed', ag.dis['22268'].some((d) => d.fields['claims.ST-F-008']) && q68.fields.find((f) => f.name === 'claims.ST-F-008 (hedged=asserted)').po === 1);
check('agreement: kappa, AC1, PABAK and marginals present', ['kappa', 'ac1', 'pabak', 'margA', 'margB'].every((k) => k in q68.fields.find((f) => f.name === 'correctness')));
check('agreement: derived support disagrees on 22295 (own run vs comparison) and coder_confidence is not compared', ag.dis['22295'].some((d) => d.fields.support && d.fields.support[0] === 'cites-own-run' && d.fields.support[1] === 'cites-comparison') && !ag.out.questions['22295'].fields.some((f) => f.name === 'coder_confidence'));
check('derive: support follows the parts (comparison, own run, given material, mechanism, assertion, none)', (() => { const sp = recordSpec('22295'); const b = { response_status: 'substantive', correctness: 'correct', reports_observation: true, names_source: 'none', compares_conditions: false, mechanism_stated: true };
  return deriveSupport({ ...b, compares_conditions: true }, sp) === 'cites-comparison' && deriveSupport(b, sp) === 'cites-own-run' && deriveSupport({ ...b, names_source: 'given-material' }, sp) === 'cites-given-material'
    && deriveSupport({ ...b, reports_observation: false }, sp) === 'mechanism-only' && deriveSupport({ ...b, reports_observation: false, mechanism_stated: false }, sp) === 'assertion-only' && deriveSupport({ ...b, correctness: 'off-topic-or-blank' }, sp) === 'none'; })());
check('agreement: 22269 identical passes give raw agreement 1', ag.out.questions['22269'].fields.every((f) => f.n === 0 || f.po === 1));
const ar = spawnSync(process.execPath, [join(here, 'c1-agreement.mjs'), '--root', ROOT], { encoding: 'utf8' });
check('agreement CLI: exit 0 and writes the disagreement list', ar.status === 0 && readJsonl(join(ROOT, 'c1-agreement', 'pass1-vs-pass2', 'disagreements', '22268.jsonl')).rows.length > 0);
const md = readFileSync(join(ROOT, 'c1-agreement', 'pass1-vs-pass2', 'agreement.md'), 'utf8');
check('agreement report holds no text and no key', !texts.some((t) => md.includes(t.text)) && !texts.some((t) => md.includes(t.key)));

// ---- 5. merge, with one adjudicated value
const dkey = ag.dis['22268'].find((d) => d.fields.correctness).key;
mkdirSync(join(ROOT, 'codes', 'adjudication'), { recursive: true });
writeFileSync(join(ROOT, 'codes', 'adjudication', '22268.jsonl'), JSON.stringify({ key: dkey, set: { correctness: 'partially-correct', 'claims.ST-F-008': 'asserted' } }) + '\n');
const mr = spawnSync(process.execPath, [join(here, 'c1-merge.mjs'), '--root', ROOT], { encoding: 'utf8' });
check('merge CLI: exit 0', mr.status === 0);
const merged = readJsonl(join(ROOT, 'codes', 'merged', 'answer-codes.jsonl')).rows;
check('merge: one row per keymap unit, none missing', merged.length === keymap.length && merged.every((r) => r.code_source !== 'missing'));
check('merge: the adjudicated value replaces pass 1', merged.filter((r) => r.text_key === dkey).every((r) => r.code_source === 'pass1+adjudicated' && r.codes.claims['ST-F-008'] === 'asserted'));
check('merge: blank final coded automatically', merged.some((r) => r.student_id === 'smoke-11' && r.code_source === 'auto-blank' && r.codes.correctness === 'off-topic-or-blank'));
check('merge: the reviser has a settled version coded differently from the final', (() => { const m = merged.filter((r) => r.student_id === 'smoke-12' && r.question_id.endsWith('22268')); return m.length === 3 && m[0].codes.correctness !== m[2].codes.correctness; })());
check('merge: codes carry the derived support', merged.every((r) => r.code_source === 'auto-image-text-absent' || (r.codes && typeof r.codes.support === 'string')));
check('merge: the question verdict from agreement is attached', merged.every((r) => r.question_verdict !== 'not-measured'));
const bad = { key: texts.find((t) => t.question === '22269').key, set: { correctness: 'brilliant' } };
writeFileSync(join(ROOT, 'codes', 'adjudication', '22269.jsonl'), JSON.stringify(bad) + '\n');
check('merge: an invalid adjudication is rejected (exit 1)', spawnSync(process.execPath, [join(here, 'c1-merge.mjs'), '--root', ROOT], { encoding: 'utf8' }).status === 1);

const failed = checks.filter(([, ok]) => !ok).length;
console.log(`${checks.length - failed} of ${checks.length} checks passed`);
process.exit(failed ? 1 : 0);
