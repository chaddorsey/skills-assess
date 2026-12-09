// Plan 020, unit CQ1: flood's central questions, their generator and its checks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { AUTHORED, TS_OUT, build, checkCommitted, checkQuestions, renderTs } from './pedagogy-questions.mjs';

const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const doc = () => JSON.parse(read(AUTHORED));

test('CQ1: the authored questions pass their checks, are APPROVED, and the committed output is current', () => {
  assert.deepEqual(checkQuestions(doc()), []);
  assert.equal(doc().status, 'APPROVED');
  assert.deepEqual(checkCommitted(), []);
  assert.equal(read(TS_OUT), renderTs(doc()));
  assert.equal(build().ts, read(TS_OUT));
});

test('CQ1: two runs give identical bytes', () => {
  assert.equal(build().ts, build().ts);
});

test('CQ1: five questions, one per activity, in the approved words; every flood page in one activity; open in none', () => {
  const d = doc();
  assert.deepEqual(d.questions.map((q) => [q.id, q.activity, q.text]), [
    ['CQ-F-a1', 'a1', 'Why do some places along a river flood while others stay dry?'],
    ['CQ-F-a2', 'a2', 'What causes floods to be different sizes?'],
    ['CQ-F-a3', 'a3', 'What makes floods change as a town grows into a city?'],
    ['CQ-F-a4', 'a4', 'What harm can floods do, and how can people reduce it?'],
    ['CQ-F-a5', 'a5', "How might flood risk for Silver City's people change in the next 100 years?"],
  ]);
  assert.deepEqual(d.questions.flatMap((q) => q.pages).sort(), ['a1p7', 'a2p1', 'a2p6', 'a3p4', 'a4p5', 'a4p7', 'a5p2', 'a5p4', 'a5p5']);
  assert.deepEqual(d.open.pages, ['open']);
});

test('CQ1: the check refuses changed words, a second question for an activity, a page in two activities or none, a draft row, an open page that is an activity page', () => {
  const mut = (fn, re) => {
    const x = doc();
    fn(x);
    const errs = checkQuestions(x);
    assert.ok(errs.some((m) => re.test(m)), `${re} not in ${JSON.stringify(errs)}`);
  };
  mut((x) => { x.questions[1].text = 'What makes floods bigger?'; }, /approved table does not hold "What makes floods bigger\?"/);
  mut((x) => { x.questions[1].activity = 'a1'; x.questions[1].id = 'CQ-F-a1'; }, /a second question/);
  mut((x) => { x.questions[0].pages.push('a2p1'); }, /page "a2p1" is not a page of activity a1/);
  mut((x) => { x.questions[1].pages = ['a2p1']; }, /curriculum page a2p6 is in no activity/);
  mut((x) => { x.questions[2].status = 'draft'; }, /is not approved/);
  mut((x) => { delete x.questions[2].approvedBy; }, /no approvedBy/);
  mut((x) => { x.open.pages = ['a1p7']; }, /open page a1p7 is also an activity page/);
  mut((x) => { x.status = 'PROPOSED'; }, /not APPROVED/);
});
