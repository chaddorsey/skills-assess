#!/usr/bin/env node
// Plan 013 (flood-map pointing), unit N0: measures the points-of-interest pins on the Flood Explorer's map images.
//   node scripts/flood-places-measure.mjs [--upstream <dir>] [--out <dir>]
//
// Reads (never writes) the flood model's own label images, per time period (past, present, future):
//   <upstream>/src/public/data/<period>-maps/<period>_map_03_point_of_interest_labels.png   (the POI layer)
//   <upstream>/src/public/data/<period>-maps/<period>_map_02_place_labels_COMBINED_WITH_HIGHWAYS.png
//       (the places layer the presets actually draw: upstream src/presets.ts, `placeLabelsImg`)
//   <upstream>/src/public/data/<period>-maps/<period>_map_02_place_labels.png   (the plain variant, not drawn)
//   <upstream>/src/public/data/<period>-maps/<period>_map_06a_street.png   (only as the overview's backdrop)
// <upstream> is the git-ignored upstream clone: --upstream, else $HAZBOT_FLOOD_UPSTREAM, else <repo>/upstream/flooding-model.
//
// Writes into <out> (default docs/completion/013-N0-data):
//   places.json                 every pin per period: dot centre (image px), tip, colour, image sha1, plane fraction,
//                               fractional cell; and whether the place-label images hold any pin of that colour.
//   <period>-<slug>.png         one crop per pin with its label, over white, a red cross on the measured dot centre.
//   <period>-sheet.png          the period's crops stacked (the contact sheet for the owner).
//   <period>-overview.png       the POI layer over the street map at half size, a red cross on each dot centre.
//
// How a pin is found (deterministic, no judgement): the pin colour is the most frequent opaque colour among
// "teal-family" pixels (green and blue both more than 60 above red); a pin pixel is an opaque pixel (alpha >= 200)
// within RGB distance 30 of it; pins are 8-connected components of pin pixels with at least 300 pixels. The pin's
// dot (its light centre) is the set of non-pin pixels enclosed by the component on all four axis rays inside the
// component's box; the dot centre is their centroid, in continuous image coordinates (pixel index + 0.5). The tip
// is the component's lowest row (mean x of that row).
//
// Image -> map (plan 013 "Design"; the orientation is measured in the browser by unit N0's probe,
// apps/activity/e2e/flood-map-probe.spec.ts): u = x / width, v = 1 - y / height (three.js flipY, image row 0 at the
// map's top, the high-y edge); the bridge's fractional cell = (u * (gridWidth - 1), v * (gridHeight - 1)), with
// gridWidth = gridHeight = 300 (upstream src/config.ts `gridWidth: 300`; Silver City is 8000 m x 8000 m).
//
// Labels are NOT read by this script (no OCR, plan 013 "Rejected options"): LABELS below gives, per period and
// image sha1, the label as drawn next to each pin in scan order (dot centre y, then x), as read by the measuring
// agent from the crops this script writes. The script refuses (exit 1) if an image's sha1 or pin count differs
// from LABELS, so a changed image can never silently inherit old names. The names are PROPOSED until the owner
// approves them (plan 013 decision D7).
//
// Output bytes depend on the input images only.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PERIODS = ['past', 'present', 'future'];
const GRID = 300;
const PIN_TOLERANCE = 30;
const MIN_PIN_PIXELS = 300;

// Read from the crops written by this script (docs/completion/013-N0-data/<period>-pin<N>.png on the first run,
// before labels existed; then <period>-<slug>.png). Scan order: dot centre y, then x.
export const LABELS = {
  past: { sha1: '7741ba9a8f5512c484769da48685ba248810df09', labels: ['General Store'] },
  present: {
    sha1: 'e014edf46de04c18522fa38f145675842e6e39ae',
    labels: ['Brookside University', 'Retirement Village', 'Bend Elementary', 'Grocery Store', 'Hospital', 'Airport'],
  },
  future: {
    sha1: 'c1d395386c960f1293fd6c561b2ad73352cd3e6e',
    labels: [
      'Brookside University', 'Retirement Village', '3D Movie Theater', 'Bend Elementary', 'Grocery Store',
      'Silver High School', 'Hospital', 'Riverdale Mall', 'Amusement Park', 'Airport',
    ],
  },
};

function args(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--upstream') out.upstream = argv[++i];
    else if (argv[i] === '--out') out.out = argv[++i];
    else if (argv[i] === '--no-labels') out.noLabels = true;
    else throw new Error(`unknown argument ${argv[i]}`);
  }
  return out;
}

