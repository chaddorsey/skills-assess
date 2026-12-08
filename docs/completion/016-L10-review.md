# 016-L10: the owner's review stop for plan 016 (the Lab water model beside the Flood Explorer)

Plan: `docs/plans/2026-12-05-016-feat-lab-water-model-linked-to-flood-explorer-plan.md`, section 6b.3 "L9 ... and L10:
REVIEW GATE", and the old section 6 "L10: REVIEW GATE (stop here)". Prepared 2026-12-07 by the L9 build agent (Claude
Opus 5.5) in worktree `/Users/chaddorsey/.hazbot-worktrees/l9`, branch `l9` (cut from `a6e23bb` on `flood-engine`).
The milestone this review shows is `apps/activity/e2e/m-lab.spec.ts`; its note is `docs/completion/016-L9.md`.
The plan governs; where this sheet and the plan differ, the plan wins.

**What the plan asks of this stop:** the owner sees both models on the stage, the switch, the strip (the shelf), Hazbot's
tab tour, a linked piece, and the numbers. Nothing further is built on the Lab until the owner rules. Plan 019's G2 may
be shown in the same sitting; neither waits for the other.

**Everything Lab-specific is still PROPOSED or draft.** The owner said on 2026-12-07: "will review claims later but
proceed in draft for now". So every picture below was taken with `drafts=1` on the address, and every draft word shows
the `[draft]` mark. A student without `drafts=1` sees none of it. Without `drafts=1`, the companion switch itself is
refused.

## 1. Pictures of the milestone path (1440 x 900)

The pictures are in `docs/completion/016-L9-shots/`. They were written by counted run `l9-m3` at commit `8f7870f`. The page is
`/?sim=flooding-model&page=open&open=1&companion=lab:a2p5&drafts=1&statements=1&facts=1&tiers=1`.

| # | File | What it shows |
|---|---|---|
| 1 | `01-open-page-card-restored.png` | The open flood page with its two tabs ("Town model [draft]", "Water close-up: water table [draft]") and the ST-F-034 card. The card's posing is **seeded** (see 016-L9.md "Known gaps", 1). Agree is greyed: no run yet. |
| 2 | `02-flood-high-start-paused-past-peak.png` | Starting Water Level High, paused at hour 85 to 86, after the peak. The graph shows the flood area rising and falling. |
| 3 | `03-flood-run-1-ended.png` | Run 1 ended by itself (day 14). |
| 4 | `04-model-tab-tour-ring.png` | Hazbot's model-tab tour: the ring on "Water close-up: water table [draft]". The ring's centre is 0 px from the tab's centre in all four runs. Hazbot stays at home, bottom left. |
| 5 | `05-lab-tab-open-low.png` | The student has pressed the Lab tab. The water model is shown at the Low template, and the flood frame is hidden. |
| 6 | `06-lab-low-template.png` | Low template, after about 3 s of live running and then the model's own steps to tick 300. |
| 7 | `07-lab-high-template-tick-1098.png` | High template at tick 1,098. The ground on both banks is full of water. |
| 8 | `08-lab-span-saved.png` | The high span is saved on the shelf (the "carried strip", OL3b), as the card "Run started ... Still running". It is Reset next. |
| 9 | `09-agree-citing-run-1-and-lab-item.png` | Back on the Town model: Agree. The first choice is "Run 1 — rain medium, storm 2 days, ...". The second choice is "Water close-up, run 2 [draft]". |
| 10 | `10-answered.png` | After "Use these runs". |
| 11 | `11-inspector-record-answer-json.png` | The inspector after a reload, opened with `inspect=1`. It shows the answer's JSON: `evidence: [{kind:"run",run:1},{kind:"item",item:"run:…:31"}]`. |
| 12 | `12-inspector-runs.png` | The inspector's Runs tab. It lists flood run 1 only. |

**Not pictured, and why:**

- **A linked piece in the inspector.** No page reads `claims/linked.ts` yet (L5: "nothing on the page reads it yet").
  The inspector has no linked-piece view, and its Ideas tab needs an engine, which flood does not have.
  - The linked piece is asserted in the spec instead, from the page's own record by the product's pure fold. See
    section 2.
  - Picture 11 is the closest view: it shows the answer that makes the piece.
- **The Lab's own seen-enough reads on the companion page.** These are not written live (016-L8.md "Not verified").
- **Pictures from L2 (the switch, O2b) and L7 (the tab tour alone).** These are in `docs/completion/016-L2-shots/`
  and `016-L7-shots/06-model-tab-open.png`.

## 2. The key numbers

