# Sources for the context slides' pictures (plan 020, unit CX1)

Every picture the context slides show (`apps/activity/src/curricula/geo-flood-678/context.ts`). Two kinds are committed
here; the third is the opening clip's own poster, committed earlier with its credits.

**Why module pictures are committed now.** Until 2026-12-08 the module's pictures were for internal testing only and
never committed (`apps/activity/public/resource-media/`, gitignored). The owner lifted that for these slides, verbatim
(`docs/pedagogy/review/activity-context-flood-2026-12-08.md`, "Owner's answers (2026-12-08, verbatim)"): "The module's
pictures are cleared for use in this context -- they are already part of publicly available activities we own the
rights to. Slides may use screenshots of the model where appropriate and useful." Only the four module pictures below
are committed; the rest of `resource-media` stays uncommitted.

## Module pictures (Concord sequence 678, the Flood Risks & Impacts module)

Each came from the copy held outside the repository (`/Users/chaddorsey/hazbot-data/flood-media/`, fetched by plan 019
R2; `manifest.tsv` gives the URL), via `apps/activity/public/resource-media/flood/`, and was re-encoded as JPEG with
ffmpeg (command given). No crop. The page and line are in `docs/pedagogy/flooding-model/PAGES.md` (generated; the
picture shows there only as its interactive id).

| File | Module id | Page, PAGES.md line | Original file (sha1 of the held copy) | What it shows | How made |
|---|---|---|---|---|---|
| `flood/elkader-10yr.jpg` | `CI-a2p2-22270` | a2p2, lines 647, 653–659 | https://has-production.s3.amazonaws.com/resources/geohazard-flood/Elkader10yr.png (`000e814a2934`) | Elkader, Iowa: a 10-year flood's extent (IFIS map) | `ffmpeg -i Elkader10yr.png -q:v 4` (830x879) |
| `flood/elkader-500yr.jpg` | `CI-a2p2-22271` | a2p2, lines 647, 653–659 | https://has-production.s3.amazonaws.com/resources/geohazard-flood/Elkader500yr.png (`9a64620af49f`) | Elkader, Iowa: a 500-year flood's extent | `ffmpeg -i Elkader500yr.png -q:v 4` (828x890) |
| `flood/inundation.jpg` | `CI-a4p2-22345` | a4p2, line 1453 | https://has-production.s3.amazonaws.com/resources/geohazard-flood/Inundation.png (`4eee2de44064`) | A house nearly under flood water (weather.gov, per E1b) | `ffmpeg -i Inundation.png -q:v 3` (667x374) |
| `flood/levee-concrete.jpg` | `CI-a4p4-22352` | a4p4, lines 1609–1623 | https://has-production.s3.amazonaws.com/resources/geohazard-flood/Twall-Iwall-2.jpg (`5e4692c0e64d`) | A concrete levee beside a river (Roy Arrigo, Greater Greater Washington, per E1b) | `ffmpeg -i Twall-Iwall-2.jpg -vf scale=800:-1 -q:v 4` (800x600) |

Not used, though held: `CI-a4p4-22353` (a levee being repaired after a break; the model never breaks a levee,
W6-levees-hold, so it was left out), `CI-a4p3-22351` (iStock video; the review sheet: "treat as unusable"), the
Turkey River photos and the climate graph (no slide names them; the climate link is held back by the owner's
W5-warming ruling).

## Model pictures (the Flood Explorer itself)

Captured once on 2026-12-08 by `apps/activity/e2e/cx1-capture.skip.ts` (config `apps/activity/cx1-capture.config.ts`):
the real simulation as the app embeds it (`apps/activity/public/sim/flooding-model/index.html`), loaded on its own with
one page's parameters from `apps/activity/src/sims/flooding-model/pages.json` (or `open-page.json`), in a 1280x800
headless Chrome window (GPU renderer), cut from the window as JPEG quality 80. Nothing of ours is on the page.
Control pictures were taken at device scale 2. The simulation is Concord's `flooding-model` (MIT); the owner's answer
above clears model screenshots for the slides.