const sha1 = (buf) => createHash('sha1').update(buf).digest('hex');
export const slug = (label) => label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const r3 = (n) => Math.round(n * 1000) / 1000;
const r6 = (n) => Math.round(n * 1e6) / 1e6;

export function pinColour(png) {
  const counts = new Map();
  const d = png.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 200) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2];
    if (!(g - r > 60 && b - r > 60)) continue;
    const k = (r << 16) | (g << 8) | b;
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  let best = null, n = 0;
  for (const [k, c] of [...counts].sort((a, b) => a[0] - b[0])) if (c > n) { best = k; n = c; }
  return best === null ? null : { rgba: [(best >> 16) & 255, (best >> 8) & 255, best & 255, 255], pixels: n };
}

export function findPins(png, colour) {
  const { width: W, height: H, data: d } = png;
  const [cr, cg, cb] = colour;
  const isPin = new Uint8Array(W * H);
  for (let p = 0; p < W * H; p++) {
    const i = p * 4;
    if (d[i + 3] < 200) continue;
    if (Math.hypot(d[i] - cr, d[i + 1] - cg, d[i + 2] - cb) <= PIN_TOLERANCE) isPin[p] = 1;
  }
  const label = new Int32Array(W * H).fill(-1);
  const pins = [];
  for (let start = 0; start < W * H; start++) {
    if (!isPin[start] || label[start] !== -1) continue;
    const id = pins.length;
    const stack = [start];
    label[start] = id;
    const members = [];
    while (stack.length) {
      const p = stack.pop();
      members.push(p);
      const x = p % W, y = (p - x) / W;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const q = ny * W + nx;
        if (isPin[q] && label[q] === -1) { label[q] = id; stack.push(q); }
      }
    }
    pins.push(members);
  }
  const out = [];
  pins.forEach((members, id) => {
    if (members.length < MIN_PIN_PIXELS) return;
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (const p of members) {
      const x = p % W, y = (p - x) / W;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    const inPin = (x, y) => label[y * W + x] === id;
    let sx = 0, sy = 0, n = 0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (inPin(x, y)) continue;
      let l = false, r = false, u = false, dn = false;
      for (let k = x - 1; k >= x0; k--) if (inPin(k, y)) { l = true; break; }
      for (let k = x + 1; k <= x1; k++) if (inPin(k, y)) { r = true; break; }
      for (let k = y - 1; k >= y0; k--) if (inPin(x, k)) { u = true; break; }
      for (let k = y + 1; k <= y1; k++) if (inPin(x, k)) { dn = true; break; }
      if (l && r && u && dn) { sx += x + 0.5; sy += y + 0.5; n++; }
    }
    let tx = 0, tn = 0;
    for (const p of members) {
      const x = p % W, y = (p - x) / W;
      if (y === y1) { tx += x + 0.5; tn++; }
    }
    let mx = 0, my = 0;
    for (const p of members) { const x = p % W; mx += x + 0.5; my += (p - x) / W + 0.5; }
    out.push({
      pinPixels: members.length,
      box: { x0, y0, x1, y1 },
      dot: n > 0 ? { x: r3(sx / n), y: r3(sy / n), pixels: n } : null,
      tip: { x: r3(tx / tn), y: y1 + 1 },
      pinCentroid: { x: r3(mx / members.length), y: r3(my / members.length) },
    });
  });
  out.sort((a, b) => (Math.round(a.dot?.y ?? 0) - Math.round(b.dot?.y ?? 0)) || ((a.dot?.x ?? 0) - (b.dot?.x ?? 0)));
  return out;
}

// --- drawing (crops, sheets, overview) ---------------------------------------------------------------------------

function blank(w, h, rgb = [255, 255, 255]) {
  const png = new PNG({ width: w, height: h });
  for (let i = 0; i < w * h * 4; i += 4) { png.data[i] = rgb[0]; png.data[i + 1] = rgb[1]; png.data[i + 2] = rgb[2]; png.data[i + 3] = 255; }
  return png;
}

// Source-over of `src` (x0..x0+w, y0..y0+h) onto `dst` at (dx, dy).
function over(dst, src, x0, y0, w, h, dx = 0, dy = 0) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sx = x0 + x, sy = y0 + y, tx = dx + x, ty = dy + y;
    if (sx < 0 || sy < 0 || sx >= src.width || sy >= src.height || tx < 0 || ty < 0 || tx >= dst.width || ty >= dst.height) continue;
    const si = (sy * src.width + sx) * 4, ti = (ty * dst.width + tx) * 4;
    const a = src.data[si + 3] / 255;
    for (let c = 0; c < 3; c++) dst.data[ti + c] = Math.round(src.data[si + c] * a + dst.data[ti + c] * (1 - a));
    dst.data[ti + 3] = 255;
  }
}

