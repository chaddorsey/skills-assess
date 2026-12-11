#!/usr/bin/env node
// Round 2 of the owner's review (plan 028): builds extra-sections.json from the units' row files on branch er-028
// (worktree path below), plus the decisions written here. Then: node page/build-page.mjs
//   node docs/pedagogy/review/evo-round-2-2026-12-10/build-extra.mjs [worktree]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const WT = process.argv[2] ?? '/Users/chaddorsey/.hazbot-worktrees/er-028';
const rj = (p) => JSON.parse(readFileSync(path.join(WT, p), 'utf8'));
const opt = (p) => (existsSync(path.join(WT, p)) ? rj(p) : null);
const img = (rel, root = WT) => {
  const f = path.join(root, 'apps/activity/public', rel);
  return existsSync(f) ? `data:image/jpeg;base64,${readFileSync(f).toString('base64')}` : null;
};
const yn = (yes = 'Yes', no = 'No') => [{ id: 'yes', label: yes }, { id: 'no', label: no }];
const fixId = (s) => s.replace(/[^A-Za-z0-9._:-]+/g, '-').replace(/-+$/, '');
const rec = (r) => (['approve', 'edit', 'reject'].includes(r.recommend) ? r.recommend : 'approve');

// ---- 1. decisions ---------------------------------------------------------------------------------------
const decisions = {
  id: 'calls', title: 'Calls made for you tonight: confirm or overrule', member: null,
  what: 'You said to use judgment so the work would finish. These are the calls that were made. Each is already built on the integration branch (er-028, not merged) and each can be undone. The dashed button is what was done.',
  rows: [
    { id: 'C-merge', text: 'Merge the integration branch er-028 into main once its gates and browser run are green?', context: 'er-028 holds main plus all of tonight\'s Evolution Readiness work: real page numbers, the ten real questions and decks, opening clip, pictures, resource cards, claim readers, nudges, graph control, dashboard, defect fixes. Non-browser gates are green; all 19 evo browser specs passed on the commit before the sequence rebuild. Nothing a student sees changes for wildfire or flood. Until you say yes it stays a branch.', recommend: 'yes', choices: yn('Merge when green', 'Hold') },
    { id: 'C-a10p8', text: '"The fox experiment" (a10p8) is an ordinary page with activity 10\'s question; only "Your own experiment" (a10p9) is an open page.', context: 'The real fox page sets a fixed challenge; the real last page is free play. Before tonight both were treated as open exploration.', recommend: 'yes', choices: yn('Keep that', 'Both open') },
    { id: 'C-terms', text: 'Our own words may use a real-curriculum term (trait, adaptation, variation, ecosystem …) once you have approved its gloss.', context: 'The earlier rule kept eight such words out of our text. The real unit teaches them. The twelve glosses are in a section below; none shows to students until approved.', recommend: 'yes', choices: yn('Allow with a gloss', 'Keep them out') },
    { id: 'C-graph-point', text: 'Keep our learning point about reading graphs (LP-E-P2) beside the real big ideas.', context: 'It is not among the real unit\'s eleven big ideas, though the real pages use graphs throughout. Ten of our pages serve it.', recommend: 'yes', choices: yn('Keep it', 'Drop it') },
    { id: 'C-offscreen', text: 'Keep two real big-idea points that no page of ours serves, marked "taught off-screen": sorting living things into groups, and only the same species having fertile offspring.', context: 'The real unit teaches them in hands-on lessons (Lego Tree of Life, Fast Plants) we do not have.', recommend: 'yes', choices: yn('Keep, marked off-screen', 'Leave them out') },
    { id: 'C-photos', text: 'Photos go alone on introduction slides that had no picture; never beside a model still.', context: 'Beside a still, the still shrank to half width and its graphs and controls became hard to read. Four photos are placed (section "Photo placements").', recommend: 'yes', choices: yn('Keep that', 'Pair them with stills') },
    { id: 'C-dod', text: 'The line about U.S. Department of Defense footage shows only on openings that contain DoD footage.', context: 'It was printing under the Evolution Readiness credits, where no footage is DoD. Wildfire\'s and flood\'s credits are byte-identical before and after.', recommend: 'yes', choices: yn('Keep that', 'Show it everywhere') },
    { id: 'C-browser', text: 'Browser tests run once, in one batch, on the integration branch rather than on every unit\'s branch.', context: 'The machine runs one browser test at a time and the queue is not first-come-first-served; per-branch runs held your storyboard session up for over half an hour.', recommend: 'yes', choices: yn('Keep that', 'Per branch again') },
    { id: 'C-storyboard', text: 'Storyboard views for Evolution Readiness (docs/handoff/025-storyboard-for-evolution-readiness.md) are built after evo is out of draft.', context: 'The storyboard is on main now. The evo unit needs view labels from you (student-facing words) and one open point about time units.', recommend: 'yes', choices: [{ id: 'yes', label: 'After out of draft' }, { id: 'now', label: 'Start now' }] },
  ],
};
const open = {
  id: 'open', title: 'Open questions', member: null,
  what: 'Nothing is built on these yet. The dashed button is the recommendation.',
  rows: [
    { id: 'O-prompts', text: 'Carry each real page\'s own prompt into the app, as flood does?', context: 'Flood shows its real pages\' prompts as lines on the question card and captions in the page tour. Wildfire carries none. The real evo prompts are catalogued (for example "keep the rabbit alive for 30 seconds", "more than 50 plants at every rainfall level"). Doing it needs generator code and about 40 new wording rows for you to approve.', recommend: 'yes', choices: yn('Yes, like flood', 'No') },
    { id: 'O-rabbit-photo', text: 'The rabbit photo is unplaced. Its slide (activity 6, "What is an ecosystem?") already has a model still.', context: 'Public domain, US Fish and Wildlife Service.', images: [img('/context/evolution-readiness/i3-1-photo.jpg')].filter(Boolean), recommend: 'out', choices: [{ id: 'out', label: 'Leave it out' }, { id: 'swap', label: 'Use it in place of the still' }, { id: 'new', label: 'Add a slide for it' }] },
    { id: 'O-opening-slots', text: 'The opening has two answer boxes; the real unit has three opening questions. Box 1 holds the first, box 2 holds the other two.', context: 'A third box changes a type shared with wildfire and flood. Also, the record labels box 1 "know" although its question is a wonder question.', recommend: 'two', choices: [{ id: 'two', label: 'Two boxes, as built' }, { id: 'three', label: 'Add a third box (shared change)' }] },
    { id: 'O-dock', text: 'At 1280 by 800 the claim card still covers the lower right of the model on three pages, because there is no free room at that size.', context: 'It now clears the title and the top markers. A smaller or collapsible card would fix it properly; that is a shared change to the card.', recommend: 'collapse', choices: [{ id: 'collapse', label: 'Make the card collapsible' }, { id: 'leave', label: 'Leave as is' }] },
    { id: 'O-suggest', text: 'The "try one more run" nudge only fires after every statement on the page has been posed, because the statement card takes the run\'s one card first.', context: 'Flood orders it the same way.', recommend: 'leave', choices: [{ id: 'leave', label: 'Same as flood' }, { id: 'earlier', label: 'Let the nudge go first sometimes' }] },
    { id: 'O-balance-card', text: 'One resource card says "balanced ecosystems", the real unit\'s term. A false statement of ours says "A field keeps itself in balance, so no kind of animal there dies out."', context: 'A student might read the card as backing the false statement. The card follows the real pages (A10P2, A10P8).', recommend: 'keep', choices: [{ id: 'keep', label: 'Keep the real term' }, { id: 'reword', label: 'Reword the card' }, { id: 'drop', label: 'Drop the false statement' }] },
    { id: 'O-measure', text: 'Re-run the 24-model after-Reset measurement overnight (about 1.6 hours with the browser slot held)?', context: 'It was stopped part-way tonight to free the browser. In the part that ran, 10 of 10 models were exact, including the one that failed before (20 of 20). Until it completes, that model stays labelled "does not replay after a Reset".', recommend: 'yes', choices: yn('Run it overnight', 'Not yet') },
  ],
};
const db = {
  id: 'dashboard', title: 'Dashboard for Evolution Readiness', member: null,
  what: 'Evolution Readiness is on the researcher dashboard as a first version: counts are shown, nothing is weighed. These decide what comes next (docs/completion/028-DB.md).',
  rows: [
    { id: 'DB-1', text: 'Register Evolution Readiness in the descriptors now, so its items are weighed by the rules?', context: 'Registering all at once would put levels on screen that come from wildfire\'s and flood\'s wording. The alternative is a per-descriptor list brought back to you.', recommend: 'no', choices: yn('Register all now', 'Not yet: bring me a list') },
    { id: 'DB-2', text: 'Six shared descriptors fired on the evo test record: paused a run midway, ran a set-up, cited runs for a statement, gave a reason for a stance, cited a run in the thinking box, opened the graph. Review them one by one?', context: 'No view was taken on any of them.', recommend: 'yes', choices: yn('Yes, one by one', 'Apply all as they are') },
    { id: 'DB-3', text: 'Keep the setting groups: organisms, seeds and rain are "materials"; carrying, mountain, dam and steering are "space"; speed is "time"?', context: 'They decide one dashboard section and the run-set items. This is a pedagogy judgment; there is no recommendation.', choices: yn('Keep', 'Change (say how in a note)') },
    { id: 'DB-4', text: 'Do any two Evolution Readiness statements compete with each other?', context: 'Today the code says none do. If some do, name them in a note. No recommendation.', choices: yn('Some do (note)', 'None') },
    { id: 'DB-5', text: 'Add "Evolution Readiness" to the simulation links on the wildfire and flood dashboards?', context: 'One line of code; it changes what those pages show. The new summary page for teachers already lists it.', recommend: 'yes', choices: yn() },
    { id: 'DB-6', text: 'Show the per-indicator counts for evo before any descriptor is approved for it (labelled "not weighed")?', context: 'Say no and the table goes, leaving only the "not measured" boxes.', recommend: 'yes', choices: yn() },
  ],
};
const it = {
  id: 'intro-triads', title: 'Intro triads: the questions you were not asked', member: null,
  what: 'You answered five (truth mix, number of runs, how often, no supporting run, reacting to a save). The build now running for flood takes the recommendation on each of these as a default it can change. Plan: docs/plans/2026-12-10-030-intro-triads-investigation.md, section B9.',
  rows: [
    { id: 'IT-verdict', text: 'After the run, should anything tell the student what the run showed?', context: 'Today nothing judges the reply: the student says agree or disagree and why, and a later card puts the run beside the earlier answer.', recommend: 'no', choices: yn('Yes, say what it showed', 'No verdict, as today') },
    { id: 'IT-discount', text: 'Does "a saved run supports a statement" include a run that shows a false statement to be false?', context: 'Default: the save nudge looks only for true statements the run shows; choosing the triad may use either.', recommend: 'yes', choices: yn('That default', 'True statements only, everywhere') },
    { id: 'IT-budget', text: 'Should the intro triad take the run\'s one card, ahead of the ordinary statement card, with the two nudges counted as moves?', context: '', recommend: 'yes', choices: yn() },
    { id: 'IT-wildfire', text: 'Wildfire has no per-statement readers, so it cannot tell which statement a saved run supports. Build two-zone readers for it?', context: 'Without them wildfire intro triads could not be matched to the saved run.', recommend: 'yes', choices: yn('Build readers', 'Allow unmatched triads on wildfire') },
    { id: 'IT-evo', text: 'Evolution Readiness: only four statements have exact readers and no page has three. Fund readers for activity 1\'s statements, and keep evo intro triads behind drafts until then?', context: '', recommend: 'yes', choices: yn() },
    { id: 'IT-lab-cb', text: 'Lab: write a few new one-run true statements. Connected Bio: wait until its 51 statements are approved.', context: '', recommend: 'yes', choices: yn() },
    { id: 'IT-picker', text: 'When the student opens the card, should the evidence picker point at or pre-select the run they saved?', context: 'Default: neither; the picker is as it is today.', recommend: 'point', choices: [{ id: 'none', label: 'Neither' }, { id: 'point', label: 'Point at it, no words' }, { id: 'select', label: 'Pre-select it' }] },
    { id: 'IT-unknown', text: 'May the two Lab statements whose truth is recorded as unknown (ST-F-034, ST-F-035) be used in an intro triad?', context: '', recommend: 'no', choices: yn() },
  ],
};

