# Simulations — repo layout convention

Written 2026-11-30, when the owner asked for Hazbot to be generalised from the wildfire
simulation to two more (flood, Connected Bio) and gave permission to reorganise the repo.
**This note does not govern.** It records the layout rule and which moves are done and
which are deliberately deferred. The governing plans are in `docs/plans/`.

## The rule

Anything that belongs to one simulation lives under a folder named by that simulation's
key in `upstream.lock.json`. Anything not under such a folder is meant to be shared.

| Key | Upstream | Pin (2026-11-30) |
|---|---|---|
| `wildfire-model` | `concord-consortium/wildfire-model` | `10193cc` |
| `flooding-model` | `concord-consortium/flooding-model` | `083868b` (`master`, "build: Update to v2.6.1") |
| `connected-bio-spaces` | `concord-consortium/connected-bio-spaces` | `236cd95` (`master`, v2.1.0, last commit 2021-07-30) |

`upstream.lock.json` also pins `coachmarks` (`ace70bc`), Concord's coach-marks library.
It is a reference clone, not a simulation: it has no folder here (plan 003, amendment 65).

The two new pins are the heads of `master` on the day they were cloned, and both match
what the curriculum embeds (checked 2026-11-30; details in each `CURRICULUM.md`):

- `flooding-model` `083868b` carries the tag `v2.6.1`, the version `flood.concord.org`
  served on 2026-11-30. Do not pin `origin/production`: it is `faea37b`, v2.3.0 from
  2022-08-30. The upstream README's statement that `production` is stable is stale.
- `connected-bio-spaces` `236cd95` has an empty `git diff` against `origin/production`,
  which is what the curriculum's embeds load.

Neither had been built when this note was written; each `INVENTORY.md` records its build
result.

## Where things go

| What | Path | State |
|---|---|---|
| Pinned clone (git-ignored) | `upstream/<key>/` | Done for all three. `npm run upstream:sync -- <key>`; no argument means `wildfire-model` |
| Private patch series | `patches/<key>/` | Exists for `wildfire-model` only. The other two have no patches. A patch must be named in the governing plan before it is written (amendment 62) |
| Inventory of what upstream built | `docs/sims/<key>/INVENTORY.md` | Not written for the two new sims. Wildfire's stays at the repo root as `INVENTORY.md` (see "Not moved") |
| Curriculum page tables | `docs/sims/<key>/CURRICULUM.md` | Written for flood (sequence 678) and Connected Bio (sequence 573). Wildfire's is a section of the root `INVENTORY.md` |
| Curriculum inputs (sequence JSON, saved pages) | `docs/sims/<key>/inputs/` | Saved for flood and Connected Bio. Wildfire's is `docs/inputs/concord-sequence-830.json` |

## State after plan 004 (added 2026-12-01)

The tables above and the section below were written before plan 004
(`docs/plans/2026-11-30-004-feat-sim-adapter-and-flood-plan.md`) ran. Plan 004 changed
these rows; where this section and an older one differ, this section is the current state.

| What | Path | State on 2026-12-01 |
|---|---|---|
| Private patch series | `patches/<key>/` | All three have one: wildfire 3 patches, flood 1, Connected Bio 2. `patches/README.md` lists them |
| Inventory | `docs/sims/<key>/INVENTORY.md` | Written for flood and Connected Bio. Wildfire's is still the root `INVENTORY.md` |
| Fixtures | `fixtures/<key>/` | Split (plan 004 S2): `fixtures/wildfire-model/`, `fixtures/flooding-model/`, `fixtures/connected-bio-spaces/`. Old-to-new paths: plan 004, "Path changes" |
| Built bundle (git-ignored) | `apps/activity/public/sim/<key>/` | One per key. `npm run build:sim -- <key>`; no argument means `wildfire-model` |
| Adapter | `apps/activity/src/sims/<key>/` | One per key, registered in `apps/activity/src/sims/index.ts`. The page takes `?sim=<key>&page=<id>`; no key means wildfire |
| Vocabulary (anchors, regions, graph series) | `packages/contracts/src/sims/<key>.ts` | One per key |
| Readers inside the simulation's frame | `packages/sim-host/src/sims/<key>/` | Wildfire and flood. Connected Bio needs none |
| Evidence store prefix | `hazbot.evidence.v1.` (wildfire), `hazbot.evidence.<key>.v1.` (others) | `apps/activity/src/evidence/store.ts`, `evidencePrefix` |

