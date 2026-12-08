#!/usr/bin/env node
// Plan 019, unit R0: the offline quote check for docs/pedagogy/wildfire-model/PUBLICATIONS.md.
//
//   node tools/wildfire-data/check-publication-quotes.mjs --write   writes docs/pedagogy/wildfire-model/publications-quote-check.tsv
//   node tools/wildfire-data/check-publication-quotes.mjs --check   re-derives the file and compares; checks that every quotation
//                                                                    has a row whose result is `found` or states why not;
//                                                                    exits 1 on any failure, 0 when every check passes
//
// NO NETWORK. Flood's check (scripts/pedagogy-quote-check.mjs) fetches each quotation's URL; this one may not (plan 019
// section 7: no network). It tests each quotation only against copies already saved in the repository (LOCAL below),
// with the flood script's normalisation (case, whitespace, quotes, dashes, ellipses, punctuation). A quotation is
// every span of 12 or more characters inside straight or curly double quotes on a line of PUBLICATIONS.md, the same
// rule as flood's script but with flood's `--any` threshold lowered from 30 to 12 so that short quotations count too.
//
// Results:
//   found                                  the whole quotation occurs in a local copy (the `where` column names it)
//   found with breaks (N% of 5-word windows)   at least 80% of its five-word windows occur in one local copy
//   NOT FOUND in the local copy (N% ...)    the entry names a local copy of its source and the quotation is not in it
//   not checked (offline): no local copy    the entry's source has no saved copy; checking it needs the network

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, basename } from "node:path";

const ROOT = process.cwd();
const PUB = "docs/pedagogy/wildfire-model/PUBLICATIONS.md";
const OUT = "docs/pedagogy/wildfire-model/publications-quote-check.tsv";
// Local copies searched, in this order. The two .md files are verbatim renders of the module's authoring JSON
// (docs/inputs/concord-sequence-830.json) made by scripts/pedagogy-te.mjs.
const LOCAL = [
  "docs/inputs/teacher/flooding-model/gdoc-1IIZ0lk_az4kwhdHLiOaeu0NgmAVJ01wSUmvjsrhQHoc.txt",
  "docs/inputs/teacher/flooding-model/gdoc-1tfQwtEKcYSlyCGl50DG_E7h1TmNjDqAiLmQWVUte8O4.txt",
  "docs/inputs/teacher/wildfire-model/gdoc-16g2nEsaGj1DYQ1jAPHpO36FQxMzY5X-RFqmDeHsq84s.txt",
  "docs/inputs/teacher/wildfire-model/gdoc-1jg-adtjRhgZvJjuh-OhaWDhN1SyhyPgp97q_jDTL5GM.txt",
  "docs/inputs/teacher/wildfire-model/gdoc-1SMEhpT04t5xX6h1VxUQTxIyt0JnMUTIpT8ivM_0YTOo.txt",
  "docs/inputs/teacher/wildfire-model/gdoc-1yr-8kmdw25MoXboSiT2XlMR2dZKGxfFq78u4psOa-Gc.txt",
  "docs/inputs/teacher/wildfire-model/www.fema.gov_pdf_hazard_wildfire_wdfrdam.txt",
  "docs/inputs/teacher/shared/gdoc-1C_6hiZzdSF_p6edhJeY_q_SvulFEPlawo7OKSaF7E88.txt",
  "docs/pedagogy/wildfire-model/TEACHER-EDITION.md",
  "docs/pedagogy/wildfire-model/PAGES.md",
];
const decode = (s) => String(s).replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;|&rsquo;|&lsquo;/g, "'")
  .replace(/&ldquo;|&rdquo;/g, '"').replace(/&mdash;/g, "—").replace(/&ndash;/g, "–");
