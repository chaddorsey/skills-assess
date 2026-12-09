#!/usr/bin/env node
// P4 (plan 2026-12-01-006): write docs/pedagogy/store/surface.json from the code.
//   node scripts/pedagogy-surface.mjs          write
//   node scripts/pedagogy-surface.mjs --check  exit 1 if the file would change
// Every list is read from a named TypeScript file or fixture (see `src` on each
// field); nothing is typed in by hand except the reasons, which cite the code.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { ROOT, STORE, MODULES } from './pedagogy/lib.mjs';
import { SRC, read, constBody, arrayStrings, objectKeys } from './pedagogy/ts-tables.mjs';

const keysWithSpreads = (text, name) => {
  const body = constBody(text, name);
  const spreads = [...(body || '').matchAll(/\.\.\.([A-Z_]+)/g)].map((m) => m[1]);
  return [...objectKeys(body), ...spreads.flatMap((s) => objectKeys(constBody(text, s)))];
};
const VOCAB = {
  'wildfire-model': { anchors: ['ANY_ANCHOR_IDS', 'array'], gate: 'ANCHOR_IDS', regions: 'REGION_NAMES', series: 'GRAPH_SERIES', predicates: 'PREDICATE_NAMES', pages: null },
  'flooding-model': { anchors: ['FLOOD_ANCHORS', 'object'], gate: null, regions: 'FLOOD_REGION_NAMES', series: 'FLOOD_GRAPH_SERIES', predicates: null, pages: 'FLOOD_PAGE_IDS' },
  'connected-bio-spaces': { anchors: ['CBIO_ANCHORS', 'object'], gate: null, regions: 'CBIO_REGION_NAMES', series: 'CBIO_GRAPH_SERIES', predicates: null, pages: 'CBIO_PAGE_IDS' },
};
const ADAPTER = { 'wildfire-model': 'wildfireAdapter', 'flooding-model': 'floodAdapter', 'connected-bio-spaces': 'cbioAdapter' };
const CAPS = ['graphControl', 'regions', 'highlight', 'predicates', 'camera', 'graphRead'];
const EVENT_SOURCES = {
  'wildfire-model': ['fixtures/wildfire-model/log-stream-rung1.jsonl', 'fixtures/wildfire-model/evidence-two-runs.jsonl'],
  'flooding-model': readdirSync(path.join(ROOT, 'fixtures/flooding-model')).filter((f) => f.endsWith('.jsonl')).sort().map((f) => `fixtures/flooding-model/${f}`),
  'connected-bio-spaces': ['patches/connected-bio-spaces/0002-log-student-actions.patch'],
};

function adapterMembers(m) {
  const t = read(SRC.adapters[m]);
  let keys = keysWithSpreads(t, ADAPTER[m]);
  const body = constBody(t, ADAPTER[m]) || '';
  if (body.includes('...floodSurface')) keys = keys.concat(objectKeys(constBody(read(SRC.floodLayout), 'floodSurface')));
  if (/runLifecycle/.test(body)) keys.push('runLifecycle');
  if (/runData/.test(body)) keys.push('runData');
  return [...new Set(keys)];
}

function events(m) {
  const out = new Map();
  for (const f of EVENT_SOURCES[m]) {
    const text = readFileSync(path.join(ROOT, f), 'utf8');
    if (f.endsWith('.patch')) {
      const block = text.slice(text.indexOf('const loggedActions'), text.indexOf('};', text.indexOf('const loggedActions')));
      for (const [, store, list] of block.matchAll(/(\w+): \[([^\]]*)\]/g)) for (const [, a] of list.matchAll(/"([^"]+)"/g)) out.set(`${store}.${a}`, f);
    } else {
      for (const [, n] of text.matchAll(/"name":"([A-Za-z.]+)"/g)) if (!out.has(n)) out.set(n, f);
    }
  }
  return [...out].map(([name, source]) => ({ name, source })).sort((a, b) => (a.name < b.name ? -1 : 1));
}

