// Plan 022, unit ER5: the chrome's files, checked in Node without a browser.
//
// 1. The 12 icons of plan section 7.3 D exist under assets/evolution-readiness/icons/ (and no
//    other .svg); each is well-formed XML whose root is <svg> with a `viewBox` of four numbers;
//    none contains `<image`; none contains a URL; each is a flat glyph of one colour.
//    "No URL", precisely: an SVG file that is to be used as an image must declare the SVG
//    namespace, and a namespace NAME is spelled like an address
//    (xmlns="http://www.w3.org/2000/svg") though nothing ever fetches it. So that one attribute,
//    with exactly that value, is allowed exactly once, on the root; with it removed, the file may
//    contain none of: `://`, `url(`, `href`, `src=`, `data:`, `@import`, `xmlns:`, `<!DOCTYPE`,
//    `<!ENTITY`, `<?xml-stylesheet`, or an element that can load or run something (`<script`,
//    `<style`, `<use`, `<foreignObject`, `<a `, `<iframe`).
// 2. build-sim: ER_SHELL names no upstream stylesheet and copies the icons; installErShell into a
//    temporary folder gives `icons/<12 files>` and no `css/upstream.css`.
// 3. markup.js's TOOLBARS against the models at the pin: for each incarnation the buttons the
//    library will build from that model's `new Interactive` options, in order. Needs the clone
//    (npm run upstream:sync -- evolution-readiness); without it this part SKIPS and says so.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ER_SHELL, installErShell } from './build-sim.mjs';
import { loadResvg } from './er-sheets.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ICON_DIR = path.join(REPO, 'assets', 'evolution-readiness', 'icons');
const SHELL = path.join(REPO, 'apps', 'activity', 'src', 'sims', 'evolution-readiness', 'shell');
const CLONE = path.join(REPO, 'upstream', 'evolution-readiness');
const ICONS = ['play', 'pause', 'reset', 'info', 'carry', 'remove', 'close', 'arrow-up', 'arrow-down', 'arrow-left', 'arrow-right', 'carry-cursor'];
const NAMESPACE = 'xmlns="http://www.w3.org/2000/svg"';
const FORBIDDEN = ['://', 'url(', 'href', 'src=', 'data:', '@import', 'xmlns:', '<!DOCTYPE', '<!ENTITY', '<?xml-stylesheet', '<script', '<style', '<use', '<foreignObject', '<a ', '<iframe'];
// The glyph colour (tokens.css's --er-label), and white for the cursor's outline only.
const GLYPH = '#6d4d00';

