#!/usr/bin/env node
// Plan 023, unit EC5: how the Evolution Readiness claim records, reveal entries, dependencies and gaps were written.
// Kept as provenance (as docs/completion/023-EC3/merge-parts.mjs is): the authored files it writes ARE the stores; a
// later unit edits them directly, not this script. Run from the worktree root with the pinned clone present
// (`upstream/evolution-readiness/`, or the symlink the common brief describes):
//   node docs/completion/023-EC5/build-evo-claims.mjs
// It writes:
//  - docs/pedagogy/store/authored/{claims-evo,reveal-evo,dependencies-evo,gaps-evo}.json;
//  - in docs/sims/evolution-readiness/inputs/model-rules/<incarnation>.md, a last section "Lines the claim records
//    quote (plan 023, unit EC5; BG26)" holding every fenced quotation a claim record's evidence names (EC1's fence
//    format, checked against the clone by scripts/er-curriculum-reconcile.test.mjs);
//  - in docs/pedagogy/store/authored/claim-kinds.json, the five ST-E statements that make no claim about the model
//    (ST-E-003, 009, 025, 044, 050) moved from `classified` to `unclassified` with their `about` label.
// Every record is PROPOSED (plan 023 D3): `reviewed_by_owner: false`, no decision. Truth is the model's, read from the
// pinned source (D16); nothing was run.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const CLONE = path.join(ROOT, 'upstream/evolution-readiness');
const RULES = 'docs/sims/evolution-readiness/inputs/model-rules';
const MESSAGES = 'docs/sims/evolution-readiness/inputs/messages.json';
const AUTH = 'docs/pedagogy/store/authored';
const FORBIDDEN = ['correct', 'incorrect', 'wrong', 'failed', 'mistake', 'properly'];
const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const json = (f) => JSON.parse(read(f));
const UNIT = 'Plan 023, unit EC5';
const SECTION = '## Lines the claim records quote (plan 023, unit EC5; BG26)';

// ---- Quotations ----------------------------------------------------------------------------------------------------
// q(md, clonePath, find, n, quote): a fence of n lines of the clone, from the first line containing `find`, added to
// model-rules/<md>.md; the evidence item quotes `quote` (a part of one line of it).
const fences = new Map(); // md -> [{path, a, b, body}]
const cloneLines = new Map();
function linesOf(p) {
  if (!cloneLines.has(p)) cloneLines.set(p, readFileSync(path.join(CLONE, p), 'utf8').split('\n'));
  return cloneLines.get(p);
}
function q(md, p, find, n = 1, quote = find, note = undefined) {
  const lines = linesOf(p);
  const i = lines.findIndex((l) => l.includes(find));
  if (i < 0) throw new Error(`${p}: no line contains ${JSON.stringify(find)}`);
  const a = i + 1, b = i + n;
  const body = lines.slice(a - 1, b).join('\n');
  if (!body.includes(quote)) throw new Error(`${p}:${a}-${b} does not contain ${JSON.stringify(quote)}`);
  const list = fences.get(md) ?? [];
  if (!list.some((f) => f.path === p && f.a === a && f.b === b)) list.push({ path: p, a, b, body });
  fences.set(md, list);
  return { source: 'model-rules', file: `${RULES}/${md}.md`, quote, clone: `${p} lines ${a}-${b}`, settles: 'model', ...(note ? { note } : {}) };
}
// A message of the model, quoted from messages.json (EC1's extraction of the model's own strings).
function msg(quote, note = undefined) {
  if (!read(MESSAGES).includes(quote)) throw new Error(`messages.json lacks ${JSON.stringify(quote)}`);
  return { source: 'messages', file: MESSAGES, quote, settles: 'model', ...(note ? { note } : {}) };
}

const M = 'interactives/models/';
const E = 'interactives/environments/';
const S = 'interactives/species/';
const V = 'vendor.js';
// Shared rules, quoted in the model-rules file of the first page that needs them.
const sunBoxDiff = (md) => q(md, `${E}sunlight-flowerboxes.coffee`, 'diff = Math.abs((11 - size) - sunlight)', 2, 'diff = Math.abs((11 - size) - sunlight)');
const sunBoxFlowers = (md) => q(md, `${E}sunlight-flowerboxes.coffee`, "flowers = agent.get('age') > agent.species.defs.MATURITY_AGE and agent.get('health') >= 0.95", 1);
const sunBoxImmortal = (md) => q(md, `${E}sunlight-flowerboxes.coffee`, "immortal = agent.get('age') < (agent.species.defs.SPROUT_AGE + 10) or agent.get('health') >= 0.87", 1);
const waterBoxDiff = (md) => q(md, `${E}water-flowerboxes.coffee`, "size  = agent.get 'root size'", 4, 'diff = Math.abs(size - (water*10))');
const clone = (md) => q(md, V, 'Agent.prototype._clone = function() {', 7, 'clone.set(prop, this._props[prop]);', 'A young one starts as a copy of its parent\'s properties.');
const mutate = (md) => q(md, V, 'Agent.prototype._mutate = function() {', 7, 'if (trait.mutatable && Math.random() < this.species.defs.CHANCE_OF_MUTATION) {', 'A trait changes only here, when a young one is made, by a fixed chance; nothing reads the place.');
const winterHalves = (md) => q(md, V, "if (season === 'winter' && !this.get('is immortal')) {", 4, "this.set('health', health * 0.5);");
const fieldFall = (md) => q(md, `${E}sunlight-field.coffee`, `agent.get('season') is "fall"`, 3, "agent.set 'is immortal', false");
const fieldNoFlower = (md) => q(md, `${E}sunlight-field.coffee`, "agent.get('health') <= 0.99", 3, "agent.set 'chance of flowering', 0");
const seedsOnlyWithFlowers = (md) => q(md, V, "if (this.get('has flowers')) {", 4, 'this.createSeeds();');
const eatPrey = (md) => q(md, V, 'BasicAnimal.prototype._eatPrey = function(agent) {', 7, 'agent.die();');
const deplete = (md) => q(md, V, 'BasicAnimal.prototype._depleteEnergy = function() {', 9, 'return this.set(\'energy\', Math.max(0, currEnergy - rate));');
const starve = (md) => q(md, V, 'BasicAnimal.prototype._getSurvivalChances = function() {', 9, 'energyPct = 1 - Math.pow(1 - (energy / 100), 8);');
const noMateUnfed = (md) => q(md, V, 'BasicAnimal.prototype._desireToMate = function() {', 1, 'BasicAnimal.prototype._desireToMate = function() {', 'Read with the library lines after it: an animal that has never eaten has no wish to mate (plan 023 EC4 review, vendor.js l.35630).');
const seen = (md) => q(md, V, "opts.camo && agent instanceof BasicAnimal && ExtMath.randomFloat() > agent.get('chance of being seen')", 1);
const desertPrey = (md) => q(md, `${E}desert.coffee`, "trait = new Trait({name: 'roots', possibleValues: [agent.get('size')]})", 2, "trait = new Trait({name: 'roots', possibleValues: [agent.get('size')]})");
const desertRoots1 = (md) => q(md, `${E}desert.coffee`, "return agent instanceof FastPlant && agent.get('roots') is 1", 8, "agent.set 'chance of survival', (1 - (dryness * 0.1))");
const mut03 = (md) => q(md, `${M}field-one-plant-variation.coffee`, 'plantSpecies.defs.CHANCE_OF_MUTATION = 0.3', 1);
const mut03w = (md) => q(md, `${M}field-water-one-plant-variation.coffee`, 'plantSpecies.defs.CHANCE_OF_MUTATION = 0.3', 1);
const sixYoung = (md) => q(md, `${M}three-sunlight.coffee`, 'if i < 5', 6, "child.set('size', 4)");
const graphCountsLeaf = (md) => q(md, `${M}five-sunlight-three-plants-graph.coffee`, "counts[agent.get('size')] += 1 if agent.get('has flowers')", 1);