export function build() {
  const actionsTs = read(SRC.actions), engineTs = read(SRC.engine), appTs = read(SRC.appActions);
  const actionTypes = arrayStrings(constBody(actionsTs, 'ACTION_TYPES'));
  const specs = constBody(actionsTs, 'ACTION_SPECS');
  const tierOf = (a) => (new RegExp(`\\b${a}: \\{ tier: "(\\w+)"`).exec(specs) || [])[1] ?? null;
  const capNeeds = constBody(appTs, 'CAPABILITY_NEEDS');
  const needsOf = (a) => { const m = new RegExp(`\\b${a}: \\[([^\\]]*)\\]`).exec(capNeeds); return m ? arrayStrings(m[1]) : []; };
  const operateOff = /operate: false/.test(constBody(actionsTs, 'DEFAULT_PERMISSIONS'));
  const sims = {};
  for (const m of MODULES) {
    const t = read(SRC.sims[m]); const v = VOCAB[m];
    const anchors = v.anchors[1] === 'array'
      ? [...arrayStrings(constBody(t, 'ANCHOR_IDS')), ...arrayStrings(constBody(t, 'EXTRA_ANCHOR_IDS'))]
      : keysWithSpreads(t, v.anchors[0]);
    const gate = v.gate ? arrayStrings(constBody(t, v.gate)) : [];
    const regions = arrayStrings(constBody(t, v.regions)), series = arrayStrings(constBody(t, v.series));
    const predicates = v.predicates ? arrayStrings(constBody(t, v.predicates)) : [];
    const members = adapterMembers(m);
    const caps = Object.fromEntries(CAPS.map((c) => [c, members.includes(c)]));
    const cameraReadOnly = m === 'flooding-model' && /readOnly: true/.test(read('packages/sim-host/src/sims/flooding-model/camera.ts').toString());
    const actions = {};
    for (const a of actionTypes) {
      const tier = tierOf(a);
      const missing = needsOf(a).filter((c) => !caps[c]);
      let works = true, reason = null;
      if (tier === 'operate' && operateOff) { works = false; reason = 'operate tier is off for every source (DEFAULT_PERMISSIONS, owner decision 4)'; }
      else if (missing.length) { works = false; reason = `refused: no ${missing.join(' and no ')} capability (CAPABILITY_NEEDS)`; }
      else if (['view', 'restoreView'].includes(a) && cameraReadOnly) { works = false; reason = 'refused: read-only camera (amendment 94(d))'; }
      else if (['cover', 'uncover', 'hold'].includes(a) && gate.length === 0) { works = false; reason = 'no anchor may be gated: the vocabulary has no gateAnchors'; }
      else if (a === 'highlightGraph' && series.length === 0) { works = false; reason = 'no graph series'; }
      // Plan 020, unit FR2: a caption is drawn by a page tour itself (features/tour-captions.ts, tour=1), never realised
      // through the dispatcher (realisers/index.ts refuses it), on every simulation.
      else if (a === 'caption') { works = false; reason = 'refused by the dispatcher: a caption is drawn only by a page tour (features/tour-captions.ts, tour=1)'; }
      actions[a] = { tier, works, ...(reason ? { reason } : {}) };
    }
    sims[m] = {
      src: { vocabulary: SRC.sims[m], adapter: SRC.adapters[m] },
      pages: m === 'wildfire-model' ? JSON.parse(read('apps/activity/src/rungs/rungs.json')).map((r) => r.id) : arrayStrings(constBody(t, v.pages)),
      pages_src: m === 'wildfire-model' ? 'apps/activity/src/rungs/rungs.json' : SRC.sims[m],
      anchors, gate_anchors: gate, regions, graph_series: series, predicates,
      capabilities: { ...caps, camera_read_only: cameraReadOnly, runLifecycle: members.includes('runLifecycle'), runData: members.includes('runData'), engine: members.includes('engine') },
      engine_targets: members.includes('engine') ? arrayStrings(constBody(engineTs, 'ENGINE_TARGET_IDS')) : [],
      derived_facts: members.includes('engine') ? arrayStrings(constBody(read('apps/activity/src/engine/external/snapshot-schema.ts'), 'FACTS_KEYS')) : [],
      recorded_events: events(m),
      actions,
    };
  }
  return {
    _about: 'Plan 006, P4: per simulation, every interface target and action that exists in the code at this commit. Generated by scripts/pedagogy-surface.mjs; do not edit. A scaffold may name only these ids, or mark what it names `needs`.',
    target_kinds: arrayStrings(constBody(actionsTs, 'TARGET_KINDS')),
    surface_ids: arrayStrings(constBody(actionsTs, 'SURFACE_IDS')),
    ladder_rungs: [...constBody(engineTs, 'LADDER_RUNGS').matchAll(/rung: (\d+), name: "(\w+)", records: "([\w-]+)"/g)].map((x) => ({ rung: +x[1], name: x[2], records: x[3] })),
    intents: arrayStrings(constBody(engineTs, 'INTENT_NAMES')),
    inquiry_types: arrayStrings(constBody(engineTs, 'INQUIRY_TYPES')),
    sims,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const text = JSON.stringify(build(), null, 1) + '\n';
  const p = path.join(STORE, 'surface.json');
  if (process.argv.includes('--check')) { if (!existsSync(p) || readFileSync(p, 'utf8') !== text) { console.error('surface.json would change'); process.exit(1); } }
  else { writeFileSync(p, text); console.log('wrote', p); }
}