// A small well-formedness check: every tag closes in order, attributes are quoted, one root.
// Returns the root's {name, attrs} and the element names seen.
const parseXml = (text) => {
  const stack = [];
  const names = [];
  let root = null;
  let last = 0;
  const tag = /<(\/?)([A-Za-z][\w:-]*)((?:\s+[\w:-]+="[^"<]*")*)\s*(\/?)>/g;
  for (let m = tag.exec(text); m; m = tag.exec(text)) {
    const between = text.slice(last, m.index);
    assert.ok(!between.includes('<'), `a stray "<" before offset ${m.index}`);
    if (stack.length === 0) assert.equal(between.trim(), '', 'text outside the root');
    last = m.index + m[0].length;
    const [, closing, name, attrText, selfClosing] = m;
    if (closing) {
      assert.equal(stack.pop(), name, `</${name}> closes the wrong element`);
      continue;
    }
    assert.ok(root === null || stack.length > 0, 'a second root element');
    const attrs = Object.fromEntries([...attrText.matchAll(/([\w:-]+)="([^"]*)"/g)].map((a) => [a[1], a[2]]));
    if (root === null) root = { name, attrs };
    names.push(name);
    if (!selfClosing) stack.push(name);
  }
  assert.deepEqual(stack, [], 'an element is left open');
  assert.equal(text.slice(last).trim(), '', 'text after the root');
  assert.ok(root, 'no element');
  return { root, names };
};

test('the icons folder holds exactly the 12 icons of plan 7.3 D', () => {
  assert.deepEqual(readdirSync(ICON_DIR).filter((f) => f.endsWith('.svg')).sort(), ICONS.map((i) => i + '.svg').sort());
});

for (const icon of ICONS) {
  test(`icon ${icon}: SVG with a viewBox, no <image, no URL, one flat colour`, () => {
    const text = readFileSync(path.join(ICON_DIR, icon + '.svg'), 'utf8');
    const { root, names } = parseXml(text);
    assert.equal(root.name, 'svg');
    assert.equal(root.attrs.xmlns, 'http://www.w3.org/2000/svg');
    const box = (root.attrs.viewBox ?? '').trim().split(/[\s,]+/).map(Number);
    assert.equal(box.length, 4, 'viewBox has four numbers');
    assert.ok(box.every(Number.isFinite) && box[2] > 0 && box[3] > 0, `viewBox "${root.attrs.viewBox}"`);
    assert.ok(!/<image/i.test(text), 'contains <image');
    // No URL (see the header): the namespace declaration once, on the root, then nothing URL-like.
    assert.equal(text.split(NAMESPACE).length - 1, 1, 'the SVG namespace is declared exactly once');
    const rest = text.replace(NAMESPACE, '');
    for (const bad of FORBIDDEN) assert.ok(!rest.toLowerCase().includes(bad.toLowerCase()), `contains ${bad}`);
    // Only shapes: no gradient, filter, pattern, mask or text.
    for (const name of names) assert.ok(['svg', 'title', 'path', 'rect', 'circle', 'ellipse', 'line', 'polygon', 'polyline', 'g'].includes(name), `<${name}>`);
    // Flat and single-colour.
    const colours = new Set([...text.matchAll(/\b(?:fill|stroke)="([^"]+)"/g)].map((m) => m[1]).filter((c) => c !== 'none'));
    const allowed = icon === 'carry-cursor' ? [GLYPH, '#ffffff'] : [GLYPH];
    for (const c of colours) assert.ok(allowed.includes(c), `colour ${c}`);
    assert.ok(colours.has(GLYPH));
    assert.ok(!/opacity/.test(text), 'no transparency');
  });
}

test('every icon rasterises to a picture with ink in it', { skip: loadResvg() ? false : 'SKIPPED: @resvg/resvg-js is not installed (run "npm ci" in tools/populations-build)' }, () => {
  const Resvg = loadResvg();
  for (const icon of ICONS) {
    const img = new Resvg(readFileSync(path.join(ICON_DIR, icon + '.svg'), 'utf8'), { font: { loadSystemFonts: false } }).render();
    let inked = 0;
    for (let i = 3; i < img.pixels.length; i += 4) if (img.pixels[i] > 128) inked += 1;
    const share = inked / (img.width * img.height);
    assert.ok(share > 0.05 && share < 0.7, `${icon}: ${Math.round(share * 100)}% of its box is ink`);
  }
});

test('ER_SHELL names no upstream stylesheet and copies the icons', () => {
  assert.equal(ER_SHELL.upstreamCss, undefined);
  assert.deepEqual(ER_SHELL.icons, { fromRepo: 'assets/evolution-readiness/icons', to: 'icons' });
  assert.equal(ER_SHELL.fromRepo, 'apps/activity/src/sims/evolution-readiness/shell');
});

test('installErShell: the bundle gets icons/<the 12> and the shell with tokens.css, and no css/upstream.css', () => {
  const out = mkdtempSync(path.join(tmpdir(), 'hazbot-er-chrome-'));
  try {
    // No clone is needed for the shell and the icons; the images are another part of the spec.
    const written = installErShell(REPO, path.join(out, 'no-clone'), { fromRepo: ER_SHELL.fromRepo, icons: ER_SHELL.icons }, out, () => assert.fail('nothing is fetched'));
    assert.ok(written.includes('icons/'));
    assert.deepEqual(readdirSync(path.join(out, 'icons')).sort(), ICONS.map((i) => i + '.svg').sort());
    for (const icon of ICONS) {
      assert.ok(readFileSync(path.join(out, 'icons', icon + '.svg')).equals(readFileSync(path.join(ICON_DIR, icon + '.svg'))), icon);
    }
    for (const f of ['index.html', 'markup.js', 'shell.js', 'shell.css', 'tokens.css', 'charts.js']) assert.ok(existsSync(path.join(out, f)), f);
    assert.ok(!existsSync(path.join(out, 'css', 'upstream.css')));
    assert.ok(!existsSync(path.join(out, 'css')));
    assert.deepEqual(readdirSync(out).filter((f) => /\.test\.ts$/.test(f)), []);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('installErShell refuses an icons folder with no .svg in it', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'hazbot-er-chrome-'));
  try {
    mkdirSync(path.join(root, 'shell'));
    writeFileSync(path.join(root, 'shell', 'index.html'), '<!DOCTYPE html>');
    mkdirSync(path.join(root, 'icons'));
    assert.throws(() => installErShell(root, root, { fromRepo: 'shell', icons: { fromRepo: 'icons', to: 'icons' } }, path.join(root, 'out')), /no icon/);
    assert.ok(!existsSync(path.join(root, 'out')));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// markup.js is a classic browser script that sets window.ErMarkup.
const loadMarkup = () => {
  const win = {};
  new Function('window', readFileSync(path.join(SHELL, 'markup.js'), 'utf8'))(win);
  return win.ErMarkup;
};

test('the shell links tokens.css and shell.css and not the upstream stylesheet', () => {
  const er = loadMarkup();
  assert.ok(er.STYLESHEETS.includes('tokens.css') && er.STYLESHEETS.includes('shell.css'));
  assert.ok(er.STYLESHEETS.indexOf('tokens.css') < er.STYLESHEETS.indexOf('shell.css'));
  assert.ok(!er.STYLESHEETS.some((s) => s.includes('upstream')));
  for (const f of readdirSync(SHELL).filter((n) => /\.(js|css|html)$/.test(n))) {
    const text = readFileSync(path.join(SHELL, f), 'utf8');
    assert.ok(!/href="css\/upstream\.css"|url\(css\/upstream/.test(text), `${f} loads css/upstream.css`);
  }
});

// The buttons the library builds from a model's `new Interactive` options (ui/toolbar in
// vendor.js): play, pause, each add button (then its remove button), the tools, reset; by kind.
const expectedToolbar = (coffee) => {
  const lines = coffee.split('\n');
  const from = lines.findIndex((l) => l.includes('new Interactive'));
  const to = lines.findIndex((l, i) => i > from && l.includes('getEnvironmentPane'));
  assert.ok(from >= 0 && to > from, 'the Interactive options were not found');
  const block = lines.slice(from, to).map((l) => l.replace(/#.*$/, ''));
  assert.ok(!block.some((l) => /playButton:\s*false|resetButton:\s*false/.test(l)), 'a model without play or reset');
  const ids = ['play', 'pause'];
  const tools = [];
  for (const l of block) {
    if (/^\s*species:/.test(l)) ids.push('add');
    else if (/showRemoveButton:\s*true/.test(l)) ids.push('remove');
    else if (/ToolButton\.INFO_TOOL/.test(l)) tools.push('info');
    else if (/ToolButton\.CARRY_TOOL/.test(l)) tools.push('carry');
  }
  return [...ids, ...tools, 'reset'];
};

test('expectedToolbar reads an Interactive block', () => {
  const coffee = ['@interactive = new Interactive', '  addOrganismButtons: [', '    {', '      species: plantSpecies', '      showRemoveButton: true', '    }', '    {', '      species: rabbitSpecies', '    }', '  ]',
    '  toolButtons: [', '    { type: ToolButton.INFO_TOOL }', '  ]', "document.getElementById('environment').appendChild @interactive.getEnvironmentPane()"].join('\n');
  assert.deepEqual(expectedToolbar(coffee), ['play', 'pause', 'add', 'remove', 'add', 'info', 'reset']);
});

test("TOOLBARS names, for each incarnation, the buttons its model's Interactive builds, in order",
  { skip: existsSync(path.join(CLONE, 'interactives', 'models')) ? false : 'SKIPPED: no clone (npm run upstream:sync -- evolution-readiness)' }, () => {
    const er = loadMarkup();
    const manifest = JSON.parse(readFileSync(path.join(SHELL, '..', 'incarnations.json'), 'utf8')).incarnations;
    assert.equal(manifest.length, 24);
    for (const inc of manifest) {
      const model = inc.scripts.find((s) => s.startsWith('models/')).replace(/\.js$/, '.coffee');
      const want = expectedToolbar(readFileSync(path.join(CLONE, 'interactives', model), 'utf8'));
      // An add button is `add-<name>` and its remove button `remove-<the same name>` (markup.js).
      const ids = er.toolbar(inc.id).map((b) => b.testid);
      assert.deepEqual(ids.map((t) => t.replace(/^(add|remove)-.*$/, '$1')), want, inc.id);
      assert.equal(new Set(ids).size, ids.length, `${inc.id}: every toolbar testid once`);
      ids.forEach((t, i) => { if (t.startsWith('remove-')) assert.equal(ids[i - 1], `add-${t.slice(7)}`, inc.id); });
    }
  });
