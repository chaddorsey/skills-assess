// Plan 012, G14: the affordance tables and the review sheet (scripts/pedagogy-affordances.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { DEFAULT_OUT, SHEET_OUT, SIMS, build, checkAffordances, checkCommitted, deriveClaimAffordances, g3Items, inputsOf, parseStep, run } from './pedagogy-affordances.mjs';
// Plan 016, unit L7: the Lab water model's block.
import { LAB, LAB_OUT, LAB_SHEET_OUT, checkLab, runLab } from './pedagogy-affordances.mjs';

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
    // Plan 012 R1: approved by the owner on 2026-12-04, every row with the owner's answer (responses.json, verbatim).
    assert.equal(file.status, 'APPROVED');
    assert.equal(file.reviewed_by_owner, true);
    assert.equal(file.review.date, '2026-12-04');
    const answers = json('docs/pedagogy/review/answers-2026-12-04-tours/responses.json').answers;
    // Plan 013, amendment to D5 of 2026-12-05: the flood map row was re-answered by the owner on 2026-12-05 (its tour);
    // it is checked against that record, every other row against 2026-12-04's exactly as before.
    const answers1205 = json('docs/pedagogy/review/answers-2026-12-05-tours/responses.json').answers;
    assert.deepEqual(Object.keys(answers1205), ['f-map']);
    const pre = s.short === 'wildfire' ? 'w-' : 'f-';
    const of = (id) => (pre + id === 'f-map' ? answers1205 : answers)[pre + id];
    for (const a of file.affordances) assert.deepEqual(a.owner, { answer: of(a.id).choice, note: of(a.id).note }, `${s.short} ${a.id}`);
    for (const g of file.review.general) assert.deepEqual([g.answer, g.note], [answers[g.row].choice, answers[g.row].note], g.row);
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
  // Plan 012 R1: an APPROVED file needs its review record and an owner answer on every row.
  assert.match(broken((x) => delete x.affordances[3].owner), /wind-speed: APPROVED with no owner answer/);
  assert.match(broken((x) => delete x.review), /APPROVED with no review record/);
  assert.match(broken((x) => (x.reviewed_by_owner = false)), /status APPROVED without reviewed_by_owner/);
  assert.equal(broken((x) => { x.status = 'PROPOSED'; x.reviewed_by_owner = false; delete x.review; for (const a of x.affordances) delete a.owner; }), '');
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

test('the sheet: status APPROVED, one row per affordance with the owner\'s answer, the two notes verbatim, and no tour row without its reason', () => {
  const sheet = readFileSync(SHEET_OUT, 'utf8');
  assert.match(sheet, /\*\*Status: APPROVED\*\* by the owner on 2026-12-04/);
  assert.doesNotMatch(sheet, /\*\*Status: PROPOSED\.\*\*/);
  assert.ok(sheet.includes('- **gen-setup**: '));
  assert.ok(sheet.includes('Owner: approve: "This is correct for now — we\'ll be rethinking this design choice as we proceed and test".'));
  for (const s of SIMS) {
    const file = json(inputsOf(s.short).affordances);
    for (const a of file.affordances) {
      const row = sheet.split('\n').find((l) => l.includes(`| **${a.id}**: ${a.name.replace(/\|/g, '\\|')}`));
      assert.ok(row, `${s.short} ${a.id}`);
      // Plan 013, amendment to D5 of 2026-12-05: the map row carries the owner's 2026-12-05 answer.
      const want = s.short === 'flood' && a.id === 'map' ? '| approve: "Approve the tour. No need for my added review — go with your recommendation on the row." |' : '| approve |';
      assert.ok(row.endsWith(want), `${s.short} ${a.id}: owner column`);
      if (a.tour === null) assert.ok(row.includes('**No tour.**'), `${s.short} ${a.id}`);
    }
  }
});

// ---- Plan 016, unit L7: the Lab water model's tours (affordances-lab.json, PROPOSED) ----------------------------------

test('Lab: two runs write identical bytes, the committed table and sheet are what the generator writes, and wildfire and flood are untouched', () => {
  const d = mkdtempSync(path.join(tmpdir(), 'affordances-lab-'));
  runLab(path.join(d, 'a.ts'), path.join(d, 'a.md'));
  runLab(path.join(d, 'b.ts'), path.join(d, 'b.md'));
  assert.deepEqual(readFileSync(path.join(d, 'a.ts')), readFileSync(path.join(d, 'b.ts')));
  assert.deepEqual(readFileSync(path.join(d, 'a.md')), readFileSync(path.join(d, 'b.md')));
  assert.deepEqual(readFileSync(path.join(d, 'a.ts')), readFileSync(LAB_OUT));
  assert.deepEqual(readFileSync(path.join(d, 'a.md')), readFileSync(LAB_SHEET_OUT));
  assert.deepEqual(SIMS.map((s) => s.sim), ['wildfire-model', 'flooding-model']);
  const table = readFileSync(DEFAULT_OUT, 'utf8');
  assert.doesNotMatch(table, /LAB_/);
});

