#!/usr/bin/env node
// Plan 028, unit RN: rename Evolution Readiness ("evo") page ids from the provisional `a<activity>p<n>` (n counts MODEL
// pages) to the REAL Concord page numbers (wildfire and flood already use real page numbers in their ids).
//
//   node scripts/er-028-rename-pages.mjs              rewrite the evo files in place (one pass per file)
//   node scripts/er-028-rename-pages.mjs --dry        print what would change; write nothing
//   node scripts/er-028-rename-pages.mjs --check      exit 1 unless every evo file is converted and every evo page id
//                                                     in every listed file is one of the 21 new ids
//   node scripts/er-028-rename-pages.mjs --from-export  also flip docs/sims/evolution-readiness/curriculum-provisional.json
//                                                     to status FROM-EXPORT (for the integrator, after the branch
//                                                     `er-teacher` and its concord-activity-*.json exports are merged;
//                                                     scripts/er-curriculum-reconcile.test.mjs wants FROM-EXPORT then)
//   node scripts/er-028-rename-pages.mjs --list-mixed print, for the files that mix curricula and are NOT rewritten,
//                                                     the lines that mention an evo page (to be handled by hand)
//   node scripts/er-028-rename-pages.mjs --report <file>  also write the removed / re-homed / copied lists (markdown)
//
// The mapping is SIMULTANEOUS (new ids equal other pages' old ids: new a4p2 vs old a4p2, new a5p2 vs old a5p2, new a3p2
// vs old a3p2). Every file is rewritten in ONE pass by a single alternation with a replacer function, never by a
// sequence of find-and-replace passes. Wildfire, flood and Lab use the same id shapes: ONLY the files named by
// EVO_FILE_GLOBS below are touched.
//
// Idempotence: the conversion is recorded in docs/sims/evolution-readiness/PAGE-IDS.json
// ({"ids":"real","mapping":{...},"converted":[files]}). A file listed there is skipped (running the mapping twice would
// remap the new ids wrongly). A page id that follows the word "provisional" in a text is history ("was provisional
// a1p2") and is left alone.
//
// Dropped pages (the real curriculum has no page for the incarnation): old a1p2 (five-sunlight-three-plants) and old
// a4p2 (mountain-sunlight-variation-chart). Rules:
//  - a list of pages (string items, or objects with a `page`) that names a dropped page loses that item; if the dropped
//    page was the list's only page the item is RE-HOMED to the same model family's surviving page (a1p2 -> new a1p4;
//    a4p2 -> new a4p3);
//  - a per-page record that describes the dropped page itself (page-table row, page tour, lesson page entry, pages.json
//    row, curriculum-provisional page, stream fixture) is REMOVED;
//  - in prose and code a dropped id becomes the survivor's new id (a list "a1p2, a1p3" collapses to the survivor);
//    every such place is reported as re-homed with its file and line.
// New pages a3p2 (a second use of three-sunlight) and a10p9 (a second use of super-model-foxes-open) get a page-table
// row and a copy of every per-page record of the twin page (a2p7, a10p8), marked "copied from <page> by plan 028 RN;
// needs its own content" (a `copied_from` field in JSON, a trailing comment in the page table).
//
// Generated files are not rewritten (a "GENERATED" header in the first lines). After the rewrite, regenerate. The
// commands (the ones with a --check form show it; the rest write, and `git diff --exit-code` then shows no change):
//   node scripts/pedagogy-lesson.mjs                    (--check)   store/lesson.json, evolution-readiness/LESSON.md
//   node scripts/pedagogy-statements-table.mjs --module evo         contracts statements/evolution.ts
//   node scripts/pedagogy-questions.mjs                 (--check)   contracts statements/questions-evo.ts
//   node scripts/pedagogy-scaffold-wording.mjs          (--check)   scaffold-words-evo.ts, curricula/.../context.ts, sheets
//   node scripts/pedagogy-glosses.mjs                   (--check)   curricula/.../glosses.ts
//   node scripts/pedagogy-claims.mjs                    (--check)   claim review sheets
//   node scripts/pedagogy-reveal.mjs                    (--check)
//   node scripts/pedagogy-dependencies.mjs              (--check)
//   node scripts/pedagogy-claim-gaps.mjs                (--check)
//   node scripts/pedagogy-claims-map-table.mjs                      claim-map-evo.ts
//   node scripts/pedagogy-claims-paths-table.mjs                    claim-paths-evo.ts
//   node scripts/pedagogy-triads.mjs                    (--check)
//   node scripts/pedagogy-triads-table.mjs                          triads-evo.ts
//   node scripts/pedagogy-sign-wordings-table.mjs                   sign-wordings-evo.ts
//   node scripts/pedagogy-affordances.mjs               (--check)   claim-affordances-evo.ts, affordance-tours-evo.md
//   node scripts/pedagogy-graphs.mjs, pedagogy-guidance.mjs, pedagogy-scaffolds.mjs, pedagogy-gaps.mjs (each --check)
//   node scripts/er-chart-options.mjs                   (--check)
// then `node scripts/pedagogy-check.mjs`. (The consolidated stores lesson.json, statements.json, knowledge.json and
// misconceptions.json are generated from the evo files rewritten here.)
import { readFileSync, writeFileSync, existsSync, unlinkSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, "..");
export const MARKER = "docs/sims/evolution-readiness/PAGE-IDS.json";
const PAGE_TABLE_FILE = "packages/contracts/src/sims/evolution-readiness-page-table.ts";
const PAGES_JSON = "apps/activity/src/sims/evolution-readiness/pages.json";
const PROVISIONAL_JSON = "docs/sims/evolution-readiness/curriculum-provisional.json";
const AFFORDANCES_JSON = "docs/pedagogy/store/authored/affordances-evo.json";
const LESSON_JSON = "docs/pedagogy/store/authored/lesson-evolution-readiness.json";
const STREAMS_DIR = "apps/activity/src/curricula/evolution-readiness/streams/";

