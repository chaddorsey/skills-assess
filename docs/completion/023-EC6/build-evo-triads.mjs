#!/usr/bin/env node
// Plan 023, unit EC6: provenance of docs/pedagogy/store/authored/triads-evo.json (the precedent is
// docs/completion/023-EC5/build-evo-claims.mjs). It wrote the file from the spec below; the store is now the source,
// and a later unit edits the store, not this builder. Re-running it on the tree of unit EC6 rewrites the same bytes.
//   node docs/completion/023-EC6/build-evo-triads.mjs
// Then: node scripts/pedagogy-triads.mjs && node scripts/pedagogy-triads-table.mjs &&
//       node scripts/pedagogy-sign-wordings-table.mjs && node scripts/pedagogy-claims-paths-table.mjs
//
// What is derived, never typed: each sign's truth (claims-evo.json), its reveal entry and the pages that offer all of
// it (reveal-evo.json), the mechanism record of a sign whose claim kind is "mechanism", `serves` (the claim records
// on the signs), `signFit`, the BG9 flags (the claim record's `model-mechanism-differs`), and the learning point.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const json = (f) => JSON.parse(readFileSync(path.join(ROOT, f), 'utf8'));
const claimsDoc = json('docs/pedagogy/store/authored/claims-evo.json');
const claims = new Map(claimsDoc.claims.map((c) => [c.id, c]));
const about = new Map(claimsDoc.about.map((a) => [a.id, a]));
const reveal = new Map(json('docs/pedagogy/store/authored/reveal-evo.json').entries.map((r) => [r.id, r]));
const statements = new Map(json('docs/pedagogy/store/authored/statements-evo.json').statements.map((s) => [s.id, s]));
const S = (n) => `ST-E-${String(n).padStart(3, '0')}`;

const PROPOSED = 'PROPOSED, NOT APPROVED';

const proposals = [
  {
    id: 'PROP-E-R1',
    kind: 'claim',
    words: 'The same plants live through the winter and make flowers again the next year.',
    status: `${PROPOSED}: drafted by the EC6 agent (Claude Fable 5.2) as the rival of ST-E-010; in no statement table, shown to no student, and refused by the triad poser (a proposal sign) until the owner enters it through the statement review`,
    approved: false,
    shownToStudents: false,
    namesMechanism: false,
    truth: false,
    truthNote: 'It denies ST-E-010, which the claim record holds true in the model: in winter a plant\'s health is halved at every step ("this.set(\'health\', health * 0.5);", quoted in claims-evo.json), so the plants of one year are gone and next year\'s plants grow from the seeds they dropped.',
    why: 'The bank holds no rival of the life-cycle claim: no misconception statement is posed on a2p1 about winter. Without a rival, ST-E-010 and ST-E-011 could only stand beside each other, both true, and a dispute would have nothing to settle. "The plant comes back each year" is what a child sees in a garden of perennials, so it is the natural thing for a sibling to say.',
  },
];

const signWordings = [
  [30, 'When a rabbit eats grass, that grass is gone from the field.', 'G'],
  [35, 'Not all grass plants are alike. Some are small and some are big.', 'G'],
  [36, 'A rabbit eats grass of its own size and leaves the rest.', 'E'],
  [39, 'With less water, the grass changes first. Then the new mix of grass changes the rabbits.', 'L'],
  [43, 'A hawk catches brown rabbits and white rabbits just as easily.', 'B'],
].map(([n, words, letter]) => ({
  id: `SW-E-${String(n).padStart(3, '0')}`,
  for: S(n),
  words,
  status: `${PROPOSED}: a draft of how ${S(n)} reads on a sibling's sign; shown to no student without drafts=1; the statement card keeps the card wording`,
  approved: false,
  shownToStudents: false,
  why: `The fit check (apps/activity/src/features/sign-length.ts, with the browser's captured widths of sign-length.metrics.json) cannot report a fit for the card wording: it begins with a capital "${letter}", and the captured widths hold no capital ${letter} (they hold A C D F H I K M N O P R S T W Y, the capitals of wildfire's statements). The metrics are plan 008's, captured in a browser, and are not edited here; so the sign says the same thing in words whose every character has a captured width. The meaning is kept; only the order of the words changes.`,
}));

