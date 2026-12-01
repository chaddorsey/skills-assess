#!/usr/bin/env node
// P2 (plan 2026-12-01-006): resolve every `not fetched` row of the URL register.
// Anonymous, read-only: GET or HEAD, no cookies, a generic User-Agent, no login,
// nothing sent but the request line and headers (owner decisions D1-D3, 2026-12-01).
// Every request is appended to docs/pedagogy/fetch-log.tsv.
//   node scripts/pedagogy-fetch.mjs [--limit N]
// Kinds and what is done (no request is made for the first two):
//   page infrastructure  -> excluded (analytics, logging, fonts, scripts: not a source;
//                           a request to a logging endpoint could write to it)
//   survey               -> excluded (opening a survey form starts a response on the host)
//   google doc or drive  -> anonymous export (Docs: export?format=txt; Drive files:
//                           uc?export=download), redirects not followed; a redirect to a
//                           sign-in page means `owner to export`
//   pdf, project page    -> GET, saved under docs/inputs/teacher/<module>/
//   everything else      -> HEAD (GET if HEAD is refused), status only
import { writeFileSync, mkdirSync, appendFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT, STORE, PED, readJson } from './pedagogy/lib.mjs';

const UA = 'Mozilla/5.0 (compatible; curriculum-reader)';
const LOG = path.join(PED, 'fetch-log.tsv');
const SRC = path.join(STORE, 'sources.json');
const SAVE_KINDS = ['google doc or drive', 'pdf', 'project page'];
const MAX_BYTES = 15 * 1024 * 1024;

const log = (method, url, status, bytes, saved, note = '') => {
  if (!existsSync(LOG)) writeFileSync(LOG, 'time\tmethod\turl\tstatus\tbytes\tsaved\tnote\n');
  appendFileSync(LOG, [new Date().toISOString(), method, url.replace(/\s/g, ' '), status, bytes, saved || '', note].join('\t') + '\n');
};

async function request(method, url, manual = false) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 30000);
  try {
    const r = await fetch(url, { method, redirect: manual ? 'manual' : 'follow', headers: { 'User-Agent': UA }, signal: ctl.signal, credentials: 'omit' });
    const buf = method === 'GET' ? Buffer.from(await r.arrayBuffer()) : Buffer.alloc(0);
    return { status: r.status, location: r.headers.get('location'), type: r.headers.get('content-type') || '', buf, finalUrl: r.url };
  } catch (e) { return { status: null, error: e.name === 'AbortError' ? 'timeout' : e.message, buf: Buffer.alloc(0) }; }
  finally { clearTimeout(t); }
}

