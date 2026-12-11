#!/usr/bin/env node
// Plan 022, section 7.5 (unit ER5): the sheet maker. Puts drawings side by side so the agent that
// drew them can read its own renders: each drawing on the background it will stand on, once at
// the size it is shown at and once at 4x, with its name under it.
//
//   node scripts/er-sheets.mjs --out <sheet.png> --bg <#rrggbb | background.png>
//        [--shown <W>x<H>] [--scale 4] [--cols 6] [--dark] <drawing.png | drawing.svg> ...
//
// Drawings are committed PNG files (sprites, ER6 and ER7) or SVG files (the icons, ER5). With no
// --shown a PNG is shown at half its pixel size (sprites are drawn at twice the shown size, plan
// 7.4) and an SVG at its own width and height. Beside <sheet.png> it writes <sheet.json>: the
// cells in order with their rectangles, so a reader can tell which drawing is where.
//
// No browser: the sheet is composed as one SVG and rasterised with @resvg/resvg-js, pinned in
// tools/populations-build/ (K4: a tool package of its own; the root lockfile does not change).
// resvg is given no fonts, so the sheet holds NO <text>: names are drawn as rectangles from the
// 5x7 dot font below. Same input, same bytes (nothing here reads a clock or a random number).
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const TOOL_DIR = path.join(REPO, 'tools', 'populations-build');

// 5x7 dot font: each glyph is 7 rows of 5 bits, most significant bit left. Lower-case letters are
// drawn as capitals. Anything not listed is drawn as a 3x1 underscore.
const FONT = {
  a: [14, 17, 17, 31, 17, 17, 17], b: [30, 17, 17, 30, 17, 17, 30], c: [14, 17, 16, 16, 16, 17, 14],
  d: [30, 17, 17, 17, 17, 17, 30], e: [31, 16, 16, 30, 16, 16, 31], f: [31, 16, 16, 30, 16, 16, 16],
  g: [14, 17, 16, 23, 17, 17, 15], h: [17, 17, 17, 31, 17, 17, 17], i: [14, 4, 4, 4, 4, 4, 14],
  j: [7, 2, 2, 2, 2, 18, 12], k: [17, 18, 20, 24, 20, 18, 17], l: [16, 16, 16, 16, 16, 16, 31],
  m: [17, 27, 21, 21, 17, 17, 17], n: [17, 25, 21, 19, 17, 17, 17], o: [14, 17, 17, 17, 17, 17, 14],
  p: [30, 17, 17, 30, 16, 16, 16], q: [14, 17, 17, 17, 21, 18, 13], r: [30, 17, 17, 30, 20, 18, 17],
  s: [15, 16, 16, 14, 1, 1, 30], t: [31, 4, 4, 4, 4, 4, 4], u: [17, 17, 17, 17, 17, 17, 14],
  v: [17, 17, 17, 17, 17, 10, 4], w: [17, 17, 17, 21, 21, 27, 17], x: [17, 17, 10, 4, 10, 17, 17],
  y: [17, 17, 10, 4, 4, 4, 4], z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 2, 4, 8, 31],
  3: [30, 1, 1, 14, 1, 1, 30], 4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14],
  6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8], 8: [14, 17, 17, 14, 17, 17, 14],
  9: [14, 17, 17, 15, 1, 2, 12], '-': [0, 0, 0, 14, 0, 0, 0], '.': [0, 0, 0, 0, 0, 12, 12],
  ' ': [0, 0, 0, 0, 0, 0, 0]
};
const UNKNOWN = [0, 0, 0, 0, 0, 0, 14];

// The rectangles (one per run of lit dots) that draw `text` with its top left at (x, y), each
// dot `dot` pixels square. Returns {svg, width}.
export const dotText = (text, x, y, dot, fill) => {
  let out = '';
  let cx = x;
  for (const ch of String(text).toLowerCase()) {
    const rows = FONT[ch] ?? UNKNOWN;
    rows.forEach((bits, r) => {
      let c = 0;
      while (c < 5) {
        if (bits & (16 >> c)) {
          let run = 1;
          while (c + run < 5 && bits & (16 >> (c + run))) run += 1;
          out += `<rect x="${cx + c * dot}" y="${y + r * dot}" width="${run * dot}" height="${dot}" fill="${fill}"/>`;
          c += run;
        } else c += 1;
      }
    });
    cx += 6 * dot;
  }
  return { svg: out, width: Math.max(0, cx - x - dot) };
};