// ---- The statements -------------------------------------------------------------------------------------------------
const statements = json(`${AUTH}/statements-evo.json`).statements;
const proposedIds = json('docs/pedagogy/store/proposed-statements-evo.json').rows.map((r) => r.id);
const stmt = new Map(statements.map((s) => [s.id, s]));
const pagesOf = (id) => stmt.get(id).pages.map((p) => p.replace(/^lesson:E:/, ''));
const nodeOf = (id) => {
  const s = stmt.get(id);
  return s.knowledge ? { node: s.knowledge, nodeKind: 'knowledge' } : { node: s.misconception, nodeKind: 'misconception' };
};

// The five statements that make no claim about how the model behaves (claim-kinds.json conventions, last item).
const ABOUT = {
  'ST-E-003': ['procedure', 'How to compare seeds: plant one kind in every box. A method, not a claim about how the model behaves.'],
  'ST-E-009': ['representation', 'What a bar of the graph counts. A reading of a representation, not a claim about how the model behaves.'],
  'ST-E-025': ['representation', 'What a count over the whole group shows that one organism cannot. About what a representation shows.'],
  'ST-E-044': ['procedure', 'How many hunts are enough to tell which rabbits a hawk catches most (as ST-W-032 and ST-X-002, MC-X-single-run).'],
  'ST-E-050': ['procedure', 'How to find what one kind does: change it and keep the rest the same. A method, not a claim about the model.'],
};

// ---- Reveal templates -------------------------------------------------------------------------------------------------
// within(layer, read, extra): one run on a page of the statement shows it (no setting varied: a run records its settings
// once, so a within-run comparison varies nothing, claims/reveal.ts unevaluableOf).
const FIELD = (what, extra = {}) => ({ display: 'field', what, ...extra });
const GRAPH = (what, series, extra = {}) => ({ display: 'graph', what, series, ...extra });
const MESSAGE = (what, extra = {}) => ({ display: 'message', what, ...extra });
function within(layer, read, extra = {}) {
  return { layer, comparison: 'within-run', vary: [], hold: [], read, minimumRuns: 1, minimumRunsReason: 'One run on the page shows it: the comparison is between places, organisms or moments of that run.', ...extra };
}
const BOXES = ['flowerbox-1', 'flowerbox-2', 'flowerbox-3', 'flowerbox-4', 'flowerbox-5'];
const STATE_WHY = 'It needs what the model holds, not what the student did: which plants flower or live, and the counts by kind or trait (layer 2, plan 023 D6; the record shape is plan 022 ER3\'s).';
const EVENTS_WHY = 'The record\'s own events show it (layer 1, plan 023 D6): the model\'s message, or an organism inspected or carried.';

