// The summary view's styles, added after the researcher dashboard's (../dashboard/style.ts), whose tokens it uses:
// surface, ink, muted, line, accent, warn, and the ONE-hue level ramp --l1..--l4 (docs/completion/019-G8.md: no
// red/green, no good/bad colouring; states that are not levels never use the ramp). System fonts only.
//
// Reading width: this page is prose, so the column is narrow (about 75 characters).
export const SUMMARY_CSS = String.raw`
main#summary { max-width: 860px; padding-bottom: 96px; }
.researcher { font-size: 14px; }
.banner { margin: 10px 0 0; padding: 8px 12px; border-radius: 8px; font-size: 14px; border: 1px solid var(--line); background: var(--surface); color: var(--muted); }
.banner.sample { border-color: var(--warn); color: var(--warn); background: var(--warn-wash); }
.k { font-size: 12px; color: var(--muted); text-transform: uppercase; letter-spacing: .04em; }
p.k { margin: 10px 0 4px; }

.sum-headline { font-size: 21px; line-height: 1.4; margin: 22px 0 12px; }
.sum-figures { display: flex; flex-wrap: wrap; gap: 8px; }
.sum-figures .fig { background: var(--surface); border: 1px solid var(--line); border-radius: 8px; padding: 8px 14px; min-width: 104px; }
.sum-figures .v { display: block; font-size: 24px; font-weight: 650; line-height: 1.2; }
.sum-figures .k { display: block; text-transform: none; letter-spacing: 0; font-size: 13px; }
.sum-when { font-size: 14px; margin: 10px 0 0; }
.sum-how { margin: 14px 0 0; background: var(--surface); border: 1px solid var(--line); border-radius: 8px; padding: 8px 14px; }
.sum-how summary, .sum-more summary { cursor: pointer; font-weight: 600; color: var(--accent); }
.sum-how p { margin: 8px 0; font-size: 15px; }

.sum-component { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 16px 20px 6px; margin: 16px 0; }
.sum-component > header { display: flex; flex-wrap: wrap; gap: 8px 24px; justify-content: space-between; align-items: flex-start; }
.sum-component > header > div:first-child { flex: 1 1 380px; min-width: 0; }
.sum-component h3 { font-size: 21px; margin: 0; }
.sum-component .gist { margin: 2px 0 8px; font-size: 14px; }
.sum-sentence { margin: 6px 0 4px; }
.sum-comp-time { text-align: right; }
.sum-comp-time p { margin: 0; font-size: 14px; font-weight: 600; }

.sum-level { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; margin: 4px 0; }
.sum-level strong { font-size: 17px; }
.sum-level.none strong { font-weight: 600; color: var(--muted); }
.sum-level .muted { font-size: 13px; }
.sum-ladder { display: inline-flex; gap: 3px; }
.sum-ladder .seg { width: 22px; height: 12px; border-radius: 3px; border: 1px solid var(--line-strong); background: transparent; }
.sum-ladder .seg.on { border-color: transparent; }
.sum-ladder .seg.l1 { background: var(--l1); border-color: var(--l2); } .sum-ladder .seg.l2 { background: var(--l2); }
.sum-ladder .seg.l3 { background: var(--l3); } .sum-ladder .seg.l4 { background: var(--l4); }

.sum-skill { border-top: 1px solid var(--line); padding: 16px 0 14px; margin-top: 14px; }
.sum-skill h4 { font-size: 18px; margin: 0 0 2px; }
.sum-skill h4 .num { display: inline-block; min-width: 2.1em; font-variant-numeric: tabular-nums; color: var(--muted); font-weight: 600; }
.sum-skill h4 .rubric { font-size: 13px; font-weight: 400; }
.sum-meaning, .sum-next { margin: 6px 0; }
.sum-next { font-size: 15px; }
.sum-chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
.chip { display: inline-block; padding: 1px 9px; border: 1px solid var(--line); border-radius: 11px; font-size: 13px; color: var(--muted); background: var(--bg); white-space: nowrap; }
.chip.stance { color: var(--ink); border-color: var(--line-strong); }
.sum-note { font-size: 13px; margin: 8px 0 0; }

.sum-time { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 16px; margin: 8px 0 4px; }
.sum-time p { margin: 0; flex: 1 1 280px; font-size: 15px; }
.sum-strip { flex: none; overflow: visible; }
.sum-strip .base { stroke: var(--line); stroke-width: 1; }
.sum-strip .join { stroke: var(--line-strong); stroke-width: 2; }
.sum-strip .hit { fill: transparent; }
.sum-strip .dot { stroke: var(--surface); stroke-width: 2; }
.sum-strip .dot.l1 { fill: var(--l1); stroke: var(--l2); stroke-width: 1; } .sum-strip .dot.l2 { fill: var(--l2); }
.sum-strip .dot.l3 { fill: var(--l3); } .sum-strip .dot.l4 { fill: var(--l4); }
.sum-strip .hollow { fill: var(--surface); stroke: var(--line-strong); stroke-width: 1.5; }
.sum-strip .dash { stroke: var(--unknown); stroke-width: 2; stroke-linecap: round; }
.sum-strip .tick { font: 9.5px var(--body); fill: var(--muted); }
.trend.too-early { color: var(--muted); font-weight: 600; }

.sum-example { margin: 12px 0 0; }
.sum-example.lead { background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 12px 14px; }
.sum-example-text { margin: 0 0 8px; }
.sum-example-foot { font-size: 13px; margin: 8px 0 0; }
.sum-card { background: var(--surface); border: 1px solid var(--line); border-radius: 8px; padding: 10px 12px; }
.sum-quote { margin: 0 0 8px; padding: 6px 12px; border-left: 3px solid var(--accent); background: var(--wash); border-radius: 0 6px 6px 0; }
.sum-quote .k, .sum-quote .resp { display: block; }
.sum-quote .resp { font-size: 14px; color: var(--muted); margin-top: 4px; }
.sum-runs { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 8px; }
.sum-run { border: 1px solid var(--line); border-radius: 8px; padding: 8px 10px; min-width: 0; background: var(--surface); }
.sum-run-head { display: flex; flex-wrap: wrap; gap: 4px 8px; align-items: baseline; }
.sum-run-pic img { display: block; width: 100%; height: auto; border-radius: 5px; margin-bottom: 6px; }
.sum-run-setup { list-style: none; margin: 4px 0; padding: 0; font-size: 14px; color: var(--muted); }
.sum-run-out { margin: 4px 0 0; font-size: 14px; }
.sum-graph { display: block; width: 100%; height: 44px; margin: 6px 0 2px; }
.sum-graph .line { fill: none; stroke: var(--accent); stroke-width: 2; }
.sum-graph .base { stroke: var(--line); stroke-width: 1; vector-effect: non-scaling-stroke; }
.sum-fixed { margin: 6px 0 2px; }
.sum-fixed figcaption { font-size: 12px; }
.run-card-svg { display: block; width: 100%; height: auto; }
.run-card-plot { fill: none; }
.run-card-grid { stroke: var(--line); stroke-width: .5; }
.run-card-axis { stroke: var(--line-strong); stroke-width: .75; }
.run-card-tick, .run-card-unit { font: 7px var(--body); fill: var(--muted); }
.run-card-line { fill: none; stroke: var(--accent); stroke-width: 1.6; stroke-linejoin: round; }
.run-card-stage { stroke-width: .75; stroke-dasharray: 3 2; }
.sum-facets { font-size: 13px; margin: 8px 0 0; }
.sum-differ { margin: 8px 0 0; font-size: 15px; }
.sum-then-now { margin: 12px 0 0; }
.sum-then-now .pair { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 10px; }
.sum-then-now .pair > div { border: 1px solid var(--line); border-radius: 8px; padding: 8px 12px; }
.sum-then-now .pair p { margin: 2px 0; font-size: 15px; }
.sum-more { margin: 12px 0 0; }
.sum-others { list-style: none; margin: 0; padding: 0; }
.sum-others > li { border-top: 1px dashed var(--line); padding-top: 12px; }
@media print { .sims, .researcher, .sum-more summary { display: none; } .sum-component { break-inside: avoid-page; } }
`;
