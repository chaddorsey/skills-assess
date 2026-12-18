// Plan 033, unit N1 (docs/completion/033-N1.md): the provisional coder, with a FAKE model (no network).
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';
import { INSTRUCTIONS, MAX_CALLS, MAX_INPUT_TOKENS, MAX_OUTPUT_TOKENS, MODEL, ORIGIN, ROOT, RUBRIC, SOURCE, checkedReading, estimatedInputTokens, interpretationRow, items, requestBody, run, table, taxonomy } from './guidance-code-acts.mjs';

const codes = taxonomy();
const good = (...ids) => ({ status: 200, requestId: 'req_fake', inputTokens: 700, outputTokens: 40, content: JSON.stringify({ clauses: ids.map((code, i) => ({ clause: `clause ${i + 1}`, code })) }) });

test('the items: our four draft questions with their intended acts, then the four transcribed replies with none', () => {
  const list = items();
  assert.deepEqual(list.map((i) => [i.id, i.kind, i.intended]), [
    ['q-w-a2p3-difference', 'our-question', 'PROMPTING_NEXT_STEP'],
    ['q-w-a2p3-moisture', 'our-question', 'PROMPTING_SELF_EXPLANATION'],
    ['q-f-a2p1-together', 'our-question', 'PROMPTING_SELF_EXPLANATION'],
    ['q-f-a2p1-combinations', 'our-question', 'PROMPTING_NEXT_STEP'],
    ['learn-reply-turn-1', 'tutor-reply', null],
    ['learn-reply-turn-2', 'tutor-reply', null],
    ['learn-reply-turn-3', 'tutor-reply', null],
    ['learn-reply-turn-4', 'tutor-reply', null],
  ]);
  assert.match(list[4].text, /^Each part holds/);
  assert.match(list[5].text, /What to practice/);
  // A synthetic learner's answer is never an item: only what a tutor said.
  assert.ok(list.every((i) => !/Zone 2 had medium drought and it burned a lot more/.test(i.text) || i.kind === 'tutor-reply'));
});

test('the request: one origin, the pinned model, the 28 codes with their meanings, a strict schema whose code is a catalog code', () => {
  assert.equal(ORIGIN, 'https://api.openai.com');
  assert.equal(codes.length, 28);
  const body = requestBody(items()[0], codes);
  assert.equal(body.model, MODEL);
  assert.equal(body.store, false);
  assert.equal(body.max_completion_tokens, MAX_OUTPUT_TOKENS);
  assert.deepEqual(body.response_format.json_schema.schema.properties.clauses.items.properties.code.enum, codes.map((c) => c.id));
  assert.equal(body.response_format.json_schema.strict, true);
  for (const c of codes) assert.ok(INSTRUCTIONS(codes).includes(`- ${c.id}: ${c.meaning}`), c.id);
  assert.deepEqual(JSON.parse(body.messages[1].content), { utterance: items()[0].text });
  // The intended act is never sent: the reader does not know what we meant.
  assert.equal(JSON.stringify(body.messages[1]).includes('PROMPTING_NEXT_STEP'), false);
  for (const i of items()) assert.ok(estimatedInputTokens(requestBody(i, codes)) < MAX_INPUT_TOKENS, i.id);
});

test('a reading with an unknown code is rejected; so is an empty one, prose, and a clause with no code', () => {
  assert.deepEqual(checkedReading(JSON.stringify({ clauses: [{ clause: 'a', code: 'PROMPTING_NEXT_STEP' }] }), codes), [{ clause: 'a', code: 'PROMPTING_NEXT_STEP' }]);
  assert.equal(checkedReading(JSON.stringify({ clauses: [{ clause: 'a', code: 'PROMPTING_NEXT_STEP' }, { clause: 'b', code: 'MAKING_IT_UP' }] }), codes), null);
  assert.equal(checkedReading(JSON.stringify({ clauses: [{ clause: 'a', code: 'prompting_next_step' }] }), codes), null);
  assert.equal(checkedReading(JSON.stringify({ clauses: [] }), codes), null);
  assert.equal(checkedReading('The tutor asks a question.', codes), null);
  assert.equal(checkedReading(JSON.stringify({ clauses: [{ clause: 'a' }] }), codes), null);
  assert.equal(checkedReading(JSON.stringify({ codes: ['PROMPTING_NEXT_STEP'] }), codes), null);
  assert.equal(checkedReading(null, codes), null);
});

