#!/usr/bin/env node
// Plan 022 (K4), unit ER0: the Evolution Readiness models need no Brunch, no Bower and no
// Jade build. CoffeeScript 1.7.1 (the line upstream's package.json names through
// coffee-script-brunch ~1.7) turns each model, species and environment file into the
// JavaScript upstream's pages load; nothing else is compiled. Compiling is deterministic:
// the same source gives the same bytes.
//
// This folder is a package of its own (its own package.json and package-lock.json; `tools/`
// is not an npm workspace), so the root lockfile, which other sessions share, never changes.
//
// Exports:
//   compileCoffee(source, filename)          -> JavaScript text (as `coffee --compile`: wrapped, no header)
//   compileFiles(interactivesDir, rels, out) -> writes out/<rel with .js>; returns the written paths
//   jadePage(file)                           -> {scripts, bodyIds}: the page's own `+script(src=…)`
//                                               list in order, and the ids its <body> declares
// CLI: node tools/populations-build/compile.mjs <interactivesDir> <outDir> <rel.coffee>...
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const CoffeeScript = require('coffee-script');

export const COFFEE_VERSION = CoffeeScript.VERSION;

export const compileCoffee = (source, filename) => CoffeeScript.compile(source, { filename });

export const compileFiles = (interactivesDir, rels, outDir) => {
  const written = [];
  for (const rel of rels) {
    if (!/^[a-z0-9-]+\/[a-z0-9-]+\.coffee$/.test(rel)) throw new Error(`not a model, species or environment file: ${rel}`);
    const src = path.join(interactivesDir, rel);
    const js = compileCoffee(readFileSync(src, 'utf8'), src);
    const out = path.join(outDir, rel.replace(/\.coffee$/, '.js'));
    mkdirSync(path.dirname(out), { recursive: true });
    writeFileSync(out, js);
    written.push(out);
  }
  return written;
};

// One upstream page (`interactives/<page>.jade`). `scripts`: the `+script(src="…")` lines of
// the page file itself, in order (the shared includes add `js/vendor.js`, Google's loader, the
// CDN stylesheets and d3; those are not the incarnation's own). `bodyIds`: every `id` attribute
// inside <body> of the page as Jade 1.11.0 renders it, in document order.
export const jadePage = (file) => {
  const text = readFileSync(file, 'utf8');
  const scripts = [...text.matchAll(/^\s*\+script\(src=["']([^"']+)["']\)\s*$/gm)].map((m) => m[1]);
  const jade = require('jade');
  const html = jade.renderFile(file, { pretty: false });
  const start = html.indexOf('<body');
  const end = html.lastIndexOf('</body>');
  if (start < 0 || end < start) throw new Error(`${file}: no <body> in the rendered page`);
  const body = html.slice(start, end);
  const bodyIds = [...body.matchAll(/\sid="([^"]*)"/g)].map((m) => m[1]);
  return { scripts, bodyIds };
};

const main = () => {
  const [interactivesDir, outDir, ...rels] = process.argv.slice(2);
  if (!interactivesDir || !outDir || rels.length === 0) {
    console.error('usage: compile.mjs <interactivesDir> <outDir> <rel.coffee>...');
    process.exit(2);
  }
  const written = compileFiles(interactivesDir, rels, outDir);
  console.log(`[populations-build] coffee-script ${COFFEE_VERSION}: compiled ${written.length} file(s) -> ${outDir}`);
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