// ---- The claims ---------------------------------------------------------------------------------------------------------
// One entry per claim: claim kind (claim-kinds.json, kept unless said), learning point, relation, truth with evidence,
// flags, counterpart statements (misconceptions), reveal.
const BG9 = 'model-mechanism-differs';
const C = {};
C['ST-E-001'] = {
  lp: 'LP-E-C1',
  rel: { causes: [], outcome: 'flowers', direction: 'depends', condition: null, plain: 'Whether a plant makes flowers depends on the light of the box it grows in.', notes: ['The light is the flowerbox\'s (regions flowerbox-1 to flowerbox-5); the record holds no light setting, so causes is empty.'] },
  truth: true, ev: [sunBoxDiff('five-sunlight-one-plant'), sunBoxFlowers('five-sunlight-one-plant')],
  reveal: within('state', [FIELD('which plants in which box have flowers at the end of the run', { outcome: 'flowers', at: BOXES })], { events: ['OrganismsAdded', 'ModelStarted', 'ModelStopped'] }),
};
C['ST-E-002'] = {
  lp: 'LP-E-C2',
  rel: { causes: ['seed-type'], outcome: 'plants-survive', direction: 'depends', condition: null, plain: 'One kind of seed lives in some boxes and dies in others.', notes: ['The box is the place (flowerbox regions); seed-type names the packet.'] },
  truth: true, ev: [sunBoxImmortal('five-sunlight-one-plant'), waterBoxDiff('five-water-three-plants')],
  reveal: within('state', [FIELD('which plants of one seed packet live, and in which boxes', { outcome: 'plants-survive', at: BOXES })], { events: ['OrganismsAdded', 'ModelStarted', 'ModelStopped'] }),
};
C['ST-E-004'] = {
  lp: 'LP-E-C1',
  rel: { causes: [], outcome: 'flowers', direction: 'no effect', condition: null, plain: 'Staying alive in a box is enough to make flowers there (the misconception).', notes: ['A plant one box from its best light lives (health 0.9, at least 0.87) but makes no flowers (below 0.95).'] },
  truth: false, ev: [sunBoxImmortal('five-sunlight-one-plant'), sunBoxFlowers('five-sunlight-one-plant'), waterBoxDiff('five-water-three-plants')],
  counterparts: [['ST-E-001', 'The flowers need the right light, not only staying alive.'], ['ST-E-002', 'The box decides whether one kind of seed grows well.']],
  reveal: within('state', [FIELD('plants that are alive but have no flowers, and the box each is in', { outcome: 'flowers', at: BOXES })], { events: ['ModelStarted', 'ModelStopped'] }),
};
C['ST-E-005'] = {
  lp: 'LP-E-C3',
  rel: { causes: ['seed-type'], outcome: 'flowers', direction: 'depends', condition: null, plain: 'Which box suits a seed depends on which kind of seed it is.', notes: ['The other factor is the box (flowerbox regions), which the record holds no setting for.'] },
  truth: true, ev: [q('five-sunlight-three-plants', `${M}five-sunlight-three-plants.coffee`, 'new Trait {name: "size", default: 1}', 1), q('five-sunlight-three-plants', `${M}five-sunlight-three-plants.coffee`, 'new Trait {name: "size", default: 9}', 1), sunBoxDiff('five-sunlight-three-plants')],
  reveal: within('state', [FIELD('which seed packet\'s plants flower in which box', { outcome: 'flowers', at: BOXES })], { events: ['OrganismsAdded', 'ModelStarted', 'ModelStopped'] }),
};
C['ST-E-006'] = {
  lp: 'LP-E-R1',
  rel: { causes: ['seed-type'], outcome: 'flowers', direction: 'decreases', condition: null, plain: 'The bigger the leaves, the less light the plant needs to flower.', notes: ['Leaf size is the packet\'s trait (size); the best light is 11 minus the leaf size.'] },
  truth: true, ev: [sunBoxDiff('five-sunlight-three-plants'), q('field-three-plants-breed-true', `${E}sunlight-field.coffee`, 'diff = Math.abs((11 - size) - sunlight)', 1)],
  reveal: within('state', [FIELD('in which light each leaf size makes flowers', { outcome: 'flowers' })], { events: ['OrganismsAdded', 'ModelStarted', 'ModelStopped'] }),
};
C['ST-E-007'] = {
  lp: 'LP-E-C3',
  rel: { causes: ['seed-type'], outcome: 'plant-health', direction: 'increases', condition: { variable: null, text: 'in every place' }, plain: 'The packet with the biggest leaves grows best wherever it is planted (the misconception).', notes: ['Leaf size 9 does best at light 2 and has health 0.6 at light 10.'] },
  truth: false, ev: [sunBoxDiff('five-sunlight-three-plants'), q('five-sunlight-three-plants', `${M}five-sunlight-three-plants.coffee`, 'new Trait {name: "size", default: 9}', 1)],
  counterparts: [['ST-E-005', 'Each kind grows best in a different box.'], ['ST-E-006', 'Big leaves suit little light, not every light.']],
  reveal: within('state', [FIELD('how the big-leaf plants do in the brightest box against the darkest', { outcome: 'plant-health' })], { events: ['OrganismsAdded', 'ModelStarted', 'ModelStopped'] }),
};
C['ST-E-008'] = {
  lp: 'LP-E-C2',
  rel: { causes: [], outcome: 'plant-health', direction: 'increases', condition: null, plain: 'More light or water always makes a plant grow better (the misconception).', notes: ['Health falls as the light (or water) moves away from the plant\'s best in either direction.'] },
  truth: false, ev: [sunBoxDiff('five-sunlight-three-plants'), waterBoxDiff('five-water-three-plants')],
  counterparts: [['ST-E-002', 'The same seed does well in one box and dies in another.'], ['ST-E-005', 'Each kind has its own best box.']],
  reveal: within('state', [FIELD('a plant in the brightest or wettest box that does worse than in a darker or drier one', { outcome: 'plant-health', at: BOXES })], { events: ['OrganismsAdded', 'ModelStarted', 'ModelStopped'] }),
};
C['ST-E-010'] = {
  lp: 'LP-E-C5',
  rel: { causes: [], outcome: 'plants-survive', direction: null, condition: { variable: null, text: 'in winter' }, plain: 'Winter kills nearly every plant; the kind goes on in the seeds they dropped.', notes: ['A season, not a setting: the record holds it in model state (season). No direction: a mechanism over a year.'] },
  truth: true, ev: [winterHalves('field-three-plants-breed-true'), fieldFall('field-three-plants-breed-true'), msg('All your plants have died. Boo hoo!')],
  reveal: within('state', [FIELD('the plants before and after winter, and the young that grow in spring', { outcome: 'population' }), MESSAGE('the winter message (a2p1 only)')], { events: ['ModelStarted', 'MessageShown'] }),
};
C['ST-E-011'] = {
  lp: 'LP-E-C5',
  rel: { causes: [], outcome: 'flowers', direction: null, condition: null, plain: 'A plant leaves young only through its flowers and the seeds they make.', notes: ['Seeds are made only by a plant with flowers; a wilted plant gets no chance of flowering.'] },
  truth: true, ev: [seedsOnlyWithFlowers('field-three-plants-breed-true'), fieldNoFlower('field-three-plants-breed-true'), msg("It won't make a flower and it won't drop any seeds.")],
  reveal: within('state', [FIELD('whether a plant with no flower leaves young the next year', { outcome: 'flowers' })], { events: ['ModelStarted', 'MessageShown'] }),
};
C['ST-E-012'] = {
  lp: 'LP-E-C6',
  rel: { causes: [], outcome: 'trait-mix', direction: null, condition: null, plain: 'Most young copy their parent\'s leaf size.', notes: ['Young copy the parent; a trait changes only by a fixed small chance (0 on a2p1, 0.2 on a3p1, 0.3 on a3p2; a2p2 scripts 4 of 6 young at the parent\'s size).'] },
  truth: true, ev: [clone('field-three-plants-breed-true'), q('field-three-plants-breed-true', `${M}field-three-plants-breed-true.coffee`, 'plantSpecies.defs.CHANCE_OF_MUTATION = 0', 1), mut03('field-one-plant-variation'), sixYoung('three-sunlight')],
  reveal: within('state', [FIELD('the leaf size of young plants against their parent\'s', { outcome: 'trait-mix' })], { events: ['ToolSelected', 'AgentInspected'] }),
};
C['ST-E-013'] = {
  lp: 'LP-E-C8',
  rel: { causes: ['place'], outcome: null, direction: 'no effect', condition: null, plain: 'Moving a plant to another box does not change its root size.', notes: ['Outcome: the plant\'s own root size, read with the info tool; no outcome id names one organism\'s trait.'] },
  truth: true, ev: [mutate('five-water-three-plants'), q('five-water-three-plants', `${M}five-water-three-plants.coffee`, 'type: ToolButton.CARRY_TOOL', 1)],
  reveal: within('events', [FIELD('the root size the info tool shows before and after the plant is carried')], { events: ['ToolSelected', 'AgentCarried', 'AgentInspected'] }),
};
C['ST-E-014'] = {
  lp: 'LP-E-C7',
  rel: { causes: [], outcome: 'trait-mix', direction: null, condition: null, plain: 'A few young have a leaf size one step from the parent\'s.', notes: ['a2p2: the six young are sizes 5, 5, 5, 5, 4, 6; a3p2: chance 0.3 of one step.'] },
  truth: true, ev: [sixYoung('three-sunlight'), mut03('field-one-plant-variation')],
  reveal: within('events', [FIELD('the leaf sizes of the young, read with the info tool')], { events: ['ToolSelected', 'AgentInspected'] }),
};
C['ST-E-015'] = {
  lp: 'LP-E-C7',
  rel: { causes: [], outcome: 'trait-mix', direction: 'no effect', condition: null, plain: 'All the young of one parent are alike (the misconception).', notes: ['a2p2 makes two young of other sizes; a3p2 and a5p2 change a trait by chance 0.3.'] },
  truth: false, ev: [sixYoung('three-sunlight'), mut03('field-one-plant-variation'), mut03w('field-water-one-plant-variation')],
  counterparts: [['ST-E-014', 'A few young differ a little from the parent.']],
  reveal: within('events', [FIELD('two young of one parent that differ, read with the info tool')], { events: ['ToolSelected', 'AgentInspected'] }),
};
C['ST-E-016'] = {
  lp: 'LP-E-C8',
  rel: { causes: [], outcome: null, direction: null, condition: null, plain: 'A plant in light that does not suit it changes its own leaf size (the misconception).', notes: ['The light sets health only; no rule sets a plant\'s leaf size after it is made.'] },
  truth: false, ev: [mutate('field-one-plant-variation'), q('field-one-plant-variation', `${E}sunlight-field.coffee`, "agent.set 'health', health", 1)],
  counterparts: [['ST-E-017', 'A plant keeps its leaf size all its life.']],
  reveal: within('events', [FIELD('one plant\'s leaf size, inspected early and late in a run')], { events: ['ToolSelected', 'AgentInspected'] }),
};
C['ST-E-017'] = {
  lp: 'LP-E-C8',
  rel: { causes: [], outcome: null, direction: 'no effect', condition: { variable: null, text: 'all its life' }, plain: 'A plant\'s leaf size stays the same from birth to death.', notes: ['Set only when the young one is made (copy, then a chance of one step).'] },
  truth: true, ev: [clone('field-one-plant-variation'), mutate('field-one-plant-variation')],
  reveal: within('events', [FIELD('one plant\'s leaf size, inspected early and late in a run')], { events: ['ToolSelected', 'AgentInspected'] }),
};
C['ST-E-018'] = {
  lp: 'LP-E-C9',
  rel: { causes: [], outcome: 'trait-mix', direction: null, condition: null, plain: 'Young get the leaf size their spot needs (the misconception).', notes: ['The change at birth is by a fixed chance and never reads the place; on a2p2 the young\'s sizes are fixed by birth order.'] },
  truth: false, ev: [mutate('three-sunlight'), sixYoung('three-sunlight')],
  counterparts: [['ST-E-019', 'A young plant that differs can do well where the parent wilts: the difference comes first.'], ['ST-E-023', 'New leaf sizes show up even when the light stays the same.']],
  reveal: within('state', [FIELD('where the changed young land, against the light there', { outcome: 'trait-mix' })], { events: ['ToolSelected', 'AgentInspected'] }),
};
C['ST-E-019'] = {
  lp: 'LP-E-C9',
  rel: { causes: [], outcome: 'flowers', direction: null, condition: null, plain: 'A young plant unlike its parent can flower where the parent wilts.', notes: ['a2p2: a size-4 young has health 1 at light 7, where the size-5 parent has 0.95 and no flowers.'] },
  truth: true, ev: [q('three-sunlight', `${E}sunlight-3-flowerboxes.coffee`, "flowers = agent.get('age') > agent.species.defs.MATURITY_AGE and agent.get('health') >= 0.99", 1), sixYoung('three-sunlight'), fieldNoFlower('field-one-plant-variation')],
  reveal: within('state', [FIELD('a young plant of another leaf size flowering where its parent wilted', { outcome: 'flowers' })], { events: ['ModelStarted', 'ModelStopped'] }),
};
C['ST-E-020'] = {
  lp: 'LP-E-C9',
  rel: { causes: [], outcome: 'trait-mix', direction: null, condition: { variable: null, text: 'over many years' }, plain: 'From one packet, young of new sizes spread over the years into light or water where the first plants wilted.', notes: ['A trait changes by chance 0.3 at birth; a wilted plant cannot flower; young land away from the parent.'] },
  truth: true, ev: [mut03('field-one-plant-variation'), mut03w('field-water-one-plant-variation'), fieldNoFlower('field-one-plant-variation'), q('field-one-plant-variation', V, 'Agent.prototype._findOffspringLocation = function() {', 5, "maxD = this.get('max offspring distance');")],
  reveal: within('state', [FIELD('where plants grow after several years, against where the first ones were planted', { outcome: 'trait-mix', at: ['field-top', 'field-bottom'] })], { events: ['OrganismsAdded', 'ModelStarted', 'ModelStopped'] }),
};
C['ST-E-021'] = {
  lp: 'LP-E-C10',
  rel: { causes: ['mountain-height'], outcome: 'plants-survive', direction: 'depends', condition: { variable: null, text: 'how fast the mountains rise' }, plain: 'Plants last when the mountains rise slowly and die out when they rise fast.', notes: ['The rate is the time between the student\'s height changes; the record holds each ControlChanged with its seq.'] },
  truth: true, ev: [msg('Great job! The mountains grew slowly enough so that the plants could evolve.'), msg('The environment changed too quickly.'), q('mountain-sunlight-variation', `${M}mountain-sunlight-variation.coffee`, 'if successful && (allExtinct || willAnyoneSurvive)', 3, 'if successful && (allExtinct || willAnyoneSurvive)')],
  reveal: within('events', [MESSAGE('the model\'s message at the end of the run: the plants lasted or died out', { outcome: 'plants-survive' }), GRAPH('the count of flowering plants on each side over the run', ['flowers-by-leaf-size'], { outcome: 'plants-survive' })], { events: ['ControlChanged', 'MessageShown', 'ModelStopped'], controls: ['mountains1', 'mountains2', 'mountains3', 'mountains4', 'mountains5'] }),
};
C['ST-E-022'] = {
  lp: 'LP-E-C9',
  rel: { causes: ['mountain-height'], outcome: 'trait-mix', direction: null, condition: null, plain: 'New leaf sizes appear because the light changed and the plants need them (the misconception).', notes: ['The chance of a new leaf size is the constant 0.21, before and after the mountains change.'] },
  truth: false, ev: [q('mountain-sunlight-variation', `${M}mountain-sunlight-variation.coffee`, 'plantSpecies.defs.CHANCE_OF_MUTATION = 0.21', 1), mutate('mountain-sunlight-variation')],
  counterparts: [['ST-E-023', 'New leaf sizes show up even when the light stays the same.']],
  reveal: within('state', [GRAPH('the leaf sizes counted before the mountains change', ['flowers-by-leaf-size'], { outcome: 'trait-mix' })], { events: ['ModelStarted', 'ControlChanged'], controls: ['mountains1'] }),
};
C['ST-E-023'] = {
  lp: 'LP-E-C9',
  rel: { causes: [], outcome: 'trait-mix', direction: null, condition: { variable: 'mountain-height', text: 'with the mountains low, the light the same everywhere' }, plain: 'Young with a new leaf size appear even when the light does not change.', notes: ['Light 6 everywhere before the mountains rise; the chance 0.21 is the same.'] },
  truth: true, ev: [q('mountain-sunlight-variation', `${E}sunlight-mountain.coffee`, 'env.set col, row, "sunlight", 6', 1), q('mountain-sunlight-variation', `${M}mountain-sunlight-variation.coffee`, 'plantSpecies.defs.CHANCE_OF_MUTATION = 0.21', 1)],
  reveal: within('state', [GRAPH('the leaf sizes counted while the light is the same everywhere', ['flowers-by-leaf-size'], { outcome: 'trait-mix' })], { events: ['ModelStarted'], controls: ['mountains1'] }),
};
C['ST-E-024'] = {
  lp: 'LP-E-C8',
  rel: { causes: [], outcome: 'trait-mix', direction: null, condition: { variable: null, text: 'over many years' }, plain: 'No one organism changes its leaf size, roots or fur color; the group\'s mix changes.', notes: ['Traits are set only at birth; the count graphs show the mix of the group.'] },
  truth: true, ev: [clone('mountain-sunlight-variation'), mutate('mountain-sunlight-variation'), q('hawk-rabbit-evolution', `${S}white-brown-rabbits.coffee`, 'CHANCE_OF_MUTATION: 0', 1)],
  reveal: within('state', [GRAPH('the counts by leaf size, roots or fur color over the years', ['flowers-by-leaf-size', 'by-size-top', 'by-size-bottom', 'white-rabbits', 'brown-rabbits'], { outcome: 'trait-mix' })], { events: ['ModelStarted', 'ModelStopped'] }),
};
C['ST-E-026'] = {
  lp: 'LP-E-C8',
  rel: { causes: ['place'], outcome: null, direction: null, condition: null, plain: 'A plant moved to a box that does not suit it changes its roots (the misconception).', notes: ['The water rules set health only; root size is set at birth.'] },
  truth: false, ev: [q('five-water-three-plants', `${E}water-flowerboxes.coffee`, 'health = 1 - (diff /  20)', 2, "agent.set 'health', health"), mutate('five-water-three-plants')],
  counterparts: [['ST-E-013', 'A plant keeps its root size when it is moved.']],
  reveal: within('events', [FIELD('the root size the info tool shows before and after the plant is carried')], { events: ['ToolSelected', 'AgentCarried', 'AgentInspected'] }),
};
C['ST-E-027'] = {
  lp: 'LP-E-C4',
  rel: { causes: [], outcome: 'plant-health', direction: 'depends', condition: null, plain: 'Root size, which cannot be seen, decides where a plant grows well.', notes: ['On a5p1 every packet has leaf size 5; roots 1, 5 and 10 decide the best water.'] },
  truth: true, ev: [waterBoxDiff('five-water-three-plants'), q('five-water-three-plants', `${M}five-water-three-plants.coffee`, 'new Trait {name: "root size", default: 10}', 2, 'new Trait {name: "size", default: 5}'), q('field-water-one-plant-variation', `${E}water-field.coffee`, "size     = agent.get 'root size'", 3, 'diff = Math.abs(size - (water*10))')],
  reveal: within('state', [FIELD('which plants grow well where, with leaves that look the same', { outcome: 'plant-health' })], { events: ['ModelStarted', 'AgentInspected'] }),
};
C['ST-E-028'] = {
  lp: 'LP-E-C1', flags: [BG9],
  rel: { causes: ['steering'], outcome: 'animals-survive', direction: 'depends', condition: null, plain: 'A rabbit that finds no grass for too long dies.', notes: ['BG9: the death is scripted for the steered rabbit (it is immortal until its hunger passes 99); the library\'s own starving is not what kills it.'] },
  truth: true, ev: [q('rabbit-controllable', `${M}rabbit-controllable.coffee`, 'if hunger > 99', 1), q('rabbit-controllable', `${M}rabbit-controllable.coffee`, "@rabbit.set('is immortal', true)", 1), msg('The bunny died because it was not able to find enough food to live. Click Reset and try again!')],
  reveal: within('events', [MESSAGE('the model\'s message: the bunny found enough food, or died', { outcome: 'animals-survive' })], { events: ['ControlChanged', 'MessageShown', 'ModelStopped'], controls: ['up', 'left', 'right', 'down'] }),
};
C['ST-E-029'] = {
  lp: 'LP-E-C1',
  rel: { causes: [], outcome: 'animals-survive', direction: 'no effect', condition: null, plain: 'One meal keeps a rabbit from getting hungry again (the misconception).', notes: ['Energy falls by the metabolism every step whatever was eaten; the hunger bar rises again.'] },
  truth: false, ev: [deplete('rabbit-controllable'), q('rabbit-controllable', `${M}rabbit-controllable.coffee`, "hunger = Math.round(100 - @rabbit.get('energy'))", 1)],
  counterparts: [['ST-E-028', 'A rabbit that goes too long without grass dies: one meal is not enough.']],
  reveal: within('state', [FIELD('the hunger bar rising again after the rabbit has eaten')], { events: ['ControlChanged', 'ModelStarted'], controls: ['hunger-slider'] }),
};
C['ST-E-030'] = {
  lp: 'LP-E-C15',
  rel: { causes: ['steering'], outcome: 'population', direction: 'decreases', condition: null, plain: 'Grass a rabbit eats is gone.', notes: ['An eaten plant dies; the plants line of the graph falls.'] },
  truth: true, ev: [eatPrey('rabbit-controllable')],
  reveal: within('state', [GRAPH('the number of plants in the field falling as the rabbit eats', ['plants'], { outcome: 'population' })], { events: ['ControlChanged', 'ModelStarted'], controls: ['up', 'left', 'right', 'down'] }),
};
C['ST-E-031'] = {
  lp: 'LP-E-C11',
  rel: { causes: ['rabbits'], outcome: 'population', direction: 'decreases', condition: null, plain: 'More rabbits leave less grass for each.', notes: ['True by the rules, not a watched run (EC3, EC4): a rabbit is added every 10 s and each eats grass. The rabbits are the model\'s, not the student\'s, so the setting rabbits (the count added) stays 0 on a6p2.'] },
  truth: true, ev: [q('rabbit-controllable-multi', `${M}rabbit-controllable-multi.coffee`, 'if t isnt 0 and t % 10 is 0 and not createdRabbitThisCycle', 2, '@addRabbit()'), eatPrey('rabbit-controllable-multi')],
  reveal: within('state', [GRAPH('the grass and rabbit lines as rabbits are added', ['plants', 'rabbits'], { outcome: 'population' })], { events: ['ModelStarted', 'ModelStopped'] }),
};
C['ST-E-032'] = {
  lp: 'LP-E-C11',
  rel: { causes: [], outcome: 'animals-survive', direction: null, condition: null, plain: 'Rabbits leave grass for one another so each gets enough (the misconception).', notes: ['An animal eats the prey it reaches; no rule shares food. The steered rabbit can starve among the others.'] },
  truth: false, ev: [eatPrey('rabbit-controllable-multi'), msg('The bunny died because it was not able to find enough food to live!')],
  counterparts: [['ST-E-031', 'More rabbits leave less grass for each.']],
  reveal: within('events', [MESSAGE('the model\'s message that the bunny did not find enough food', { outcome: 'animals-survive' })], { events: ['ControlChanged', 'MessageShown', 'ModelStopped'], controls: ['up', 'left', 'right', 'down'] }),
};
C['ST-E-033'] = {
  lp: 'LP-E-C12',
  rel: { causes: ['rain'], outcome: 'plants-survive', direction: 'depends', condition: null, plain: 'The amount of rain decides which grasses do well.', notes: ['Most, Medium and Least rain are water 10, 8.5 and 6.7; small roots lose survival first as it dries.'] },
  truth: true, ev: [q('grass-variation', `${M}grass-variation.coffee`, 'waterLevels =', 4, 'Least: 6.7'), desertRoots1('grass-variation')],
  reveal: { layer: 'state', comparison: 'runs', vary: [{ setting: 'rain', compare: [['Most'], ['Medium'], ['Least']], together: false, either: false }], hold: [], read: [GRAPH('the counts of small, medium and big grass in each run', ['grass'], { outcome: 'plants-survive' })], minimumRuns: 2, minimumRunsReason: 'Two runs with different rain make the comparison (any two of the three amounts: two runs in different groups of compare pair).', events: ['ControlChanged', 'OrganismsAdded', 'ModelStarted', 'ModelStopped'], controls: ['water-level-select', 'rain-ok'] },
};
C['ST-E-034'] = {
  lp: 'LP-E-C12',
  rel: { causes: ['rain'], outcome: 'plants-survive', direction: 'no effect', condition: null, plain: 'Rain does the same to every grass plant (the misconception).', notes: ['At Medium and Least rain the three root sizes get different chances of survival; only at Most are they the same.'] },
  truth: false, ev: [desertRoots1('grass-variation'), q('grass-variation', `${E}desert.coffee`, "return agent instanceof FastPlant && agent.get('roots') is 2", 9, "agent.set 'chance of survival', (1 - (dryness * 0.1))")],
  counterparts: [['ST-E-033', 'The rain decides which grasses do well.'], ['ST-E-035', 'Grass plants differ, so rain does not treat them alike.']],
  reveal: { ...within('state', [GRAPH('small, medium and big grass in one run with less than the most rain', ['grass'], { outcome: 'plants-survive' })], { events: ['ControlChanged', 'ModelStarted', 'ModelStopped'], controls: ['water-level-select', 'rain-ok'] }), hold: [{ setting: 'rain', values: ['Medium', 'Least'] }] },
};
C['ST-E-035'] = {
  lp: 'LP-E-C7',
  rel: { causes: [], outcome: 'trait-mix', direction: null, condition: null, plain: 'The grass plants differ: small, medium and big.', notes: ['The grass button plants roots 1, 2 or 3 at random.'] },
  truth: true, ev: [q('grass-variation', `${M}grass-variation.coffee`, 'new Trait {name: "roots", possibleValues: [1,2,3] }', 1), q('grass-rabbits-variation', `${M}grass-rabbits-variation.coffee`, 'addOrganismButtons: [', 1)],
  reveal: within('state', [FIELD('small, medium and big grass in the field', { outcome: 'trait-mix' })], { events: ['OrganismsAdded', 'ModelStarted'] }),
};
C['ST-E-036'] = {
  lp: 'LP-E-C3',
  rel: { causes: [], outcome: 'animals-survive', direction: null, condition: null, plain: 'Each rabbit eats only the grass of its own size.', notes: ['A rabbit\'s prey is grass whose roots equal its size; the three rabbits are sizes 1, 2 and 3.'] },
  truth: true, ev: [desertPrey('grass-rabbits-variation'), q('grass-rabbits-variation', `${M}grass-rabbits-variation.coffee`, '@_addAgent(@rabbitSpecies, [["size", 3]', 1, '["size", 3]')],
  reveal: within('state', [FIELD('which grass each rabbit eats and which it leaves')], { events: ['OrganismsAdded', 'ModelStarted', 'ModelStopped'] }),
};
C['ST-E-037'] = {
  lp: 'LP-E-C3',
  rel: { causes: [], outcome: 'animals-survive', direction: null, condition: null, plain: 'The biggest rabbit eats every kind of grass (the misconception).', notes: ['The size-3 rabbit\'s prey is only grass with roots 3.'] },
  truth: false, ev: [desertPrey('grass-rabbits-variation')],
  counterparts: [['ST-E-036', 'Each rabbit eats only grass of its own size.']],
  reveal: within('state', [FIELD('the big rabbit passing small and medium grass')], { events: ['OrganismsAdded', 'ModelStarted', 'ModelStopped'] }),
};
C['ST-E-038'] = {
  lp: 'LP-E-C8',
  rel: { causes: ['dam'], outcome: null, direction: null, condition: null, plain: 'A grass plant changes its roots when the ground water changes (the misconception).', notes: ['The dam\'s water sets survival and growth only; roots are set at birth.'] },
  truth: false, ev: [q('dam-plants-rabbits', `${E}dam.coffee`, "return agent instanceof FastPlant && agent.get('roots') is 1", 10, "agent.set 'chance of survival', (1 - (dryness * 0.2))"), mutate('dam-plants-rabbits')],
  counterparts: [['ST-E-024', 'One organism does not change its roots; the group changes.']],
  reveal: within('events', [FIELD('one grass plant\'s roots, inspected before and after the water drops')], { events: ['ToolSelected', 'AgentInspected'] }),
};
C['ST-E-039'] = {
  lp: 'LP-E-C13',
  rel: { causes: ['dam'], outcome: 'trait-mix', direction: null, condition: null, plain: 'Less water changes the mix of grass below the dam first, and then the mix of rabbits.', notes: ['The water below the dam falls each year; small then medium roots lose; each rabbit eats grass of its own size.'] },
  truth: true, ev: [q('dam-plants-rabbits', `${M}dam-plants-rabbits.coffee`, 'waterLevel = 11-Math.min(11, year)', 1), q('dam-plants-rabbits', `${E}dam.coffee`, "trait = new Trait({name: 'roots', possibleValues: [agent.get('size')]})", 1), starve('dam-plants-rabbits')],
  reveal: { ...within('state', [GRAPH('the grass and rabbit counts by size above and below the dam over the years', ['by-size-top', 'by-size-bottom'], { outcome: 'trait-mix', at: ['dam-above', 'dam-below'] })], { events: ['ControlChanged', 'ModelStarted'], controls: ['build-button'] }), hold: [{ setting: 'dam', values: ['built'] }] },
};
C['ST-E-040'] = {
  lp: 'LP-E-C13',
  rel: { causes: ['dam'], outcome: 'trait-mix', direction: 'increases', condition: null, plain: 'With the water back, small-root grass grows below the dam again.', notes: ['True by the rules, not a run (EC3, EC4): removing the dam removes the barrier, the water returns to 10, and grass seeds land up to 200 px away.'] },
  truth: true, ev: [q('dam-plants-rabbits-reverse', `${M}dam-plants-rabbits-reverse.coffee`, '@env.setBarriers []', 1), q('dam-plants-rabbits-reverse', `${M}dam-plants-rabbits-reverse.coffee`, 'waterLevel = Math.min(10, year)', 1), q('dam-plants-rabbits-reverse', `${S}fast-plants-roots.coffee`, 'new Trait {name: "max offspring distance", default: 200 }', 1)],
  reveal: { ...within('state', [GRAPH('the small-root grass below the dam in the years after it is removed', ['by-size-bottom'], { outcome: 'trait-mix', at: ['dam-below'] })], { events: ['ControlChanged', 'ModelStarted'], controls: ['remove-button'] }), hold: [{ setting: 'dam', values: ['removed'] }] },
};
C['ST-E-042'] = {
  lp: 'LP-E-C14', flags: [BG9],
  rel: { causes: [], outcome: 'rabbits-caught', direction: null, condition: { variable: null, text: 'on snow' }, plain: 'On snow the hawk catches brown rabbits more easily than white ones.', notes: ['BG9: a click catches a brown rabbit always and a white one on a coin flip; nothing about being seen is drawn.'] },
  truth: true, ev: [q('hawk-controllable', `${M}hawk-controllable.coffee`, "if color is 'brown' or ExtMath.flip() is 1", 1), msg('You caught #{@whiteEaten} white rabbits and #{@brownEaten} brown rabbits.')],
  reveal: within('events', [MESSAGE('the model\'s count of white and brown rabbits caught', { outcome: 'rabbits-caught' })], { events: ['MessageShown', 'ModelStopped'] }),
};
C['ST-E-043'] = {
  lp: 'LP-E-C14', flags: [BG9],
  rel: { causes: [], outcome: 'rabbits-caught', direction: 'no effect', condition: null, plain: 'White and brown rabbits are equally easy to catch (the misconception).', notes: ['BG9: brown is always caught, white half the time, by a coin flip.'] },
  truth: false, ev: [q('hawk-controllable', `${M}hawk-controllable.coffee`, "if color is 'brown' or ExtMath.flip() is 1", 1)],
  counterparts: [['ST-E-042', 'On snow brown rabbits are caught more easily.']],
  reveal: within('events', [MESSAGE('the model\'s count of white and brown rabbits caught', { outcome: 'rabbits-caught' })], { events: ['MessageShown', 'ModelStopped'] }),
};
C['ST-E-045'] = {
  lp: 'LP-E-C8', flags: [BG9],
  rel: { causes: [], outcome: null, direction: null, condition: { variable: null, text: 'when the snow melts' }, plain: 'White rabbits turn brown as the snow melts (the misconception).', notes: ['Fur color is set at birth (the rabbits\' chance of change is 0). BG9: once the snow is more than half gone the model adds brown rabbits itself ("faking here"), which can look like a change.'] },
  truth: false, ev: [q('hawk-rabbit-evolution', `${S}white-brown-rabbits.coffee`, 'CHANCE_OF_MUTATION: 0', 1), q('hawk-rabbit-evolution', `${M}hawk-rabbit-evolution.coffee`, '# faking here', 2, 'color = if @brownness > 0.5 then "brown" else "white"')],
  counterparts: [['ST-E-046', 'More brown rabbits are left because hawks catch more white ones.'], ['ST-E-024', 'One animal does not change its fur color.']],
  reveal: within('state', [FIELD('one white rabbit inspected before and after the snow melts')], { events: ['ToolSelected', 'AgentInspected', 'MessageShown'] }),
};
C['ST-E-046'] = {
  lp: 'LP-E-C14', flags: [BG9],
  rel: { causes: [], outcome: 'trait-mix', direction: null, condition: { variable: null, text: 'as the snow melts' }, plain: 'As the snow melts more brown rabbits are left, because hawks catch more white ones.', notes: ['The chance of being seen moves with the snow. BG9: the model also adds brown rabbits itself once the snow is more than half gone, so part of the change is not the hawks\'.'] },
  truth: true, ev: [q('hawk-rabbit-evolution', `${M}hawk-rabbit-evolution.coffee`, "agent.set 'chance of being seen', (0.6 - (@brownness*0.6))", 1), seen('hawk-rabbit-evolution'), q('hawk-rabbit-evolution', `${M}hawk-rabbit-evolution.coffee`, '# faking here', 2, 'color = if @brownness > 0.5 then "brown" else "white"'), msg('All the snow is gone. Look at the graph.')],
  reveal: within('state', [GRAPH('the white and brown rabbit lines as the snow melts', ['white-rabbits', 'brown-rabbits'], { outcome: 'trait-mix' }), MESSAGE('the model\'s message that all the snow is gone')], { events: ['MessageShown', 'ModelStarted'] }),
};
C['ST-E-047'] = {
  lp: 'LP-E-C15', flags: [BG9],
  rel: { causes: [], outcome: 'animals-survive', direction: null, condition: null, plain: 'A field keeps itself in balance so no kind of animal dies out (the misconception).', notes: ['Neither open model tops up rabbits or hawks; die-outs are tracked. BG9: hidden controls (rabbits under 40 nearly invisible on a10p1; grass growth by count) make balance look likelier than the rules alone.'] },
  truth: false, ev: [q('super-model-no-foxes', `${M}super-model-no-foxes.coffee`, '@_setProperty allRabbits, "chance of being seen", 0.001', 1), q('super-model-no-foxes', `${M}super-model-no-foxes.coffee`, 'if (@_hawksAreDead and !@_hawksRemoved) or (@_rabbitsAreDead and !@_rabbitsRemoved)', 2, '@_showEndMessage()'), starve('super-model-no-foxes')],
  counterparts: [['ST-E-049', 'Taking away one kind changes the others: the field does not hold still.'], ['ST-E-048', 'Hawks die out with no rabbits to eat.']],
  reveal: within('state', [GRAPH('a line of the graph that falls to zero', ['rabbits', 'hawks', 'foxes'], { outcome: 'animals-survive' })], { events: ['OrganismsAdded', 'ModelStarted', 'MessageShown'] }),
};
C['ST-E-048'] = {
  lp: 'LP-E-C11',
  rel: { causes: [], outcome: 'animals-survive', direction: null, condition: { variable: null, text: 'when there are no rabbits' }, plain: 'With no rabbits to eat, the hawks die out.', notes: ['a9p2: the model\'s own die-out message; a10p1 and a10p2 by the rules (no prey, no energy, no mating), mostly by age on a10p1 (EC3, EC4).'] },
  truth: true, ev: [msg('Uh oh, all the hawks have died!'), q('hawk-rabbit-evolution', `${M}hawk-rabbit-evolution.coffee`, 'if numHawks < 3 and @numRabbits > 0', 2, '@setProperty(allHawks, "is immortal", true)'), starve('super-model-no-foxes'), noMateUnfed('super-model-no-foxes')],
  reveal: within('state', [GRAPH('the hawks line after the rabbits are gone', ['hawks', 'rabbits'], { outcome: 'animals-survive' })], { events: ['OrganismsAdded', 'ModelStarted', 'MessageShown'] }),
};
C['ST-E-049'] = {
  lp: 'LP-E-C15',
  rel: { causes: ['removed'], outcome: 'population', direction: 'depends', condition: null, plain: 'Taking one kind away changes how many there are of the others.', notes: ['Each kind has a remove button; hawks and foxes eat rabbits, rabbits eat grass.'] },
  truth: true, ev: [q('super-model-no-foxes', `${M}super-model-no-foxes.coffee`, 'showRemoveButton: true', 1), eatPrey('super-model-no-foxes')],
  reveal: { ...within('state', [GRAPH('the other kinds\' lines after one kind is removed', ['plants', 'rabbits', 'hawks', 'foxes'], { outcome: 'population' })], { events: ['OrganismsRemoved', 'ModelStarted', 'ModelStopped'] }), hold: [{ setting: 'removed', values: ['plants', 'rabbits', 'hawks', 'foxes'] }] },
};

