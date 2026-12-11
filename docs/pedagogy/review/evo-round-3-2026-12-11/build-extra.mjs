#!/usr/bin/env node
// Builds extra-sections.json for the owner's round-3 page from:
//   docs/completion/028-LO-rows.json (unit LO, on main), ./028-SB-rows.json (copied from branch er-storyboard at f770ea20),
//   and three intro-triad questions written here (plan 030, docs/completion/030-BR2.md and 030-BR3.md on branch intro-triads).
// Then: node docs/pedagogy/review/evo-round-3-2026-12-11/page/build-page.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..', '..', '..', '..');
const lo = JSON.parse(readFileSync(path.join(ROOT, 'docs/completion/028-LO-rows.json'), 'utf8'));
const sb = JSON.parse(readFileSync(path.join(HERE, '028-SB-rows.json'), 'utf8'));
const slug = (s) => s.split(':')[0].trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
const PLAIN = new Set(['approve|edit|drop', 'approve|keep as it is|edit', 'approve|edit (note)|reject']);
function conv(row) {
  const r = { id: row.id, text: row.text, context: row.context };
  if (row.flag) r.flag = row.flag;
  const cs = row.choices ?? [];
  const key = cs.join('|');
  if (PLAIN.has(key) && (row.recommend ?? 'approve') === 'approve') return r; // the page's own Approve / Edit / Reject; "Reject" = drop / keep as it is
  const ids = new Set();
  r.choices = cs.map((c) => { let id = slug(c); while (ids.has(id)) id += '-2'; ids.add(id); return { id, label: c }; });
  if (PLAIN.has(key)) r.flag = (r.flag ? r.flag + ' ' : '') + `Recommended: ${row.recommend}.`;
  const rec = row.recommend && r.choices.find((c) => c.label === row.recommend || c.label.toLowerCase().startsWith(row.recommend.toLowerCase()));
  if (rec) r.recommend = rec.id;
  return r;
}
const sec = (s, pre) => ({ id: s.id, title: `${pre}${s.title}`, member: null, what: s.what, rows: s.rows.map(conv) });
const intro = {
  id: 'it-br3', title: 'Intro triads: three questions from the browser runs (plan 030)', member: null,
  what: 'The intro sequence on flood page a1p7 now works in a real browser (runs, the save nudge, then three easy signs with nothing else posed). These three questions came out of the runs. The branch is not merged and the intro switch is in no defaults profile. Details: docs/completion/030-BR2.md and 030-BR3.md on branch intro-triads.',
  rows: [
    { id: 'BR3-adapt-cmm', text: 'On an adapt-stage page, should a student\'s answer in a "Change my mind" session count toward the nudge that points at "Test this"?',
      context: 'The nudge fires after a student answers a given statement a second time. On flood page a2p6 the first statement that comes up is a misconception ("How wet the ground already is does not matter; only the size of the storm does."), so it is posed as a "Change my mind" session, not an ordinary card. The page\'s other cards are then used up by the one-card-per-run limit. So on a2p6 no ordinary card is answered in that visit and the nudge is never reached. Seen in the browser (030-BR3-shots/10-adapt-page3-end.png).',
      choices: [{ id: 'count', label: 'Yes: a "Change my mind" answer counts' }, { id: 'leave', label: 'No: leave it; the nudge comes on a later visit or page' }, { id: 'other', label: 'Something else (say what)' }], recommend: 'count' },
    { id: 'BR3-pose', text: 'Hazbot\'s pointing: is a ring around the target plus his one generic pointing pose good enough for now?',
      context: 'He has one "arm out" animation, played where he stands; it never aims. Since round 2 the target ("Save this run", the words box, Start) gets a ring, which is how the flood page tour already marks controls. He still stands at home pointing right. Aiming up at the notebook column, or walking to it without standing on the notebook, needs new pose or art work. Seen in 030-BR2-shots/02-save-point.png.',
      choices: [{ id: 'ring', label: 'The ring is enough for now' }, { id: 'pose', label: 'Commission an aimed pose' }, { id: 'other', label: 'Something else (say what)' }], recommend: 'ring' },
    { id: 'BR3-budget', text: 'After the intro triad is answered, should an ordinary statement card be able to follow in the same visit?',
      context: 'A page visit has a limit on Hazbot\'s moves. The runs nudge, the save nudge and the intro triad use it up, so the next ordinary card waits for the student\'s next visit to the page, while "Change my mind" (its own budget) can still come. Not counting the intro moves against the limit lets an ordinary card follow, and makes the first two pages busier.',
      choices: [{ id: 'follow', label: 'Yes: intro moves do not count against the limit' }, { id: 'wait', label: 'No: keep as built; the next card waits for the next visit' }, { id: 'other', label: 'Something else (say what)' }], recommend: 'follow' },
  ],
};
const out = {
  intro: [
    'Three groups: three intro-triad questions; the evo storyboard views and weighed dashboard (built on a branch, waiting on you before it merges); and the evo leftovers (real page prompts, the mountain claim, grass wording), which are on main as drafts only.',
    'The dashed button is the recommendation. Rows with an amber stripe need a close read. For plain wording rows, one button approves the section\'s unflagged rows; Reject there means drop the row, or keep the text as it is today. Answers save as you go.',
  ],
  first: [intro],
  sections: [...sb.sections.map((s) => sec(s, 'Storyboard and dashboard: ')), ...lo.sections.map((s) => sec(s, 'Leftovers: '))],
};
writeFileSync(path.join(HERE, 'extra-sections.json'), JSON.stringify(out));
console.log(out.first.length + out.sections.length, 'sections', [...out.first, ...out.sections].reduce((n, s) => n + s.rows.length, 0), 'rows');
