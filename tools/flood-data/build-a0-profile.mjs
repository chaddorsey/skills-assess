#!/usr/bin/env node
// Renders docs/analysis/flood-data/A0-profile.md from tools/flood-data/a0-profile.template.md and the aggregate
// CSVs in /Users/chaddorsey/hazbot-data/flood/analysis/a0-out/ (written by run.sh from the a0-*.sql files).
// Marker syntax in the template, one per line:   {{table <csv-name> [csv2md options]}}
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = '/Users/chaddorsey/hazbot-data/flood/analysis/a0-out';
const target = join(here, '..', '..', 'docs', 'analysis', 'flood-data', 'A0-profile.md');
const tpl = readFileSync(join(here, 'a0-profile.template.md'), 'utf8');
const md = tpl.replace(/^\{\{table (\S+)(.*)\}\}$/gm, (_, name, opts) => {
  const args = [join(here, 'csv2md.mjs'), join(outDir, `${name}.csv`)];
  const m = [...opts.matchAll(/--(\w+) (\S+)/g)];
  for (const [, k, v] of m) args.push(`--${k}`, v);
  return execFileSync('node', args, { encoding: 'utf8' }).trimEnd();
});
writeFileSync(target, md);
console.log(`wrote ${target}`);