test('a run with a fake model: two separate calls per item; each row names its episode and reader; status is always provisional', async () => {
  const seen = [];
  const data = await run({ call: async (body) => { seen.push(body); return good('PROMPTING_NEXT_STEP'); } });
  assert.equal(seen.length, 16);
  assert.equal(data.calls.length, 16);
  assert.equal(data.rows.length, 16);
  assert.deepEqual(data.calls.map((c) => [c.item, c.reading]).slice(0, 4), [['q-w-a2p3-difference', 1], ['q-w-a2p3-difference', 2], ['q-w-a2p3-moisture', 1], ['q-w-a2p3-moisture', 2]]);
  for (const row of data.rows) {
    assert.match(row.episodeId, /^n1-(q-|learn-reply-turn-)/);
    assert.equal(row.payload.source, SOURCE);
    assert.equal(row.payload.rubric, RUBRIC);
    assert.equal(row.payload.status, 'provisional');
    assert.equal(row.payload.type, 'interpretation');
    assert.ok(row.payload.codes.length > 0);
    assert.match(row.eventId, new RegExp(`^${row.episodeId}\\.i-${SOURCE}-r[12]$`));
  }
  assert.match(SOURCE, /^model-[a-z0-9-]{1,40}$/);
  assert.equal(new Set(data.rows.map((r) => r.eventId)).size, 16);
  assert.equal(data.stopped, null);
  // Whatever the model says, no other status can be written.
  assert.equal(interpretationRow(items()[0], 1, [{ clause: 'x', code: 'PROMPTING_NEXT_STEP' }]).payload.status, 'provisional');
  assert.equal(JSON.stringify(data).includes('human-'), false);
});

test('a rejected or failed reading writes no row and is still counted; the call cap and a reported token overrun stop the run', async () => {
  let n = 0;
  const mixed = await run({ call: async () => { n++; return n === 1 ? good('MAKING_IT_UP') : n === 2 ? { status: 429, requestId: 'req_x' } : n === 3 ? Promise.reject(new Error('network')) : good('PROMPTING_NEXT_STEP', 'FEEDBACK_NEUTRAL'); } });
  assert.deepEqual(mixed.calls.slice(0, 4).map((c) => c.outcome), ['rejected', 'failed', 'failed', 'accepted']);
  assert.equal(mixed.calls.length, 16);
  assert.equal(mixed.rows.length, 13);
  assert.equal(mixed.rows.some((r) => r.payload.codes.includes('MAKING_IT_UP')), false);
  const capped = await run({ call: async () => good('PROMPTING_NEXT_STEP'), maxCalls: 5 });
  assert.equal(capped.calls.length, 5);
  assert.equal(capped.stopped, 'call-cap');
  let m = 0;
  const over = await run({ call: async () => { m++; return m === 3 ? { ...good('PROMPTING_NEXT_STEP'), inputTokens: 4001 } : good('PROMPTING_NEXT_STEP'); } });
  assert.equal(over.calls.length, 3);
  assert.equal(over.stopped, 'token-limit-reported');
  assert.equal(over.rows.length, 2);
  assert.equal(MAX_CALLS, 40);
  assert.deepEqual([MAX_INPUT_TOKENS, MAX_OUTPUT_TOKENS], [4000, 600]);
});

test('the table: both readings per item, whether they are identical, whether the intended code is among them; counts as measured', async () => {
  let n = 0;
  // Reading 1 and 2 agree for every item but the second question; the intended code is missing from the first question's.
  const data = await run({ call: async (body) => {
    n++;
    const text = JSON.parse(body.messages[1].content).utterance;
    if (text.startsWith('What difference')) return good('ASKING_TO_CLARIFY_CONTEXT');
    if (text.startsWith('How could')) return n % 2 === 1 ? good('PROMPTING_SELF_EXPLANATION') : good('PROMPTING_NEXT_STEP');
    return good('PROMPTING_SELF_EXPLANATION', 'PROMPTING_NEXT_STEP');
  } });
  const text = table(data);
  assert.match(text, /\| `q-w-a2p3-difference` \| our-question \| PROMPTING_NEXT_STEP \| ASKING_TO_CLARIFY_CONTEXT \| ASKING_TO_CLARIFY_CONTEXT \| yes \| no \|/);
  assert.match(text, /\| `q-w-a2p3-moisture` \| our-question \| PROMPTING_SELF_EXPLANATION \| PROMPTING_SELF_EXPLANATION \| PROMPTING_NEXT_STEP \| no \| yes, in one \|/);
  assert.match(text, /\| `q-f-a2p1-together` \|.*\| yes \| yes, in both \|/);
  assert.match(text, /\| `learn-reply-turn-1` \| tutor-reply \| — \|.*\| yes \| — \|/);
  assert.match(text, /Items with two accepted readings: 8; of those, the two readings were identical \(the same codes in the same order\) for \*\*7\*\*/);
  assert.match(text, /Our own questions: 4; the intended code was among the model's codes for \*\*3\*\* of them/);
  assert.equal(/threshold|reliab|valid/i.test(text), false);
});

test('nothing is called without --live', () => {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts/guidance-code-acts.mjs')], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /nothing is called without --live/);
});
