#!/usr/bin/env node
// Plan 033, unit N1 (docs/plans/2026-12-18-033-goal-S1-R1.md; docs/completion/033-N1.md): a PROVISIONAL coder for
// observed tutoring acts. It reads utterances that were actually delivered (our four draft questions, and the
// ForeverLearning replies transcribed in docs/completion/033-L1-trial.md), asks a model to read each one clause by
// clause against the catalog's 28 NTO codes and their meanings (docs/pedagogy/guidance/nto.json), and writes one
// `interpretation` row per reading: rubric `nto.v1`, source `model-<pinned id>`, status ALWAYS `provisional`.
// Every item is read TWICE, in separate calls, so the note can say how often the model agrees with itself.
//
// What this is not: a human coder, a calibrated instrument, or evidence that a move helps. A model's reading is
// attributed to the model and never merged with a person's. No threshold is set here and none is claimed.
//
//   node scripts/guidance-code-acts.mjs --list            the items it would read (no call)
//   node scripts/guidance-code-acts.mjs --live            the run: at most 40 calls; writes
//                                                         docs/completion/033-N1-readings.json
//   node scripts/guidance-code-acts.mjs --table           the note's table, from the readings file (no call)
//   node scripts/guidance-code-acts.mjs --table --write   and put it in docs/completion/033-N1.md (between the markers)
//
// The key: OPENAI_API_KEY, parsed from apps/activity/.dev.vars in THIS worktree (git-ignored). It is never printed,
// logged or written anywhere. One origin (https://api.openai.com), one pinned model, a strict JSON schema whose codes
// can only be the catalog's. Limits enforced here, counted BEFORE each call: 40 calls in a run; an estimate of at most
// 4,000 input tokens; `max_completion_tokens` 600; a reported overrun of either stops the run.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, '..');
export const ORIGIN = 'https://api.openai.com';
export const MODEL = 'gpt-5.4-mini-2026-03-17';
// The reader's name in a row: `model-<alias>`, the alias in the journal's alphabet for a source (letters, digits, `-`).
export const SOURCE = `model-${MODEL.replace(/[^a-z0-9-]/g, '-')}`;
export const RUBRIC = 'nto.v1';
export const MAX_CALLS = 40;
export const MAX_INPUT_TOKENS = 4000;
export const MAX_OUTPUT_TOKENS = 600;
export const READINGS_PER_ITEM = 2;
export const OUT = path.join(ROOT, 'docs/completion/033-N1-readings.json');
export const NOTE = path.join(ROOT, 'docs/completion/033-N1.md');
const START = '<!-- READINGS:START (written by scripts/guidance-code-acts.mjs; do not edit by hand) -->';
const END = '<!-- READINGS:END -->';

export const taxonomy = () => JSON.parse(readFileSync(path.join(ROOT, 'docs/pedagogy/guidance/nto.json'), 'utf8')).codes;

// The utterances: our four draft questions (with the act each is INTENDED to enact), then each ForeverLearning reply
// of the L1 trial (a reply has no intended act: we cannot know what it meant to do).
export function items() {
  const out = [];
  for (const q of JSON.parse(readFileSync(path.join(ROOT, 'docs/pedagogy/guidance/probes.json'), 'utf8')).drafts) out.push({ id: q.id, kind: 'our-question', text: q.text, intended: q.nto ?? null });
  const trial = readFileSync(path.join(ROOT, 'docs/completion/033-L1-trial.md'), 'utf8');
  for (const section of trial.split(/^## /m).slice(1)) {
    const turn = /^Turn (\d+)/.exec(section)?.[1];
    if (!turn) continue;
    const after = section.split(/^The reply[^\n]*:\s*$/m)[1];
    if (!after) continue;
    const lines = [];
    for (const line of after.split('\n')) {
      if (line.startsWith('>')) lines.push(line.replace(/^>\s?/, ''));
      else if (lines.length > 0 && line.trim() !== '') break;
    }
    const text = lines.join('\n').trim();
    if (text !== '') out.push({ id: `learn-reply-turn-${turn}`, kind: 'tutor-reply', text, intended: null });
  }
  return out;
}

export const INSTRUCTIONS = (codes) =>
  [
    'You are coding what a tutor said to a middle-school student during a science simulation activity.',
    'Split the utterance into its clauses, in order (a clause is one thing the tutor does: one question, one statement, one instruction). For each clause give the ONE code from the list that best describes the tutoring act it performs. Use only codes from the list. Do not judge whether the utterance is good.',
    'The codes and what each means:',
    ...codes.map((c) => `- ${c.id}: ${c.meaning}`),
    'Reply with one JSON object and nothing else.',
  ].join('\n');

export function requestBody(item, codes) {
  return {
    model: MODEL,
    store: false,
    reasoning_effort: 'none',
    max_completion_tokens: MAX_OUTPUT_TOKENS,
    messages: [
      { role: 'system', content: INSTRUCTIONS(codes) },
      { role: 'user', content: JSON.stringify({ utterance: item.text }) },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: {
        name: 'observed_acts',
        strict: true,
        schema: {
          type: 'object',
          additionalProperties: false,
          required: ['clauses'],
          properties: {
            clauses: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['clause', 'code'], properties: { clause: { type: 'string' }, code: { type: 'string', enum: codes.map((c) => c.id) } } } },
          },
        },
      },
    },
  };
}
export const estimatedInputTokens = (body) => Math.ceil(Buffer.byteLength(JSON.stringify(body.messages)) / 2);

