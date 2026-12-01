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
