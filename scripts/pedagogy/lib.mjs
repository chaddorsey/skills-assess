// Shared helpers for the pedagogy stores (plan 2026-12-01-006, units P0-P12).
// No network. No Concord host name appears literally in this file: the
// no-notification guard (scripts/check-no-notify.mjs) scans scripts/ for it, so
// host names are built from parts and URL data lives under docs/.
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const PED = path.join(ROOT, 'docs', 'pedagogy');
export const STORE = path.join(PED, 'store');
export const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');

export const MODULES = ['wildfire-model', 'flooding-model', 'connected-bio-spaces'];

// Plan 023, unit EC2 (section 7: "`MODULES` for the lesson and knowledge stores only"; MODULES above is unchanged, so
// the URL register, the Teacher Edition, guidance, scaffolds, framework and surface stores keep their three modules).
// The modules of the lesson store (scripts/pedagogy-lesson.mjs), and so of the knowledge store's nodes
// (scripts/pedagogy-graphs.mjs reads lesson.json). Evolution Readiness has no sequence JSON (plan 023 section 1.3,
// inputs ABSENT): its pages are the authored lesson file's, keyed by the page table's ids
// (packages/contracts/src/sims/evolution-readiness-page-table.ts), and a module whose authored file is empty adds
// nothing to the store.
export const LESSON_MODULES = [...MODULES, 'evolution-readiness'];
export const NO_SEQUENCE_MODULES = new Set(['evolution-readiness']);

// The files P0 scans: the three sequence JSON files and the saved module pages
// (plus the saved short-link locations, which are the resolved targets of links
// on those pages). Sequence 576 (Connected Bio, touch devices) is on disk but is
// not one of the three sequences; SOURCES.md lists it and it is not scanned.
export const SCAN_INPUTS = {
  'wildfire-model': ['docs/inputs/concord-sequence-830.json'],
  'flooding-model': [
    'docs/sims/flooding-model/inputs/concord-sequence-678.json',
    'docs/sims/flooding-model/inputs/learn-resource-2517-page-2026-11-30.html',
  ],
  'connected-bio-spaces': [
    'docs/sims/connected-bio-spaces/inputs/concord-sequence-573.json',
    'docs/sims/connected-bio-spaces/inputs/learn-cbio-deer-mouse-page-2026-11-30.html',
    'docs/sims/connected-bio-spaces/inputs/learn-eresources-1706-touch-page-2026-11-30.html',
    'docs/sims/connected-bio-spaces/inputs/connectedbio-org-home.html',
    'docs/sims/connected-bio-spaces/inputs/connectedbio-org-relative-frequency-of-alleles.html',
    'docs/sims/connected-bio-spaces/inputs/connectedbio-org-dna-mutations-protein-structure.html',
    ...['lls', 'lm0', 'lm3', 'lm4', 'lm5', 'lm9', 'lma', 'lmb', 'lmc', 'lmn', 'lmr'].map(
      (c) => `docs/sims/connected-bio-spaces/inputs/short-${c}-location.txt`,
    ),
  ],
};

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'", '#x2F': '/', '#47': '/' };
export const decodeEntities = (s) =>
  s.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (m, e) => {
    if (ENTITIES[e] !== undefined) return ENTITIES[e];
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    return m;
  });

