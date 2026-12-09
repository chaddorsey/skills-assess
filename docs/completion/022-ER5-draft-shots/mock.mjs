#!/usr/bin/env node
// Plan 022, unit ER5 (draft): static mock-ups of the chrome, for looking at it WITHOUT a browser.
// These are NOT the real pages: the boxes are placed by this script following shell.css's rules
// by hand (sizes, gaps, tokens), the field and the charts are blank placeholders, the organism
// pictures are blobs, and all words are drawn with er-sheets' 5x7 dot font (resvg is given no
// fonts), so letter shapes and widths are not Ubuntu's. What they do show truly: the tokens side
// by side, the 12 icons at their shown size on the buttons, the proportions of the frame at
// 1280 x 800, and the fit scale shell.js would apply to a frame of the size computed here.
//
//   node docs/completion/022-ER5-draft-shots/mock.mjs [round]     writes mock-<round>-<n>.png here
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dotText, rasterise } from '../../../scripts/er-sheets.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..', '..');
const T = Object.fromEntries([...readFileSync(path.join(REPO, 'apps/activity/src/sims/evolution-readiness/shell/tokens.css'), 'utf8')
  .matchAll(/--er-([a-z-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
const ICON = (name, colour) => 'data:image/svg+xml;base64,' + Buffer.from(
  readFileSync(path.join(REPO, 'assets/evolution-readiness/icons', name + '.svg'), 'utf8').replaceAll('#6d4d00', colour)).toString('base64');

const VIEW = { w: 1280, h: 800 };
let out = '';
const rect = (x, y, w, h, fill, r = 0, extra = '') => { out += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`; };
const word = (s, x, y, fill, dot = 1) => { const t = dotText(s, x, y, dot, fill); out += t.svg; return t.width; };
const centred = (s, cx, y, fill, dot = 1) => word(s, Math.round(cx - (s.length * 6 * dot - dot) / 2), y, fill, dot);
const icon = (name, x, y, w, h, colour) => { out += `<image x="${x}" y="${y}" width="${w}" height="${h}" href="${ICON(name, colour)}"/>`; };
const panel = (x, y, w, h, fill) => { rect(x, y, w, h, T.white, 7); rect(x + 3, y + 3, w - 6, h - 6, fill, 4); };

// One toolbar button (52 x 50): state 'up' | 'hover' | 'on' | 'disabled'.
const button = (x, y, kind, label, state = 'up') => {
  const bg = state === 'on' ? T['button-on'] : state === 'hover' ? T['button-hover'] : T.button;
  const ink = state === 'on' ? T.white : T.label;
  const op = state === 'disabled' ? ' opacity="0.5"' : '';
  out += `<g${op}>`;
  rect(x, y, 52, 50, bg, 5);
  if (state === 'up' || state === 'hover') rect(x + 3, y + 48, 46, 2, state === 'up' ? T['button-on'] : T.icon);
  if (kind === 'blob' || kind === 'blob-remove') {
    out += `<ellipse cx="${x + 26}" cy="${y + 19}" rx="13" ry="9" fill="${T.text}" opacity="${kind === 'blob' ? 0.55 : 0.3}"/>`;
    if (kind === 'blob-remove') icon('remove', x + 4, y + 3, 44, 28, state === 'on' ? T.white : T.text);
  } else icon(kind, x + 4, y + 3, 44, 28, ink);
  centred(label, x + 26, y + 36, ink);
  out += '</g>';
};

const textButton = (x, y, w, label, state = 'up') => {
  rect(x, y, w, 30, state === 'on' ? T['button-on'] : T.button, 5);
  if (state !== 'on') rect(x + 3, y + 28, w - 6, 2, T['button-on']);
  centred(label, x + w / 2, y + 11, state === 'on' ? T.white : T.label);
};

const card = (x, y, w, h) => { rect(x, y, w, h, T.panel, 5); rect(x + 1, y + 1, w - 2, h - 2, T.white, 4); };
const counter = (x, y, label, value) => {
  card(x, y, 96, 52);
  word(label, x + 10, y + 8, T.label);
  word(value, x + 10, y + 24, T.text, 2);
};

const chart = (x, y, w, h, title) => {
  card(x, y, w, h);
  centred(title, x + w / 2, y + 12, T.text);
  for (let i = 0; i <= 5; i += 1) rect(x + 44, y + 34 + i * ((h - 84) / 5), w - 64, 1, T.text, 0, 'opacity="0.12"');
  rect(x + 44, y + h - 50, w - 64, 1, T.text, 0, 'opacity="0.55"');
};

// The frame of a page: field w x h, `speed` strip or not, the toolbar's buttons, the side panel's
// inner size and a function drawing its contents. Returns the frame's size and the fit scale.
const page = (title, field, speed, buttons, side, drawSide, overlays = () => {}) => {
  // shell.css: a toolbar with remove buttons is a two-row grid (each remove under its add);
  // any other is one wrapping row.
  const paired = buttons.some((b) => b[0] === 'blob-remove');
  const perRow = Math.floor((field.w - 8 + 4) / 56);
  const place = [];
  let col = -1;
  buttons.forEach((b, i) => {
    if (paired) {
      if (b[0] !== 'blob-remove') col += 1;
      place.push([col, b[0] === 'blob-remove' ? 1 : 0]);
    } else place.push([i % perRow, Math.floor(i / perRow)]);
  });
  const rows = Math.max(...place.map((p) => p[1])) + 1;
  const barH = rows * 50 + (rows - 1) * 4 + 8;
  const envW = field.w + 6;
  const envH = field.h + (speed ? 22 : 0) + barH + 6;
  const sideW = side ? side.w + 22 : 0;
  const sideH = side ? side.h + 22 : 0;
  const frameW = 12 + envW + (side ? 6 + sideW : 0);
  const stageH = Math.max(envH, sideH); // shell.css: the two panels stretch to the taller one
  const frameH = 12 + 30 + 6 + stageH;
  const scale = Math.min(1, VIEW.w / frameW, VIEW.h / frameH);
  const dx = Math.max(0, Math.round((VIEW.w - frameW * scale) / 2));
  out = '';
  rect(0, 0, VIEW.w, VIEW.h, T.ground);
  out += `<g transform="translate(${dx} 0) scale(${scale})">`;
  rect(6, 6, frameW - 12, 30, T.header, 7);
  word(title, 16, 17, T.label, 1);
  const ex = 6, ey = 42;
  panel(ex, ey, envW, stageH, T.panel);
  rect(ex + 3, ey + 3, field.w, field.h, T.chrome);
  centred('the field ' + field.w + ' x ' + field.h, ex + 3 + field.w / 2, ey + 3 + field.h / 2, T.text);
  let y = ey + 3 + field.h;
  if (speed) {
    rect(ex + 3, y, field.w, 22, T.header);
    const sx = ex + 3 + field.w - 8 - 150;
    word('speed', sx - 40, y + 8, T.label);
    word('-', sx + 2, y + 8, T.label);
    rect(sx + 15, y + 8, 120, 6, T.white, 3);
    rect(sx + 15 + 54, y + 2, 12, 18, T.white, 4);
    rect(sx + 17 + 54, y + 4, 8, 14, T['button-on'], 2);
    word('.', sx + 141, y + 4, T.label);
    y += 22;
  }
  rect(ex + 3, y, field.w, barH, T.header);
  buttons.forEach((b, i) => button(ex + 3 + 4 + place[i][0] * 56, y + 4 + place[i][1] * 54, b[0], b[1], b[2]));
  if (side) {
    const sx = ex + envW + 6;
    panel(sx, ey, sideW, stageH, T['panel-light']);
    drawSide(sx + 11, ey + 11);
  }
  overlays(ex + 3, ey + 3);
  out += '</g>';
  return { frameW, frameH, scale, rows, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${VIEW.w}" height="${VIEW.h}" viewBox="0 0 ${VIEW.w} ${VIEW.h}">${out}</svg>` };
};

const messageBox = (x, y, lines) => {
  rect(x + 2, y + 5, 314, 40 + lines.length * 12 + 44, T.text, 7, 'opacity="0.25"');
  rect(x, y, 314, 40 + lines.length * 12 + 44, T.header, 7);
  rect(x + 3, y + 3, 308, 34 + lines.length * 12 + 44, T['panel-light'], 4);
  lines.forEach((l, i) => word(l, x + 17, y + 19 + i * 12, T.text));
  rect(x + 17 + 280 - 72, y + 30 + lines.length * 12, 72, 28, T.button, 5);
  rect(x + 17 + 280 - 69, y + 56 + lines.length * 12, 66, 2, T['button-on']);
  centred('ok', x + 17 + 280 - 36, y + 40 + lines.length * 12, T.label);
};

const bubble = (x, y) => {
  rect(x + 2, y + 5, 226, 196, T.text, 7, 'opacity="0.25"');
  rect(x, y, 226, 196, T.header, 7);
  rect(x + 3, y + 3, 220, 190, T.white, 4);
  rect(x + 3, y + 3, 220, 26, T.panel, 4);
  word('rabbit', x + 11, y + 12, T.label);
  icon('close', x + 201, y + 8, 16, 16, T.label);
  rect(x + 8, y + 34, 125, 154, T.chrome);
  [['age', '12'], ['size', '3'], ['energy', '80']].forEach(([k, v], i) => { word(k, x + 138, y + 38 + i * 14, T.label); word(v, x + 200, y + 38 + i * 14, T.text); });
};

const radios = (x, y, w, title, items) => {
  card(x, y, w, 30 + items.length * 22);
  word(title, x + 10, y + 10, T.label);
  items.forEach((it, i) => {
    out += `<circle cx="${x + 19}" cy="${y + 35 + i * 22}" r="7" fill="${T.white}" stroke="${i === 0 ? T['button-on'] : T.text}" stroke-width="1.5"/>`;
    if (i === 0) out += `<circle cx="${x + 19}" cy="${y + 35 + i * 22}" r="4" fill="${T['button-on']}"/>`;
    word(it, x + 34, y + 31 + i * 22, T.text);
  });
};

const level = (x, y, title, top, bottom, pct) => {
  card(x, y, 150, 170);
  word(title, x + 10, y + 10, T.label);
  centred(top, x + 75, y + 28, T.text);
  rect(x + 64, y + 40, 22, 104, T.chrome, 11);
  rect(x + 66, y + 42, 18, 100, T.chrome, 9);
  rect(x + 66, y + 42 + (100 - pct), 18, pct, T.accent, 9);
  centred(bottom, x + 75, y + 152, T.text);
};

const round = process.argv[2] ?? '1';
const pages = [
  () => page('3.4 hawks and rabbits in changing environment', { w: 450, h: 450 }, true,
    [['pause', 'pause'], ['blob', 'grass', 'hover'], ['blob', 'rabbits'], ['blob', 'hawks', 'disabled'], ['info', 'info', 'on'], ['reset', 'reset']],
    { w: 460, h: 300 }, (x, y) => chart(x, y, 460, 300, 'number of rabbits'),
    (fx, fy) => { bubble(fx + 60, fy + 70); }),
  () => page('3.1 single rabbit (controllable)', { w: 450, h: 450 }, false, [['play', 'play'], ['reset', 'reset']],
    { w: 460, h: 498 }, (x, y) => {
      counter(x, y, 'time', '12');
      word('seconds', x + 40, y + 34, T.label);
      const kx = x + 120;
      [['arrow-up', 1, 0], ['arrow-left', 0, 1, 'hover'], ['arrow-right', 2, 1], ['arrow-down', 1, 2, 'on']].forEach(([n, c, r, st]) => {
        rect(kx + c * 47, y + r * 47, 44, 44, st === 'on' ? T['button-on'] : st === 'hover' ? T['button-hover'] : T.button, 5);
        if (st !== 'on') rect(kx + c * 47 + 3, y + r * 47 + 42, 38, 2, T['button-on']);
        icon(n, kx + c * 47 + 10, y + r * 47 + 10, 24, 24, st === 'on' ? T.white : T.label);
      });
      const hx = x + 290;
      centred('hunger', hx + 32, y, T.label);
      centred('very hungry', hx + 32, y + 16, T.text);
      rect(hx + 28, y + 30, 8, 120, T.chrome, 4);
      rect(hx + 22, y + 96, 20, 10, T.white, 5);
      rect(hx + 24, y + 98, 16, 6, T['button-on'], 3);
      centred('not hungry', hx + 32, y + 156, T.text);
      chart(x, y + 198, 460, 300, 'number of plants in field');
    }, (fx, fy) => messageBox(fx + 68, fy + 60, ['the bunny died because it was not able to', 'find enough food to live. click reset and', 'try again'])),
  () => page('4.4 dam model', { w: 500, h: 500 }, false,
    [['play', 'play'], ['blob', 'grass'], ['blob', 'rabbits'], ['info', 'info'], ['reset', 'reset']],
    { w: 458, h: 506 }, (x, y) => {
      card(x, y, 150, 34);
      word('year', x + 10, y + 13, T.label);
      word('1', x + 44, y + 9, T.text, 2);
      textButton(x, y + 44, 96, 'build dam');
      level(x, y + 84, 'water below the dam', 'lots of water', 'little water', 70);
      radios(x, y + 264, 150, 'highlight', ['none', 'big rabbits', 'medium rabbits', 'small rabbits']);
      chart(x + 158, y, 300, 250, 'top of the field');
      chart(x + 158, y + 256, 300, 250, 'bottom of the field');
    }),
  () => page('2.4 field, one plant with variation (water)', { w: 700, h: 740 }, true,
    [['play', 'play'], ['blob', 'seeds'], ['info', 'info'], ['reset', 'reset']],
    { w: 500, h: 460 }, (x, y) => { counter(x, y, 'money remaining', '$20'); chart(x, y + 60, 500, 400, 'number of flowers'); }),
  () => page('4.6 open model: grass, rabbits, hawks and foxes', { w: 500, h: 500 }, false,
    [['play', 'play'], ['blob', 'grass'], ['blob-remove', 'remove'], ['blob', 'rabbits'], ['blob-remove', 'remove', 'hover'], ['blob', 'hawks'], ['blob-remove', 'remove'], ['blob', 'foxes'], ['blob-remove', 'remove', 'on'], ['info', 'info'], ['reset', 'reset']],
    { w: 460, h: 322 }, (x, y) => { word('grass', x, y + 2, T.text); word('rabbits', x + 44, y + 2, T.text); word('hawks', x + 100, y + 2, T.text); word('foxes', x + 144, y + 2, T.text); chart(x, y + 22, 460, 300, 'number of organisms'); },
    (fx, fy) => {
      // the rain dialog of grass-variation, drawn here only to look at it
      rect(fx + 72, fy + 105, 320, 150, T.text, 7, 'opacity="0.25"');
      rect(fx + 70, fy + 100, 320, 150, T.header, 7);
      rect(fx + 73, fy + 103, 314, 144, T.white, 4);
      word('select an amount of rain to test, and then', fx + 87, fy + 119, T.text);
      word('run the experiment', fx + 87, fy + 131, T.text);
      rect(fx + 87, fy + 156, 120, 28, T.header, 5);
      rect(fx + 89, fy + 158, 116, 24, T.white, 3);
      word('most', fx + 97, fy + 167, T.text);
      rect(fx + 87 + 286 - 72, fy + 200, 72, 30, T.button, 5);
      rect(fx + 87 + 286 - 69, fy + 228, 66, 2, T['button-on']);
      centred('ok', fx + 87 + 286 - 36, fy + 211, T.label);
    })
];
pages.forEach((make, i) => {
  const p = make();
  const file = path.join(HERE, `mock-${round}-${i + 1}.png`);
  writeFileSync(file, rasterise(p.svg));
  console.log(`${path.basename(file)}: frame ${p.frameW} x ${p.frameH}, fit scale ${p.scale.toFixed(3)}`);
});
