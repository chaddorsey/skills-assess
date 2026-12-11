#!/usr/bin/env node
// Builds extra-sections.json for the owner's round-4 page from ./030-BR4-rows.json (copied from branch intro-triads at 1c930baf)
// and seven questions written here, which came out of applying the round-3 answers
// (docs/completion/028-LO2.md, 028-SB2.md on main; 030-BR4.md on branch intro-triads).
// Then: node docs/pedagogy/review/evo-round-4-2026-12-11/page/build-page.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const br = JSON.parse(readFileSync(path.join(HERE, '030-BR4-rows.json'), 'utf8'));
const slug = (s) => s.split(':')[0].trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
const conv = (row) => {
  const choices = row.choices.map((c) => ({ id: slug(c), label: c }));
  return { id: row.id, text: row.text, context: row.context, choices, recommend: (choices.find((c) => c.id === row.recommend) ?? {}).id };
};
const ch = (...pairs) => pairs.map(([id, label]) => ({ id, label }));
const followups = {
  id: 'r4-followups', title: 'Seven questions from applying your round-3 answers', member: null,
  what: 'Your round-3 answers are applied. Evo leftovers and the storyboard/dashboard are merged to main (unpushed); the intro-triad answers are on branch intro-triads, which stays unmerged. These seven things came up while applying them.',
  rows: [
    { id: 'R4-021-runs', text: 'The mountain claim (ST-E-021): you said yes to recording it as a two-run comparison, and "later" to using the reader at run time. The two pull against each other. Which way?',
      context: 'Entering the comparison needs a new setting, the pace of the mountains\' rise. That (1) needs a new affordance entry, wording only you can approve, and (2) changes the claim map the app reads at run time: the app does not track rise pace, so the claim would get no evidence from any a4p3 run, where today each closed run counts. Making pace readable means wiring the reader in. So it was not applied. Details: docs/completion/028-LO2.md section B.',
      choices: ch(['leave', 'Leave the claim as it is until the reader is wired in'], ['store-only', 'Record the comparison in the store only, with a rule keeping it out of the run-time map (needs the affordance wording drafted for me)'], ['wire', 'Wire the reader in now (changes what counts as evidence on a4p3)'], ['other', 'Something else (say what)']), recommend: 'leave' },
    { id: 'R4-a5p4-lead', text: 'The a5p4 card line now reads: "Your challenge: Spend as little money as possible to get a field full of plants." Keep the "Your challenge:" lead?',
      context: 'Your "fix" choice quoted only the sentence. The lead was in the row you saw, so it was kept. It is recorded as a paraphrase of the real page\'s sentence. Picture: docs/completion/028-LO2-shots/.',
      choices: ch(['keep', 'Keep the lead'], ['drop', 'Drop the lead; the sentence alone'], ['other', 'Something else (say what)']), recommend: 'keep' },
    { id: 'R4-db-notebook', text: 'Evo dashboard: applying the nine notebook descriptors also needed the dashboard to guess, from a student\'s record, whether the notebook was on (flood\'s existing guess). Keep that?',
      context: 'The DB-1 rows said applying them "also needs that guess for evo, or the rules would refuse a record that has such an item." With it, on the evo test record: levels are unchanged (1.2 Exploring, 1.3 Exploring, 3.2 Analyzing), and 1.1, 2.2, 4.1 and 4.2 moved from "no opportunity" to "not enough evidence". Teachers and researchers only. One line to undo (offerFor in pipeline.ts). Details: docs/completion/028-SB2.md.',
      choices: ch(['keep', 'Keep it'], ['revert', 'Undo it: evo\'s offer stays fixed per page'], ['other', 'Something else (say what)']), recommend: 'keep' },
    { id: 'R4-all-graphs-squeeze', text: 'On the dam pages, "All graphs" at card size squeezes the two bar charts: their titles are cut and the "Small / Medium / Big" labels overlap. What should happen?',
      context: 'Seen in docs/completion/028-SB2-shots/ (the b2 picture). Layout only; no wording. "All graphs" shows only on pages with two or more charts, per your answer.',
      choices: ch(['stack', 'Fix the layout so both charts are readable at card size (stack them)'], ['expanded-only', 'Offer "All graphs" only in the enlarged view'], ['leave', 'Leave it'], ['other', 'Something else (say what)']), recommend: 'stack' },
    { id: 'R4-adapt-why', text: 'Intro triads (flood): if the nudge pointing at "Test this" comes due while the card\'s "Why?" box is open, it is refused and does not come back. Should it wait and fire when "Why?" closes?',
      context: 'The card hides "Test this" while "Why?" is open, so there is nothing to point at. The browser test now skips "Why?" to get past this; a real student who opens "Why?" at that moment loses the nudge for that run. Behind intro=1 only. Details: docs/completion/030-BR4.md on branch intro-triads.',
      choices: ch(['retry', 'Yes: hold it and fire when "Why?" closes'], ['leave', 'No: leave it; it comes on a later run'], ['other', 'Something else (say what)']), recommend: 'retry' },
    { id: 'R4-card-over-signs', text: 'Intro triads (flood): now that an ordinary card may follow the intro triad in the same visit, the card can appear while the triad\'s three signs are still on screen. Should it wait until the signs are gone?',
      context: 'Seen in docs/completion/030-BR4-shots/07-after-answer-run3.png on branch intro-triads. Behind intro=1 only.',
      choices: ch(['wait', 'Yes: the ordinary card waits until the signs are cleared'], ['leave', 'No: fine as it is'], ['other', 'Something else (say what)']), recommend: 'wait' },
    { id: 'R4-du4-spec', text: 'The browser test du4-dashboards-for-user expects exactly two dashboard links (lines 77 and 123); evo\'s dashboard makes three, so it fails on main. Who fixes it?',
      context: 'A test-only change (the expectation, not the app). It belongs to your other session\'s unit, so I have not touched it.',
      choices: ch(['here', 'Fix it in this session'], ['other-session', 'Leave it for the other session'], ['other', 'Something else (say what)']), recommend: 'here' },
  ],
};
const s = br.sections[0];
const out = {
  intro: [
    'Two groups: seven questions that came out of applying your round-3 answers, and eight rows on what porting intro triads to Evolution Readiness needs. Nothing in the second group is built or approved, and it adds no new wording.',
    'The dashed button is the recommendation. Answers save as you go.',
  ],
  first: [followups],
  sections: [{ id: 'br4-evo', title: s.title, member: null, what: s.what, rows: s.rows.map(conv) }],
};
writeFileSync(path.join(HERE, 'extra-sections.json'), JSON.stringify(out));
console.log([...out.first, ...out.sections].reduce((n, x) => n + x.rows.length, 0), 'rows');
