#!/usr/bin/env node
// Plan 023, unit EC9 (provenance, as docs/completion/023-EC5/build-evo-claims.mjs is): writes
// docs/pedagogy/store/authored/affordances-evo.json from the per-affordance and per-page specs below. The authored file
// is the source from now on (a later unit edits it, not this builder); re-running this on the tree it was written on
// rewrites the same bytes. Run from the repository root: `node docs/completion/023-EC9/build-affordances-evo.mjs`.
import { writeFileSync } from 'node:fs';

const control = (id, wait = '2s') => [`lookAt anchor:${id}`, `pointAt anchor:${id}`, `pulse ${id}`, `wait ${wait}`, 'clearPulse'];
const field = ['lookAt region:field:0', 'pointAt region:field:0', 'wait 1500ms'];
const end = ['clearPulse', 'goHome'];
const ABC = (a, b, c) => [
  { id: 'A', what: a },
  { id: 'B', what: b },
  { id: 'C', what: c },
];

const affordances = [
  {
    id: 'field',
    kind: 'display',
    name: 'The field (the model itself: the boxes, field or snow where the plants and animals live)',
    targets: ['region:field'],
    targetsBasis: 'ER_REGION_NAMES `field`: "the whole canvas, on every incarnation" (packages/sim-host/src/sims/evolution-readiness/regions.ts, plan 022 ER4).',
    pages: 'ALL',
    pagesBasis: 'Every curriculum page shows its model\'s field; the 26 reveal entries that read `field` (reveal-evo.json) sit on pages of every investigation.',
    tour: [...field, 'clearPulse', 'goHome'],
    plain: { looks: 'the model (the whole field)', points: 'the model (the whole field)', pulses: 'nothing (a place is pointed at, never ringed)' },
    noTour: null,
    use: { kind: 'not-observable', reason: 'Looking at the field leaves no event: the shell logs presses, adds, removes, inspections and carries (ER_EVENTS), not where the student looks.' },
    useBasis: 'contracts ER_EVENTS has no event for looking.',
    notes: ['A tour of the field is raised by nothing (its use cannot be observed); it plays by address (`affordance=field`, with drafts=1).'],
    options: ABC('Look at and point at the field, then go home.', 'Point at the part of the field the claim is about (a flowerbox, a field half, a side of the mountain or the dam) instead of the whole field.', 'No tour for the field.'),
    bestGuess: 'A',
    bestGuessWhy: 'The whole field exists on all 21 pages; the named parts differ by model (regions.ts), and one tour per affordance plays on every page it lists.',
  },
  {
    id: 'graph',
    kind: 'display',
    name: 'The graph (a chart beside the model; on a4p1 it is shown and hidden by a checkbox)',
    targets: ['anchor:chart-visibility'],
    targetsBasis: 'ER_ANCHORS `chart-visibility`, the checkbox that shows the chart on mountain-sunlight-variation (layout.ts ER_ANCHORS_BY_MODEL). The charts themselves carry no data-testid, and `make-graph` (five-sunlight-three-plants-graph, a1p3) is on a page no graph claim lists.',
    pages: ['a4p1'],
    pagesBasis: 'The only page where a graph claim (ST-E-021 to ST-E-024) and a graph control meet. On the other graph pages (a4p2, a6p1, a6p2, a7p1, a8p1, a8p2, a9p2, a10p1, a10p2) the chart is always shown and has no anchor to point at.',
    tour: [...control('chart-visibility', '3s'), 'goHome'],
    plain: { looks: 'the "show the graph" checkbox', points: 'the "show the graph" checkbox', pulses: 'the "show the graph" checkbox' },
    noTour: null,
    use: { kind: 'student-event', event: 'ControlChanged', dataKey: null },
    useBasis: 'The shell logs the checkbox as ControlChanged {id: "chart-visibility", value} (shell/log.js); the use rule reads the event name only (claims/affordances.ts: a dataKey is a key present in the data, and every ControlChanged has `id`), so on a4p1 any control change (the mountain radios too) counts as a use.',
    notes: ['On a4p1 the mountain radios are ControlChanged too, so "used" is read loosely there (see useBasis).'],
    options: ABC('Ring the "show the graph" checkbox on a4p1, then go home.', 'Also point at the chart on the other graph pages once ER5 gives the charts an anchor.', 'No tour for the graph.'),
    bestGuess: 'A',
    bestGuessWhy: 'It is the one graph control a graph claim\'s page has.',
  },
  {
    id: 'message',
    kind: 'display',
    name: 'The model\'s message box (the pop-up in which the model says what happened)',
    targets: [],
    targetsBasis: 'The message box is the library\'s own pop-up; it carries no data-testid (ER_ANCHORS) and exists only while the model shows a message.',
    pages: [],
    pagesBasis: 'No page has an anchor for it.',
    tour: null,
    plain: null,
    noTour: 'The model\'s message box has no anchor (no data-testid in ER_ANCHORS) and is on screen only while the model shows it; Hazbot cannot point at it.',
    use: { kind: 'student-event', event: 'MessageClosed', dataKey: null },
    useBasis: 'The student closes the box (MessageClosed, ER_EVENTS); the model shows it (MessageShown, actor the model).',
    notes: [],
    options: ABC('No tour (as written).', 'Point at the field while the message shows.', 'Ask plan 022 for an anchor on the message box.'),
    bestGuess: 'A',
    bestGuessWhy: 'Nothing to point at.',
  },
  {
    id: 'rain',
    kind: 'setting',
    name: 'Rain (the "Amount of rain" menu and its OK button, a7p1)',
    targets: ['anchor:water-level-select', 'anchor:rain-ok'],
    targetsBasis: 'ER_ANCHORS `water-level-select` and `rain-ok` on grass-variation (layout.ts).',
    pages: ['a7p1'],
    pagesBasis: 'grass-variation is the only curriculum incarnation with a rain control (ST-E-033, ST-E-034).',
    tour: [...control('water-level-select'), ...control('rain-ok'), 'goHome'],
    plain: { looks: 'the rain menu, then its OK button', points: 'the rain menu, then its OK button', pulses: 'the rain menu, then its OK button' },
    noTour: null,
    use: { kind: 'student-event', event: 'ControlChanged', dataKey: null },
    useBasis: 'The shell logs the menu and the button as ControlChanged {id, value} (shell/log.js; facts/settings.ts reads `rain` from them).',
    notes: [],
    options: ABC('Ring the rain menu, then the OK button, then go home.', 'Only the menu.', 'No tour for rain.'),
    bestGuess: 'A',
    bestGuessWhy: 'The menu does nothing until OK is pressed.',
  },
  {
    id: 'dam',
    kind: 'setting',
    name: 'The dam (the "Build Dam" button, a8p1)',
    targets: ['anchor:build-button'],
    targetsBasis: 'ER_ANCHORS `build-button` on dam-plants-rabbits (layout.ts). The reverse model\'s `remove-button` is on a8p2 only, and one tour plays on every page it lists.',
    pages: ['a8p1'],
    pagesBasis: 'ST-E-039 holds the dam built on a8p1; ST-E-040 holds it removed on a8p2, where the page tour tour-a8p2 rings the remove button.',
    tour: [...control('build-button', '3s'), 'goHome'],
    plain: { looks: 'the Build Dam button', points: 'the Build Dam button', pulses: 'the Build Dam button' },
    noTour: null,
    use: { kind: 'student-event', event: 'ControlChanged', dataKey: null },
    useBasis: 'The shell logs the button as ControlChanged {id: "build-button"} (fixtures/evolution-readiness/log-stream-dam-plants-rabbits.jsonl; facts/settings.ts reads `dam`).',
    notes: ['On a8p1 the highlight radios are ControlChanged too, so "used" is read loosely there (see the graph row).'],
    options: ABC('Ring Build Dam on a8p1 (and leave the remove button to tour-a8p2).', 'Ring Remove the Dam on a8p2 instead.', 'No tour for the dam.'),
    bestGuess: 'A',
    bestGuessWhy: 'Building the dam is the act the investigation starts from; a8p2 opens with the dam built.',
  },
  {
    id: 'removed',
    kind: 'setting',
    name: 'Taking a kind away (the remove buttons of the toolbar, a10p1 and a10p2)',
    targets: ['anchor:remove-rabbits', 'anchor:remove-hawks'],
    targetsBasis: 'ER_ANCHORS `remove-rabbits` and `remove-hawks`, on both super-model incarnations (layout.ts ER_TOOLBAR_BY_MODEL); `remove-foxes` is on a10p2 only.',
    pages: ['a10p1', 'a10p2'],
    pagesBasis: 'The two open pages (ST-E-049).',
    tour: [...control('remove-rabbits'), ...control('remove-hawks'), 'goHome'],
    plain: { looks: 'the remove-rabbits button, then the remove-hawks button', points: 'the same two buttons', pulses: 'the same two buttons' },
    noTour: null,
    use: { kind: 'student-event', event: 'OrganismsRemoved', dataKey: null },
    useBasis: 'OrganismsRemoved {species} (ER_EVENTS; facts/settings.ts reads `removed`).',
    notes: [],
    options: ABC('Ring remove-rabbits, then remove-hawks.', 'Ring every remove button the page has (four on a10p2).', 'No tour for taking a kind away.'),
    bestGuess: 'A',
    bestGuessWhy: 'Two buttons show the idea; four would be a long tour.',
  },
];