const gdocExport = (u) => {
  let m;
  if ((m = /docs\.google\.com\/document\/d\/([\w-]+)/.exec(u))) return { id: m[1], url: `https://docs.google.com/document/d/${m[1]}/export?format=txt`, ext: 'txt' };
  if ((m = /docs\.google\.com\/presentation\/d\/([\w-]+)/.exec(u))) return { id: m[1], url: `https://docs.google.com/presentation/d/${m[1]}/export/txt`, ext: 'txt' };
  if ((m = /docs\.google\.com\/spreadsheets\/d\/([\w-]+)/.exec(u))) return { id: m[1], url: `https://docs.google.com/spreadsheets/d/${m[1]}/export?format=csv`, ext: 'csv' };
  if ((m = /drive\.google\.com\/drive\/(?:u\/\d\/)?folders\/([\w-]+)/.exec(u))) return { id: m[1], url: `https://drive.google.com/drive/folders/${m[1]}`, ext: 'html', folder: true };
  if ((m = /drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/.exec(u))) {
    const rk = /resourcekey=([\w-]+)/.exec(u);
    return { id: m[1], url: `https://drive.google.com/uc?export=download&id=${m[1]}${rk ? `&resourcekey=${rk[1]}` : ''}`, ext: 'bin' };
  }
  return null;
};
const extFor = (type, fallback) => (/pdf/.test(type) ? 'pdf' : /html/.test(type) ? 'html' : /plain/.test(type) ? 'txt' : /csv/.test(type) ? 'csv' : fallback);
const slug = (u) => u.replace(/^https?:\/\//, '').replace(/\.(pdf|html?)$/i, '').replace(/[^A-Za-z0-9.-]+/g, '_').slice(0, 90);

async function resolve(row) {
  const mod = row.modules.length === 1 ? row.modules[0] : 'shared';
  const dir = path.join(ROOT, 'docs', 'inputs', 'teacher', mod);
  if (row.kind === 'page infrastructure') return { state: 'excluded', note: 'page infrastructure (analytics, logging, fonts, scripts), not a source; no request made' };
  if (row.kind === 'survey') return { state: 'excluded', note: 'a survey form; opening it starts a response on the host; no request made' };
  const url = row.url.trim().replace(/\n/g, '');
  if (row.kind === 'google doc or drive') {
    const g = gdocExport(url);
    if (!g) return { state: 'not available', note: 'no anonymous export form known for this Google URL; no request made' };
    const r = await request('GET', g.url, true);
    log('GET', g.url, r.status ?? r.error, r.buf.length, '', `export of ${row.id}`);
    if (r.status >= 300 && r.status < 400) {
      const loc = r.location || '';
      if (/accounts\.google\.com|ServiceLogin|signin/.test(loc)) return { state: 'owner to export', http_status: r.status, note: `anonymous export redirects to sign-in (${g.url})` };
      // Docs exports redirect once to a content host; follow that one hop.
      const r2 = await request('GET', loc, true);
      log('GET', loc, r2.status ?? r2.error, r2.buf.length, '', `redirect target for ${row.id}`);
      if (r2.status === 200) return save(row, dir, `gdoc-${g.id}`, r2, g.ext);
      if (/accounts\.google\.com|ServiceLogin/.test(r2.location || '')) return { state: 'owner to export', http_status: r2.status, note: 'export redirects to sign-in' };
      return { state: 'not available', http_status: r2.status ?? 'no response', note: `export redirect target returned ${r2.status ?? r2.error}` };
    }
    if (r.status === 200) {
      if (/html/.test(r.type) && /accounts\.google\.com|Sign in/.test(r.buf.toString('utf8', 0, 20000)) && !g.folder) return { state: 'owner to export', http_status: 200, note: 'export returned a sign-in page' };
      return save(row, dir, `gdoc-${g.id}`, r, g.ext);
    }
    if (r.status === 401 || r.status === 403) return { state: 'owner to export', http_status: r.status, note: 'anonymous export refused' };
    return { state: 'not available', http_status: r.status ?? 'no response', note: r.error || 'anonymous export failed' };
  }
  if (SAVE_KINDS.includes(row.kind)) {
    const r = await request('GET', url);
    log('GET', url, r.status ?? r.error, r.buf.length, '', row.id);
    if (r.status === 200) return save(row, dir, slug(url), r, 'html');
    return { state: 'not available', http_status: r.status ?? 'no response', note: r.error || '' };
  }
  let r = await request('HEAD', url);
  log('HEAD', url, r.status ?? r.error, 0, '', row.id);
  if (!(r.status >= 200 && r.status < 400)) {
    r = await request('GET', url);
    log('GET', url, r.status ?? r.error, r.buf.length, '', `${row.id} (HEAD refused)`);
  }
  if (r.status >= 200 && r.status < 400) return { state: 'fetched, not read', http_status: r.status, note: 'status only; content not examined' };
  return { state: 'not available', http_status: r.status ?? 'no response', note: r.error || '' };
}

function save(row, dir, base, r, fallbackExt) {
  if (r.buf.length > MAX_BYTES) return { state: 'fetched, not read', http_status: r.status, note: `${r.buf.length} bytes, over the ${MAX_BYTES} byte cap; not saved` };
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${base}.${extFor(r.type, fallbackExt)}`);
  writeFileSync(file, r.buf);
  const local = path.relative(ROOT, file).split(path.sep).join('/');
  log('SAVE', row.url, r.status, r.buf.length, local, row.id);
  return { state: 'fetched, not read', http_status: r.status, local, note: 'saved; not yet read' };
}

const data = readJson(SRC);
const todo = data.sources.filter((r) => r.state === 'not fetched');
const lim = process.argv.includes('--limit') ? Number(process.argv[process.argv.indexOf('--limit') + 1]) : Infinity;
const queue = todo.slice(0, lim);
let done = 0;
async function worker() {
  while (queue.length) {
    const row = queue.shift();
    const res = await resolve(row);
    Object.assign(row, { http_status: null, local: row.local ?? null, note: '' }, res);
    if (++done % 25 === 0) { writeFileSync(SRC, JSON.stringify(data, null, 1) + '\n'); console.log(done); }
  }
}
await Promise.all(Array.from({ length: 5 }, worker));
writeFileSync(SRC, JSON.stringify(data, null, 1) + '\n');
execFileSync('node', [path.join(ROOT, 'scripts', 'pedagogy-sources.mjs')], { stdio: 'inherit' });