// The pixel size of a PNG (its IHDR), or of an SVG (width/height attributes, else its viewBox).
export const drawingSize = (file, bytes = readFileSync(file)) => {
  if (file.toLowerCase().endsWith('.png')) {
    if (bytes.length < 24 || bytes.readUInt32BE(0) !== 0x89504e47 || bytes.toString('latin1', 12, 16) !== 'IHDR') {
      throw new Error(`not a PNG: ${file}`);
    }
    return { w: bytes.readUInt32BE(16), h: bytes.readUInt32BE(20), kind: 'png' };
  }
  const text = bytes.toString('utf8');
  const root = /<svg\b[^>]*>/.exec(text);
  if (!root) throw new Error(`not an SVG: ${file}`);
  const attr = (name) => new RegExp(`\\s${name}="([^"]+)"`).exec(root[0])?.[1];
  const box = attr('viewBox')?.trim().split(/[\s,]+/).map(Number);
  const w = Number.parseFloat(attr('width') ?? '') || box?.[2];
  const h = Number.parseFloat(attr('height') ?? '') || box?.[3];
  if (!(w > 0 && h > 0)) throw new Error(`an SVG with no size: ${file}`);
  return { w, h, kind: 'svg' };
};

const HEX = /^#[0-9a-f]{6}$/i;
const PAD = 12;
const DOT = 2;
const LABEL_H = 7 * DOT + 8;