// ---- Checks while building -------------------------------------------------------------------------------------------
const claimIds = proposedIds.filter((id) => !ABOUT[id]);
for (const id of claimIds) if (!C[id]) throw new Error(`no spec for ${id}`);
for (const id of Object.keys(C)) if (!claimIds.includes(id)) throw new Error(`spec for ${id}, which is no claim`);

// ---- claim-kinds.json: the five about statements ---------------------------------------------------------------------------
const ckPath = `${AUTH}/claim-kinds.json`;
const ckText = read(ckPath);
const ck = JSON.parse(ckText);
for (const [id, [about, reason]] of Object.entries(ABOUT)) {
  if (ck.classified[id]) delete ck.classified[id];
  ck.unclassified[id] = { about, reason: `${reason} PROPOSED: moved from classified by ${UNIT} (it makes no claim about how the model behaves; claim-kinds.json conventions, last item).` };
}
// The file keeps one entry per line: rewrite only the two blocks, `classified` in its order and `unclassified` sorted
// by id, as it is.
function rewriteBlock(text, key, obj, sort) {
  const lines = text.split('\n');
  const start = lines.indexOf(`  "${key}": {`);
  let end = start + 1;
  while (!/^  \}/.test(lines[end])) end++;
  let ids = Object.keys(obj);
  if (sort) ids = ids.sort();
  const body = ids.map((id, i) => `    ${JSON.stringify(id)}: ${JSON.stringify(obj[id]).replace(/^\{/, '{ ').replace(/\}$/, ' }').replace(/","/g, '", "').replace(/":"/g, '": "')}${i < ids.length - 1 ? ',' : ''}`);
  return [...lines.slice(0, start + 1), ...body, ...lines.slice(end)].join('\n');
}
// The line format must reproduce the file's own lines for entries that did not change.
const sample = ckText.split('\n').find((l) => l.startsWith('    "ST-X-006"'));
if (rewriteBlock(ckText, 'unclassified', JSON.parse(ckText).unclassified, true).split('\n').find((l) => l.startsWith('    "ST-X-006"')) !== sample) throw new Error('claim-kinds.json line format not reproduced');
const ckOut = rewriteBlock(rewriteBlock(ckText, 'classified', ck.classified, false), 'unclassified', ck.unclassified, true);
if (JSON.stringify(JSON.parse(ckOut)) !== JSON.stringify({ ...ck, unclassified: Object.fromEntries(Object.keys(ck.unclassified).sort().map((k) => [k, ck.unclassified[k]])) })) throw new Error('claim-kinds.json rewrite lost data');