// Per page: the controls the page tour rings, in order (each must be in ER_ANCHORS_BY_MODEL of the page's incarnation),
// and why.
const PAGE_TOURS = [
  ['a1p1', ['add-seeds', 'play'], 'Add seeds, then press Play, then watch the five flower boxes.'],
  ['a1p2', ['add-seeds-1', 'add-seeds-2', 'add-seeds-3', 'play'], 'Three seed packs, then Play.'],
  ['a1p3', ['add-seeds-1', 'make-graph', 'play'], 'A seed pack, the "make graph" button, then Play.'],
  ['a5p1', ['add-seeds-x', 'info', 'carry', 'play'], 'A seed pack, the look-closer tool, the carry tool, then Play.'],
  ['a2p1', ['add-seeds-1', 'info', 'play'], 'A seed pack, the look-closer tool, then Play.'],
  ['a2p2', ['add-seeds', 'carry', 'play'], 'Add seeds, the carry tool, then Play.'],
  ['a3p1', ['add-seeds', 'info', 'play'], 'Add seeds, the look-closer tool, then Play.'],
  ['a3p2', ['add-seeds', 'info', 'play'], 'Add seeds, the look-closer tool, then Play.'],
  ['a5p2', ['add-seeds', 'info', 'play'], 'Add seeds, the look-closer tool, then Play.'],
  ['a6p1', ['play', 'up', 'hunger-slider'], 'Play, an arrow button that steers the rabbit, then the hunger bar.'],
  ['a6p2', ['play', 'up', 'hunger-slider'], 'Play, an arrow button that steers the rabbit, then the hunger bar.'],
  ['a7p1', ['water-level-select', 'rain-ok', 'add-grass', 'play'], 'The rain menu and OK, add grass, then Play.'],
  ['a7p2', ['add-grass-a', 'play'], 'A grass pack, then Play.'],
  ['a9p1', ['play'], 'Play (the hawk is steered in the field), then the field.'],
  ['a4p1', ['mountains1', 'chart-visibility', 'add-seeds', 'play'], 'A mountain-height button, the "show the graph" checkbox, add seeds, then Play.'],
  ['a4p2', ['mountains1', 'add-seeds', 'play'], 'A mountain-height button, add seeds, then Play.'],
  ['a8p1', ['build-button', 'add-rabbits', 'play'], 'Build Dam, add rabbits, then Play.'],
  ['a8p2', ['remove-button', 'play'], 'Remove the Dam, then Play.'],
  ['a9p2', ['add-rabbits', 'info', 'play'], 'Add rabbits, the look-closer tool, then Play.'],
  ['a10p1', ['add-grass', 'remove-hawks', 'play'], 'Add grass, a remove button, then Play.'],
  ['a10p2', ['add-foxes', 'remove-foxes', 'play'], 'Add foxes, remove foxes, then Play.'],
];
const ORDER = ['a1p1', 'a1p2', 'a1p3', 'a2p1', 'a2p2', 'a3p1', 'a3p2', 'a4p1', 'a4p2', 'a5p1', 'a5p2', 'a6p1', 'a6p2', 'a7p1', 'a7p2', 'a8p1', 'a8p2', 'a9p1', 'a9p2', 'a10p1', 'a10p2'];