// A sign: [statement number or proposal id, stance, role, leadsTo, extra]
// run: for a false mechanism claim, the run that refutes it.
const T = (id, kind, signs, fits, extra = {}) => ({ id, kind, signs, fits, ...extra });
const spec = [
  T('TR-E-01', 'rival-pair-plus-third', [
    [1, 'target', 'the target claim: flowers need the right amount of light',
      'Bolstering it means planting one kind of seed in all five boxes and reading which boxes have flowers at the end. Flowers show only in the boxes whose light suits that plant.'],
    [4, 'against', 'a rival: a plant that is alive will flower',
      'Refuting it is the same run: in the boxes next to the best one the plants stay alive, wilted, and make no flowers.'],
    [2, 'beside', 'a companion: one kind of seed does well in one box and dies in another',
      'Bolstering it is the same run read box by box: the same seed flowers in one box and dies in the box farthest from it. That is the target seen from the seed\'s side.'],
  ], { settings: ['plants', 'seed-type'], words: ['light', 'flowers', 'alive', 'wilted'], notYetNote: 'has not yet said which box is best for a seed' }),

  T('TR-E-02', 'rival-pair-plus-third', [
    [2, 'target', 'the target claim: the same seed grows well in one box and dies in another',
      'Bolstering it means one seed packet planted in every box. The plants flower in one box and die in another.'],
    [8, 'against', 'a rival: more light or water is always better',
      'Refuting it means finding a plant that does worse in the brightest or wettest box than in a darker or drier one. The big-leaf seed and the small-root seed both show it.'],
    [3, 'beside', 'a procedure whose run is the target\'s run: plant one kind of seed in every box',
      'Following it is the target\'s own run: the same seed in every box, so the boxes can be compared.'],
  ], { settings: ['plants', 'seed-type'], words: ['more light', 'more water', 'best box', 'every box'], notYetNote: 'has planted in one or two boxes only' }),

  T('TR-E-03', 'rival-pair-plus-third', [
    [5, 'target', 'the target claim: each kind of seed has its own best box',
      'Bolstering it means planting all three seed packets in all five boxes. Each kind flowers in a different box.'],
    [7, 'against', 'a rival: the plant with the biggest leaves wins everywhere',
      'Refuting it means reading the big-leaf plants in the brightest box against the darkest one. They flower in the dark box and die in the bright one.'],
    [6, 'beside', 'a companion that says why: bigger leaves need less light',
      'Bolstering it is the same run read by leaf size: the bigger the leaves, the darker the box where that plant flowers. It gives the reason for the target.'],
  ], { settings: ['plants', 'seed-type'], words: ['biggest', 'leaves', 'every place', 'different boxes'], notYetNote: 'has not yet planted all three kinds of seed' }),

  T('TR-E-04', 'rival-pair-plus-third', [
    [5, 'target', 'the target claim: each kind of seed has its own best box',
      'Bolstering it means all three seed packets in every box, then the bars of the graph. Each kind has its tall bar at a different box.'],
    [8, 'against', 'a rival: more light or water is always better',
      'Refuting it means reading the brightest or wettest box: only one kind flowers there, and the others do worse than in a darker or drier box.'],
    [9, 'beside', 'a statement about the graph: a tall bar means many plants of that kind made flowers',
      'Reading the bars this way is how the target is seen on the graph: one tall bar per kind, each at a different box.'],
  ], { settings: ['plants', 'seed-type'], words: ['graph', 'bar', 'more water', 'more light'], notYetNote: 'has not yet read the graph of flowers', holdsNote: 'has planted in the boxes and seen flowers' }),

  T('TR-E-05', 'two-rivals', [
    [6, 'target', 'the target claim: the bigger the leaves, the less light the plant needs to flower',
      'Bolstering it means the three leaf sizes in all five boxes, read by where each one flowers. Big leaves flower in the dark boxes and small leaves in the bright ones.'],
    [7, 'against', 'a rival: the plant with the biggest leaves grows best in every place',
      'Refuting it is the same run: the big-leaf plants die in the brightest box.'],
    [8, 'against', 'a rival: more light is always better',
      'Refuting it is the same run: the big-leaf and medium-leaf plants do worse in the brightest box than in a darker one.'],
  ], { settings: ['plants', 'seed-type'], words: ['big leaves', 'small leaves', 'less light', 'better'], notYetNote: 'has not yet compared leaf sizes across the boxes' }),

  T('TR-E-06', 'rival-pair-plus-third', [
    [27, 'target', 'the target claim: roots can decide where a plant grows well, though the leaves look the same',
      'Bolstering it means the three seed packets in the five boxes of different water. The plants look alike above the ground, and each kind flowers in a different box.'],
    [26, 'against', 'a rival: a plant changes its roots to fit the box it is in',
      'Refuting it means reading one plant\'s root size with the info tool, carrying it to another box and reading it again. The root size is the same, and the plant wilts or dies.'],
    [13, 'beside', 'a companion: a plant keeps its root size when it is moved',
      'Bolstering it is the same carry and the same two readings with the info tool. A plant that cannot change its roots grows well only where its roots fit, which is the target.'],
  ], { settings: ['plants', 'seed-type', 'place'], words: ['roots', 'water', 'move', 'same leaves'], notYetNote: 'has not yet looked at a plant\'s roots with the info tool', tool: true }),

  T('TR-E-07', 'rival-pair-plus-third', [
    [10, 'target', 'the target claim: the plants die in winter and their kind lives on through seeds',
      'Bolstering it means running the field through a winter and into spring. The plants of the first year are gone under the snow, and new small plants grow where seeds fell.'],
    ['PROP-E-R1', 'against', 'a rival (proposed): the same plants last through the winter',
      'Refuting it is the same run watched plant by plant: none of last year\'s plants stands after the snow, and the plants of spring start small.'],
    [11, 'beside', 'a companion: a plant with no flower leaves no young',
      'Bolstering it means finding a wilted plant that made no flower and looking at its spot the next spring: no young grow from it. So the seeds are the only way the kind goes on, which is the target.'],
  ], { settings: ['plants', 'seed-type'], words: ['winter', 'snow', 'seeds', 'come back'], notYetNote: 'has not yet run the field past the first winter' }),

  T('TR-E-08', 'rival-pair-plus-third', [
    [12, 'target', 'the target claim: most young have their parent\'s leaf size',
      'Bolstering it means reading the leaf size of a parent and of its young with the info tool. Most of the young read the same size as the parent.'],
    [18, 'against', 'a rival: young plants get the leaf size the spot calls for',
      'Refuting it means reading the young that land in light their parent\'s leaf size does not suit. Most of them still have the parent\'s size, and they wilt there.',
      { run: 'one field run past the first winter, the young read with the info tool where they land: most young in the wrong light have the parent\'s leaf size and wilt, so the spot did not give them the size it calls for' }],
    [14, 'beside', 'a companion: a few young differ a little from the parent',
      'Bolstering it is the same reading of the young: a few are one size bigger or smaller. It sharpens the target from "all" to "most".'],
  ], { settings: ['plants'], words: ['young', 'parent', 'same', 'need'], notYetNote: 'has not yet read the young with the info tool', tool: true }),

  T('TR-E-09', 'rival-pair-plus-third', [
    [14, 'target', 'the target claim: a few young have leaves a bit bigger or smaller than the parent\'s',
      'Bolstering it means reading every young plant of one parent with the info tool. A few read a size different from the parent\'s.'],
    [15, 'against', 'a rival: all the young of one plant are alike',
      'Refuting it is the same reading: two young of one parent that read different leaf sizes.'],
    [12, 'beside', 'a companion: most young have the parent\'s leaf size',
      'Bolstering it is the same reading counted: most young match the parent. The few that do not are the target.'],
  ], { settings: ['plants'], words: ['all the same', 'different', 'a few', 'young'], notYetNote: 'has not yet read more than one young plant', tool: true }),

  T('TR-E-10', 'rival-pair-plus-third', [
    [17, 'target', 'the target claim: a plant keeps one leaf size all its life',
      'Bolstering it means reading one plant\'s leaf size with the info tool early in a run and again late. The size is the same both times.'],
    [16, 'against', 'a rival: a plant in the wrong light changes its leaf size to fit',
      'Refuting it is the same two readings of a wilted plant: its leaf size has not moved, and it stays wilted.'],
    [19, 'beside', 'a companion: a young plant that differs from its parent can grow well where the parent would wilt',
      'Bolstering it means finding a young plant of another leaf size in flower where plants of the parent\'s size wilt. The difference is in the young, and no plant changed, which is the target.'],
  ], { settings: ['plants'], words: ['changes', 'its leaves', 'to fit', 'all its life'], notYetNote: 'has not yet read the same plant twice', tool: true }),

  T('TR-E-11', 'rival-pair-plus-third', [
    [19, 'target', 'the target claim: a young plant that differs can grow well where its parent would wilt',
      'Bolstering it means reading the plants in flower away from where the first ones were planted. They have another leaf size than the first plants, whose own size wilts there.'],
    [18, 'against', 'a rival: young plants get the leaf size the spot calls for',
      'Refuting it means reading the young where they land: most have the parent\'s size whatever the light, and many of them wilt.',
      { run: 'one field run of several years, the young read with the info tool where they land: young of every size land in every light and most wilt in the wrong one, so the size was not given by the spot' }],
    [20, 'beside', 'a companion: over many years the plants spread to parts of the field where the first ones wilted',
      'Bolstering it means letting the field run for several years and reading where plants grow. The spread is the target happening again and again.'],
  ], { settings: ['plants', 'speed'], words: ['spread', 'field', 'parent', 'wilt'], notYetNote: 'has not yet run the field for several years' }),

  T('TR-E-12', 'rival-pair-plus-third', [
    [20, 'target', 'the target claim: over many years plants from one seed pack spread to where the first ones wilted',
      'Bolstering it means planting one seed pack in the field of wet and dry ground and running several years. Plants come to grow in parts where the first ones wilted.'],
    [15, 'against', 'a rival: all the young of one plant are alike',
      'Refuting it means reading the roots of young plants of one parent with the info tool: a few differ. If none did, the plants could not have spread.'],
    [27, 'beside', 'a companion: roots can decide where a plant grows well',
      'Bolstering it means reading the roots of the plants in each part of the field: each part holds the root size that suits its water. It says what the spread sorted the plants by.'],
  ], { settings: ['plants', 'speed'], words: ['roots', 'spread', 'years', 'all alike'], notYetNote: 'has not yet run the water field for several years', tool: true }),

  T('TR-E-13', 'rival-pair-plus-third', [
    [23, 'target', 'the target claim: a few young have a new leaf size even when the light stays the same',
      'Bolstering it means running the field before the mountains are raised and counting the leaf sizes. More than one size is there while the light is the same everywhere.'],
    [22, 'against', 'a rival: new leaf sizes show up because the light changed and the plants need them',
      'Refuting it is the same count made before any change to the mountains: the new sizes are already there.',
      { run: 'one run with the mountains left low, the leaf sizes counted on the graph or with the info tool before any height is chosen: plants of other leaf sizes are already there, so the change of light did not bring them' }],
    [24, 'beside', 'a companion: no one plant changes, the group changes over many years',
      'Bolstering it means reading the counts by leaf size over the years as the mountains rise. The mix of sizes shifts, and it can shift only because the target holds.'],
  ], { settings: ['plants', 'mountain-height'], words: ['need', 'because', 'new leaf size', 'before'], notYetNote: 'has not yet counted leaf sizes before raising the mountains' }),

  T('TR-E-14', 'rival-pair-plus-third', [
    [21, 'target', 'the target claim: after a slow change living things can last, after a fast one they can die out',
      'Bolstering it means two runs, the mountains raised one step at a time in one and all at once in the other. The model\'s message says the plants lasted in the first and died out in the second.'],
    [22, 'against', 'a rival: new leaf sizes show up because the light changed and the plants need them',
      'Refuting it is the fast run: the light changes and the plants need new leaves, yet none come in time and the plants die out.',
      { run: 'the leaf sizes counted before the mountains change, then the mountains raised all at once: the only sizes that appear are the few that were coming anyway, too few to save the plants, so need did not bring them' }],
    [23, 'beside', 'a companion: a few young have a new leaf size even when the light stays the same',
      'Bolstering it means counting leaf sizes before any change. Those few are what a slow change gives time to add up, which is why the target holds.'],
  ], { settings: ['plants', 'mountain-height', 'speed'], words: ['slowly', 'fast', 'die out', 'keep up'], notYetNote: 'has raised the mountains at one pace only' }),

  T('TR-E-15', 'rival-pair-plus-third', [
    [24, 'target', 'the target claim: no one plant or animal changes; the group changes over many years',
      'Bolstering it means building the dam and reading the grass counts by root size below it over the years, and one grass plant with the info tool. The counts shift while the one plant reads the same.'],
    [38, 'against', 'a rival: a grass plant changes its roots when the water changes',
      'Refuting it means reading one grass plant\'s roots with the info tool before and after the water drops. The reading is the same.'],
    [39, 'beside', 'a companion: less water changes the grass first, and the new mix of grass then changes the rabbits',
      'Bolstering it means reading the grass and rabbit counts by size below the dam over the years. It is the target seen in two kinds of living thing, one after the other.'],
  ], { settings: ['dam', 'speed'], words: ['changes its roots', 'the group', 'one plant', 'years'], notYetNote: 'has not yet built the dam and run for years', tool: true, pagesNote: 'the target among grass and rabbits; TR-E-16 is the same target among rabbits and hawks' }),

  T('TR-E-16', 'rival-pair-plus-third', [
    [24, 'target', 'the target claim: no one plant or animal changes; the group changes over many years',
      'Bolstering it means reading the white and brown rabbit lines as the snow melts, and one rabbit with the info tool. The lines cross while the one rabbit keeps its color.'],
    [45, 'against', 'a rival: white rabbits turn brown when the snow melts',
      'Refuting it means reading one white rabbit with the info tool before and after the snow melts. It is still white.'],
    [25, 'beside', 'a statement about counting: counting all of them shows a change that one cannot show',
      'Reading the graph of all the rabbits is how the target is seen: the count of brown rabbits rises though no rabbit changed.'],
  ], { settings: ['rabbits', 'hawks', 'speed'], words: ['turn brown', 'one rabbit', 'the group', 'count'], notYetNote: 'has not yet read one rabbit before and after the melt', tool: true, pagesNote: 'the target among rabbits and hawks; TR-E-15 is the same target among grass and rabbits' }),

  T('TR-E-17', 'rival-pair-plus-third', [
    [39, 'target', 'the target claim: less water changes the grass first, then the new mix of grass changes the rabbits',
      'Bolstering it means building the dam and reading the counts by size below it year by year. The grass counts shift first and the rabbit counts follow.'],
    [38, 'against', 'a rival: a grass plant changes its roots when the water changes',
      'Refuting it means reading one grass plant\'s roots with the info tool before and after the dam. The roots read the same, so the change is in which plants are there.'],
    [25, 'beside', 'a statement about counting: counting all of them shows a change that one cannot show',
      'Reading the counts above and below the dam is how the target is seen. One plant or one rabbit shows none of it.'],
  ], { settings: ['dam', 'speed'], words: ['dam', 'first', 'then', 'rabbits'], notYetNote: 'has not yet read the graphs below the dam over several years' }),

  T('TR-E-18', 'rival-pair-plus-third', [
    [40, 'target', 'the target claim: when the water comes back, small-root grass grows below the dam again',
      'Bolstering it means removing the dam and reading the grass counts by root size below it in the years after. The small-root count rises again.'],
    [38, 'against', 'a rival: a grass plant changes its roots when the water changes',
      'Refuting it means reading one big-root grass plant with the info tool before and after the dam is removed. Its roots read the same.'],
    [25, 'beside', 'a statement about counting: counting all of them shows a change that one cannot show',
      'Reading the counts below the dam over the years is how the target is seen. The plants are new ones, and only the count shows that.'],
  ], { settings: ['dam', 'speed'], words: ['comes back', 'small roots', 'again', 'dam'], notYetNote: 'has not yet removed the dam and run on' }),

  T('TR-E-19', 'rival-pair-plus-third', [
    [28, 'target', 'the target claim: a rabbit that goes too long without grass dies',
      'Bolstering it means steering the rabbit away from the grass and reading the model\'s message. The rabbit dies.'],
    [29, 'against', 'a rival: a rabbit that has eaten once will not get hungry again',
      'Refuting it means letting the rabbit eat once and then watching its hunger bar. The bar rises again.'],
    [30, 'beside', 'a companion: grass that a rabbit eats is gone from the field',
      'Bolstering it means reading the count of plants as the rabbit eats: it falls. So a rabbit has to keep finding new grass, which is why the target can happen.'],
  ], { settings: ['steering'], words: ['hungry', 'eat', 'dies', 'grass'], notYetNote: 'has not yet let the rabbit go without grass' }),

  T('TR-E-20', 'rival-pair-plus-third', [
    [31, 'target', 'the target claim: more rabbits in a field leave less grass for each',
      'Bolstering it means adding rabbits and reading the grass and rabbit lines. The grass line falls as the rabbit line rises.'],
    [32, 'against', 'a rival: rabbits leave grass for each other, so each gets enough',
      'Refuting it means adding many rabbits and reading the model\'s message: the rabbit did not find enough food.',
      { run: 'one run with many rabbits added: the grass line falls and the model says the bunny did not find enough food, so the rabbits did not leave enough for each other' }],
    [30, 'beside', 'a companion: grass that a rabbit eats is gone from the field',
      'Bolstering it means reading the count of plants as the rabbits eat: it falls. It is the reason for the target.'],
  ], { settings: ['rabbits', 'steering'], words: ['share', 'enough', 'each', 'more rabbits'], notYetNote: 'has not yet added more rabbits' }),

  T('TR-E-21', 'rival-pair-plus-third', [
    [33, 'target', 'the target claim: how much rain falls decides which kinds of grass grow well',
      'Bolstering it means one run at each amount of rain, reading the counts of small, medium and big grass. A different size does best at each amount.'],
    [34, 'against', 'a rival: rain helps or hurts every grass plant in the same way',
      'Refuting it means one run with less than the most rain: one size of grass thrives while another thins out.'],
    [35, 'beside', 'a companion: grass plants are not all alike',
      'Bolstering it means reading the field: small, medium and big grass are all there. Rain can only pick among kinds if there are kinds, which is what the target needs.'],
  ], { settings: ['rain'], words: ['rain', 'every plant', 'same way', 'which grass'], notYetNote: 'has run at one amount of rain only' }),

  T('TR-E-22', 'rival-pair-plus-third', [
    [36, 'target', 'the target claim: each rabbit eats grass of its own size and leaves the rest',
      'Bolstering it means watching which grass each rabbit eats. A small rabbit eats small grass and passes the rest, and so for each size.'],
    [37, 'against', 'a rival: the biggest rabbit can eat all three kinds of grass',
      'Refuting it means following the big rabbit: it passes the small and medium grass and eats only the big.'],
    [35, 'beside', 'a companion: grass plants are not all alike',
      'Bolstering it means reading the field: small, medium and big grass are all there. Those sizes are what the target sorts the rabbits by.'],
  ], { settings: ['rabbits'], words: ['biggest', 'all kinds', 'own size', 'leaves'], notYetNote: 'has not yet followed one rabbit across the field' }),

  T('TR-E-23', 'rival-pair-plus-third', [
    [42, 'target', 'the target claim: on snow a hawk catches brown rabbits more easily than white ones',
      'Bolstering it means hunting several times and reading the model\'s count of white and brown rabbits caught. More brown ones are caught.'],
    [43, 'against', 'a rival: brown and white rabbits are equally easy to catch',
      'Refuting it is the same count over several hunts: the two numbers are not equal.'],
    [44, 'against', 'a rival procedure: one hunt is enough to tell',
      'Refuting it means hunting again and comparing the two counts: they differ from hunt to hunt. Only several hunts show the target.'],
  ], { settings: ['steering'], words: ['easier', 'see', 'one hunt', 'just as easy'], notYetNote: 'has hunted once only' }),

  T('TR-E-24', 'rival-pair-plus-third', [
    [46, 'target', 'the target claim: as the snow melts more brown rabbits are left, because hawks catch more of the white ones',
      'Bolstering it means running until the snow is gone and reading the white and brown rabbit lines. The white line falls and the brown line rises.'],
    [45, 'against', 'a rival: white rabbits turn brown when the snow melts',
      'Refuting it means reading one white rabbit with the info tool before and after the melt. It is still white.'],
    [24, 'beside', 'a companion: no one plant or animal changes; the group changes over many years',
      'Bolstering it means reading the two lines beside one rabbit\'s color. The general statement is the target with the reason left out.'],
  ], { settings: ['rabbits', 'hawks', 'speed'], words: ['turn brown', 'caught', 'snow melts', 'left'], notYetNote: 'has not yet run until the snow is gone', tool: true }),

  T('TR-E-25', 'rival-pair-plus-third', [
    [49, 'target', 'the target claim: taking away one kind of living thing changes how many there are of the others',
      'Bolstering it means removing one kind and reading the other kinds\' lines afterwards. They rise or fall.'],
    [47, 'against', 'a rival: a field keeps itself in balance, so no kind dies out',
      'Refuting it means reading a line of the graph that falls to zero: a kind has died out.'],
    [50, 'beside', 'a procedure whose run is the target\'s run: change one kind and keep the rest the same',
      'Following it is the target\'s own run: one kind removed, nothing else touched, so the change in the others can be laid to it.'],
  ], { settings: ['removed', 'plants', 'rabbits', 'hawks', 'foxes'], words: ['balance', 'take away', 'die out', 'the others'], notYetNote: 'has not yet removed a kind' }),

  T('TR-E-26', 'rival-pair-plus-third', [
    [48, 'target', 'the target claim: hawks die out when there are no rabbits for them to eat',
      'Bolstering it means removing the rabbits, or letting them run out, and reading the hawks line afterwards. It falls to zero.'],
    [47, 'against', 'a rival: a field keeps itself in balance, so no kind dies out',
      'Refuting it is the same run: the hawks line reaches zero.'],
    [49, 'beside', 'a companion: taking away one kind changes how many there are of the others',
      'Bolstering it means removing one kind and reading the other lines. The target is one case of it: rabbits gone, then hawks.'],
  ], { settings: ['removed', 'rabbits', 'hawks'], words: ['hawks', 'no rabbits', 'balance', 'die out'], notYetNote: 'has not yet seen a kind die out' }),
];