// ---- The claim records -------------------------------------------------------------------------------------------------
const table = new Map(statements.map((s) => [s.id, s]));
const mc = json('docs/pedagogy/store/misconceptions.json');
const knowledgeStatements = (node) => proposedIds.filter((id) => table.get(id).knowledge === node);
const records = [];
for (const id of claimIds) {
  const c = C[id];
  const { node, nodeKind } = nodeOf(id);
  const kind = ck.classified[id].kind;
  let counterpart = null;
  if (nodeKind === 'misconception') {
    const comp = mc.edges.filter((e) => e.from === node && e.type === 'competes-with').map((e) => e.to);
    counterpart = {
      competesWith: comp.map((n) => ({ node: n, statementsOnNode: knowledgeStatements(n) })),
      statements: (c.counterparts || []).map(([sid, why]) => ({ id: sid, onCompetingNode: comp.includes(table.get(sid).knowledge), why })),
    };
  }
  records.push({
    id, node, nodeKind, claimKind: kind, learningPoint: c.lp,
    relation: c.rel,
    trueInModel: c.truth,
    truth: { from: ['the pinned model source, quoted in docs/sims/evolution-readiness/inputs/ (plan 023 D16)', 'the agent review (docs/pedagogy/review/evo-statements-agent-review.md, "Settled by")'], evidence: c.ev },
    counterpart,
    flags: c.flags || [],
    pages: pagesOf(id),
    basis: {
      node: 'data: statements-evo.json and the generated table (packages/contracts/src/statements/evolution.ts)',
      claimKind: `data: claim-kinds.json (assigned under BG18; read again by ${UNIT})`,
      learningPoint: nodeKind === 'knowledge' ? 'data: knowledge.json gives the node this learning point' : 'reading: the learning point of the knowledge node the misconception competes with',
      relation: `reading: ${UNIT}, from the statement's words and the model rules quoted`,
      trueInModel: 'data: the quotations in truth.evidence, read in the pinned model source (nothing was run)',
    },
    reviewed_by_owner: false,
  });
}
const about = Object.entries(ABOUT).map(([id, [label]]) => ({ id, about: label, ...nodeOf(id), reviewed_by_owner: false }));

