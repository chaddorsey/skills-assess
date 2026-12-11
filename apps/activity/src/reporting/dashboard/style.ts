// Plan 019, unit G6: the dashboard's styles. The report pages' tokens (scripts/ct-pages.mjs: surface, ink, muted,
// line, accent, warn; the dashed "no opportunity" and dotted "not enough evidence" outlines), light and dark.
// System fonts only: no font, script or stylesheet is loaded from anywhere.
//
// Plan 019, unit G8 (docs/completion/019-G8.md): larger type (16 px base, 18-20 px card titles, 24 px summary line),
// subskill cards, and the level ramp. The ramp is ONE hue (blue, ~215°) from light to dark, lowest level lightest:
// --l1..--l4. In dark mode the ramp keeps its meaning, "more ink = higher level", so the highest level is the one
// furthest from the dark background (the brightest). No red/green, no good/bad colouring. The states that are not
// levels never use the ramp: "not yet seen" outlined and empty, "no chance yet" hatched, "chance not known" solid
// grey, "needs a model (K4)" an outlined purple badge. The systems-reasoning cards use only neutral ink and lines.
export const DASHBOARD_CSS = String.raw`
:root {
  --bg: #f3f5f7; --surface: #ffffff; --ink: #17212a; --muted: #56656f; --line: #d3dbe1; --line-strong: #8f9ca6;
  --accent: #0d6b6f; --wash: #e4eff0; --warn: #8a5a00; --warn-wash: #fbf0d9;
  --seen: #0d6b6f; --seen-ink: #ffffff; --model: #6b4fa0; --model-wash: #f3eefb;
  --l1: #d3e3fb; --l2: #94b8ec; --l3: #4a7fcf; --l4: #1b4791;
  --l1-ink: #17212a; --l2-ink: #17212a; --l3-ink: #ffffff; --l4-ink: #ffffff;
  --unknown: #b6bcc1; --hatch: #9aa5ad; --focus: #1b4791; --select: #1b4791;
  --shadow: 0 10px 40px rgba(10, 20, 30, .22);
  --body: system-ui, -apple-system, "Segoe UI", sans-serif;
  --mono: ui-monospace, "SF Mono", Menlo, monospace;
  --drawer-w: min(600px, 42vw);
  color-scheme: light dark;
}
@media (prefers-color-scheme: dark) {
  :root { --bg: #10161b; --surface: #182229; --ink: #e5ecf0; --muted: #9db0bb; --line: #2c3a43; --line-strong: #64737d;
    --accent: #6fc2c6; --wash: #1d3135; --warn: #e8b85c; --warn-wash: #33291a;
    --seen: #6fc2c6; --seen-ink: #0d1a1d; --model: #c3aef0; --model-wash: #271f36;
    --l1: #233a5e; --l2: #33609f; --l3: #6d9be2; --l4: #b8d3fb;
    --l1-ink: #e5ecf0; --l2-ink: #ffffff; --l3-ink: #0e1a2b; --l4-ink: #0e1a2b;
    --unknown: #4a5258; --hatch: #6b7880; --focus: #b8d3fb; --select: #b8d3fb;
    --shadow: 0 10px 40px rgba(0, 0, 0, .6); }
}
* { box-sizing: border-box; }
html, body { margin: 0; background: var(--bg); color: var(--ink); font: 16px/1.45 var(--body); }
main { max-width: 1320px; margin: 0 auto; padding: 14px 20px 64px; }
h1 { font-size: 20px; margin: 0; }
h2 { font-size: 20px; margin: 28px 0 8px; padding-bottom: 4px; border-bottom: 1px solid var(--line); }
h3 { font-size: 17px; margin: 14px 0 6px; }
a { color: var(--accent); }
:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
.mono { font-family: var(--mono); font-size: 14px; }
.muted { color: var(--muted); }
.top { display: flex; flex-wrap: wrap; gap: 6px 16px; align-items: baseline; justify-content: space-between; }
.only { display: inline-block; padding: 1px 10px; border: 1px solid var(--warn); color: var(--warn); background: var(--warn-wash); border-radius: 12px; font-size: 14px; }
.sims a { margin-left: 10px; }
.sims a[aria-current="page"] { font-weight: 700; text-decoration: none; color: var(--ink); }
.live { font-size: 13px; color: var(--muted); }

/* The session header: one compact row of key figures (wraps on narrow screens). */
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; margin-top: 10px; }
.cell { min-width: 0; background: var(--surface); border: 1px solid var(--line); border-radius: 8px; padding: 8px 12px; }
.cell .k { display: block; font-size: 12px; color: var(--muted); text-transform: uppercase; letter-spacing: .04em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cell .v { display: block; font-weight: 600; font-size: 15px; line-height: 1.35; overflow-wrap: break-word; }
.cell.fig .v { font-size: 20px; }
.cell.wide { grid-column: span 2; }
.cell.mono .v { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
@media (max-width: 520px) { .cell.wide { grid-column: 1 / -1; } }
.rules .v { color: var(--warn); }
.problems { background: var(--warn-wash); border: 1px solid var(--warn); border-radius: 8px; padding: 8px 12px; margin: 12px 0; }
.note { color: var(--muted); font-size: 14px; margin: 4px 0 10px; max-width: 980px; }

/* The bands. */
.band-title { font-size: 22px; border-bottom: 0; margin-bottom: 4px; }
.summary-block { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 14px 18px; margin: 6px 0 10px; }
.summary { font-size: 24px; font-weight: 700; line-height: 1.25; margin: 0; }
.counts { font-size: 16px; color: var(--muted); margin: 4px 0 0; }
.provisional { display: inline-block; margin: 10px 0 0; padding: 3px 12px; border: 1.5px solid var(--warn); background: var(--warn-wash); color: var(--warn); border-radius: 14px; font-size: 15px; }
.provisional.small { font-size: 13px; margin-top: 8px; }

.legend { display: flex; flex-wrap: wrap; gap: 8px 24px; align-items: center; font-size: 14px; margin: 0 0 12px; }
.legend-group { display: flex; flex-wrap: wrap; gap: 6px 12px; align-items: center; }
.legend-title { color: var(--muted); font-weight: 600; }
.key { display: inline-flex; gap: 6px; align-items: center; }

/* Level chips, in the ramp. */
.lvl { display: inline-block; padding: 1px 10px; border-radius: 12px; font-weight: 700; font-size: 14px; border: 1px solid transparent; }
.lvl.l1 { background: var(--l1); color: var(--l1-ink); border-color: var(--l2); }
.lvl.l2 { background: var(--l2); color: var(--l2-ink); }
.lvl.l3 { background: var(--l3); color: var(--l3-ink); }
.lvl.l4 { background: var(--l4); color: var(--l4-ink); }

/* Subskill cards. */
.subskills { display: grid; grid-template-columns: repeat(auto-fit, minmax(440px, 1fr)); gap: 14px; }
.subskill { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 12px 14px 14px; }
.subskill-head { display: flex; flex-wrap: wrap; gap: 4px 12px; align-items: baseline; justify-content: space-between; margin-bottom: 8px; }
.subskill-head h3 { font-size: 19px; margin: 0; }
.sub-id { font-family: var(--mono); color: var(--muted); }
.sub-high { font-size: 15px; color: var(--muted); }
.sub-high.none { font-style: italic; }
.tiles { display: grid; gap: 8px; }

/* An indicator: a button holding its id, name, ladder and state. */
.tile, .sys { display: block; width: 100%; text-align: left; font: inherit; color: inherit; background: var(--bg); border: 1.5px solid var(--line); border-radius: 10px; padding: 9px 12px; cursor: pointer; }
.tile:hover, .sys:hover { border-color: var(--line-strong); }
.tile[aria-expanded="true"], .sys[aria-expanded="true"] { border-color: var(--select); box-shadow: inset 0 0 0 2px var(--select); }
.tile-head, .sys-head { display: flex; gap: 10px; align-items: baseline; }
.ind-id { font-family: var(--mono); font-weight: 700; min-width: 2.4em; }
.tile-name { font-size: 16px; }
.tile-foot, .sys-foot { display: flex; flex-wrap: wrap; gap: 4px 12px; align-items: center; margin-top: 6px; font-size: 14px; }
.tile-words { font-weight: 600; }
.w-not-yet-seen, .w-no-opportunity, .w-opportunity-unknown { color: var(--muted); font-weight: 500; }
.w-opportunity-unknown { font-style: italic; }
.count { color: var(--muted); }
.badge-model { display: inline-block; padding: 0 8px; border: 1.5px solid var(--model); color: var(--model); border-radius: 10px; font-size: 13px; font-weight: 600; background: transparent; white-space: nowrap; }

/* The ladder: four segments in rubric order. */
.ladder { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3px; margin-top: 7px; }
.seg { display: block; height: 24px; border-radius: 4px; border: 1.5px solid var(--line-strong); background: transparent; overflow: hidden; }
.seg-name { display: block; font-size: 11.5px; line-height: 21px; text-align: center; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding: 0 3px; }
.seg.fill.l1 { background: var(--l1); border-color: var(--l2); } .seg.fill.l1 .seg-name { color: var(--l1-ink); }
.seg.fill.l2 { background: var(--l2); border-color: var(--l2); } .seg.fill.l2 .seg-name { color: var(--l2-ink); }
.seg.fill.l3 { background: var(--l3); border-color: var(--l3); } .seg.fill.l3 .seg-name { color: var(--l3-ink); }
.seg.fill.l4 { background: var(--l4); border-color: var(--l4); } .seg.fill.l4 .seg-name { color: var(--l4-ink); }
.seg.reached .seg-name { font-weight: 800; }
.ladder.st-level .seg:not(.fill) { border-color: var(--line); }
.ladder.st-no-opportunity .seg { border-style: dashed; border-color: var(--hatch); background: repeating-linear-gradient(135deg, transparent 0 5px, var(--hatch) 5px 6.5px); }
.ladder.st-no-opportunity .seg-name { visibility: hidden; }
.ladder.st-opportunity-unknown .seg { border-color: var(--unknown); background: var(--unknown); }
.ladder.st-opportunity-unknown .seg-name { color: var(--ink); opacity: .7; }
.ladder.mini { display: inline-grid; grid-template-columns: repeat(4, 12px); gap: 2px; margin: 0; }
.ladder.mini .seg { height: 14px; border-radius: 3px; }
.ladder.mini .seg-name { display: none; }

/* The systems-reasoning band: evidence counts only, neutral colours (ruling S5). */
.systems { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; }
.sys { background: var(--surface); }
.sys-head { justify-content: space-between; }
.sys-count { font-size: 26px; font-weight: 700; line-height: 1; }
.sys-name { display: block; font-size: 16px; margin-top: 4px; }
.sys-foot { color: var(--muted); }
.sys.st-no-opportunity { border-style: dashed; }
.sys.st-opportunity-unknown .sys-count, .sys.st-not-yet-seen .sys-count, .sys.st-no-opportunity .sys-count { color: var(--muted); }

/* The Inquiry section (plan 021, unit OX7): display only, neutral ink and lines (as the systems band); no ramp colour,
   no ladder, no level chip. Cards for questions, sub-questions and claims show the hierarchy by nesting and indent. */
.inq-list { display: grid; gap: 14px; }
.inq-card { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 12px 16px 14px; }
.inq-head, .inq-claim-head { display: flex; flex-wrap: wrap; gap: 4px 12px; align-items: baseline; }
.inq-n { font-family: var(--mono); font-weight: 700; font-size: 17px; }
.inq-id { font-weight: 700; }
.inq-tag { display: inline-block; padding: 0 9px; border: 1px solid var(--line-strong); border-radius: 10px; font-size: 13px; color: var(--ink); background: transparent; white-space: nowrap; }
.inq-chip { display: inline-block; padding: 0 9px; margin: 0 6px 2px 0; border: 1px solid var(--line-strong); border-radius: 10px; font-family: var(--mono); font-size: 13px; }
.inq-q { font-size: 20px; font-weight: 700; line-height: 1.3; margin: 6px 0 4px; }
.inq-card h4 { font-size: 14px; color: var(--muted); text-transform: uppercase; letter-spacing: .04em; margin: 12px 0 6px; }
.inq-line { margin: 2px 0; font-size: 15px; }
.inq-line .k { color: var(--muted); }
.inq-text, .inq-subtext { margin: 4px 0; font-size: 16px; }
.inq-subtext { font-weight: 600; }
.inq-none { margin: 2px 0; font-size: 14px; }
ul.inq-claims, ul.inq-plain, ul.inq-answers { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
li.inq-claim { background: var(--bg); border: 1px solid var(--line); border-left: 4px solid var(--line-strong); border-radius: 8px; padding: 8px 12px; }
.inq-subs { display: grid; gap: 10px; }
.inq-sub { margin-left: 18px; padding: 8px 0 4px 14px; border-left: 2px solid var(--line); }
ol.inq-versions { margin: 6px 0 0; padding-left: 0; list-style: none; font-family: var(--mono); font-size: 13px; color: var(--muted); }
ol.inq-versions b { color: var(--ink); }
ul.inq-answers > li { font-size: 15px; }
ul.inq-revisions > li { border-top: 1px solid var(--line); padding: 6px 0; font-size: 15px; }
.inq-diff { font-size: 14px; color: var(--muted); margin-top: 2px; }

/* The Storyboard section (plan 025, unit RD1): recorded, not rated; the Inquiry section's neutral cards and tags. */
.sb-board { display: grid; gap: 2px; }
.sb-facts { display: grid; grid-template-columns: max-content 1fr; gap: 2px 14px; margin: 8px 0 0; font-size: 15px; }
.sb-facts dt { color: var(--muted); }
.sb-facts dd { margin: 0; }
ol.sb-pages { margin: 0; padding: 0; list-style: none; display: grid; gap: 10px; }
ol.sb-pages > li { background: var(--bg); border: 1px solid var(--line); border-radius: 8px; padding: 8px 12px; }
.sb-page-title { margin: 0 0 6px; font-size: 16px; }
ul.sb-lines { margin: 0; padding: 0; list-style: none; display: grid; gap: 6px; font-size: 15px; }
.sb-text { white-space: pre-wrap; }
ul.sb-refs > li { font-size: 15px; }
.sb-target { outline: 3px solid var(--line-strong); outline-offset: 2px; }

ul.needs { list-style: none; padding: 0; margin: 0; }
ul.needs > li { padding: 4px 0; font-size: 15px; }

/* Collapsible sections below the levels. */
details.fold { background: var(--surface); border: 1px solid var(--line); border-radius: 10px; margin: 12px 0; padding: 0 14px; }
details.fold > summary { cursor: pointer; padding: 10px 0; }
details.fold[open] > summary { border-bottom: 1px solid var(--line); margin-bottom: 8px; }
.fold-title { font-size: 18px; font-weight: 700; }
.scroll-x { overflow-x: auto; }

table { width: 100%; border-collapse: collapse; background: var(--surface); border: 1px solid var(--line); font-size: 14px; }
th, td { text-align: left; vertical-align: top; padding: 5px 7px; border-bottom: 1px solid var(--line); }
th { font-size: 12px; color: var(--muted); font-weight: 600; text-transform: uppercase; letter-spacing: .03em; }
.chip { display: inline-block; padding: 1px 9px; border-radius: 11px; font-size: 13px; border: 1px solid var(--line); white-space: nowrap; }
.chip.st-seen { background: var(--seen); color: var(--seen-ink); border-color: var(--seen); font-weight: 600; }
.chip.st-not-yet-seen { border: 1.5px solid var(--accent); color: var(--accent); }
.chip.page { font-family: var(--mono); font-size: 12.5px; margin: 2px 4px 2px 0; }
.chip.page.s-level, .chip.page.s-opportunity { border-color: var(--accent); }
.chip.page.s-no-opportunity { border-style: dashed; color: var(--muted); }
.chip.page.s-not-enough-evidence { border-style: dotted; }
.chip.page.s-no-offer { border-style: dotted; color: var(--warn); }
.basis { font-size: 15px; margin: 8px 0 0; }
.nr { font-size: 14px; margin: 6px 0 0; color: var(--muted); }
ul.items { list-style: none; margin: 4px 0 8px; padding: 0; font-size: 14px; }
ul.items > li { border-top: 1px solid var(--line); padding: 6px 0; }
.desc { font-family: var(--mono); font-weight: 600; }
.on { color: var(--muted); }
.seqs { margin: 2px 0 0 0; padding: 0; list-style: none; }
.seqs li { font-family: var(--mono); font-size: 13px; color: var(--muted); }
.seqs li b { color: var(--ink); }
.st-fired { color: var(--accent); font-weight: 700; }
.st-would-fire { color: var(--warn); font-weight: 700; }
.st-not-applicable { color: var(--muted); }
.empty { padding: 20px; background: var(--surface); border: 1px dashed var(--line); border-radius: 8px; }

/* Plan 028, unit DB: Evolution Readiness's first version. A section not measured for it is a dashed box in muted ink
   with its reason: never empty, never a level colour. Used only on the Evolution Readiness dashboard. */
.evo-draft { background: var(--warn-wash); border: 1px solid var(--warn); border-radius: 10px; padding: 10px 14px; margin: 12px 0; font-size: 15px; max-width: 980px; }
.not-measured { background: var(--surface); border: 1.5px dashed var(--line-strong); border-radius: 10px; padding: 10px 14px; margin: 8px 0 12px; }
.not-measured .nm-title { font-weight: 700; margin: 0 0 2px; }
.not-measured .nm-reason { color: var(--muted); font-size: 14px; margin: 0; max-width: 980px; }
.evo-unweighed { color: var(--muted); font-style: italic; }

/* The evidence panel: a right-side drawer on wide screens, a full-width sheet under 900 px. */
.drawer { position: fixed; top: 0; right: 0; bottom: 0; width: var(--drawer-w); background: var(--surface); border-left: 1px solid var(--line); box-shadow: var(--shadow); display: flex; flex-direction: column; z-index: 10; }
.drawer[hidden] { display: none; }
body.drawer-open main { margin-right: var(--drawer-w); }
.drawer-bar { display: flex; justify-content: space-between; align-items: center; padding: 10px 18px; border-bottom: 1px solid var(--line); }
.drawer-kind { font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); }
.close { font: inherit; font-size: 15px; padding: 5px 12px; border-radius: 8px; border: 1.5px solid var(--line-strong); background: var(--bg); color: var(--ink); cursor: pointer; }
.drawer-scroll { overflow-y: auto; padding: 6px 20px 40px; flex: 1 1 auto; }
.crumb { font-size: 14px; color: var(--muted); margin: 8px 0 0; }
.drawer h2 { font-size: 22px; border: 0; margin: 4px 0 10px; line-height: 1.25; }
.drawer h2:focus { outline: none; }
.drawer h2:focus-visible { outline: 2px dotted var(--focus); outline-offset: 4px; }
.dr-level { background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 12px 14px; }
.dr-reached { font-size: 18px; font-weight: 700; margin: 0 0 4px; }
.dr-reached .lvl { font-size: 17px; padding: 2px 12px; }
.dr-level .ladder .seg { height: 28px; } .dr-level .ladder .seg-name { line-height: 25px; font-size: 13px; }
blockquote { margin: 10px 0 0; padding: 8px 12px; border-left: 4px solid var(--line-strong); background: var(--surface); font-size: 16px; }
blockquote .k { display: block; font-size: 12px; color: var(--muted); text-transform: uppercase; letter-spacing: .04em; margin-bottom: 2px; }
blockquote.rubric { border-left-color: var(--l3); }
.page-chips { font-size: 14px; margin: 12px 0 0; }
.page-chips .k { color: var(--muted); }
.ev-title { font-size: 19px; margin-top: 18px; }
ul.evs { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
li.ev { border: 1.5px solid var(--line); border-radius: 10px; padding: 12px 14px; background: var(--surface); }
li.ev.basis-item { border-color: var(--l3); }
.ev-head { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: baseline; justify-content: space-between; }
.ev-desc { font-family: var(--mono); font-weight: 700; font-size: 17px; overflow-wrap: anywhere; }
.in-basis { font-size: 13px; font-weight: 600; border: 1.5px solid var(--l3); border-radius: 10px; padding: 0 8px; }
.ev-what { margin: 4px 0 6px; color: var(--muted); font-size: 15px; }
.ev-facts { display: grid; grid-template-columns: max-content 1fr; gap: 2px 14px; margin: 6px 0 0; font-size: 15px; }
.ev-facts dt { color: var(--muted); }
.ev-facts dd { margin: 0; overflow-wrap: anywhere; }
.excerpt { font-size: 18px; }
.ev-seqs { list-style: none; margin: 8px 0 0; padding: 6px 0 0; border-top: 1px dashed var(--line); font-family: var(--mono); font-size: 13px; }

@media (max-width: 900px) {
  body.drawer-open main { margin-right: auto; }
  .drawer { left: 0; width: auto; top: 56px; border-left: 0; border-top: 1px solid var(--line); border-radius: 14px 14px 0 0; }
  .subskills { grid-template-columns: 1fr; }
}
@media (max-width: 640px) {
  main { padding: 10px 12px 48px; }
  .summary { font-size: 22px; }
  .seg-name { font-size: 10px; }
  th, td { padding: 3px 4px; }
}
`;
