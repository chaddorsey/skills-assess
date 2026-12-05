#!/usr/bin/env node
// Disclosure check for repository files built from the flood student data.
//
// Usage:
//   node tools/flood-data/check-no-ids.mjs <selection.json> <file.md|file.json> [more files ...]
//   node tools/flood-data/check-no-ids.mjs <selection.json> --self-test
//
// <selection.json> is /Users/chaddorsey/hazbot-data/flood/flood-2517-completers-selection.json (read, never copied).
// Exit codes: 0 no findings; 1 at least one finding; 2 usage or unreadable input.
//
// What it flags (it prints the kind and the line number, never the offending text):
//   student-id   a student id from selection.student_ids, as a whole number token
//                (thousands commas between digits are removed before matching, so "1,352,086" is caught)
//   class-id     a class id (keys of selection.class_enrollment, values of selection.class_batches), whole token
//   endpoint     a run_remote_endpoint-looking URL (contains external_activity_data, or a dataservice path)
//   uuid         any UUID (Activity Player session ids and learner run keys are UUIDs)
//   small-count  in a markdown table, a cell that is an integer 1..4 in a COUNT column
//
// Count-column convention: a markdown table column is a count column when its header text ends with " (n)"
// (tools/flood-data/csv2md.mjs adds the marker and prints small cells as "fewer than 5").
//
// Limits (state them where the output is used):
//   - Counts in prose, in non-marked columns, or in JSON are not checked for the 1..4 rule.
//   - Complementary disclosure (a suppressed cell recoverable from a total) is not detected.
//   - A class id or student id that equals an ordinary number in the text (a 5-digit count, say) is a false
//     positive; a human decides. Numbers with a thousands separator are normalised first, which can add more.
//   - It cannot detect a student's sentence. That is checked by review.
import { readFileSync } from 'node:fs';

export function loadSelection(path) {
  const sel = JSON.parse(readFileSync(path, 'utf8'));
  const students = new Set((sel.student_ids ?? []).map(String));
  const classes = new Set([
    ...Object.keys(sel.class_enrollment ?? {}),
    ...(sel.class_batches ?? []).flat().map(String),
  ]);
  return { students, classes };
}

const UUID = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i;
const ENDPOINT = /(external_activity_data|\/dataservice\/)/i;

function splitRow(line) {
  const t = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return t.split(/(?<!\\)\|/).map((c) => c.trim());
}

export function checkText(text, sel) {
  const findings = [];
  const lines = text.split('\n');
  let countCols = null; // indexes of count columns for the table being read
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const ln = i + 1;
    const norm = line.replace(/(\d),(?=\d{3}(?!\d))/g, '$1');
    for (const tok of norm.match(/\d+/g) ?? []) {
      if (sel.students.has(tok)) findings.push({ ln, kind: 'student-id' });
      else if (sel.classes.has(tok)) findings.push({ ln, kind: 'class-id' });
    }
    if (UUID.test(line)) findings.push({ ln, kind: 'uuid' });
    if (ENDPOINT.test(line)) findings.push({ ln, kind: 'endpoint' });
    const isRow = /^\s*\|.*\|\s*$/.test(line);
    if (!isRow) { countCols = null; continue; }
    const cells = splitRow(line);
    if (cells.every((c) => /^:?-{3,}:?$/.test(c))) continue; // separator row
    if (countCols === null) { // header row
      countCols = cells.map((c, idx) => (/\(n\)\s*$/.test(c) ? idx : -1)).filter((x) => x >= 0);
      continue;
    }
    for (const idx of countCols) {
      if (/^[1-4]$/.test((cells[idx] ?? '').trim())) findings.push({ ln, kind: 'small-count' });
    }
  }
  return findings;
}

function selfTest(sel) {
  const sid = [...sel.students][0]; const cid = [...sel.classes][0];
  const cases = [
    ['student id', `x ${sid} y`, 'student-id', true],
    ['student id with commas', `x ${Number(sid).toLocaleString('en-US')} y`, 'student-id', true],
    ['class id', `class ${cid}`, 'class-id', true],
    ['endpoint', 'https://learn.concord.org/dataservice/external_activity_data/abc', 'endpoint', true],
    ['uuid', 'session 123e4567-e89b-12d3-a456-426614174000', 'uuid', true],
    ['small count in count column', '| a (n) | b |\n|---|---|\n| 3 | 3 |', 'small-count', true],
    ['small count in plain column', '| a (n) | b |\n|---|---|\n| 30 | 3 |', 'small-count', false],
    ['fewer than 5', '| a (n) |\n|---|\n| fewer than 5 |', 'small-count', false],
    ['clean', '| a (n) |\n|---|\n| 805,717 |\n307 students', 'student-id', false],
  ];
  let bad = 0;
  for (const [name, text, kind, expect] of cases) {
    const got = checkText(text, sel).some((f) => f.kind === kind);
    if (got !== expect) { bad++; console.error(`self-test FAIL: ${name}`); }
  }
  console.log(bad ? `self-test: ${bad} failed` : `self-test: ${cases.length} cases passed`);
  return bad ? 1 : 0;
}

const isMain = import.meta.url === new URL(process.argv[1], 'file:///').href || process.argv[1]?.endsWith('check-no-ids.mjs');
if (isMain) {
  const [selPath, ...files] = process.argv.slice(2);
  if (!selPath || files.length === 0) {
    console.error('usage: check-no-ids.mjs <selection.json> <file ...> | --self-test');
    process.exit(2);
  }
  let sel;
  try { sel = loadSelection(selPath); } catch (e) { console.error(`cannot read selection: ${e.message}`); process.exit(2); }
  if (files[0] === '--self-test') process.exit(selfTest(sel));
  let total = 0;
  for (const f of files) {
    let text;
    try { text = readFileSync(f, 'utf8'); } catch (e) { console.error(`cannot read ${f}: ${e.message}`); process.exit(2); }
    const found = checkText(text, sel);
    for (const x of found) console.log(`${f}:${x.ln}: ${x.kind}`);
    total += found.length;
    console.log(`${f}: ${found.length} finding(s)`);
  }
  process.exit(total ? 1 : 0);
}
