---
title: "feat: the storyboard — an open-construction notebook shared across a section's activities"
type: feat
status: active 2026-12-10 (owner's brief of 2026-12-10; best guesses in force)
date: 2026-12-10
---

# Plan 025: the storyboard

**The goal in one sentence:** a student builds an argument across all of a section's activities in a full-page,
graph-paper storyboard: pages with titles, large handwritten text, claim cards, run cards and annotated artifact view
cards of runs, arranged in rows that flow, fed from a drawer of the runs and claims they added.

**Where.** Repo `/Users/chaddorsey/Dropbox/dev/hazbot`, local only. Integration branch `flood-engine` (worktree
`/Users/chaddorsey/.hazbot-worktrees/engine`). Each unit has its own worktree. **This document governs**; where a
brief or a chat message differs, this doc wins.

## The owner's brief (2026-12-10, verbatim)

> The main thing we want to do is to develop a storyboard functionality that spans across all the activities in a
> section so it's shared by all the activities in flood, for example. This is a place where students can construct
> arguments and communicate logic trains built from the claims and experiences they have collected. This should be
> another tab, accessed by clicking a storyboard notebook icon in the upper right to toggle (slide in and toggle slide
> back out) an open-construction notebook that takes over the majority of the page. This should have graph paper
> background and be an open space for constructing an argument communicating a series of ideas. The student should be
> able to add pages with a plus icon. On any page, the student should be able to pull in claims (displayed as full
> readable text cards), access and display their associated runs (displayable as run cards next to the claim statement
> by expanding the claim statement and checking checkboxes by the desired runs). Primarily, though, the student should
> be able to construct an argument with text statements and artifacts, where the artifacts are elements displayed from
> runs. A run added to the notebook can be shown as an artifact view card. Artifact view cards can be single or dual
> -- single-view cards show only one thing, and dual-view cards show two things at once--in both cases showing
> elements from the same run. An artifact view card of a run can show any primary visual element from the run in
> either of the two slots. For example, a dual-view flood run artifact view card could show a graph of a flood on one
> side and the peak-stage map view on another. Or it could show the main graph and the Gauge 2 graph as two sides of
> the view card. An artifact view card is generated from any run card in the notebook by pressing a Create Card button
> on the run card; arbitrary numbers of view cards can be generated from a given run card. An artifact view card can
> be flipped over to show a text card with the basic stats about the run, and both artifact view cards and run cards
> have replay buttons.
>
> In the notebook, text statements can be created with a typing tool and artifact cards can be freel moved and
> situated within the text, so the notebook can be used to construct an open-ended story with view cards and words.
> Each tab of the notebook can be given a title. Writing in the notebook is large font by nature and typing shows up
> in our handwriting font. Objects can be freely moved around but stay neatly in horizontal rows and flow from one row
> to the next as more typing is added.
>
> Artifact view cards also have a drawing overlay with basic drawing and annotation tools including highlights,
> callouts, and shape figures, and an undo button that allows for undo until a given drawing state is saved. These can
> be used to annotate/draw over either view of a dual card (they appear on the side of each view portion when a pencil
> icon is clicked) and saved -- re-editing with the pencil icon allows the annotation/drawings to be edited again.
> Drawing annotations are SVG overlay shapes.
>
> Students can add runs or claims to their notebook with a button on each and added runs and claims appear in a
> drawer at the bottom of the notebook that persists across notebook tabs. Runs or claims can be dragged out of the
> drawer onto the notebook space -- as they are, they appear as copies, so the original stays in the drawer for future
> use.
>
> Plan this out, asking any questions as needed, then tackle it with subagents fanned out for maximum efficiency. Test
> in the browser as needed but plan that testing efficiently so we maximize creation resources and do not waste time
> waiting for browser queues -- we only have a couple hours to make this all, but need to make it function
> excellently and appear clear and beautiful and function logically.

## Start here

1. `apps/activity/src/storyboard/types.ts`: **the shared contract** (the stored document, sources, annotator, cards).
   Every unit builds against it. Do not change a shape in it; report a needed change to the orchestrator.
2. What exists to reuse (read before writing anything new):
   - `features/notebook.ts`: the notebook, its paper look, `--nb-hand` (the handwriting font "Notebook Hand"), the
     wide state. The storyboard is a separate surface, not a third notebook tab (SB-D2).
   - `features/run-cards.ts` + `evidence/run-card-face.ts` + `sims/flooding-model/run-card-face.ts`: the rich run
     card: `RunCardGraph` (ids `area`, `gauge1`..; fixed axes; `seriesPaths`), the chips, the pictures at the peak and
     at the end (content store pieces), the Replay button.
   - `features/claim-cards.ts` + `evidence/claims.ts`: the student's claims ("I think" / "I claim"), their evidence
     (saved items), "Past activities".
   - `features/saved-runs.ts`, `evidence/saved.ts`, `features/replay.ts`: saved items, their ids, the replay viewer.
   - `features/scaffold-words.ts`: how words are shown (approved always; a draft only with `drafts=1`, marked).

## Decided (best guesses; the owner's later answers win)

| Id | Decision | Why / rejected |
|---|---|---|
| SB-D1 | **Stored outside the evidence record**, in its own localStorage document keyed by curriculum (`storyboard:<curriculum id>`), so every page of the section opens the same storyboard. No new record entry kinds. | Replay (`63b903c0…`) and H2 (`cdd032f3…`) cannot move; time. Rejected for now: record entries per edit (reporting can read the stored document later). |
| SB-D2 | **A separate surface**, not a tab of the side notebook: an icon button fixed at the upper right toggles a panel that slides in from the right and covers about 94% of the page (the page behind is dimmed, still visible at the left edge). Escape and the icon slide it back. | The owner: "toggle (slide in and toggle slide back out) an open-construction notebook that takes over the majority of the page". |
| SB-D3 | **Switch `storyboard=1`**; mounted on every page of a curriculum that has a run-card face (flood). Without it nothing exists (DOM byte-identical; test). It joins flood's profile when the owner approves the words (SB-Q1); until then test with `&storyboard=1&drafts=1`. | Standing rules: switch-gated; new student-facing words are drafts until approved. |
| SB-D4 | **Pages** are tabs along the top with an editable title each (placeholder words) and a plus icon to add one; a page can be deleted from its tab (with an in-page confirm) when more than one exists. | Brief. |
| SB-D5 | **Layout: one flowing sequence of blocks per page**, drawn as wrapping rows (flex-wrap). A block is a text block or a card. Cards are row items; a text block is a row item that takes the remaining width of its row (and at least ~320 px), so text sits beside cards and wraps to the next row as it grows. Dragging a block shows an insertion marker between blocks and drops it there. | "Objects can be freely moved around but stay neatly in horizontal rows and flow from one row to the next as more typing is added." Rejected: free x/y canvas (does not stay in rows or flow). |
| SB-D6 | **Typing tool:** a "T" tool; with it, a click on the paper puts a caret in a new text block at the nearest gap (a click in an existing text edits it). Text is 26 px in `--nb-hand`, line-height on the 24 px grid ×1.5. An emptied text block is removed on blur. | Brief: large, handwriting font. |
| SB-D7 | **Drawer** at the bottom of the panel, the same on every page: tiles of the runs and claims the student added. Dragging a tile onto the paper inserts a COPY at the drop gap; the tile stays. A tile can be removed from the drawer (an ✕ on hover). Added with an "Add to storyboard" button on each notebook run card and claim card. | Brief. |
| SB-D8 | **Claim card:** the full text, its state ("I think" / "I claim"), where it was made. Expand shows its cited runs with a checkbox each; a checked run appears as a run card right after the claim (unchecking removes that one). | Brief. |
| SB-D9 | **Run card:** the rich run card's face (graph, map picture, chips), Replay, and **Create Card**, which inserts a new artifact card after it (dual by default: main graph + picture at the peak when it exists, else single main graph). Any number. | Brief. |
| SB-D10 | **Artifact view card:** single or dual (a toggle); each slot has a small picker of the run's views (every graph of the face, the picture at the peak, the picture at the end). Flip shows the stats side (the run's label, its settings chips, and per graph its peak value and when). Replay on the card. | Brief. |
| SB-D11 | **Drawing:** a pencil on each slot opens the tools beside that slot: pen, highlight, rectangle, ellipse, arrow, callout (with text), four colours, Undo (back to the state the session opened with), Save, Cancel. Shapes are SVG, stored per slot in 0..1 coordinates, redrawn as an overlay; the pencil reopens them for editing (select to move or delete). | Brief. |
| SB-D12 | **Replay** from the storyboard slides the panel out and plays the run in the existing replay viewer; closing the replay does not reopen the panel. A run of another page: Replay is disabled with a title saying where it was run. | The replay viewer plays in the page's simulation frame; cross-page replay is not built. |
| SB-D13 | **Names no simulation.** Everything is built on the run-card face and the claims folds; flood is the first curriculum. Wildfire gets it when it has a face. | Memory: common framework. |
| SB-D14 | **Look:** graph paper (fine 12 px grid, bold line every 60 px, pale blue on warm white), cards as paper cards with a soft shadow, slightly rounded; the notebook's palette and hand. Clear, calm, beautiful: the brief asks for it. | |

