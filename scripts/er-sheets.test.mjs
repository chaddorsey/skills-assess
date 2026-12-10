// Plan 022, section 7.5 (unit ER5): the sheet maker, scripts/er-sheets.mjs.
//
// The composing is tested without a rasteriser. The rendering tests need @resvg/resvg-js in
// tools/populations-build/node_modules; without it they SKIP and say so (run `npm ci` there).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { composeSheet, dotText, drawingSize, loadResvg, parseArgs, rasterise, writeSheet } from './er-sheets.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ICONS = path.join(REPO, 'assets', 'evolution-readiness', 'icons');
const Resvg = loadResvg();
const skipRender = Resvg ? false : 'SKIPPED: @resvg/resvg-js is not installed (run "npm ci" in tools/populations-build)';

const SVG = (w, h, fill) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${fill}"/></svg>`);
// PNG signature + IHDR's length, name, width and height are all drawingSize reads.
const pngHeader = (w, h) => {
  const b = Buffer.alloc(24);
  b.writeUInt32BE(0x89504e47, 0);
  b.writeUInt32BE(0x0d0a1a0a, 4);
  b.writeUInt32BE(13, 8);
  b.write('IHDR', 12, 'latin1');
  b.writeUInt32BE(w, 16);
  b.writeUInt32BE(h, 20);
  return b;
};
// The pixel at (x, y) of a PNG made by resvg (8-bit RGBA, read back through resvg's own pixels).
const pixelsOf = (svg) => {
  const img = new Resvg(svg, { font: { loadSystemFonts: false } }).render();
  return { width: img.width, height: img.height, at: (x, y) => [...img.pixels.subarray((y * img.width + x) * 4, (y * img.width + x) * 4 + 4)] };
};