// ---- Reveal entries -------------------------------------------------------------------------------------------------
const entries = claimIds.map((id) => {
  const r = C[id].reveal;
  const entry = {
    id,
    layer: r.layer,
    layerWhy: r.layer === 'state' ? STATE_WHY : EVENTS_WHY,
    comparison: r.comparison,
    vary: r.vary,
    hold: r.hold,
    read: r.read,
    events: r.events || [],
    controls: r.controls || [],
    minimumRuns: r.minimumRuns,
    minimumRunsReason: r.minimumRunsReason,
    availableOn: null,
    basis: {
      ...(r.vary.length ? { vary: [{ kind: 'reading', reason: 'The setting the statement names, as the facts fold reads it (apps/activity/src/sims/evolution-readiness/facts/settings.ts).' }] } : {}),
      ...(r.hold.length ? { hold: [{ kind: 'reading', reason: 'The run must have this setting for the comparison to be the statement\'s (facts/settings.ts reads it).' }] } : {}),
      read: [{ kind: 'reading', reason: `What the statement is about, as the page shows it (${UNIT}).` }],
      minimumRuns: [{ kind: 'reading', reason: r.minimumRunsReason }],
      availableOn: [{ kind: 'derived', from: 'the statement\'s pages (statements-evo.json): each page that offers every setting and at least one read; part when it lacks a read or a control (scripts/pedagogy-reveal.mjs deriveEvoAvailability)' }],
    },
    ...(C[id].flags ? { flags: C[id].flags } : {}),
  };
  return entry;
});

