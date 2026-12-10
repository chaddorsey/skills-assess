#!/usr/bin/env node
// Plan 023, unit EC3: the orchestrator's merge of the four authors' part files
// (docs/pedagogy/store/authored/parts/{statements,misconceptions}-evo-i<n>.json) into
// authored/statements-evo.json and authored/misconceptions-evo.json. Kept here (not under scripts/) as the
// record of how the stores were made; run from the repo root:
//
//   node docs/completion/023-EC3/merge-parts.mjs [--drop <TMP id>]... [--node <old MC id>=<kept MC id>]... [--dry]
//
// As run for the committed stores (the reasons are in docs/completion/023-EC3.md):
//   node docs/completion/023-EC3/merge-parts.mjs --drop TMP-i1-05 \
//     --node MC-E-one-kind-all-alike=MC-E-one-kind-all-same --node MC-E-young-change-on-need=MC-E-young-get-what-they-need
//
// Rules (plan section 8, EC3):
//  - ids ST-E-001… in page order: a statement's place is its earliest page in the order
//    a1p1 … a9p2 (the 19 of pageOrder), then a10p1, a10p2; ties keep author order (i1, i2, i3, i4), then file order.
//  - duplicates across authors: two statements on one node "with the same relation" — read here as: the same node
//    and word sets that overlap by at least 0.6 (Jaccard, lower-cased words of 3+ letters). The shorter is kept and
//    takes the union of both page lists. Every merge is printed. `--drop <TMP id>` removes a statement the
//    orchestrator judged a duplicate by reading (also printed; the reason goes in docs/completion/023-EC3.md).
//  - `--node old=kept` unites two authors' nodes for one idea: statements and edges on `old` move to `kept`, and
//    `old`'s pages, literature and tested_by are united into `kept`.
//  - misconception nodes with one id are merged (pages and tested_by united, the first author's text kept);
//    edges are united.
//  - every record keeps `author` (the part it came from) and `part_id` (its temporary id) for provenance.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const A = 'docs/pedagogy/store/authored';
const ORDER = ['a1p1','a1p2','a1p3','a2p1','a2p2','a3p1','a3p2','a4p1','a4p2','a5p1','a5p2','a6p1','a6p2','a7p1','a7p2','a8p1','a8p2','a9p1','a9p2','a10p1','a10p2'];
const args = process.argv.slice(2);
const drops = new Set(); let dry = false; const renames = new Map();
for (let i = 0; i < args.length; i++) { if (args[i] === '--drop') drops.add(args[++i]); else if (args[i] === '--node') { const [o, k] = args[++i].split('='); renames.set(o, k); } else if (args[i] === '--dry') dry = true; }
const rank = (s) => Math.min(...s.pages.map((p) => { const i = ORDER.indexOf(p.replace(/^lesson:E:/, '')); if (i < 0) throw new Error(`${s.id}: page ${p}`); return i; }));
const wordsOf = (t) => new Set(t.toLowerCase().match(/[a-z]{3,}/g) || []);
const jaccard = (a, b) => { const x = wordsOf(a), y = wordsOf(b); let n = 0; for (const w of x) if (y.has(w)) n++; return n / (x.size + y.size - n || 1); };
const sortPages = (ps) => [...new Set(ps)].sort((a, b) => ORDER.indexOf(a.replace(/^lesson:E:/, '')) - ORDER.indexOf(b.replace(/^lesson:E:/, '')));

