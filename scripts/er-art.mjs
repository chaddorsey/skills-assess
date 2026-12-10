#!/usr/bin/env node
// Plan 022 (K12, section 7.4): the Evolution Readiness art generator.
//
//   node scripts/er-art.mjs [--out <dir>] [--only <id-prefix>]
//
// Reads assets/evolution-readiness/art/art.json (the list of art ids: source, parameters, pixel
// size, frames) and the hand-written SVG sources beside it, rasterises with @resvg/resvg-js (pinned
// in tools/populations-build/, pure code, no browser) and writes, into
// assets/evolution-readiness/sprites/ (or --out):
//
//   <id>.png       the sprite; for an animated id, every frame in one row
//   <id>.json      for an animated id only: the atlas (TexturePacker "hash" form, what pixi 2.2.9's
//                  JsonLoader reads). Frame names are "<id>-<animation>-<i>".
//   sprites.json   every file written, with its sha-256, pixel size and group
//
// A source is an SVG with two additions, both applied here and nowhere else:
//
//   <!--er            a block of JavaScript statements, run once per frame with these in scope:
//     ...               p (the id's params), f (frame index within its animation), n (that
//   -->                 animation's frame count), anim (its name), t (f / n), and Math's members.
//                     Whatever it declares is visible to the expressions below.
//   {{ expression }}  replaced by the expression's value (numbers rounded to 3 places).
//
// No text is ever rendered (resvg would need the machine's fonts, and the bytes would differ between
// machines): letters and digits in the art are paths.
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const ART_DIR = join(ROOT, "assets/evolution-readiness/art");
export const SPRITES_DIR = join(ROOT, "assets/evolution-readiness/sprites");

const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");
const fmt = (v) => (typeof v === "number" ? String(Math.round(v * 1000) / 1000) : String(v));

/** One frame of one source, as a complete SVG string. */
export function expand(source, scope) {
  let code = "";
  const body = source.replace(/<!--er\b([\s\S]*?)-->/g, (_, js) => {
    code += js + "\n";
    return "";
  });
  // The block and every {{expression}} run in one function, so whatever the block declares is in
  // scope for the expressions, however it was declared.
  const exprs = [];
  const parts = body.split(/\{\{([\s\S]*?)\}\}/g);
  for (let i = 1; i < parts.length; i += 2) exprs.push(parts[i]);
  const keys = Object.keys(scope);
  const run = new Function(
    ...keys,
    `const {${Object.getOwnPropertyNames(Math).join(",")}} = Math;\n${code}\nreturn [${exprs.map((e) => `(${e})`).join(",\n")}];`,
  );
  const values = run(...keys.map((k) => scope[k]));
  let out = "";
  for (let i = 0; i < parts.length; i++) out += i % 2 ? fmt(values[(i - 1) / 2]) : parts[i];
  return out;
}

/** The inner content and viewBox of an expanded SVG, its ids made unique by `suffix`. */
function inner(svg, suffix) {
  const open = svg.match(/<svg\b[^>]*>/);
  if (!open) throw new Error("no <svg> element");
  const vb = open[0].match(/viewBox="([^"]+)"/);
  if (!vb) throw new Error("the source's <svg> needs a viewBox");
  let content = svg.slice(open.index + open[0].length, svg.lastIndexOf("</svg>"));
  content = content
    .replace(/\bid="([^"]+)"/g, `id="$1${suffix}"`)
    .replace(/url\(#([^)]+)\)/g, `url(#$1${suffix})`)
    .replace(/href="#([^"]+)"/g, `href="#$1${suffix}"`);
  return { viewBox: vb[1], content };
}

/** The frames of an art entry, in atlas order: [{anim, f, n}]. */
export function framesOf(entry) {
  if (!entry.frames) return [{ anim: "", f: 0, n: 1 }];
  return entry.frames.flatMap(({ name, n }) => Array.from({ length: n }, (_, f) => ({ anim: name, f, n })));
}