// ---- the mapping ----------------------------------------------------------------------------------------------------
// old id -> new id, for the 19 pages that survive (the incarnation each embeds is in PAGES below).
export const MAPPING = Object.freeze({
  a1p1: "a1p3", a1p3: "a1p4", a2p1: "a2p2", a2p2: "a2p7", a3p2: "a3p5", a3p1: "a4p2", a4p1: "a4p3", a5p1: "a5p2", a5p2: "a5p4",
  a6p1: "a6p2", a6p2: "a6p4", a7p1: "a7p3", a7p2: "a7p5", a8p1: "a8p4", a8p2: "a8p6", a9p1: "a9p4", a9p2: "a9p5", a10p1: "a10p5",
  a10p2: "a10p8",
});
// old id of a page with no real page -> NEW id of the surviving page of the same model family (where a record is re-homed).
export const DROPPED = Object.freeze({ a1p2: "a1p4", a4p2: "a4p3" });
// the OLD id of that survivor (used to collapse "a1p2, a1p3" in prose to the one surviving id).
const DROPPED_FAMILY_OLD = Object.freeze({ a1p2: "a1p3", a4p2: "a4p1" });
// new pages with no old id: a second use of an incarnation; they copy the per-page records of the twin (NEW id).
export const NEW_PAGES = Object.freeze({ a3p2: { copyOf: "a2p7" }, a10p9: { copyOf: "a10p8" } });
export const OLD_ORDER = Object.freeze(["a1p1", "a1p2", "a1p3", "a2p1", "a2p2", "a3p1", "a3p2", "a4p1", "a4p2", "a5p1", "a5p2", "a6p1", "a6p2", "a7p1", "a7p2", "a8p1", "a8p2", "a9p1", "a9p2", "a10p1", "a10p2"]);
// the real curriculum (docs/sims/evolution-readiness/REAL-PAGES.json on branch er-teacher: model `pid`, `title`).
export const PAGES = Object.freeze({
  a1p3: { incarnation: "five-sunlight-one-plant", title: "Growing healthy plants" },
  a1p4: { incarnation: "five-sunlight-three-plants-graph", title: "Flower box challenge" },
  a2p2: { incarnation: "field-three-plants-breed-true", title: "Growing seeds in a field" },
  a2p7: { incarnation: "three-sunlight", title: "Variations: Mystery plants" },
  a3p2: { incarnation: "three-sunlight", title: "The Virtual Greenhouse" },
  a3p5: { incarnation: "field-one-plant-variation", title: "Variation Experiment: Can offspring survive in different environments?" },
  a4p2: { incarnation: "field-one-plant-one-sunlight", title: "Virtual Field: Same level of sunlight" },
  a4p3: { incarnation: "mountain-sunlight-variation", title: "Experiment: Mountain range" },
  a5p2: { incarnation: "five-water-three-plants", title: "The Virtual Greenhouse: Experiment" },
  a5p4: { incarnation: "field-water-one-plant-variation", title: "The Virtual Field: Research challenge" },
  a6p2: { incarnation: "rabbit-controllable", title: "Feeding your rabbit" },
  a6p4: { incarnation: "rabbit-controllable-multi", title: "Competition for resources" },
  a7p3: { incarnation: "grass-variation", title: "Experiment: Rainfall and plant growth" },
  a7p5: { incarnation: "grass-rabbits-variation", title: "Experiment: Feeding rabbits" },
  a8p4: { incarnation: "dam-plants-rabbits", title: "Experiment: Building a dam" },
  a8p6: { incarnation: "dam-plants-rabbits-reverse", title: "Experiment: Removing the dam" },
  a9p4: { incarnation: "hawk-controllable", title: "Hunting for prey" },
  a9p5: { incarnation: "hawk-rabbit-evolution", title: "Hunting in a changing environment" },
  a10p5: { incarnation: "super-model-no-foxes", title: "The missing grass experiment" },
  a10p8: { incarnation: "super-model-foxes-open", title: "The fox experiment" },
  a10p9: { incarnation: "super-model-foxes-open", title: "Your own experiment" },
});
export const ACTIVITY_TITLES = Object.freeze({
  1: "Evolution: Variation in Plants", 2: "Evolution: Changes over Generations", 3: "Evolution: Plant Adaptations",
  4: "Evolution: Changes in the Environment", 5: "Evolution: Variation and Inheritance", 6: "Evolution: A Virtual Ecosystem",
  7: "Evolution: Variations and Adaptations", 8: "Evolution: Natural Selection", 9: "Evolution: Predators and Prey",
  10: "Evolution: Experiment with Ecosystems",
});
const idParts = (id) => { const m = /^a(\d+)p(\d+)$/.exec(id); return { activity: Number(m[1]), page: Number(m[2]) }; };
export const NEW_ORDER = Object.freeze(Object.keys(PAGES).sort((a, b) => idParts(a).activity - idParts(b).activity || idParts(a).page - idParts(b).page));
const oldRank = (id) => OLD_ORDER.indexOf(id);
const newRank = (id) => NEW_ORDER.indexOf(id);