| File | Page parameters | What was done | Region of the window |
|---|---|---|---|
| `flood/model-past-topo.jpg` | a1p7 | as it loads | map, x0 y22 640x698 |
| `flood/model-past-3d.jpg` | a1p7 | one mouse drag up on the map (320,420 to 320,330), tilting the 3D view | map |
| `flood/model-gauges.jpg` | a2p6 | as it loads (the three gauge markers on the map) | map |
| `flood/model-past-street.jpg` | a1p7 with `mapType=street` | as it loads | map |
| `flood/model-present-street.jpg` | a4p5 | as it loads | map |
| `flood/model-present-permeability.jpg` | a3p4 | the Maps tab pressed, so the simulation's own Key shows | x0 y22 1280x698 |
| `flood/model-extreme-controls.jpg` | a5p2 | the Storm Duration list opened (Very Long showing; Ext on the rain slider) | x270 y560 260x240 (scale 2) |
| `flood/model-future-map.jpg` | a5p4 | as it loads (permeability layer) | map |
| `flood/model-future-street.jpg` | a5p5 | as it loads | map |
| `flood/model-controls.jpg` | the open page | as it loads (the whole bottom bar) | x0 y722 1280x78 (scale 2) |
| `flood/model-past-flood-peak.jpg` | a2p1 with `startingWaterLevel=high` | Captured 2026-12-09 (plan 020 unit CX2, once). Amount of Rain set to Heavy, Storm Duration to Long, Start; the flood area read from `window.stores.floodAreaDataset.points` every 200 ms and the map cut the first time the area fell below its largest value. The printed reading, taken just after the cut: peak 1,832.5 acres, 1,572.5 acres at hour 102 (103 points); the picture's own clock shows 4 days 5 hours (hour 101), so it is about one to two hours after the peak, with the water still spread wide beside the river near Hidden Valley Farms and south of Silverton. 640x698, sha1 `ebc514d8e4ef` | map |

**Removed in plan 020 unit CX2:** `flood/model-graph-after-run.jpg` (the Total Flood Area graph after one run on a2p1;
Heavy, Long, Start, to day 14; graph panel x641 y70 639x650). The owner, 2026-12-09, on slide a2p1-4: "Can we find a
different slide here? Maybe a screenshot of the model map at high flood stage?" No other slide used it, so the file is
deleted; it is in git history at 9826b09, and `model-past-flood-peak.jpg` takes its place.

## Openly licensed pictures (the four slides the module could not supply)

The owner, 2026-12-08, verbatim ("1) yes"; the review sheet's "Owner, 2026-12-08, verbatim, on the four CX1
follow-ups", item 1): downloading openly licensed or public-domain pictures is approved for the four slides that had
none. Each was found on Wikimedia Commons with plain `curl` (its search and image-information API; no custom identity),
its licence read from the file's Commons metadata on 2026-12-08, looked at, and re-encoded as JPEG with ffmpeg (command
given). A CC BY picture shows its attribution line small under it (`credit` in
`apps/activity/src/curricula/geo-flood-678/context.ts`; fixed source text, not a wording row).