// ---- 2. the units' rows ---------------------------------------------------------------------------------
const sq = rj('docs/completion/028-SQ-rows.json').sections;
const store = rj('docs/pedagogy/store/authored/scaffold-wording-evo.json');
const altImages = new Map();
for (const d of store.contextDecks) for (const s of d.slides) if (s.alt && s.picture) altImages.set(s.alt, s.picture.images);
const sections = [];
const seen = new Set();
const uniq = (id) => { let x = fixId(id); while (seen.has(x)) x += '.b'; seen.add(x); return x; };
for (const g of [decisions, open, db, it]) for (const r of g.rows) uniq(r.id);

const clip = path.join(HERE, 'clip-sheet.jpg');
sections.push({ id: 'clip', title: 'The opening clip', member: 'opening', what: 'Built from the four clips you approved for download. 14.5 seconds, silent, your captions. Four frames from it:', rows: [
  { id: uniq('CLIP-evo-opening'), text: 'Shot 1 a bee in a cactus flower; shot 2 two white ptarmigans on snow; shot 3 a pika on a rock; shot 4 a bumblebee on garden flowers.', context: 'Captions: "Plants and animals live almost everywhere on Earth." / "Some do well in one place and poorly in another." (over shots 2 and 3) / "You may have noticed this where you live." Sources: Grand Canyon NPS (CC BY 2.0), Boaworm (public domain), Mount Rainier NPS (CC BY 3.0), Роман Рябенко (CC0). Reject sends it back for a re-cut; a note saying which shot helps.', images: existsSync(clip) ? [`data:image/jpeg;base64,${readFileSync(clip).toString('base64')}`] : [], recommend: 'approve' },
] });