// ---- which files are evo's ------------------------------------------------------------------------------------------
// Explicit globs (`**` any depth, `*` within a name, `?` one character). Everything else is NOT rewritten.
export const EVO_FILE_GLOBS = Object.freeze([
  "apps/activity/src/curricula/evolution-readiness/**",
  "apps/activity/src/sims/evolution-readiness/**",
  "apps/activity/src/engine/external/er-situations-reader*.ts",
  "apps/activity/src/features/statement-stale-choices.test.ts",
  "apps/activity/e2e/ec-*.spec.ts",
  "apps/activity/e2e/er-*.spec.ts",
  "apps/activity/e2e/er-*.ts",
  "apps/activity/e2e/er-context-capture.json",
  "docs/pedagogy/store/authored/*evo*.json",
  "docs/pedagogy/store/authored/parts/*evo*.json",
  "docs/pedagogy/store/authored/lesson-evolution-readiness.json",
  "docs/pedagogy/store/proposed-statements-evo.json",
  "docs/sims/evolution-readiness/curriculum-provisional.json",
  "docs/sims/evolution-readiness/CURRICULUM.md",
  "docs/sims/evolution-readiness/inputs/model-rules/*.md",
  "packages/contracts/src/sims/evolution-readiness-page-table.ts",
  "packages/contracts/src/sims/evolution-readiness.ts",
  "fixtures/evolution-readiness/**",
  "scripts/er-curriculum-reconcile.test.mjs",
  // Plan 028 INT2: evo files that did not exist on the tree RN ran on (they came with er-graph, er-fixes, er-nudges,
  // er-dashboard, er-question-key, er-specs, er-cards, er-media merged into er-028).
  "packages/sim-host/src/sims/evolution-readiness/**",
  "apps/activity/src/engine/external/er-*.ts",
  "apps/activity/src/features/evo-*.ts",
  "apps/activity/src/reporting/dashboard/evo*.ts",
  "apps/activity/e2e/qk-*.spec.ts",
  "apps/activity/e2e/db-evo-*.spec.ts",
  "apps/activity/e2e/er-*.json",
]);
// Plan 028 INT2: files inside the globs that already name REAL page ids (written from the real curriculum by units TE
// and RC); converting them would corrupt them. Never rewritten, never checked.
export const EVO_FILE_EXCLUDES = Object.freeze([
  "docs/pedagogy/store/authored/glosses-evo.proposed-2026-12-10.json",
  "docs/pedagogy/store/authored/lesson-evolution-readiness.proposed-2026-12-10.json",
  "docs/sims/evolution-readiness/RECONCILE.md",
  "docs/sims/evolution-readiness/TEACHER-EDITION.md",
  "docs/sims/evolution-readiness/CURRICULUM-PATTERN.md",
]);
// Files that mix curricula (or are generated from the evo files): NOT rewritten by regex; --list-mixed prints their evo lines.
export const MIXED_FILES = Object.freeze([
  "docs/pedagogy/store/teacher-guidance.json", "docs/pedagogy/store/statements.json", "docs/pedagogy/store/surface.json",
  "docs/pedagogy/store/lesson.json", "docs/pedagogy/store/knowledge.json", "docs/pedagogy/store/misconceptions.json",
  "docs/pedagogy/store/scaffolds.json", "docs/pedagogy/store/te-items.json", "docs/pedagogy/GAPS.md", "docs/sims/README.md",
  "apps/activity/src/curricula/capabilities.test.ts", "apps/activity/src/defaults.ts", "apps/activity/src/curricula/curricula.test.ts",
  "scripts/pedagogy-check.test.mjs", "scripts/pedagogy-questions.test.mjs", "scripts/pedagogy-triads.test.mjs",
  "scripts/pedagogy-statements-table.test.mjs", "scripts/pedagogy-reveal.test.mjs", "scripts/pedagogy-scaffold-wording.test.mjs",
  "scripts/pedagogy-affordances.test.mjs", "scripts/pedagogy-claims.test.mjs", "scripts/pedagogy-claim-gaps.test.mjs",
  "scripts/pedagogy-claims-map-table.test.mjs",
]);
// Strings that look like a page id but are not an evo page (synthetic "bad id" fixtures in tests); --check lets them be.
const NOT_A_PAGE = new Set(["a2p9", "a9p9", "a1p9"]);

