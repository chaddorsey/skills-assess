# Private patch series

Patches applied, in file-name order, on top of the pinned upstream commit named in
`upstream.lock.json`. They are applied by `scripts/upstream-sync.mjs` with `git am`
under a fixed author, committer and date, so applying them twice gives the identical
HEAD sha. Nothing here is ever sent upstream; each is written so it could be a
plausible upstream pull request.

## wildfire-model (pin `10193cced970a09c0703daa53daf5f82bee72a61`)

| Patch | What | Files |
|---|---|---|
| `0001-expose-camera.patch` | `window.hazbotCamera` (the live three.js camera) and `window.hazbotCameraControls` (the OrbitControls), set unconditionally, without `?cameraSettings=true` | `src/components/view-3d/view-3d.tsx` |
| `0002-highlight-hook.patch` | `window.hazbotHighlight {set, clear, get}`: a per-cell colour override the terrain consults in both render paths | `src/components/view-3d/terrain-highlight.ts` (new), `terrain.tsx`, `terrain-shader.ts` |
| `0003-graph-hook.patch` | `window.hazbotGraph {get, highlight}`: the graph's own geometry (panel open, all data shown, canvas, plot area, axis ranges, per series zone/colour/drawn points) and a halo under a line drawn by a chart.js plugin | `src/components/graph-hook.ts` (new), `graph.tsx`, `src/charts/components/line-chart.tsx` |

The third patch was approved by the owner on 2026-11-20 and is governed by
`docs/plans/2026-11-20-003-feat-pedagogical-engine-plan.md` (Unit E1; API in
`docs/completion/E1.md`). No fourth patch is planned: if one seems needed, bail out
and report.

`0001` and `0002` were formatted when the series had two patches, so their subjects
read `[PATCH 1/2]`, `[PATCH 2/2]`; `0003` reads `[PATCH 3/3]`. `git am` drops the
bracket, so the commits (and the HEAD sha) do not depend on it.

## Changing a patch

1. `npm run upstream:sync` (clone at the pin plus the series).
2. In `upstream/wildfire-model`, edit and amend the relevant commit (or add a fixup and rebase).
   Use the same fixed identity: `hazbot patches <hazbot-patches@invalid>`, date `2026-01-01T00:00:00Z`.
3. `git -C upstream/wildfire-model format-patch -N --no-stat --no-signature -o ../../patches/wildfire-model`
   and rename to the names above.
4. `npm run upstream:sync` twice; the two HEAD shas must match. `npm run build:sim`.

Full API semantics are recorded in `docs/completion/U0.md`.