## Units (parallel; each its own worktree cut from the commit that adds this plan)

- **SB-A, shell + editor + store** (`storyboard/store.ts`, `shell.ts`, `editor.ts`, `switch.ts`, mount in `main.ts`):
  SB-D1..D7, D14. Card blocks are drawn through a `RenderCard` passed in; until SB-B merges, a plain placeholder.
  Exports `mountStoryboard(options)`.
- **SB-B, cards** (`storyboard/cards.ts`, `storyboard/card-style.ts`): `renderCard: RenderCard`,
  `renderDrawerItem: RenderDrawerItem` (SB-D8..D10, D12's buttons). Built and tested against a fake `StorySources`.
- **SB-C, annotator** (`storyboard/annotate.ts`): `openAnnotator: OpenAnnotator`, `drawShapes: DrawShapes` (SB-D11).
- **SB-D, sources + add buttons** (`storyboard/sources.ts`; small edits in `features/claim-cards.ts`,
  `features/saved-runs.ts` / `run-cards.ts`): `createStorySources(...)`: `StorySources` from the record (claims of
  every page of the curriculum; saved runs with their face facts, pictures, views, stats, replay), and the "Add to
  storyboard" buttons (which call an `addToDrawer(item)` the mount provides; absent without `storyboard=1`).
- **SB-E, integration and polish** (after A–D merge): wire them, enter the words as draft rows `W-SB-*` in the wording
  store, one live-browser pass on flood (1440x900 and 1280x800), fix what is rough, one e2e spec
  `sb1-storyboard.spec.ts`, completion note, pictures.

## Testing (the owner: do not waste time on browser queues)

- Units A–D: tsc + their own vitest files (jsdom) only. **No Playwright run.** A unit may look once in one live
  browser on a warm dev server if it must judge a look; SB-B and SB-C can use a small static test page instead.
- SB-E: one live browser for honing; then ONE Playwright invocation of its one spec. No other specs.
- The orchestrator runs tsc, the full activity vitest and replay once on the merged tree. H2 is not run (no record,
  engine or store change); if any unit touches those, it says so.

## Boundaries — do not

- Write to the evidence record, or add an entry kind. Change the engine, the stores or any approved wording.
- Show a word that is not a `W-SB-*` row (draft until approved) or an already approved word reused in its own sense.
- Change the side notebook's behaviour (only add the "Add to storyboard" buttons, absent without the switch).
- Push, add a remote, call a network or a model API.

**Bail out and report — do not decide:** replay moves; a needed change to `storyboard/types.ts`; anything that would
need a record entry.

## Open for the owner (best guesses in force)

- **SB-Q1.** The words (drafted by the units; listed by SB-E).
- **SB-Q2.** Should storyboard edits be written to the record for reporting? Best guess: later.
- **SB-Q3.** Replay of a run from another page (SB-D12). Best guess: disabled for now.
- **SB-Q4.** Put `storyboard=1` in flood's profile once the words are approved. Best guess: yes.

## Amendment 1 (the owner, 2026-12-10): every simulation's views, and a card captures a moment

The owner, verbatim:

> Those are good guesses -- note that we want this for wildfire and evolution readiness too, so the views an artifact
> card can show need to encompass them as well. For wildfire, it may be the map and the graph. For evolution
> readiness, it may be any of a number of graphs, or all the graphs in a multi-view, or the model view. For Flood, it
> may also be a Lab model. The artifact card view can come from any point in the run, so there needs to be an
> affordance to skim the run and select the moment the artifact card will capture -- if it doesn't make sense to add
> that skimming in the run cards as they sit in the notebook, we can add an affordance to replays that are triggered
> from notebook run cards that allows the user to "Create a card from this moment" when the replay is paused.

The best guesses are confirmed ("Those are good guesses"). What changes:

- **SB-D15. Views come from the simulation, never from the storyboard.** A simulation gives its runs' views through one
  provider (a `storyViews` member beside its run-card face): a list of `RunView`s per saved item. The storyboard
  names no view kind. Providers to build:
  - **flood:** the graphs (area, gauges) and the map pictures;
  - **flood's Lab companion runs:** the Lab model picture and its graph;
  - **wildfire:** the map picture and the graph;
  - **evolution readiness:** each graph, "all graphs" as one multi-view, and the model view. That simulation is built in another session (plans 022 and 023, branch `evolution-readiness`); this plan documents the provider interface so it can supply one.
- **SB-D16. A card captures a moment.** `ArtifactBlock.moment` (types.ts) is in the run's own time steps.
  - **Graphs** mark the moment (a line and the value there). A slider on the artifact card skims the run for graph views (`RunSource.timeline`).
  - **Model and map pictures at an arbitrary moment come from the replay** (the owner's second option). A replay started from a storyboard run card shows **"Create a card from this moment"** while paused. It takes the picture of the model as it stands (the same mechanism as the pictures at the peak and at the end), keeps it in the content store, and adds an artifact card at that moment to the page the run card is on. The storyboard then slides back in.
  - Rejected: skimming the model inside the run card itself. The model's pictures exist only where the simulation is running or replaying.
- **Contract:** `ArtifactBlock.moment?`, `RunView.render(host, at?)`, `RunSource.timeline?` (all optional, additive).
- **Units:**
  - SB-B and SB-D take the additive fields now.
  - **SB-F** (after A–D merge, beside SB-E): the provider member and flood's, Lab's and wildfire's providers; the moment slider; "Create a card from this moment" in the replay.
- **Words added:** "Create a card from this moment" (the owner's own words), and the moment label.

## To consider after this plan (the owner, 2026-12-10)

The owner, verbatim: "Make a note that after this all we want to consider whether/how Lab runs should keep their data
series."

- **Why it came up.** A saved Lab run keeps no data series, and its card has no graph. So on the storyboard a Lab run shows only the model picture and moment pictures. It has no graph view and no timeline to skim (unit SB-F, `docs/completion/025-SBF.md`, "Lab graph: missing").
- **What to decide.** Whether a Lab run should save a time-course read with the run, and if so how.
  - Where it is stored: the record, or the content store.
  - What it costs in size.
  - Whether it moves the replay or H2 pins.
- **Status.** Not decided and not built. Nothing in this plan depends on it.

## After flood is solid (the owner, 2026-12-10: "yes")

The orchestrator asked whether to plan on both of these once flood is solid, and the owner answered "yes":
1. **Wildfire switch-on** (unit SB-W). Mount the storyboard on wildfire with `wildfireStoryViews`, try it on a real wildfire session, and list what is thin: no chips, no stats, no picture at the peak.
2. **A brief for the evolution readiness session:** `docs/handoff/025-storyboard-for-evolution-readiness.md`. It is written; that session builds the provider. Nothing in it has been tried on that branch.

## Amendment 2 (the owner, 2026-12-10): a drawing belongs to the view it was drawn on

The owner, verbatim:

> Drawings on artifact cards should be tied to the specific thing they were drawn on -- if I draw on a graph and
> then switch the card to the map, the drawing should not show back up; it should show back up only when I
> pulldown-toggle back to the graph it was drawn on.

- **SB-D17.** An artifact card keeps its drawings by VIEW id: `ArtifactBlock.drawings` (types.ts), an additive field.
  - A slot shows only the drawing of the view it is showing. The pencil edits that view's drawing.
  - Switching the slot's picker to another view hides the drawing and keeps it. Switching back shows it again.
  - Going from two views to one keeps the hidden view's drawing.
  - The same view shown in both slots shows the same drawing in both.
- **Cards saved before this amendment** hold `annotations` per slot. They are read as slot i's shapes belonging to `views[i]`, and are written back as `drawings` at the next save.
- **Not decided (best guess in force):** a drawing does not depend on the moment. A drawing on the main graph shows at every moment of the slider. A moment picture is its own view (`picture:moment:<step>`), so a drawing on one belongs to that moment's picture only.
- **Built by SB-E.**

## To revisit in the next phase (the owner, 2026-12-10): Hazbot's graph abilities on flood

The owner, verbatim: "Note also that flood doesn't have some hazbot graph abilities (definitely highlighting; also
perhaps changing graph tabs??) -- we should revisit that in the next phase."

- **What is known.** The owner reports that on flood Hazbot cannot highlight on the graph, and may not be able to change graph tabs (Graph, Gauge 1 to 3).
- **Not yet checked by the orchestrator.** The actions concerned are in `packages/contracts/src/actions.ts`: `highlightGraph`, `clearGraphHighlight`, `openGraph`, `closeGraph` and `setGraphRange`. Which of them flood's adapter realises is recorded per simulation in `docs/pedagogy/store/surface.json`.
- **First step next phase.** Read flood's rows there, and try each action on a flood page.
- **Status.** Not decided and not built. Outside plan 025.

## Owner's decisions review, round 5 (2026-12-10, verbatim)

> Decisions review: answers (untouched items = best guess)
> SB-moment-pic: CHANGED to "Make the slider switch the picture to the nearest captured moment"
> SB-replay-other: best guess "Keep for now" — NOTE: Add a question option (and link) to switch to the appropriate page to see the replay??
> SB-record: CHANGED to "Now" — NOTE: Edits, storyboard content, and logging of storyboard creation should be saved in the logs and the evidence record.

Every other item takes its best guess. The items are on the decisions page (`review5/index.html`, round 5). The orchestrator reads them as follows.

**Words: approved as drafted.** All `W-SB-*` words in `docs/completion/025-SBE.md` are approved, including "The picture could not be taken. Try again." and the view names "Map" and "Model". They go into the wording store as approved rows.

**Behaviour**
- **SB-profile: yes.** `storyboard=1` joins flood's default profile now that the words are approved.
- **SB-moment-pic, the owner's change.** The moment slider also moves a picture slot: the slot shows the captured moment picture NEAREST to the slider's moment.
  - The orchestrator's reading: this applies to a slot showing a captured moment picture (`picture:moment:<step>`). A slot showing the picture at the peak or at the end keeps it, because those are named views the student chose.
  - With "Whole run" selected, a moment-picture slot keeps the picture it has.
  - The slot's label shows the hour of the picture actually shown, so a student can see when it differs from the slider's hour.
- **SB-draw-moment: keep.** A graph's drawing does not depend on the moment.
- **SB-capture-tab: keep.** The capture is the map.
- **SB-axis: add** hour labels along the bottom of card graphs, with the axis word "Hours".
- **SB-tile: show** the graph and the map side by side on a run's drawer tile.
- **SB-reorder: add** drag-to-reorder for page tabs.
- **SB-replay-other: keep** Replay disabled for a run of another page. The owner's note is built as follows: beside the words "This run was made on another page." the card offers a link that goes to that page.
  - The link's words are NEW and are drafts until approved: "Go to that page to replay it".
  - Going there changes the page as the activity's own page change does. The storyboard is the same on every page.
- **SB-record, the owner's change: now.** "Edits, storyboard content, and logging of storyboard creation should be saved in the logs and the evidence record."
  - This REVERSES SB-D1's "no new record entry kinds" and the boundary "Do not write to the evidence record".
  - The localStorage document stays as the working copy. The record gains entries for the storyboard.
  - Unit SB-R designs and builds it. The replay pin must hold for records without the new entries. H2 reads cohort records, which have none.

**What comes next**
- **SB-wildfire:** do it next, and add settings chips and stats.
- **SB-evo:** the owner points the other session at the brief.
- **SB-lab:** consider after the storyboard is settled.
- **SB-hazbot-graph:** next phase.

**Units**
- **SB-G:** the words into the store, the profile, the slider and picture, the axis, the tile, the page reorder, the link to the run's page.
- **SB-R:** the record and the logs.
- **SB-W:** wildfire.

## Owner's decisions review, round 6 (2026-12-10, verbatim)

> Decisions review: answers (untouched items = best guess)
> WF-peak: CHANGED to "Show the hour the fire stopped growing instead"
> WF-claims: CHANGED to "Do it next"
> SBR-logs: best guess "The record is enough for now" — NOTE: We don't want to log to the Activity Player proper yet, but we do want to be able to perch these on a web page for demonstration use by multiple users -- we need to record logs per user/session (with the ability to reset the user/session and go back to a given user) in a way that can use generic IDs and also allow revisiting/reconnecting as an arbitrary user if someone has the user ID (our goal is for people to be able to test and evaluate these, and share their generic trials among each other for demonstration and testing purposes, so I can say "check out this user record" and supply a user ID, and the other person can load up that ID and see where I left the user, examine the dashboard, etc.
> SBR-dash: CHANGED to "Now"

Every other item takes its best guess. The items are on the decisions page (`review5/index.html`, round 6). The orchestrator reads them as follows.

**Words: approved as drafted.**
- `W-SB-replay-goto`: "Go to that page to replay it".
- `W-SB-too-large`: "That is too big to keep in the storyboard. Make it smaller, then save again."
- `W-SB-wf-sparks` "Sparks", `W-SB-wf-fastest` "fastest", `W-SB-wf-length` "Length", `W-SB-wf-hours` "{h} hours".
- The WF-peak change replaces the "fastest at hour N" stat, so `W-SB-wf-fastest` is approved but no longer shown. The new stat needs a word, and that word is a draft (unit SB-H).

**Wildfire**
- **WF-profile: yes.** `storyboard=1` joins wildfire's profile. `engine=causal` is already in it; `notebook=1` is added because the storyboard's shelf needs it. Unit SB-H checks what `notebook=1` changes on wildfire's pages, and reports before doing it if it changes anything beyond the notebook.
- **WF-peak, the owner's change.** Each zone's stat shows the hour the fire stopped growing, not the hour it burned fastest.
- **WF-graph: leave** the graph without numbers.
- **WF-claims, the owner's change: do it next.** Wildfire gets claim cards in its notebook (plan 020, WF2's follow-up F2), so wildfire claims reach the storyboard. Unit WF3.

**The record and the logs**
- **SBR-logs.** The record is enough; there is no Activity Player log yet. The owner's note is a new feature, and it is plan 029: `docs/plans/2026-12-10-029-feat-demo-users-and-shared-records-plan.md`.
- **SBR-settle: accept. SBR-cap: keep.**
- **SBR-dash, the owner's change: now.** The researcher dashboard lists storyboard activity. Unit RD1.

**Behaviour**
- **SB-slider-named: keep.** Named views stay put.
- **SB-link-quiet: disable** the link while a page change is not allowed.

**For the other session**
- **EVO-resvg: done** by that session on 2026-12-10.

**Units**
- **SB-H:** the approvals, the peak stat, wildfire's profile, the link.
- **WF3:** wildfire claim cards.
- **RD1:** the dashboard.
- **Plan 029's units.**

## Owner's answers after round 6 (2026-12-10, verbatim)

The orchestrator put three options for wildfire's default settings (A: the storyboard alone; B: the storyboard and the
notebook, so claims, claim cards and the card dock with sparkles come to wildfire by default; C: leave it), and two
smaller questions (1: approve the draft word "stopped growing"; 2: leave the disabled page link without a tooltip).

The owner: "go with B for wildfire and approve 1&2."

- **Wildfire's profile gains `notebook=1` and `storyboard=1`** (it already has `engine=causal`). The owner chose this
  knowing what `docs/completion/025-SBH.md` found: on wildfire `notebook=1` also moves the statement card into the
  claim dock with sparkles, and (020-WF3) replaces wildfire's own thinking box with the claim cards.
- **`W-SB-wf-stopped` "stopped growing": approved as drafted.**
- **The disabled "Go to that page to replay it" link stays without a tooltip.**
- Unit SB-I.
