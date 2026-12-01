#!/usr/bin/env node
// P7 verification (plan 2026-12-01-006): the literature agents read pages
// through a fetch tool that summarises with a small model, so their "verbatim"
// quotations are claims. This script fetches each quotation's URL anonymously
// (GET, generic User-Agent, no cookies), extracts the text (HTML stripped; PDF
// through python3 -I and pypdf), and tests whether the quotation occurs after
// normalising case, whitespace, quotes, dashes and ellipses.
//   node scripts/pedagogy-quote-check.mjs <file.md>... > report.tsv
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { decodeEntities } from './pedagogy/lib.mjs';

const UA = 'Mozilla/5.0 (compatible; curriculum-reader)';
const norm = (s) => decodeEntities(s).toLowerCase().replace(/[‘’‚′`]/g, "'").replace(/[“”„″]/g, '"')
  .replace(/[‐-―−]/g, '-').replace(/…/g, '...').replace(/-\s*\n\s*/g, '').replace(/[^a-z0-9%]+/g, ' ').trim();
const cache = new Map();
const PDF_PY = `import sys, pypdf\nr=pypdf.PdfReader(sys.argv[1])\nprint('\\n'.join((p.extract_text() or '') for p in r.pages))`;

async function textOf(url) {
  if (cache.has(url)) return cache.get(url);
  let out = { status: null, text: '' };
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 40000);
    const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: ctl.signal, credentials: 'omit' });
    const buf = Buffer.from(await r.arrayBuffer()); clearTimeout(t);
    out.status = r.status;
    const type = r.headers.get('content-type') || '';
    if (/pdf/.test(type) || buf.subarray(0, 5).toString() === '%PDF-') {
      const dir = mkdtempSync(path.join(tmpdir(), 'qc-')); const f = path.join(dir, 'x.pdf'); writeFileSync(f, buf);
      const py = path.join(dir, 'x.py'); writeFileSync(py, PDF_PY);
      try { out.text = execFileSync('python3', ['-I', py, f], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { out.text = ''; }
    } else out.text = buf.toString('utf8').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ');
  } catch (e) { out = { status: e.name === 'AbortError' ? 'timeout' : 'error', text: '' }; }
  cache.set(url, out);
  return out;
}

const URL_RE = /https?:\/\/[^\s)<>|`"]+/g;
const rows = [];
const ANY = process.argv.includes('--any');
for (const file of process.argv.slice(2).filter((a) => !a.startsWith('--'))) {
  const lines = readFileSync(file, 'utf8').split('\n');
  let entry = '', lastUrl = null;
  for (const line of lines) {
    if (ANY && /^##\s/.test(line)) { entry = line.replace(/^#+\s*/, '').slice(0, 40); lastUrl = null; }
    const id = ANY ? null : /\b(M[WFRNIGX]-\d\d)\b/.exec(line); if (id && /^#|^\|\s*\*?\*?(Id|ID)|^###|^## |^\*\*M/.test(line)) { entry = id[1]; lastUrl = null; }
    else if (id && !entry) entry = id[1];
    const urls = (line.match(URL_RE) || []).map((u) => u.replace(/[.,;:]+$/, ''));
    if (ANY) {
      for (const q of line.matchAll(/["“]([^"”]{30,})["”]/g)) rows.push({ file: path.basename(file), entry, quote: q[1], url: urls[0] || lastUrl });
      if (urls.length) lastUrl = urls[urls.length - 1];
      continue;
    }
    if (!/quotation/i.test(line)) { if (urls.length) lastUrl = urls[urls.length - 1]; continue; }
    const q = /["“]([^"”]{12,})["”]/.exec(line);
    if (!q) continue;
    const url = urls[0] || lastUrl;
    rows.push({ file: path.basename(file), entry, quote: q[1], url });
    if (urls.length) lastUrl = urls[urls.length - 1];
  }
}
console.log(['file', 'entry', 'result', 'http', 'url', 'quote'].join('\t'));
for (const r of rows) {
  let result = 'no url', http = '';
  if (r.url) {
    const { status, text } = await textOf(r.url); http = status;
    const n = norm(text), qn = norm(r.quote.replace(/\[[^\]]*\]|\.\.\.|…/g, ' '));
    const parts = qn.split(/\s{2,}/).filter(Boolean);
    if (!text) result = 'unreachable';
    else if (n.includes(qn)) result = 'found';
    else {
      const w = qn.split(' '); let hit = 0, tot = 0;
      for (let i = 0; i + 5 <= w.length; i++) { tot++; if (n.includes(w.slice(i, i + 5).join(' '))) hit++; }
      const pct = tot ? Math.round((100 * hit) / tot) : 0;
      result = pct >= 80 ? `found with breaks (${pct}% of 5-word windows)` : `NOT FOUND (${pct}% of 5-word windows)`;
    }
  }
  console.log([r.file, r.entry, result, http, r.url ?? '', r.quote.slice(0, 160)].join('\t'));
}
