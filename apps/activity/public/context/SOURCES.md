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
| `flood/model-rain-controls.jpg` | a2p1 | as it loads | x282 y722 204x78 (scale 2) |
| `flood/model-graph-after-run.jpg` | a2p1 | Amount of Rain set to Heavy, Storm Duration to Long, Start, wait until `sim.timeInDays >= 14` | graph panel, x641 y70 639x650 |
| `flood/model-gauges.jpg` | a2p6 | as it loads (the three gauge markers on the map) | map |
| `flood/model-past-street.jpg` | a1p7 with `mapType=street` | as it loads | map |
| `flood/model-present-street.jpg` | a4p5 | as it loads | map |
| `flood/model-present-permeability.jpg` | a3p4 | the Maps tab pressed, so the simulation's own Key shows | x0 y22 1280x698 |
| `flood/model-extreme-controls.jpg` | a5p2 | the Storm Duration list opened (Very Long showing; Ext on the rain slider) | x270 y560 260x240 (scale 2) |
| `flood/model-future-map.jpg` | a5p4 | as it loads (permeability layer) | map |
| `flood/model-future-street.jpg` | a5p5 | as it loads | map |
| `flood/model-controls.jpg` | the open page | as it loads (the whole bottom bar) | x0 y722 1280x78 (scale 2) |

## The opening clip's poster

`/opening/flood-opening.jpg` (Activity 1, slide 1, shown only when the clip is not in the modal): committed with the
opening; a frame of "Texas Army National Guard Soldiers Rescue Residents of Flooded Areas", public domain
(`apps/activity/public/opening/SOURCES.md`, shot 2).
