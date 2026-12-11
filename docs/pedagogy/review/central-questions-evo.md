# Evolution Readiness central questions, one per investigation — PROPOSED, NOT APPROVED

Written 2026-12-09 by plan 023 unit EC4 (Claude Opus 5.5), worktree `/Users/chaddorsey/.hazbot-worktrees/ec-4`, branch
`ec4`, by hand in the form of `central-questions-flood-2026-12-08.md` (no generator writes this sheet). No script reads it.

**State (read this first).**

- **PROPOSED, NOT APPROVED.** Every question below is a draft for the owner. The curriculum's `questions` member is in
  its `drafts` list, so nothing here is shown to a student without `drafts=1` (plan 023 D3).
- **The curriculum sequence is PROVISIONAL**: no Concord export is on this machine; the ten activities and their pages
  are reconstructed from the 2013 paper (`docs/sims/evolution-readiness/curriculum-provisional.json`, plan 023 D11).
- The governing doc is `docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md` (section 2.1, D8). Where
  this sheet and the plan differ, the plan wins. The wordings are those of plan section 2.1, kept by EC3 (author a); the
  store is `docs/pedagogy/store/authored/questions-evo.json`, the generated table `packages/contracts/src/statements/questions-evo.ts`.
- An independent agent reviewed each question against plan 023's EC4 rubric (all seven lines pass; the record is
  `docs/pedagogy/review/evo-statements-agent-review.md`). That is a quality step, **not** approval (plan 023 D4).
- To decide: fill in each investigation's `Owner:` line with `approve`, or `change:` followed by the wording wanted, or
  `drop`. Do not change anything else.

## Why four questions, not ten

The ten source activities are kept as the page sequence and combined into four investigations, each with one
question, plus open exploration on the two open models (plan 023 section 2.1; BG3). Ten questions for fourth graders
would cut the general statements into ten small pieces; four let one statement be tested in two living systems.

## Criteria every draft was held to

1. Names the investigation's goal, not its answer or procedure.
2. Answerable in the model on the investigation's pages (rules named below).
3. Grade 4 words; at most 25 words and 118 characters (plan D9); measured by
   `node scripts/pedagogy-reading.mjs --max-words 25 --max-chars 118 docs/pedagogy/store/authored/questions-evo.json` (exit 0).

---

## CQ-E-i1 — Right plant, right place (investigation i1)

**Drafted question:** Why does a plant grow well in one place and not in another? [13 words]

**Pages:** a1p1, a1p2, a1p3, a5p1.

**Answerable with the model?** Answerable in the model: health = match of leaf size to light (upstream/evolution-readiness/interactives/environments/sunlight-flowerboxes.coffee (health = 1 - |(11 - leaf size) - light|/20; flowers only at health >= 0.95, l.49; immortal at >= 0.87, l.44)) or roots to water (upstream/evolution-readiness/interactives/environments/water-flowerboxes.coffee (health = 1 - |root size - 10 x water|/20; flowers at >= 0.95, l.49; immortal at >= 0.87, l.44)).

**Agent review (round 1):** lines 1-7 pass.

**Statements on its pages a student could adopt as claims:** ST-E-001, ST-E-002, ST-E-003, ST-E-004, ST-E-005, ST-E-006, ST-E-007, ST-E-008, ST-E-009, ST-E-013, ST-E-026, ST-E-027.

Owner:

---

## CQ-E-i2 — Parents and young (investigation i2)

**Drafted question:** How can one kind of plant come to live all across a field? [13 words]

**Pages:** a2p1, a2p2, a3p1, a3p2, a5p2.

**Answerable with the model?** Answerable: one seed pack spreads across the field only through changed young that flower in new light/water (upstream/evolution-readiness/interactives/models/field-one-plant-variation.coffee l.17; upstream/evolution-readiness/interactives/models/field-water-one-plant-variation.coffee l.17-18; contrast a2p1 mutation 0).

**Agent review (round 1):** lines 1-7 pass.

**Statements on its pages a student could adopt as claims:** ST-E-006, ST-E-007, ST-E-010, ST-E-011, ST-E-012, ST-E-013, ST-E-014, ST-E-015, ST-E-016, ST-E-017, ST-E-018, ST-E-019, ST-E-020, ST-E-027.

Owner:

---

## CQ-E-i3 — Eat and be eaten (investigation i3)

**Drafted question:** What decides which animals and plants live and which die? [10 words]

**Pages:** a6p1, a6p2, a7p1, a7p2, a9p1.

**Answerable with the model?** Answerable: food and hunger (upstream/evolution-readiness/interactives/models/rabbit-controllable*.coffee), rain and roots (upstream/evolution-readiness/interactives/environments/desert.coffee), grass size eaten (upstream/evolution-readiness/interactives/environments/desert.coffee first rule), being caught (upstream/evolution-readiness/interactives/models/hawk-controllable.coffee l.171).

**Agent review (round 1):** lines 1-7 pass.

**Statements on its pages a student could adopt as claims:** ST-E-028, ST-E-029, ST-E-030, ST-E-031, ST-E-032, ST-E-033, ST-E-034, ST-E-035, ST-E-036, ST-E-037, ST-E-042, ST-E-043, ST-E-044.

Owner:

---

## CQ-E-i4 — When a place changes (investigation i4)

**Drafted question:** What happens to living things when the place they live in changes? [12 words]

**Pages:** a4p1, a4p2, a8p1, a8p2, a9p2.

**Answerable with the model?** Answerable: rate of mountain change (upstream/evolution-readiness/interactives/models/mountain-sunlight-variation.coffee messages), the dam's water (upstream/evolution-readiness/interactives/models/dam-plants-rabbits*.coffee), the melting snow (upstream/evolution-readiness/interactives/models/hawk-rabbit-evolution.coffee l.71-73).

**Agent review (round 1):** lines 1-7 pass.

**Statements on its pages a student could adopt as claims:** ST-E-021, ST-E-022, ST-E-023, ST-E-024, ST-E-025, ST-E-038, ST-E-039, ST-E-040, ST-E-045, ST-E-046, ST-E-048.

Owner:

---

## The open pages (a10p1, a10p2): no question drafted

On the open pages the student writes the question (the default) or chooses one of the four above
(`questions-evo.json` `open`: write and choose), as on flood's open page.