// The settings a page offers that its anchors do not show (the add and remove buttons): quoted from model-rules.
const pageSettings = {
  'super-model-no-foxes': { settings: ['removed'], basis: [{ kind: 'data', file: `${RULES}/super-model-no-foxes.md`, quote: 'showRemoveButton: true' }] },
  'super-model-foxes-open': { settings: ['removed'], basis: [{ kind: 'data', file: `${RULES}/super-model-foxes-open.md`, quote: 'showRemoveButton: true' }] },
};

// availableOn: derived by the reveal check's own function (scripts/pedagogy-reveal.mjs deriveEvoAvailability).
const { evoPages, deriveEvoAvailability } = await import(new URL('../../../scripts/pedagogy-reveal.mjs', import.meta.url).href);
for (const x of entries) x.availableOn = deriveEvoAvailability(x, pagesOf(x.id), evoPages({ pageSettings }, read));

// ---- Dependencies: the knowledge edges pushed down to claims ------------------------------------------------------------
const kEdges = json(`${AUTH}/knowledge-edges-evo.json`).edges;
const firstClaimOn = (n) => claimIds.find((id) => table.get(id).knowledge === n) ?? null;
const edges = [];
const notPushed = [];
for (const e of kEdges) {
  const from = firstClaimOn(e.from), to = firstClaimOn(e.to);
  const lpEdge = `${e.from} requires ${e.to}`;
  if (!from || !to) { notPushed.push({ lpEdge, why: `${!from ? e.from : e.to} has no claim record (its statements are about entries)` }); continue; }
  edges.push({
    id: `DE-E-${String(edges.length + 1).padStart(2, '0')}`, from, to, kind: 'conceptual', basis: 'inferred', strength: 'order-only',
    reasoning: `The learning-point edge ${lpEdge} (knowledge-edges-evo.json, inferred at EC3), carried to the first claim on each node. Order-only: no inferred edge gates anything before the owner has reviewed it (plan 012 D4).`,
    pushedDown: { lpEdge },
  });
}
const deps = {
  _about: `Plan 023 (docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md), Evolution Readiness: which claims need which first; experiences. ${UNIT}. Every edge is order-only and inferred (none gates). PROPOSED (plan 023 D3): nothing here is approved by the owner; every member that reads it is in the curriculum's \`drafts\`.`,
  status: 'PROPOSED', sim: 'evolution-readiness', claims: `${AUTH}/claims-evo.json`, reviewed_by_owner: false,
  experiences: [{ id: 'EXP-E-ran', plain: 'has run the model on the page: pressed Play and let it run until it stopped or was paused', detectable: 'today', affordances: ['play', 'pause'], shownBy: [{ kind: 'event', name: 'ModelStarted' }, { kind: 'event', name: 'ModelStopped' }], note: 'Read by claims/experiences.ts ER_READERS (EC7): a closed run. Every claim with reveal conditions needs it; not written as an edge per claim.' }],
  skills: [], anyOf: [], edges, prerequisites: [], needs: [], learningPointEdges: kEdges.map((e) => `${e.from} requires ${e.to}`), notPushedDown: notPushed,
};