const pageTours = ORDER.map((page) => {
  const [, controls, why] = PAGE_TOURS.find((t) => t[0] === page);
  return {
    page,
    script: `tour-${page}`,
    tour: [...controls.flatMap((c) => control(c)), ...field, ...end],
    plain: `Rings and points at ${controls.join(', ')} in turn; then points at the model's field; then goes home.`,
    basis: `${why} The controls are the page's incarnation's own (layout.ts ER_ANCHORS_BY_MODEL); what the page asks is not on this machine (PROVISIONAL, plan 023 section 1.2), so the tour shows how to set up and start a run.`,
    options: ABC('As written: the controls, then the field.', 'Only Play and the field.', 'No page tour.'),
    bestGuess: 'A',
    bestGuessWhy: 'The flood and Lab page tours ring the controls a run needs, then the place to watch (affordance-tours-lab.md).',
  };
});

const doc = {
  _about:
    'Plan 023 (docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md), unit EC9: Evolution Readiness\'s affordances (G14\'s shape: each setting and display a reveal condition of reveal-evo.json names, with a wordless tour or the reason it has none, and how the record shows its use) and one wordless page tour per curriculum page (S10 scripts `tour-<page>`, played with tour=1). Written by docs/completion/023-EC9/build-affordances-evo.mjs; this file is the source now. PROPOSED (plan 023 D3): nothing here is approved by the owner; the affordances reach a page only through the curriculum\'s claims member, which is in its `drafts`. The owner\'s sheet is docs/pedagogy/review/affordance-tours-evo.md (generated by scripts/pedagogy-affordances.mjs).',
  status: 'PROPOSED',
  sim: 'evolution-readiness',
  reviewed_by_owner: false,
  conventions: [
    'Targets: `anchor:<id>` of contracts ER_ANCHORS present on every page the entry lists (layout.ts ER_ANCHORS_BY_MODEL of the page\'s incarnation), or `region:field` (every incarnation has it: packages/sim-host/src/sims/evolution-readiness/regions.ts). The merged adapter has `regions` and `graphRead` (plan 022 ER4), so no entry carries `needs`.',
    'A tour looks at, points at and rings a control (2 s), or looks at and points at a place; it ends `clearPulse`, `goHome`. Hazbot presses nothing.',
  ],
  affordances: affordances.map((a) => ({ ...a, pages: a.pages === 'ALL' ? [...ORDER] : a.pages })),
  pageTours,
  general: [
    { row: 'gen-evo-drafts', question: 'Until you approve this sheet, the affordance tours play only with drafts=1 (the curriculum\'s claims member is proposed); the page tours play with tour=1 alone, as the Lab\'s page tours did while proposed (affordance-tours-lab.md, general row 1).', bestGuess: 'approve' },
    { row: 'gen-evo-stop', question: 'A tour stops at the student\'s first act on the model: the acts are the adapter\'s `studentActs` (contracts ER_STUDENT_ACTS, plan 022 ER3; features/tour.ts `isStudentAct`), so pressing Play, adding seeds or steering stops it.', bestGuess: 'approve' },
  ],
};

writeFileSync('docs/pedagogy/store/authored/affordances-evo.json', JSON.stringify(doc, null, 1) + '\n');
console.log('wrote docs/pedagogy/store/authored/affordances-evo.json');
