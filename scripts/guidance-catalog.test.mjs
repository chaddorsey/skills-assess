// Plan 033, unit G0: the guidance catalog's check and compile (scripts/guidance-catalog.mjs). The real authoring data
// passes; each of the five named mutations makes the script exit non-zero; two compiles give identical bytes; the
// counts the goal fixes (four enabled rules, six disabled, seven shapes, no deliverable probe) hold.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { DATA_DIR, OUT_FILE, ROOT, check, compile, load } from './guidance-catalog.mjs';

const SCRIPT = path.join(ROOT, 'scripts/guidance-catalog.mjs');
const run = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });

// A copy of the authoring data with one file changed by `mutate`, checked by the real script. Returns its exit and stderr.
function mutated(file, mutate) {
  const dir = mkdtempSync(path.join(tmpdir(), 'guidance-catalog-'));
  try {
    cpSync(DATA_DIR, dir, { recursive: true });
    const p = path.join(dir, `${file}.json`);
    const data = JSON.parse(readFileSync(p, 'utf8'));
    mutate(data);
    writeFileSync(p, JSON.stringify(data, null, 2));
    const r = run('--dir', dir, '--out', path.join(dir, 'catalog.ts'));
    return { status: r.status, stderr: r.stderr, wrote: existsSync(path.join(dir, 'catalog.ts')) };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('the authoring data passes, and --check exits 0 against the committed catalog.ts', () => {
  assert.deepEqual(check(load()), []);
  const r = run('--check');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /OK\.$/m);
});

test('an unmutated copy passes (so a failure below is the mutation, not the copy)', () => {
  const r = mutated('shapes', () => {});
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.wrote, true);
});

test('mutation 1: a dangling reference exits non-zero and writes nothing', () => {
  const r = mutated('bindings', (d) => { d.bindings[0].shape = 'no-such-shape'; });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /dangling reference to shape "no-such-shape"/);
  assert.equal(r.wrote, false);
  const m = mutated('bindings', (d) => { d.rules[2].moves.push('no-such-move'); });
  assert.notEqual(m.status, 0);
  assert.match(m.stderr, /dangling reference to move "no-such-move"/);
  const n = mutated('moves', (d) => { d.moves[1].realizations[0].native = 'ladder:no-such-target'; });
  assert.notEqual(n.status, 0);
  assert.match(n.stderr, /dangling reference to native move/);
  const p = mutated('producers', (d) => { d.producers[0].file = 'apps/activity/src/features/no-such-file.ts'; });
  assert.notEqual(p.status, 0);
  assert.match(p.stderr, /dangling reference to file/);
});

test('mutation 2: a duplicate id exits non-zero', () => {
  const r = mutated('shapes', (d) => { d.shapes[1].id = d.shapes[0].id; });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /duplicate shape id/);
  const m = mutated('moves', (d) => { d.moves[2].id = d.moves[1].id; });
  assert.notEqual(m.status, 0);
  assert.match(m.stderr, /duplicate move id/);
});

test('mutation 3: an unknown schema version exits non-zero', () => {
  const r = mutated('bindings', (d) => { d.schema = 'guidance.bindings.v2'; });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /unknown schema version "guidance\.bindings\.v2"/);
});

test('mutation 4: contradictory predicates exit non-zero', () => {
  const r = mutated('bindings', (d) => { const rule = d.rules.find((x) => x.id === 'inspect'); rule.waitWhen.push(rule.requires[0]); });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /rule inspect: contradictory predicates/);
});

test('mutation 5: a binding with no negative case exits non-zero', () => {
  const r = mutated('bindings', (d) => { d.bindings[0].cases = d.bindings[0].cases.filter((c) => c.kind !== 'negative'); });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /has no negative case/);
});

test('also refused: a wordless move with a dialogue code, a probe on the allowlist without review, an enabled rule with no binding', () => {
  assert.match(mutated('moves', (d) => { d.moves[1].realizations[0].nto = 'GIVING_HINT'; }).stderr, /a gesture has none/);
  assert.match(mutated('probes', (d) => { d.deliverable.push({ id: 'P-1', binding: 'B-W-inspect-a2p3' }); }).stderr, /without a review/);
  assert.match(mutated('bindings', (d) => { d.rules.find((x) => x.id === 'plan').enabled = true; }).stderr, /rule plan: enabled with no task binding/);
});

test('two compiles give identical bytes, equal to the committed file', () => {
  const a = compile(load());
  const b = compile(load());
  assert.equal(a, b);
  assert.equal(readFileSync(OUT_FILE, 'utf8'), a);
});