// Unit M2 (owner's G2 marks, 2026-12-07; was: status 'PROPOSED', reviewed_by_owner false, the sheet "**Status:
// PROPOSED.**" and every row's owner column empty, '|  |'): 4=A, APPROVED, every row "approve (A)", both general rows
// answered.
test('Lab: the authored file passes, is APPROVED, and every G3 item of reveal-lab.json has exactly one affordance', () => {
  const f = inputsOf(LAB.short);
  const file = json(f.affordances);
  const reveal = json(f.reveal);
  assert.deepEqual(checkLab(file, reveal), []);
  assert.deepEqual(new Set(file.affordances.map((a) => a.id)), g3Items(reveal));
  assert.equal(file.status, 'APPROVED');
  assert.equal(file.reviewed_by_owner, true);
  assert.equal(file.review.date, '2026-12-07');
  assert.match(file.review.how, /"4\. Lab tours: 4=A"/);
  assert.deepEqual(file.review.general.map((g) => [g.row, g.answer]), [['gen-lab-drafts', 'approve'], ['gen-lab-stop', 'approve']]);
  const sheet = readFileSync(LAB_SHEET_OUT, 'utf8');
  assert.match(sheet, /\*\*Status: APPROVED\*\* by the owner on 2026-12-07/);
  assert.doesNotMatch(sheet, /\*\*Status: PROPOSED\.\*\*/);
  // One row per tour (3 affordance tours, 2 page tours, the model tab), each with the owner's answer.
  const rows = sheet.split('\n').filter((l) => /^\| \d+ \| \*\*/.test(l));
  assert.equal(rows.length, 6);
  for (const r of rows) assert.ok(r.endsWith('| approve (A) |'), r);
  assert.equal(sheet.split('\n').filter((l) => /^\d\. \*\*gen-lab-.*Owner: approve\.$/.test(l)).length, 2);
});

test('Lab: the checks are not blind', () => {
  const f = inputsOf(LAB.short);
  const reveal = json(f.reveal);
  const base = json(f.affordances);
  const broken = (edit) => {
    const x = clone(base);
    edit(x);
    return checkLab(x, reveal).join('\n');
  };
  assert.match(broken((x) => x.pageTours[1].tour.splice(0, 0, 'pulse follow-droplet')), /page tour a3p2: pulses follow-droplet, which is disabled/);
  assert.match(broken((x) => x.pageTours[1].tour.splice(0, 0, 'lookAt anchor:template-pulldown')), /page tour a3p2: anchor template-pulldown is not on page a3p2/);
  assert.match(broken((x) => x.pageTours[0].tour.splice(0, 0, 'pointAt region:farm:0')), /page tour a2p5: region farm is not on page a2p5/);
  assert.match(broken((x) => x.affordances[0].pages.push('a3p2')), /starting-water-level: anchor template-pulldown is not on page a3p2/);
  assert.match(broken((x) => x.pageTours.pop()), /want one per Lab page/);
  assert.match(broken((x) => (x.pageTours[0].script = 'tour-a3p2')), /script tour-a3p2, want tour-a2p5/);
  assert.match(broken((x) => x.pageTours[0].tour.splice(2, 0, 'say hazbot "Look"')), /is not lookAt, pointAt, pulse/);
  assert.match(broken((x) => x.pageTours[0].tour.pop()), /does not end clearPulse, goHome/);
  assert.match(broken((x) => (x.affordances[1].bestGuess = 'Z')), /rain: the best guess "Z" is not one of its options/);
  assert.match(broken((x) => x.commonTours[0].tour.splice(0, 0, 'moveTo anchor:model-tab:<tab>')), /model-tab: step "moveTo anchor:model-tab:<tab>" is not a wait/);
  // Unit M2 (owner's G2 marks, 2026-12-07; was: the committed file with status set to 'APPROVED' and reviewed_by_owner
  // true, when it was PROPOSED): the file is now APPROVED, so the case removes the review record to stay the same case.
  assert.match(broken((x) => delete x.review), /APPROVED with no review record/);
  assert.match(broken((x) => delete x.pageTours[0].owner), /APPROVED with no owner answer for tour-a2p5/);
  assert.match(broken((x) => delete x.affordances[0].owner), /starting-water-level: APPROVED with no owner answer/);
  assert.match(broken((x) => x.review.general.pop()), /APPROVED with no owner answer for general row gen-lab-stop/);
  assert.match(broken((x) => { x.reviewed_by_owner = false; }), /want PROPOSED and false, or APPROVED and true/);
});