for (const s of sq) {
  if (s.id === 'photos') {
    sections.push({ id: 'photos', title: 'Photo placements', member: 'context', what: 'Four public-domain photos, each alone on an introduction slide that had no picture.', rows: s.rows.filter((r) => !/not placed/.test(r.id)).map((r) => ({ id: uniq('PH2-' + r.id), text: r.context, context: 'The alt text is in that deck\'s section.', images: [img(r.text)].filter(Boolean), recommend: 'keep', choices: [{ id: 'keep', label: 'Keep' }, { id: 'remove', label: 'Remove' }] })) });
    continue;
  }
  const isDeck = /^er-a\d+$/.test(s.id);
  sections.push({
    id: s.id, title: s.title, member: isDeck ? 'context' : null,
    what: s.what ?? (isDeck ? 'Words taken from the real activity\'s own pages. "verbatim" means copied; "paraphrase" means shortened to fit the reading bar; "ours" means the real pages had nothing for that step.' : ''),
    rows: s.rows.map((r) => {
      const o = { id: uniq(s.id === 'opening' ? 'OPQ-' + r.id.split(' ').pop() : s.id === 'learning-points' ? r.id : r.id), text: r.text, context: r.context ?? '', recommend: rec(r) };
      if (r.flag) o.flag = r.flag;
      if (r.suggested) o.suggested = r.suggested;
      const im = altImages.get(r.id);
      if (im) o.images = im.map((x) => img(x)).filter(Boolean);
      return o;
    }),
  });
}
const rc = opt('docs/completion/028-RC-rows.json');
if (rc) for (const s of rc.sections) {
  if (s.id === 'learning-new') continue; // superseded by unit SQ's "learning-points" section
  if (s.id === 'rewordings') continue; // shown in unit AP's section, as applied
  sections.push({ id: s.id, title: s.title, member: null, what: s.what ?? '', rows: s.rows.map((r) => { const o = { id: uniq(r.id), text: r.text, context: r.context ?? '', recommend: rec(r) }; if (r.flag) o.flag = r.flag; if (r.suggested) o.suggested = r.suggested; return o; }) });
}
const si = opt('docs/completion/028-SI-rows.json');
if (si) sections.push({ id: 'nudges', title: 'What Hazbot says in six nudges', member: 'situations', what: 'Six draft nudges for Evolution Readiness. Flood\'s nudges for the same situations only point; these also speak, because evo had no approved words to borrow.', rows: si.rows.map((r) => ({ id: uniq(r.id), text: r.text, context: r.context ?? '', recommend: 'approve' })) });
sections.push({ id: 'small-words', title: 'Two small words', member: null, what: 'Added by the defect fixes.', rows: [
  { id: uniq('W-CQ-bring-here'), text: 'Bring here', context: 'The notebook control on the open pages, copied from flood\'s approved row. Its absence was crashing the open pages.', recommend: 'approve' },
  { id: uniq('W-paused'), text: 'Paused', context: 'On a saved-run card for a run the student paused, in place of "Still running". Evolution Readiness only; flood and wildfire keep "Still running" because a paused run there is still open.', recommend: 'approve' },
] });

