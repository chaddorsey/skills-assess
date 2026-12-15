# Sources for the resource cards' and "About this model" notes' pictures (plan 019, unit AM1)

Every file in this folder is named by a resource table: flood's `apps/activity/src/curricula/geo-flood-678/resources.ts`
and wildfire's `apps/activity/src/curricula/wildfire-830/resources.ts` (each card's and note's `media`). The page shows
them with `pictures=1`, which is in flood's and wildfire's defaults profiles (`apps/activity/src/defaults.ts`). Nothing
else belongs here: a picture no table names is not committed.

**Why they are committed now.** Until 2026-12-11 this folder was git-ignored and the production build dropped it
(plan 019 R2: the pictures were for internal testing only, copied by `scripts/copy-resource-media.mjs`). The owner
cleared the module's pictures for product use on 2026-12-08, verbatim (plan 020,
`docs/pedagogy/review/activity-context-flood-2026-12-08.md`, "Owner's answers (2026-12-08, verbatim)"): "The module's
pictures are cleared for use in this context -- they are already part of publicly available activities we own the
rights to. Slides may use screenshots of the model where appropriate and useful." The ruling as recorded for the
project: the module's pictures may be committed and shown; any EXTRA picture (not from the module) must be openly
licensed. Then, 2026-12-11 (plan 019's amendment "(the owner, 2026-12-11): the "About this model" modals"), verbatim:
"Also, the About this model modals can be smaller but they need images." Unit AM1 committed the files below
(`docs/completion/019-AM1.md`), following plan 020 CX1's precedent (`apps/activity/public/context/SOURCES.md`).

**Status words.** *cleared*: a module picture, under the owner's ruling of 2026-12-08 (the credit is the module's, as
the review sheets give it; the picture's own upstream licence was never checked, offline). *established*: the one
module picture whose licence the repository already recorded (CC BY-NC 4.0, the Concord Consortium's own diagram),
also cleared. *own capture*: a screenshot of the simulation itself, taken by us; the owner's answer above clears model
screenshots. No file here is an extra (non-module) picture.

## Module pictures

Each came from the copy held outside the repository (`/Users/chaddorsey/hazbot-data/{flood,wildfire}-media/`, fetched
from the module's own URLs by the orchestrator for plan 019 R2 on 2026-12-06; `manifest.tsv` there gives each URL, all
on the module's `has-production` S3 bucket). Files under 500 KB are copied byte for byte; larger ones were re-encoded
with ffmpeg (command given) to keep the repository small. The sha1 is of the held original (first 12 hex digits).

### flood/ (Concord sequence 678, the Flood Risks & Impacts module)

| File | Module id | Original (held copy, sha1) | Credit (review sheet) | Card | Status | How made |
|---|---|---|---|---|---|---|
| `flood/watertablediagram.png` | `CI-a2p5-22294` | `watertablediagram.png` (`28acdeb4f82a`) | The Concord Consortium | water-table | established (CC BY-NC 4.0) | copied |
| `flood/Twall-Iwall-2.jpg` | `CI-a4p4-22352` | `Twall-Iwall-2.jpg` (`5e4692c0e64d`) | Roy Arrigo, Greater Greater Washington | levees | cleared | copied |
| `flood/190620-A-A1408-000.jpeg` | `CI-a4p4-22353` | `190620-A-A1408-000.jpeg` (`2be737323738`, 2028x1520, 950 KB) | Army Corps of Engineers | levees | cleared | `ffmpeg -i 190620-A-A1408-000.jpeg -vf scale=1280:-1 -q:v 4` (1280x959) |
| `flood/flood-diamond.png` | `CI-a1p4-22235` | `flood-diamond.png` (`9f3c5aa140d0`) | Ethan McElroy | flood-diamond | cleared | copied |
| `flood/Inundation.png` | `CI-a4p2-22345` | `Inundation.png` (`4eee2de44064`) | weather.gov | hazard-word, impacts | cleared | copied |
| `flood/TurkeyRiverCityFlood.jpg` | `CI-a2p2-22274` | `TurkeyRiverCityFlood.jpg` (`12f77da337e1`) | National Weather Service (Elkader, 2016) | impact-word, impacts | cleared | copied |
| `flood/TurkeyRiverRuralFlood.jpeg` | `CI-a2p2-22275` | `TurkeyRiverRuralFlood.jpeg` (`30bec98dd02f`) | National Weather Service (Elkader, 2016) | impacts | cleared | copied |

### wildfire/ (Concord sequence 830, the Wildfire Risks & Impacts module)

| File | Module id | Original (held copy, sha1) | Credit (review sheet) | Card | Status | How made |
|---|---|---|---|---|---|---|
| `wildfire/FireTriangle.png` | `CI-a2p2-369406` | `FireTriangle.png` (`946cb291f7d1`) | Wikipedia Commons | fire-triangle | cleared | copied |
| `wildfire/Fire_scars_in_Pinus_ponderosa_crosscut.jpg` | `CI-a1p3-369378` | same name (`e3ef6acec8c1`, 3072x2048, 3.9 MB) | the credit states CC BY 3.0 US (not checked) | fire-natural | cleared | `ffmpeg -i <file> -vf scale=1600:-1 -q:v 4` (1600x1067) |
| `wildfire/Wallace_Idaho_1910_fire.jpg` | `CI-a1p4-369383` | same name (`9a0d9d1822fe`, 3680x2760, 2.0 MB) | (none given) | suppression, impacts | cleared | `ffmpeg -i <file> -vf scale=1600:-1 -q:v 4` (1600x1200) |
| `wildfire/2typesofforest.jpg` | `CI-a3p3-369441` | `2typesofforest.png` (`3b2f4ed04d51`, 1296x444, 1.5 MB) | (none given) | suppression | cleared | `ffmpeg -i 2typesofforest.png -q:v 3` (same size; JPEG, so the table's file name changed from `.png`) |
| `wildfire/WildfireSmoke.png` | `CI-a4p3-369485` | `WildfireSmoke.png` (`1f50bf7a4fad`) | (none given) | smoke | cleared | copied |
| `wildfire/Witch_Creek_Fire_at_night.jpg` | `CI-a4p3-369484` | same name (`6039f5b3fcc8`) | (the module's S3 copy of a Wikimedia picture) | impacts | cleared | copied |
| `wildfire/firefighting3.jpg` | `CI-a4p4-369492` | `firefighting3.png` (`98c102acb8ae`, 2160x735, 3.4 MB) | (none given) | containment | cleared | `ffmpeg -i firefighting3.png -vf scale=1600:-1 -q:v 3` (1600x544; JPEG, so the table's file name changed from `.png`) |
| `wildfire/2021SummerPackage_Map_en_notitle_lg.png` | `CI-a5p1-369502` | same name (`b0b5171ccd97`) | (none given) | warming | cleared | copied |
| `wildfire/usdroughtmonitor-weekly-ndmc--1000x704--2021-06-15.png` | `CI-a5p1-369503` | same name (`e158776cd231`) | U.S. Drought Monitor | warming | cleared | copied |
| `wildfire/DryandRainySeasons2.jpg` | `372290-ManagedInteractive` (a2p3's Image Interactive; no CI id) | `DryandRainySeasons2.png` (`5e7dea69d405`, 2432x738, 3.6 MB), downloaded 2026-12-15 by plan 031 unit G from the activity's own URL as recorded in `docs/inputs/concord-sequence-830.json` (the interactive's `authored_state.url`: `https://has-production.s3.amazonaws.com/resources/geohazard-wildfire/DryandRainySeasons2.png`), with the owner's yes of 2026-12-15 ("OK to download the two image files"). The activity holds Photo 1 and Photo 2 as ONE file, side by side, each with its printed heading ("Photo 1: Drought", "Photo 2: Normal Conditions") | the activity's `credit`: "Left: Bureau of Land Management (Spring Basin Wilderness area, Oregon), Right: lya Grigorik (Morro Bay)" (sic) | wildfire's context slide a2p3-B2 ("Dry hills, green hills") | cleared | `ffmpeg -i DryandRainySeasons2.png -vf scale=1600:-2 -q:v 3` (1600x486, JPEG) |
| `wildfire/FutureVeryLargeFires_620.png` | `CI-a5p2-369513` | same name (`7dc0670a5cd6`) | (none given) | warming | cleared | copied |
| `wildfire/Matchstick-slope.mp4` | `CI-a2p6-369424` | same name (`381da0e0361c`, 854x480, 107 s, 11.3 MB) | FRAMES.gov | uphill-why (the matchstick video) | cleared | `ffmpeg -i Matchstick-slope.mp4 -an -vf scale=640:-2 -c:v libx264 -crf 30 -preset slow -movflags +faststart` (640x360, 1.7 MB). The sound track is dropped: it is silent (ffmpeg volumedetect: mean -91.0 dB, max -90.3 dB), and the page plays the video muted anyway |

Held but NOT committed (no table names them): flood's `Elkader10yr.png`, `Elkader500yr.png` (CI-a2p2-22270/22271;
the context slides carry their own JPEG copies in `apps/activity/public/context/flood/`), `iStock-479669340-720.mp4`
(CI-a4p3-22351, 24 MB stock video; the review sheet: "treat as unusable"), `Temperature-watervaporgraph.jpg`
(CI-a5p1-22374; the warming card was withdrawn by the owner's W5-warming ruling).

## Our own captures (the simulations themselves)

| File | Note | How made | Status |
|---|---|---|---|
| `flood/model-flood-band.jpg` | flood's "About this model" | A crop of plan 020 CX2's committed capture `apps/activity/public/context/flood/model-past-flood-peak.jpg` (the Flood Explorer's past map near the flood's peak, a2p1 with `startingWaterLevel=high`, Heavy rain, Long storm; how it was taken is in `apps/activity/public/context/SOURCES.md`): `ffmpeg -i model-past-flood-peak.jpg -vf crop=620:310:10:290 -q:v 3`, the band with the flooded river beside Hidden Valley Farms and Silverton, without the capture's grey edge strips (620x310) | own capture |
| `wildfire/model-fire-spreading.jpg` | wildfire's "About this model" | Captured once on 2026-12-11 by `apps/activity/e2e/am1-capture.skip.ts` (run on CX1's configuration, `apps/activity/cx1-capture.config.ts`, dev server on 5461): the real Wildfire Explorer as the app embeds it (`apps/activity/public/sim/wildfire-model/index.html`), loaded on its own with page a2p5's parameters from `apps/activity/src/rungs/rungs.json` (the mountain preset), 1280x800, GPU renderer. The simulation's own Spark button, one press on the land at (640,560), Start; the land region x150 y160 980x530 cut as JPEG quality 80 at 14 s after Start (sha1 of the cut `5718111759c1`): the burned ground black, its red edge spreading up the slope. Then `ffmpeg -i am1-wildfire-14s.jpg -vf "crop=980:490:0:40,scale=800:-2" -q:v 3` (800x400). A first try on a2p4 (shrub on plains, no wind) burned out as a small spot within 20 s and was not kept | own capture |
| `flood/model-risk-storm.jpg` | flood's `risk-word` card ("Risk. Homes beside a river, with a storm coming.") | Plan 019 unit AM2 (the owner, 2026-12-11, verbatim: "find a picture for the risk word"; `docs/completion/019-AM2.md`). The module's own picture for this card, "a still of the simulation's own Silver City street map", was never downloaded (it has no row in `/Users/chaddorsey/hazbot-data/flood-media/manifest.tsv`), so this is that still, taken by us. Captured once on 2026-12-11 by `apps/activity/e2e/am2-capture.skip.ts` (run on CX1's configuration: `CAP_MATCH=am2-capture.skip.ts HAZBOT_PORT=5491 AM2_OUT=<dir> npx playwright test --config=cx1-capture.config.ts`, dev server on 5491): the real Flood Explorer as the app embeds it (`apps/activity/public/sim/flooding-model/index.html`), loaded on its own with page a4p5's parameters from `apps/activity/src/sims/flooding-model/pages.json` (the present-day street map), 1280x800; the simulation's own Amount of Rain set to Heavy, Start; the map region x0 y22 640x698 (CX1's) cut as JPEG quality 80 at 2 s after Start (`am2-risk-2s.jpg`, sha1 `b1f240e43788`, 82,244 bytes): the weather box shows rain (1 day 13 hours), the river still in its banks beside Silver City, West Silver City and Brookside. Committed as the cut, byte for byte (`cp am2-risk-2s.jpg model-risk-storm.jpg`; small, so not re-encoded). The other cuts (before Start: a sun-and-cloud weather box; 1 s: still sun and cloud; 4 s and 8 s: the river already spreading) were not kept | own capture |

## The owner's acceptance of the re-encoded matchstick video

`wildfire/Matchstick-slope.mp4` (the 640x360, 1.7 MB re-encode above, its silent sound track dropped) is accepted by the
owner, 2026-12-11, verbatim (plan 019, "The owner's answers on AM1 (2026-12-11, verbatim)"): "the re-encoded matchstick
video is okay to use." It stays in the repository and is shown (recorded by plan 019 unit AM2).