function globToRe(g) {
  let s = "";
  for (let i = 0; i < g.length; i++) {
    const c = g[i];
    if (c === "*" && g[i + 1] === "*") { s += ".*"; i++; if (g[i + 1] === "/") i++; }
    else if (c === "*") s += "[^/]*";
    else if (c === "?") s += "[^/]";
    else s += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${s}$`);
}
export function evoFiles(root = ROOT) {
  const all = execFileSync("git", ["ls-files", "-co", "--exclude-standard"], { cwd: root, encoding: "utf8", maxBuffer: 1 << 28 }).split("\n").filter(Boolean);
  const res = EVO_FILE_GLOBS.map(globToRe);
  const ex = new Set(EVO_FILE_EXCLUDES);
  return [...new Set(all)].filter((f) => res.some((r) => r.test(f)) && !ex.has(f) && existsSync(path.join(root, f))).sort();
}

// ---- text rewriting ------------------------------------------------------------------------------------------------
const ID = String.raw`a(?:10|[1-9])p[1-9]`;
// One regex, one pass, one replacer. A page id after the word "provisional" is history (a note that says what a page was).
export const ID_RE = new RegExp(String.raw`(?<!provisional )\b${ID}\b`, "g");
const CONNECT = String.raw`(?:, | and | or |\/)`;
// "a1p2, a1p3" (a dropped page and its family's survivor side by side): one id, the survivor.
const COLLAPSE = Object.entries(DROPPED_FAMILY_OLD).flatMap(([d, s]) => [new RegExp(String.raw`\b${d}${CONNECT}${s}\b`, "g"), new RegExp(String.raw`\b${s}${CONNECT}${d}\b`, "g")].map((re) => [re, s]));
export function rewriteText(text, onRehome) {
  let t = text;
  for (const [re, s] of COLLAPSE) t = t.replace(re, (m) => { onRehome?.(m, `collapsed to ${MAPPING[s]}`); return s; });
  return t.replace(ID_RE, (m, off) => {
    if (Object.hasOwn(MAPPING, m)) return MAPPING[m];
    if (Object.hasOwn(DROPPED, m)) { onRehome?.(m, `re-homed to ${DROPPED[m]}`, off); return DROPPED[m]; }
    return m;
  });
}
const lineOf = (text, off) => text.slice(0, off).split("\n").length;

// ---- the report ----------------------------------------------------------------------------------------------------
class Report {
  constructor() { this.removed = []; this.rehomed = []; this.copied = []; this.skippedGenerated = []; this.notes = []; this.rewritten = []; }
  add(kind, file, detail) { this[kind].push({ file, detail }); }
  markdown() {
    const sec = (title, rows) => [`### ${title} (${rows.length})`, "", ...(rows.length ? rows.map((r) => `- \`${r.file}\`: ${r.detail}`) : ["- none"]), ""];
    return [...sec("removed", this.removed), ...sec("re-homed", this.rehomed), ...sec("copied", this.copied), ...sec("generated files not rewritten (regenerate)", this.skippedGenerated.map((f) => ({ file: f, detail: "GENERATED header" })))].join("\n");
  }
}

// ---- JSON (store files) --------------------------------------------------------------------------------------------
const REF = new RegExp(String.raw`^(lesson:E:)?(${ID})$`);
const refOf = (s) => (typeof s === "string" ? REF.exec(s) : null);
const isPageObj = (o) => o && typeof o === "object" && !Array.isArray(o) && typeof o.page === "string" && REF.test(o.page);
const copiedNote = (from) => `copied from ${from} by plan 028 RN; needs its own content`;
const keyOfItem = (it) => (typeof it === "string" ? refOf(it)?.[2] : isPageObj(it) ? refOf(it.page)[2] : undefined);
// per-page record collections: [file, json path]. Items are objects with a `page` (array) or page-id keyed (object).
const PAGE_RECORD_ARRAYS = [[AFFORDANCES_JSON, ".pageTours"]];
const PAGE_RECORD_OBJECTS = [[LESSON_JSON, ".pages"]];