test('drawingSize reads a PNG header and an SVG root', () => {
  assert.deepEqual(drawingSize('a.png', pngHeader(250, 108)), { w: 250, h: 108, kind: 'png' });
  assert.deepEqual(drawingSize('a.svg', SVG(44, 28, '#000000')), { w: 44, h: 28, kind: 'svg' });
  assert.deepEqual(drawingSize('b.svg', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 12"/>')), { w: 24, h: 12, kind: 'svg' });
  assert.throws(() => drawingSize('a.png', Buffer.from('not a png, not at all, no')), /not a PNG/);
  assert.throws(() => drawingSize('a.svg', Buffer.from('<html/>')), /not an SVG/);
});

test('dotText draws only rectangles, 6 dots per letter, and nothing for a space', () => {
  const t = dotText('ab', 10, 20, 2, '#222222');
  assert.equal(t.width, 2 * 6 * 2 - 2);
  assert.ok(t.svg.length > 0);
  assert.equal(t.svg.replace(/<rect [^>]*\/>/g, ''), '');
  assert.equal(dotText(' ', 0, 0, 2, '#222222').svg, '');
  // An unknown character is drawn (as an underscore), never dropped.
  assert.ok(dotText('?', 0, 0, 2, '#222222').svg.includes('<rect'));
});

test('composeSheet: each drawing once at shown size and once at 4x, on the background, no <text>', () => {
  const drawings = [
    { name: 'one', file: 'one.svg', bytes: SVG(44, 28, '#ff0000') },
    { name: 'two', file: 'two.svg', bytes: SVG(24, 24, '#0000ff') },
    { name: 'three', file: 'three.png', bytes: pngHeader(100, 60) }
  ];
  const sheet = composeSheet(drawings, { bg: '#ffecc0', cols: 2 });
  assert.equal(sheet.cells.length, 3);
  assert.deepEqual(sheet.cells.map((c) => c.name), ['one', 'two', 'three']);
  // An SVG is shown at its own size; a PNG at half its pixels (sprites are drawn at 2x, plan 7.4).
  assert.deepEqual([sheet.cells[0].shown.w, sheet.cells[0].shown.h], [44, 28]);
  assert.deepEqual([sheet.cells[2].shown.w, sheet.cells[2].shown.h], [50, 30]);
  for (const c of sheet.cells) {
    assert.equal(c.big.w, c.shown.w * 4);
    assert.equal(c.big.h, c.shown.h * 4);
    for (const r of [c.shown, c.big]) {
      assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= sheet.width && r.y + r.h <= sheet.height, `${c.name} inside the sheet`);
    }
  }
  assert.equal((sheet.svg.match(/<image /g) ?? []).length, 6);
  assert.equal((sheet.svg.match(/fill="#ffecc0"/g) ?? []).length, 3);
  assert.ok(!/<text\b/.test(sheet.svg));
  // Same input, same SVG.
  assert.equal(composeSheet(drawings, { bg: '#ffecc0', cols: 2 }).svg, sheet.svg);
  // --shown overrides the size; --scale the enlargement.
  const fixed = composeSheet(drawings.slice(0, 1), { bg: '#ffffff', shown: { w: 22, h: 14 }, scale: 2 });
  assert.deepEqual([fixed.cells[0].shown.w, fixed.cells[0].big.w], [22, 44]);
});

test('composeSheet refuses no drawing, a bad scale and a background that is neither a colour nor a PNG', () => {
  const one = [{ name: 'one', file: 'one.svg', bytes: SVG(4, 4, '#000000') }];
  assert.throws(() => composeSheet([], {}), /no drawing/);
  assert.throws(() => composeSheet(one, { scale: 0 }), /bad scale/);
  assert.throws(() => composeSheet(one, { bg: 'papayawhip' }), /--bg must be/);
  assert.throws(() => composeSheet(one, { bg: '/no/such/background.png' }), /--bg must be/);
});

test('parseArgs', () => {
  const o = parseArgs(['--out', 'x.png', '--bg', '#102030', '--shown', '52x50', '--scale', '2', '--cols', '3', '--dark', 'a.png', 'b.svg']);
  assert.deepEqual(o, { out: 'x.png', bg: '#102030', shown: { w: 52, h: 50 }, scale: 2, cols: 3, dark: true, files: ['a.png', 'b.svg'] });
  assert.throws(() => parseArgs(['a.png']), /--out/);
  assert.throws(() => parseArgs(['--out', 'x.jpg', 'a.png']), /\.png/);
  assert.throws(() => parseArgs(['--out', 'x.png', '--shown', 'big']), /--shown/);
  assert.throws(() => parseArgs(['--out', 'x.png', '--frobnicate']), /unknown option/);
});

test('rasterise refuses an SVG that holds text (resvg is given no fonts)', { skip: skipRender }, () => {
  assert.throws(() => rasterise('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><text>a</text></svg>', Resvg), /<text>/);
});

test('a rendered sheet has the drawing at shown size and at 4x on the background colour', { skip: skipRender }, () => {
  const sheet = composeSheet([{ name: 'red', file: 'red.svg', bytes: SVG(10, 6, '#ff0000') }], { bg: '#00ff00', cols: 1 });
  const px = pixelsOf(sheet.svg);
  assert.equal(px.width, sheet.width);
  assert.equal(px.height, sheet.height);
  const { shown, big } = sheet.cells[0];
  assert.deepEqual(px.at(shown.x + 5, shown.y + 3), [255, 0, 0, 255]);
  assert.deepEqual(px.at(big.x + 20, big.y + 12), [255, 0, 0, 255]);
  assert.deepEqual(px.at(big.x + big.w - 1, big.y + big.h - 1), [255, 0, 0, 255]);
  // Between the two, and just above the small one: the background.
  assert.deepEqual(px.at(shown.x + shown.w + 4, shown.y + 3), [0, 255, 0, 255]);
  assert.deepEqual(px.at(shown.x + 5, shown.y - 3), [0, 255, 0, 255]);
});

test('writeSheet writes the PNG and its JSON; two runs give identical bytes; a PNG background is used', { skip: skipRender }, () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'hazbot-er-sheets-'));
  try {
    const files = ['play', 'pause', 'reset'].map((n) => path.join(ICONS, n + '.svg'));
    const a = writeSheet({ out: path.join(dir, 'a.png'), bg: '#ffecc0', shown: null, scale: 4, cols: 6, dark: false, files }, Resvg);
    const b = writeSheet({ out: path.join(dir, 'b.png'), bg: '#ffecc0', shown: null, scale: 4, cols: 6, dark: false, files }, Resvg);
    assert.ok(readFileSync(a.out).equals(readFileSync(b.out)), 'identical bytes on two runs');
    assert.deepEqual(drawingSize(a.out), { w: a.width, h: a.height, kind: 'png' });
    const record = JSON.parse(readFileSync(a.json, 'utf8'));
    assert.deepEqual(record.cells.map((c) => c.name), ['play', 'pause', 'reset']);
    assert.equal(record.background, '#ffecc0');
    assert.equal(record.scale, 4);
    // The sheet just written, as the background of another (a PNG to stand on).
    const c = writeSheet({ out: path.join(dir, 'c.png'), bg: a.out, shown: null, scale: 4, cols: 6, dark: true, files: files.slice(0, 1) }, Resvg);
    assert.ok(existsSync(c.out));
    assert.equal(JSON.parse(readFileSync(c.json, 'utf8')).background, 'a.png');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