// ---- Gaps -------------------------------------------------------------------------------------------------------------
const flagged = records.filter((r) => r.flags.includes(BG9)).map((r) => r.id);
const stateLayer = entries.filter((x) => x.layer === 'state').map((x) => x.id);
const lps = json('docs/pedagogy/store/lesson.json').learning_points.filter((l) => l.module === 'evolution-readiness').map((l) => l.id);
const noClaimLps = lps.filter((lp) => !records.some((r) => r.learningPoint === lp || r.node === `K-${lp}`) && claimIds.every((id) => table.get(id).knowledge !== `K-${lp}`));
const gaps = {
  _about: `Plan 023 (docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md), Evolution Readiness: what the claim records leave open, listed for the owner (never the wording of a new statement). ${UNIT}. PROPOSED (plan 023 D3): nothing here is approved by the owner; every member that reads it is in the curriculum's \`drafts\`.`,
  status: 'PROPOSED', sim: 'evolution-readiness', claims: `${AUTH}/claims-evo.json`, reviewed_by_owner: false,
  gaps: [
    { id: 'GAP-E-01', kind: 'about-group', missing: 'Five statements make no claim about how the model behaves (how to compare, how many hunts, what a graph shows). They are about entries, with no reveal and no claim kind.', evidence: { statements: Object.keys(ABOUT) }, authoring: 'None needed for the map. The owner may want claims on method later (plan 012 kept them apart too).', wouldNeed: 0, recommendation: { mark: 'later', why: 'Method statements are posed as statements; the claims map does not need them.' }, owner: null },
    { id: 'GAP-E-02', kind: 'no-claim', missing: 'Learning points whose statements are all about entries, so no claim record stands on them.', evidence: { learningPoints: noClaimLps }, authoring: 'A claim about the model on each, if the owner wants one (for example what a page\'s graph counts, tied to a rule).', wouldNeed: noClaimLps.length, recommendation: { mark: 'later', why: 'Both are method and representation points; the statements already pose them.' }, owner: null },
    { id: 'GAP-E-03', kind: 'model-limits', missing: 'Claims settled in the model where the model fakes the mechanism (BG9): the hawk\'s coin flip, the steered rabbit\'s scripted death, brown rabbits the model adds itself, hidden population controls.', evidence: { statements: flagged }, authoring: 'None: each carries the flag model-mechanism-differs for the owner to keep, reword or drop.', wouldNeed: 0, recommendation: { mark: 'later', why: 'Truth is the model\'s (BG9); whether a fake mechanism is acceptable for fourth graders is the owner\'s call.' }, owner: null },
    { id: 'GAP-E-04', kind: 'layer-2', missing: 'Reveal entries that need the model\'s state (counts, which plants flower) to be read from the record; until plan 022 ER3 commits the record shape they are read only from the synthetic states of EC7.', evidence: { statements: stateLayer }, authoring: 'None in the stores: facts/state-read.ts stateOfEntry maps the real record once ER3 is merged.', wouldNeed: 0, recommendation: { mark: 'later', why: 'Waits on plan 022 ER3 (plan 023 section 6.4).' }, owner: null },
  ],
};

// ---- Writing --------------------------------------------------------------------------------------------------------
const head = (what) => `Plan 023 (docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md), Evolution Readiness: ${what}. ${UNIT}, written by docs/completion/023-EC5/build-evo-claims.mjs. PROPOSED (plan 023 D3): nothing here is approved by the owner; every member that reads it is in the curriculum's \`drafts\`.`;
const claimsDoc = {
  _about: head('one claim record per statement of EVO_PROPOSED_STATEMENTS, or an about entry with its label; reviewed_by_owner false on every record; truth settled in the model by a quotation of a saved input (D16) or unknown with settles model-cannot-show'),
  status: 'PROPOSED', sim: 'evolution-readiness', reviewed_by_owner: false,
  flagsUsed: { [BG9]: 'The claim rests on a mechanism the model fakes (plan 023 BG9); it is settled in the model as the model behaves, and shown to the owner.' },
  claims: records, about,
};
const revealDoc = {
  _about: head('one reveal entry per claim record: which pages, settings, controls, events, displays, series and regions show it, and which facts layer (events or state) it needs'),
  status: 'PROPOSED', sim: 'evolution-readiness', claims: `${AUTH}/claims-evo.json`, reviewed_by_owner: false,
  displays: { field: 'The model\'s field (on every page).', graph: 'The page\'s graph (incarnations.json graph is not none).', message: 'A message box of the model (the incarnation has strings in messages.json).' },
  pageSettings, entries,
};
const strings = (x, out = []) => (typeof x === 'string' ? out.push(x) : Array.isArray(x) ? x.forEach((y) => strings(y, out)) : x && typeof x === 'object' ? Object.values(x).forEach((y) => strings(y, out)) : 0, out);
for (const [name, doc] of [['claims', claimsDoc], ['reveal', revealDoc], ['dependencies', deps], ['gaps', gaps]]) {
  for (const s of strings(doc)) for (const w of FORBIDDEN) if (s.toLowerCase().includes(w)) throw new Error(`${name}: forbidden word "${w}" in ${s.slice(0, 80)}`);
  writeFileSync(path.join(ROOT, `${AUTH}/${name}-evo.json`), JSON.stringify(doc, null, 1) + '\n');
}
writeFileSync(path.join(ROOT, ckPath), ckOut);

// ---- model-rules: the quoted lines ----------------------------------------------------------------------------------
for (const [md, list] of fences) {
  const f = path.join(ROOT, RULES, `${md}.md`);
  let text = readFileSync(f, 'utf8');
  const at = text.indexOf(`\n${SECTION}\n`);
  if (at >= 0) text = text.slice(0, at + 1);
  const blocks = list.map((x) => `\`\`\`coffee path=${x.path} lines=${x.a}-${x.b}\n${x.body}\n\`\`\``);
  text = `${text.replace(/\n*$/, '\n')}\n${SECTION}\n\nEach block below is a quotation a claim record of \`docs/pedagogy/store/authored/claims-evo.json\` names in its evidence (plan 023 D16). Paths are relative to \`upstream/evolution-readiness/\`; \`vendor.js\` is the library, quoted in this fence format although it is JavaScript.\n\n${blocks.join('\n\n')}\n`;
  writeFileSync(f, text);
}
console.log(`claims ${records.length}, about ${about.length}, reveal ${entries.length}, edges ${edges.length} (not pushed down ${notPushed.length}), gaps ${gaps.gaps.length}, model-rules files ${fences.size}`);
