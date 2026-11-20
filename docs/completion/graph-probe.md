# Graph probe — can a line on the simulation's graph be located from its drawing?

Run 2026-11-20 by the orchestrating session. Spec: `apps/activity/e2e/graph-probe.spec.ts`
(1 passed, 3.0 min, against a dev server already on port 5173, with
`HAZBOT_REUSE_SERVER=1`). Raw output: `docs/completion/graph-probe.json`; screenshot at
the moment of reading: `docs/completion/graph-probe.png`. Rung 1 (`plainsTwoZone`,
defaults: both zones plains, shrub, mild drought, no wind), one spark per zone at
cells (60,80) and (180,80), run left to burn out by itself.

## What was asked

Whether Hazbot could point at one zone's line, or its steepest stretch, by reading
the graph's own 2D drawing — without a third upstream patch.

## What was found

1. **The graph is readable.** It is one 2D canvas, 286 × 381 pixels, inside
   `[data-testid="right-panel"]`; `getImageData` succeeds from the host page.
2. **Both lines can be found by colour.** Zone 1 (`#e85bd4`) matched in 201 columns,
   zone 2 (`#2b95f0`, dashed) in 88. Colours are from upstream `src/components/graph.tsx`.
3. **The naive reading is wrong, and the probe's own pass condition did not catch
   it.** The colour match also picks up the legend swatches under the plot (the
   magenta swatch near y ≈ 453 on the page), so the "steepest stretch" the probe
   reported for each zone (a 58-pixel climb) runs between the legend and the line and
   is not a feature of the data. The spec asserts only that both lines were found
   across at least ten columns; it passes while its slope finding is false.
4. **Pixels alone cannot be tied to data.** The axis ranges are drawn as text; reading
   the drawing gives no mapping from an hour or an acreage to a pixel.
5. **The graph opens through its own tab** (`[data-testid="right-panel"] #base`) and
   the simulation emits `ChartTabShown`, as expected.

## Two things about the graph itself that matter more than the probe's question

- **By default it shows only recent data.** After a run of 42.6 hours the x axis ran
  from hour 23 to hour 42; the start of the run, where the fire grew, was off the
  graph until "Show All Data" is pressed.
- **A small fire draws as a flat line.** The y axis is fixed at 0–100 thousand acres.
  This run burned 1,607 acres in zone 1 and 1,486 in zone 2, so both lines sit on the
  floor of the plot and no slope can be seen. On the default setup of the first
  simulation page, the graph shows a student almost nothing.

Both bear directly on the think-aloud finding that students did not use the graph or
understand slope (`docs/research/pedagogy/2b-island-drive-additions.md` section e3).

## Conclusion

Pointing by reading the drawing is possible in principle and fragile in practice. It
would need the plot area isolated from the legend, and it still could not say which
hour or acreage a pixel stands for. Since a third patch is approved (owner,
2026-11-20), patch `0003` should do both jobs: expose the chart's own geometry (plot
area, and the pixel for a given hour and acreage on a given zone's line) and add a
highlight hook. The run's per-hour burn rates in `SimulationEnded` then choose the
stretch, and the patch says where it is. Reading pixels is not needed and is not
planned.

## Not verified

- A run with a large fire (wind, drought); whether the y axis expands above 100.
- Three-zone pages (`#df7800`, a third dash pattern).
- Behaviour with "Show All Data" pressed.