What each simulation supports is in the milestone notes: `docs/completion/M3a.md`
(wildfire and flood) and `docs/completion/M3b.md` (Connected Bio).

## Not moved, and why

These moves fit the rule but were left alone on 2026-11-30. **Plan 004 has since done the
second, third and fourth** (see "State after plan 004" above); the first still holds:

- **`INVENTORY.md` (wildfire) stays at the root.** Seven documents cite it by that path,
  including governing plan 001, completion note `U0.md`, and
  `docs/design/family/group/SCENARIOS.md`, which belongs to a peer session and must not be
  edited.
- **`fixtures/` is not split into `fixtures/<key>/`.** Every fixture is wildfire's today.
  Thirty-one code references and the governing plans cite the current paths.
- **`apps/activity/src`, `packages/contracts`, `packages/sim-host` are not split into
  shared and per-simulation parts.** Wildfire vocabulary appears in every layer (a keyword
  count on 2026-11-30 found it in roughly 60 of about 110 non-test source files). Where
  the line falls is in `docs/research/generalisation/coupling-audit.md` (written
  2026-11-30): 50 files generic, 4 geohazard-family, 38 mixed, 15 wildfire-only. Its main
  finding is that the seam runs through the `Facts` type in `packages/contracts`, so the
  split is a code change for a plan unit, not a file move.
- **`apps/activity/public/sim` and `scripts/build-sim.mjs` still assume one simulation.**

Two further reasons to hold the code moves for a plan unit rather than do them ad hoc:

1. Eleven `family*` branches, in worktrees under `~/.hazbot-worktrees/`, branch from
   `main` (counted 2026-11-30; a peer session is adding to them). Renames on `main` land
   on their merges. The coupling audit found they change only `packages/stage` and `tools/`.
2. A move that changes paths cited by a governing plan is a plan amendment (61–77 were used on
   2026-11-30; next free number: 78), and needs the full test suite run before and after.

The intended home for these moves is the first unit of the generalisation plan
(`docs/plans/…-004-…`, not yet written), after the coupling audit.

## How to demo the family (added 2026-12-01, plan 008, unit A6)

The family is Hazbot's three siblings (chick, crocodile, rabbit). It is off unless the URL
asks for it.

- **URL flag.** `?family=1` brings the whole family; `?family=chick,rabbit` brings only the
  named siblings (unknown names are dropped). Without `family=` nothing of it loads, and a
  dispatched family action is recorded `action-rejected` ("this page has no family").
- **Every simulation page.** The flag works on wildfire, flood and Connected Bio pages alike.
- **The `family-demo` script.** On wildfire, open `?family=1&script=family-demo`. The siblings
  enter and huddle, each holds up a sign, the pick opens and the script waits for the student
  to click one sign; the picked sibling reacts, the chick cheers, and the family leaves. The
  sign words are demo strings, not approved statements (`apps/activity/src/scripts/family-demo.hazbot`).
- **Debug handle `window.__hazbot.family`** (present only with `family=`), for looking and for
  tests: `enter()` and `leave()` bring the siblings on and off; `showSigns(texts, layout)` puts
  up one sign each (a text per sibling, `null` for none); `openPick()` lets the student pick a
  sign (it returns the number of signs open); `pick(i)` picks slot `i` as the student would;
  `deliberate(texts, opts)` runs the whole sequence: enter, look, huddle, squabble, emerge,
  show signs.
- **From the console, through the dispatcher.** `__hazbot.dispatch({ source: "script", action })`
  runs a family action the way a script or the rules would, and records it, for example
  `__hazbot.dispatch({ source: "script", action: { type: "familyEnter", siblings: ["chick", "rabbit"] } })`.
  Sign-word actions (`showSigns`, `changeSign`, `familyDeliberate`) also need `presenter: "sibling"`
  and `signs: [{ sibling, idea, text }]`. A sign whose `idea` is a statement id (`ST-…`) is shown
  only in the `stagger` layout (plan 008 amendment 18): `showSigns` with a statement in `plain` or
  `focus`, or a `changeSign` to a statement while the shown signs are not in `stagger`, is
  recorded `action-rejected` with the reason. Free ids (`idea-<n>`) take any layout.
- **Seeing it in the record.** Add `&inspect=1` (with `engine=causal`): family actions show
  with actor "a sibling" and their sign words, and each pick shows as
  "picked <sibling>'s sign: <text>" with its idea.