function transformJson(rel, text, rep) {
  const root = JSON.parse(text);
  if (JSON.stringify(root, null, 1) + "\n" !== text) throw new Error("does not round-trip through JSON.stringify(v, null, 1)");
  let here = ""; // the id of the nearest enclosing record, for the report
  const at = (p) => `${here ? `record ${here}, ` : ""}${p}`;
  const str = (s, p) => rewriteText(s, (m, how) => rep.add("rehomed", rel, `${at(p)}: "${m}" ${how} (text)`));
  const copyDeep = (v, from, to) => JSON.parse(JSON.stringify(v), (_k, x) => (typeof x === "string" ? x.replace(new RegExp(String.raw`\b${from}\b`, "g"), to) : x));

  function walk(v, p) {
    if (typeof v === "string") return str(v, p);
    if (Array.isArray(v)) return walkArray(v, p);
    if (v && typeof v === "object") {
      const saved = here;
      if (typeof v.id === "string") here = v.id;
      try { return walkObject(v, p); } finally { here = saved; }
    }
    return v;
  }
  function walkObject(v, p) {
    {
      const objRule = PAGE_RECORD_OBJECTS.some(([f, jp]) => f === rel && jp === p);
      const entries = Object.entries(v);
      if (objRule) {
        const mapped = [];
        for (const [k, val] of entries) {
          if (Object.hasOwn(DROPPED, k)) { rep.add("removed", rel, `${at(p)}.${k}: the record of the dropped page ${k}`); continue; }
          mapped.push(Object.hasOwn(MAPPING, k) ? [MAPPING[k], walk(val, `${p}.${k}`)] : [k, walk(val, `${p}.${k}`)]);
        }
        for (const [np, { copyOf }] of Object.entries(NEW_PAGES)) {
          const twin = mapped.find(([k]) => k === copyOf);
          if (!twin) continue;
          mapped.push([np, { ...copyDeep(twin[1], copyOf, np), copied_from: copiedNote(copyOf) }]);
          rep.add("copied", rel, `${at(p)}.${np}: copy of ${copyOf}`);
        }
        const pages = mapped.filter(([k]) => newRank(k) >= 0).sort((a, b) => newRank(a[0]) - newRank(b[0]));
        return Object.fromEntries([...mapped.filter(([k]) => newRank(k) < 0), ...pages]);
      }
      const out = {};
      for (const [k, val] of entries) {
        if (new RegExp(`^${ID}$`).test(k)) rep.notes.push(`${rel}: unconfigured page-id key ${p}.${k} left as is`);
        out[k] = walk(val, `${p}.${k}`);
      }
      return out;
    }
  }

  function walkArray(arr, p) {
    const recRule = PAGE_RECORD_ARRAYS.some(([f, jp]) => f === rel && jp === p);
    const isDropped = (it) => { const k = keyOfItem(it); return k !== undefined && Object.hasOwn(DROPPED, k); };
    const survivors = arr.filter((it) => keyOfItem(it) !== undefined && !isDropped(it)).length;
    const kept = []; // { it, re } (re: already carries a NEW id)
    arr.forEach((it, i) => {
      if (!isDropped(it)) { kept.push({ it, re: false }); return; }
      const k = keyOfItem(it);
      if (recRule) { rep.add("removed", rel, `${at(p)}[${i}]: the record of the dropped page ${k}`); return; }
      if (survivors > 0) { rep.add("removed", rel, `${at(p)}[${i}]: dropped page ${k} removed from a list that names other pages`); return; }
      rep.add("rehomed", rel, `${at(p)}[${i}]: the record's only page ${k} re-homed to ${DROPPED[k]}`);
      kept.push({ it: typeof it === "string" ? it.replace(k, DROPPED[k]) : { ...it, page: it.page.replace(k, DROPPED[k]) }, re: true });
    });
    const allRefs = arr.length > 0 && arr.every((it) => keyOfItem(it) !== undefined);
    const keys0 = arr.filter((it) => !isDropped(it)).map(keyOfItem);
    const wasSorted = allRefs && keys0.length >= 2 && keys0.every((k) => oldRank(k) >= 0) && keys0.every((k, i) => i === 0 || oldRank(keys0[i - 1]) <= oldRank(k));
    let out = kept.map(({ it, re }, i) => {
      if (isPageObj(it)) return walkObj(it, `${p}[${i}]`, re);
      const k = keyOfItem(it);
      if (typeof it === "string" && k !== undefined) return re ? it : it.replace(k, MAPPING[k] ?? k);
      return walk(it, `${p}[]`);
    });
    if (wasSorted && out.every((it) => newRank(keyOfItem(it)) >= 0)) out = out.map((it, i) => [it, i]).sort((a, b) => newRank(keyOfItem(a[0])) - newRank(keyOfItem(b[0])) || a[1] - b[1]).map((x) => x[0]);
    if (!recRule) {
      // A new page embeds the same model as its twin, so every list of pages that holds the twin holds the new page too
      // (the generators and tests need every page to be offered, claimed and stated somewhere).
      let added = false;
      for (const [np, { copyOf }] of Object.entries(NEW_PAGES)) {
        const ti = out.findIndex((it) => keyOfItem(it) === copyOf);
        if (ti < 0 || out.some((it) => keyOfItem(it) === np)) continue;
        const t = out[ti];
        out.push(typeof t === "string" ? t.replace(copyOf, np) : copyDeep(t, copyOf, np));
        rep.add("copied", rel, `${at(p)}: ${np} added next to its twin ${copyOf}`);
        added = true;
      }
      if (added && out.every((it) => keyOfItem(it) !== undefined && newRank(keyOfItem(it)) >= 0)) out = out.map((it, i) => [it, i]).sort((x, y) => newRank(keyOfItem(x[0])) - newRank(keyOfItem(y[0])) || x[1] - y[1]).map((x) => x[0]);
    }
    if (recRule) {
      for (const [np, { copyOf }] of Object.entries(NEW_PAGES)) {
        const twin = out.find((it) => isPageObj(it) && it.page === copyOf);
        if (!twin) continue;
        out.push({ ...copyDeep(twin, copyOf, np), copied_from: copiedNote(copyOf) });
        rep.add("copied", rel, `${at(p)}: the record of ${np} copied from ${copyOf}`);
      }
      out = out.map((it, i) => [it, i]).sort((a, b) => newRank(a[0].page) - newRank(b[0].page) || a[1] - b[1]).map((x) => x[0]);
    }
    return out;
  }
  // an object with a `page` field: map the page (unless it already carries a new id), walk the rest
  function walkObj(o, p, alreadyNew) {
    const out = {};
    for (const [k, val] of Object.entries(o)) {
      if (k === "page") { const m = refOf(val); out[k] = m && !alreadyNew && Object.hasOwn(MAPPING, m[2]) ? val.replace(m[2], MAPPING[m[2]]) : val; }
      else out[k] = walk(val, `${p}.${k}`);
    }
    return out;
  }
  return JSON.stringify(walk(root, ""), null, 1) + "\n";
}

// ---- the three structured files ---------------------------------------------------------------------------------------
function transformPagesJson(rel, text, rep) {
  const rows = JSON.parse(text);
  if (JSON.stringify(rows, null, 2) + "\n" !== text) throw new Error(`${rel}: does not round-trip through JSON.stringify(v, null, 2)`);
  const isCur = (r) => new RegExp(`^${ID}$`).test(r.id);
  const head = rows.filter((r) => !isCur(r));
  const cur = [];
  const titleOf = (id) => `${idParts(id).activity}. ${ACTIVITY_TITLES[idParts(id).activity]} (${id}; PROVISIONAL)`; // the format the page table's tests pin: real activity title, id, PROVISIONAL
  for (const r of rows.filter(isCur)) {
    if (Object.hasOwn(DROPPED, r.id)) { rep.add("removed", rel, `row ${r.id} (${r.params.model}): the dropped page's pages.json row`); continue; }
    const id = MAPPING[r.id];
    cur.push({ ...r, id, title: titleOf(id), sourceActivity: idParts(id).activity });
  }
  for (const [np, { copyOf }] of Object.entries(NEW_PAGES)) {
    const twin = cur.find((r) => r.id === copyOf);
    cur.push({ ...JSON.parse(JSON.stringify(twin)), id: np, title: titleOf(np), sourceActivity: idParts(np).activity });
    rep.add("copied", rel, `row ${np} copied from ${copyOf} (${copiedNote(copyOf)}; the row cannot carry a mark: index.test.ts compares it with the page table)`);
  }
  cur.sort((a, b) => newRank(a.id) - newRank(b.id));
  return JSON.stringify([...head, ...cur], null, 2) + "\n";
}

