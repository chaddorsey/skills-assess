// Plan 023, unit EC11 ("Done when", section 8): the owner's page docs/completion/023-review/index.html
//  - contains every id of EVO_PROPOSED_STATEMENTS and the four CQ-E- ids;
//  - contains 21 URLs matching sim=evolution-readiness&page=a\d+p\d&.*drafts=1, one per curriculum page (the page is
//    HTML, so an ampersand is written &amp;: the text is read with that entity decoded, as a browser shows it);
//  - loads no external resource (no http in a src or href);
//  - opens with PROVISIONAL, names no decision of the owner's, and is what its generator writes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const html = read('docs/completion/023-review/index.html');
const shown = html.replace(/&amp;/g, '&');

// Plan 028 SQ (was "the four question ids" CQ-E-i1 … i4): the ten questions, one per real activity.
test('EC11: the page holds every statement id of EVO_PROPOSED_STATEMENTS and the ten question ids', () => {
  const table = read('packages/contracts/src/statements/evolution.ts');
  const ids = [...new Set(table.match(/ST-E-\d{3}/g))];
  // Plan 028, unit AP (named edit; was: the table holds exactly the proposed rows, and the page every table id): the
  // table is the owner's approve and edit rows (approved-statements-evo.json, ST-E-051 among them); the page is plan
  // 023's historical proposal page and holds every PROPOSED id (proposed-statements-evo.json), the table's but ST-E-051.
  const proposed = JSON.parse(read('docs/pedagogy/store/proposed-statements-evo.json')).rows.map((r) => r.id);
  const approved = JSON.parse(read('docs/pedagogy/store/approved-statements-evo.json')).rows.filter((r) => r.decision === 'approve' || r.decision === 'edit').map((r) => r.id);
  assert.deepEqual([...ids].sort(), [...approved].sort(), 'the generated table holds exactly the owner\'s approve and edit rows');
  assert.deepEqual(ids.filter((id) => !proposed.includes(id)), ['ST-E-051']);
  assert.ok(ids.length > 0);
  for (const id of proposed) assert.ok(html.includes(`<code>${id}</code>`), `${id} is on the page`);
  for (const id of Array.from({ length: 10 }, (_, i) => `CQ-E-a${i + 1}`)) assert.ok(html.includes(id), `${id} is on the page`);
});

test('EC11: 21 review URLs, one per curriculum page, each with drafts=1', () => {
  const urls = shown.match(/sim=evolution-readiness&page=a\d+p\d&[^<\s]*drafts=1/g) ?? [];
  assert.equal(urls.length, 21);
  const pages = urls.map((u) => u.match(/page=(a\d+p\d)/)[1]);
  const want = JSON.parse(read('docs/sims/evolution-readiness/curriculum-provisional.json')).pages.map((p) => p.id);
  assert.deepEqual(pages, want);
  assert.equal(new Set(pages).size, 21);
  assert.equal((shown.match(/sim=evolution-readiness&page=/g) ?? []).length, 21, 'no URL without drafts=1');
});

test('EC11: the page loads no external resource', () => {
  for (const m of html.matchAll(/\b(?:src|href)\s*=\s*["']?([^"'\s>]+)/gi)) assert.ok(!/http/i.test(m[1]), `no http in ${m[0]}`);
  assert.ok(!/<script\b/i.test(html) && !/<link\b/i.test(html) && !/@import/i.test(html) && !/url\(/i.test(html));
});

test('EC11: PROVISIONAL at the top; nothing marked approved by the owner; decision cells blank', () => {
  const body = html.slice(html.indexOf('<body>'));
  assert.ok(body.indexOf('PROVISIONAL') >= 0 && body.indexOf('PROVISIONAL') < 400, 'PROVISIONAL opens the page');
  assert.ok(html.includes('PROPOSED, NOT APPROVED'));
  assert.ok((html.match(/<td class="decision"><\/td>/g) ?? []).length >= 49 + 4, 'a blank decision per statement and question');
  assert.ok(!/<td class="decision">[^<]/.test(html), 'no decision cell is filled');
});

test('EC11: index.html is what docs/completion/023-review/build.mjs writes', async () => {
  const { build } = await import(path.join(ROOT, 'docs/completion/023-review/build.mjs'));
  assert.equal(build(), html);
});