## How to demo the table (added 2026-12-09, plan 021)

One sibling sets up a folding table draped `CHANGE MY MIND`, stands a sign with words on it, and
perches behind the table to the left of the sign. Plan:
`docs/plans/2026-12-09-021-feat-change-my-mind-table-plan.md`.

- **It needs the family.** `?family=1` (or the sibling named in `family=`). Without it the action is
  recorded `action-rejected` ("this page has no family").
- **The scripts, on wildfire.** `?family=1&script=change-my-mind-demo`: the chick walks on from the
  right and sets its table up (about 7 s). `?family=1&script=change-my-mind-in-place`: the rabbit
  enters as usual, then sets its table up where it stands (about 4 s).
- **The action.** `changeMyMind { presenter: "sibling", sibling, idea, text, entrance }`, tier `edit`
  (a model cannot dispatch it). `entrance` is `"walkOn"` (walk on from the right, or from where the
  sibling stands, to the middle of the simulation) or `"inPlace"` (no walk; refused if the sibling is
  not on the stage). A script line: `changeMyMind sibling chick ST-W-026 "<its sign words>" walkOn`.
- **A specified sign or a custom message.** `idea` a statement id (`ST-…`, `PROP-…`): `text` must be
  that statement's approved sign words, or the action is rejected and the reason quotes them. `idea`
  a free id (`idea-<n>`): any text up to 400 characters.
