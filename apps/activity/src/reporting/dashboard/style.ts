// Plan 019, unit G6: the dashboard's styles. The report pages' tokens (scripts/ct-pages.mjs: surface, ink, muted,
// line, accent, warn; the dashed "no opportunity" and dotted "not enough evidence" outlines), light and dark, in a
// denser working layout. System fonts only: no font, script or stylesheet is loaded from anywhere.
export const DASHBOARD_CSS = String.raw`
:root {
  --bg: #f3f5f6; --surface: #ffffff; --ink: #18232b; --muted: #5b6b76; --line: #d6dde2;
  --accent: #0d6b6f; --wash: #e4eff0; --warn: #8a5a00; --warn-wash: #fbf0d9;
  --seen: #0d6b6f; --seen-ink: #ffffff; --level: #93c4c7; --model: #6b4fa0; --model-wash: #efe9f8;
  --body: system-ui, -apple-system, "Segoe UI", sans-serif;
  --mono: ui-monospace, "SF Mono", Menlo, monospace;
  color-scheme: light dark;
}
@media (prefers-color-scheme: dark) {
  :root { --bg: #11181d; --surface: #182229; --ink: #e3eaee; --muted: #9aabb6; --line: #2c3a43;
    --accent: #6fc2c6; --wash: #1d3135; --warn: #e8b85c; --warn-wash: #33291a;
    --seen: #6fc2c6; --seen-ink: #0d1a1d; --level: #2f6a6d; --model: #b9a2e6; --model-wash: #2a2238; }
}
* { box-sizing: border-box; }
html, body { margin: 0; background: var(--bg); color: var(--ink); font: 13px/1.4 var(--body); }
main { max-width: 1280px; margin: 0 auto; padding: 12px 16px 48px; }
h1 { font-size: 18px; margin: 0; }
h2 { font-size: 15px; margin: 20px 0 6px; padding-bottom: 3px; border-bottom: 1px solid var(--line); }
h3 { font-size: 13px; margin: 10px 0 4px; }
a { color: var(--accent); }
.mono { font-family: var(--mono); font-size: 12px; }
.muted { color: var(--muted); }
.top { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: baseline; justify-content: space-between; }
.only { display: inline-block; padding: 1px 8px; border: 1px solid var(--warn); color: var(--warn); background: var(--warn-wash); border-radius: 10px; font-size: 12px; }
.sims a { margin-left: 10px; }
.sims a[aria-current="page"] { font-weight: 700; text-decoration: none; color: var(--ink); }
.live { font-size: 12px; color: var(--muted); }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 6px; margin-top: 10px; }
.cell { background: var(--surface); border: 1px solid var(--line); border-radius: 6px; padding: 6px 8px; }
.cell .k { display: block; font-size: 11px; color: var(--muted); text-transform: uppercase; letter-spacing: .03em; }
.cell .v { font-weight: 600; overflow-wrap: anywhere; }
.rules .v { color: var(--warn); }
.problems { background: var(--warn-wash); border: 1px solid var(--warn); border-radius: 6px; padding: 6px 10px; margin: 10px 0; }
.note { color: var(--muted); font-size: 12px; margin: 4px 0 8px; max-width: 980px; }
table { width: 100%; border-collapse: collapse; background: var(--surface); border: 1px solid var(--line); }
th, td { text-align: left; vertical-align: top; padding: 4px 6px; border-bottom: 1px solid var(--line); }
th { font-size: 11px; color: var(--muted); font-weight: 600; text-transform: uppercase; letter-spacing: .03em; }
.ind { background: var(--surface); border: 1px solid var(--line); border-radius: 6px; margin: 6px 0; padding: 6px 8px; }
.ind-head { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; }
.ind-id { font-family: var(--mono); font-weight: 700; min-width: 2.4em; }
.ind-name { flex: 1 1 300px; }
.chip { display: inline-block; padding: 1px 8px; border-radius: 10px; font-size: 12px; border: 1px solid var(--line); white-space: nowrap; }
.chip.st-seen { background: var(--seen); color: var(--seen-ink); border-color: var(--seen); font-weight: 600; }
.chip.st-not-yet-seen { border: 1.5px solid var(--accent); color: var(--accent); }
.chip.st-no-opportunity { border: 1.5px dashed var(--muted); color: var(--muted); background: repeating-linear-gradient(135deg, transparent 0 6px, var(--line) 6px 7px); }
.chip.st-opportunity-unknown { border: 1.5px dotted var(--warn); color: var(--warn); font-style: italic; }
.chip.level { background: var(--level); color: var(--ink); border-color: var(--level); font-weight: 600; }
.chip.model { background: var(--model-wash); color: var(--model); border-color: var(--model); }
.chip.page { font-family: var(--mono); font-size: 11px; }
.chip.page.s-level, .chip.page.s-opportunity { border-color: var(--accent); }
.chip.page.s-no-opportunity { border-style: dashed; color: var(--muted); }
.chip.page.s-not-enough-evidence { border-style: dotted; }
.chip.page.s-no-offer { border-style: dotted; color: var(--warn); }
.basis { font-size: 12px; margin: 4px 0 0; }
.nr { font-size: 12px; margin: 3px 0 0; color: var(--muted); }
details > summary { cursor: pointer; color: var(--accent); font-size: 12px; margin-top: 4px; }
ul.items { list-style: none; margin: 4px 0 0; padding: 0; }
ul.items > li { border-top: 1px solid var(--line); padding: 4px 0; }
.desc { font-family: var(--mono); font-weight: 600; }
.seqs { margin: 2px 0 0 0; padding: 0; list-style: none; }
.seqs li { font-family: var(--mono); font-size: 12px; color: var(--muted); }
.seqs li b { color: var(--ink); }
.st-fired { color: var(--accent); font-weight: 700; }
.st-would-fire { color: var(--warn); font-weight: 700; }
.st-not-applicable { color: var(--muted); }
.empty { padding: 20px; background: var(--surface); border: 1px dashed var(--line); border-radius: 6px; }
@media (max-width: 640px) { .ind-name { flex-basis: 100%; } th, td { padding: 3px 4px; } }
`;
