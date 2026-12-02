---
title: "feat: simulation adapter, flood as the second simulation, Connected Bio as the third"
type: feat
status: active
date: 2026-11-30
---

# feat: simulation adapter, flood as the second simulation, Connected Bio as the third

**This document governs.** A goal statement written from it (`docs/GOAL-SIMS-S0-S13.md`) is
a pointer; where the two differ, this document wins. It governs only units S0–S13. Plans
001–003 and plan 003's amendments 1–67 stay in force.

**This plan has been corrected once.** It was reviewed on 2026-11-30 by four reviewers
(coherence, feasibility, scope, adversarial) who read it against the code. The first draft
had units that could not run as written. The corrections, with their evidence, are in
"Corrections from review" near the end; the owner's four decisions from that review are
amendments 68–71 below. Read the remaining claims with that history in mind: anything
marked "not verified" has not been run.

**Milestone M3a, in one sentence:** on a private local surface, the same Hazbot page loads
wildfire or flood by key through one adapter each — every wildfire test that exists at the
baseline commit passing, flood with its events recorded, its runs derived, and Hazbot
looking at, ringing and pointing at flood's controls, tabs, graph line and map gauges.

**Milestone M3b, in one sentence:** the same page loads Connected Bio, built from its pin,
with the student's actions recorded and Hazbot looking at, ringing and pointing at five of
its controls.

M3a completes without M3b. A failure in S11–S13 does not block S0–S10.

## Start here

Paths are relative to `/Users/chaddorsey/Dropbox/dev/hazbot` (branch `main`, no remote).
Pins are in `upstream.lock.json`; clones are git-ignored under `upstream/<key>/`, made by
`npm run upstream:sync -- <key>`. Read in order:

1. `docs/HANDOFF-2026-11-29.md` — state at `b55eb9d`, map of the code, boundaries (§6),
   owner rulings (§7), watchwords (§10), how work is run (§11).
2. `docs/plans/2026-11-20-003-feat-pedagogical-engine-plan.md`, amendments 58–67.
   58 (what Hazbot may press), 59 (echo attribution) and 60 (pointing and the ring) are
   rules this plan relies on; 61–67 are the owner's rulings of 2026-11-30 that open it.
3. This plan.
4. `docs/research/generalisation/coupling-audit.md` — every source file classified, the
   adapter members (§2), the contracts rules (§3), the moves (§6). Cited as "AUDIT §n".
   This plan does **less** than the audit proposes; see K1.
5. `docs/sims/README.md` — the per-simulation layout rule.
6. `docs/sims/flooding-model/INVENTORY.md` and `CURRICULUM.md` — cited as "FLOOD §n".
7. `docs/sims/connected-bio-spaces/INVENTORY.md` and `CURRICULUM.md` — cited as "CBIO §n".
8. `docs/brainstorms/2026-11-30-saved-runs-requirements.md` — only so that this plan does
   not build it. Saved runs are plan 005, not yet written.

Terms. A **key** is a simulation's entry name in `upstream.lock.json`. A **page** is one
curriculum page that embeds a simulation. Wildfire's pages are called **rungs** in existing
code and fixtures (`apps/activity/src/rungs/`, `log-stream-rung1.jsonl`); a rung id is a
page id. The engine's support-ladder "rungs" (0–7) are a different thing and are not
touched here.

Progress is read from the unit checkboxes below, each unit's named tests, and
`docs/completion/S<n>.md`. A box is ticked only after the orchestrator has run that unit's
tests itself.

## Owner decisions from the review (Chad Dorsey, in session, 2026-11-30)

Numbered as amendments, continuing plan 003's sequence. Plan 005 used 72–76, and 77 is
below; later amendments to this plan start at **78**.

68. **Flood runs in our page early.** Flood is loaded and recorded straight after the
    registry and per-simulation build exist (S3), before the rest of the wildfire
    refactoring, so that a real second simulation shapes the adapter. Flood units may
    change the adapter interface and must record the change and its reason. Rejected:
    finishing all wildfire refactoring first (the interface would be designed from wildfire
    and documents); building flood as a duplicated page and extracting afterwards (a period
    of duplicated code and a larger extraction).
69. **Flood gets no thinking box in this plan, and that gap is recorded, not solved.** The
    saved-runs requirements place flood in slice 3 and need a thinking box to attach a run
    to. The thinking box's wording uses wildfire's variables, so a flood version is a
    pedagogy design question. Saved-runs slice 3 therefore needs a short brainstorm first.
    Rejected: splitting the adapter's engine member into "thinking" and "pedagogy" now,
    which would mean choosing flood's variables with no curriculum analysis behind them.
70. **Connected Bio is a separate milestone (M3b) and gets a small anchor table.** About
    five controls, reachable with no patch (CBIO §8), so that look, ring and point are
    exercised on a third simulation. Rejected: one milestone for all three (a Connected Bio
    failure would block flood); transport only (proves only rejection paths that unit tests
    cover); moving Connected Bio to a later plan.
71. **Computed pointing reach is not in this plan.** Flood uses the existing `reach()`,
    which scales offsets measured at 1440×900 by Hazbot's on-screen height and does not
    depend on the simulation. Pointing in flood and Connected Bio is verified at 1440×900
    only; a re-measure is owed if the clip, rig scale or camera changes (plan 003,
    amendment 60). Real geometry from the rig's hand node is a small plan of its own. The
    session's earlier claim that it had to precede flood pointing was wrong.

## Exceptions made by plan 005 (recorded here 2026-11-30)

77. **Plan 005 makes four listed exceptions to this plan's rules, and no others.** Plan
    005 (`docs/plans/2026-11-30-005-feat-saved-runs-wildfire-plan.md`, saved runs on
    wildfire) starts after this plan's S10 and may run beside S11–S13. K1 below says that
    under `apps/activity/src/engine/` only import lines may change, and gate B says a spec
    may change only in paths. Plan 005's section "Exceptions to plan 004" lists what it
    does instead: one new fold file under `engine/facts/`; a type-only widening in
    `engine/ladder/ports.ts`; wait computations that exclude intervals when its replay
    viewer is open; and a change to the slot interaction in `thinking.spec.ts`. No existing
    engine fixture's bytes and no `schema.json` bytes change, so gate C here is unaffected.
    An agent running S11–S13 that finds those changes on `main` is looking at plan 005's
    work, not at a violation. This note was added by the planning session, not by an owner
    ruling; the owner's rulings behind it are plan 005's amendments 72–76. Later
    amendments to this plan start at **78**, shared with plan 005's sequence.

## Amendments made during execution

