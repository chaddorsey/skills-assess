# Control glosses for the tour stops that have none — PROPOSED, NOT APPROVED

Written 2026-12-14 by plan 031 unit W (branch `ux031-content`). Governing doc:
`docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md`, last section, item W3 (the owner: "By
captions, do you mean glosses? Can we add those?"). The stops come from unit T's list (`docs/completion/031-T.md`,
"Per family", and row `T-no-gloss-stops` in `docs/completion/031-T-rows.json`).

**State (read this first).**

- A **gloss** is the yellow box beside a ringed control that says what the control's word means (flood's "Amount of
  Rain: how heavy the rain is while it falls."). Since unit T, a page tour shows the control's APPROVED gloss with each
  ring. These stops have none, so they show none.
- Every line below is a **draft for your review only**. None is in an app store yet, and none is shown, even with
  `drafts=1`: the tour shows approved gloss lines only (`apps/activity/src/features/tour-glosses.ts`, unit T's code), and
  the stores differ per family (see `docs/completion/031-W.md`, "Where an approved gloss goes"). An approved line goes
  into its family's gloss store as an approved row and then shows with the tour.
- Form: flood's (`Word: what it means.`), one short sentence, the control's own label as the word. Evolution
  Readiness's lines are written for its fourth-grade readers. Each line's source is the approved caption or text that
  already says what the control does, or the model's inventory.
- How to answer: on each `Owner:` line write `approve`, `edit:` and the exact words, or `drop`. The same choices are
  rows `W3-gloss-*` in `docs/completion/031-W-rows.json`.

## Wildfire

| Stop | Draft gloss | Source |
|---|---|---|
| a2p4 Graph tab (`right-panel-tab`) | Graph: shows the number of acres burned in each zone. | `docs/pedagogy/wildfire-model/PAGES.md`:610, verbatim in part: "You might have noticed the Graph tab on the Wildfire Explorer. It shows you the number of acres burned in each zone." (Unit T's row `T-wf-graph-tab` offers the other way: show the approved W4-W-graph at the tab.) |

- **Owner:**

## Flood

| Stop | Draft gloss | Source |
|---|---|---|
| a1p7, open: Maps tab (`maps-tab`) | Maps: the same land shown in other ways, such as how high it is. | Approved caption W-FR-a1p7-aff-3 "The Maps tab shows the land in other ways."; approved gloss W4-topographic "Topography: the elevation of the land." |
| a1p7: time slider (`time-slider`) | Time slider: drag it to see any moment of the flood again. | Approved caption W-FR-a1p7-aff-2 "To look again, drag the time slider to any moment of the flood." (the owner removed the "To look again" clause for the gloss, iteration 3) |
| every flood page tour's last stop: Start (`start-stop-button`) | Start: begins the storm. Press it again to stop. | Approved caption W-FR-a1p7-aff-1 "Start the storm and watch the map as the water spreads."; `docs/sims/flooding-model/INVENTORY.md` (the start/stop button) |
| open: the question field (`page:question`) | Your question: write the question you want to explore, or choose one. | Approved W-CQ-write "What question are you exploring?" and W-CQ-choose-link "Not sure? Choose a question to investigate" |
| open: the notebook (`page:notebook`) | Notebook: where your questions, claims and runs are kept. | Approved caption W-FR-open-aff-2 "To keep track, save your ideas and your runs in your notebook."; the tabs My Questions, My Claims, My Runs (the owner's words) |
| open: the Lab tabs (`model-tab:lab:a2p5`, `model-tab:lab:a3p2`) | Water close-up: a closer look at how water moves under the ground. | Approved caption W-FR-open-aff-3 "To see what happens under the ground, try the Lab tab."; the tabs' approved labels "Water close-up: water table" and "Water close-up: farm and pavement" (W-CO-tab-lab-*) |

- **Owner:**

## The Lab (a2p5, a3p2)

Note: your plan 016 ruling OL11 gave the Lab face no glosses. An approved line here would reverse that for these
three controls; row `W3-gloss-lab` asks.

| Stop | Draft gloss | Source |
|---|---|---|
| Starting Water Level (`template-pulldown`) | Starting Water Level: how much water is in the ground when the model starts. | `docs/sims/lab/INVENTORY.md` line 65 (label "Starting Water Level"; Low, Medium, High water-table templates); approved flood gloss W4-starting-water-level |
| Rain amount (`rain-slider`) | Rain amount: how much rain falls. Slide toward the umbrella for more. | INVENTORY.md line 66 (slider "Rain amount", sun at the left end, umbrella at the right) |
| Start/Pause (`start-pause`) | Start: runs the model. Press it again to pause. | INVENTORY.md line 67 (Start/Pause, play/pause icon) |

- **Owner:**

## Evolution Readiness (21 page tours)

Every stop already has your approved caption (W-FR-E-*, which says what to do); these lines say what the control is.
Controls that share a job share one line.

| Stops (anchors) | Draft gloss | Source |
|---|---|---|
| Seeds (`add-seeds`, `add-seeds-1`, `add-seeds-x`) | Seeds: click a seed packet, then click a flower box to plant. | Approved caption W-FR-E-a1p3-cap-seeds "Plant the seeds by clicking on the seed packet button and then clicking inside the flower boxes." |
| Grass (`add-grass`, `add-grass-a`) | Grass: click it, then click in the field to plant grass. | W-FR-E-a7p5-cap-grass "Plant Grass A by clicking the Grass A button, then clicking in the environment." |
| Rabbits (`add-rabbits`) | Rabbits: adds rabbits to the model. | W-FR-E-a8p4-cap-rabbits "Click the rabbit button to add a population of rabbits to the Virtual Ecosystem." |
| Foxes (`add-foxes`) | Foxes: adds foxes to the model. | W-FR-E-a10p9-cap-animals "Add plants and animals to the model." |
| Remove foxes, Remove hawks (`remove-foxes`, `remove-hawks`) | Remove: takes these animals out of the model. | `docs/sims/evolution-readiness/INVENTORY.md` "Controls" ("an optional remove button") |
| Build Dam (`build-button`) | Build Dam: puts a dam in the model. | W-FR-E-a8p4-cap-dam "After a few seconds, press the button to Build Dam." |
| Remove Dam (`remove-button`) | Remove Dam: takes the dam away. | W-FR-E-a8p6-cap-dam "After a few seconds, press the button to Remove the Dam." |
| Graph (`make-graph`) | Graph: shows how many plants there are. | INVENTORY.md, incarnation 3 (`make-graph`, `chart`) |
| Information Tool (`info`) | Information Tool: click a plant to learn more about it. | W-FR-E-a5p2-cap-info "Use the Information Tool to get more information about a plant." |
| Carry (`carry`) | Carry: picks up a plant so you can move it. | W-FR-E-a2p7-cap-carry "Move wilted baby plants to a better flower box with the carry button." |
| White / Sandy / Brown (`mountains1`) | White, Sandy, Brown: the colour of the ground. | INVENTORY.md "Controls": the three radios "White / Sandy / Brown". NOTE: the same line says they are wired to nothing (K13); a gloss would describe a control that does nothing. |
| Show Graph (`chart-visibility`) | Show Graph: shows or hides the graph. | INVENTORY.md "Graphs": `mountain-sunlight-variation` "hides its bars until 'Show Graph'" |
| Arrows (`up`) | Arrows: move your rabbit up, down, left and right. | W-FR-E-a6p2-cap-arrows "Use the up, down, left and right arrows to move your rabbit." |
| Hunger meter (`hunger-slider`) | Hunger meter: shows how hungry your rabbit is. | W-FR-E-a6p2-cap-slider "Watch the slider to see how hungry your rabbit is." |
| Rainfall (`water-level-select`) | Rainfall: choose how much rain falls. | INVENTORY.md "Controls": the rain dialog (`water-level-select`, "Ok"); W-FR-E-a7p3-cap-rain |
| Ok (`rain-ok`) | Ok: starts with the rainfall you chose. | INVENTORY.md "Controls": the add button stays disabled until the rain dialog is answered |
| Play (`play`) | Play: starts the model. Press it again to pause. | W-FR-E-a1p3-cap-play "Click the Play button to start growing the plants."; INVENTORY.md (the toolbar's play/pause) |

- **Owner:**