sections.push({ id: 'intro-triads-flood', title: 'Intro triads: flood\'s three proposed rows', member: null,
  what: 'Built on branch intro-triads behind intro=1, in no defaults profile. Each row is three existing approved flood statements. T = true in the model, F = false. Approve lets the row be posed once the switch is on; nothing here is on by default.',
  rows: [
    { id: uniq('IF-1'), text: 'T: "The areas next to the river and lower than it are the ones that flood." / F: "Only one spot on the map will flood; the rest of the map stays dry." / T: "A flood can keep going after the rain stops."', context: 'Flood activity 1, first model page (a1p7).', flag: 'No single run settles all three. Measured: a 3-day storm shows the first two; a 1-day storm shows the third. So the run a student saved can support one true statement here, never both. That meets "at least one statement the saved run supports", but the other true statement needs a second, different run.', recommend: 'approve' },
    { id: uniq('IF-2'), text: 'T: "The areas next to the river and lower than it are the ones that flood." / T: "A flood can keep going after the rain stops." / T: "A flood can affect people whose buildings stay dry, by cutting off the roads they need."', context: 'Flood activity 3 (a3p4). All three true.', flag: 'This is the all-true row. It could not be placed on activity 1: the third statement is only partly offered on that page, and the one other candidate has unknown truth. So activity 1 has no all-true intro triad today.', recommend: 'approve' },
    { id: uniq('IF-3'), text: 'T: "A flood can affect people whose buildings stay dry, by cutting off the roads they need." / F: "A flood only affects people whose buildings are under water." / T: "A flood can keep going after the rain stops."', context: 'Flood activity 3 (a3p4). On this page IF-2 is tried first whenever a saved run supports one of its statements.', recommend: 'approve' },
    { id: uniq('IF-budget'), text: 'If the student waits after run 2 before saving, the run\'s card and the two nudges can use up the visit\'s four moves, and the intro triad then waits for the next visit.', context: 'This follows from counting the nudges as moves (the default on the "intro triads" questions above). One constant changes it.', recommend: 'exempt', choices: [{ id: 'exempt', label: 'Let the intro triad through anyway' }, { id: 'wait', label: 'Wait for the next visit' }] },
  ] });