function cross(png, cx, cy, arm = 10, rgb = [230, 0, 0]) {
  const x = Math.floor(cx), y = Math.floor(cy);
  for (let k = -arm; k <= arm; k++) for (const [px, py] of [[x + k, y], [x, y + k]]) {
    if (px < 0 || py < 0 || px >= png.width || py >= png.height) continue;
    const i = (py * png.width + px) * 4;
    png.data[i] = rgb[0]; png.data[i + 1] = rgb[1]; png.data[i + 2] = rgb[2]; png.data[i + 3] = 255;
  }
}

function half(png) {
  const w = Math.floor(png.width / 2), h = Math.floor(png.height / 2);
  const out = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    for (let c = 0; c < 4; c++) {
      let s = 0;
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) s += png.data[((2 * y + dy) * png.width + 2 * x + dx) * 4 + c];
      out.data[(y * w + x) * 4 + c] = Math.round(s / 4);
    }
  }
  return out;
}

const CROP = { left: 560, right: 560, up: 120, down: 150 };

function crop(png, dot) {
  const w = CROP.left + CROP.right, h = CROP.up + CROP.down;
  const x0 = Math.floor(dot.x) - CROP.left, y0 = Math.floor(dot.y) - CROP.up;
  const out = blank(w, h);
  over(out, png, x0, y0, w, h);
  cross(out, dot.x - x0, dot.y - y0, 8);
  // A thin grey frame so stacked crops read as separate.
  for (let x = 0; x < w; x++) for (const y of [0, h - 1]) { const i = (y * w + x) * 4; out.data[i] = out.data[i + 1] = out.data[i + 2] = 180; }
  for (let y = 0; y < h; y++) for (const x of [0, w - 1]) { const i = (y * w + x) * 4; out.data[i] = out.data[i + 1] = out.data[i + 2] = 180; }
  return out;
}

function stack(images) {
  const w = Math.max(...images.map((p) => p.width));
  const h = images.reduce((s, p) => s + p.height, 0);
  const out = blank(w, h);
  let y = 0;
  for (const p of images) { over(out, p, 0, 0, p.width, p.height, 0, y); y += p.height; }
  return out;
}

const write = (file, png) => writeFileSync(file, PNG.sync.write(png, { colorType: 2, deflateLevel: 9 }));

// --- main ----------------------------------------------------------------------------------------------------------