// Composes the sheet. `drawings`: [{name, file, bytes?}] in order. `options`: {bg: '#rrggbb' or a
// PNG path, shown: {w, h} or null, scale: 4, cols: 6, dark: false (true: light label text)}.
// Returns {svg, width, height, cells: [{name, file, shown: {x,y,w,h}, big: {x,y,w,h}}]}.
export const composeSheet = (drawings, options = {}) => {
  const scale = options.scale ?? 4;
  const cols = Math.max(1, options.cols ?? 6);
  const bg = options.bg ?? '#ffffff';
  if (drawings.length === 0) throw new Error('no drawing given');
  if (!(Number.isInteger(scale) && scale >= 1 && scale <= 16)) throw new Error(`bad scale "${scale}"`);
  let bgHref = null;
  if (!HEX.test(bg)) {
    if (!bg.toLowerCase().endsWith('.png') || !existsSync(bg)) throw new Error(`--bg must be #rrggbb or a PNG file that exists: ${bg}`);
    bgHref = `data:image/png;base64,${(options.bgBytes ?? readFileSync(bg)).toString('base64')}`;
  }
  const items = drawings.map((d) => {
    const bytes = d.bytes ?? readFileSync(d.file);
    const size = drawingSize(d.file, bytes);
    const shown = options.shown ?? (size.kind === 'png' ? { w: Math.ceil(size.w / 2), h: Math.ceil(size.h / 2) } : { w: Math.ceil(size.w), h: Math.ceil(size.h) });
    const mime = size.kind === 'png' ? 'image/png' : 'image/svg+xml';
    return { name: d.name, file: d.file, shown, href: `data:${mime};base64,${bytes.toString('base64')}` };
  });
  const sw = Math.max(...items.map((i) => i.shown.w));
  const sh = Math.max(...items.map((i) => i.shown.h));
  const longest = Math.max(...items.map((i) => i.name.length));
  const cellW = Math.max(PAD + sw + PAD + sw * scale + PAD, PAD + longest * 6 * DOT + PAD);
  const cellH = PAD + sh * scale + PAD + LABEL_H;
  const rows = Math.ceil(items.length / cols);
  const width = Math.min(cols, items.length) * cellW;
  const height = rows * cellH;
  const ink = options.dark ? '#ffffff' : '#222222';
  let body = '';
  let defs = '';
  const cells = [];
  items.forEach((it, i) => {
    const x0 = (i % cols) * cellW;
    const y0 = Math.floor(i / cols) * cellH;
    const tile = { x: x0, y: y0, w: cellW, h: cellH - LABEL_H };
    if (bgHref) {
      defs += `<clipPath id="c${i}"><rect x="${tile.x}" y="${tile.y}" width="${tile.w}" height="${tile.h}"/></clipPath>`;
      body += `<image clip-path="url(#c${i})" x="${tile.x}" y="${tile.y}" width="${tile.w}" height="${tile.h}" preserveAspectRatio="xMidYMid slice" href="${bgHref}"/>`;
    } else {
      body += `<rect x="${tile.x}" y="${tile.y}" width="${tile.w}" height="${tile.h}" fill="${bg}"/>`;
    }
    const shown = { x: x0 + PAD + Math.floor((sw - it.shown.w) / 2), y: y0 + PAD + (sh * scale - it.shown.h), w: it.shown.w, h: it.shown.h };
    const big = { x: x0 + PAD + sw + PAD + Math.floor((sw - it.shown.w) / 2) * scale, y: y0 + PAD + (sh - it.shown.h) * scale, w: it.shown.w * scale, h: it.shown.h * scale };
    for (const r of [shown, big]) {
      body += `<image x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" preserveAspectRatio="none" href="${it.href}"/>`;
    }
    body += `<rect x="${x0}" y="${y0 + cellH - LABEL_H}" width="${cellW}" height="${LABEL_H}" fill="${options.dark ? '#222222' : '#ffffff'}"/>`;
    body += dotText(it.name, x0 + PAD, y0 + cellH - LABEL_H + 4, DOT, ink).svg;
    body += `<rect x="${x0 + 0.5}" y="${y0 + 0.5}" width="${cellW - 1}" height="${cellH - 1}" fill="none" stroke="#888888" stroke-width="1"/>`;
    cells.push({ name: it.name, file: it.file, shown, big });
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`
    + `<rect width="${width}" height="${height}" fill="#ffffff"/>${defs ? `<defs>${defs}</defs>` : ''}${body}</svg>`;
  return { svg, width, height, cells };
};

// @resvg/resvg-js from the tool package, or null when it is not installed there.
export const loadResvg = (toolDir = TOOL_DIR) => {
  try {
    return createRequire(path.join(toolDir, 'package.json'))('@resvg/resvg-js').Resvg;
  } catch {
    return null;
  }
};

// Rasterises an SVG string to PNG bytes with no fonts (so no text can be drawn).
export const rasterise = (svg, Resvg = loadResvg()) => {
  if (!Resvg) throw new Error(`@resvg/resvg-js is not installed: run "npm ci" in ${path.relative(REPO, TOOL_DIR)}`);
  if (/<text\b/.test(svg)) throw new Error('the sheet holds <text>: resvg is given no fonts; draw names with dotText');
  return Buffer.from(new Resvg(svg, { font: { loadSystemFonts: false }, fitTo: { mode: 'original' } }).render().asPng());
};

export const parseArgs = (argv) => {
  const opts = { out: null, bg: '#ffffff', shown: null, scale: 4, cols: 6, dark: false, files: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    const next = () => {
      i += 1;
      if (i >= argv.length) throw new Error(`${a} needs a value`);
      return argv[i];
    };
    if (a === '--out') opts.out = next();
    else if (a === '--bg') opts.bg = next();
    else if (a === '--scale') opts.scale = Number(next());
    else if (a === '--cols') opts.cols = Number(next());
    else if (a === '--dark') opts.dark = true;
    else if (a === '--shown') {
      const m = /^(\d+)x(\d+)$/.exec(next());
      if (!m) throw new Error('--shown wants <W>x<H>');
      opts.shown = { w: Number(m[1]), h: Number(m[2]) };
    } else if (a.startsWith('--')) throw new Error(`unknown option ${a}`);
    else opts.files.push(a);
  }
  if (!opts.out) throw new Error('--out <sheet.png> is required');
  if (!opts.out.toLowerCase().endsWith('.png')) throw new Error('--out must end in .png');
  return opts;
};

// Writes <out> and its .json; returns {out, json, width, height, cells}.
export const writeSheet = (opts, Resvg = loadResvg()) => {
  const drawings = opts.files.map((file) => ({ name: path.basename(file).replace(/\.(png|svg)$/i, ''), file }));
  const sheet = composeSheet(drawings, opts);
  const png = rasterise(sheet.svg, Resvg);
  mkdirSync(path.dirname(path.resolve(opts.out)), { recursive: true });
  writeFileSync(opts.out, png);
  const json = opts.out.replace(/\.png$/i, '.json');
  const record = {
    sheet: path.basename(opts.out), width: sheet.width, height: sheet.height, scale: opts.scale,
    background: HEX.test(opts.bg) ? opts.bg : path.basename(opts.bg),
    cells: sheet.cells.map((c) => ({ name: c.name, shown: c.shown, big: c.big }))
  };
  writeFileSync(json, JSON.stringify(record, null, 2) + '\n');
  return { out: opts.out, json, width: sheet.width, height: sheet.height, cells: sheet.cells };
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = writeSheet(parseArgs(process.argv.slice(2)));
    console.log(`er-sheets: wrote ${result.out} (${result.width}x${result.height}, ${result.cells.length} drawings) and ${result.json}`);
  } catch (err) {
    console.error(`er-sheets: ${err.message}`);
    process.exit(1);
  }
}
