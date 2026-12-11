// Plan 022, unit ER0: gate D, "the models are retained". The redrawn art (patches 0002 and
// 0003, units ER6 and ER7) may change how organisms and environments are drawn, never what
// they are. This test holds that, in Node, without a browser:
//
// 1. Each compiled species and environment file of the clone (as it stands, patched or not)
//    is run in a Node `vm` with a recording `require`; the dump of {speciesName, agentClass
//    name, defs, traits} per species and {columns, rows, wrap, seasonLengths, barriers, rule
//    count} per environment must equal, byte for byte, fixtures/evolution-readiness/
//    species.json and environments.json. Those two files were written in ER0 from the
//    unpatched pin (HAZBOT_ER_WRITE_RETAINED=1, which refuses unless the clone's HEAD is the
//    pin itself). Image paths, scales and anchors (imageRules, imgPath, winterImgPath) are
//    not in the dump: those are what the art may change.
// 2. Reading the patch files themselves: patches/evolution-readiness/ holds no file but the
//    three plan 022 K6 names, and every line 0002 and 0003 add or remove under
//    interactives/models/ contains `images/` or `imagePath`.
//
// Part 1 needs the clone (npm run upstream:sync -- evolution-readiness) and the compiler
// (tools/populations-build, npm ci there); without either it skips and says so. Part 2
// always runs. With no patch it passes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KEY = 'evolution-readiness';
const CLONE = path.join(REPO, 'upstream', KEY);
const INTERACTIVES = path.join(CLONE, 'interactives');
const FIXTURES = path.join(REPO, 'fixtures', KEY);
const PATCHES = path.join(REPO, 'patches', KEY);
// 2026-12-10, at the owner's word ("fix the rabbit move() call"): a fourth patch, 0004-rabbit-arrow-move.patch, beyond
// plan 022 K6's three (was: the three names only). It changes one line in each of the two steered rabbit models: the
// arrow press calls move with the speed the handler sets, where upstream's bare move() made the library throw.
// 2026-12-10, plan 025 K8 / unit RP2 (the owner allowed the exception for determinism under replay): a fifth,
// 0005-hawk-timers-by-step.patch. It changes only interactives/models/hawk-controllable.coffee: the model's two
// setTimeout calls (wings back to 0 after a strike, the "+1" agent's death) become counts of model steps.
const K6_PATCHES = ['0001-no-own-logging.patch', '0002-redrawn-organisms.patch', '0003-redrawn-environments.patch', '0004-rabbit-arrow-move.patch', '0005-hawk-timers-by-step.patch'];
const WRITE = process.env.HAZBOT_ER_WRITE_RETAINED === '1';

// The compiler, if installed; otherwise the reason part 1 skips.
let compileCoffee = null;
let skipReason = null;
if (!existsSync(INTERACTIVES)) {
  skipReason = `no clone at ${CLONE}: run npm run upstream:sync -- ${KEY}`;
} else {
  try {
    ({ compileCoffee } = await import('../tools/populations-build/compile.mjs'));
  } catch (e) {
    skipReason = `the compiler is not installed (npm ci in tools/populations-build): ${e.message.split('\n')[0]}`;
  }
}
if (skipReason) console.log(`[er-retained] SKIPPING the model comparison: ${skipReason}`);

// ---- the recording require -------------------------------------------------------------

class Trait { constructor(options) { this.options = options; } }
class Rule { constructor(options) { this.options = options; } }
class Species { constructor(options) { this.options = options; } }
class Environment {
  constructor(options) { this.options = options; this.rules = []; this.cellSets = 0; }
  addRule(rule) { this.rules.push(rule); }
  set() { this.cellSets += 1; }
}
// The agent classes a species may name: stubs that carry the library's class names.
const named = (name) => ({ [name]: class {} })[name];
const AGENT_CLASSES = {
  'models/agents/basic-plant': named('BasicPlant'),
  'models/agents/fast-plant': named('FastPlant'),
  'models/agents/basic-animal': named('BasicAnimal'),
  'models/inanimate': named('Inanimate')
};
const MODULES = { 'models/trait': Trait, 'models/rule': Rule, 'models/species': Species, 'models/environment': Environment, ...AGENT_CLASSES };

// Runs one compiled file; returns {registered: name, exports, required: [names]}.
const runCompiled = (js, file) => {
  const required = [];
  let registered = null;
  let exported;
  const rec = (name) => {
    required.push(name);
    if (!Object.hasOwn(MODULES, name)) throw new Error(`${file}: requires "${name}", which the recording require does not provide`);
    return MODULES[name];
  };
  rec.register = (name, fn) => {
    if (registered) throw new Error(`${file}: registers twice (${registered}, ${name})`);
    registered = name;
    const module = { exports: {} };
    fn(module.exports, rec, module);
    exported = module.exports;
  };
  vm.runInNewContext(js, { require: rec }, { filename: file });
  if (!registered) throw new Error(`${file}: registers no module`);
  return { registered, exports: exported, required };
};

// JSON with traits, rules and functions made visible: a Trait as its options, a function as its source.
const replacer = (_key, value) => {
  if (value instanceof Trait) return { Trait: value.options };
  if (typeof value === 'function') return { function: String(value) };
  if (value === undefined) return null;
  return value;
};
const dumpText = (obj) => JSON.stringify(obj, replacer, 2) + '\n';

const coffeeFiles = (dir) => readdirSync(path.join(INTERACTIVES, dir)).filter((f) => f.endsWith('.coffee')).sort();