// One reading as the model gave it, checked: an object with `clauses`, each a clause and a code OF THE CATALOG. An
// unknown code, an empty reading or anything unparseable is REJECTED (null): a typo never becomes an act.
export function checkedReading(content, codes) {
  let x;
  try {
    x = typeof content === 'string' ? JSON.parse(content) : content;
  } catch {
    return null;
  }
  if (x === null || typeof x !== 'object' || !Array.isArray(x.clauses) || x.clauses.length === 0) return null;
  const known = new Set(codes.map((c) => c.id));
  const out = [];
  for (const c of x.clauses) {
    if (c === null || typeof c !== 'object' || typeof c.clause !== 'string' || typeof c.code !== 'string' || !known.has(c.code)) return null;
    out.push({ clause: c.clause, code: c.code });
  }
  return out;
}

// The `interpretation` row of one accepted reading (the shape of contracts guidance.ts, rubric nto.v1). It names the
// episode it read and its reader, and its status is provisional: there is no other value this function can give.
export function interpretationRow(item, n, reading) {
  return { episodeId: `n1-${item.id}`, eventId: `n1-${item.id}.i-${SOURCE}-r${n}`, reading: n, payload: { type: 'interpretation', source: SOURCE, rubric: RUBRIC, status: 'provisional', supersedes: null, codes: reading.map((c) => c.code) } };
}

// The run. `call(body)` makes one model call and resolves { status, requestId, content, inputTokens, outputTokens }.
// Returns everything the readings file holds. Stops (and says why) rather than pass a limit.
export async function run({ call, list = items(), codes = taxonomy(), maxCalls = MAX_CALLS }) {
  const calls = [];
  const rows = [];
  const readings = [];
  let stopped = null;
  outer: for (const item of list) {
    for (let n = 1; n <= READINGS_PER_ITEM; n++) {
      const body = requestBody(item, codes);
      if (calls.length >= maxCalls) { stopped = 'call-cap'; break outer; }
      if (estimatedInputTokens(body) > MAX_INPUT_TOKENS) { stopped = `token-limit-estimate:${item.id}`; break outer; }
      // Counted before the call.
      const entry = { n: calls.length + 1, item: item.id, reading: n, status: null, requestId: null, inputTokens: null, outputTokens: null, outcome: 'pending' };
      calls.push(entry);
      let res;
      try {
        res = await call(body);
      } catch {
        entry.outcome = 'failed';
        continue;
      }
      Object.assign(entry, { status: res.status ?? null, requestId: res.requestId ?? null, inputTokens: res.inputTokens ?? null, outputTokens: res.outputTokens ?? null });
      if ((res.inputTokens ?? 0) > MAX_INPUT_TOKENS || (res.outputTokens ?? 0) > MAX_OUTPUT_TOKENS) { entry.outcome = 'over-limit'; stopped = 'token-limit-reported'; break outer; }
      if (res.status !== 200) { entry.outcome = 'failed'; continue; }
      const reading = checkedReading(res.content, codes);
      if (reading === null) { entry.outcome = 'rejected'; continue; }
      entry.outcome = 'accepted';
      readings.push({ item: item.id, reading: n, clauses: reading });
      rows.push(interpretationRow(item, n, reading));
    }
  }
  return { schema: 'nto.readings.v1', rubric: RUBRIC, reader: SOURCE, model: MODEL, synthetic: true, items: list.map(({ id, kind, intended }) => ({ id, kind, intended })), calls, readings, rows, stopped };
}