78. **S4 and S6 may modify `apps/activity/src/sims/wildfire-model/adapter.ts`** (recorded
    2026-11-30 by the orchestrator, not an owner ruling). S4 creates wildfire's
    `run-lifecycle.ts` and `run-data.ts` and S6 creates its `layout.ts`, `predicates.ts` and
    `scripts.ts`; neither unit's Files list named `adapter.ts`, and S1 (commit `13be426`)
    made no slot files for them, so the new files could not be wired in. Evidence:
    `docs/completion/S1.md`. This adds the file to both lists under the rule in
    "Implementation units" ("a file a unit must touch that its list omits is added to the
    list in this plan, by amendment, before it is edited").
79. **S2 may modify `apps/activity/src/sims/wildfire-model/adapter.test.ts`, its fixture
    path line only** (recorded 2026-11-30 by the orchestrator, not an owner ruling). S1
    created the file after the audit, so AUDIT §5.2 does not list it; line 12 reads
    `new URL("../../../../../fixtures/", import.meta.url)` and gate A fails after the move
    unless it names `fixtures/wildfire-model/`. Rejected: a symlink at the old path or a
    vitest alias (both would make the move unreal).
80. **How K1's "import lines" is read for S2's fixture move** (recorded 2026-11-30 by the
    orchestrator, not an owner ruling; **flagged for the owner to confirm**). Under
    `apps/activity/src/engine/`, a line whose only change is the path of a module or of a
    fixture directory or file — an `import`, an `import.meta.glob`, or a `new URL(...)` /
    `readFileSync` of a fixture path — counts as an import line. Basis: S2's own Files list
    already says of `engine/external/library.ts` that its "glob path is an import line
    under K1", AUDIT §5.2 lists the `fixtures/engine/` reads among what the move must fix,
    and gate B lets a spec change a fixture path. The five lines found at `9195f89`:
    `engine/external/snapshot.test.ts:108`, `engine/facts/fixtures.test.ts:15`,
    `engine/policy/causal.test.ts:27`, `engine/policy/explain.test.ts:16`,
    `engine/state/fixtures.test.ts:19`. Also changing import lines only:
    `engine/external/world.testkit.ts`, `engine/facts/edges.test.ts`, `parts.test.ts`,
    `setup.test.ts`, `engine/state/no-score.test.ts`, `state.test.ts`,
    `engine/index.test.ts` (13 engine files in all, not the audit's "about 18"). No
    token other than the path may change on such a line; comments under `engine/` that
    name old paths stay as they are. The moved helpers `fixtures/engine/generate.ts` and
    `load.ts` import the app by relative path and so change by one `../` each; S2's
    verification "only renames for fixture files" therefore means: every fixture **data**
    file is a 100% rename, and those two code files are renames whose only edits are
    import paths. Gate C guards the bytes either way. **Confirmed by the owner (Chad
    Dorsey, in session, 2026-11-30).**
81. **Owner ruling (Chad Dorsey, in session, 2026-11-30): S2 edits the frame URL path in
    two assertions.** `apps/activity/e2e/sim-boots.spec.ts:36` and
    `upstream-contract.spec.ts:41` assert the iframe `src` with
    `toMatch(/^\/sim\/index\.html\?preset=plainsTwoZone&/)`. Measured at S2: `sim-boots`
    failed there at load 11.9 with Received
    `"/sim/wildfire-model/index.html?preset=plainsTwoZone&…"`. The review's count ("six
    specs, seven lines") found only the `includes("/sim/index.html")` frame-finder lines.
    The S2 agent stopped on this as the bail-out "a gate B spec can only pass by changing
    an assertion's expected value", and the orchestrator reported it without deciding. The
    approved edit on those two lines is exactly `^\/sim\/index\.html\?` →
    `^\/sim\/wildfire-model\/index\.html\?`; the rest of each regex, including the
    parameters it pins, stays. No other assertion's expected value may change under this
    ruling.
82. **Owner ruling (Chad Dorsey, in session, 2026-11-30): S2 may add one import line to
    `scripts/index.js`.** On Node 24, gate A's `node --test scripts/` resolves to
    `scripts/index.js`, which imports each test file by name; without
    `import './build-sim.test.mjs';` S2's new script test is not part of gate A (it does
    run under `npm run test:scripts`).
83. **S3 and S12 may update the list of known simulations in two unit tests this plan
    itself created** (recorded 2026-11-30 by the orchestrator; **confirmed by the owner
    on 2026-11-30**). Registering a simulation in `apps/activity/src/sims/index.ts`
    (which S3's and S12's Files lists require) changes `simByKey("nope")`'s `known` list
    and message. Five assertions pin the one-simulation list:
    `apps/activity/src/sims/registry.test.ts:31` and `:32` (written by S1) and
    `apps/activity/src/sim-frame.test.ts:89`, `:100`, `:101` (written by S2). Neither file
    exists at the baseline `b6df0f4`, so they are not among the tests Q2 protects ("every
    test that exists at the baseline"), and they are unit tests, not gate B specs, so the
    bail-out "a gate B spec can only pass by changing an assertion's expected value" does
    not apply. The S3 agent stopped and reported instead of editing. Permitted edit, on
    those lines only: S3 changes `["wildfire-model"]` to
    `["wildfire-model", "flooding-model"]` and `Known simulations: wildfire-model.` to
    `Known simulations: wildfire-model, flooding-model.`; S12 appends
    `connected-bio-spaces` the same way. Wildfire stays first, so the default is
    unchanged. Rejected: a second, hidden registry for flood (the registration would not
    be real). Later amendments start at **84**.
84. **S4 may add one property to the `createRecord` call in
    `apps/activity/src/features/actions.ts`** (recorded 2026-11-30 by the orchestrator;
    **confirmed by the owner on 2026-11-30**). The file is not in S4's Files list. The
    permitted edit is one added line in the existing call at lines 100–103:
    `runLifecycle: ctx.sim.runLifecycle ?? null,`. Nothing else in the file may change.
    Reason: `apps/activity/src/evidence/record.ts:105` hard-codes wildfire's run tracker,
    and the record uses it to emit `abandoned`. K6 gives the lifecycle to the adapter, and
    S4's scenario "an adapter with no `runLifecycle` yields zero runs and no `abandoned`
    entry" needs `record.ts` to take the lifecycle as an option; the only live call site
    is this one. This is not a bail-out condition: the file is not under `engine/`, not
    `packages/stage`, and not a gate B spec. The S4 agent stopped and reported before
    editing anything. Rejected: (a) default to wildfire's tracker when the option is
    absent — a live flood page would then record `abandoned` by wildfire's rules, which K6
    contradicts for a start after a natural end; (b) have `record.ts` look the adapter up
    from the registry — a hidden default-to-wildfire lookup of the kind K3 rejects, and it
    pulls the registry into the engine test kit's imports; (c) pass the lifecycle through
    `evidence/store.ts` — also outside S4's list, and a larger change.
85. **A unit that attaches a member to the wildfire adapter may remove that member's name
    from the "not supplied yet" list in
    `apps/activity/src/sims/wildfire-model/adapter.test.ts`** (recorded 2026-11-30 by the
    orchestrator; **confirmed by the owner on 2026-11-30**). S1 wrote the test at lines
    110–114, titled "leaves absent, not stubbed, what S1 does not supply yet (K7)". It
    asserts that `runData`, `graphRead`, `graphControl`, `regions`, `highlight` and
    `camera` are absent from `wildfireAdapter`. K5 and amendment 78 have S4 attach
    `runData`, so the assertion fails for `"runData"` and gate A fails. Permitted edit:
    on line 111, remove the name of each member the unit attaches (S4: `"runData"`), and
    on line 110 replace "S1" in the title with the unit's own name. Nothing else in the
    file may change. The unit must add, in a test file of its own, an assertion that the
    member is present. The same permission applies to later units that attach
    `graphRead`, `graphControl`, `regions`, `highlight` or `camera` to wildfire. This is
    not a bail-out condition, for the reasons amendment 83 gives: the file does not exist
    at baseline `b6df0f4`, and it is a unit test, not a gate B spec. The S4 agent stopped
    and reported before editing. Rejected: leaving wildfire's `runData` off the adapter so
    the test keeps passing — it contradicts K5 ("each simulation supplies `runData`") and
    leaves the adapter not describing wildfire.
86. **S5 and S9 may make the amendment-85 edit in flood's adapter test** (recorded
    2026-11-30 by the orchestrator; **confirmed by the owner on 2026-11-30**). S3 wrote two
    "not yet" tests in `apps/activity/src/sims/flooding-model/adapter.test.ts`: at line
    112, "supplies none of the capabilities S3 does not build (K7: absent, not stubbed)",
    whose list on line 113 names `runLifecycle`, `runData`, `graphRead`, `graphControl`,
    `regions`, `highlight`, `camera`, `predicates`, `scripts` and `engine`; and the test
    after it, "has an empty layout and vocabulary until S9 fills them…". S5 fills
    `run-lifecycle.ts` and `run-data.ts`, and S9 fills `layout.ts` and the vocabulary
    tables, so those assertions fail when the units do their listed work. Permitted
    edits: S5 removes `"runLifecycle"` and `"runData"` from the list on line 113 and
    replaces "S3" in that test's title with "S5"; S9 removes from the same list each
    member it attaches, and replaces the two `toEqual` assertions of the empty layout and
    vocabulary with assertions of what S9 fills (keeping the K3 check that every layout id
    is in the vocabulary). Nothing else in the file may change, and each unit asserts the
    member's presence in a test file of its own. Not a bail-out condition, for amendment
    83's reasons: the file does not exist at baseline `b6df0f4` and is not a gate B spec.
87. **S5 may replace `floodAdapter` with a lifecycle-less stand-in in three tests S4
    wrote** (recorded 2026-11-30 by the orchestrator; **confirmed by the owner on
    2026-11-30**). S4 used `floodAdapter` as its example of "an adapter with no run lifecycle",
    because at S4 flood had none. S5's listed work gives flood a lifecycle, so three S4
    tests fail (measured in the S5 worktree: `npx vitest run` in `apps/activity` gives 3
    failed, 1007 passed): `apps/activity/src/evidence/runs.test.ts:108–119` ("an adapter
    with no runLifecycle: zero runs, and no abandoned entry on a restart mid-run"), and
    `apps/activity/src/features/inspector/model.test.ts:221–224` and `:245–246` (the
    no-lifecycle empty state). Permitted edit, in those three tests only: declare in the
    test file an adapter that is `floodAdapter` without `runLifecycle` and `runData`, and
    use it where `floodAdapter` stood. No expected value changes and each test keeps its
    meaning. Not a bail-out condition: both files were written or extended by S4 for
    these tests, the tests do not exist at baseline `b6df0f4`, and neither is a gate B
    spec. The S5 agent stopped and reported before editing. Rejected: rewriting the tests
    to expect flood's lifecycle (they would then test something else, and the
    no-lifecycle case would lose its tests until S12 adds Connected Bio).

88. **S7 may modify `apps/activity/src/sims/wildfire-model/adapter.ts`, and the capability
    gating S6 left for S7 is applied by the orchestrator after wave 5 merges** (recorded
    2026-11-30 by the orchestrator; **confirmed by the owner on 2026-11-30**). Two gaps in S7's
    Files list, found by reading `docs/completion/S6.md` ("For S7") before S7 started.
    (a) S7 makes graph reading and camera access come from the adapter, which means
    attaching `graphRead` and `camera` (and the vocabulary object K3 names) to
    `wildfireAdapter`; `adapter.ts` is not in S7's list. This is the same gap amendment 78
    closed for S4 and S6, and amendment 85 already covers the matching test edit.
    (b) S6 recorded that `CAPABILITY_NEEDS` in `apps/activity/src/features/actions.ts` must
    gate `view` and `restoreView` on `camera`, and graph targets on `graphRead`, in the
    change that attaches those members. S7's list says `features/actions.ts` is "Not
    modified" because S8 edits it in the same wave. So S7 does not touch that file; after
    S7 and S8 are both merged the orchestrator makes that one change (the
    `CAPABILITY_NEEDS` table and the graph-target refusal, with a test in
    `apps/activity/src/realisers/capabilities.test.ts`) and re-runs gates A and C before
    S9 starts. Not a bail-out condition: no patch, no engine change, no gate B expected
    value. Rejected: letting S7 edit `features/actions.ts` outside the `pulse` path (the
    plan forbids it to keep the two parallel units from colliding); leaving the gating
    out (flood and Connected Bio would then reach wildfire's camera code instead of being
    refused with a reason).

89. **S8 may add corner radii to the bridge's anchor lookup** (recorded 2026-11-30 by the
    orchestrator; **confirmed by the owner on 2026-11-30**). S8 must copy the target's four
    corner radii, and its Files list holds only `features/ring.ts`, `ring.test.ts` and the
    `pulse` path of `features/actions.ts`. The page cannot read them: `AnchorLookup`
    (`packages/contracts/src/bridge.ts:29-31`) carries a rectangle only, `anchorRect`
    (`packages/sim-host/src/bridge/anchors.ts`) returns only `getBoundingClientRect()`,
    and `packages/sim-host/src/bridge/plain-data.test.ts` forbids anything but
    `reach-in.ts` from touching the iframe's document. The S8 agent stopped and reported
    before writing code. Permitted, and nothing wider: an optional
    `radii: [topLeft, topRight, bottomRight, bottomLeft]` (CSS pixels) on the found branch
    of `AnchorLookup`; filling it in `anchors.ts` from the element's computed style (through
    `reach-in.ts` only if the plain-data rule requires it); unit tests for it beside those
    files. Existing assertions keep their values. S7 edits the same two files in the same
    wave; the orchestrator resolves the merge. The reload scenario is met by the existing
    poll (a reloading simulation has no target for seconds); the bridge gets no reload
    hook, and S8 records that a reload that restores the target within one poll would be
    missed. Not a bail-out condition. Rejected: a fixed radius (contradicts S8's first
    scenario); S8 reading the iframe from the page (breaks the plain-data rule); handing
    the bridge edit to S7 (S8 could not then test its own ring against real radii).

90. **S7 may edit the three call sites that hand the adapter to the bridge, the LARA host
    and the dispatcher** (recorded 2026-11-30 by the orchestrator; **confirmed by the
    owner on 2026-11-30**). The S7 agent stopped before any edit and reported that its Files list
    omits them. Evidence at `fdfd1cc`: the bridge is created only at
    `apps/activity/src/main.ts:82` (`createBridge(frame)`), with the iframe alone; the
    interactive name is hard-coded in `packages/sim-host/src/lara/messages.ts:92` and
    reaches it through `packages/sim-host/src/lara/host.ts:141`, whose options
    (`host.ts:40-46`) have no name field, the host being created at `main.ts:66`; the
    dispatcher is built only at `apps/activity/src/features/actions.ts:682` and
    `DispatcherOptions` carries nothing simulation-specific. Permitted, and nothing wider:
    (a) `apps/activity/src/main.ts`, the `createLaraHost` and `createBridge` calls only;
    (b) `packages/sim-host/src/lara/host.ts`, an option for the interactive name passed
    through to `initInteractive`;
    (c) `apps/activity/src/features/actions.ts`, one added property in the
    `createDispatcher` call that passes the adapter's vocabulary. This narrows the "Not
    modified" line in S7's Files and amendment 88's rejection: S8 edits only the `pulse`
    path, a different part of the file, and the orchestrator resolves the merge.
    Amendment 88(b) (the `CAPABILITY_NEEDS` gating by the orchestrator) stands;
    (d) `packages/contracts/src/sim.ts`, where S7 needs `SimVocabulary` to change, with the
    reason recorded in `docs/completion/S7.md` (S1's text already allows later units to
    amend `sim.ts` under amendment 68).
    The dispatcher's vocabulary option is optional, and a dispatcher made without it uses
    the existing wildfire-bound `validateRequest`. That is K3's own rule ("the existing
    exports stay, bound to wildfire, so engine callers and existing tests are untouched"),
    not the module-level default K3 rejects: the page always passes the adapter's
    vocabulary. `createBridge` takes the simulation's parts as a required argument, and the
    sim-host tests that call it with the iframe alone are changed to pass wildfire's parts
    with no expected value changed. The metric "wildfire's validator rejects a flood
    anchor" is tested with the literal id `start-stop-button` (flood's test id, FLOOD §5),
    after asserting it is absent from wildfire's table, because flood's contracts table is
    empty until S9. Not a bail-out condition. Rejected: sim-host working out the key from
    the frame's URL (the second registry amendment 83 rejects); deferring all wiring to the
    orchestrator (the bridge would default to wildfire in between, and S7 could not run
    `upstream-contract` or `graph` against its own change).