- **From the console.** `__hazbot.family.changeMyMind("rabbit", { statement: "ST-W-010" })` or
  `__hazbot.family.changeMyMind("rabbit", { text: "Wind always makes a fire faster." }, { entrance: "inPlace" })`
  builds the action (looking the statement's words up) and dispatches it as source `script`.
  `__hazbot.family.tables()` reports each sibling's table (phase, rectangles, sign layout).
- **Putting it away.** `familyLeave` packs the table up (0.6 s), then the sibling leaves as usual. A
  second `changeMyMind` for the same sibling packs its table up (0.6 s), then sets the new one up.
- **How it is drawn (unit T4, `docs/completion/021-T4.md`).** In a three-quarter view: the table turned 15
  degrees clockwise seen from above (less for a long sign) and drawn as if looked down on a little, the
  cloth draped over the top, the front and the right-hand end, the legs showing under its hem. In the
  activity the set-up is kept inside the simulation frame.
- **On the stage alone, to look at the motion.** `cd packages/stage && npx vite --config vite.config.ts`,
  then `http://localhost:5174/table.html?character=rabbit&text=...`: buttons set up (both forms), pack,
  cancel, reduced motion, and a scrubber for the routine's time.
- **Not built:** the table's sign cannot be picked by the student (plan 021, "Rejected").

## State after plan 005 (added 2026-12-04)

Plan 005 (`docs/plans/2026-11-30-005-feat-saved-runs-wildfire-plan.md`, branch `saved-runs`)
added saved runs and exact replay for wildfire only. Where this section and an older one
differ, this section is the current state for that branch.

| What | Path | State on 2026-12-04 |
|---|---|---|
| Private patch series | `patches/wildfire-model/` | 5 patches: `0004-seeded-draws.patch` and `0005-run-record-and-replay.patch` added. Flood and Connected Bio unchanged |
| Run record and replay hooks in the simulation | `window.hazbotRun`, `window.hazbotReplay` (patch 0005) | Wildfire only. Read through `packages/sim-host/src/sims/wildfire-model/run-hook.ts` and `packages/sim-host/src/bridge/run.ts` |
| Saved items' content (picture, model state, replay record) | Browser IndexedDB `hazbot.content.v1`, store `pieces` | `apps/activity/src/evidence/saved.ts`. Not in the evidence record; exported with it by the inspector |
| Replay viewer | `apps/activity/src/features/replay.ts` | A second frame of the simulation (test id `replay-frame`), wired to no record. Wildfire only |
| Flood and Connected Bio saved runs | none | Not built. Neither simulation has a run hook; an item saved there would be not reproducible |

## State after plan 016, unit L0 (added 2026-12-05)

| What | Path | State on 2026-12-05 (branch `lab-model`) |
|---|---|---|
| Lab water model, key `lab` | `upstream/lab/` = `concord-consortium/agentscript-models` `bf713f1` plus submodules `lib/agentscript`, `lib/iframe-phone`, `lib/shutterbug.js` (named in the lock entry's `submodules`) | Pinned; patch series `patches/lab/` (one build patch). Bundle: a static copy plus our shell (`apps/activity/src/sims/lab/shell/`), `npm run build:sim -- lab` (no install, no build) |
| Pinned references, not simulations | `lab-interactives-site` (`d1942de`), `lab-framework` (`concord-consortium/lab`, `79ef76b`) | In the lock, cloned on demand; `build-sim` refuses them as it refuses `coachmarks` |
| Inventory, licences, curriculum | `docs/sims/lab/INVENTORY.md` (section 2: licences), `docs/sims/lab/CURRICULUM.md` | Written |
| Adapter | `apps/activity/src/sims/lab/` (`?sim=lab&page=a2p5` or `a3p2`) | Pages, empty vocabulary, layout; no run lifecycle yet (unit L1) |

## State after plan 022 (added 2026-12-09)

Plan 022 (`docs/plans/2026-12-09-022-feat-evolution-readiness-sims-plan.md`, branch `evolution-readiness`) added the
Evolution Readiness simulations: 24 incarnations (model pages) of one upstream repository. Where this section and an
older one differ, this section is the current state for that branch.

| What | Path | State on 2026-12-09 |
|---|---|---|
| Registry key | `evolution-readiness` (`ER_KEY` in `packages/contracts/src/sims/evolution-readiness.ts`; adapter `apps/activity/src/sims/evolution-readiness/adapter.ts`, pages `pages.json`, one per incarnation, `?sim=evolution-readiness&model=<id>`) | Registered before `lab`. Frozen interface: 24 incarnation ids, 12 events (`ER_EVENTS`), anchors, regions, graph series |
| Lock entries | `upstream.lock.json`: `evolution-readiness` (`concord-consortium/populations-models`, `867018e52db0fbb886c4e8dc91b96006390d94c6`, built) and `populations-js` (`concord-consortium/populations.js`, `604c76a026d185f57f4151dce77db85dc4061508`, a reference only: no patches, not built) | Pinned. Cloned on demand into `upstream/evolution-readiness/` |
| Patch series | `patches/evolution-readiness/` (4 since 2026-12-10, when `0004-rabbit-arrow-move.patch` fixed the steered rabbit models' arrow press; patched HEAD `7aa3c86aa1ec838da24beac4142c51866a7515e3`; was 3 at `3a035201093a679076fad25cb6ef3052e15519f9`; see `patches/README.md`) | `0001-no-own-logging.patch` removes the dam models' own iframe-phone `log` posts so the shell logs every incarnation with one vocabulary; `0002-redrawn-organisms.patch` points every organism image, scale, anchor, animation and add-button picture at our art (species files and the models' `imagePath` / `preload` lines); `0003-redrawn-environments.patch` does the same for backgrounds (environment files' `imgPath` / `winterImgPath`, the models' `preload`, `setBackground` and `_updateMountains` paths). `vendor.js` is never patched; no trait, def, rule, season or barrier changes |
| Shell | `apps/activity/src/sims/evolution-readiness/shell/` | Our page around the unmodified upstream library: markup and styles (`shell.js`, `markup.js`, `shell.css`, `tokens.css`), the event log (`log.js`), the seed (`random.js`), the state hook `window.hazbotRun` (`run.js`), the redrawn charts and `window.hazbotGraph` (`charts.js`, `charts.css`, `charts-tokens.css`) and the sprite animation (`motion.js`). Bundle: `npm run build:sim -- evolution-readiness`; it copies nothing from the clone's `interactives/assets/` |
| Art | `assets/evolution-readiness/` | `art/` (SVG sources and `art.json`, the list of art ids), generator `scripts/er-art.mjs`, `sprites/` (rendered PNGs, atlases and `sprites.json`, committed), `icons/` (12 SVG icons). Contact sheets: `scripts/er-sheets.mjs`; the owner's before/after page and the sheets: `docs/completion/022-sheets/index.html` |
| Inventory and unit notes | `docs/sims/evolution-readiness/INVENTORY.md`, `docs/completion/022-ER0.md` ... `022-ER9.md` | Written |

**Absent by decision (plan K11; each is an optional adapter member left absent, never stubbed):** saved runs and exact
replay (`runCapture`, `runRecord`, `hazbotReplay`: three incarnations are driven by the pointer or keyboard in real time
and a record format for 24 incarnations is a product decision; the seed, the state hook and the digests are the base a
later plan needs); graph control and highlight (no panel to open, no per-cell hook); view control (2D, fixed view);
predicates, engine, facts, curriculum, statements, tours and starter vocabulary (the parallel session's, plan section 6).

**Left open for the owner:** seven incarnations are marked `reproducible: false` in `incarnations.json`
(`rabbit-controllable`, `rabbit-controllable-multi`, `hawk-controllable`, `grass-rabbits-variation`,
`dam-plants-rabbits-reverse`, `hawk-rabbit-snow`, `hawk-rabbit-brown`): each model's `window.onload` places its
starting agents with draws that K9 leaves to the browser's own `Math.random` (`docs/completion/022-ER3.md`; plan
section 13, "after ER3"). Drawing from the model's generator while `window.onload` runs would very likely fix it with
no patch and no model change, but that is a fourth context added to K9's three, and K9 is a decision.

## State after plan 023 (added 2026-12-09)

Plan 023 (`docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md`, branch
`evolution-readiness-curriculum`, which holds plan 022's branch merged at `ce5e2194`) added the Evolution Readiness
**curriculum** on the wildfire and flood pattern. Everything it wrote is **PROPOSED, NOT APPROVED** and the page
sequence is **PROVISIONAL** (no Concord export is on this machine: `docs/sims/evolution-readiness/inputs/STATE.json`
says `ABSENT`). Nothing is merged into `main`. The owner's page is `docs/completion/023-review/index.html`; the close
is `docs/completion/023-FINAL.md`.

| What | Path | State on 2026-12-09 |
|---|---|---|
| Pages | `apps/activity/src/sims/evolution-readiness/pages.json` (45: plan 022's 24 model pages, then 21 curriculum pages `a1p3` … `a10p9`, the real Concord page numbers, plan 028 RN); table `packages/contracts/src/sims/evolution-readiness-page-table.ts`; sequence `docs/sims/evolution-readiness/curriculum-provisional.json` (10 activities, four investigations `i1` … `i4`, open exploration on `a10p1`, `a10p2`) | Reconstructed from the published paper's activity list; `node scripts/er-curriculum-reconcile.mjs` diffs it against an export placed in `inputs/` |
| Curriculum object | `apps/activity/src/curricula/evolution-readiness/index.ts` (`evolution-readiness-000`), attached to the adapter through `sims/evolution-readiness/curriculum-members.ts` | Members: pages, statements (49), triads (26), claims (44, reading `er-fold`), wording, starters, glosses (none), questions (4; keyed `a101` … `a104`, plan 023 BG39), context, situations (one row). Every content member is in `drafts`: shown only with `drafts=1`. The questions member and the page tours are present only when the address carries `drafts=1` (BG40, BG44) |
| Authored stores | `docs/pedagogy/store/authored/*-evo.json`, `lesson-evolution-readiness.json`, `docs/pedagogy/store/proposed-statements-evo.json` | Generated tables are files of their own in `packages/contracts/src/` (`statements/evolution.ts`, `questions-evo.ts`, `scaffold-words-evo.ts`, `question-variables-evo.ts`, `triads-evo.ts`, `sign-wordings-evo.ts`, `claims/claim-map-evo.ts`, `claim-paths-evo.ts`, `claim-affordances-evo.ts`); no flood, wildfire, Connected Bio or Lab table changed (checked by `scripts/er-additive.test.mjs` until the merge into `main`, then retired) |
| Facts | `apps/activity/src/sims/evolution-readiness/facts/` (fold over the event stream), streams in `apps/activity/src/curricula/evolution-readiness/streams/` | Tested on plan 022's three captured streams unedited and on 21 synthetic ones |
| Situations reader | `apps/activity/src/engine/external/er-situations-reader.ts` | One statement card each time a run closes. The reader counts a pause as closing a run; the live card waits for a completed run (plan 023 BG43) |
| Reporting | `apps/activity/src/sims/evolution-readiness/reporting/` | Records are extracted and scored; not in the teacher dashboard, not weighed or replayed (plan 023 section 4, BG36) |
| Review URL | `/?sim=evolution-readiness&page=<id>&drafts=1&…` (the 21 URLs are on the owner's page) | No defaults profile (D15): the URL carries every switch |
| Browser specs | `apps/activity/e2e/ec-{pages,question,statements,open,tours}.spec.ts` | Run only through `tools/e2e/run-queue.sh`; results in `docs/completion/023-FINAL.md` |

**Not built, by decision (plan 023 section 4):** an engine, the opening, resource cards, the ladder, `openPages`,
companions, a defaults profile, Teacher Edition stores, the dashboard registration, curriculum pages for `dam-plants`,
`hawk-rabbit-snow` and `hawk-rabbit-brown`.

## State after plan 025 (added 2026-12-10)

Plan 025 (`docs/plans/2026-12-10-025-feat-evolution-readiness-replay-and-saved-runs-plan.md`, branch
`evolution-readiness-replay`, made from `main` at `88e78e345b57068129e0d7627a4817b81aec88ed`) gave Evolution Readiness
exact replay and saved runs. **This section supersedes the "Absent by decision" paragraph of "State after plan 022"
about saved runs and exact replay (`runCapture`, `runRecord`, `hazbotReplay`): all three now exist.** The close is
`docs/completion/025-FINAL.md`; each unit's note is `docs/completion/025-RP0.md` ... `025-RP9.md`. All new
student-facing wording is draft, shown only with `drafts=1`.

| What | Path | State on 2026-12-10 |
|---|---|---|
| Recorder | `apps/activity/src/sims/evolution-readiness/shell/record.js` (loaded after `run.js`); `window.hazbotRun.record()` | One record per episode (a load or a Reset to the next): `{format: "er-record/1", model, seed, build, episode, start, inputs, ticks, hashEvery: 10, hashes, startHash, running, speed}`. Inputs are stamped with the model step they landed on; pointer moves only where they act, one per step; the speed slider is a viewing fact, not an input. An episode begun at a Reset carries `start {via: "reset", rng, settings}` and `start.leftover` |
| Replayer | `shell/replay.js`: `window.hazbotReplay {ready, load, advance, ticks, read, id, used, reloadPage, checkpoint, restore}`, only in a frame opened with `replayMode=true` (`shell.js`) | Steps the model itself, applies each input at its tick inside `hazbotRandom.asInput`, compares every recorded hash and stops at the first that differs. A field input is dispatched against a fixed rectangle so a record replays at any frame scale. A `load` on a used page is refused; going back is a reload of the replay frame (BG9) |
| Checkpoints | `shell/replay-checkpoints.js` (the ids whose page offers `checkpoint` and `restore`); proven by `e2e/er-replay-checkpoints.spec.ts` | 22 of 24 incarnations; not `five-water-three-plants` and `field-three-plants-breed-true` (DOM the model made is not in a snapshot). Elsewhere the viewer keeps none and seeks backward by reload |
| Patch series | `patches/evolution-readiness/` is now **5** patches: `0005-hawk-timers-by-step.patch` makes the hawk's two `setTimeout` calls (wings 200 ms, the "+1" 1000 ms) counts of model steps (4 and 18). Patched HEAD `a85ed7897928aaa8131f97b1cc20c9a593dc3b6e` (pin `867018e52db0fbb886c4e8dc91b96006390d94c6` + 5); build string `er/867018e+5+022-ER2` | The "Patch series" row of "State after plan 022" is left as written there (4); this row is the current state. `vendor.js` is still never patched |
| Host hook and adapter members | `packages/sim-host/src/sims/evolution-readiness/run-hook.ts` (`erRunHook`, `ErRunRecord`, `packErRun`, `unpackErRun`); `apps/activity/src/sims/evolution-readiness/run-record.ts` (`erRunRecord`), `replay-view.ts`; wired in `adapter.ts` as `runCapture` and `runRecord` | The capability `saved-runs` is available for `evolution-readiness` (`apps/activity/src/curricula/capabilities.test.ts`). A save is `reproducible: false`, with a reason, when `incarnations.json` has `replay` not `exact`, or has `replayAfterReset` not `exact` and the run began at a Reset |
| Replay results | `fixtures/evolution-readiness/replay-matrix.json`; `apps/activity/src/sims/evolution-readiness/incarnations.json` fields `replay`, `replayRewind`, `replayAfterReset`, `replayCheckpoints` and their evidence lines; `shell/replay-matrix.test.ts` holds them to each other | `replay` exact on all 24 incarnations at seed 7; `replayRewind` exact on 24; `replayAfterReset` `none` on 7 in `incarnations.json` (6 in the matrix file; `docs/completion/025-FINAL.md` says why); `replayCheckpoints` true on 22 |
| Stop point on the statement card | `apps/activity/src/features/flood-statement.ts` (`stopPointOf`, `openStopPoint`, `memberStopPointRun`); the member flag `statementAcceptsStopPoint` in `apps/activity/src/curricula/evolution-readiness/index.ts` | A run the student has paused and not reset is accepted, and the card's choice is that run "as far as the stop", cited as `{kind: "runPoint", startedSeq, atSeq}`. Flood's, the Lab's and wildfire's cards are unchanged. This replaces plan 023 BG43's workaround |
| Saving | `apps/activity/src/evidence/saved.ts` (`START_NAMES` and `STOP_NAMES` gained `ModelStarted` and `ModelStopped`); `apps/activity/src/features/saved-runs.ts` (`momentStateOf`); `erRunRecord.momentState` | The owner's two answers at RP8 (2026-12-10, "1-yes; 2-state"). A save during a pause is a `moment` with pieces `picture`, `state`, `replay`; the attach control ties it to a claim with a stance; the viewer plays and seeks it and its `checked` entry says `exact` |
| Log | `shell/log.js`; `packages/contracts/src/sims/evolution-readiness.ts` (`ER_EVENTS`, now 13) | Every event carries `tick` and `phase` (`setup`, `running` or `paused`); `FieldPressed {x, y}` for a field press no other event names; `ModelStarted`, `ModelStopped` and `ModelReset` carry `state` (BG3). `SHELL_VERSION` stays `022-ER2`; `PATCH_COUNT` is 5 |
| Interventions | `apps/activity/src/sims/evolution-readiness/facts/interventions.ts` (`classifyIntervention`), `facts/fold.ts` (`ErFacts.interventions`); `reporting/extractor.ts` `erRunInterventions(record)` | Five classes: `setup`, `intervention`, `paused-change`, `tool`, `steer`. The count per run is a second reader beside the extractor, not a field on its items |
| Browser specs | `apps/activity/e2e/er-replay.spec.ts` (with `er-replay-inputs.ts`), `er-replay-checkpoints.spec.ts`, `ec-evidence.spec.ts`; `ec-statements.spec.ts` no longer presses Reset | Run only through `tools/e2e/run-queue.sh`; results in `docs/completion/025-FINAL.md` |

**Not realised, for the owner:** a card's title for a paused save ("Run {n}, stopped at {time}", BG1) and the viewer's
time as minutes and seconds (K13) each need an edit to shared code the plan does not name
(`features/saved-runs.ts` `cardModel`; `features/replay.ts` `hourOf`). Touch input on the field in a replay and engines
other than Chromium were not tested.

## State after plan 026 (added 2026-12-10)

Plan 026 (`docs/plans/2026-12-10-026-feat-evolution-readiness-card-title-film-time-and-picker-plan.md`, branch
`evolution-readiness-shared-edits`) closed three gaps plan 025 left in shared code, each through an optional hook that
only Evolution Readiness supplies. Wildfire, flood and the Lab take the paths they took before. The close is
`docs/completion/026-FINAL.md`.

| What | Path | State on 2026-12-10 |
|---|---|---|
| A saved card's own title | `SimRunCard.title?` in `apps/activity/src/evidence/run-record.ts`; asked first by `cardModel` in `apps/activity/src/features/saved-runs.ts`; supplied by `erRunRecord.card.title` (`erCardTitle`) in `apps/activity/src/sims/evolution-readiness/run-record.ts` | A paused save reads "Run {n}, stopped at {time}" (draft row `W16-title-stopped`, shown with `drafts=1`), the same words and the same time rule as the statement card's choice for that stop. Without `drafts=1`, or for a member with no `title`, the shared "Moment in run {n}" |
| The film's clock | `SimRunRecord.positionWords?` in `evidence/run-record.ts`; asked first by `apps/activity/src/features/replay.ts`; supplied by `erRunRecord.positionWords` (`erPositionWords`) | "{time} of {total}", minutes and seconds (row `W16-film-time`, **approved by the owner 2026-12-10**, the only approved row of this curriculum; shown with and without `drafts=1`). It read "Hour 0 of 0" before. Other simulations: "Hour h of H" as before |
| An open statement card follows the record | `apps/activity/src/features/statement.ts`, the record's subscriber | A card mounted with an `unfinishedRun` option is redrawn after any student event of the page's frame that changed its choices (it was a list of flood's and wildfire's event names, `CUTS`, now removed). After a Reset here, the "stopped at" choice is gone |
| How a row of this curriculum is approved | `evoOwnerApproval` in `scripts/pedagogy-scaffold-wording.mjs`; used by `checkEvoTable` and by `scripts/pedagogy-check.mjs` line E1 | Status `approved` only with `approvedBy.sheet` naming a file under `docs/completion/` that exists and contains "row <id>:" (and `approvedBy.answer` containing it). The one sheet so far: `docs/completion/026-OWNER-ANSWERS-2026-12-10.md`. Everything else of plan 023 D3 stands |

## State after plan 027 (added 2026-12-10)

Plan 027 (`docs/plans/2026-12-10-027-fix-evolution-readiness-replay-after-reset-plan.md`, branch
`evolution-readiness-after-reset`, made from `main` at `22c8193e`; merged into `main` on the owner's word by plan 028
unit M27, `docs/completion/028-M27.md`) measured, diagnosed and fixed the replay of Evolution Readiness runs that begin at a Reset. The close
is `docs/completion/027-FINAL.md`; each unit's note is `docs/completion/027-AR0.md` ... `027-AR5.md`. **This section
supersedes the "Replay results" row of "State after plan 025" where it says `replayAfterReset` is `none` on 7.**

| What | Path | State on 2026-12-10 |
|---|---|---|
| Measurement of runs begun at a Reset | `apps/activity/e2e/er-replay-after-reset.spec.ts` (run only through `tools/e2e/run-queue.sh`; `HAZBOT_ER_AR_WRITE=1` writes the fixture); `fixtures/evolution-readiness/after-reset-matrix.json` (`er-after-reset-matrix/1`) | 20 runs per model at seed 7, Reset at tick 60+7k, while running on even k and after Stop on odd k. All 24 models are exact on 20 of 20 (re-measured by plan 028 M27 with the shell closing message boxes at a Reset; `field-three-plants-breed-true` was 19 of 20 before) |
| Manifest rule | `apps/activity/src/sims/evolution-readiness/incarnations.json` `replayAfterReset`; `shell/after-reset-matrix.test.ts` | `exact` only at 20 of 20 in the fixture; otherwise `none` with the count and the cause in `replayEvidence`. `none` on no id since plan 028 M27 (`field-three-plants-breed-true` became `exact`; `docs/completion/028-M27.md`) on the owner's word ("Mark it as replaying exactly, yes.", 2026-12-11). To watch: `five-water-three-plants` showed one `afterReset: none` in 82 samples (tick 30 digest difference, `m27-rerun-b`); it stays `exact` |
| Cached Gaussian draw | `shell/record.js` (`gaussianOf`, `start.gaussian`), `shell/replay.js` (`toStart`, `setGaussian`), `packages/sim-host/src/sims/evolution-readiness/run-hook.ts` (`ErRunStart.gaussian`) | An episode begun at a Reset records the library's cached second Gaussian draw when there is one; the replayer restores it before its Reset. The record format is still `er-record/1`; the state hash is unchanged; records saved under plan 025 load as before |
| Info popup at a Reset | `shell/record.js` (`closeInfoPopup`, `watchReset`, `inField`) | The shell closes and removes the info popup at every Reset, on recording and replay pages (the owner's decision D7: the one change a student sees). A press on the popup's canvas is not a field press |
| Graph comparison (diagnostic) | `shell/replay.js` (`describeGraph`, `diffGraphs`, `describePage`); `shell/graph-diff.test.ts`; `apps/activity/e2e/er-replay-after-reset-diff.mjs` | Used by AR2 to name the differing state; not used at run time |
| Product test | `apps/activity/e2e/ec-evidence.spec.ts` | a10p1: a save after a Reset is `reproducible: true` and its film checks `exact`. a2p1: a save after a Reset is `reproducible: false` with its reason and no Replay |

Unchanged: five patches in `patches/evolution-readiness/`, `vendor.js` unpatched, build string `er/867018e+5+022-ER2`,
`replay` and `replayRewind` exact on all 24, `replayCheckpoints` false on the same two ids, the replay sha1
`63b903c0bc9c6e8f52d9b4518267c2f6a187923a` and flood H2 `cdd032f38a140ade9ff38dda8ef67aef774323b3`.