// Plan 023, unit EC9: Evolution Readiness's block (affordances-evo.json, PROPOSED).
import { EVO, EVO_OUT, EVO_SHEET_OUT, checkEvo, checkEvoCommitted, runEvo } from './pedagogy-affordances.mjs';

test('Evolution Readiness: two runs write identical bytes, the committed table and sheet are what the generator writes, and the others are untouched', () => {
  const d = mkdtempSync(path.join(tmpdir(), 'affordances-evo-'));
  runEvo(path.join(d, 'a.ts'), path.join(d, 'a.md'));
  runEvo(path.join(d, 'b.ts'), path.join(d, 'b.md'));
  assert.deepEqual(readFileSync(path.join(d, 'a.ts')), readFileSync(path.join(d, 'b.ts')));
  assert.deepEqual(readFileSync(path.join(d, 'a.md')), readFileSync(path.join(d, 'b.md')));
  assert.equal(readFileSync(path.join(d, 'a.ts'), 'utf8'), readFileSync(EVO_OUT, 'utf8'));
  assert.equal(readFileSync(path.join(d, 'a.md'), 'utf8'), readFileSync(EVO_SHEET_OUT, 'utf8'));
  assert.deepEqual(checkEvoCommitted(), []);
  assert.deepEqual(checkCommitted(), []);
  assert.ok(!SIMS.some((s) => s.sim === EVO.sim));
});

test('Evolution Readiness: the authored file passes, is PROPOSED and not reviewed; every G3 item has one affordance; one page tour per curriculum page ending goHome', () => {
  const file = json('docs/pedagogy/store/authored/affordances-evo.json');
  const reveal = json('docs/pedagogy/store/authored/reveal-evo.json');
  assert.deepEqual(checkEvo(file, reveal), []);
  assert.equal(file.status, 'PROPOSED');
  assert.equal(file.reviewed_by_owner, false);
  assert.deepEqual(new Set(file.affordances.map((a) => a.id)), g3Items(reveal));
  assert.equal(file.pageTours.length, 21);
  for (const t of file.pageTours) assert.deepEqual(t.tour.slice(-2), ['clearPulse', 'goHome']);
  for (const a of file.affordances) assert.ok(Array.isArray(a.tour) ? a.tour.at(-1) === 'goHome' : typeof a.noTour === 'string', a.id);
  assert.ok(file.affordances.every((a) => !('needs' in a)));
});

test('Evolution Readiness: the checks are not blind', () => {
  const file = json('docs/pedagogy/store/authored/affordances-evo.json');
  const reveal = json('docs/pedagogy/store/authored/reveal-evo.json');
  const broken = (f) => {
    const x = clone(file);
    f(x);
    return checkEvo(x, reveal).join('\n');
  };
  assert.match(broken((x) => x.affordances.find((a) => a.id === 'rain').pages.push('a1p3')), /water-level-select is not drawn on a1p3/);
  assert.match(broken((x) => x.affordances.find((a) => a.id === 'dam').tour.splice(0, 0, 'lookAt anchor:no-such-anchor')), /no-such-anchor is not in ER_ANCHORS/);
  assert.match(broken((x) => x.pageTours[0].tour.splice(0, 0, 'lookAt region:flowerbox-1:0')), /region flowerbox-1 is not on every incarnation/);
  assert.match(broken((x) => x.pageTours.pop()), /want one per curriculum page/);
  assert.match(broken((x) => (x.pageTours[0].script = 'tour-a1p4')), /script tour-a1p4, want tour-a1p3/);
  assert.match(broken((x) => x.pageTours[0].tour.pop()), /does not end clearPulse, goHome/);
  assert.match(broken((x) => (x.affordances[0].needs = '022 ER4')), /field: needs "022 ER4"; the merged adapter has regions and graphRead/);
  assert.match(broken((x) => (x.affordances[0].bestGuess = 'Z')), /field: the best guess "Z" is not one of its options/);
  assert.match(broken((x) => { x.reviewed_by_owner = true; }), /want PROPOSED and false, or APPROVED and true/);
});