const ENDS = { target: 'confirms-target', beside: 'confirms-target', against: 'refutes-rival' };
const propOf = new Map(proposals.map((p) => [p.id, p]));
const swFor = new Map(signWordings.map((w) => [w.for, w.id]));
const allPages = (id) => (reveal.get(id)?.availableOn || []).filter((a) => a.offers === 'all').map((a) => a.page);
const tablePages = (id) => statements.get(id).pages.map((p) => p.replace(/^lesson:E:/, ''));

const triads = spec.map((t) => {
  const targetId = S(t.signs.find((s) => s[1] === 'target')[0]);
  const positions = t.signs.map(([ref, stance, role, leadsTo, extra = {}]) => {
    if (typeof ref === 'string') {
      const p = propOf.get(ref);
      return { proposal: ref, proposed: true, role, stance, truth: p.truth, endsAt: ENDS[stance], established: true, reveal: targetId, leadsTo, signWords: { source: 'proposal' } };
    }
    const id = S(ref);
    const c = claims.get(id);
    if (!c && !about.has(id)) throw new Error(`${t.id}: ${id} is neither a claim nor an about entry`);
    const pos = {
      statement: id, proposed: false, role, stance,
      truth: c ? c.trueInModel : 'not-a-claim',
      endsAt: ENDS[stance],
      // A claim record's truth is settled in the model (claims-evo.json: none unknown); an "about" statement has no
      // truth for a run to establish.
      established: Boolean(c),
      reveal: c ? id : targetId,
      leadsTo,
      signWords: swFor.has(id) ? { source: 'signWording', id: swFor.get(id) } : { source: 'table' },
    };
    if (c?.claimKind === 'mechanism') {
      if (c.trueInModel === false) {
        if (!extra.run) throw new Error(`${t.id}: ${id} is a false mechanism and needs a run`);
        pos.mechanism = { rule: 'refutable', refutedBy: id, run: extra.run };
      } else pos.mechanism = { rule: 'shown', shownBy: id, read: reveal.get(id).read[0].what };
    } else if (extra.run) throw new Error(`${t.id}: ${id} names no mechanism but has a run`);
    return pos;
  });
  const key = (p) => p.statement ?? p.proposal;
  // The pages where every sign can be settled: each claim sign's reveal entry offers all of it there, and an "about"
  // sign's statement is posed there.
  let pages = null;
  for (const p of positions) {
    const here = p.proposal ? allPages(p.reveal) : claims.has(p.statement) ? allPages(p.statement) : tablePages(p.statement);
    pages = pages === null ? here : pages.filter((x) => here.includes(x));
  }
  if (!pages.length) throw new Error(`${t.id}: no page offers all three signs`);
  const serves = positions.filter((p) => p.statement && claims.has(p.statement)).map((p) => p.statement);
  const flags = positions.filter((p) => p.statement && (claims.get(p.statement)?.flags || []).includes('model-mechanism-differs'))
    .map((p) => `${p.statement} rests on a mechanism the model fakes (claims-evo.json flag model-mechanism-differs, plan 023 BG9): true or false in the model, by a rule a student cannot see`);
  const f = t.fits;
  return {
    id: t.id,
    approved: false,
    learningPoint: claims.get(targetId).learningPoint,
    target: { statement: targetId },
    serves,
    kind: t.kind,
    needs: [],
    positions,
    fits: {
      interest: {
        detectable: { settingsVaried: f.settings, wonders: positions.filter((p) => p.statement).map((p) => p.statement) },
        needsReader: { words: f.words },
      },
      holds: { statements: [], experiences: f.tool ? ['ran-the-model', 'used-the-info-tool'] : ['ran-the-model'], note: f.holdsNote ?? '' },
      notYet: { statements: [targetId], experiences: [], note: f.notYetNote },
      basis: 'reading: the EC6 agent\'s, from what each page\'s model offers (reveal-evo.json) and the settings the record holds (ER_SETTING_IDS); not observed in any classroom.',
      pages,
      pagesNote: `From reveal-evo.json: the pages that offer all of every sign's entry${positions.some((p) => p.statement && about.has(p.statement)) ? ' and pose the "about" statement' : ''}${f.pagesNote ? `; ${f.pagesNote}` : ''}`,
    },
    systems: [],
    alternativeTo: [],
    signFit: Object.fromEntries(positions.map((p) => [key(p), p.statement ? 'unmeasured' : 'proposed: unmeasured'])),
    responses: { missing: [], affected: false },
    flags,
    basis: [
      `claims-evo.json: ${positions.filter((p) => p.statement).map((p) => `${p.statement} (${claims.has(p.statement) ? p.truth : `about: ${about.get(p.statement).about}`})`).join(', ')}.`,
      `reveal-evo.json: ${[...new Set(positions.map((p) => p.reveal))].join(', ')}.`,
      ...(positions.some((p) => p.proposal) ? [`Proposal ${positions.filter((p) => p.proposal).map((p) => p.proposal).join(', ')}: its truthNote.`] : []),
      ...(positions.some((p) => p.stance === 'against' && claims.get(p.statement)?.counterpart?.some?.((x) => x.id === targetId)) ? ['The rival\'s claim record names the target as its counterpart.'] : []),
    ],
    notes: [],
  };
});