export function frameName(id, anim, f) {
  return `${id}-${anim}-${f}`;
}

/** The one SVG that is rasterised for an art id: its frames side by side. */
export function sheetSvg(entry, sources) {
  const frames = framesOf(entry);
  const { w, h } = entry;
  const src = sources(entry.source);
  const parts = frames.map((fr, i) => {
    const svg = expand(src, { p: entry.params ?? {}, f: fr.f, n: fr.n, anim: fr.anim, t: fr.f / fr.n });
    const { viewBox, content } = inner(svg, `-${i}`);
    return `<svg x="${i * w}" y="0" width="${w}" height="${h}" viewBox="${viewBox}" preserveAspectRatio="${entry.aspect ?? "xMidYMid meet"}">${content}</svg>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w * frames.length}" height="${h}" viewBox="0 0 ${w * frames.length} ${h}">${parts.join("")}</svg>`;
}

export function atlasOf(entry) {
  const { id, w, h } = entry;
  const frames = {};
  framesOf(entry).forEach((fr, i) => {
    frames[frameName(id, fr.anim, fr.f)] = {
      frame: { x: i * w, y: 0, w, h },
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w, h },
      sourceSize: { w, h },
    };
  });
  const count = Object.keys(frames).length;
  return { frames, meta: { image: `${id}.png`, format: "RGBA8888", size: { w: w * count, h }, scale: "1" } };
}

export function loadArt(artDir = ART_DIR) {
  const art = JSON.parse(readFileSync(join(artDir, "art.json"), "utf8"));
  const cache = new Map();
  const sources = (name) => {
    if (!cache.has(name)) cache.set(name, readFileSync(join(artDir, name), "utf8"));
    return cache.get(name);
  };
  return { art, sources };
}

/** Renders every art id (or those starting with `only`) into `outDir`. Returns sprites.json's data. */
export function generate({ outDir = SPRITES_DIR, artDir = ART_DIR, only = null } = {}) {
  const require = createRequire(join(ROOT, "tools/populations-build/package.json"));
  const { Resvg } = require("@resvg/resvg-js");
  const { art, sources } = loadArt(artDir);
  mkdirSync(outDir, { recursive: true });
  if (!only) {
    for (const f of readdirSync(outDir)) if (/\.(png|json)$/.test(f)) rmSync(join(outDir, f));
  }
  const files = {};
  for (const entry of art.ids) {
    if (only && !entry.id.startsWith(only)) continue;
    let svg;
    try {
      svg = sheetSvg(entry, sources);
    } catch (e) {
      throw new Error(`${entry.id} (${entry.source}): ${e.message}`);
    }
    const png = new Resvg(svg, { fitTo: { mode: "original" }, font: { loadSystemFonts: false } }).render().asPng();
    writeFileSync(join(outDir, `${entry.id}.png`), png);
    const count = framesOf(entry).length;
    files[`${entry.id}.png`] = { sha256: sha256(png), group: entry.group, w: entry.w * count, h: entry.h };
    if (entry.frames) {
      const json = Buffer.from(JSON.stringify(atlasOf(entry), null, 1) + "\n");
      writeFileSync(join(outDir, `${entry.id}.json`), json);
      files[`${entry.id}.json`] = { sha256: sha256(json), group: entry.group };
    }
  }
  const index = { format: "er-sprites/1", generator: "scripts/er-art.mjs", files };
  if (!only) writeFileSync(join(outDir, "sprites.json"), JSON.stringify(index, null, 1) + "\n");
  return index;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (name) => {
    const i = process.argv.indexOf(name);
    return i > 0 ? process.argv[i + 1] : null;
  };
  const out = arg("--out");
  const index = generate({ outDir: out ? resolve(out) : SPRITES_DIR, only: arg("--only") });
  console.log(`[er-art] ${Object.keys(index.files).length} file(s) written to ${out ? resolve(out) : SPRITES_DIR}`);
}