91. **Three more narrow edits for S7** (recorded 2026-11-30 by the orchestrator;
    **confirmed by the owner on 2026-11-30**). The S7 agent stopped a second time, before writing code.
    (a) `apps/activity/src/sims/wildfire-model/layout.ts`: add wildfire's region locator
    (from `packages/sim-host/src/sims/wildfire-model/`) to `wildfireSurface.regions`,
    keeping `standBeside`. Reason: S6's test
    `apps/activity/src/realisers/capabilities.test.ts:223` pins
    `wildfireAdapter.regions` to that object by identity, so the locator cannot be attached
    in `adapter.ts`. The `graphControl` and `highlight` descriptors stay as they are
    (`capabilities.test.ts:230` reads their `patch` and `hook` fields).
    (b) `packages/sim-host/package.json`: one added `exports` entry,
    `"./sims/*": "./src/sims/*/index.ts"`, so that an adapter can import a simulation's
    readers without the package root. Measured by the S7 agent: importing
    `@hazbot/sim-host` in a node Vitest fails with `ReferenceError: window is not defined`
    (the root re-exports `lara/host.ts`, which loads `iframe-phone`), and the subpath
    without this entry fails in `tsc` with `TS2307`. Rejected: a relative import from
    `apps/activity` into `packages/sim-host/src` (crosses the package boundary).
    (c) `apps/activity/src/features/script.ts`: the `parseScript` call (line 53 at
    `d43468e`) passes the adapter's vocabulary, once S7 has made the parser take one.
    Without it a flood script naming flood anchors is rejected, and the call site is in
    neither S7's nor S9's list.
    Not a bail-out condition.

92. **The orchestrator re-points one S6 test at a stand-in adapter after S7 merges**
    (recorded 2026-11-30 by the orchestrator; **confirmed by the owner on 2026-11-30**). S7
    makes the page's dispatcher validate with the adapter's own vocabulary (K3, amendment
    90(c)), and validation runs before a capability refusal. S6's test "flood: every
    graph, region, highlight and hold action is refused naming its capability…"
    (`apps/activity/src/realisers/capabilities.test.ts:305` on branch `s7` at `9bff2e8`)
    sends flood ten actions written with wildfire's names (`zone1`, `burned`,
    `start-button`, `sim.runStarted`). Flood's vocabulary is empty until S9, so five of
    the ten are now rejected by the validator (`invalid-parameter`, `unknown-target`)
    before the capability check, and the test fails (measured by the S7 agent: 1 failed,
    1069 passed in `apps/activity`). Every action is still rejected and nothing is
    pressed. Permitted edit, in that test only: use an adapter declared in the test file
    that is `floodAdapter` with wildfire's vocabulary, so the ten actions are valid words
    and reach the capability check. No expected value changes; the test keeps its meaning
    (an adapter without the capabilities refuses, naming the capability). The orchestrator
    makes it in the same commit as amendment 88(b). Not a bail-out condition: the test
    does not exist at baseline `b6df0f4` and is not a gate B spec. Rejected: changing the
    five expected reasons (an expected value would change, and the capability refusals
    would lose their test); checking capabilities before validation in the dispatcher
    (reorders the pipeline the dispatcher documents, for a test's sake). The S7 agent
    left the file alone and reported.

93. **S12 may add Connected Bio's tables to the three vocabulary unions in
    `packages/contracts/src/actions.ts`** (recorded 2026-11-30 by the orchestrator;
    **confirmed by the owner on 2026-11-30**). S7 made `AnyAnchorId`, `RegionName` and `GraphSeries`
    unions across simulations, written out in `packages/contracts/src/actions.ts`
    (`docs/completion/S7.md`, "Gap for S12"). Flood's tables are already in the unions and
    start to contribute when S9 makes them `as const`; Connected Bio's are not, and
    `actions.ts` is not in S12's Files list. Permitted: the three union lines, and the
    import they need. No other change to that file. Not a bail-out condition.

94. **Edits S9 needs outside its Files list, and two rulings on its scope** (recorded
    2026-11-30 by the orchestrator; **confirmed by the owner on 2026-12-01**; the owner's
    confirmation records point (f) as a known failure and is not a ruling on it). The S9 agent
    stopped before writing code and reported six points; nothing was committed.
    (a) `apps/activity/src/realisers/highlight.ts`, `describeRegion` (line 56 on branch
    `wave5`): one added `default` case. It is an exhaustive `switch` over `RegionName`;
    once flood's region names are `as const` the union widens and `tsc` fails in
    `apps/activity` (measured by the S9 agent: `TS2366` at `highlight.ts(56,49)`).
    Wildfire's words do not change.
    (b) Tests that pin flood's emptiness: in
    `apps/activity/src/realisers/capabilities.test.ts` (the flood cases near lines 50, 168,
    208 and 318 on `wave5`) and
    `apps/activity/src/sims/wildfire-model/bridge-members.test.ts:40-43`, S9 may use a
    stand-in declared in the test file: `floodAdapter` without `graphRead`, `regions`,
    `camera` and `scripts`, with the empty layout `{barControls: [], panel: null}`. No
    expected value changes; S9 asserts flood's new members in its own tests. Same pattern
    as amendments 87 and 92.
    (c) `apps/activity/src/features/actions.ts`, `standingSpot`: **only if a measurement
    in the real build shows it is needed.** The agent computed, from plan 003 amendment
    60's reach numbers, that the existing rule leaves the hand about 74 px from a bar
    control and 56 px from a gauge; that is arithmetic, not a measurement, and wildfire's
    `geometry.spec.ts` passes with the same rule. S9 first fills flood's layout and
    measures. If the hand is then outside the scenario's distance, S9 may add a standing
    rule driven by optional fields of the simulation's layout, leaving every wildfire path
    unchanged (gate B's `geometry`, `view`, `hazbot-on-surface` and `m2` are the check).
    (d) `apps/activity/src/features/actions.ts`, `CAPABILITY_NEEDS` and `hasCapability`:
    **Hazbot does not move flood's camera in this plan.** Attaching `regions` and `camera`
    to flood (needed to project a gauge) would switch on `view` and `restoreView`, which
    move the simulation's camera through the patched controls. That is no press, but no S9
    scenario covers it and it would change what the student sees in flood. Flood's camera
    member is marked read-only and `view` and `restoreView` are refused on such a
    simulation with a reason saying so; S9 makes that edit and tests it. Reversible by the
    owner later. Rejected: implementing the camera write untested.
    (e) The gauge's height: S9 accepts the bridge's existing world mapping (the gauge as a
    region with a fractional centroid) and records the error it measures; the agent
    estimates about 1.2 px top-down and 8.5 px at an 81° tilt, inside the 40 px metric. No
    per-simulation world mapping is added to `packages/sim-host/src/bridge/projection.ts`.
    (f) The scenario "the hand within `HAND_GAP` + 4 px of each bar control and Hazbot's box
    intersects no bar control": the agent computes that both cannot hold for most of
    flood's bar (controls 0–21 px apart in S3's rectangles). S9 measures it in our page. If
    both cannot hold, that scenario fails with the measurements written down and the rest
    of S9 proceeds; the wording is not changed by the unit. It is not among the goal
    statement's S9 metrics (rings within 4 px; hand within 40 px of the graph line and of
    `gauge-1`; nothing pressed).
    (g) The stale comments in `apps/activity/src/sims/flooding-model/adapter.ts` (header
    and lines 66–68) may be corrected; comments only.
    None is a bail-out condition: no patch beyond K10's, no engine change, no gate B
    expected value, no press.
