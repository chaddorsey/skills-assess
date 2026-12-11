# 028 MEDIA — the Evolution Readiness opening clip, and open photos for six slides

Unit MEDIA of plan 028 (`docs/plans/2026-12-10-028-feat-evolution-readiness-parity-plan.md`, sections 5 and 8). Written
2026-12-11 (UTC) by Claude Opus 5.5 in worktree `/Users/chaddorsey/.hazbot-worktrees/er-media`, branch `er-media`, made
from `er-pictures` (`f3443a8c`) with `er-opening` merged in (`--no-ff`, no conflicts). Nothing merged elsewhere, nothing
pushed, the main checkout not touched, no spending.

Commits: merge of `er-opening`; `f82342bf` (clip, poster, credits, SOURCES, build script, test, shots); `39150da8`
(photos, their SOURCES table, draft alt rows, unwired previews); this note.

The owner's answers it rests on (`docs/pedagogy/review/answers-2026-12-10-evo/responses.json`): `D-opening-build` yes,
`D-opening-footage` open, `D-opening-captions` approve, `D-picture-source` photos, and per-file download rows `DL-OPV-1`,
`3`, `5`, `7` and `DL-PH-i1-1-1`, `i2-2-1`, `i2-2-2`, `i3-1-1`, `i3-1-2`, `i3-3-1`, `i3-3-2`, `i4-1-1`, `i4-1-2`,
`i4-2-1`, `i4-2-2`, all "yes".

## 1. Every file fetched

Anonymous GET from Wikimedia Commons with the User-Agent `media-fetch/1.0 (generic script; one-off download)` (no
personal or project detail), each into its own new empty folder under the session scratchpad
(`/private/tmp/claude-502/-Users-chaddorsey-Dropbox-dev-hazbot/67134b2c-cdee-43ed-985c-6d3e85713eaa/scratchpad/media/<id>/`),
opened only with ffprobe, ffmpeg and sips. Originals are not committed. Every sha1 and byte count matches the sha1 and
size the Commons API reports for the file. The licence is the file page's own sentence, read with the API and the page
HTML on 2026-12-11 at 00:02 UTC; the last five files were fetched later (upload.wikimedia.org answered HTTP 429, then
`retry-after: 600`, from 00:06 to about 00:50), so their pages were read again at 00:52 UTC: unchanged. Every licence
matches its row in `docs/completion/028-OP-candidates.json`; none was skipped for a licence.

