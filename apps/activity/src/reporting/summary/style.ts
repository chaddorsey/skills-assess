// The summary view's styles, added after the researcher dashboard's (../dashboard/style.ts), whose tokens it uses:
// surface, ink, muted, line, accent, warn, and the ONE-hue level ramp --l1..--l4 (docs/completion/019-G8.md: no
// red/green, no good/bad colouring; states that are not levels never use the ramp). System fonts only.
//
// Laid out as a public-facing report (the owner's notes of 2026-12-10, after home energy reports and similar
// roll-ups): numbers large and heavy, one idea per line, generous spacing, an icon beside each boxed figure, and a
// plain hierarchy: a dark bar opens each of the four parts, its skills are indented under it behind a rule, and a
// skill's rating sits in its own box, apart from the skill's title.
export const SUMMARY_CSS = String.raw`
:root { --bar: #17212a; --bar-ink: #ffffff; --rule: #17212a; }
@media (prefers-color-scheme: dark) { :root { --bar: #e5ecf0; --bar-ink: #10161b; --rule: #9db0bb; } }
main#summary { max-width: 880px; padding-bottom: 96px; font-size: 17px; line-height: 1.55; }
main#summary h2 { font-size: 15px; text-transform: uppercase; letter-spacing: .08em; color: var(--muted); border: 0; margin: 44px 0 0; }
.researcher { font-size: 14px; }
.banner { margin: 10px 0 0; padding: 8px 12px; border-radius: 8px; font-size: 14px; border: 1px solid var(--line); background: var(--surface); color: var(--muted); }
.banner.sample { border-color: var(--warn); color: var(--warn); background: var(--warn-wash); }
.k { font-size: 12px; color: var(--muted); text-transform: uppercase; letter-spacing: .05em; }
p.k { margin: 10px 0 4px; }
.label { margin: 0 0 4px; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); }
.sum-icon { flex: none; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }

/* The opening: one idea per line, numbers large. */
.sum-headline { margin: 34px 0 22px; }
p.sum-headline { font-size: 22px; }
.sum-headline .lede { font-size: 25px; line-height: 1.5; margin: 0 0 22px; }
.sum-headline .lede.small { font-size: 21px; margin: 0 0 6px; }
.sum-headline .big { font-size: 1.75em; font-weight: 800; line-height: 1; letter-spacing: -.01em; padding: 0 .06em; font-variant-numeric: tabular-nums; }
.sum-callout { display: flex; gap: 16px; align-items: flex-start; margin: 0 0 20px; padding: 16px 20px; background: var(--surface); border: 1px solid var(--line); border-radius: 14px; }
.sum-callout .sum-icon { width: 34px; height: 34px; margin-top: 2px; color: var(--accent); }
.sum-callout .strong-skill { margin: 0; font-size: 24px; font-weight: 750; line-height: 1.3; }
.sum-callout .strong-level { margin: 4px 0 0; color: var(--muted); font-size: 16px; }
.sum-callout ul.growing { margin: 4px 0 0; padding-left: 22px; font-size: 19px; font-weight: 600; line-height: 1.7; }

/* The boxed figures: icon, a large number, what it counts. */
.sum-figures { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin: 8px 0 0; }
.sum-figures .fig { display: grid; grid-template-columns: auto 1fr; column-gap: 12px; align-items: center; background: var(--surface); border: 1px solid var(--line); border-radius: 14px; padding: 14px 16px; }
.sum-figures .sum-icon { width: 30px; height: 30px; color: var(--accent); grid-row: 1 / span 2; align-self: start; margin-top: 6px; }
.sum-figures .v { font-size: 40px; font-weight: 800; line-height: 1.05; font-variant-numeric: tabular-nums; }
.sum-figures .k { grid-column: 2; text-transform: none; letter-spacing: 0; font-size: 15px; line-height: 1.3; color: var(--muted); }
.sum-when { font-size: 14px; margin: 14px 0 0; }
.sum-how { margin: 16px 0 0; background: var(--surface); border: 1px solid var(--line); border-radius: 10px; padding: 10px 16px; }
.sum-how summary, .sum-more summary { cursor: pointer; font-weight: 700; color: var(--accent); }
.sum-how p { margin: 10px 0; font-size: 16px; }

/* A part (component): a dark bar, then its roll-up, then its skills indented behind a rule. */
.sum-component { margin: 22px 0 56px; }
.sum-component-bar { display: flex; gap: 16px; align-items: center; background: var(--bar); color: var(--bar-ink); border-radius: 12px 12px 0 0; padding: 16px 22px; }
.sum-component-bar .num { flex: none; width: 46px; height: 46px; border-radius: 50%; border: 2px solid currentColor; display: grid; place-items: center; font-size: 24px; font-weight: 800; }
.sum-component-bar h3 { font-size: 27px; line-height: 1.2; margin: 0; letter-spacing: -.01em; }
.sum-component-bar .gist { margin: 3px 0 0; font-size: 15px; opacity: .82; }
.sum-component-roll { display: flex; flex-wrap: wrap; gap: 14px 28px; justify-content: space-between; align-items: flex-start; background: var(--surface); border: 1px solid var(--line); border-top: 0; border-radius: 0 0 12px 12px; padding: 18px 22px; }
.sum-component-roll > div:first-child { flex: 1 1 360px; min-width: 0; }
.sum-sentence { margin: 12px 0 0; font-size: 18px; }
.sum-comp-time .trend { margin: 2px 0 0; }
.sum-skills { margin: 0 0 0 22px; padding: 0 0 0 26px; border-left: 4px solid var(--rule); }

/* The rating, in its own box, apart from the title. */
.sum-rating { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; padding: 12px 16px; border: 1px solid var(--line); border-radius: 12px; background: var(--bg); margin: 6px 0 0; }
.sum-component-roll .sum-rating { background: var(--bg); }
.sum-rating-words { display: flex; flex-direction: column; }
.sum-rating .plain { font-size: 23px; font-weight: 800; line-height: 1.2; }
.sum-rating.none .plain { font-weight: 650; color: var(--muted); }
.sum-rating .rubric-level { font-size: 14px; color: var(--muted); letter-spacing: .02em; }
.sum-ladder { display: inline-flex; gap: 4px; align-items: flex-end; }
.sum-ladder .seg { width: 20px; border-radius: 4px; border: 1.5px solid var(--line-strong); background: transparent; }
.sum-ladder .seg:nth-child(1) { height: 14px; } .sum-ladder .seg:nth-child(2) { height: 22px; }
.sum-ladder .seg:nth-child(3) { height: 30px; } .sum-ladder .seg:nth-child(4) { height: 38px; }
.sum-ladder .seg.on { border-color: transparent; }
.sum-ladder .seg.l1 { background: var(--l1); border-color: var(--l2); } .sum-ladder .seg.l2 { background: var(--l2); }
.sum-ladder .seg.l3 { background: var(--l3); } .sum-ladder .seg.l4 { background: var(--l4); }

/* A skill: a heavy rule above, its number in a chip, its title as a heading. */
.sum-skill { padding: 34px 0 30px; border-top: 3px solid var(--line-strong); }
.sum-skill:first-child { border-top: 0; }
.sum-skill-head { display: flex; gap: 14px; align-items: flex-start; margin: 0 0 12px; }
.sum-skill-head .num { flex: none; min-width: 50px; text-align: center; padding: 3px 8px; border-radius: 8px; background: var(--bar); color: var(--bar-ink); font-size: 19px; font-weight: 800; font-variant-numeric: tabular-nums; margin-top: 2px; }
.sum-skill-head h4 { font-size: 24px; line-height: 1.25; margin: 0; letter-spacing: -.01em; }
.sum-skill-head .rubric { margin: 3px 0 0; font-size: 14px; color: var(--muted); }
.sum-meaning { margin: 16px 0 0; font-size: 18px; }
.sum-labelled { margin: 18px 0 0; }
.sum-labelled .body { margin: 0; font-size: 18px; }
.sum-labelled.next .body { color: var(--muted); font-size: 17px; }
.sum-chips { list-style: none; display: flex; flex-wrap: wrap; gap: 8px; margin: 20px 0 0; padding: 0; }
.sum-chips li, .chip { display: inline-block; padding: 3px 12px; border: 1px solid var(--line); border-radius: 14px; font-size: 14px; color: var(--muted); background: var(--surface); white-space: nowrap; }
.chip { font-size: 13px; padding: 1px 9px; }
.chip.stance { color: var(--ink); border-color: var(--line-strong); }
.sum-note { font-size: 13px; margin: 14px 0 0; }

/* Over time. */
.sum-time { margin: 24px 0 0; }
.sum-time .row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 22px; }
.sum-time .row p { margin: 0; flex: 1 1 300px; }
.trend { display: inline-flex; align-items: center; gap: 8px; font-size: 20px; font-weight: 800; }
.trend .sum-icon { width: 24px; height: 24px; color: var(--accent); }
.trend.too-early { color: var(--muted); font-weight: 650; } .trend.too-early .sum-icon { color: var(--muted); }
.trend-line { display: block; font-size: 16px; color: var(--muted); }
.sum-strip { flex: none; overflow: visible; }
.sum-strip .base { stroke: var(--line); stroke-width: 1; }
.sum-strip .join { stroke: var(--line-strong); stroke-width: 2; }
.sum-strip .hit { fill: transparent; }
.sum-strip .dot { stroke: var(--surface); stroke-width: 2; }
.sum-strip .dot.l1 { fill: var(--l1); stroke: var(--l3); stroke-width: 1.5; } .sum-strip .dot.l2 { fill: var(--l2); }
.sum-strip .dot.l3 { fill: var(--l3); } .sum-strip .dot.l4 { fill: var(--l4); }
.sum-strip .hollow { fill: var(--surface); stroke: var(--line-strong); stroke-width: 1.5; }
.sum-strip .dash { stroke: var(--unknown); stroke-width: 2; stroke-linecap: round; }
.sum-strip .tick { font: 10.5px var(--body); fill: var(--muted); }

/* Examples: a tab-like tag, the title, then one idea per paragraph. */
.sum-example { margin: 26px 0 0; }
.sum-example.lead { background: var(--surface); border: 1px solid var(--line); border-left: 6px solid var(--accent); border-radius: 4px 12px 12px 4px; padding: 16px 20px; }
.sum-example-title { margin: 0 0 8px; font-size: 20px; font-weight: 750; line-height: 1.3; }
.sum-example-title .tag { display: inline-block; margin-right: 10px; padding: 1px 9px; border-radius: 6px; background: var(--accent); color: var(--surface); font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: .08em; vertical-align: 3px; }
.sum-example-text { margin: 0 0 10px; }
.sum-example-foot { font-size: 13px; margin: 10px 0 0; }
.sum-card { background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 12px 14px; margin-top: 6px; }
.sum-quote { margin: 0 0 10px; padding: 8px 14px; border-left: 4px solid var(--accent); background: var(--wash); border-radius: 0 8px 8px 0; font-size: 18px; }
.sum-quote .k, .sum-quote .resp { display: block; }
.sum-quote .resp { font-size: 15px; color: var(--muted); margin-top: 4px; }
.sum-runs { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 10px; }
.sum-run { border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; min-width: 0; background: var(--surface); font-size: 15px; }
.sum-run-head { display: flex; flex-wrap: wrap; gap: 4px 8px; align-items: baseline; }
.sum-run-head strong { font-size: 17px; }
.sum-run-pic img { display: block; width: 100%; height: auto; border-radius: 6px; margin-bottom: 6px; }
.sum-run-setup { list-style: none; margin: 4px 0; padding: 0; color: var(--muted); }
.sum-run-out { margin: 4px 0 0; font-weight: 600; }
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
.sum-differ { margin: 10px 0 0; font-size: 16px; font-weight: 600; }
.sum-differ .k { font-weight: 400; }
.sum-then-now { margin: 26px 0 0; }
.sum-then-now .pair { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; }
.sum-then-now .pair > div { border: 1px solid var(--line); border-radius: 10px; padding: 10px 14px; background: var(--surface); }
.sum-then-now .pair p { margin: 2px 0; font-size: 16px; }
.sum-more { margin: 22px 0 0; font-size: 17px; }
.sum-others { list-style: none; margin: 0; padding: 0; }
.sum-others > li { border-top: 1px dashed var(--line-strong); padding-top: 18px; margin-top: 18px; }
/* Just now: the newest evidence. One quiet tint (the "model" purple of the dashboard, the colour of the activity's
   evidence card), a slow pulse on the dot, and a fade once it has been looked at. */
html { scroll-behavior: smooth; }
.sum-just-now { margin: 0 0 20px; padding: 14px 20px 16px; border: 1px solid var(--model); border-left-width: 6px; border-radius: 4px 14px 14px 4px; background: var(--model-wash); transition: opacity 1.6s ease-in; }
.sum-just-now .label { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; color: var(--model); margin-bottom: 8px; }
.sum-just-now .label .lead { font-weight: 400; text-transform: none; letter-spacing: 0; color: var(--muted); }
.live-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--model); animation: sum-live 1.8s ease-in-out infinite; }
@keyframes sum-live { 0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--model) 55%, transparent); } 60% { box-shadow: 0 0 0 7px transparent; } }
.sum-just-now .row { display: grid; grid-template-columns: 1fr auto; gap: 2px 16px; align-items: center; padding: 8px 0; color: var(--ink); text-decoration: none; border-top: 1px dashed var(--line); transition: opacity 1.6s ease-in; }
.sum-just-now .row.first { border-top: 0; }
.sum-just-now .row .what { font-size: 17px; font-weight: 650; }
.sum-just-now .row.first .what { font-size: 21px; font-weight: 750; }
.sum-just-now .row .where { grid-column: 1; font-size: 14px; color: var(--muted); }
.sum-just-now .row .go { grid-column: 2; grid-row: 1 / span 2; font-size: 14px; font-weight: 700; color: var(--model); white-space: nowrap; }
.sum-just-now a.row:hover .what { text-decoration: underline; }
.sum-just-now .more { margin-top: 4px; font-size: 15px; }
.sum-just-now .more summary { cursor: pointer; color: var(--model); font-weight: 700; padding: 4px 0; }
.sum-just-now .row.viewed { opacity: .35; }
.sum-just-now.viewed { opacity: 0; }
.sum-fresh { scroll-margin-top: 24px; margin: 26px 0 0; }
.sum-fresh .sum-example { margin: 0; }
.sum-example.fresh { border-color: var(--model); border-left-color: var(--model); background: var(--model-wash); transition: background-color 3s ease-in, border-color 3s ease-in; }
.sum-example.fresh .tag { background: var(--model); transition: background-color 3s ease-in; }
.sum-fresh.viewed .sum-example.fresh { background: var(--surface); border-color: var(--line); border-left-color: var(--line-strong); }
.sum-fresh.viewed .sum-example.fresh .tag { background: var(--muted); }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } .live-dot { animation: none; } }
@media (max-width: 640px) { .sum-skills { margin-left: 0; padding-left: 14px; } .sum-headline .lede { font-size: 21px; } }
@media print { .sims, .researcher, .sum-more summary { display: none; } .sum-skill { break-inside: avoid-page; } }
`;