These come from the four browser runs of `m-lab.spec.ts` on this machine: the trial `l9-try1` and the counted runs
`l9-m1` to `l9-m3`. All ran headless, with one worker and the default renderer, through `tools/e2e/run-queue.sh` on
port 5401. The load average was 4.1 to 6.3. The spec's `L9-NUM` lines are in
`/private/tmp/claude-502/s/672915827898/scratchpad/l9/e2e/log-l9-<label>-m-lab.txt`.

| Measure | try1 | m1 | m2 | m3 |
|---|---|---|---|---|
| Whole spec (Playwright) | 1.3 m (a cold first run) | 49.7 s | 47.6 s | 48.8 s |
| Flood page load, visit 1 (goto to Start enabled, shelf shown) | 2,188 ms | 2,171 ms | 2,179 ms | 2,203 ms |
| Flood page load, visit 2 | 2,216 ms | 2,035 ms | 1,798 ms | 1,773 ms |
| Flood run: hours a second while running | 14.8 | 14.6 | 15.0 | 14.7 |
| Flood: paused at hour (rain stops at 72) | 85 | 85 | 85 | 86 |
| Flood: peak area seen live, acres | 758 | 772 | 772 | 749 |
| Flood run 1, Start to its natural end | 22.9 s | 24.3 s | 22.9 s | 23.9 s |
| Model-tab tour, first visit to finished | 5.5 s | 5.8 s | 5.5 s | 5.8 s |
| Ring offset from the tab's centre | 0 px | 0 px | 0 px | 0 px |
| Lab frame load (tab press to model ready) | 270 ms | 405 ms | 328 ms | 260 ms |
| Our page's frame rate with the Lab running (rAF a second over 3 s) | 60 | 60 | 60 | 60 |
| Lab live ticks a second (its animator cap is 30) | 31 | 31 | 30 | 31 |
| Lab by its own step while paused: Low to tick 300, ticks a second | 1,005 | 887 | 943 | 975 |
| Lab by its own step: High to tick 1,098, ticks a second | 413 | 424 | 421 | 415 |
| Record entries at the end of visit 2 | 36 | 36 | 36 | 36 |
| Linked pieces | 1 | 1 | 1 | 1 |

**These numbers disagree with L0's, and the cause is not measured.** L0 (`docs/completion/016-L0.md`, "Load time" and
"Frame rate", 2026-12-05) measured very different values:

| Measure | L0 | These runs |
|---|---|---|
| Lab load | 12 to 93 s | under 0.5 s |
| Lab frame rate | about 1 frame a second | 60 frames a second, 30 to 31 ticks a second (the animator's cap) |

Possible reasons, none checked: a warm Vite and browser cache (the Lab frame loads after the flood page, which has
already paid Vite's cost), a lighter load average, or a different renderer. These are single-machine headless numbers,
not a student's.

**The browser queue for this unit** (every line is in 016-L9.md "Browser runs"):

- m-lab passed 4 of 4: one trial and three counted runs.
- The flood specs (plan 019 section 5's list of 16) were run UNEDITED in four queue runs, `l9-fa` to `l9-fd` (12:04 to 12:23). All 16 exited 0, with 31 tests passed. The longest was `claims-demo` (5.6 min), then `m-flood-scaffold` (3.8 min). No queue waited and none neared 20 minutes.

## 3. The Lab row of the capability table, as it now stands

These values are `capabilitiesOf(SIMS["lab"])`, read at `8f7870f` by a throwaway vitest file that was deleted and not
committed. They equal `afterL8.lab` in `apps/activity/src/curricula/capabilities.test.ts`, which passes. Flood's status
is given beside each row for comparison.

| # | Feature | Lab | Lab: missing | Flood |
|---|---|---|---|---|
| 1 | bridge | on-capable | | on-capable |
| 2 | hazbot | on-capable | | on-capable |
| 3 | actions | on-capable | | on-capable |
| 4 | family | on-capable | | on-capable |
| 5 | scripts | on-capable | | on-capable |
| 6 | opening | no | curriculum.opening | on-capable |
| 7 | page-tour | on-capable | | no |
| 8 | affordance-tour | on-capable | | on-capable |
| 9 | causal-engine | no | engine | no |
| 10 | thinking-frames | no | engine | no |
| 11 | engine-statement-card | no | engine | no |
| 12 | saved-runs | on-capable | | on-capable |
| 13 | page-change | no | curriculum.pageOrder | no |
| 14 | statement-card | on-capable | | on-capable |
| 15 | engine-triads-signs | no | engine | no |
| 16 | resources | no | curriculum.resources | on-capable |
| 17 | situations | on-capable (rows PROPOSED; no page mounts them, L8) | | on-capable |
| 18 | wordless-ladder | on-capable (PROPOSED; no page mount, L8) | | on-capable |
| 19 | facts-tiers | on-capable | | on-capable |
| 20 | words-box | on-capable | | on-capable |
| 21 | glosses | no | curriculum.glosses | on-capable |
| 22 | claims | on-capable (PROPOSED, `drafts=1` only) | | on-capable |
| 23 | wording | on-capable | | on-capable |
| 24 | open-page | no | pages.behindSwitch | part |
| 25 | inspector | part | engine | part |
| 26 | defaults | no | defaults profile entry (OL10: after L9, the owner may say no) | on-capable |
| 27 | companion | no | curriculum.companions (the Lab hosts none; it IS flood's companion) | on-capable |

"on-capable" means the feature can run there when its switch is on. For the Lab, every curriculum-driven row also
needs `drafts=1`, because `labFace.drafts` is `["statements","triads","claims"]` and the readers of situations and the
ladder read the claims member.

## 4. Everything still awaiting the owner

### 4a. The Lab claims sheet: `docs/pedagogy/review/lab-link-2026-12-07.md` (plan 016 L5; 15 rows, none marked)

How to answer: write `approve`, `change: <what>`, `reject` or a letter on each row's **Owner** line.

| Row | Decision | Best guess on the sheet | Files that hold the draft |
|---|---|---|---|
| 1 | ST-F-034 in the Lab: "When the ground is already full of water, new rain cannot soak in, so it floods the land." (how the Lab reveals it) | (a) | `docs/pedagogy/store/authored/reveal-lab.json` |
| 2 | ST-F-035 in the Lab: "Rain soaks into farmland, but on pavement it cannot soak in, so it runs off." | (a) | `reveal-lab.json` |
| 3 | ST-F-010 in the Lab: "How wet the ground already is does not matter; only the size of the storm does." | (a) | `reveal-lab.json` |
| 4 | A Lab run counts only on the page that asks for it | (a) | `reveal-lab.json` |
| 5 | Which statements the card may pose on the Lab pages, and in what words | (a) now, then (b) | `reveal-lab.json`; `apps/activity/src/curricula/geo-flood-678/lab.ts` |
| 6 | The two misconceptions with no statement | (b) | the sheet |
| 7 | TR-F-L1, saturation (ST-F-034 target, ST-F-010 against, ST-F-011 beside) | (a) | `docs/pedagogy/store/authored/triads-flood.json` key `labProposals` |
| 8 | TR-F-L2, runoff | (a) | `triads-flood.json` key `labProposals` |
| 9 | The words on the triads' signs | (a) | `triads-flood.json` key `labProposals` |
| 10 | Five Lab experiences | (a) | `docs/pedagogy/store/authored/dependencies-flood.json` key `labProposals` |
| 11 | Three order-only steps | (a) | `dependencies-flood.json` key `labProposals` |
| 12 | Two route groups (a student who meets the Lab first is not shut out) | (a) | `dependencies-flood.json` key `labProposals` |
| 13 | What counts as a linked piece. **This milestone exercises it:** one card answer citing a flood run and a saved Lab item. | (a) | `apps/activity/src/claims/linked.ts` |
| 14 | The critical-thinking evidence item for a linked piece (plan 010, O3 (iv)). Not built: it would move the replay sha1. | (a) | `apps/activity/src/claims/linked.ts` |
| 15 | Whether the Lab settles ST-F-034 and ST-F-035 as true | (a) now, then (b) | the sheet |

### 4b. The Lab tours sheet: `docs/pedagogy/review/affordance-tours-lab.md` (plan 016 L7; 6 rows, 2 general questions, none marked)

The generated table is `packages/contracts/src/claims/claim-affordances-lab.ts`, from
`docs/pedagogy/store/authored/affordances-lab.json`.

| Row | Tour | Best guess |
|---|---|---|
| 1 | `starting-water-level` (a2p5): look, point, ring the Starting Water Level menu; clear; home | A |
| 2 | `rain` (both pages): the same on the Rain amount slider | A |
| 3 | `model-view` (both pages): look and point at the middle of the model; no ring | A |
| 4 | `tour-a2p5`: the menu, the slider, Start; then the left bank, then the river | A |
| 5 | `tour-a3p2`: the slider, Start; Follow water droplet (pointed at, no ring); the farm, the pavement | A |
| 6 | `tour:model-tab`: ring and point at each companion tab, then home. **Played in this milestone** (picture 4). | A |
| gen-lab-drafts | Lab tours play only with `drafts=1` (affordance and model-tab tours) or `tour=1` (page tours) until approved | approve |
| gen-lab-stop | On the Lab, only the follow button stops a tour; Start, the slider and the menu do not (a common list, `features/tour.ts`) | approve as a known gap |

### 4c. Draft word rows the Lab units added (all `status: draft`; none approved)

All of them are in `docs/pedagogy/store/authored/scaffold-wording-flood.json`, under the key named. The generator
`scripts/pedagogy-scaffold-wording.mjs` writes them into the contracts file named.

**Tab labels and the switching reason** (L2, OL4; key `companions`; generated
`packages/contracts/src/statements/scaffold-wording-flood-companions.ts`, read by `features/companion.ts`):

| Id | Words |
|---|---|
| `W-CO-tab-flooding-model` | "Town model" |
| `W-CO-tab-lab-a2p5` | "Water close-up: water table" |
| `W-CO-tab-lab-a3p2` | "Water close-up: farm and pavement" |
| `W-CO-running` | "Pause or finish the run to switch models." |

**Sentence starters on the guided Lab pages** (L4, OL5; key `labStarters`; generated `packages/contracts/src/statements/scaffold-wording-lab-starters.ts`):

| Id | Words |
|---|---|
| `W-ST-lab-legend` | "Or start from a sentence" |
| `W-ST-lab-choose` | "choose…" |
| `W-ST-lab-slot-variable` | "If I increase" |
| `W-ST-lab-slot-outcome` | "then" |
| `W-ST-lab-slot-direction` | "will" |
| `W-ST-lab-sentence` | "If I increase {variable}, then {outcome} will {direction}." |
| `W-ST-lab-variable-starting-water-level` | "the starting water level" |
| `W-ST-lab-variable-rain` | "how much it rains" |
| `W-ST-lab-outcome-water-table` | "the water table" |
| `W-ST-lab-outcome-standing-water` | "water standing on the ground" |
| `W-ST-lab-direction-increase` | "increase" |
| `W-ST-lab-direction-decrease` | "decrease" |
| `W-ST-lab-direction-stay-the-same` | "stay the same" |

**Card setup lines for a saved Lab run** (L6a, OL7; key `labRunCard`; generated `packages/contracts/src/statements/scaffold-wording-lab-run-card.ts`, read by `apps/activity/src/sims/lab/run-record.ts`):

| Id | Words |
|---|---|
| `W-RC-lab-template` | "Starting Water Level: {level}" |
| `W-RC-lab-rain` | "Rain amount: {value}" |

**The choice label for a Lab run on the statement card** (L6c (b), owner's "short draft label ... yes"; key
`labChoices`; generated `packages/contracts/src/statements/scaffold-wording-lab-choices.ts`). It appears in picture 9:

| Id | Words |
|---|---|
| `W-CH-lab-run` | "Water close-up, run {n}" |

**ask:link** (L8, OL9; key `labLink`; generated `packages/contracts/src/statements/scaffold-wording-lab-link.ts`).
Machinery only: no page mounts the row that raises it.

| Id | Words |
|---|---|
| `W-LK-ask-link` | "Which of your saved runs shows why?" |

### 4d. Other open decisions carried by the L-units (best guess beside each)

| Id | Decision | Best guess |
|---|---|---|
| OL8 | "Next page" across into the Lab pages | not built until the owner says |
| OL10 | A Lab defaults profile entry (`family=1` and the switches the Lab can run, internal testing) | yes, after L9; the owner may say no |
| F5 (plan 019) | `open-statements=1`, so a statement can be posed on page `open`. Without it, the milestone seeds the posing. | build F5; it also gives the companion rows (R-co-model-tab, R-co-link) a page mount |
| idea path | `claims/linked.ts`'s idea path drops a Lab span saved on the companion page, whose `page` is `open`, not a2p5 or a3p2 | count a companion item by its frame's setup (its tab `lab:a2p5`), not by `page`. This would need the setup on the `saved` entry or a lookup through `ModelShown`; it is a change to L5's rule. |
| two setups | `companion=lab:a2p5,lab:a3p2`: both setups share frame key `lab`, so their spans are numbered together, and the choice label does not say which setup | record the tab id beside `frame` |
| cite moments | A saved moment cannot be cited (`CITABLE_ITEM_KINDS = ["run"]`) | keep it so until annotated snapshots exist |
| triad/sign marks | `labFace.drafts` gates situations and the ladder only through claims | name `"situations"` and `"ladder"` in `labFace.drafts` explicitly in a later unit |