const norm = (s) => decode(s).toLowerCase().replace(/\*\*/g, "").replace(/[‘’‚′`]/g, "'").replace(/[“”„″]/g, '"')
  .replace(/[‐-―−]/g, "-").replace(/…/g, "...").replace(/[^a-z0-9%]+/g, " ").trim();

function localText(path) {
  // normalised text of the whole file, and for each character offset the line it came from
  const raw = readFileSync(resolve(ROOT, path), "utf8").split("\n");
  let text = "", at = [];
  raw.forEach((l, i) => { const n = norm(l); if (!n) return; if (text) { text += " "; at.push(i + 1); } text += n; for (let k = 0; k < n.length; k++) at.push(i + 1); });
  return { path, text, at };
}

function derive() {
  const errors = [];
  const locals = LOCAL.filter((p) => { if (!existsSync(resolve(ROOT, p))) { errors.push(`local copy missing: ${p}`); return false; } return true; }).map(localText);
  const lines = readFileSync(resolve(ROOT, PUB), "utf8").split("\n");
  const rows = [];
  let entry = "", localCopy = "";
  // Quotations may wrap across lines: read a paragraph or a list item (its continuation lines joined) as one unit.
  const units = [];
  for (const line of lines) {
    const startsUnit = /^\s*$/.test(line) || /^#/.test(line) || /^\s*[-|]/.test(line) || /^\*\*Local copy:/.test(line) || /^---/.test(line);
    if (startsUnit || !units.length) units.push(line); else units[units.length - 1] += " " + line.trim();
  }
  for (const unit of units) {
    const line = unit;
    if (/^##\s/.test(line)) { entry = line.replace(/^#+\s*/, "").slice(0, 48); localCopy = ""; continue; }
    if (/^#/.test(line)) continue;
    const lc = /^\*\*Local copy:\*\*\s*(.+)$/.exec(line);
    if (lc) { localCopy = (/`([^`]+)`/.exec(lc[1]) || [null, "none"])[1]; continue; }
    for (const q of line.matchAll(/["“]([^"”]{12,})["”]/g)) {
      const quote = q[1];
      const qn = norm(quote.replace(/\[[^\]]*\]|\.\.\.|…/g, " "));
      let result = null, where = "";
      for (const L of locals) {
        const i = L.text.indexOf(qn);
        if (qn && i >= 0) { result = "found"; where = `${L.path}:${L.at[i]}`; break; }
      }
      if (!result) {
        const w = qn.split(" ");
        let best = { pct: 0, path: "" };
        for (const L of locals) {
          let hit = 0, tot = 0;
          for (let k = 0; k + 5 <= w.length; k++) { tot++; if (L.text.includes(w.slice(k, k + 5).join(" "))) hit++; }
          const pct = tot ? Math.round((100 * hit) / tot) : 0;
          if (pct > best.pct) best = { pct, path: L.path };
        }
        if (best.pct >= 80) { result = `found with breaks (${best.pct}% of 5-word windows)`; where = best.path; }
        else if (localCopy && localCopy !== "none") { result = `NOT FOUND in the local copy (${best.pct}% of 5-word windows)`; where = localCopy; }
        else result = "not checked (offline): no local copy";
      }
      rows.push({ file: basename(PUB), entry, result, localCopy: localCopy || "none", where, quote });
    }
  }
  const head = ["file", "entry", "result", "local_copy", "where", "quote"].join("\t");
  const text = [head, ...rows.map((r) => [r.file, r.entry, r.result, r.localCopy, r.where, r.quote.replace(/\t/g, " ")].join("\t"))].join("\n") + "\n";
  return { rows, text, errors };
}

const { rows, text, errors } = derive();
const ALLOWED = [/^found$/, /^found with breaks \(\d+% of 5-word windows\)$/, /^NOT FOUND in the local copy \(\d+% of 5-word windows\)$/, /^not checked \(offline\): no local copy$/];
for (const r of rows) if (!ALLOWED.some((re) => re.test(r.result))) errors.push(`row without a result or reason: ${r.quote}`);
const tally = rows.reduce((m, r) => { const k = r.result.replace(/\(\d+%.*\)/, "(…)"); m[k] = (m[k] || 0) + 1; return m; }, {});

if (process.argv.includes("--write")) {
  if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
  writeFileSync(resolve(ROOT, OUT), text);
  console.log(`wrote ${OUT}: ${rows.length} quotations`, JSON.stringify(tally));
} else if (process.argv.includes("--check")) {
  const disk = existsSync(resolve(ROOT, OUT)) ? readFileSync(resolve(ROOT, OUT), "utf8") : "";
  if (disk !== text) errors.push(`${OUT} differs from a fresh derivation (a quotation without a row, or a stale result)`);
  if (errors.length) { console.error(errors.join("\n")); console.error(`${errors.length} error(s)`); process.exit(1); }
  console.log(`ok: ${rows.length} quotations, each with a row and a result or reason`, JSON.stringify(tally));
} else {
  process.stdout.write(text);
}