| File | Slide | Source page | Author | Licence | Attribution shown | sha1 of the download | How made |
|---|---|---|---|---|---|---|---|
| `flood/missouri-2018-2019.jpg` | A1 slide 2 | https://commons.wikimedia.org/wiki/File:Historic_floods_have_inundated_Nebraska_(40463013783).jpg (from https://www.flickr.com/photos/gsfc/40463013783/) | NASA Goddard Space Flight Center; Landsat 8 OLI false colour, the Missouri, Platte and Elkhorn Rivers, March 2018 (left) and March 16, 2019 (right) | CC BY 2.0 | "Image: NASA Goddard Space Flight Center (Landsat 8), CC BY 2.0" | `3d3a77d807a6` | `ffmpeg -i <original 700x742> -q:v 3` |
| `flood/kansas-city-1869.jpg` | A3 slide 1 (left) | https://commons.wikimedia.org/wiki/File:Bird%27s_eye_view_of_Kansas_City,_Missouri._Jan%27y._1869._LOC_73693480.jpg (Library of Congress 73693480) | A. Ruger, drawn; A. C. Christy, photographed; Merchant's Lithographing Co. (1869) | Public domain | none required | `172b51564edf` (the 1280 px Commons thumbnail) | `-vf "crop=1280:870:0:0,scale=800:-1" -q:v 4` (the title cartouche and library stamp cut off) |
| `flood/kansas-city-2008.jpg` | A3 slide 1 (right) | https://commons.wikimedia.org/wiki/File:Kansas_City_MO_Skyline_14July2008.jpg | User:Charvex (Wikimedia Commons), 14 July 2008 | Public domain (released by the author) | none required | `31773b872550` (1280 px thumbnail) | `-vf scale=800:-1 -q:v 4` |
| `flood/fast-water.jpg` | A4 slide 3 | https://commons.wikimedia.org/wiki/File:Tathatso_Wash_during_a_Flash_Flood_Event-July_2018_(51313687358).jpg | Grand Canyon National Park (Flickr), Tatahatso Wash during a flash flood, July 2018 | CC BY 2.0 | "Photo: Grand Canyon National Park, CC BY 2.0" | `82d48b95c43b` (1280 px thumbnail) | `-vf scale=960:-1 -q:v 4` |
| `flood/heavy-rain.jpg` | A5 slide 2 | https://commons.wikimedia.org/wiki/File:Downpour_on_a_river_(Unsplash).jpg | Christopher (Unsplash user kismet) | CC0 | none required | `2fc8cb8c317c` (1280 px thumbnail) | `-vf scale=960:-1 -q:v 4` |

Looked at and not used: the MODIS overview "Flooding in Midwest (MODIS 2019-03-25)" (PD; too small a scale to see a
river's edge), Sentinel-2 "2019 Midwestern U.S. floods" (CC BY 2.0; one date, no normal year), "View From Inner Canyon
During Bright Angel Flash Flood" (PD; mist, no water in view), "Flash Flood in Chepstow" (CC BY-SA 2.0; a child in the
picture), a NARA farmer in a downpour (PD; the rain barely shows), "Rain shaft 1" (CC BY-SA 2.5; a distant shower, not
a downpour).

## The opening clip's poster

`/opening/flood-opening.jpg` (Activity 1, slide 1, shown only when the clip is not in the modal): committed with the
opening; a frame of "Texas Army National Guard Soldiers Rescue Residents of Flooded Areas", public domain
(`apps/activity/public/opening/SOURCES.md`, shot 2).

# Evolution Readiness (plan 028, unit PIC)

Every picture the Evolution Readiness context slides show (`apps/activity/src/curricula/evolution-readiness/context.ts`,
generated from `docs/pedagogy/store/authored/scaffold-wording-evo.json`). All sixteen slides hold a still of the model
itself (source `model`); there are no module, clip or openly licensed pictures.

**The owner's ruling (2026-12-10).** The owner reviewed the sixteen stills (the review page, branch `er-pictures` at
`de9c47f9`); the answers are recorded in `docs/completion/028-OWNER-ANSWERS-2026-12-10.md`, "Third reading" (read
2026-12-10 after 23:41 UTC). Verbatim: "PIC-i1-1, i1-2, i1-3, i1-4, i2-1, i2-2, i2-3, i3-1, i3-2, i3-3, i4-1, i4-2, open-1,
open-2, open-3 | approve (picture and its alt text, as shown on the page from branch er-pictures at de9c47f9)" and
"PIC-i4-3 | reject: re-capture (the graph gave away the result)". So fifteen pictures and their alt texts are approved;
i4-3 was re-captured (below) and is not yet reviewed. open-2 was approved as an idea only: its labels read "[draft]" and
its question is an example, so it is to be re-captured once the question band's wording is approved
(`docs/completion/028-PIC.md`).

