// Read the literal tables P4 needs out of the TypeScript sources, as text.
// Plan 006, unit P4: surface.json is written from the code, not from memory,
// and the check re-reads the same files, so an id that leaves the code fails it.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib.mjs';

export const SRC = {
  sims: {
    'wildfire-model': 'packages/contracts/src/sims/wildfire-model.ts',
    'flooding-model': 'packages/contracts/src/sims/flooding-model.ts',
    'connected-bio-spaces': 'packages/contracts/src/sims/connected-bio-spaces.ts',
  },
  actions: 'packages/contracts/src/actions.ts',
  engine: 'packages/contracts/src/engine.ts',
  appActions: 'apps/activity/src/features/actions.ts',
  adapters: {
    'wildfire-model': 'apps/activity/src/sims/wildfire-model/adapter.ts',
    'flooding-model': 'apps/activity/src/sims/flooding-model/adapter.ts',
    'connected-bio-spaces': 'apps/activity/src/sims/connected-bio-spaces/adapter.ts',
  },
  floodLayout: 'apps/activity/src/sims/flooding-model/layout.ts',
};
export const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const strip = (t) => t.replace(/\/\/[^\n]*/g, '');

// The body of `export const NAME = …` up to the matching close bracket.
export function constBody(text, name) {
  const t = strip(text);
  const i = t.search(new RegExp(`export const ${name}\\b[^=]*=\\s*`));
  if (i < 0) return null;
  let j = t.indexOf('=', i) + 1;
  while (/\s/.test(t[j])) j++;
  const open = t[j], close = open === '[' ? ']' : open === '{' ? '}' : null;
  if (!close) return null;
  let depth = 0;
  for (let k = j; k < t.length; k++) {
    if (t[k] === open) depth++;
    else if (t[k] === close && --depth === 0) return t.slice(j, k + 1);
  }
  return null;
}
// The literal behind a name a file EXPORTS, following the re-exports between it and the
// file that writes the literal down. Added at the merge of flood-facts (plan 011) into
// claims-map (plan 012), docs/completion/MERGE-flood-facts-into-claims-map.md: plan 011
// unit F2 left reporting/dimensions.ts with
// `export { FLOOD_SETTINGS, FLOOD_SETTING_DIMENSION, … } from "../facts/settings"`, and
// facts/settings.ts with `export const FLOOD_SETTINGS = FLOOD_PAGE_SETTING_IDS` imported
// from "@hazbot/contracts", so `constBody` on the named file alone found nothing.
// Follows, in order: the literal in the file itself; `export { …NAME… } from "./x"`;
// `export const NAME = OTHER;` where OTHER is imported (`import { …OTHER… } from "spec"`,
// a relative path or a workspace package in PACKAGE_ENTRY) or declared in the same file;
// `export * from "./x"`. Returns { body, file, name } (where the literal was found) or
// null. A missing file is skipped; a cycle stops.
const PACKAGE_ENTRY = { '@hazbot/contracts': 'packages/contracts/src/index.ts' };
const tsPath = (from, spec) => {
  if (PACKAGE_ENTRY[spec]) return PACKAGE_ENTRY[spec];
  if (!spec.startsWith('.')) return null;
  const p = path.posix.normalize(path.posix.join(path.posix.dirname(from), spec));
  return p.endsWith('.ts') ? p : `${p}.ts`;
};
// `{ a, type B, c as d }` → [{ source: 'a', as: 'a' }, …]
const namesIn = (list) => list.split(',').map((s) => s.trim().replace(/^type\s+/, '')).filter(Boolean).map((s) => {
  const m = /^([A-Za-z_$][\w$]*)(?:\s+as\s+([A-Za-z_$][\w$]*))?$/.exec(s);
  return m ? { source: m[1], as: m[2] ?? m[1] } : null;
}).filter(Boolean);
export function exportedConstBody(readFile, file, name, seen = new Set()) {
  const key = `${file}#${name}`;
  if (seen.has(key)) return null;
  seen.add(key);
  let text;
  try { text = readFile(file); } catch { return null; }
  const own = constBody(text, name);
  if (own) return { body: own, file, name };
  const t = strip(text);
  for (const m of t.matchAll(/export\s*\{([^}]*)\}\s*from\s*"([^"]+)"/g)) {
    const hit = namesIn(m[1]).find((n) => n.as === name);
    const to = hit && tsPath(file, m[2]);
    if (to) { const r = exportedConstBody(readFile, to, hit.source, seen); if (r) return r; }
  }
  const alias = new RegExp(`export const ${name}\\b[^=]*=\\s*([A-Za-z_$][\\w$]*)\\s*;`).exec(t);
  if (alias) {
    const other = alias[1];
    for (const m of t.matchAll(/import\s*\{([^}]*)\}\s*from\s*"([^"]+)"/g)) {
      const hit = namesIn(m[1]).find((n) => n.as === other);
      const to = hit && tsPath(file, m[2]);
      if (to) { const r = exportedConstBody(readFile, to, hit.source, seen); if (r) return r; }
    }
    const local = constBody(text, other);
    if (local) return { body: local, file, name: other };
  }
  for (const m of t.matchAll(/export\s*\*\s*from\s*"([^"]+)"/g)) {
    const to = tsPath(file, m[1]);
    if (to) { const r = exportedConstBody(readFile, to, name, seen); if (r) return r; }
  }
  return null;
}
// String elements of an array literal (top level; spreads ignored).
export const arrayStrings = (body) => (body ? [...body.matchAll(/"([^"]+)"/g)].map((m) => m[1]) : []);
// Top-level keys of an object literal.
export function objectKeys(body) {
  if (!body) return [];
  const keys = []; let depth = 0;
  const inner = body.slice(1, -1);
  let i = 0;
  while (i < inner.length) {
    const c = inner[i];
    if (c === '{' || c === '[' || c === '(') depth++;
    else if (c === '}' || c === ']' || c === ')') depth--;
    else if (depth === 0) {
      const m = /^\s*(?:"([^"]+)"|([A-Za-z_$][\w$]*))\s*:/.exec(inner.slice(i));
      if (m && (i === 0 || /[,{\n]/.test(inner.slice(0, i).trimEnd().slice(-1) || ','))) { keys.push(m[1] ?? m[2]); i += m[0].length; continue; }
    }
    i++;
  }
  return keys;
}
