// Plan 012, G14: the affordance tables and the review sheet (scripts/pedagogy-affordances.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { DEFAULT_OUT, SHEET_OUT, SIMS, build, checkAffordances, checkCommitted, deriveClaimAffordances, g3Items, inputsOf, parseStep, run } from './pedagogy-affordances.mjs';

const json = (f) => JSON.parse(readFileSync(path.join(ROOT, f), 'utf8'));
const clone = (x) => JSON.parse(JSON.stringify(x));

test('two runs write identical bytes, and the committed table and sheet are what the generator writes now', () => {
  const d = mkdtempSync(path.join(tmpdir(), 'affordances-'));
  run(path.join(d, 'a.ts'), path.join(d, 'a.md'));
  run(path.join(d, 'b.ts'), path.join(d, 'b.md'));
  assert.deepEqual(readFileSync(path.join(d, 'a.ts')), readFileSync(path.join(d, 'b.ts')));
  assert.deepEqual(readFileSync(path.join(d, 'a.md')), readFileSync(path.join(d, 'b.md')));
  assert.deepEqual(readFileSync(path.join(d, 'a.ts')), readFileSync(DEFAULT_OUT));
  assert.deepEqual(readFileSync(path.join(d, 'a.md')), readFileSync(SHEET_OUT));
  assert.deepEqual(checkCommitted(), []);
});

test('the authored files pass; every G3 item has exactly one affordance', () => {
  for (const s of SIMS) {
    const f = inputsOf(s.short);
    const file = json(f.affordances);
    const reveal = json(f.reveal);
    assert.deepEqual(checkAffordances(s.sim, file, reveal), []);
    assert.deepEqual(new Set(file.affordances.map((a) => a.id)), g3Items(reveal));
    assert.equal(file.status, 'PROPOSED');
    assert.equal(file.reviewed_by_owner, false);
  }
});

test('the checks are not blind', () => {
  const s = SIMS[0];
  const f = inputsOf(s.short);
  const reveal = json(f.reveal);
  const base = json(f.affordances);
  const broken = (edit) => {
    const x = clone(base);
    edit(x);
    return checkAffordances(s.sim, x, reveal).join('\n');
  };
  assert.match(broken((x) => x.affordances.pop()), /G3 item town-markers has no affordance entry/);
  assert.match(broken((x) => x.affordances[8].tour.splice(2, 0, 'say hazbot "Look"')), /graph: tour step "say hazbot \\"Look\\"" is not lookAt/);
  assert.match(broken((x) => x.affordances[8].tour.splice(2, 0, 'moveTo anchor:right-panel-tab')), /is not lookAt, pointAt, pulse/);
  assert.match(broken((x) => x.affordances[8].tour.splice(2, 0, 'pointAt anchor:start-button')), /points outside the entry's targets/);
  assert.match(broken((x) => x.affordances[8].tour.pop()), /does not end clearPulse, goHome/);
  assert.match(broken((x) => (x.affordances[10].noTour = null)), /burn-index: needs exactly one of a tour and a stated reason/);
  assert.match(broken((x) => x.affordances[0].pages.push('a9p9')), /page a9p9 is not a page of wildfire-model/);
  assert.match(broken((x) => (x.affordances[0].use = { kind: 'flood-consulted', consulted: 'graph-tab', which: null })), /flood-consulted use needs/);
  assert.match(broken((x) => x.affordances.push({ ...clone(x.affordances[0]), id: 'oxygen' })), /oxygen: is not an item any G3 reveal condition names/);
});

test('parseStep reads only the tour vocabulary', () => {
  assert.deepEqual(parseStep('lookAt region:zone:1'), { verb: 'lookAt', target: 'region:zone' });
  assert.deepEqual(parseStep('pulse spark-button'), { verb: 'pulse', target: 'anchor:spark-button' });
  assert.deepEqual(parseStep('wait 1500ms'), { verb: 'wait', target: null });
  for (const bad of ['wait for sim.runEnded', 'hold anchor:start-button until sim.runStarted', 'cover start-button', 'say hazbot "x"', 'stepTo anchor:spark-button']) assert.equal(parseStep(bad), null, bad);
});

test('the derived claim -> affordances table: vary, hold with a value (never "not used" or "same"), read; counterparts; cannot-show', () => {
  const reveal = {
    entries: [
      { id: 'A', vary: [{ setting: 'x' }], hold: [{ setting: 'y', same: true }, { tool: 't', values: ['not used'] }, { setting: 'z', values: ['high'] }], read: [{ display: 'd' }] },
      { id: 'B', seeCounterpart: 'A' },
      { id: 'C', cannotShow: { reason: 'r' } },
    ],
  };
  assert.deepEqual(deriveClaimAffordances(reveal, ['d', 'z', 'x', 'y', 't']), [
    { claim: 'A', from: null, needs: [{ affordance: 'd', via: ['read'] }, { affordance: 'z', via: ['hold'] }, { affordance: 'x', via: ['vary'] }] },
    { claim: 'B', from: 'A', needs: [{ affordance: 'd', via: ['read'] }, { affordance: 'z', via: ['hold'] }, { affordance: 'x', via: ['vary'] }] },
    { claim: 'C', from: null, needs: [] },
  ]);
  const [w, f] = build();
  assert.equal(w.claims.length, json(inputsOf('wildfire').reveal).entries.length);
  assert.equal(f.claims.length, json(inputsOf('flood').reveal).entries.length);
});

test('the sheet: status PROPOSED, one row per affordance with an empty owner column, and no tour row without its reason', () => {
  const sheet = readFileSync(SHEET_OUT, 'utf8');
  assert.match(sheet, /\*\*Status: PROPOSED\.\*\*/);
  for (const s of SIMS) {
    const file = json(inputsOf(s.short).affordances);
    for (const a of file.affordances) {
      const row = sheet.split('\n').find((l) => l.includes(`| **${a.id}**: ${a.name.replace(/\|/g, '\\|')}`));
      assert.ok(row, `${s.short} ${a.id}`);
      assert.ok(row.endsWith('| |'), `${s.short} ${a.id}: owner column empty`);
      if (a.tour === null) assert.ok(row.includes('**No tour.**'), `${s.short} ${a.id}`);
    }
  }
});