| Id | URL (upload.wikimedia.org/wikipedia/commons/…) | Bytes | sha1 | Fetched (UTC) | Licence as read on the page |
|---|---|---|---|---|---|
| OPV-1 | `8/80/Grand_Canyon_National_Park-_B-roll_Video_-_Cactus_Flowers_%26_Pollinators_%288668453787%29.webm` | 28,232,964 | `3f56840c8ec29d980807c60a8108415bf447e8bb` | 00:05:19 | "This file is licensed under the Creative Commons Attribution 2.0 Generic license." + NPS-employee public domain |
| OPV-3 | `2/2f/Rock_Ptarmigans_Iceland_Snaefellsnes_2012.ogv` | 77,443,650 | `54e58e04b5431484c9bcb2cdb72911a6f0a830b0` | 00:05:25 | "I, the copyright holder of this work, release this work into the public domain." |
| OPV-5 | `1/15/Mountain_Moment-_Call_of_the_Pika.webm` | 9,042,408 | `05bb0fd8cc0174bce1f63aa067c45538f4931c33` | 00:05:29 | "…Creative Commons Attribution 3.0 Unported license." + NPS-employee public domain (licence review 20 Aug 2024) |
| OPV-7 | `0/04/Bumblebee_on_flowers.webm` | 2,805,838 | `bcd84650efe1f3ecf22b37590bf7ffb094711202` | 00:05:33 | "…Creative Commons CC0 1.0 Universal Public Domain Dedication" |
| PH-i1-1-1 | `1/10/20090915-USDA-OC-PSD-0002_-_54674579668_Agriculture_in_the_United_States.jpg` | 3,224,994 | `84d1243494ac1c73fea26453bc7f0a79e9800281` | 00:05:37 | public domain, USDA employee |
| PH-i2-2-1 | `e/e6/Winter_snowy_field_in_Pennsylvania.jpg` | 16,269,561 | `e7fd60c2a80a3142289e5592e46879c95c887996` | 00:05:42 | "…Creative Commons Attribution 4.0 International license." |
| PH-i2-2-2 | `d/db/Snowy_fields_Flagstaff.jpg` | 681,714 | `50edeaaf6eda995a500a454b00d09cf43d825ec8` | 00:05:46 | "…Creative Commons Attribution 2.0 Generic license." |
| PH-i3-1-1 | `4/41/On_alert_%2827099837493%29.jpg` | 2,286,446 | `64777f0af7181d6edb9c86b1ab44f089a00f0dcd` | 00:05:49 | public domain, USFWS employee |
| PH-i3-1-2 | `3/39/Cottontail_Lunch_%2827710445765%29.jpg` | 129,969 | `0ee1b8afda55db0fee53f67175337902fcec2d0e` | 00:05:53 | public domain, USFWS employee |
| PH-i3-3-1 | `5/53/Red_Tailed_Hawk_%2850131620557%29.jpg` | 5,345,398 | `b5d13964ff43c7d182abc0cf23f5e9b95df1cf69` | 00:05:57 | public domain, USFWS employee |
| PH-i4-1-1 | `a/a8/20050420MountHelenaSnowline.jpg` | 462,312 | `ef2965542039de02832a33e9770321b782a6e262` | 00:50:32 | "…Attribution-Share Alike 4.0 International license." |
| PH-i4-1-2 | `5/52/Avalanche_lilies_and_Mount_Rainier_%281cbe5967-d3ba-e01c-dd11-db4afc4458bc%29.jpg` | 6,186,623 | `6d34189fc611cb456fbc22e3261481e15d592b8b` | 00:50:45 | public domain, NPS employee |
| PH-i4-2-1 | `0/0e/Beaver_dam_%2853903657028%29.jpg` | 3,000,385 | `a928c4eafcf6afc7e673f426c6cfe66515d9d2a3` | 00:50:57 | public domain, USFWS employee |
| PH-i4-2-2 | `0/0d/Small_dam_-_geograph.org.uk_-_8292722.jpg` | 6,468,856 | `0663318e9665a7f47de79d7b2acc9eaf155f7b1f` | 00:51:09 | "…Attribution-Share Alike 2.0 Generic license." |
| PH-i3-3-2 | `4/47/Red-tailed_Hawk_%28Buteo_jamaicensis%29_Flying_with_Prey.jpg` | 7,321,781 | `dc31dff9f02556b80ad65696ad000718128f69d6` | 00:51:21 | "…Attribution-Share Alike 4.0 International license." |

**Not fetched:** OPV-2, OPV-4, OPV-6, OPV-8 and PH-i1-1-2 (not approved). Nothing else was fetched; the only other
requests were the fifteen source pages and their API records.

## 2. The opening clip (`apps/activity/public/opening/evo-opening.mp4`, `evo-opening.jpg`)

**Measured on `wildfire-opening.mp4` and matched:** 1280x720, 30 fps, H.264 High (level 3.1), yuv420p, no audio, moov
first; the x264 header reads preset slow, crf 21 (used exactly). Four hard cuts of 3.5 / 4.0 / 3.5 / 3.5 s (wildfire's
I-frames at 0, 3.5, 11.03 s; its shot table says 3.5, 4, 3.5, 3.5). Captions, measured frame by frame: each shown 4.4 s
with 0.3 s linear fades of box and text together, at 0.333–4.733, 5.067–9.467, 9.833–14.233 s; the box 984x78 at x 148,
y 600 for wildfire's caption 2. **Typeface found:** `/Library/Fonts/MuseoSans_700.otf` (Museo Sans 700, as C11 says).
41 px, white, black box at 55 %, 20 px border, `y=h-th-62` reproduces wildfire's box to the pixel; rendered beside
wildfire's own caption the glyphs are indistinguishable.

**The cut (14.50 s, 435 frames):**

| Shot | In the clip | Source, in/out | What it shows | Caption over it |
|---|---|---|---|---|
| 1 | 0.0–3.5 s | OPV-1, 16.5–20.0 s | a bee working a magenta cactus flower (Grand Canyon) | 1 |
| 2 | 3.5–7.5 s | OPV-3, 64.0–68.0 s | two white rock ptarmigans on snow among dark rocks | 1, then 2 |
| 3 | 7.5–11.0 s | OPV-5, 46.0–49.5 s | a pika on a rock, close | 2, then 3 |
| 4 | 11.0–14.5 s | OPV-7, 5.9–9.4 s | a bumblebee landing on garden flowers (hand-held) | 3 |

