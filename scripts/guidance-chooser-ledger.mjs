#!/usr/bin/env node
// Plan 033, unit C1 (docs/completion/033-C1.md): the chooser route's calls, read FROM THE LEDGER (the local D1 database
// the trial's server wrote to) and written into the completion note as a table. Nothing here is typed by hand, and
// nothing here reads a key: it asks the local database through Wrangler, exactly as a person would.
//
//   node scripts/guidance-chooser-ledger.mjs --state <persist folder>            the table, on standard output
//   node scripts/guidance-chooser-ledger.mjs --state <persist folder> --write    also put it in docs/completion/033-C1.md
//                                                                                (between the two LEDGER markers) and
//                                                                                keep the rows in 033-C1-ledger.json
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NOTE = path.join(ROOT, 'docs/completion/033-C1.md');
const JSON_OUT = path.join(ROOT, 'docs/completion/033-C1-ledger.json');
const START = '<!-- LEDGER:START (written by scripts/guidance-chooser-ledger.mjs; do not edit by hand) -->';
const END = '<!-- LEDGER:END -->';
const SQL = "SELECT id, provider, status, http_status, request_id, input_tokens, output_tokens, micro_usd, at FROM guidance_ledger WHERE provider = 'openai' ORDER BY id";

export function table(rows) {
  const lines = ['| # | Provider | Outcome | HTTP status | Request ID | Input tokens | Output tokens |', '|---:|---|---|---:|---|---:|---:|'];
  rows.forEach((r, i) => lines.push(`| ${i + 1} | ${r.provider} | ${r.status} | ${r.http_status ?? '—'} | ${r.request_id ? `\`${r.request_id}\`` : '—'} | ${r.input_tokens ?? '—'} | ${r.output_tokens ?? '—'} |`));
  const n = (k) => rows.map((r) => r[k]).filter((x) => typeof x === 'number');
  const max = (k) => (n(k).length > 0 ? Math.max(...n(k)) : '—');
  const sum = (k) => n(k).reduce((a, b) => a + b, 0);
  lines.push('', `Calls counted: **${rows.length}**. HTTP 200: ${rows.filter((r) => r.http_status === 200).length}. With a request ID: ${rows.filter((r) => r.request_id).length}. Outcomes: ${[...new Set(rows.map((r) => r.status))].sort().map((s) => `${s} ${rows.filter((r) => r.status === s).length}`).join(', ') || 'none'}.`);
  lines.push(`Largest input: ${max('input_tokens')} tokens (limit 4,000). Largest output: ${max('output_tokens')} tokens (limit 600). Totals: ${sum('input_tokens')} in, ${sum('output_tokens')} out.`);
  return lines.join('\n');
}

function main(argv) {
  const opt = (flag) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : undefined);
  const state = opt('--state');
  if (!state) {
    console.error('guidance-chooser-ledger: --state <the folder the trial server was started with as --persist-to> is needed');
    return 1;
  }
  const r = spawnSync('npx', ['wrangler', 'd1', 'execute', 'skills-assess', '--local', '--persist-to', path.resolve(state), '--json', '--command', SQL], { cwd: path.join(ROOT, 'apps/activity'), encoding: 'utf8' });
  let rows;
  try {
    rows = JSON.parse(r.stdout)[0].results;
  } catch {
    console.error('guidance-chooser-ledger: the ledger could not be read');
    return 1;
  }
  const text = table(rows);
  console.log(text);
  if (argv.includes('--write')) {
    const note = readFileSync(NOTE, 'utf8');
    const a = note.indexOf(START);
    const b = note.indexOf(END);
    if (a < 0 || b < a) {
      console.error(`guidance-chooser-ledger: ${path.relative(ROOT, NOTE)} has no LEDGER markers`);
      return 1;
    }
    writeFileSync(NOTE, `${note.slice(0, a)}${START}\n${text}\n${note.slice(b)}`);
    writeFileSync(JSON_OUT, JSON.stringify(rows.map(({ at: _at, ...x }) => x), null, 2) + '\n');
  }
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