95. **Three edits made by the orchestrator when merging S9 and S12** (recorded 2026-12-01
    by the orchestrator; **confirmed by the owner on 2026-12-01**). None is a bail-out condition:
    no patch, no engine file, no `packages/stage` file, no expected value loosened.
    (a) `apps/activity/src/sims/flooding-model/adapter.test.ts`: the assertion
    `expect(SIM_KEYS).toEqual(["wildfire-model", "flooding-model"])` gains
    `"connected-bio-spaces"`, because S12 registers the third key (S12 could not edit the
    file while S9 owned it; S12's gate A had this one failure at line 98).
    (b) `apps/activity/src/features/actions.ts`: an optional layout field `reachControls`,
    read only in `standingSpot`'s control branch, set only by
    `apps/activity/src/sims/connected-bio-spaces/layout.ts`. With it Hazbot stands to a
    control's left with the hand `HAND_GAP` short of the control's left edge at its
    mid-height (to its right when the page has no room on the left). Evidence that it was
    needed: S12's `cbio-actions.spec.ts` runs measured the hand 71.6-73.1 px from the
    toolbar buttons and 25.5-30.3 px from the left-panel anchors against a limit of
    `HAND_GAP` + 4 = 16 px, because the default control rule (feet at `control.x - 40`,
    `control.y - 6`) was written for wildfire's bottom bar. Wildfire and flood do not set
    the field and their paths are unchanged. Rejected: changing the default control rule
    (would move Hazbot on wildfire and put gate B's expected positions at risk); setting
    flood's `reachPoints` on Connected Bio (that branch is reached only for points on no
    control); leaving `cbio-actions` failing (a fix inside the page surface existed).
    (c) `apps/activity/e2e/cbio-actions.spec.ts` reads Hazbot's hands only after the point
    pose stops moving (neither hand moves more than 0.5 px across three looks 250 ms
    apart, 15 s at most), the same wait `flood-actions.spec.ts` uses. Evidence: S12's run 2
    read hand offsets from the feet of (42, -30) and (27, -23) px on some anchors and
    (60..62, -67..-76) px on others, i.e. some reads were mid-raise. The limit of
    `HAND_GAP` + 4 px is unchanged.

96. **`m1.spec.ts` is no longer an expected metric** (decided by the owner on 2026-12-01,
    in the owner's words: "We can leave m1 failing and remove it as an expected goal
    metric"). `apps/activity/e2e/m1.spec.ts` fails at line 83 (expected 321 or about
    1949, received 0) on every run since baseline `b6df0f4`: 10 of 10 solo runs in
    `docs/completion/S0.md`, and 0 of 3 in every gate B run recorded in
    `docs/completion/S2.md` to `S8.md`. From this amendment on, gate B is the other twelve
    specs; wherever a unit's verification lists `m1`, read it as "run and record, not
    required to pass". The spec file stays in the repository unchanged and is not fixed,
    skipped or deleted. Rejected: counting the failure as a pass under S0's
    one-of-three rule (it never passed once); editing the expected value at line 83 (a
    bail-out condition).

97. **Hazbot may cover flood's bar while it points at a bar control** (ruled by the owner
    on 2026-12-01, in the owner's words: "Allow covering for now"). This answers
    amendment 94(f). The owner was offered three options: accept the miss (hand 58-73 px
    from the control); show a ring instead of pointing (already within 4 px); or let
    Hazbot's body stand over the bar. The owner chose the third, "for now", so it is
    open to change. Commit `ab35400`:
    (a) `apps/activity/src/sims/flooding-model/layout.ts`: `floodLayout` gains
    `reachControls: true`, the standing rule amendment 95(b) built for Connected Bio
    (`apps/activity/src/features/actions.ts`, `standingSpot`; only a comment changes
    there).
    (b) `apps/activity/src/sims/flooding-model/adapter.test.ts`: the pinned layout gains
    `reachControls: true`.
    (c) `apps/activity/e2e/flood-actions.spec.ts`, the bar-control test: the clause
    "Hazbot's box intersects no bar control" is no longer asserted (the covered controls
    are still measured into the notes), and the test sends `goHome` between controls, as
    `cbio-actions.spec.ts` does. The hand limit, `HAND_GAP` + 4 = 16 px, is unchanged.
    **Result: the test still fails, on the hand clause.** Run `a97-bar-2` (2026-12-01):
    `rain-intensity` 9.6 px, `rain-duration` 12.1, `starting-water-level` 14.4,
    `restart-button` 14.4, `start-stop-button` 10.0 pass; `reload-button` 24.7 px and
    `time-slider` 24.0 px fail. Hazbot's box covers one or two neighbouring controls at
    every control but `rain-intensity`. Diagnosis, measured not fixed: the held point
    pose ends in one of two states. In the five passing cases the pointing hand is
    62-63 px right of the feet and 66-75 px above them; in the two failing cases it is
    48.4 px right and 54-55 px above. Without `goHome` between controls (run
    `a97-flood-actions-1`) every control after the first ended in the short state
    (23.0-26.6 px). The pose is played by `packages/stage/src/character.ts`
    (`pointAt`, `play`), which this plan does not allow to change; why it ends short is
    not established. S9 therefore stays unticked. Rejected: raising the 16 px limit
    (a loosened metric); a retry loop in the test until the long pose appears (hides
    what a student would see).

98. **The short point pose is an open item, and does not block S9, S10 or the goal**
    (decided by the owner on 2026-12-01, in the owner's words: "Fine with 97. Leave the
    short pose as an open item for investigation after completion; don't block the goal
    on the remaining pose misses."). The owner has read amendment 97 and its result. The owner
    read this amendment as written and confirmed it on 2026-12-01 ("Amendment 98 is okay").
    `apps/activity/e2e/flood-actions.spec.ts` stays as it is and keeps failing its
    bar-control test (5 of 7 controls within 16 px; `reload-button` 24.7 px and
    `time-slider` 24.0 px in run `a97-bar-2`); the limit is not raised and the test is
    not skipped. Wherever a unit's verification says `flood-actions` passes, read it as
    "8 of 9 pass; the bar-control test is run and recorded, not required to pass". S9 and
    S10 may be ticked with that failure recorded. The investigation (why the held point
    pose in `packages/stage/src/character.ts` ends with the hand 48 px from the feet
    instead of 62-63 px) is for after plan 004 and is listed in the handoff; it is not
    authorised to change `packages/stage/` under this plan.
99. **Amendment 98 extends to the `gauge-1` and graph-line hand distances** (decided by
    the owner on 2026-12-01, by choosing the option "Extend amendment 98" when asked
    how to proceed; the other options offered were to lift the freeze on
    `packages/stage` and investigate, and to leave S9 failing). Evidence, in
    `docs/completion/M3a.md`, "Reruns on `ab35400`" and "Third whole-file run and a pose
    probe": in three whole-file runs of `apps/activity/e2e/flood-actions.spec.ts` on
    `ab35400` the `gauge-1` test passed 1 of 3 (50.9 and 53.0 px against 40) and the
    graph-line test 1 of 3 (154.3 and 423.2 px against 40); a probe showed the held
    point reach 62 px right of the feet and later fall to 22.3 px with the feet
    still. The spec stays as it is: no limit is raised, no wait lengthened, no retry
    added, and the two tests may fail. S9 stands on the ring tests (4 px), the `lookAt`
    test, the rejection tests and "nothing pressed", which passed in all three runs.
    The lost hold is an open defect, visible to students, whose likely place is
    `packages/stage` (frozen by this plan); fixing it is separate work that needs the
    owner's leave. Rejected: lifting the freeze now (a peer session is working on the
    family in that area).

100. **The lost point hold is fixed in `packages/stage` (owner's leave, 2026-12-01).** The owner asked for
     the fix ("Can you do the point-hold fix so we can push that in as well?"), which lifts this plan's
     freeze on `packages/stage` for this change only. Cause, found by a unit test that reproduces it
     (`packages/stage/src/hold.test.ts`), with no browser: a held point that begins while a move is still
     flying loses its facing to the flight. The flight calls `faceToward` every frame, and within 30 px of
     the destination that turns Hazbot to face the viewer. The arrival settle then also resets the facing
     to the front and, for a walk, fades the idle base back in over the held clip. The hand ends near the
     body, which is the 22.3 px and 48.4 px readings in `docs/completion/M3a.md`. A point can begin
     mid-flight because the dispatcher abandons a realiser after 20 s (`DEFAULT_MAX_REALISE_MS`), so under
     a stalled page the next queued action starts while the move still runs, which is why the failures
     appeared only under load. Fix (`packages/stage/src/character.ts`): while a one-shot is held, the
     flight does not steer the facing, and the arrival swaps the base to idle underneath the hold without
     fading it in (`setBaseUnderHold`); `release()` fades idle back in as before. The three new tests failed
     before the change and pass after it; stage unit tests 336 passed, activity 1121 passed and 2 skipped.
     The e2e evidence (`flood-actions.spec.ts`, three whole-file runs, gauge-1 and graph-line within the
     spec's 40 px limit) is recorded in `docs/completion/point-hold.md` after the run. Amendments 98 and 99
     stand until then.

## Problem frame

Hazbot was built against one simulation. Of 107 non-test source files, 50 are generic, 4
are shared with flood-like simulations, 38 are a generic mechanism with wildfire constants
inside, and 15 are wildfire-only (AUDIT §0). The owner wants the same companion on two
more. Flood (`flooding-model`) has wildfire's stack and log pattern but no zones, a tabbed
side panel instead of a sliding graph panel, and a different camera control (FLOOD §5, §6,
§9). Connected Bio (`connected-bio-spaces`) has no event log, no 3D view, and a run in only
one of its three reachable spaces (CBIO §4, §5, §9).

There is no source catalog or student data for flood or Connected Bio of the kind
wildfire's policy rests on. So this plan carries the **transport, the evidence record, run
derivation and the avatar's actions** to the new simulations and leaves the pedagogical
engine on wildfire alone.

## Requirements trace

There is no requirements document. These come from the owner's request of 2026-11-30, plan
003 amendments 61–67, and amendments 68–71 above.

- Q1. One page, three simulations, chosen by key; one adapter per simulation.
- Q2. Wildfire's behaviour is unchanged, with one named exception (the ring, S8). Every
  test that exists at the baseline passes. Test files change only where a unit's Files list
  names them, and an existing assertion's expected value never changes.
- Q3. Flood: events recorded with attribution, runs derived, and look, ring, move and point
  work on its controls, tabs, graph line and map gauges.
- Q4. Connected Bio: builds from the pin, loads, student actions recorded, and look, ring
  and point work on five controls.
- Q5. Rings stay our own code and adopt the coach-marks patterns (plan 003, amendment 66).
- Q6. Per-simulation folders keyed by `upstream.lock.json` (`docs/sims/README.md`).
- Q7. What this plan leaves for saved runs is stated, not assumed: see "What plan 005 must
  add".

## Scope boundaries

- **No pedagogy for flood or Connected Bio.** No facts, learner state, ladder, policy,
  thinking box, elicitation or support there (amendment 69). The engine is not constructed
  and `engine=causal` is refused with a stated reason.
- **The engine's behaviour, types and fixture bytes do not change** (K1).
- **No saved runs** (plan 005). No seed or per-tick patch for wildfire.
- **No computed pointing reach** (amendment 71). `packages/stage` is not edited at all.
- **Hazbot presses nothing in flood or Connected Bio.** Plan 003 amendment 58 permits
  presses only on wildfire's graph tab and its Show All Data control.
- **No terrain or water highlight and no graph halo for flood; no graph, region or
  highlight actions for Connected Bio.** They are refused with a stated reason.
- **No page content, page navigation or cross-page memory** (handoff §9).
- Not changed or moved: `packages/stage/`, `assets/hazbot/`, `docs/design/family/`,
  `tools/e2e/`.

## Key technical decisions

- **K1. The engine stays wildfire-only and is carried as one optional adapter member.**
  AUDIT §6 proposes splitting `Facts`, the policy, the ladder tables and the external
  interface. This plan does not: flood and Connected Bio run with the engine off, and
  splitting `Facts` now would design flood's facts with no flood pedagogy and regenerate
  every engine fixture. The checkable rule: under `apps/activity/src/engine/` and in
  `packages/contracts/src/engine.ts`, **import lines may change; nothing else may**; and
  the engine fixtures and `schema.json` keep their bytes (gate C). Known cost, accepted:
  shared files still import the engine where an engine exists (the inspector), so those
  parts are forked by "engine present or absent", not shared (K9); and the later `Facts`
  split is done by the plan that first needs it, which may be saved-runs slice 3
  (amendment 69). Rejected: the full split now; a generic `Facts<S>` parameter.
- **K2. Strangler order.** Add the adapter beside the existing code and route consumers
  through it one group at a time. After every unit, gates A and C pass; gate B is run as
  each unit's Verification names (full at S2, S6, S7, S10 and S13; a named subset
  elsewhere).
- **K3. Vocabulary is passed explicitly; there is no "active simulation" module state.**
  - Each simulation has one vocabulary object in `packages/contracts/src/sims/<key>.ts`:
    its anchors (id → locator), region names and graph series. Wildfire's existing exported
    names (`ANCHOR_IDS`, `GRAPH_SERIES`, …) keep their names and values, so `engine/`
    compiles unchanged.
  - The shared types `AnchorId`, `RegionName` and `GraphSeries` become the union across
    simulations. `PredicateName` stays wildfire's: no other simulation has predicates here,
    and widening it would break wildfire's mapped tables (`PREDICATE_NEEDS`, `PREDICATES`).
  - The validator, the script parser and the schema builder take a vocabulary argument
    (`createValidator(vocabulary)` and equivalents). The existing exports stay, bound to
    wildfire, so engine callers and existing tests are untouched. The dispatcher uses the
    adapter's.
  - `ACTION_SPECS` parameters that embed a wildfire table (`highlightGraph.series`,
    `hold.until`) become kinds resolved from the vocabulary and are emitted into the schema
    as the same inline enum, so wildfire's `schema.json` stays byte-identical.
  - An anchor's locator is one of: a `data-testid`, a CSS selector, or a role plus visible
    text. Flood's tabs have no test id (FLOOD §5).
  - At registration, every id a simulation's layout or page table names must exist in that
    simulation's own anchor table; a mismatch is an error at start-up, not a silent skip.
  Rejected: a type parameter threaded through dispatcher and realisers; branded strings; a
  module-level current simulation defaulting to wildfire (results would depend on which
  path forgot to set it).
- **K4. Contracts keeps its rule: types and constant tables only.** The adapter interface
  goes in a new contracts file (not `engine.ts`, whose test forbids `=>`). Members whose
  types live in the app or `sim-host` are declared opaque or generic there. The
  no-function test is made to recurse into subfolders in the same change.
- **K5. A run record has a generic core as a type-level view; serialisation is per
  simulation.** Core fields: ordinal, page id (`rung`), start and end sequence numbers,
  supports. The list holds completed runs only, as today; an abandoned run remains an
  `abandoned` evidence entry. Each simulation supplies `runData`: read setup, read outcome,
  build its record, serialise it, and format it for the inspector. Wildfire's serialiser
  keeps its current key order and top-level `durationMinutes` and `burned`, so
  `evidence-two-runs.runs.json` stays byte-identical. `createRunTracker` stays exported
  from `apps/activity/src/evidence/runs.ts`, with wildfire's lifecycle wrapping it, so
  engine imports and `import-graph.test.ts` expectations do not change. `RunRecord`'s only
  reader outside `runs.ts` is `features/thinking.ts`.
- **K6. The run lifecycle is the adapter's.** Flood supplies its own, deciding these cases
  (FLOOD §3): an end event with no run open opens and closes nothing; a start after a
  natural end with no Restart or Reload between is **not** a new run (the student is
  re-watching or scrubbing the finished run); the outcome carried on a pause event is
  ignored for run derivation; a levee change mid-run neither opens nor closes a run.
  Connected Bio supplies none, and shared code works with zero runs.
- **K7. Optional capabilities are absent, not stubbed.** Optional members: `runLifecycle`,
  `runData`, `graphRead`, `graphControl`, `regions`, `highlight`, `camera`, `predicates`,
  `scripts`, `engine`. Where one is absent, the dispatcher rejects the action with a
  reason. `graphRead` (series geometry) is separate from `graphControl` (open, range, halo,
  echo events), because flood has the first and not the second.
- **K8. Simulation and page are URL parameters; wildfire is not special-cased.**
  `sim=<key>`, default `wildfire-model`. `page=<id>`, default the adapter's first page.
  Neither exists today: the page always loads wildfire's first rung
  (`apps/activity/src/main.ts`). Every bundle, wildfire's included, lives in
  `apps/activity/public/sim/<key>/`. Evidence storage keys are
  `hazbot.evidence.v1.` for wildfire (unchanged, so stored sessions load) and
  `hazbot.evidence.<key>.v1.` for the others, which is not an extension of wildfire's
  prefix. The `session` entry carries the simulation key for non-default simulations
  (absence means wildfire, so wildfire bytes do not change), and the inspector refuses to
  load a file whose simulation differs from the page's.
- **K9. The inspector is forked by "engine present or absent", and says so.** A generic
  Runs view is built from the run list and the adapter's formatter, with an empty-state
  line. Wildfire's existing facts-based Runs content and the Learner, Policy and Ladder
  tabs render only when the adapter has an engine, for live and loaded records alike.
- **K10. Patches named by this plan** (plan 003 amendment 62 requires naming first):

  | Patch | What | Why no smaller way |
  |---|---|---|
  | `patches/flooding-model/0001-expose-camera.patch` | Publish the live camera and controls on `window`; about 12 lines in `src/components/view-3d/view-3d.tsx` (size is an estimate, not tried) | The camera is in a local ref; the store's copy is stale after a drag (FLOOD §6). Needed to project map gauges |
  | `patches/connected-bio-spaces/0001-build-on-current-node.patch` | `node-sass` replaced by dart-sass in `package.json` **with the matching `package-lock.json` hunk**; Sass fixes in three files (10 insertions, 6 deletions; CBIO §A.3) | It does not build on this machine otherwise. The lock hunk is needed because the build installs with `npm ci` |
  | `patches/connected-bio-spaces/0002-log-student-actions.patch` | In `src/index.tsx`: forward an **allow-list** of state-tree actions, the student's moves in CBIO §4's table, as `log` messages shaped `{action: "<store>.<name>", data: {path, args}}` over the existing iframe-phone channel. About 40 lines | There is no event stream. An allow-list, not everything: the population chart alone emits about 33 `addDataPoint` actions a second (arithmetic from CBIO §4 and §5, not measured), which would be recorded as student actions and fill the browser storage wildfire shares. Rejected: tapping the stores from our page through React internals (CBIO §4) |

  No other patch is authorised. Flood's graph geometry and model state need none
  (`window.Chart`, `window.sim`; FLOOD §6). Patch 0002 does not expose Connected Bio's
  stores on `window`; plan 005 will need that for saved moments and must name it then.
- **K11. Pins stay.** Both new pins match what the curriculum embeds
  (`docs/sims/README.md`).

## High-level technical design

> *This illustrates the intended approach and is directional guidance for review, not
> implementation specification. The implementing agent should treat it as context, not code
> to reproduce.*

```
SimAdapter (declared in contracts; implemented per simulation in the app)
  key, title, interactiveName
  vocabulary          anchors (id -> locator), region names, graph series
  pages               per page: id, embed parameters, title
  layout              bar controls, panel model (slides or not), standing rules
  runLifecycle?       observe(event) -> started | completed | abandoned | none
  runData?            readSetup, readOutcome, record, serialise, format
  graphRead?          series geometry on screen
  graphControl?       open, range, halo, echo events          (wildfire only)
  regions?            locate(name) -> screen point            (wildfire cells; flood gauges)
  highlight?  camera?  predicates?  scripts?
  engine?             wildfire only: the existing engine, unchanged

page start:  key  = URL sim,  default wildfire-model     unknown -> stated error, no iframe
             page = URL page, default adapter.pages[0]   unknown -> stated error, no iframe
             iframe  = public/sim/<key>/ + page parameters
             store   = prefix for key
             record  <- LARA log stream
             runs    <- adapter.runLifecycle + runData   (zero runs if absent)
             actions -> dispatcher(validator(adapter.vocabulary)) -> permissions -> realisers
             engine  = adapter.engine ? construct : not constructed
```

Target layout, extending `docs/sims/README.md`:

```
packages/contracts/src/sim.ts                      adapter interface (signatures only)
packages/contracts/src/sims/<key>.ts               that simulation's vocabulary
packages/sim-host/src/sims/<key>/                  graph reader, camera shim, region locator
apps/activity/src/sims/index.ts                    registry
apps/activity/src/sims/<key>/                      adapter, pages, run lifecycle, run data, layout
apps/activity/public/sim/<key>/                    built bundle (git-ignored)
fixtures/<key>/                                    that simulation's fixtures
patches/<key>/                                     that simulation's patch series
```

## Implementation units

Discipline, carried from plans 001 and 003: Fable 5.2 orchestrates. Units in a wave run in
parallel, one git worktree each, on the model named. A subagent's report is a claim: the
orchestrator runs each unit's tests itself before ticking the box. Each unit writes
`docs/completion/S<n>.md`: what was built, test output, corrections with their evidence,
rejected options and why, what was not verified. Path-scoped `git add`, working from the
unit's Files list; a file a unit must touch that its list omits is added to the list in
this plan, by amendment, before it is edited. Commit messages end with the attribution line
the session is given.

**Servers and end-to-end runs.** Never stop a server on port 5173. End-to-end runs use
`HAZBOT_PORT=<free port>`, one worker. The orchestrator runs end-to-end specs **one
worktree at a time**: `m1.spec.ts` is load-sensitive.

**Worktrees and the git-ignored directories.** `upstream/` and
`apps/activity/public/sim/` are not in git. When the orchestrator creates a worktree it
symlinks both from the main checkout, except for a unit that writes a patch or builds a
bundle (S3, S9, S11), which syncs and builds its own. After merging such a unit the
orchestrator re-syncs and rebuilds in the main checkout.

**Baseline.** The baseline commit is **`b6df0f4`** ("docs: plans 004 and 005, inventories
and rulings…", made 2026-11-30 by the planning session). Every "at the baseline" below means
that commit. It differs from `b55eb9d`, the last commit before this work, only by
documents, `upstream.lock.json` and `scripts/upstream-sync.mjs`. Document edits committed
after it (such as this paragraph) do not move the baseline. The first draft of this plan
had S0 make the baseline commit; the planning session made it instead, at the owner's
request.

**Gate A ("all existing tests")**, as plan 003 defines it: `tsc --noEmit` exits 0 in every
package; `vitest run` passes in `packages/contracts`, `packages/stage`, `packages/sim-host`,
`apps/activity`; `node --test scripts/` passes; `node scripts/check-no-notify.mjs` exits 0.

**Gate B ("wildfire end to end")**: the specs in `apps/activity/e2e/` at the baseline —
`sim-boots`, `upstream-contract`, `geometry`, `view`, `highlight-burn`, `hazbot-on-surface`,
`graph`, `graph-probe`, `thinking`, `engine-smoke`, `inspector`, `m1`, `m2` — pass. A spec
may be edited only where a unit's Files list names it, and only in an import path, a
fixture path, or the simulation frame's URL substring (S2). `m1` is judged by the rule S0
records. A unit's Verification says "full gate B" or names the subset it runs.

**Gate C ("wildfire bytes")**: in `apps/activity`, run
`HAZBOT_WRITE_FIXTURES=1 npx vitest run src/engine/facts/fixtures.test.ts src/engine/state/fixtures.test.ts`,
then `git diff --exit-code -- fixtures/wildfire-model` exits 0 (`fixtures/` before S2); and
the schema byte test that S0 adds passes.

### Wave 0

- [x] **S0: A committed baseline and a suite that can be trusted** — Model: Opus 5.5

**Goal:** Confirm the committed baseline, record the gates' results at it, add the missing
schema byte test, and diagnose the intermittent `m1.spec.ts` failure (handoff §8, item 3).

**Requirements:** Q2. **Dependencies:** none.

**Files:**
- Nothing to commit for the baseline: it is `b6df0f4`. If `git status` shows uncommitted
  edits to documents under `docs/` when this unit starts, commit them first, path-scoped,
  as a documents-only commit; uncommitted changes to anything else are a bail-out.
- Create: `apps/activity/src/sources/script/schema-bytes.test.ts`, `docs/completion/S0.md`
- Modify only if the diagnosis calls for it: `apps/activity/e2e/m1.spec.ts`

**Approach:** The schema test regenerates the wildfire schema in memory and compares it to
the committed `schema.json` as bytes; today's test compares parsed JSON only. Run gate A and
gate C once and each gate B spec once. Run `m1.spec.ts` alone ten times, recording the
machine's load average for each. For a failure, find the cause from the trace before
changing anything. A fix may change how the test waits, never what it asserts.

**Test scenarios:**
- Happy path: gate A, gate C and each gate B spec pass at the baseline; per-spec durations
  recorded.
- Happy path: the schema byte test passes, and fails when one byte of a copy is changed
  (shown once in the completion note).
- Edge case: ten solo `m1` runs; each result and load average recorded.
- Error path: for each failing run, the failing step, the trace evidence and the cause.

**Verification:** `docs/completion/S0.md` confirms that `b6df0f4` is an ancestor of `HEAD`
and that `git diff --stat b6df0f4 HEAD` lists only files under `docs/`; it holds the per-spec results, the
ten `m1` results, and exactly one of: "10 of 10 with no change"; "cause X, fix Y, 10 of 10
after"; or "not fixed: cause X, failing step and trace signature Z". In the third case gate
B's rule for `m1` is: run it alone up to three times; it passes if one attempt passes
**and** every failed attempt fails at the recorded step with the recorded signature. A
failure anywhere else fails the gate.

### Wave 1 — sequential

- [x] **S1: The adapter interface, the registry, and wildfire behind it** — Model: Opus 5.5

**Goal:** Declare `SimAdapter`, create the registry, and make a wildfire adapter that wraps
the existing modules without changing them.

**Requirements:** Q1, Q2, Q6. **Dependencies:** S0.

**Files:**
- Create: `packages/contracts/src/sim.ts`, `apps/activity/src/sims/index.ts`,
  `apps/activity/src/sims/wildfire-model/adapter.ts`
- Modify: `packages/contracts/src/contracts.test.ts` (recurse into subfolders),
  `packages/contracts/src/index.ts`, `apps/activity/src/actions/import-graph.test.ts`
  (new rule: nothing under `sims/` realises an action)
- Test: `apps/activity/src/sims/registry.test.ts`,
  `apps/activity/src/sims/wildfire-model/adapter.test.ts`

**Approach:** Members are those named in K7 and the design sketch, by name. Not members:
AUDIT §2 row 6 (frame vocabulary and thinking words), row 7 (observables and noticing), row
13 (targets, policy, words), and the engine parts of rows 2, 3 and 5 (inquiry type, rule-set
id, comparisons, fair test, run coding); those stay inside `engine`. No consumer is rerouted
in this unit. Later units may amend `sim.ts` and record why (amendment 68).

**Test scenarios:**
- Happy path: the registry returns the wildfire adapter for `wildfire-model` and for no key.
- Error path: an unknown key gives a result naming the key and listing the known keys.
- Happy path: the wildfire adapter's `runLifecycle`, fed `fixtures/log-stream-rung1.jsonl`,
  gives the same transitions as `createRunTracker`.
- Edge case: the no-function test fails for an exported function in a subfolder (shown with
  a temporary file inside the test).

**Verification:** Gates A and C pass.

- [x] **S2: Per-simulation builds, iframe, parameters and storage** — Model: Opus 5.5
  *(Ticked 2026-11-30 with one recorded failure: gate B passes 12 of 13 specs; `m1` fails 3 of 3 at `m1.spec.ts:83`, as it did 10 of 10 at baseline `b6df0f4`. Evidence: `docs/completion/S2.md`, "Orchestrator verification". The owner's decision on `m1` is open.)*

**Goal:** Move wildfire's fixtures and bundle under its key; add the `sim` and `page`
parameters with their error paths; namespace evidence storage (K8).

**Requirements:** Q1, Q2, Q6. **Dependencies:** S1.

**Files:**
- Move: `fixtures/*` → `fixtures/wildfire-model/*` (33 files; the referencing files are
  listed in AUDIT §5.2 and include `apps/activity/src/engine/external/library.ts`, whose
  glob path is an import line under K1)
- Modify: `scripts/build-sim.mjs`, `scripts/check-no-notify.mjs`,
  `scripts/check-no-notify.test.mjs`, `package.json`, `.gitignore`,
  `apps/activity/src/sim-frame.ts`, `apps/activity/src/main.ts`,
  `apps/activity/src/evidence/store.ts`, `apps/activity/src/evidence/record.ts` (session
  entry), `packages/contracts/src/evidence.ts` (optional `sim` on the session entry),
  `apps/activity/src/features/actions.ts` (the `openStore` call only),
  `apps/activity/src/features/inspector/mount.ts` ("Start over" and Load),
  and the frame URL substring `"/sim/index.html"` → `"/sim/wildfire-model/index.html"` in
  `apps/activity/e2e/sim-boots.spec.ts`, `highlight-burn.spec.ts`, `geometry.spec.ts`,
  `graph.spec.ts` (two places), `upstream-contract.spec.ts`, `m2.spec.ts`
- Test: `scripts/build-sim.test.mjs` (new), `apps/activity/src/sim-frame.test.ts` (new),
  `apps/activity/src/evidence/store.test.ts`

**Approach:** `git mv` so history follows. `build-sim.mjs <key>` writes
`public/sim/<key>/`, removing only that folder; no argument means wildfire. `main.ts`
creates the iframe, the LARA host and every feature at module top level today; restructure
it once so an unknown `sim` or `page` shows a stated error and creates none of them. Record
moved paths that plans 001 or 003 cite in "Path changes".

**Test scenarios:**
- Happy path: with no parameters the iframe URL equals the baseline's, apart from the
  `sim/wildfire-model/` path segment.
- Happy path: `page=<a wildfire rung id>` loads that rung's parameters.
- Error path: `sim=nope` and `page=nope` each render a stated error and create no iframe.
- Edge case: `build-sim.mjs` with a key not in `upstream.lock.json` exits non-zero and
  writes nothing; building one key leaves another key's bundle in place.
- Happy path: a wildfire store and a flood-keyed store in one `Storage` do not see each
  other's entries; clearing one leaves the other.
- Edge case: entries written under the wildfire prefix before this unit still load.
- Error path: the inspector refuses a loaded file whose session names another simulation,
  with a message naming both.

**Verification:** Gates A and C pass; full gate B passes.
`git diff -M --stat <baseline> -- fixtures` reports only renames for fixture files.

### Wave 2 — parallel

- [x] **S3: Flood builds, loads, is measured and is recorded** — Model: Opus 5.5

**Goal:** Build flood from the pin, load it by key and page, measure the real curriculum
configurations, and get its log events into the evidence record.

**Requirements:** Q1, Q3. **Dependencies:** S2.

**Files:**
- Create: `apps/activity/src/sims/flooding-model/adapter.ts`, `pages.json`,
  `run-lifecycle.ts`, `run-data.ts`, `layout.ts` (the last three as empty slots that S5 and
  S9 fill, so later units do not edit `adapter.ts`),
  `packages/contracts/src/sims/flooding-model.ts`,
  `fixtures/flooding-model/log-stream-a2p1.jsonl` (captured from the local build),
  `apps/activity/e2e/flood-boots.spec.ts`
- Modify: `apps/activity/src/sims/index.ts`, `packages/contracts/src/index.ts`
- Test: `apps/activity/src/sims/flooding-model/adapter.test.ts`

**Approach:** First, before adapter code: load pages A1P7 and A3P4 from the local build with
their exact parameters and record in `docs/completion/S3.md` the layout rectangles at
1440×900, the opening tab, the tabs present, the camera's pose range, gauge 1's marker
position including its height above the map, and how long one full run takes headless.
Reason: FLOOD's measurements were taken with `view3d=false` and default tabs, and eight of
the nine curriculum pages set `view3d=true` (`CURRICULUM.md`). `pages.json` holds, for each
of the nine embedding pages of sequence 678, the query parameters as parsed key and value
pairs (not the host; A2P6's source string contains a newline). Whether the existing LARA
host completes flood's handshake is **not verified** (FLOOD §4 did not check it); this unit
finds out.

**Test scenarios:**
- Happy path: `?sim=flooding-model&page=<A2P1's id>` loads; after Start is pressed the
  record gains a `student-event` named `SimulationStarted`, `actor: "student"`.
- Happy path: each of the nine page ids yields the key and value pairs in `CURRICULUM.md`.
- Edge case: on a page with no gauge tabs (A1P7) the page loads and records.
- Integration: the network guard sees no request beyond localhost and Google Fonts.

**Verification:** `flood-boots.spec.ts` passes; gates A and C pass; gate B subset
`sim-boots`. `docs/completion/S3.md` holds the six measurements for both pages.

- [x] **S11: Connected Bio builds from the pin** — Model: Sonnet 5.5

**Goal:** Write the two Connected Bio patches (K10) and produce its bundle.

**Requirements:** Q4. **Dependencies:** S2.

**Files:**
- Create: `patches/connected-bio-spaces/0001-build-on-current-node.patch`,
  `patches/connected-bio-spaces/0002-log-student-actions.patch`
- Modify: `scripts/build-sim.mjs` (per-key install and build options),
  `scripts/build-sim.test.mjs`
- Test: `scripts/upstream-sync.test.mjs`

**Approach:** The lock hunk is produced with a lock-only install with scripts disabled; the
build installs with `npm ci` with scripts disabled and builds with the legacy OpenSSL
option (CBIO §A). The allow-list is the student-move actions in CBIO §4's table, plus the
population model's play, pause and reset, which are state-tree actions
(`src/models/spaces/populations/populations.ts`). Dropped by omission: `addDataPoint`,
`setViewHeight`, the hover actions, `setPaused`, `deselectMouse`.

**Test scenarios:**
- Happy path: `upstream:sync -- connected-bio-spaces` run twice gives the same HEAD sha.
- Happy path: the build exits 0 and writes `public/sim/connected-bio-spaces/`.
- Error path: with patch 0001 withheld the build fails with the node-sass error in CBIO §A
  (run once, recorded in the completion note).

**Verification:** Both happy paths pass; gate A passes.

### Wave 3

- [x] **S4: Run records with a generic core, and a generic Runs view** — Model: Opus 5.5
  *(Ticked 2026-11-30 with one recorded failure: the gate B subset passes `inspector`, `engine-smoke` and `thinking`; `m1` fails 3 of 3 at `m1.spec.ts:83`, as at baseline `b6df0f4`. Evidence: `docs/completion/S4.md`, "Orchestrator verification".)*

**Goal:** Apply K5, K6 (wildfire side) and K9's Runs view.

**Requirements:** Q2, Q7. **Dependencies:** S3.

**Files:**
- Modify: `apps/activity/src/evidence/runs.ts`, `apps/activity/src/evidence/record.ts`,
  `packages/contracts/src/evidence.ts` (`RunRecord`), `apps/activity/src/features/thinking.ts`,
  `apps/activity/src/features/inspector/model.ts`, `views.ts`, `mount.ts`
- Create: `apps/activity/src/sims/wildfire-model/run-lifecycle.ts`, `run-data.ts`
- Test: `apps/activity/src/evidence/runs.test.ts`,
  `apps/activity/src/sims/wildfire-model/run-data.test.ts`,
  `apps/activity/src/features/inspector/model.test.ts`

**Approach:** As K5 states. The generic Runs view shows the core fields and whatever the
adapter's `format` returns, and an empty-state line when there are no runs or no lifecycle.
With an engine, the existing facts-based content is shown unchanged, so `inspector.spec.ts`
passes unedited. `derive()` (facts and state) runs only when the adapter has an engine, for
loaded records too.

**Execution note:** Characterisation first: before changing `runs.ts`, assert the exact
serialised runs for `fixtures/wildfire-model/evidence-two-runs.jsonl`.

**Test scenarios:**
- Happy path: `evidence-two-runs.jsonl` serialises to `evidence-two-runs.runs.json` byte for
  byte.
- Edge case: an adapter with no `runLifecycle` yields zero runs and no `abandoned` entry.
- Edge case: a start while a run is open is a resume, not a second run.
- Edge case: the generic Runs view for zero runs shows the empty-state line.
- Error path: with an engine-less adapter, the inspector model derives no facts or state and
  offers no Learner, Policy or Ladder tab, for a live record and for a loaded file.
- Integration: the record still emits `abandoned` on restart of an open wildfire run.

**Verification:** Gates A and C pass; gate B subset `m1`, `inspector`, `engine-smoke`,
`thinking`.

### Wave 4 — parallel

- [x] **S5: Flood runs** — Model: Opus 5.5

**Goal:** Flood's run lifecycle (K6), run data and inspector formatter.

**Requirements:** Q3. **Dependencies:** S4.

**Files:**
- Modify: `apps/activity/src/sims/flooding-model/run-lifecycle.ts`, `run-data.ts`
- Create: one captured stream per scenario below under `fixtures/flooding-model/`,
  `apps/activity/e2e/flood-runs.spec.ts`
- Test: `apps/activity/src/sims/flooding-model/run-lifecycle.test.ts`, `run-data.test.ts`

**Approach:** Setup is `SimulationStarted`'s payload; outcome is the `outcome` of
`SimulationEnded` (FLOOD §3). Streams are captured from the local build before anything is
asserted, because two of flood's cases are known only from code reading. The browser test
uses the page and inputs S3 found to flood, acts as the student to set them, and sets an
explicit timeout from S3's measured run time (the suite's default is 600 s and one measured
run took 705 s).

**Test scenarios:**
- Happy path: start, natural end → one completed run with flood area and gauge readings.
- Happy path: start, stop, start, natural end → one run.
- Edge case: Restart on a fresh page → zero runs, no `abandoned` entry.
- Edge case: start after a natural end with no Restart → still one run (K6).
- Edge case: start, Restart mid-run → one `abandoned` entry and zero completed runs.
- Edge case: a levee added mid-run is a recorded student event and changes no run.
- Integration: in the browser, one full run gives exactly one completed run in the
  inspector's Runs tab, formatted by flood's formatter.

**Verification:** The unit tests and `flood-runs.spec.ts` pass; gate A passes; gate B subset
`inspector`.

- [x] **S6: The page surface takes its simulation from the adapter** — Model: Opus 5.5

**Goal:** Route layout, the graph and highlight realisers, predicates, authored scripts,
the page title and engine construction through the adapter.

**Requirements:** Q1, Q2. **Dependencies:** S4.

**Files:**
- Modify: `apps/activity/src/features/actions.ts`, `apps/activity/src/realisers/graph.ts`,
  `apps/activity/src/realisers/highlight.ts`, `apps/activity/src/features/engine.ts`,
  `apps/activity/src/features/script.ts`, `apps/activity/src/main.ts`,
  `apps/activity/index.html`, `apps/activity/src/actions/predicates.ts`
- Create: `apps/activity/src/sims/wildfire-model/layout.ts`, `predicates.ts`, `scripts.ts`
- Test: `apps/activity/src/features/engine.test.ts` (new),
  `apps/activity/src/realisers/capabilities.test.ts` (new). `features/actions.ts` has no
  unit tests at the baseline; its geometry is asserted only end to end, which is why this
  unit requires full gate B.

**Approach:** Extract tables, not logic (AUDIT §1.1 names the symbols). Deliberately left
wildfire-shaped, because only the engine uses them: `features/thinking.ts`,
`features/inspector/model.ts` and `views.ts` beyond S4's changes, and `rungs/`. Realisers
that check `bridge.ready()` must not refuse merely because a simulation lacks wildfire's
`window.sim` shape; readiness is the adapter's.

**Test scenarios:**
- Integration: with the wildfire adapter, `geometry`, `view`, `graph` and `m2` pass unedited.
- Edge case: without `graphControl`, `openGraph`, `highlightGraph` and `setGraphRange`
  reject with a reason naming the capability; nothing is pressed.
- Edge case: without `regions` or `highlight`, region and highlight actions reject likewise;
  without `predicates`, a `hold` with a predicate rejects.
- Error path: `engine=causal` with no engine constructs nothing, renders no thinking box,
  and shows the refusal where the inspector is open.
- Error path: a layout that names an anchor missing from its vocabulary fails at start-up
  with the anchor's name (K3).
- Integration: `import-graph.test.ts` passes.

**Verification:** Gates A and C pass; full gate B passes.

### Wave 5 — parallel

- [x] **S7: Bridge and vocabulary per simulation** — Model: Opus 5.5

**Goal:** Apply K3, and make the bridge's anchor lookup, graph reading, region location and
camera access come from the adapter.

**Requirements:** Q1, Q2. **Dependencies:** S6.

**Files:**
- Create: `packages/contracts/src/sims/wildfire-model.ts`,
  `packages/sim-host/src/sims/wildfire-model/` (cell reader and fire-state region locator,
  graph field mapping and selectors, camera limits)
- Modify: `packages/contracts/src/actions.ts`, `bridge.ts`, `contracts.test.ts`,
  `packages/sim-host/src/bridge/anchors.ts`, `reach-in.ts`, `regions.ts`, `graph.ts`,
  `camera.ts`, `index.ts`, `packages/sim-host/src/lara/messages.ts`,
  `apps/activity/src/actions/validate.ts`, `dispatcher.ts`,
  `apps/activity/src/sources/script/language.ts`, `language.test.ts`
- Test: `packages/sim-host/src/bridge/*.test.ts`,
  `apps/activity/src/actions/validate.test.ts`
- Not modified: `apps/activity/src/features/actions.ts` (S8 edits it in this wave)

**Approach:** Only what flood and Connected Bio consume moves: anchors with locators, graph
reading, region location, camera, interactive name. Wildfire's predicate code and types
stay where they are. Pinned assertions (AUDIT §3 point 4) keep their expected values and
are re-pointed at wildfire's vocabulary; the `highlightGraph` and `hold` parameter
assertions change form (kind plus wildfire's values) and are listed here as the permitted
test edits under Q2.

**Test scenarios:**
- Happy path: wildfire's ten anchors, three extra anchors, region names and `zone1..3` are
  asserted with the same values as at the baseline.
- Error path: a validator made for wildfire rejects an anchor that is in flood's table and
  not wildfire's, with the existing rejection code.
- Happy path: an anchor located by role and text resolves in a test document; one located
  by test id resolves as before.
- Happy path: the schema byte test passes.
- Integration: `upstream-contract` and `graph` pass against the real build.

**Verification:** Gates A and C pass; full gate B passes. Wave close: every constant that
flood's and Connected Bio's units read is reached through the adapter. Constants only the
engine reads are not.

- [x] **S8: Rings that stay on their target** — Model: Sonnet 5.5

**Goal:** Give Hazbot's own ring the coach-marks behaviours of plan 003 amendment 66. This
is the one intended change to wildfire's behaviour (Q2).

**Requirements:** Q5. **Dependencies:** S6.

**Files:**
- Create: `apps/activity/src/features/ring.ts`, `apps/activity/src/features/ring.test.ts`
- Modify: `apps/activity/src/features/actions.ts` (the `pulse` path only)

**Approach:** From `upstream/coachmarks/src/outline-ring.tsx`, `use-target-watcher.ts` and
`wait-for-target.ts`: copy the target's corner radii; follow it as it resizes; end when it
is removed or hidden. Tracking stays a poll through the bridge's anchor rectangle, as now,
because the target is inside the simulation's iframe and observers attached there die on a
reload. The rule that a ring ends when its control has moved more than 24 px from its
starting rectangle stays (amendment 60). Waiting for a target not yet on screen is
**opt-in per call and off for every existing wildfire path**, so a wildfire pulse on an
absent control still rejects at once. No React, no new dependency; copied code keeps the
MIT notice.

**Test scenarios:**
- Happy path: the ring's box equals the target's box plus the stroke width, with the
  target's four corner radii.
- Edge case: the target grows 10 px; the ring follows.
- Edge case: the target moves 30 px; the ring ends.
- Edge case: the target is removed or set to `display: none`; the ring ends.
- Edge case: the iframe reloads while a ring is up; the ring ends.
- Error path: without the opt-in, a pulse on an absent control rejects immediately with the
  existing message.
- Edge case: with the opt-in, the ring appears when the target does, within a stated
  timeout; otherwise the action reports that the target never appeared.

**Verification:** Gates A and C pass; gate B subset `m2`, `graph`, `m1`.

### Wave 6 — parallel

- [x] **S9: Hazbot acts on flood** — Model: Opus 5.5
  *(Ticked 2026-12-01 with one recorded failure, under amendment 98: `flood-actions.spec.ts` passes 8 of 9; the bar-control test fails on two of seven controls (24.7 px and 24.0 px against a 16 px limit). Evidence: `docs/completion/S9.md`, "After the owner's ruling on the bar". Amendment 99, same day: on `ab35400` the `gauge-1` and graph-line tests also fail 2 runs in 3; evidence `docs/completion/M3a.md`.)*

**Goal:** Flood's anchors, layout, graph reader, camera patch and gauge locator, so that
look, ring, move and point work there.

**Requirements:** Q3. **Dependencies:** S5, S7, S8.

**Files:**
- Create: `patches/flooding-model/0001-expose-camera.patch`,
  `packages/sim-host/src/sims/flooding-model/` (camera shim over drei `CameraControls`,
  graph reader over `window.Chart.instances`, gauge locator),
  `apps/activity/src/sims/flooding-model/scripts.ts`,
  `apps/activity/e2e/flood-actions.spec.ts`
- Modify: `apps/activity/src/sims/flooding-model/layout.ts`,
  `packages/contracts/src/sims/flooding-model.ts`
- Test: `packages/sim-host/src/sims/flooding-model/*.test.ts`

**Approach:** Anchors use FLOOD §5's selectors: test ids for the bar controls; role and
text for the tabs. Flood's side panel does not slide. Standing spots are computed against
the real build from S3's measurements, never hard-coded. Map gauges are flood **regions**
(`gauge-1..3`) with their own locator, projected through the patched camera, including the
marker's height on `view3d=true` pages; flood has no `highlight`. The graph reader looks a
chart up on every read and identifies it by the open tab (`stores.ui`), because only the
open tab's chart exists (FLOOD §6). The graph target uses the existing `whole` stretch; no
new stretch or target kind is added. Actions are driven by the `script` source through the
dispatcher. Nothing is pressed. All assertions are at 1440×900 (amendment 71).

**Test scenarios:**
- Happy path: a ring on `rain-intensity`, `starting-water-level`, `start-stop-button` and
  the Graph tab each encloses its target's box within 4 px.
- Happy path: `lookAt` the Graph tab is recorded as `action-dispatched`, and the screen
  point it resolved is within 4 px of the tab's centre. (What the eyes then do is the
  stage's own behaviour, tested in `packages/stage/e2e/gaze-shots.spec.ts`, and is not
  re-tested here.)
- Happy path: `pointAt` each bar control ends with the hand within `HAND_GAP` + 4 px of it,
  and Hazbot's box intersects no bar control; the controls are enumerated from flood's
  contracts anchor table, not from the layout table.
- Happy path: with the Graph tab open (opened by the test as the student), `pointAt` the
  flood-area line ends with the hand within 40 px of the line.
- Happy path: on a `view3d=true` page, `pointAt` `gauge-1` ends with the hand within 40 px
  of the marker, before and after the test drags the camera.
- Edge case: on a page with no gauge tabs, `pointAt` `gauge-1` still locates the map marker
  if it is drawn, and rejects with a reason if it is not.
- Edge case: `pointAt` the flood-area line while a gauge tab is open rejects with a reason.
- Error path: `openGraph`, `setGraphRange`, `highlightGraph`, `highlightRegion` reject with
  reasons; the record has `action-rejected` entries and no press.
- Integration: `upstream:sync -- flooding-model` run twice gives the same HEAD sha.

**Verification:** `flood-actions.spec.ts` and `flood-boots.spec.ts` pass; gate A passes.

- [x] **S12: Hazbot on Connected Bio** — Model: Opus 5.5

**Goal:** A Connected Bio adapter: pages, transport, and five anchors.

**Requirements:** Q1, Q4. **Dependencies:** S7, S8, S11.

**Files:**
- Create: `apps/activity/src/sims/connected-bio-spaces/adapter.ts`, `pages.json`, `layout.ts`,
  `scripts.ts`, `packages/contracts/src/sims/connected-bio-spaces.ts`,
  `fixtures/connected-bio-spaces/log-stream-breeding.jsonl`,
  `apps/activity/e2e/cbio-boots.spec.ts`, `apps/activity/e2e/cbio-actions.spec.ts`
- Modify: `apps/activity/src/sims/index.ts`, `packages/contracts/src/index.ts`
- Test: `apps/activity/src/sims/connected-bio-spaces/adapter.test.ts`

**Approach:** No `runLifecycle`, `runData`, `graphRead`, `graphControl`, `regions`,
`highlight`, `camera`, `predicates` or `engine`. `pages.json` holds each of the 21 embedding
pages of sequence 573 with its JSON parameter parsed. Five anchors are chosen from CBIO §8's
stable `data-test` hooks, across at least two spaces, avoiding the duplicated ids CBIO
lists (Breed and Reset share one). The simulation is scaled to fit; rectangles come from
`getBoundingClientRect`, which accounts for it (CBIO §8). The spec waits on a rendered
element, not a time: the page was unresponsive for about 30 s after load under heavy
machine load (CBIO, "Timings are unreliable").

**Test scenarios:**
- Happy path: on the breeding page, selecting a nest pair and pressing Breed records two
  `student-event` entries named by store and action with their arguments, `actor: "student"`.
- Happy path: on a population page, Run then Pause records a play and a pause event.
- Edge case: 30 s of a running population adds no entry named `addDataPoint` and fewer than
  20 entries in total.
- Edge case: the Runs tab shows the empty-state line; Reset writes no `abandoned` entry.
- Happy path: each of the five anchors resolves to exactly one element on its page; a ring
  on each encloses it within 4 px; `pointAt` each ends with the hand within `HAND_GAP` + 4 px.
- Error path: graph, region and highlight actions reject with reasons; `engine=causal`
  shows the refusal.
- Happy path: each of the 21 page ids yields the parameter object in `CURRICULUM.md`.
- Integration: the network guard sees no request beyond localhost and Google Fonts.

**Verification:** `cbio-boots.spec.ts` and `cbio-actions.spec.ts` pass; gate A passes.

### Wave 7

- [x] **S10: M3a end to end** — Model: Fable 5.2 (the orchestrator)
  *(Ticked 2026-12-01 with one recorded failure, under amendments 96 and 98: `m3a.spec.ts`, `flood-boots` and `flood-runs` pass; gates A and C and gate B's twelve specs pass on `ab35400`; `flood-actions` passes 8 of 9. Evidence: `docs/completion/M3a.md`.)*

**Goal:** Prove milestone M3a.

**Requirements:** Q1, Q2, Q3, Q5, Q6. **Dependencies:** S0–S9.

**Files:**
- Create: `apps/activity/e2e/m3a.spec.ts`, `docs/completion/M3a.md`
- Modify: `patches/README.md` (flood's series), `docs/sims/README.md`, "Path changes"
  below, and one pointer line at the top of plans 001 and 003 naming that table

**Test scenarios:**
- Integration: one browser session loads wildfire, then flood, and asserts per key one
  recorded student event and the run count after a run (1 and 1), each from its own store.
- Integration: a flood export loads back through the inspector on a flood page with the
  same entry count and run list, and is refused on a wildfire page.

**Verification:** Gates A and C pass and full gate B passes on the final commit;
`m3a.spec.ts`, `flood-boots`, `flood-runs` and `flood-actions` pass; `docs/completion/M3a.md`
lists what was verified and what was not.

- [x] **S13: M3b end to end, and handoff** — Model: Fable 5.2 (the orchestrator)
  *(Ticked 2026-12-01: `m3b.spec.ts`, `cbio-boots` and `cbio-actions` pass; gates as for S10. Evidence: `docs/completion/M3b.md`; handoff `docs/HANDOFF-2026-12-01.md`.)*

**Goal:** Prove milestone M3b and leave the documents true.

**Requirements:** Q1, Q4, Q7. **Dependencies:** S10, S11, S12.

**Files:**
- Create: `apps/activity/e2e/m3b.spec.ts`, `docs/completion/M3b.md`, `docs/HANDOFF-<date>.md`
- Modify: `patches/README.md` (Connected Bio's series), `docs/sims/README.md`

**Test scenarios:**
- Integration: one session loads all three keys and asserts per key one recorded student
  event and the run count (wildfire 1, flood 1, Connected Bio 0).
- Integration: after ten minutes of a running Connected Bio population, a wildfire page in
  the same browser profile still reports its record as persisted.

**Verification:** `m3b.spec.ts`, `cbio-boots` and `cbio-actions` pass; gates A and C and
full gate B pass on the final commit; `docs/completion/M3b.md` written. If S11 or S12
failed, S13 writes the handoff with M3b recorded as not reached and why.

## What plan 005 must add (Q7)

This plan leaves a run lifecycle, a per-simulation run record and a place for formatters.
It does not leave everything saved runs need. Plan 005 must add, and name:

- transitions for paused and resumed, which the lifecycle does not report;
- an adapter member for capturing a simulation's state: wildfire's end-of-run state already
  reaches the host and is dropped (`packages/sim-host/src/lara/host.ts`);
- a stable run identity (session id plus start sequence number; saved-runs R22), since the
  ordinal is re-derived;
- simulation time on flood's mid-run levee events (a flood patch);
- exposure of Connected Bio's stores, whose own saved state omits the population model;
- for flood, a thinking box, after the brainstorm amendment 69 calls for.

If plan 005's first slice (wildfire) runs alongside this plan, both edit
`evidence/runs.ts`, `evidence/record.ts` and `features/thinking.ts`. Order them: S4 first.

## System-wide impact

- **Interaction graph:** the dispatcher, permissions and the evidence record stay the
  single gate and the single log. The adapter is read by page start-up, the validator, the
  realisers, run derivation and the inspector.
- **Error propagation:** a missing capability is a recorded rejection, never a thrown error
  or a silent no-op. A table that names an unknown anchor is a start-up error.
- **State lifecycle:** storage is namespaced (K8). Connected Bio shares the browser's
  storage quota with wildfire; the allow-list in patch 0002 and S13's ten-minute check
  guard it.
- **Attribution:** no new Hazbot-pressable control, so no new echo expectation. Connected
  Bio forwards only actions the student causes; model-originated actions are not forwarded.
- **Purity:** nothing here moves `engine/facts/` or `engine/state/`.
- **Peer session:** eleven `family*` branches change `packages/stage` and `tools/`. This
  plan edits neither.

## Risks and dependencies

- **K1 defers the hard part, and K9 forks the inspector.** Stated as scope.
- **Union types hide cross-simulation mistakes at compile time.** Mitigation: explicit
  vocabularies, the registration check, and specs that enumerate anchors from the contracts
  table.
- **Flood facts come from one headless probe of a configuration the curriculum mostly does
  not use.** Mitigation: S3 measures the real pages first; S9 depends on those numbers.
- **The camera patch and gauge projection on tilted terrain are untried.** If the marker
  cannot be projected within 40 px, S9 fails that scenario honestly and the rest of S9
  stands.
- **A flood run is long headless** (705 s measured once). Mitigation: explicit timeouts; one
  full run in `flood-runs` and one in `m3a`.
- **`m1.spec.ts` may stay flaky.** Mitigation: S0's signature rule; serialised end-to-end
  runs.
- **Wall time.** Full gate B includes `m2` (about 20 minutes) and is run five times, by the
  unit and again by the orchestrator.
- **Pointing is verified at one screen size** (amendment 71).

## Boundaries — do not

- Push, fork, comment, open issues or pull requests, or run `gh` or any authenticated GitHub
  tool against `concord-consortium`; contact Concord staff; make this work visible to them.
- Log in to, write to, or submit anything to a Concord host. This plan needs no request to
  one.
- Deploy, or add a git remote.
- Call any model API or spend money.
- Write an upstream patch that K10 does not name.
- Enable `operate`; press any control in flood or Connected Bio; build our own controls for
  any simulation; draw over a simulation's terrain, map or graph.
- Change anything under `apps/activity/src/engine/` or in
  `packages/contracts/src/engine.ts` other than import lines (K1).
- Build saved runs, the notebook, the storyboard, a teacher view, or computed pointing
  reach.
- Copy student data into this repository; fixtures are captured from our own local builds.
- Change or move `packages/stage/`, `assets/hazbot/`, `docs/design/family/`, `tools/e2e/`.
- Stop a server on port 5173.

## Bail out and report — do not decide

- A patch that K10 does not name seems necessary, or a named patch does not apply to its pin.
- Gate C can only be met with different bytes in a wildfire fixture or in `schema.json`.
- A gate B spec can only pass by changing an assertion's expected value.
- A unit needs a change under `engine/` or in contracts `engine.ts` beyond import lines.
- Hazbot would have to press a control in flood or Connected Bio.
- `packages/stage` would have to change.
- Anything would cost money, contact Concord, or move student data.

Anything else that fails: diagnose in the completion note and continue with the units that
do not depend on it. An honest failure is a written reason with evidence, never a loosened
metric.

## Corrections from review (2026-11-30)

The first draft of this plan was wrong in these ways. Each was found by a reviewer reading
the code; the evidence is the path cited.

| First draft said | What is true | Evidence | Fixed in |
|---|---|---|---|
| Worktrees could start from `b55eb9d` | The lock entries, the key-aware sync script, the inventories and this plan were uncommitted | `git status` on 2026-11-30 | Committed as `b6df0f4`; "Baseline" |
| S2 edits one spec's path | Six specs find the frame by `"/sim/index.html"` (seven lines) | `apps/activity/e2e/*.spec.ts` | S2, gate B |
| "Changing the engine" is a bail-out | Three engine files import the run tracker; one globs a fixture path | `engine/facts/index.ts`, `engine/ladder/index.ts`, `engine/external/library.ts` | K1, K5 |
| The inspector's Runs tab is shared | It is built from engine facts (`deriveFacts`), not from run records | `features/inspector/model.ts`, `views.ts` | K9, S4 |
| Storage is "namespaced by key" | No unit owned it, and a key appended to wildfire's prefix would be read by wildfire | `evidence/store.ts` (`startsWith(prefix)`) | K8, S2 |
| A wildfire page parameter exists and is kept | None exists; the page always loads the first rung | `apps/activity/src/main.ts` | K8, S2 |
| The run core includes status and an `outcome` key | Wildfire's serialised run has neither; `rung` is a field; only completed runs are records | `evidence/runs.ts` (`runsToJson`) | K5 |
| "The active simulation's table" | No mechanism was given; `ACTION_SPECS` embeds two wildfire tables | `packages/contracts/src/actions.ts`, `actions/validate.ts` | K3, S7 |
| Flood tabs and gauges are anchors or graph points | Anchor lookup is test-id only; tabs and map markers have none; no "last point" stretch exists | `sim-host/src/bridge/anchors.ts`, FLOOD §5 | K3, S9 |
| The Connected Bio build patch changes `package.json` | `npm ci` refuses when the lock disagrees | `scripts/build-sim.mjs` | K10, S11 |
| The log patch forwards every action | Chart ticks and hovers would be recorded as student actions | CBIO §4 "Noise a tap must drop" | K10, S11, S12 |
| Gate C: "run the generator", `git status` clean | The generator is two tests behind an environment variable; no byte test existed for the schema; new fixtures show as untracked | `fixtures/engine/generate.ts`, `language.test.ts` | Gate C, S0 |
| `m1` passes on one of three attempts | That admits a new race as "the known flake" | reviewer's scenario | S0 |
| Flood's layout and camera were measured | Measured with `view3d=false`; eight of nine curriculum pages set `view3d=true` | FLOOD §2, `CURRICULUM.md` | S3 |
| Flood's start after a natural end: the unit chooses | A self-set bar | owner's goal convention | K6 |
| S8 and S9 (first numbering) both edit `features/actions.ts` in one wave | Parallel worktrees would conflict | first draft's Files lists | waves 5 and 6 |
| Computed reach must precede flood pointing | `reach()` scales by on-screen height and is not simulation-specific | `features/actions.ts` (`reach`) | amendment 71 |

## Open questions

### Resolved during planning
- Split the engine now? No (K1).
- How the vocabulary reaches the validator: passed explicitly (K3).
- Which Connected Bio evidence tap: the allow-list log patch (K10).
- Flood's four lifecycle cases (K6).
- Flood highlight overlay or graph halo now? No.

### Deferred to implementation
- The page-id scheme for flood and Connected Bio (S3 and S12 choose; ids are stable strings
  derived from activity and page number).
- Which five Connected Bio controls are anchors (S12 chooses from CBIO §8 and records).
- Whether flood's handshake works with the existing LARA host unchanged (S3 finds out).
- Whether a gauge marker on tilted terrain projects within 40 px (S9 finds out).

## Path changes

Paths cited by plans 001 or 003 that this plan moves. Each unit that moves one adds a row.

| Old path | New path | Unit |
|---|---|---|
| `fixtures/…` | `fixtures/wildfire-model/…` | S2 |
| `apps/activity/public/sim/` (wildfire bundle) | `apps/activity/public/sim/wildfire-model/` | S2 |
| `fixtures/evidence-two-runs.jsonl`, `fixtures/evidence-two-runs.runs.json` (plan 001) | `fixtures/wildfire-model/evidence-two-runs.jsonl`, `….runs.json` | S2 |
| `fixtures/grid-burnt-block.json` (plan 001) | `fixtures/wildfire-model/grid-burnt-block.json` | S2 |
| `fixtures/log-stream-rung1.jsonl` (plan 001) | `fixtures/wildfire-model/log-stream-rung1.jsonl` | S2 |
| `fixtures/skeleton-results.json` (plan 001) | `fixtures/wildfire-model/skeleton-results.json` | S2 |
| `fixtures/engine/`, `fixtures/engine/proposals/<name>.json` (plan 003) | `fixtures/wildfire-model/engine/`, `fixtures/wildfire-model/engine/proposals/<name>.json` | S2 |
| `apps/activity/public/sim/index.html` (plan 001); served as `/sim/index.html` | `apps/activity/public/sim/wildfire-model/index.html`; served as `/sim/wildfire-model/index.html` | S2 |

## Sources

- Owner rulings: plan 003 amendments 58–67; this plan, amendments 68–71.
- `docs/research/generalisation/coupling-audit.md` (audit of `b55eb9d`).
- `docs/sims/flooding-model/INVENTORY.md`, `CURRICULUM.md`;
  `docs/sims/connected-bio-spaces/INVENTORY.md`, `CURRICULUM.md`.
- `docs/research/saved-runs/history-systems-and-capabilities.md`.
- `docs/brainstorms/2026-11-30-saved-runs-requirements.md`.
- `upstream/coachmarks` at `ace70bc` (for S8).
- Review of 2026-11-30: four reviewers' findings, summarised in "Corrections from review".