**What was looked at:** a contact sheet of each source (1 frame per 2 s; OPV-7 at 2 fps), then finer sheets (2–4 fps) of
each candidate range; the candidates file's in/out guesses were not used. Avoided: OPV-1 0–10 s (a wide desert shot, no
animal in view) and its later scene changes; OPV-5 0–3 s (the NPS arrowhead title card) and the cut at 39.8 s, and the
motion blur at 45.5 s; OPV-7's first half (bee small, at the frame's edge). OPV-3 is one fixed shot. Then one frame a
second of the built clip: no title card, logo, text, watermark or person anywhere; each caption legible over its shot
(the box darkens bright snow and flowers alike). The poster is the uncaptioned frame at 0.2 s (the bee is deep in the
flower there). Output 4,345,674 bytes, sha1 `a400fb7d168ccd6a080abfca9119f4a017425ed0`; poster sha1
`cd52b68717c25ace3409788d74cb08080caa11cb`.

**Kept so it is not lost:** `apps/activity/public/opening/scripts/build_evo.sh <downloads> <out>` (checks each
original's sha1, one ffmpeg run). Sources, licences, sha1s and in/out: `apps/activity/public/opening/SOURCES.md`, the
`evo-opening.mp4` table. `EVO_OPENING.credits` (`packages/contracts/src/opening.ts`) holds four credits in wildfire's
form (new constants `CC_BY_3`, `CC0_1`); a new test in `apps/activity/src/features/opening.test.ts` pins them.

**In the app** (`apps/activity/e2e/er-media-shots.skip.ts`, real Chrome, dev server; shots in
`docs/completion/028-MEDIA-shots/`): at `?sim=evolution-readiness&page=a1p1&opening=modal` the video reports
`error: null`, duration 14.5, 1280x720, plays through and ends; the questions come up on their own
(`a1p1-modal-clip-caption-1/2/3.png`, `a1p1-modal-questions.png`, `a1p1-modal-credits.png`). With `context=1&drafts=1`
the clip plays, then deck er-i1 follows inside the opening (`a1p1-modal-context-clip.png`,
`a1p1-modal-context-after-clip.png`).

**What the credits panel prints (verbatim):** the four credits ("Grand Canyon National Park: B-roll Video - Cactus
Flowers & Pollinators, Grand Canyon NPS, National Park Service. CC BY 2.0." / "Rock Ptarmigans Iceland Snaefellsnes 2012,
Boaworm. Public domain." / "Mountain Moment: Call of the Pika, Mount Rainier National Park, National Park Service. CC BY
3.0." / "Bumblebee on flowers, Роман Рябенко. CC0 1.0."), each title linked to its Commons page and each CC licence to
its deed, then the shared lines "The clips were cut, scaled and captioned from these sources." (true for evo) and **"The
appearance of U.S. Department of Defense visual information does not imply or constitute DoD endorsement." — untrue for
evo: none of its footage is DoD.** `OPENING_WORDS` is shared with wildfire and flood and was not edited; the owner
decides (e.g. an optional per-opening flag that drops the DoD line, which would leave wildfire's and flood's output
byte-identical).

## 3. Photos beside the model stills

Looked at every approved photo. Chosen (re-encoded into `apps/activity/public/context/evolution-readiness/`, commands
and licences in `apps/activity/public/context/SOURCES.md`; all public domain, so none needs a `credit` line):

| Slide | Photo used | Why | Dropped for this slide, and why |
|---|---|---|---|
| i1-1 "The greenhouse" | PH-i1-1-1 → `i1-1-photo.jpg` | a real greenhouse full of flowering plants, unmistakable | (PH-i1-1-2 not approved) |
| i2-2 "A year goes by" | none | the slide is already a summer/winter pair; a photo would make it three wide | PH-i2-2-1 (black-and-white trees in snow) and PH-i2-2-2 (snowy pines by a road): fetched, not re-encoded |
| i3-1 "A rabbit in a field" | PH-i3-1-1 → `i3-1-photo.jpg` | a sharp wild rabbit sitting in grass | PH-i3-1-2: a soft 130 KB video frame |
| i3-3 "More to come" | PH-i3-3-1 → `i3-3-photo.jpg`, cropped to the hawk | a red-tailed hawk flying, clear against blue sky | PH-i3-3-2: dim and motion-blurred, the hawk hard to make out, prey in its talons; share-alike. Clearly worse |
| i4-1 "Places change" | PH-i4-1-2 → `i4-1-photo.jpg`, portrait cut to 4:3 | wildflowers in a meadow below a snowy mountain: "snow can melt" and plants live there | PH-i4-1-1: reads as a dusted hill, the snow line is not visible to a child; share-alike |
| i4-2 "You make the change" | PH-i4-2-1 → `i4-2-photo.jpg` | a beaver dam of sticks holding back a pond, plainly a dam | PH-i4-2-2: the dam is a small block half hidden under trees; share-alike |

No slide becomes more than two images wide (i2-2 and i4-3 keep their pairs untouched).

## 4. Not wired: the schema cannot say "a still and a photo"

`ContextPicture` (`packages/contracts/src/context.ts`) has one `source` for all its `images`, and the renderer writes it
as one `data-source` on the figure (`apps/activity/src/features/context.ts:231`). The evo generator also refuses any
source but `"model"` and any `credit` (`scripts/pedagogy-scaffold-wording.mjs`, contextDecks check). Labelling a still
`open` or a photo `model` would be false, so per the brief the schema was not changed and the photos are not in
`docs/pedagogy/store/authored/scaffold-wording-evo.json`; the files sit unreferenced (no test or check objects).

**Smallest change proposed (needs the owner's or orchestrator's word):** add to `ContextPicture`
`readonly imageSources?: readonly ContextPictureSource[]` — one per image, in `images` order; absent means every image
is `source` (so flood and every existing deck are unchanged). The renderer writes `data-source` per `<img>` when it is
present; the evo generator accepts `imageSources: ["model", "open"]` with two images, and a `credit` only when an `open`
image needs one (none of the five does). Then each of the five slides gets `images: [<still>, <slide>-photo.jpg]` and its
edited alt row.

**Previews** (a local edit of the generated `context.ts`, reverted, never committed; `docs/completion/028-MEDIA-shots/preview-unwired/`):
the renderer already puts two images side by side at equal width (338 px each in the 1280x800 window), so every slide
fits. Doubt: the stills shrink to half their width, and the dense ones (i3-1, i3-3, i4-2: graphs and controls) become
hard to read at that size.

**Draft rows** (`docs/completion/028-MEDIA-rows.json`, five edits of approved alt texts, NOT in the store): `W-CX-i1-1-alt`,
`W-CX-i3-1-alt`, `W-CX-i3-3-alt`, `W-CX-i4-1-alt`, `W-CX-i4-2-alt`; each keeps the approved still's words and adds
"Right: a photo of …". They return to the owner and apply only if the photos are wired.

## 5. Verification (in the worktree, 2026-12-11)

- `packages/contracts`: `npx tsc --noEmit` exit 0; `npx vitest run` 7 files, 55 tests passed.
- `apps/activity`: `npx tsc --noEmit` exit 0. Focused: `features/opening`, `evidence/opening` 4 files, 34 passed;
  `features/opening`, `evidence/opening`, `curricula`, `features/context` 21 files, 326 passed. Full `npx vitest run`:
  332 files passed, 5002 tests passed, 23 skipped (after the photo commit; same before it).
- `node scripts/pedagogy-scaffold-wording.mjs --check` exit 0; `node scripts/pedagogy-check.mjs` 32 checks passed;
  `node --test scripts/pedagogy-scaffold-wording.test.mjs` 37 pass, 0 fail; `scripts/pedagogy-sign-wordings-table.test.mjs`
  8 pass.
- Fixtures gate: `HAZBOT_WRITE_FIXTURES=1 npx vitest run` 332 files, 5002 passed, 23 skipped; then
  `git diff --exit-code -- fixtures/ apps/activity/fixtures/` exit 0.
- `git diff main -- apps/activity/public/opening/wildfire-opening.mp4 apps/activity/public/opening/flood-opening.mp4`: empty.
- Browser: `er-media-shots.skip.ts`, 2 passed (dev server on port 5531, since stopped). `tools/e2e/run-queue.sh` and
  `e2e/opening.spec.ts` were not run.

## 6. What remains, and doubts

- The DoD line in the evo credits (section 2): the owner's decision; shared words untouched.
- Wiring the photos needs the schema change in section 4 and the owner's look at the five draft alt rows and the previews.
- The clip runs at 2.40 Mbit/s (wildfire 1.83) with wildfire's exact encoder settings: the foliage and snow cost more bits.
  4.3 MB against wildfire's 3.3 MB.
- OPV-1 is 23.976 fps, converted to 30 fps by frame repetition (as the 30 fps form requires); slight judder is possible.
- The shot-1 bee is small (about 70 px wide); the poster frame hardly shows it.
- OPV-1's page gives two dates (description "April 20, 2013", Flickr field 21 April 2013); SOURCES quotes both.
- The credit author for OPV-7 is the page's Cyrillic name, Роман Рябенко; the candidates file's transliteration is not on
  the page.
- Wikimedia rate-limited the generic User-Agent for about 45 minutes; the retries were spaced and respected `retry-after`.
- The build script lives under `apps/activity/public/`, so a production build would serve it as a static file (as
  `SOURCES.md` already is).
