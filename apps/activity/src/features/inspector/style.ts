// The inspector's styles, injected only when it is mounted (inspect=1), so
// without the switch nothing of it exists — not even a rule in the page.
export const INSPECTOR_CSS = `
:root { --hi-w: 440px; --hi-strip: 28px; }
body.hi-docked #app { width: calc(100vw - var(--hi-w)); }
body.hi-docked.hi-collapsed #app { width: calc(100vw - var(--hi-strip)); }
.hi {
  position: fixed; top: 0; right: 0; bottom: 0; z-index: 30;
  width: var(--hi-w); box-sizing: border-box;
  display: grid; grid-template-columns: 8px minmax(0, 1fr);
  background: #fbfaf7; color: #26221d;
  border-left: 1px solid rgba(52, 44, 34, 0.25);
  box-shadow: -6px 0 18px rgba(52, 44, 34, 0.08);
  font: 400 12.5px/1.4 system-ui, sans-serif;
}
.hi[data-open="false"] { width: var(--hi-strip); grid-template-columns: minmax(0, 1fr); }
.hi[data-open="false"] .hi-handle, .hi[data-open="false"] .hi-body { display: none; }
.hi-handle { cursor: col-resize; background: transparent; border-right: 1px solid rgba(52,44,34,0.08); }
.hi-handle:hover, .hi-handle:focus-visible { background: rgba(26, 95, 180, 0.18); }
.hi-guide { position: fixed; top: 0; bottom: 0; width: 2px; background: #1a5fb4; z-index: 31; pointer-events: none; }
.hi-strip-toggle {
  writing-mode: vertical-rl; margin: 0; padding: 10px 0; width: 100%; height: 100%;
  border: 0; background: #efebe3; color: #26221d; font: 600 12px/1 system-ui, sans-serif; cursor: pointer;
}
.hi-body { display: grid; grid-template-rows: auto auto auto minmax(0, 1fr); min-height: 0; min-width: 0; }
.hi-head { grid-row: 1; } .hi-banner { grid-row: 2; } .hi-tabs { grid-row: 3; } .hi-panel { grid-row: 4; }
.hi-head { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; padding: 8px 10px 6px; border-bottom: 1px solid rgba(52,44,34,0.12); }
.hi-head h2 { margin: 0; font: 700 13.5px/1.2 system-ui, sans-serif; }
.hi-src { color: #5a5147; flex: 1 1 auto; min-width: 0; }
.hi-tools { display: flex; gap: 4px; flex-wrap: wrap; }
.hi button, .hi select { font: inherit; color: inherit; }
.hi-btn { padding: 3px 8px; border: 1px solid rgba(52,44,34,0.4); border-radius: 6px; background: #fff; cursor: pointer; }
.hi-btn:hover { background: #f3efe7; }
.hi :focus-visible { outline: 2px solid #1a5fb4; outline-offset: 1px; }
.hi-msg:empty { display: none; }
.hi-msg { margin: 0; width: 100%; color: #5a5147; font-size: 11.5px; }
.hi-msg[data-error="true"] { color: #a1260d; }
.hi-warn { margin: 0 0 8px; padding: 6px 8px; background: #fff3cd; border: 1px solid #b58900; color: #5c4400; font-weight: 600; }
.hi-banner { margin: 0; padding: 6px 10px; background: #1d3f73; color: #fff; font-weight: 600; display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.hi-banner[hidden] { display: none; }
.hi-banner .hi-btn { background: #fff; color: #1d3f73; border-color: #fff; }
.hi-tabs { display: flex; gap: 2px; padding: 4px 8px 0; border-bottom: 1px solid rgba(52,44,34,0.18); }
.hi-tab { padding: 4px 9px; border: 1px solid transparent; border-bottom: 0; border-radius: 6px 6px 0 0; background: transparent; cursor: pointer; color: #5a5147; }
.hi-tab[aria-selected="true"] { background: #fff; border-color: rgba(52,44,34,0.18); color: #26221d; font-weight: 650; margin-bottom: -1px; }
.hi-panel { overflow: auto; min-height: 0; padding: 8px 10px 16px; background: #fff; }
.hi-panel h3 { margin: 12px 0 4px; font: 700 12.5px/1.3 system-ui, sans-serif; }
.hi-panel h3:first-child { margin-top: 2px; }
.hi-note { color: #5a5147; margin: 2px 0 6px; }
.hi-filters { display: flex; flex-wrap: wrap; gap: 3px 4px; margin: 0 0 6px; align-items: center; }
.hi-filters .hi-flabel { color: #5a5147; margin-right: 2px; }
.hi-chip { padding: 1px 6px; border: 1px solid rgba(52,44,34,0.35); border-radius: 999px; background: #fff; cursor: pointer; font-size: 11.5px; }
.hi-chip[aria-pressed="false"] { background: #eeeae3; color: #8a8178; text-decoration: line-through; }
.hi-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
.hi-table th { text-align: left; font-weight: 600; color: #5a5147; font-size: 11px; padding: 2px 3px; border-bottom: 1px solid rgba(52,44,34,0.2); position: sticky; top: -8px; background: #fff; }
.hi-table td { padding: 2px 3px; vertical-align: top; border-bottom: 1px solid rgba(52,44,34,0.07); overflow-wrap: anywhere; }
.hi-rec tr.hi-row { cursor: pointer; }
.hi-rec td.hi-what { overflow-wrap: break-word; word-break: normal; }
.hi-rec tr.hi-row:hover { background: #f6f3ed; }
.hi-rec tr.hi-row[aria-expanded="true"] { background: #eef3fb; }
.hi-rec tr[data-actor="student"] td.hi-actor { color: #1d5c2e; font-weight: 600; }
.hi-rec tr[data-actor="hazbot"] td.hi-actor { color: #8a3b00; font-weight: 600; }
.hi-rec tr[data-actor="sibling"] td.hi-actor { color: #5b2d8a; font-weight: 600; }
.hi-rec tr[data-kind="support"] td.hi-what, .hi-rec tr[data-kind="elicitation"] td.hi-what { font-weight: 600; }
.hi-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; }
.hi-json { margin: 0; padding: 6px; background: #f6f3ed; border-radius: 4px; white-space: pre-wrap; overflow-wrap: anywhere; font: 11px/1.35 ui-monospace, SFMono-Regular, Menlo, monospace; }
.hi-assist { display: inline-block; padding: 0 4px; border-radius: 3px; border: 1px solid rgba(52,44,34,0.25); font-size: 10.5px; line-height: 1.45; }
.hi-seq { padding: 0 3px; border: 0; background: none; color: #1a5fb4; text-decoration: underline; cursor: pointer; font: 11.5px ui-monospace, SFMono-Regular, Menlo, monospace; }
.hi-card { border: 1px solid rgba(52,44,34,0.15); border-radius: 6px; padding: 6px 8px; margin: 0 0 6px; }
.hi-card[data-test="fair"] { border-left: 4px solid #2e7d4f; }
.hi-card[data-test="confounded"] { border-left: 4px solid #b5542a; }
.hi-card[data-test="starting-state"] { border-left: 4px solid #9a8f80; }
.hi-card[data-test="other"] { border-left: 4px solid #c9a227; }
.hi-card h4 { margin: 0 0 2px; font: 700 12.5px/1.3 system-ui, sans-serif; }
.hi-kv { display: grid; grid-template-columns: 9.5em minmax(0, 1fr); gap: 1px 8px; margin: 0; }
.hi-kv dt { color: #5a5147; }
.hi-kv dd { margin: 0; overflow-wrap: anywhere; }
.hi-status { display: inline-block; padding: 0 5px; border-radius: 3px; font-size: 10.5px; font-weight: 700; letter-spacing: 0.02em; white-space: nowrap; }
.hi-status[data-status="fired"] { background: #d7f0dd; color: #14532d; border: 1px solid #2e7d4f; }
.hi-status[data-status="would-fire"] { background: #fff1cc; color: #6b4500; border: 1px solid #c9a227; }
.hi-status[data-status="not-applicable"] { background: #f1eee9; color: #5a5147; border: 1px solid rgba(52,44,34,0.25); }
.hi-list { margin: 0; padding-left: 16px; }
.hi-list li { margin: 1px 0; }
.hi-big { font-size: 13px; font-weight: 600; }
.hi-quote { margin: 2px 0 4px; padding: 3px 8px; border-left: 3px solid rgba(52,44,34,0.3); background: #faf8f4; white-space: pre-wrap; }
@media (prefers-reduced-motion: reduce) { .hi, .hi * { transition: none !important; animation: none !important; scroll-behavior: auto !important; } }
`;