const speciesDump = () => {
  const out = {};
  for (const f of coffeeFiles('species')) {
    const file = `species/${f}`;
    const r = runCompiled(compileCoffee(readFileSync(path.join(INTERACTIVES, file), 'utf8'), file), file);
    assert.ok(r.exports instanceof Species, `${file} exports a Species`);
    const o = r.exports.options;
    out[f.replace(/\.coffee$/, '')] = {
      registers: r.registered,
      speciesName: o.speciesName,
      agentClass: o.agentClass?.name ?? null,
      defs: o.defs ?? null,
      traits: (o.traits ?? []).map((t) => (t instanceof Trait ? t.options : t))
    };
  }
  return out;
};

const environmentsDump = () => {
  const out = {};
  for (const f of coffeeFiles('environments')) {
    const file = `environments/${f}`;
    const r = runCompiled(compileCoffee(readFileSync(path.join(INTERACTIVES, file), 'utf8'), file), file);
    assert.ok(r.exports instanceof Environment, `${file} exports an Environment`);
    const o = r.exports.options;
    out[f.replace(/\.coffee$/, '')] = {
      registers: r.registered,
      columns: o.columns ?? null,
      rows: o.rows ?? null,
      wrap: { eastWest: o.wrapEastWest ?? null, northSouth: o.wrapNorthSouth ?? null },
      seasonLengths: o.seasonLengths ?? null,
      barriers: o.barriers ?? null,
      ruleCount: r.exports.rules.length
    };
  }
  return out;
};

const pin = () => JSON.parse(readFileSync(path.join(REPO, 'upstream.lock.json'), 'utf8'))[KEY].commit;
const head = () => execFileSync('git', ['-C', CLONE, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();

// ---- part 1: the models are retained --------------------------------------------------

const compare = (name, text) => {
  const file = path.join(FIXTURES, name);
  if (WRITE) {
    assert.equal(head(), pin(), `HAZBOT_ER_WRITE_RETAINED writes only from the unpatched pin; the clone is at ${head()}`);
    mkdirSync(FIXTURES, { recursive: true });
    writeFileSync(file, text);
    console.log(`[er-retained] wrote ${file}`);
  }
  assert.ok(existsSync(file), `${file} is missing`);
  assert.ok(readFileSync(file, 'utf8') === text, `${name} differs from the dump of the clone's compiled files: a trait, def, grid, season, barrier or rule changed`);
};

test('species: speciesName, agent class, defs and traits equal species.json byte for byte', { skip: skipReason ?? false }, () => {
  const dump = speciesDump();
  assert.equal(Object.keys(dump).length, 10);
  compare('species.json', dumpText(dump));
});

test('environments: grid, wrap, seasons, barriers and rule count equal environments.json byte for byte', { skip: skipReason ?? false }, () => {
  const dump = environmentsDump();
  assert.equal(Object.keys(dump).length, 11);
  compare('environments.json', dumpText(dump));
});

// ---- part 2: only the named patches, and the art patches touch only image lines in models --

const patchFiles = () => (existsSync(PATCHES) ? readdirSync(PATCHES).sort() : []);

// The changed lines of a patch, each with the file it is in.
const changedLines = (text) => {
  const out = [];
  let file = null;
  for (const line of text.split('\n')) {
    const d = /^diff --git a\/(\S+) b\/(\S+)$/.exec(line);
    if (d) { file = d[2]; continue; }
    if (!file || line.startsWith('+++ ') || line.startsWith('--- ')) continue;
    if ((line.startsWith('+') || line.startsWith('-')) && !line.startsWith('-- ')) out.push({ file, line });
  }
  return out;
};

const modelLinesAreImageLines = (text) =>
  changedLines(text).filter(({ file }) => file.startsWith('interactives/models/'))
    .filter(({ line }) => !(line.includes('images/') || line.includes('imagePath')));

test('patches/evolution-readiness holds no file but the three plan 022 K6 names', () => {
  for (const f of patchFiles()) assert.ok(K6_PATCHES.includes(f), `${f} is not a patch plan 022 K6 names`);
});

test('every line patches 0002 and 0003 add or remove under interactives/models/ contains images/ or imagePath', () => {
  for (const f of patchFiles().filter((n) => n.startsWith('0002-') || n.startsWith('0003-'))) {
    const bad = modelLinesAreImageLines(readFileSync(path.join(PATCHES, f), 'utf8'));
    assert.deepEqual(bad, [], `${f} changes model lines that are not image lines`);
  }
});

test('the model-line check itself: an image line passes, a rule line under models/ fails, a species line is not its concern', () => {
  const patch = [
    'diff --git a/interactives/models/m.coffee b/interactives/models/m.coffee', '--- a/interactives/models/m.coffee', '+++ b/interactives/models/m.coffee',
    '@@ -1,3 +1,3 @@', '-    imagePath: "images/agents/a.png"', '+    imagePath: "images/agents/b.png"', ' x',
    '-  env.setBackground "images/environments/snow-1.png"', '+  env.setBackground "images/environments/snow-v1.png"',
    '-    limit: 30', '+    limit: 31',
    'diff --git a/interactives/species/s.coffee b/interactives/species/s.coffee', '--- a/interactives/species/s.coffee', '+++ b/interactives/species/s.coffee',
    '@@ -1 +1 @@', '-  scale: 0.2', '+  scale: 0.3', '-- ', '2.0', ''
  ].join('\n');
  assert.deepEqual(modelLinesAreImageLines(patch).map((l) => l.line), ['-    limit: 30', '+    limit: 31']);
});