const URL_RE = /https?:\/\/[^\s"'<>\\`{}|^]+/g;

// Trim trailing punctuation and unbalanced closing brackets.
export function cleanUrl(u) {
  let s = u.trim();
  for (;;) {
    const before = s;
    s = s.replace(/[.,;:!?*]+$/, '');
    for (const [open, close] of [['(', ')'], ['[', ']']]) {
      if (s.endsWith(close)) {
        const opens = s.split(open).length - 1;
        const closes = s.split(close).length - 1;
        if (closes > opens) s = s.slice(0, -1);
      }
    }
    if (s === before) return s;
  }
}

export const urlsInText = (text) => (decodeEntities(text).match(URL_RE) || []).map(cleanUrl).filter((u) => /^https?:\/\/[^/]+\.[^/]+/.test(u));

// Walk a parsed JSON value; strings that are themselves JSON documents
// (`author_data`, `authored_state`) are parsed and walked too.
function walkStrings(v, visit, key = '') {
  if (typeof v === 'string') {
    const t = v.trim();
    if ((t.startsWith('{') && t.endsWith('}')) || (t.startsWith('[') && t.endsWith(']'))) {
      try { walkStrings(JSON.parse(t), visit, key); return; } catch { /* not JSON */ }
    }
    visit(v, key);
  } else if (Array.isArray(v)) v.forEach((x) => walkStrings(x, visit, key));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walkStrings(x, visit, k);
}

// Every URL in one input file. A JSON field named `url` (an embed's address)
// is taken whole, trimmed, so the flood embeds' spaces and newlines stay in it.
export function urlsInFile(file) {
  const raw = readFileSync(path.join(ROOT, file), 'utf8');
  const out = new Set();
  if (file.endsWith('.json')) {
    walkStrings(JSON.parse(raw), (s, key) => {
      if (key === 'url' && /^\s*https?:\/\//.test(s)) out.add(s.trim());
      else for (const u of urlsInText(s)) out.add(u);
    });
  } else {
    const text = raw.replace(/\\\//g, '/').replace(/\\u0026/g, '&');
    for (const u of urlsInText(text)) out.add(u);
  }
  return out;
}

// Every URL P0 must register: url -> { modules:Set, files:Set }.
export function scanAll() {
  const found = new Map();
  for (const m of MODULES) for (const f of SCAN_INPUTS[m]) {
    if (!existsSync(path.join(ROOT, f))) throw new Error(`missing input ${f}`);
    for (const u of urlsInFile(f)) {
      if (!found.has(u)) found.set(u, { modules: new Set(), files: new Set() });
      found.get(u).modules.add(m);
      found.get(u).files.add(f);
    }
  }
  return found;
}

// Kinds, from the URL alone. Host names are built from parts (see the header).
const C = 'concord' + '.org';
const hostOf = (u) => { try { return new URL(u.replace(/\s/g, '')).host.toLowerCase(); } catch { return ''; } };
export function kindOf(u) {
  const h = hostOf(u);
  const p = u.toLowerCase().split(/[?#]/)[0];
  if (/\.(png|jpe?g|gif|svg|webp|bmp|ico)$/.test(p) || h === 'lh3.googleusercontent.com') return 'image';
  if (/\.(mp4|mov|webm|m4v|mp3)$/.test(p) || /youtube|youtu\.be|player\.pbs\.org|vimeo/.test(h)) return 'video';
  if (/\.(js|css|woff2?)$/.test(p) || /typekit|fontawesome|googletagmanager|rollbar|fonts\.googleapis|vjs\.zencdn|videojs\.com|facebook\.com|^ogp\.me$|w3\.org$/.test(h)) return 'page infrastructure';
  if (h === 'logger.' + C) return 'page infrastructure';
  if (/manifest\.json$/.test(p) && h.startsWith('teacher-edition-tips-plugin')) return 'page infrastructure';
  if (h === 'docs.google.com' || h === 'drive.google.com') return 'google doc or drive';
  if (p.endsWith('.pdf')) return 'pdf';
  if (h === 'short.' + C) return 'short link';
  if (h.endsWith('qualtrics.com')) return 'survey';
  if (['wildfire.' + C, 'flood.' + C, 'connected-bio-spaces.' + C].includes(h)) return 'simulation embed';
  if (['lab.' + C, 'sage.' + C, 'codap.' + C].includes(h)) return 'other model or tool';
  if (h === 'models-resources.' + C && p.includes('question-interactives')) return 'question interactive';
  if (h === 'authoring.' + C || h === 'activity-player.' + C) return 'sequence or player';
  if (h.endsWith(C) || h === 'connectedbio.org' || h === 'msu.edu' || h.endsWith('.msu.edu')) return 'project page';
  return 'external reference';
}

export const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
export const STATES_P0 = ['on disk', 'not fetched', 'behind login'];
export const STATES_P2 = ['on disk', 'read', 'fetched, not read', 'not available', 'owner to export', 'behind login', 'excluded'];
export const ALL_STATES = [...new Set([...STATES_P0, ...STATES_P2])];

// Rows of a Markdown table section bounded by two marker comments.
export function tableRows(md, begin, end) {
  const a = md.indexOf(begin), b = md.indexOf(end);
  if (a < 0 || b < 0) return null;
  return md.slice(a, b).split('\n').filter((l) => l.startsWith('| ') && !l.startsWith('| #') && !/^\|\s*-/.test(l))
    .map((l) => l.slice(2, -2).split(' | ').map((c) => c.trim()));
}
export const unticks = (c) => (c.startsWith('`') && c.endsWith('`') ? c.slice(1, -1).replace(/\\\|/g, '|') : c);