const FROM_EXPORT_NOTE = "Real curriculum (plan 028 TE: docs/sims/evolution-readiness/inputs/ACTIVITY-ORDER.json and concord-activity-*.json). ";
function flipFromExport(j) {
  return { ...j, status: "FROM-EXPORT", note: j.note.startsWith(FROM_EXPORT_NOTE) ? j.note : FROM_EXPORT_NOTE + j.note };
}
function transformProvisional(rel, text, rep, fromExport) {
  const j = JSON.parse(text);
  if (JSON.stringify(j, null, 1) + "\n" !== text) throw new Error(`${rel}: does not round-trip`);
  const pages = [];
  for (const p of j.pages) {
    if (Object.hasOwn(DROPPED, p.id)) { rep.add("removed", rel, `pages[] ${p.id} (${p.incarnation}): the dropped page's row`); continue; }
    const id = MAPPING[p.id];
    pages.push({ ...p, id, activity: idParts(id).activity, title: PAGES[id].title });
  }
  for (const [np, { copyOf }] of Object.entries(NEW_PAGES)) {
    const twin = pages.find((p) => p.id === copyOf);
    pages.push({ ...JSON.parse(JSON.stringify(twin)), id: np, activity: idParts(np).activity, title: PAGES[np].title, copied_from: copiedNote(copyOf) });
    rep.add("copied", rel, `pages[] ${np} copied from ${copyOf}`);
  }
  pages.sort((a, b) => newRank(a.id) - newRank(b.id));
  const perActivity = {};
  for (const p of pages) p.ordinal = (perActivity[p.activity] = (perActivity[p.activity] || 0) + 1);
  const out = { ...j };
  // the incarnations that now stand on no page
  out.not_in_sequence = [...new Set([...j.not_in_sequence, ...j.pages.filter((p) => Object.hasOwn(DROPPED, p.id)).map((p) => p.incarnation)])];
  out.note = `${j.note} Plan 028 RN: the page ids are now the REAL Concord page numbers (docs/sims/evolution-readiness/PAGE-IDS.json has the mapping); \`ordinal\` counts the model pages of an activity; the two incarnations with no real page are dropped.`;
  out.activities = j.activities.map((a) => ({ ...a, title: ACTIVITY_TITLES[a.number], pages: pages.filter((p) => p.activity === a.number).map((p) => p.id) }));
  out.pages = pages;
  out.page_order = pages.filter((p) => !p.open).map((p) => p.id);
  out.investigations = j.investigations.map((iv) => ({ ...iv, activities: [...new Set(pages.filter((p) => p.investigation === iv.id).map((p) => p.activity))].sort((a, b) => a - b) }));
  return JSON.stringify(fromExport ? flipFromExport(out) : out, null, 1) + "\n";
}

function transformPageTable(rel, text, rep) {
  const rowRe = /^(\s*)\{ id: "(a\d+p\d+)", incarnation: "([^"]+)", sourceActivity: (\d+), activityTitle: "([^"]*)", investigation: "(\w+)", provisional: true, confidence: "(\w+)" \},$/;
  const lines = text.split("\n");
  const first = lines.findIndex((l) => rowRe.test(l));
  if (first < 0) throw new Error(`${rel}: no page-table rows found`);
  let last = first;
  while (rowRe.test(lines[last + 1])) last++;
  const rows = lines.slice(first, last + 1).map((l) => { const m = rowRe.exec(l); return { indent: m[1], id: m[2], incarnation: m[3], investigation: m[6], confidence: m[7] }; });
  const out = [];
  for (const r of rows) {
    if (Object.hasOwn(DROPPED, r.id)) { rep.add("removed", rel, `row ${r.id} (${r.incarnation}): the dropped page's page-table row`); continue; }
    out.push({ ...r, id: MAPPING[r.id], note: "" });
  }
  for (const [np, { copyOf }] of Object.entries(NEW_PAGES)) {
    const twin = out.find((r) => r.id === copyOf);
    out.push({ ...twin, id: np, note: ` // ${copiedNote(copyOf)}` });
    rep.add("copied", rel, `row ${np} copied from ${copyOf} (incarnation ${twin.incarnation})`);
  }
  out.sort((a, b) => newRank(a.id) - newRank(b.id));
  for (const r of out) if (PAGES[r.id].incarnation !== r.incarnation) throw new Error(`${rel}: ${r.id} embeds ${r.incarnation}, the real curriculum says ${PAGES[r.id].incarnation}`);
  const body = out.map((r) => `${r.indent}{ id: "${r.id}", incarnation: "${r.incarnation}", sourceActivity: ${idParts(r.id).activity}, activityTitle: ${JSON.stringify(ACTIVITY_TITLES[idParts(r.id).activity])}, pageTitle: ${JSON.stringify(PAGES[r.id].title)}, investigation: "${r.investigation}", provisional: true, confidence: "${r.confidence}" },${r.note}`);
  let t = [...lines.slice(0, first), ...body, ...lines.slice(last + 1)].join("\n");
  t = t.replace(/(export const ER_ACTIVITY_TITLES = \{\n)([\s\S]*?)(\n\} as const;)/, (_m, a, _b, c) => a + Object.entries(ACTIVITY_TITLES).map(([n, s]) => `  ${n}: ${JSON.stringify(s)},`).join("\n") + c);
  t = t.replace("  readonly activityTitle: (typeof ER_ACTIVITY_TITLES)[ErActivityNumber];\n", "  readonly activityTitle: (typeof ER_ACTIVITY_TITLES)[ErActivityNumber];\n  // The real Concord page title (plan 028 RN; docs/sims/evolution-readiness/REAL-PAGES.json).\n  readonly pageTitle: string;\n");
  t = t.replace(/\/\/ - `id`: `a<source activity>p<ordinal>`[\s\S]*?\n(?=\/\/ - `incarnation`)/, "// - `id`: `a<activity>p<page>`, the REAL Concord page number (plan 028 RN renamed the provisional ids; the mapping is in\n//   docs/sims/evolution-readiness/PAGE-IDS.json). A model may stand on two pages (three-sunlight on a2p7 and a3p2,\n//   super-model-foxes-open on a10p8 and a10p9).\n");
  t = t.replace("// PROVISIONAL (plan 023 D11):", "// Plan 028 RN: the ids, the activity titles and the page titles are now the real curriculum's; `provisional` and\n// `confidence` still describe the activity -> model mapping as plan 023 guessed it, and were not re-judged here.\n// PROVISIONAL (plan 023 D11):");
  return t;
}