// The note's table: for every item both readings, whether they are identical, and (for our own questions) whether the
// intended code is among them. Counts as measured; no threshold.
export function table(data) {
  const lines = ['| Item | Kind | Intended act | Reading 1 | Reading 2 | Identical | Intended among them |', '|---|---|---|---|---|---|---|'];
  let both = 0;
  let same = 0;
  let ours = 0;
  let found = 0;
  for (const item of data.items) {
    const r = [1, 2].map((n) => data.readings.find((x) => x.item === item.id && x.reading === n)?.clauses.map((c) => c.code) ?? null);
    const show = (x) => (x === null ? '(no accepted reading)' : x.join(', '));
    const identical = r[0] !== null && r[1] !== null ? JSON.stringify(r[0]) === JSON.stringify(r[1]) : null;
    if (identical !== null) both++;
    if (identical) same++;
    let among = '—';
    if (item.intended !== null) {
      ours++;
      const hit = r.some((x) => x !== null && x.includes(item.intended));
      if (hit) found++;
      among = hit ? (r.every((x) => x !== null && x.includes(item.intended)) ? 'yes, in both' : 'yes, in one') : 'no';
    }
    lines.push(`| \`${item.id}\` | ${item.kind} | ${item.intended ?? '—'} | ${show(r[0])} | ${show(r[1])} | ${identical === null ? '—' : identical ? 'yes' : 'no'} | ${among} |`);
  }
  const c = data.calls;
  lines.push('', `Items: ${data.items.length}. Calls made: **${c.length}** (limit ${MAX_CALLS}). HTTP 200: ${c.filter((x) => x.status === 200).length}. Accepted readings: ${c.filter((x) => x.outcome === 'accepted').length}; rejected: ${c.filter((x) => x.outcome === 'rejected').length}; failed: ${c.filter((x) => x.outcome === 'failed').length}.`);
  lines.push(`Items with two accepted readings: ${both}; of those, the two readings were identical (the same codes in the same order) for **${same}**.`);
  lines.push(`Our own questions: ${ours}; the intended code was among the model's codes for **${found}** of them.`);
  const tok = (k) => c.map((x) => x[k]).filter((x) => typeof x === 'number');
  lines.push(`Largest input: ${tok('inputTokens').length ? Math.max(...tok('inputTokens')) : '—'} tokens (limit ${MAX_INPUT_TOKENS}). Largest output: ${tok('outputTokens').length ? Math.max(...tok('outputTokens')) : '—'} tokens (limit ${MAX_OUTPUT_TOKENS}).${data.stopped ? ` The run STOPPED early: ${data.stopped}.` : ''}`);
  lines.push('', '| Call | Item | Reading | HTTP status | Request ID | Outcome | Input tokens | Output tokens |', '|---:|---|---:|---:|---|---|---:|---:|');
  for (const x of c) lines.push(`| ${x.n} | \`${x.item}\` | ${x.reading} | ${x.status ?? '—'} | ${x.requestId ? `\`${x.requestId}\`` : '—'} | ${x.outcome} | ${x.inputTokens ?? '—'} | ${x.outputTokens ?? '—'} |`);
  return lines.join('\n');
}

// The key, parsed from this worktree's own ignored file. Never printed.
function readKey() {
  const file = path.join(ROOT, 'apps/activity/.dev.vars');
  if (!existsSync(file)) return null;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const m = /^\s*OPENAI_API_KEY\s*=\s*"?([^"\n]*)"?\s*$/.exec(line);
    if (m) return m[1];
  }
  return null;
}
function liveCall(key) {
  return async (body) => {
    const res = await fetch(`${ORIGIN}/v1/chat/completions`, { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'User-Agent': 'hazbot-experimental/1' }, body: JSON.stringify(body), redirect: 'manual', signal: AbortSignal.timeout(60_000) });
    const requestId = res.headers.get('x-request-id');
    // A redirect is refused, never followed; nothing of a refusal's text is kept.
    if (res.status !== 200) return { status: res.status, requestId };
    const json = await res.json();
    return { status: 200, requestId, content: json?.choices?.[0]?.message?.content ?? null, inputTokens: json?.usage?.prompt_tokens ?? null, outputTokens: json?.usage?.completion_tokens ?? null };
  };
}

async function main(argv) {
  if (argv.includes('--list')) {
    for (const i of items()) console.log(`${i.id}\t${i.kind}\t${i.intended ?? '-'}\t${i.text.length} characters`);
    return 0;
  }
  if (argv.includes('--table')) {
    if (!existsSync(OUT)) { console.error('guidance-code-acts: no readings file yet (run with --live)'); return 1; }
    const text = table(JSON.parse(readFileSync(OUT, 'utf8')));
    console.log(text);
    if (argv.includes('--write')) {
      const note = readFileSync(NOTE, 'utf8');
      const a = note.indexOf(START);
      const b = note.indexOf(END);
      if (a < 0 || b < a) { console.error('guidance-code-acts: the note has no READINGS markers'); return 1; }
      writeFileSync(NOTE, `${note.slice(0, a)}${START}\n${text}\n${note.slice(b)}`);
    }
    return 0;
  }
  if (!argv.includes('--live')) {
    console.error('guidance-code-acts: nothing is called without --live (see the header of this script)');
    return 1;
  }
  if (existsSync(OUT) && !argv.includes('--again')) {
    console.error('guidance-code-acts: a readings file already exists; the governing document allows ONE live run (pass --again only with the owner\'s say-so)');
    return 1;
  }
  const key = readKey();
  if (!key || key.length < 20 || !key.startsWith('sk-')) { console.error('guidance-code-acts: no usable key in apps/activity/.dev.vars'); return 1; }
  const data = await run({ call: liveCall(key) });
  writeFileSync(OUT, JSON.stringify(data, null, 2) + '\n');
  console.log(`guidance-code-acts: ${data.calls.length} calls, ${data.readings.length} accepted readings${data.stopped ? `, STOPPED: ${data.stopped}` : ''}. Wrote ${path.relative(ROOT, OUT)}.`);
  return data.stopped ? 2 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(await main(process.argv.slice(2)));