for (const f of ['docs/completion/028-AP-rows.json']) { const j = opt(f); if (j) for (const s of j.sections) sections.push({ id: 'ap-' + s.id, title: s.title, member: null, what: s.what ?? '', rows: s.rows.map((r) => { const o = { id: uniq('AP-' + r.id), text: r.text, context: r.context ?? '', recommend: rec(r) }; if (r.flag) o.flag = r.flag; return o; }) }); }
const p2file = process.argv[3];
if (p2file && existsSync(p2file)) {
  const root = path.resolve(p2file, '../../..');
  const p2 = JSON.parse(readFileSync(p2file, 'utf8'));
  sections.push({ id: 'stills-2', title: 'Second set of stills', member: 'context', what: 'Stills for the slides that had no picture. Approve covers the picture and its alt text; Edit changes the alt text; Reject sends it back.', rows: p2.placements.map((p) => ({ id: uniq('PIC2-' + p.slide), text: ((store.context.find((r) => r.id === `W-CX-${p.slide}-alt`) ?? {}).a ?? '').replace(/^"|"( \[draft\])?$/g, '').replace(/ \[draft\]$/, '') || p.alt, context: `Slide ${p.slide}, page ${p.page}, model ${p.model}. ${p.why}`, images: p.images.map((x) => img(x, root)).filter(Boolean), recommend: 'approve' })) });
}
const out = { intro: [
  'Round 2. Your first round approved statements, questions and claims; those are being marked approved now. This page holds what was built since and has not been seen by you.',
  'Start with the first four sections: they are decisions, not wording. The rest is wording, with one button per section for the rows that carry no flag.',
  'Answers save as you go.' ], first: [decisions, open, db, it], sections };
writeFileSync(path.join(HERE, 'extra-sections.json'), JSON.stringify(out));
console.log(out.first.length + sections.length, 'sections,', seen.size, 'rows');