export function measure({ upstream, out, noLabels = false }) {
  const data = path.join(upstream, 'src', 'public', 'data');
  if (!existsSync(data)) throw new Error(`no upstream data directory at ${data} (pass --upstream or set HAZBOT_FLOOD_UPSTREAM)`);
  mkdirSync(out, { recursive: true });
  const result = {
    note: 'GENERATED by scripts/flood-places-measure.mjs (plan 013, unit N0). Labels are PROPOSED, not approved by the owner (plan 013, D7).',
    method: {
      pinColour: 'most frequent opaque colour with g-r>60 and b-r>60',
      pinPixel: `alpha>=200 and RGB distance <= ${PIN_TOLERANCE} from the pin colour`,
      pin: `8-connected component of pin pixels, >= ${MIN_PIN_PIXELS} pixels`,
      dot: 'centroid of non-pin pixels enclosed by the pin on all four axis rays (image px, pixel index + 0.5)',
      tip: 'lowest row of the pin (mean x), image px',
      toPlane: 'u = dot.x / width; v = 1 - dot.y / height (flipY; checked in the browser by flood-map-probe.spec.ts)',
      toCell: `cell = (u * (${GRID} - 1), v * (${GRID} - 1)) (the bridge's fractional cell; grid ${GRID} x ${GRID})`,
    },
    periods: {},
  };
  for (const period of PERIODS) {
    const dir = path.join(data, `${period}-maps`);
    const poiFile = path.join(dir, `${period}_map_03_point_of_interest_labels.png`);
    const poiBuf = readFileSync(poiFile);
    const poi = PNG.sync.read(poiBuf);
    const colour = pinColour(poi);
    if (!colour) throw new Error(`${period}: no teal-family pixel in ${poiFile}`);
    const pins = findPins(poi, colour.rgba);
    const known = LABELS[period];
    const poiSha1 = sha1(poiBuf);
    if (!noLabels) {
      if (known.sha1 !== poiSha1) throw new Error(`${period}: POI image sha1 ${poiSha1} is not the one the labels were read from (${known.sha1}); re-read the labels`);
      if (known.labels.length !== pins.length) throw new Error(`${period}: ${pins.length} pins found, ${known.labels.length} labels recorded`);
    }
    const placeLayers = {};
    for (const name of [`${period}_map_02_place_labels_COMBINED_WITH_HIGHWAYS.png`, `${period}_map_02_place_labels.png`]) {
      const buf = readFileSync(path.join(dir, name));
      const png = PNG.sync.read(buf);
      placeLayers[name] = {
        sha1: sha1(buf),
        drawn: name.includes('COMBINED_WITH_HIGHWAYS'),
        pinsOfPoiColour: findPins(png, colour.rgba).length,
        pixelsOfPoiColour: (() => { let n = 0; const [r, g, b] = colour.rgba; for (let i = 0; i < png.data.length; i += 4) if (png.data[i + 3] >= 200 && Math.hypot(png.data[i] - r, png.data[i + 1] - g, png.data[i + 2] - b) <= PIN_TOLERANCE) n++; return n; })(),
      };
    }
    const rows = pins.map((pin, i) => {
      const label = noLabels ? null : known.labels[i];
      const s = noLabels ? `pin${i + 1}` : slug(label);
      const u = pin.dot.x / poi.width;
      const v = 1 - pin.dot.y / poi.height;
      return {
        id: noLabels ? null : `poi-${s}`,
        label,
        crop: `${period}-${s}.png`,
        dot: pin.dot,
        tip: pin.tip,
        pinCentroid: pin.pinCentroid,
        box: pin.box,
        pinPixels: pin.pinPixels,
        plane: { u: r6(u), v: r6(v) },
        cell: { x: r6(u * (GRID - 1)), y: r6(v * (GRID - 1)) },
        tipCell: { x: r6((pin.tip.x / poi.width) * (GRID - 1)), y: r6((1 - pin.tip.y / poi.height) * (GRID - 1)) },
      };
    });
    result.periods[period] = {
      poiImage: { file: `src/public/data/${period}-maps/${path.basename(poiFile)}`, sha1: poiSha1, width: poi.width, height: poi.height },
      pinColour: colour,
      pins: rows,
      placeLayers,
    };
    // Pictures.
    const crops = rows.map((row) => { const c = crop(poi, row.dot); write(path.join(out, row.crop), c); return c; });
    write(path.join(out, `${period}-sheet.png`), half(stack(crops)));
    const street = PNG.sync.read(readFileSync(path.join(dir, `${period}_map_06a_street.png`)));
    const base = blank(poi.width, poi.height);
    over(base, street, 0, 0, street.width, street.height);
    over(base, poi, 0, 0, poi.width, poi.height);
    for (const row of rows) cross(base, row.dot.x, row.dot.y, 18);
    write(path.join(out, `${period}-overview.png`), half(base));
  }
  // Which places appear in which periods (same id), and how far their dots moved between periods.
  const ids = {};
  for (const period of PERIODS) for (const row of result.periods[period].pins) {
    if (!row.id) continue;
    (ids[row.id] ??= {})[period] = row.dot;
  }
  result.places = Object.fromEntries(Object.keys(ids).sort().map((id) => {
    const seen = ids[id];
    const dots = Object.values(seen);
    const spread = Math.max(0, ...dots.flatMap((a) => dots.map((b) => Math.hypot(a.x - b.x, a.y - b.y))));
    return [id, { periods: PERIODS.filter((p) => seen[p]), maxDotShiftPx: r3(spread) }];
  }));
  const json = JSON.stringify(result, null, 2) + '\n';
  writeFileSync(path.join(out, 'places.json'), json);
  return result;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = args(process.argv.slice(2));
  const upstream = path.resolve(a.upstream ?? process.env.HAZBOT_FLOOD_UPSTREAM ?? path.join(ROOT, 'upstream', 'flooding-model'));
  const out = path.resolve(a.out ?? path.join(ROOT, 'docs', 'completion', '013-N0-data'));
  const r = measure({ upstream, out, noLabels: a.noLabels });
  for (const [period, p] of Object.entries(r.periods)) {
    console.log(`${period}: ${p.pins.length} pins, colour ${p.pinColour.rgba.join(',')}; ${p.pins.map((x) => `${x.id ?? x.crop} dot (${x.dot.x}, ${x.dot.y})`).join('; ')}`);
  }
}