let all = []; const nodes = new Map(); const edges = []; const edgeKeys = new Set();
for (const n of [1, 2, 3, 4]) {
  const sp = `${A}/parts/statements-evo-i${n}.json`, mp = `${A}/parts/misconceptions-evo-i${n}.json`;
  if (!existsSync(sp)) throw new Error(`missing ${sp}`);
  for (const s of JSON.parse(readFileSync(sp, 'utf8')).statements) { const r = { ...s, author: `i${n}`, part_id: s.id }; if (r.misconception && renames.has(r.misconception)) { console.log(`${r.part_id}: node ${r.misconception} -> ${renames.get(r.misconception)}`); r.misconception = renames.get(r.misconception); } all.push(r); }
  const m = JSON.parse(readFileSync(mp, 'utf8'));
  for (const raw of m.nodes) {
    const node = renames.has(raw.id) ? { ...raw, id: renames.get(raw.id) } : raw;
    const had = nodes.get(node.id);
    if (!had) nodes.set(node.id, { ...node, author: `i${n}` });
    else { had.pages = sortPages([...(had.pages || []), ...(node.pages || [])]); had.tested_by = [...(had.tested_by || []), ...(node.tested_by || [])]; if (node.literature) had.literature = [...new Set([...(had.literature || []), ...node.literature])]; console.log(`node ${node.id}: merged i${n} into ${had.author}`); }
  }
  for (const e0 of m.edges || []) { const e = renames.has(e0.from) ? { ...e0, from: renames.get(e0.from) } : e0; const k = JSON.stringify(e); if (!edgeKeys.has(k)) { edgeKeys.add(k); edges.push(e); } }
}
for (const d of drops) { if (!all.some((s) => s.part_id === d)) throw new Error(`--drop ${d}: no such part id`); console.log(`dropped by the orchestrator: ${d}`); }
all = all.filter((s) => !drops.has(s.part_id));
// automatic duplicates across authors
const gone = new Set();
for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
  const a = all[i], b = all[j];
  if (gone.has(a.part_id) || gone.has(b.part_id) || a.author === b.author) continue;
  const node = (s) => s.knowledge || s.misconception;
  if (node(a) !== node(b)) continue;
  const sim = jaccard(a.text, b.text);
  if (sim >= 0.6) { const [keep, lose] = a.text.length <= b.text.length ? [a, b] : [b, a]; keep.pages = sortPages([...keep.pages, ...lose.pages]); gone.add(lose.part_id); console.log(`duplicate (${sim.toFixed(2)}) on ${node(a)}: kept ${keep.part_id} "${keep.text}", removed ${lose.part_id} "${lose.text}"`); }
  else if (sim >= 0.4) console.log(`near (${sim.toFixed(2)}) on ${node(a)}: ${a.part_id} "${a.text}" / ${b.part_id} "${b.text}"`);
}
all = all.filter((s) => !gone.has(s.part_id));
const ranked = all.map((s, i) => ({ s, i, r: rank(s) })).sort((x, y) => x.r - y.r || x.i - y.i);
const out = ranked.map(({ s }, i) => { const { id: _old, author, part_id, ...rest } = s; return { id: `ST-E-${String(i + 1).padStart(3, '0')}`, ...rest, pages: sortPages(rest.pages), author, part_id }; });
const usedNodes = new Set(out.map((s) => s.misconception).filter(Boolean));
for (const id of nodes.keys()) if (!usedNodes.has(id)) { console.log(`node ${id}: no statement left, removed`); nodes.delete(id); }
const keptEdges = edges.filter((e) => (!String(e.from).startsWith('MC-E-') || nodes.has(e.from)));
console.log(`${out.length} statements (${out.filter((s) => s.knowledge).length} knowledge, ${out.filter((s) => s.misconception).length} misconception), ${nodes.size} MC-E nodes, ${keptEdges.length} edges`);
if (!dry) {
  const st = JSON.parse(readFileSync(`${A}/statements-evo.json`, 'utf8')); st.statements = out; writeFileSync(`${A}/statements-evo.json`, JSON.stringify(st, null, 1) + '\n');
  const mc = JSON.parse(readFileSync(`${A}/misconceptions-evo.json`, 'utf8')); mc.nodes = [...nodes.values()]; mc.edges = keptEdges; writeFileSync(`${A}/misconceptions-evo.json`, JSON.stringify(mc, null, 1) + '\n');
}
