// Plan 018, unit W0: the flood scaffolding wording table, its generator and its review sheet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { AUTHORED, COMMON, COMMON_TS_OUT, TS_OUT, build, checkCommitted, checkCommon, checkTable, renderSheet, renderTs, rowLine, run, wordsOfCell } from './pedagogy-scaffold-wording.mjs';

const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const doc = () => JSON.parse(read(AUTHORED));
const DRAFTING = 'docs/pedagogy/review/flood-scaffold-wording-2026-12-05.md';

// Every row of every "| Id |" table of a sheet, by its column names (the drafting sheet's and the generated one's).
const COLS = { Id: 'id', 'Gap (concept id)': 'gap', 'Where and when': 'where', 'Draft (A)': 'a', 'Alternative (B)': 'b', Source: 'source', 'Source; picture and licence status': 'source', Flag: 'flag', Status: 'status', "Owner's answer": 'answer' };
function sheetRows(text) {
  const out = [];
  let hdr = null;
  for (const l of text.split('\n')) {
    if (l.startsWith('| Id |')) { hdr = l.trim().slice(1, -1).split('|').map((c) => c.trim()); continue; }
    if (!l.startsWith('|')) { hdr = null; continue; }
    if (!hdr || l.startsWith('|---') || !l.startsWith('| W')) continue;
    const cells = l.trim().slice(1, -1).split('|').map((c) => c.trim());
    assert.equal(cells.length, hdr.length, l.slice(0, 60));
    out.push(Object.fromEntries(hdr.map((h, i) => [COLS[h], cells[i]])));
  }
  return out;
}

test('the generated sheet reproduces the drafting sheet\'s 88 rows: ids, where, gap, A, B, source and flag, in order', () => {
  const hand = sheetRows(read(DRAFTING));
  const gen = sheetRows(read(doc().sheet));
  assert.equal(hand.length, 88);
  assert.equal(gen.length, 88);
  const keys = ['id', 'where', 'gap', 'a', 'b', 'source', 'flag'];
  const pick = (r) => Object.fromEntries(keys.map((k) => [k, r[k] ?? null]));
  assert.deepEqual(gen.map(pick), hand.map(pick));
  assert.ok(hand.every((r) => r.answer === ''), 'the drafting sheet is unfilled');
  assert.ok(gen.every((r) => r.answer === ''), 'the generated sheet leaves a blank for the owner');
  assert.deepEqual(gen.map((r) => r.id), doc().rows.map((r) => r.id));
});

test('two renders, and two command-line runs into fresh directories, give identical bytes; the committed outputs are current', () => {
  const a = build();
  const b = build();
  assert.equal(a.ts, b.ts);
  assert.equal(a.sheet, b.sheet);
  const outs = [];
  for (let i = 0; i < 2; i++) {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'w0-'));
    run(undefined, dir);
    outs.push([readFileSync(path.join(dir, TS_OUT), 'utf8'), readFileSync(path.join(dir, a.doc.sheet), 'utf8')]);
  }
  assert.deepEqual(outs[0], outs[1]);
  assert.deepEqual(checkCommitted(), []);
  execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'pedagogy-scaffold-wording.mjs'), '--check']);
});

test('statuses: D16 withdraws the opening\'s two "Why?" rows (kept, with the owner\'s words); ten rows only reuse approved words; nothing is approved yet', () => {
  const d = doc();
  const by = (s) => d.rows.filter((r) => r.status === s).map((r) => r.id);
  assert.deepEqual(by('withdrawn'), ['W1-opening-know-why', 'W1-opening-wonder-why']);
  for (const r of d.rows.filter((x) => x.status === 'withdrawn')) {
    assert.match(r.withdrawn.answer, /g5-why-opening \(D16\)/);
    assert.equal(r.withdrawn.note, 'If we already have three questions in the opening, we don\'t need a "Why?" there.');
  }
  assert.equal(by('approved-reuse').length, 10);
  assert.deepEqual(by('approved'), []);
  assert.equal(by('draft').length, 76);
  assert.ok(d.rows.every((r) => r.status !== 'approved-reuse' || r.reuses.file), 'each reuse cites its source');
});

test('a row marked approved without approvedBy naming the sheet and the answer fails the check', () => {
  const d = doc();
  const r = d.rows.find((x) => x.id === 'W1-why-prompt');
  r.status = 'approved';
  assert.ok(checkTable(d).some((e) => /W1-why-prompt: approved with no approvedBy naming the sheet and the answer/.test(e)));
  r.approvedBy = { sheet: 'docs/pedagogy/review/flood-scaffold-wording-table-2026-12-05.md', answer: '' };
  assert.ok(checkTable(d).some((e) => /W1-why-prompt: approved with no approvedBy/.test(e)));
  r.approvedBy.answer = 'approve A';
  assert.deepEqual(checkTable(d), []);
});

