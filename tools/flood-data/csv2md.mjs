#!/usr/bin/env node
// Usage: node csv2md.mjs <file.csv> [--count col1,col2,...]
// Optional: --pivot rowcol1+rowcol2:colcol:valcol turns long rows into a table (missing cells 0); the value column is then a count column.
// Prints a markdown table. Columns named in --count are counts: their header gets " (n)" appended (the marker
// check-no-ids.mjs looks for) and any integer cell from 1 to 4 is printed as "fewer than 5".
import { readFileSync } from 'node:fs';
const [file, ...rest] = process.argv.slice(2);
const ci = rest.indexOf('--count');
const countCols = new Set(ci >= 0 ? rest[ci + 1].split(',') : []);
function parse(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (ch !== '\r') cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
let rows = parse(readFileSync(file, 'utf8'));
const oi = rest.indexOf('--cols');
if (oi >= 0) { const want = rest[oi + 1].split(','); const ix = want.map((w) => rows[0].indexOf(w)); rows = rows.map((r) => ix.map((i) => r[i] ?? '')); }
const pi = rest.indexOf('--pivot');
if (pi >= 0) {
  const [rc, cc, vc] = rest[pi + 1].split(':');
  const rcs = rc.split('+'); const h = rows[0];
  const ix = (n) => h.indexOf(n);
  const cols = []; const keys = []; const cell = new Map();
  for (const r of rows.slice(1)) {
    const c = r[ix(cc)]; const k = rcs.map((n) => r[ix(n)]).join('\u0000');
    if (!cols.includes(c)) cols.push(c);
    if (!keys.includes(k)) keys.push(k);
    cell.set(k + '\u0001' + c, r[ix(vc)]);
  }
  rows = [[...rcs, ...cols], ...keys.map((k) => [...k.split('\u0000'), ...cols.map((c) => cell.get(k + '\u0001' + c) ?? '0')])];
  for (const c of cols) countCols.add(c);
}
const head = rows[0];
const isCount = head.map((h) => countCols.has(h));
const esc = (s) => s.replace(/\|/g, '\\|');
const out = [];
out.push('| ' + head.map((h, i) => esc(h) + (isCount[i] ? ' (n)' : '')).join(' | ') + ' |');
out.push('|' + head.map(() => '---').join('|') + '|');
for (const r of rows.slice(1)) {
  out.push('| ' + head.map((_, i) => {
    const v = r[i] ?? '';
    if (isCount[i] && /^[1-4]$/.test(v.trim())) return 'fewer than 5';
    return esc(v);
  }).join(' | ') + ' |');
}
console.log(out.join('\n'));
