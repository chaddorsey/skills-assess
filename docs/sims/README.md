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
| Pages | `apps/activity/src/sims/evolution-readiness/pages.json` (45: plan 022's 24 model pages, then 21 curriculum pages `a1p1` … `a10p2`); table `packages/contracts/src/sims/evolution-readiness-page-table.ts`; sequence `docs/sims/evolution-readiness/curriculum-provisional.json` (10 activities, four investigations `i1` … `i4`, open exploration on `a10p1`, `a10p2`) | Reconstructed from the published paper's activity list; `node scripts/er-curriculum-reconcile.mjs` diffs it against an export placed in `inputs/` |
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