test('the check refuses: a forbidden word, a reuse that is not the cited string, statement words copied in, a withdrawn row with no reason, words that differ from the draft cell, a repeated id', () => {
  const mut = (fn, re) => { const d = doc(); fn(d); assert.ok(checkTable(d).some((e) => re.test(e)), String(re)); };
  mut((d) => { const r = d.rows.find((x) => x.id === 'W1-reply-label'); r.a = '"Your fair reason"'; r.text = 'Your fair reason'; }, /forbidden word "fair"/);
  mut((d) => { d.rows.find((x) => x.id === 'W1-saved').text = 'Saved!'; }, /W1-saved: "Saved!" is not in apps\/activity\/src\/features\/flood-words.ts/);
  mut((d) => { const r = d.rows.find((x) => x.id === 'W13-risk-013'); r.text = 'Risk is higher where a flood is likely and there is more to lose.'; }, /W13-risk-013: a statement's words are copied/);
  mut((d) => { d.rows.find((x) => x.id === 'W13-risk-013').statement = 'ST-F-040'; }, /ST-F-040 is not an approved flood statement/);
  mut((d) => { delete d.rows.find((x) => x.id === 'W1-opening-know-why').withdrawn; }, /W1-opening-know-why: withdrawn with no answer and note/);
  mut((d) => { d.rows.find((x) => x.id === 'W1-why-prompt').text = 'Why do you think so?'; }, /W1-why-prompt: text and parts are not what the draft cell holds/);
  mut((d) => { d.rows.push({ ...d.rows[0] }); }, /row id W1-why-prompt appears twice/);
  mut((d) => { d.sheet = d.drafting; }, /must be a new file/);
});

test('amendment 2026-12-05 (W0): placeConfirmedBy needs an owner, a date and a source, and only on an approved-reuse row; the table carries placeConfirmed', () => {
  const ok = { by: 'the owner (Chad Dorsey)', date: '2026-12-05', source: 'verbatim words' };
  const mut = (id, p, re) => { const d = doc(); d.rows.find((x) => x.id === id).placeConfirmedBy = p; const errs = checkTable(d); if (re) assert.ok(errs.some((e) => re.test(e)), String(re)); else assert.deepEqual(errs, []); };
  mut('W1-saved', { by: ok.by, date: ok.date }, /W1-saved: placeConfirmedBy with no source/);
  mut('W1-saved', { ...ok, source: '  ' }, /W1-saved: placeConfirmedBy with no source/);
  mut('W1-saved', { source: 'x' }, /W1-saved: placeConfirmedBy with no owner and date/);
  mut('W1-why-prompt', ok, /W1-why-prompt: placeConfirmedBy on a row that is draft/);
  mut('W1-saved', ok, null);
  const d = doc();
  d.rows.find((x) => x.id === 'W13-risk-013').placeConfirmedBy = ok;
  assert.match(renderTs(d), /"id":"W13-risk-013"[^\n]*"placeConfirmed":true/);
  assert.equal((renderTs(doc()).match(/"placeConfirmed":false/g) || []).length, 88);
});

test('words of a draft cell: one quoted string is text; several are parts; a bold decision has none', () => {
  assert.deepEqual(wordsOfCell('"Why?"'), { text: 'Why?', parts: [] });
  assert.deepEqual(wordsOfCell('Title: "Levees". Text: "Levees are high barriers."'), { text: null, parts: ['Levees', 'Levees are high barriers.'] });
  assert.deepEqual(wordsOfCell('**No words.** A gloss would state "x".'), { text: null, parts: [] });
  // The generated TypeScript carries only id, status, text, parts and statement.
  const ts = renderTs(doc());
  assert.ok(!ts.includes('"where"') && !ts.includes('"source"') && !ts.includes('"b"'));
  assert.match(renderSheet(doc()), /\*\*Counts\.\*\* 88 rows: 76 draft, 0 approved, 10 approved-reuse, 2 withdrawn\./);
});

// Plan 019, unit A5 (option (b)): the common table is a list of ids; each of its rows is the flood row, byte for byte.
test('A5: every common row is byte-equal to its flood row, in the generated tables and in the authored document', () => {
  const common = JSON.parse(read(COMMON));
  const floodTs = read(TS_OUT);
  const commonTs = read(COMMON_TS_OUT);
  const lineOf = (ts, id) => ts.split('\n').filter((l) => l.startsWith(`  {"id":${JSON.stringify(id)},`));
  const byId = new Map(doc().rows.map((r) => [r.id, r]));
  assert.ok(common.ids.length > 0);
  for (const id of common.ids) {
    const f = lineOf(floodTs, id);
    assert.equal(f.length, 1, id);
    assert.deepEqual(lineOf(commonTs, id), f, id);
    assert.equal(rowLine(byId.get(id)), f[0], id);
  }
  // Exactly the listed rows, in the list's order; the flood table keeps every row.
  assert.deepEqual(commonTs.split('\n').filter((l) => l.startsWith('  {"id":')).map((l) => JSON.parse(l.trim().slice(0, -1)).id), common.ids);
  assert.equal(floodTs.split('\n').filter((l) => l.startsWith('  {"id":')).length, doc().rows.length);
});

test('A5: the common list refuses an id the flood table does not hold, a repeated id, and another source', () => {
  const d = doc();
  const ok = JSON.parse(read(COMMON));
  assert.deepEqual(checkCommon(ok, d), []);
  assert.ok(checkCommon({ ...ok, ids: [...ok.ids, 'W1-nope'] }, d).some((e) => /common id "W1-nope" is not a row/.test(e)));
  assert.ok(checkCommon({ ...ok, ids: [...ok.ids, ok.ids[0]] }, d).some((e) => /appears twice/.test(e)));
  assert.ok(checkCommon({ ...ok, from: 'x.json' }, d).some((e) => /"from" is "x.json"/.test(e)));
});