// Triads with the same target are alternatives of each other.
const ALT = {
  'TR-E-03|TR-E-04': ['TR-E-04 has the other rival (more light or water is better) and reads the graph; it also fits the boxes of different water (a5p1), a second living system for the same target.', 'TR-E-03 has the rival about the biggest leaves and gives the reason (leaf size and light); it fits the light boxes only.'],
  'TR-E-15|TR-E-16': ['TR-E-16 sets the same target among rabbits and hawks (a9p2): the rival is about fur color, and the companion is about counting.', 'TR-E-15 sets the same target among grass and rabbits (a8p1): the rival is about roots, and the companion is the chain from water to grass to rabbits.'],
};
for (const [pair, [ab, ba]] of Object.entries(ALT)) {
  const [a, b] = pair.split('|').map((id) => triads.find((t) => t.id === id));
  if (a.target.statement !== b.target.statement) throw new Error(`${pair}: different targets`);
  a.alternativeTo.push({ triad: b.id, differs: ab });
  b.alternativeTo.push({ triad: a.id, differs: ba });
}
const byTarget = new Map();
for (const t of triads) byTarget.set(t.target.statement, [...(byTarget.get(t.target.statement) || []), t.id]);
for (const [k, v] of byTarget) if (v.length > 1 && !Object.keys(ALT).includes(v.join('|'))) throw new Error(`${k}: triads ${v.join(', ')} share a target and are not listed as alternatives`);