**The alt rows are still `draft` in the authored table.** The Evolution Readiness generator's guard (plan 023 D3, plan
026 S2: `evoOwnerApproval` in `scripts/pedagogy-scaffold-wording.mjs`) accepts `approved` only when `approvedBy.sheet`
is a file of `docs/completion/` in the repository that names the row as `row <id>:`. The owner's answers name the
pictures (`PIC-i1-1`, ...), not the rows (`row W-CX-i1-1-alt:`), and that file is not on this branch, so the guard
refuses; it was not loosened. The unit that applies approvals should flip `W-CX-<slide>-alt` to approved for the fifteen
slides above (not i4-3) with that file as the source. Like every Evolution Readiness word, the pictures show only with
`context=1&drafts=1` until then.

**Licence.** The simulation's art is our own redraw (plan 022, K12), so the stills carry no third-party licence and no
credit line. Nothing was copied from `upstream/`, and nothing was downloaded.

**How they were made.** Captured on 2026-12-10 by `apps/activity/e2e/er-context-capture.skip.ts` (config
`apps/activity/er-context-capture.config.ts`; the steps of each picture are data, `apps/activity/e2e/er-context-capture.json`).
The simulation is the build the app embeds (`apps/activity/public/sim/evolution-readiness/index.html?model=<the page's
incarnation>&seed=7`, git-ignored, copied from a worktree that had it built), loaded on its own inside a minimal host page
that only answers the shell's iframe-phone hello, so nothing of ours is on the page; `open-2.jpg` is the one exception, a
still of the activity itself. A 1280x800 headless Chrome window (GPU renderer); a region cut per file; JPEG quality 80;
small regions at device scale 2. Every step is one a student can take (press a toolbar button, click the field, move the
mouse, press a message's Ok); waits are on the model's own tick, season or hunger. `seed=7` fixes the model's draws, but a
run is real time, so a later capture can differ by a tick or two. The capture prints the model's tick and state at each
cut (`ER-CX` lines; in `docs/completion/028-PIC.md`).

Regions: *field* is the model's field canvas with its light column; *env* the field with its toolbar; *stage* the whole
model under its title strip (field, toolbar, side panel); `x@x0,y0,x1,y1` a part of region x in fractions.

| File | Slide | Page (incarnation) | What was done | Region | Size |
|---|---|---|---|---|---|
| `evolution-readiness/i1-1.jpg` | i1-1 | a1p1 (five-sunlight-one-plant) | as it loads: five empty boxes, a sun beside each, brightest at the top | field | 580x520 |
| `evolution-readiness/i1-2.jpg` | i1-2 | a1p2 (five-sunlight-three-plants) | as it loads; a close look at the two lowest boxes and the toolbar with its three seed packs | env@0,0.55,0.55,1, scale 2 | 644x524 |
| `evolution-readiness/i1-3.jpg` | i1-3 | a1p2 (five-sunlight-three-plants) | one seed of each pack in every box (15 clicks), Play, Pause at tick 10 (cut at tick 13): young plants in all five boxes, some already browning | field | 580x520 |
| `evolution-readiness/i1-4.jpg` | i1-4 | a5p1 (five-water-three-plants) | as it loads: five tall boxes and the water drop under each (toolbar cut off) | env@0,0,1,0.905 | 526x582 |
| `evolution-readiness/i2-1.jpg` | i2-1 | a2p1 (field-three-plants-breed-true) | three seeds of each pack in a row (pack 3 at the dim top, pack 1 in the middle, pack 2 at the bright bottom), Play, Pause in the first summer (tick 41): three rows of flowering plants | field | 574x670 |
| `evolution-readiness/i2-2-summer.jpg`, `i2-2-winter.jpg` | i2-2 (a pair) | a2p1 | three seeds of pack 1 in one row, Play; first summer (tick 42; three plants in flower); then the model's winter message's Ok, and the next winter, four ticks in (tick 167; snow; the model does not stop then, so no Pause) | field | 574x670 each |
| `evolution-readiness/i2-3-parent.jpg`, `i2-3-young.jpg` | i2-3 (a pair) | a2p1 | the same seeds and Play; first fall (tick 67): two parent plants with the seeds they dropped; Ok on the winter message; next summer (tick 125): young plants grown where the seeds fell (one has wilted) | field@0.35,0.42,0.85,0.72, scale 2 | 574x402 each |
| `evolution-readiness/i3-1.jpg` | i3-1 | a6p1 (rabbit-controllable) | Play, the up arrow pressed six times, Pause at tick 40: the rabbit on the grass, the arrows, hunger bar and graph | stage | 946x514 |
| `evolution-readiness/i3-2.jpg` | i3-2 | a6p1 | Play, the rabbit not moved, Pause once its hunger (100 minus energy) reached 60 (tick 121): time, arrows, the hunger bar with both labels | #side and the bar's lower label, scale 2 | 716x366 |
| `evolution-readiness/i3-3.jpg` | i3-3 | a9p1 (hawk-controllable) | Play, the mouse moved over the field (the hawk follows it), Pause at tick 90: the hawk over snowy grass with white and brown rabbits; the caught counter and rabbits graph | stage | 946x514 |
| `evolution-readiness/i4-1.jpg` | i4-1 | a4p1 (mountain-sunlight-variation) | Seeds, Play, at the first summer after tick 120 the second mountain height pressed, Pause: a row of mountains, flowering plants on both sides | stage | 753x607 |
| `evolution-readiness/i4-2.jpg` | i4-2 | a8p1 (dam-plants-rabbits) | Grass, Rabbits, Build Dam, Play, Pause at tick 230 (year 2): the dam and its pool, the water gauge, the two graphs | stage | 994x564 |
| `evolution-readiness/i4-3-field.jpg`, `i4-3-graph.jpg` | i4-3 (a pair) | a9p2 (hawk-rabbit-evolution) | Re-captured 2026-12-10 after the owner rejected the first still (`i4-3.jpg`, Pause at tick 60, deleted; in git history at `de9c47f9`), whose graph already showed the brown rabbits falling. One run: Grass, Rabbits, Hawks, Play, Pause at tick 2, the white and brown counts checked equal (15 and 15; `model.countRabbits()`; they part at tick 3, 15 and 13), the graph cut (one point at 15 for both, axes and legend); then Play, Pause at tick 21 and the field cut (white and brown rabbits grown big enough to see, two hawks). The two halves are 19 ticks apart; the field does not show the counts | graph (#graph) at tick 2; field at tick 21 | 470x310 and 450x450 |
| `evolution-readiness/open-1.jpg` | open-1 | a10p1 (super-model-no-foxes) | Grass, Rabbits, Hawks, Play, Pause at tick 30: all three kinds, the add buttons and the Remove buttons | stage | 996x618 |
| `evolution-readiness/open-2.jpg` | open-2 | the activity itself, `/?sim=evolution-readiness&page=a10p1&question=1&drafts=1` | the question "What happens to the rabbits if there are no hawks?" typed (an example written for the picture) and Save pressed: the band and its "What will you change to find out?" chips (two start pressed, from the keyword table). Every label carries "[draft]", as drafts=1 shows it | the band and its chips panel, scale 2 | 1564x386 |
| `evolution-readiness/open-3.jpg` | open-3 | a10p1 (super-model-no-foxes) | Grass, Rabbits, Hawks, Play, Pause at tick 350: the graph's three lines over about 20 s | #graph, scale 2 | 940x620 |
| `evolution-readiness/a2-1.jpg` | a2-1 | a2p2 (field-three-plants-breed-true) | as it loads, nothing planted: the empty Virtual Field, the sun beside each band of it dimmest at the top and brightest at the bottom, the toolbar with three seed packs | env | 580x753 |
| `evolution-readiness/a2-3.jpg` | a2-3 | a2p7 (three-sunlight) | as it loads: three empty flower boxes, a sun beside each, the one seed pack in the toolbar. Also the picture for a3-2 (same model, same state) | env | 586x554 |
| `evolution-readiness/a3-3.jpg` | a3-3 | a3p5 (field-one-plant-variation) | as it loads: the empty Virtual Field with its ten suns and the one seed pack | env | 580x753 |
| `evolution-readiness/a4-2.jpg` | a4-2 | a4p2 (field-one-plant-one-sunlight) | Seeds, 13 clicks spread over the field, Play (Pause and Play again at the first summer, tick 47, no cut kept), Pause at the second summer (tick 133): most plants in flower, several dry and brown | stage | 606x607 |
| `evolution-readiness/a5-1.jpg` | a5-1 | a5p2 (five-water-three-plants) | one seed of each of the packs X, Y and Z in the second, third and fourth boxes, Play, Pause at tick 15: three small young plants, the water drops under the boxes, the flower graph still empty | stage | 1006x644 |
| `evolution-readiness/a5-3.jpg` | a5-3 | a5p4 (field-water-one-plant-variation) | as it loads: the Virtual Field in ten bands of water, a drop under each from a little to a lot, "Money remaining: $20", the empty flower graph | stage | 1129x756 |
| `evolution-readiness/a6-3.jpg` | a6-3 | a6p4 (rabbit-controllable-multi) | Play, the first rabbit walked about in a small loop with the arrow buttons so it keeps eating, Pause at tick 1003 (54 s): six white rabbits in the grass (one added every 10 s, the first ringed in red). No graph in the cut | field (450x450) | 450x450 |
| `evolution-readiness/a7-1.jpg` | a7-1 | a7p3 (grass-variation) | as it loads, the rain message's Ok pressed (Most rain): the dry field with nothing planted, the rain bar, the empty grass graph | stage | 786x514 |
| `evolution-readiness/a7-2-toolbar.jpg`, `evolution-readiness/a7-2-field.jpg` | a7-2 (a pair) | a7p5 (grass-rabbits-variation) for the toolbar; a7p3 (grass-variation) for the field | left: the feeding model as it loads, its toolbar's three grass buttons A, B and C with a short, a medium and a tall grass drawn on them (the same three grasses); right: the rainfall model, rain message Ok, Grass pressed, Play, Pause at tick 13: grass of several heights in the dry field | env@0,0.88,1,1 (scale 2); field | 912x122; 450x450 |
| `evolution-readiness/a7-3.jpg` | a7-3 | a7p3 (grass-variation) | rain message Ok (Most rain), Grass pressed once, not played (tick 0): the planted grass, the rain bar and the graph at its start (24, 20 and 16 small, medium and big plants; no run yet) | stage | 786x514 |
| `evolution-readiness/a7-4.jpg` | a7-4 | a7p5 (grass-rabbits-variation) | as it loads: a big, a middle-sized and a small rabbit in the dry field, the buttons A, B and C | stage | 456x514 |
| `evolution-readiness/a8-3.jpg` | a8-3 | a8p6 (dam-plants-rabbits-reverse) | as it loads (year 1): the dam across the middle of the field, rabbits above and below it, the water gauge, the two start-state graphs | stage | 994x564 |
| `evolution-readiness/a10-3.jpg` | a10-3 | a10p8 (super-model-foxes-open) | Grass, Rabbits, Hawks, Foxes, Play, Pause at tick 26: all four kinds in the field, the graph just begun | stage | 996x618 |

**Plan 028, unit PIC2 (2026-12-10): the stills for the intro slides of the ten real-activity decks that had none** (rows above,
a2-1 to a10-3; the slide ids are the new decks' ids, `docs/completion/028-PIC2.md`, placements in `docs/completion/028-PIC2-placements.json`).
Same method as above (`e2e/er-context-capture.skip.ts`, the entries from "a2-1" on in `e2e/er-context-capture.json`, seed 7, run through
`tools/e2e/run-queue.sh`). Where a model opens with its own message (the rain level in a7p3) the Ok is pressed first, as a
student would. Where the Pause/Play pair in a4-2 and the small walking loop in a6-3 appear, they only keep the model running.
Each still is the model's start or an early moment, never a finished run or a result graph. No owner ruling on these exists yet.

## Evolution Readiness: openly licensed photos, re-encoded and NOT yet shown (plan 028, unit MEDIA)

The owner allowed these downloads on 2026-12-10 (review page rows `DL-PH-*`, `docs/pedagogy/review/answers-2026-12-10-evo/responses.json`;
`D-picture-source` = "photos: model stills, and openly licensed photos too"). Each was fetched anonymously from Wikimedia
Commons on 2026-12-11 (UTC) with a generic User-Agent, into its own empty folder outside the repository (originals not
committed), its licence read on the Commons file page at download time, looked at, and re-encoded as JPEG with ffmpeg
(command given). All five used are public domain, so none needs a `credit` line.

**Not wired.** A slide's picture is one `ContextPicture` with one `source` for all its `images`
(`packages/contracts/src/context.ts`), and the Evolution Readiness generator requires `source: "model"` with no `credit`
(`scripts/pedagogy-scaffold-wording.mjs`, the contextDecks check). A model still beside an open photo is a mixed-source
picture the schema cannot state honestly, so the files sit here unreferenced until the smallest change proposed in
`docs/completion/028-MEDIA.md` (section 4) is approved. Previews of how the five slides would look, from a local edit
never committed: `docs/completion/028-MEDIA-shots/preview-unwired/`.

| File | Slide | Source page | Author | Licence (as stated on the page) | sha1 of the download | How made |
|---|---|---|---|---|---|---|
| `evolution-readiness/i1-1-photo.jpg` | i1-1 | https://commons.wikimedia.org/wiki/File:20090915-USDA-OC-PSD-0002_-_54674579668_Agriculture_in_the_United_States.jpg | USDA (USDAgov), Metrolina Greenhouses, North Carolina | Public domain: "This image or file is a work of a United States Department of Agriculture employee, taken or made as part of that person's official duties." | `84d1243494ac1c73fea26453bc7f0a79e9800281` | `ffmpeg -i <original 2100x1500> -vf scale=960:-2 -q:v 4` (960x686) |
| `evolution-readiness/i3-1-photo.jpg` | i3-1 | https://commons.wikimedia.org/wiki/File:On_alert_(27099837493).jpg | "Photo by Mara Koenig/USFWS" (U.S. Fish and Wildlife Service - Midwest Region), 8 June 2016 | Public domain: "This image or recording is the work of a U.S. Fish and Wildlife Service employee, taken or made as part of that person's official duties." | `64777f0af7181d6edb9c86b1ab44f089a00f0dcd` | `-vf scale=960:-2 -q:v 4` (960x636) |
| `evolution-readiness/i3-3-photo.jpg` | i3-3 | https://commons.wikimedia.org/wiki/File:Red_Tailed_Hawk_(50131620557).jpg | "Photo: Dana Shellhorn/USFWS" (USFWS Mountain Prairie), Baca National Wildlife Refuge, 21 Feb 2020 | Public domain (USFWS employee, as above) | `b5d13964ff43c7d182abc0cf23f5e9b95df1cf69` | `-vf "crop=3000:2000:2040:400,scale=960:-2" -q:v 4` (960x640; cropped to the hawk, which fills a tenth of the original) |
| `evolution-readiness/i4-1-photo.jpg` | i4-1 | https://commons.wikimedia.org/wiki/File:Avalanche_lilies_and_Mount_Rainier_(1cbe5967-d3ba-e01c-dd11-db4afc4458bc).jpg | NPS Photo (Mount Rainier National Park), 7 June 2015 | Public domain: "This image or media file contains material based on a work of a National Park Service employee, created as part of that person's official duties." | `6d34189fc611cb456fbc22e3261481e15d592b8b` | `-vf "crop=3648:2736:0:500,scale=960:-2" -q:v 4` (960x720; the portrait original cut to 4:3, mountain and lilies kept) |
| `evolution-readiness/i4-2-photo.jpg` | i4-2 | https://commons.wikimedia.org/wiki/File:Beaver_dam_(53903657028).jpg | "Photo by Courtney Celley/USFWS", Superior National Forest, Minnesota, 5 Aug 2024 | Public domain (USFWS employee, as above) | `a928c4eafcf6afc7e673f426c6cfe66515d9d2a3` | `-vf scale=960:-2 -q:v 4` (960x686) |

Downloaded, looked at and not used (not re-encoded): PH-i2-2-1 "Winter snowy field in Pennsylvania" (CC BY 4.0,
Donald Olszewski; sha1 `e7fd60c2a80a3142289e5592e46879c95c887996`) and PH-i2-2-2 "Snowy fields Flagstaff" (CC BY 2.0,
Bill Morrow; `50edeaaf6eda995a500a454b00d09cf43d825ec8`): slide i2-2 already shows a summer/winter pair, and a third
image would make it three wide; PH-i3-1-2 "Cottontail Lunch" (public domain, USFWS; `0ee1b8afda55db0fee53f67175337902fcec2d0e`):
a soft 130 KB video frame, PH-i3-1-1 is sharper; PH-i3-3-2 "Red-tailed Hawk (Buteo jamaicensis) Flying with Prey" (CC BY-SA
4.0, Ryan Hodnett; `dc31dff9f02556b80ad65696ad000718128f69d6`): dim and motion-blurred, the hawk hard to make out, prey in
its talons, and share-alike; PH-i4-1-1 "20050420MountHelenaSnowline" (CC BY-SA 4.0, RCraig09;
`ef2965542039de02832a33e9770321b782a6e262`): reads as a dusted hill, the snow line is not something a grade-4 student
would see, and share-alike; PH-i4-2-2 "Small dam - geograph.org.uk - 8292722" (CC BY-SA 2.0, TCExplorer;
`0663318e9665a7f47de79d7b2acc9eaf155f7b1f`): the dam is a small block half hidden under trees.

## Evolution Readiness: the photo of slide a3-1 (plan 028, unit AP2)

The owner, after round 2 (plan 028 section 8i, point 4, of slide a3-1): "Find an image for that one too." One file was
found and approved by the owner (plan 028 section 8i: a photo needs the owner's yes per file;
`docs/pedagogy/review/evo-round-2-2026-12-10/a3-1-photo-candidates.json`, candidate PH-a3-1-1). Fetched and scaled by the
orchestrator (original sha1 below; the slide-sized file is 900x781, sha1 `725fcd9e9a8b39325805deb2ecb608244632f024`);
placed alone on slide a3-1 by unit AP2. Public domain, so no `credit` line. Its alt row `W-CX-a3-1-alt` is a draft
until the owner approves it.

| File | Slide | Source page | Author | Licence (as stated on the page) | sha1 of the download | How made |
|---|---|---|---|---|---|---|
| `evolution-readiness/a3-1-photo.jpg` | a3-1 | https://commons.wikimedia.org/wiki/File:Collard_Leaves.jpg | Ann Perry, USDA Agricultural Research Service ("Collard Leaves", ARS photo D1080-1, 2008) | Public domain: work of a U.S. federal government employee prepared as part of official duties (the page also carries the Public Domain Mark 1.0) | `aae0cdaa4223a9f7e417138c3cd38f596d662177` | scaled from the 1734x1506 original to 900 px wide (900x781), JPEG |