// ---- one file --------------------------------------------------------------------------------------------------------
const isGenerated = (text) => /GENERATED/.test(text.split("\n").slice(0, 6).join("\n"));
function convertFile(rel, text, rep, opts) {
  if (isGenerated(text)) { rep.skippedGenerated.push(rel); return text; }
  const rehome = (m, how, off) => rep.add("rehomed", rel, `${off === undefined ? "" : `line ${lineOf(text, off)}: `}"${m}" ${how}`);
  if (rel === PAGE_TABLE_FILE) return transformPageTable(rel, text, rep);
  if (rel === PAGES_JSON) return transformPagesJson(rel, text, rep);
  if (rel === PROVISIONAL_JSON) return transformProvisional(rel, text, rep, opts.fromExport);
  if (/\/inputs\/model-rules\/[^/]+\.md$/.test(rel)) {
    // the models of the dropped pages keep their rules; the header says there is no real page for them
    text = text.replace(/^(# Model rules — `[^`]+` )\(page (a1p2|a4p2), activity (\d+)\)/, (_m, a, id, act) => { rep.add("rehomed", rel, `header: dropped page ${id} noted as "was provisional ${id}" (no real page)`); return `${a}(no real page: was provisional ${id}, dropped by plan 028 RN; activity ${act})`; });
    return rewriteText(text, rehome);
  }
  if (rel.endsWith(".json") && !rel.startsWith(STREAMS_DIR) && !rel.startsWith("fixtures/")) {
    try { return transformJson(rel, text, rep); } catch (e) { rep.notes.push(`${rel}: structured edit not possible (${e.message}); rewritten as text`); }
  }
  const kept = dropKeyedLines(rel, text, rep);
  return rewriteText(kept, (m, how, off) => rep.add("rehomed", rel, `${off === undefined ? "" : `line ${lineOf(kept, off)} (after the removals above): `}"${m}" ${how}`));
}
// A source line that is one entry of a table keyed by a dropped page (`  a1p2: ["five-sunlight-three-plants", "i1"],`) is that
// page's own record: removed (the tests that pin the page table list one entry per page).
function dropKeyedLines(rel, text, rep) {
  if (!/\.(ts|js|mjs)$/.test(rel)) return text;
  return text.split("\n").filter((l, i) => {
    const m = /^\s*(a(?:10|[1-9])p[1-9]): .*,\s*$/.exec(l);
    if (!m || !Object.hasOwn(DROPPED, m[1]) || (l.match(ID_RE) || []).length !== 1) return true;
    rep.add("removed", rel, `line ${i + 1}: the entry of the dropped page ${m[1]}: ${l.trim().slice(0, 100)}`);
    return false;
  }).join("\n");
}

// stream fixtures: the file name starts with the page id
function streamRenames(files) {
  const out = [];
  for (const f of files.filter((f) => f.startsWith(STREAMS_DIR))) {
    const base = path.basename(f);
    const m = /^(a(?:10|[1-9])p[1-9])-/.exec(base);
    if (!m) continue;
    out.push({ from: f, to: Object.hasOwn(MAPPING, m[1]) ? STREAMS_DIR + MAPPING[m[1]] + base.slice(m[1].length) : null, old: m[1] });
  }
  return out;
}

// ---- main ----------------------------------------------------------------------------------------------------------
export function run({ root = ROOT, dry = false, fromExport = false, reportFile = null } = {}) {
  const rep = new Report();
  const markerPath = path.join(root, MARKER);
  const marker = existsSync(markerPath) ? JSON.parse(readFileSync(markerPath, "utf8")) : null;
  const done = new Set(marker?.converted ?? []);
  const files = evoFiles(root);
  const todo = files.filter((f) => !done.has(f));
  const renames = new Map(streamRenames(todo).map((r) => [r.from, r]));
  const writes = new Map();
  const deletes = new Set();
  const converted = [];
  for (const f of todo) {
    const text = readFileSync(path.join(root, f), "utf8");
    const r = renames.get(f);
    if (r && r.to === null) { rep.add("removed", f, `stream fixture of the dropped page ${r.old}`); deletes.add(f); continue; }
    const next = convertFile(f, text, rep, { fromExport });
    if (r) { deletes.add(f); writes.set(r.to, next); rep.rewritten.push(`${f} -> ${r.to}`); converted.push(r.to); continue; }
    if (next !== text) { writes.set(f, next); rep.rewritten.push(f); }
    converted.push(f);
  }
  // a new page needs a stream of its own (curricula/evolution-readiness/streams.test.ts: one per page): a copy of its twin's
  // (streams are JSON lines and cannot carry a mark: the copy is listed in the report and in PAGE-IDS.json `copiedStreams`)
  const copiedStreams = [];
  for (const [np, { copyOf }] of Object.entries(NEW_PAGES)) {
    for (const [f, t] of [...writes]) {
      const base = path.basename(f);
      if (!f.startsWith(STREAMS_DIR) || !base.startsWith(`${copyOf}-`)) continue;
      const to = STREAMS_DIR + np + base.slice(copyOf.length);
      writes.set(to, t.replace(new RegExp(String.raw`\b${copyOf}\b`, "g"), np));
      converted.push(to);
      copiedStreams.push(to);
      rep.add("copied", to, `stream fixture copied from ${f.slice(STREAMS_DIR.length)} (page ${copyOf}); ${copiedNote(copyOf)}`);
    }
  }
  // `--from-export` on an already converted tree: only the status flip
  if (fromExport && done.has(PROVISIONAL_JSON) && !writes.has(PROVISIONAL_JSON)) {
    const j = JSON.parse(readFileSync(path.join(root, PROVISIONAL_JSON), "utf8"));
    const flipped = JSON.stringify(flipFromExport(j), null, 1) + "\n";
    if (j.status !== "FROM-EXPORT") writes.set(PROVISIONAL_JSON, flipped);
  }
  if (!dry) {
    for (const f of deletes) unlinkSync(path.join(root, f));
    for (const [f, t] of writes) { mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); writeFileSync(path.join(root, f), t); }
    if (todo.length) {
      const m = {
        ids: "real",
        note: "Plan 028 RN (scripts/er-028-rename-pages.mjs): Evolution Readiness page ids renamed to the real Concord page numbers. `converted` lists the evo files already rewritten (the script skips them); `mapping` is old id -> new id, `dropped` is old id -> the surviving page its records were re-homed to, `new` the pages with no old id.",
        mapping: MAPPING, dropped: DROPPED, new: Object.fromEntries(Object.entries(NEW_PAGES).map(([k, v]) => [k, `copy of ${v.copyOf}`])),
        copiedStreams: [...new Set([...(marker?.copiedStreams ?? []), ...copiedStreams])].sort(),
        converted: [...new Set([...done, ...converted])].sort(),
      };
      mkdirSync(path.dirname(markerPath), { recursive: true });
      writeFileSync(markerPath, JSON.stringify(m, null, 1) + "\n");
    }
    if (reportFile) writeFileSync(path.resolve(root, reportFile), rep.markdown());
  }
  return { rep, todo, writes, deletes, files };
}

export function check({ root = ROOT } = {}) {
  const errs = [];
  const markerPath = path.join(root, MARKER);
  if (!existsSync(markerPath)) return [`${MARKER} is missing: the conversion has not been run`];
  const done = new Set(JSON.parse(readFileSync(markerPath, "utf8")).converted);
  const NEW = new Set(NEW_ORDER);
  for (const f of evoFiles(root)) {
    const text = readFileSync(path.join(root, f), "utf8");
    if (!isGenerated(text) && !done.has(f)) errs.push(`${f}: not converted (not listed in ${MARKER})`);
    for (const m of text.matchAll(ID_RE)) if (!NEW.has(m[0]) && !NOT_A_PAGE.has(m[0])) errs.push(`${f}:${lineOf(text, m.index)}: "${m[0]}" is not one of the 21 page ids`);
    if (f.startsWith(STREAMS_DIR)) { const b = /^(a(?:10|[1-9])p[1-9])-/.exec(path.basename(f)); if (b && !NEW.has(b[1])) errs.push(`${f}: the file name starts with "${b[1]}", not one of the 21 page ids`); }
  }
  return errs;
}

export function listMixed({ root = ROOT } = {}) {
  const evoish = /evolution|\bevo\b|EVO_|ER_|lesson:E:|ST-E-|\bE:|incarnation|rabbit|hawk|fox|dam-plants|five-|three-sunlight/i;
  const out = [];
  for (const f of MIXED_FILES) {
    const p = path.join(root, f);
    if (!existsSync(p)) continue;
    readFileSync(p, "utf8").split("\n").forEach((l, i) => { if (new RegExp(String.raw`\b${ID}\b`).test(l) && evoish.test(l)) out.push(`${f}:${i + 1}: ${l.trim().slice(0, 160)}`); });
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const flag = (n) => args.includes(n);
  if (flag("--check")) {
    const errs = check();
    if (errs.length) { console.error(errs.slice(0, 60).join("\n") + (errs.length > 60 ? `\n... ${errs.length - 60} more` : "")); process.exit(1); }
    console.log("er-028-rename-pages: every evo file is converted and every evo page id is one of the 21");
  } else if (flag("--list-mixed")) {
    console.log(listMixed().join("\n"));
  } else {
    const ri = args.indexOf("--report");
    const { rep, todo, writes, deletes } = run({ dry: flag("--dry"), fromExport: flag("--from-export"), reportFile: ri >= 0 ? args[ri + 1] : null });
    console.log(`${flag("--dry") ? "would convert" : "converted"} ${todo.length} file(s); ${writes.size} written, ${deletes.size} removed or renamed`);
    console.log(rep.markdown());
    for (const n of rep.notes) console.log(`note: ${n}`);
  }
}