const doc = {
  _about: 'Plan 023 (docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md), unit EC6, 2026-12-09: the family\'s dispute triads (a target claim, a rival and a companion, one per sibling\'s sign) and the sign wordings of Evolution Readiness. Drafted by the EC6 agent (Claude Fable 5.2) from the PROPOSED statement bank, the claim records and the reveal entries. PROPOSED (plan 023 D3): "approved" is false on every triad, sign wording and proposal; nothing here is approved or reviewed by the owner; the curriculum lists `triads` and `statements` in `drafts`, so no student is shown any of it without drafts=1. Checked and printed by scripts/pedagogy-triads.mjs (checkEvoTriads, renderEvoSheet) into docs/pedagogy/review/triads-evo.md. Written first by docs/completion/023-EC6/build-evo-triads.mjs; this file is now the source.',
  status: 'PROPOSED',
  date: '2026-12-09',
  sim: 'evolution-readiness',
  reviewed_by_owner: false,
  conventions: [
    'A triad is three positions, one per sibling\'s sign, that a family dispute could put up at a claim: the target claim, a rival of it, and a companion. The student picks one sign and tries to bolster or refute it with runs. Every position is built so that its path leads back to the target claim: by confirming it, or by refuting a rival of it.',
    'Statement wording is never copied here. A position names a statement of the PROPOSED table (packages/contracts/src/statements/evolution.ts) by id; the sheet quotes its words at render time. `role` and `leadsTo` are notes for the owner, in other words than the statement\'s, and are shown to no student.',
    'truth is the claim record\'s (docs/pedagogy/store/authored/claims-evo.json, trueInModel), copied so the sheet can show it and checked against the record by the script; "not-a-claim" for a statement the claims file lists under `about` (a procedure, or how to read a graph or a count). The one proposal\'s truth is reasoned from a claim record in its truthNote.',
    'A rival is false in the model, or (TR-E-23\'s second rival) a procedure statement on a misconception node. A companion is true in the model and compatible with the target (a narrower statement, the reason for the target, or the same idea in general words), or a procedure or graph-reading statement whose run is the target\'s run.',
    'Two living systems (plan 023 section 2.1): where the bank poses the same idea in two systems, the triads do too. ST-E-005 is the target among light boxes (TR-E-03) and with the water boxes (TR-E-04); ST-E-024 is the target among grass and rabbits (TR-E-15) and among rabbits and hawks (TR-E-16); the idea that one living thing does not change to fit is disputed for leaves (TR-E-10), for roots in a box (TR-E-06), for grass roots (TR-E-15, 17, 18) and for fur (TR-E-16, 24).',
    'A sign that names a mechanism (claim kind "mechanism") says how a run settles it: refuted by its own reveal entry (false in the model), or shown by a read of its own reveal entry (true).',
    'fits.pages lists the pages where all three signs can be settled: each claim sign\'s reveal entry offers all of it there. The poser\'s own rule is wider (a triad may come up wherever its target may be posed); this list is the narrower, safer set for a chooser.',
    'No sign reads in the first person, and no wording here says a plant or an animal "evolves" or "adapts" (plan 023 section 2.3, BG8).',
  ],
  kinds: {
    'rival-pair-plus-third': 'the target, a rival of it, and a third position of another sort (a narrower or broader version, a condition, the reason, a procedure whose run is the target\'s run); the rival and the target disagree, the third pulls toward one of them.',
    'two-rivals': 'the target and two rivals that disagree with it (and often with each other on why); every sign is settled by the same comparison.',
  },
  stances: {
    target: 'the target claim itself; its path confirms it.',
    against: 'a rival of the target: if it held, the target would not, or the target could not be told; its path refutes it.',
    beside: 'the companion: compatible with the target (narrower, broader, the reason for it, or a procedure whose run is the target\'s run); its path ends at the target.',
    untestable: 'no run can settle it; its path ends at seeing that. No Evolution Readiness triad has one: every statement of the bank is settled in the model or is a procedure.',
  },
  experiences: {
    'ran-the-model': { words: 'has run the model on the page until it stopped or was paused', detectable: 'today (EXP-E-ran; claims/experiences.ts ER_READERS)' },
    'used-the-info-tool': { words: 'has looked at one plant or animal with the info tool', detectable: 'events only (ToolSelected info, AgentInspected); no experience id reads it yet' },
  },
  experienceMapping: {
    status: 'proposed',
    date: '2026-12-09',
    asked: 'Not asked of the owner. The triad check (scripts/pedagogy-triads.mjs) requires each experience name a triad uses to be set against the experience ids of docs/pedagogy/store/authored/dependencies-evo.json or to say it has no counterpart; drafted by the EC6 agent. A proposed mapping is read by no code (scripts/pedagogy-claims-paths-table.mjs copies only an approved one).',
    entries: [
      { name: 'ran-the-model', targets: ['EXP-E-ran'], why: 'The same experience: EXP-E-ran is "has run the model on the page: pressed Play and let it run until it stopped or was paused".' },
      { name: 'used-the-info-tool', noCounterpart: 'dependencies-evo.json holds one experience, EXP-E-ran; none reads the info tool.', why: 'The events are in the record (ToolSelected, AgentInspected), so an experience id could be added by a later unit; until then the name is listed as not evaluated.' },
    ],
  },
  proposals,
  signWordings,
  triads,
  noTriad: [],
};
writeFileSync(path.join(ROOT, 'docs/pedagogy/store/authored/triads-evo.json'), `${JSON.stringify(doc, null, 1)}\n`);
console.log(`wrote triads-evo.json: ${triads.length} triads, ${signWordings.length} sign wordings, ${proposals.length} proposal(s); claims served ${new Set(triads.flatMap((t) => t.serves)).size} of ${claims.size}`);