test('exactly four rules are enabled: inspect and isolate on Wildfire, cite and synthesize on Flood; the other six are specifications', () => {
  const d = load();
  const rules = d.bindings.rules;
  assert.deepEqual(rules.map((r) => r.id), ['plan', 'predict', 'isolate', 'inspect', 'cite', 'connect', 'synthesize', 'reconsider', 'replicate', 'baseline']);
  assert.deepEqual(rules.filter((r) => r.enabled).map((r) => r.id).sort(), ['cite', 'inspect', 'isolate', 'synthesize']);
  assert.equal(rules.filter((r) => !r.enabled).length, 6);
  const simsOf = (rule) => [...new Set(d.bindings.bindings.filter((b) => b.rule === rule).map((b) => b.sim))];
  assert.deepEqual(simsOf('inspect'), ['wildfire-model']);
  assert.deepEqual(simsOf('isolate'), ['wildfire-model']);
  assert.deepEqual(simsOf('cite'), ['flooding-model']);
  assert.deepEqual(simsOf('synthesize'), ['flooding-model']);
});

test("the seven shapes of the plan's initial catalog are present, and every binding has a positive, negative, unknown and silence case", () => {
  const d = load();
  assert.deepEqual(d.shapes.shapes.map((s) => s.id), [
    'choosing-an-investigation', 'competing-explanations', 'overlooking-available-evidence', 'linking-observation-to-inference',
    'reconciling-representations', 'calibrating-uncertainty', 'evaluating-a-design',
  ]);
  for (const b of d.bindings.bindings) for (const kind of ['positive', 'negative', 'unknown', 'silence']) assert.ok(b.cases.some((c) => c.kind === kind), `${b.id} ${kind}`);
});

test('no probe of the 147 is deliverable', () => {
  const d = load();
  assert.equal(d.probes.libraryTotal, 147);
  assert.deepEqual(d.probes.deliverable, []);
});

test('every producer names a file that exists and a symbol in it; each says how it is delivered and how it is cancelled', () => {
  const d = load();
  assert.ok(d.producers.producers.length >= 15, 'the inventory is not a stub');
  for (const p of d.producers.producers) {
    const file = path.join(ROOT, p.file);
    assert.ok(existsSync(file), `${p.id}: ${p.file}`);
    assert.ok(readFileSync(file, 'utf8').includes(p.symbol), `${p.id}: ${p.symbol}`);
    assert.ok(['dispatcher', 'direct-dom'].includes(p.delivery), p.id);
    assert.equal(typeof p.cancel, 'string', p.id);
    assert.equal(typeof p.trigger, 'string', p.id);
  }
});

// Plan 033, the NTO taxonomy as checked data (docs/completion/033-NTO.md): the 28 codes and the crosswalk from
// Concord's 14 headings are in the catalog; a move's or a question's intended code must be one the crosswalk allows.
test('NTO: the catalog holds the 28 codes, the 14 headings with their fits, and the responder mapping; every draft question has a proposed code', () => {
  const d = load();
  assert.equal(d.nto.codes.length, 28);
  assert.equal(d.nto.headings.length, 14);
  const fits = d.nto.headings.flatMap((h) => h.links.map((l) => l.fit));
  assert.deepEqual([fits.filter((f) => f === 'Close').length, fits.filter((f) => f === 'Conditional').length, fits.filter((f) => f === 'Proposed').length], [2, 15, 7]);
  assert.deepEqual(d.nto.responder.map((r) => [r.move, r.code]), [['ask-for-run', 'PROMPTING_NEXT_STEP'], ['ask-which', 'PROMPTING_NEXT_STEP'], ['not-yet', 'FEEDBACK_NEUTRAL'], ['reconsider', 'FEEDBACK_NEUTRAL'], ['concede', null], ['close', null]]);
  for (const q of d.probes.drafts) {
    assert.ok(d.nto.codes.some((c) => c.id === q.nto), q.id);
    assert.equal(q.ntoReview, 'proposed', q.id);
  }
  assert.equal(JSON.stringify(d.nto).includes('What question are you trying to answer'), false, 'the illustrative wordings are not imported');
});

test('NTO: refused: an unknown code, a code the crosswalk does not allow for that move or heading, a missing code in the taxonomy', () => {
  assert.match(mutated('moves', (d) => { d.moves.find((m) => m.id === 'identify-extra-difference').realizations[1].nto = 'MAKING_IT_UP'; }).stderr, /unknown NTO code/);
  // `policy:row-3` sits under "prompt comparison" and "prompt control of variables"; PRAISING_OUTCOME is under neither.
  assert.match(mutated('moves', (d) => { d.moves.find((m) => m.id === 'identify-extra-difference').realizations[1].nto = 'PRAISING_OUTCOME'; }).stderr, /contradicts the crosswalk for policy:row-3/);
  assert.match(mutated('probes', (d) => { d.drafts[0].nto = 'GIVING_ANSWER'; }).stderr, /contradicts the crosswalk for the heading/);
  assert.match(mutated('probes', (d) => { d.drafts[0].heading = 'no such heading'; }).stderr, /dangling reference to heading/);
  assert.match(mutated('nto', (d) => { d.codes.pop(); }).stderr, /28 codes/);
  assert.match(mutated('nto', (d) => { d.headings[1].links[0].fit = 'Certain'; }).stderr, /unknown fit/);
});
