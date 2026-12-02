# FR-B5: clip viewer / turntable page

## Built
- `packages/stage/test-page/viewer.html` + `viewer.ts`: a tool page for watching every clip of hazbot, mannequin, chick, crocodile and rabbit.
  - Character picker (also `?character=<id>`), optional second slot (`?compare=<id>` or the checkbox) playing the same clip name side by side.
  - Clip list from the character's `clips.json`, tagged shared / replaced (manifest `replaces_shared`) / own (manifest `own_clips`). Hazbot's clips carry no tag.
  - Play/pause, loop toggle, speed 0.25/0.5/1/2, frame scrub slider with time and frame readout (24 fps), single-frame back/forward.
  - Turntable: yaw slider, front / three-quarter / side / back presets, slow auto-rotate (20 deg/s). Rotates `model.rotation.y` about the foot point.
  - Zoom: "stage size" (Hazbot 160 px, family characters sized as in the line-up) and "close-up" (2.5x).
  - Sign toggle (`FamilyCharacter.produceSign`, then the produce overlay is dropped so the mixer clip is what you see) and pictogram-card toggle; both disabled for Hazbot.
  - `window.__viewer`: `ready`, `character`, `clips`, `play(name)`, `seek(t)`, `setYaw(deg)`, plus `boneWorld(name)`, `project(name)`, `time`, `yaw`, `stage` for tests.
- `packages/stage/e2e/viewer.spec.ts`: one page load per character.
- `playwright.config.ts` and `vite.config.ts` read optional `STAGE_PORT` (default 5174).
- Screenshot: `docs/completion/FR-B5-viewer.png` (crocodile, three-quarter, celebrate, sign out).

## Open it
`cd packages/stage && npx vite --config vite.config.ts` then `http://localhost:5174/viewer.html?character=crocodile`

## Results
- `STAGE_PORT=5181 npx playwright test e2e/viewer.spec.ts`: 5 passed (about 3 minutes, SwiftShader).
- `npx tsc --noEmit`: clean (test-page is not in the tsconfig include, so viewer.ts is only checked by Vite's transform).
- `npx vitest run`: 214 passed (12 files).

## Notes and things that did not work
- The head bone sits on the turn axis for most characters, so `setYaw(90)` leaves its projected position unchanged (measured 0 px). The spec measures the head's off-axis `eye_L` bone instead.
- Clips are played straight on the mixer, so Hazbot clips with an `anchorShift` (net root travel) show their authored offset, not the stage's re-anchoring.
- The page's own blink scheduler still runs; blink only moves the eyes.
- Playback runs the page's own loop (the stage loop is stopped), with ambient bob off.
