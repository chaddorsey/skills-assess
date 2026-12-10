// Plan 025, unit SB-C: the look of the drawing overlay and its tool strip (SB-D11). Injected once per document.

const STYLE_ID = "sb-annotate-style";

export const ANNOTATE_CSS = `
.sb-ann-overlay { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
.sb-ann-texts { position: absolute; inset: 0; pointer-events: none; }
.sb-ann-note {
  position: absolute; box-sizing: border-box; max-width: 46%; padding: 3px 8px 4px;
  font-family: var(--nb-hand, "Patrick Hand", "Comic Sans MS", cursive); font-size: 16px; line-height: 1.2;
  background: #fffdf6; border: 1.5px solid currentColor; border-radius: 6px;
  box-shadow: 0 1px 3px rgba(40, 32, 16, 0.18); white-space: pre-wrap; overflow-wrap: anywhere; word-break: normal;
}
.sb-ann-note-text { color: #22252b; }
.sb-ann-layer { position: absolute; inset: 0; z-index: 5; pointer-events: auto; touch-action: none; cursor: crosshair; outline: 2px dashed rgba(31, 111, 209, 0.45); outline-offset: -1px; }
.sb-ann-layer[data-tool="select"] { cursor: default; }
.sb-ann-layer[data-tool="select"].sb-ann-over { cursor: move; }
.sb-ann-input {
  position: absolute; z-index: 7; box-sizing: border-box; width: 46%; min-width: 120px; padding: 3px 8px;
  font-family: var(--nb-hand, "Patrick Hand", "Comic Sans MS", cursive); font-size: 16px;
  border: 2px solid #1f6fd1; border-radius: 6px; background: #fffdf6; color: #22252b; outline: none;
  box-shadow: 0 2px 8px rgba(31, 111, 209, 0.25);
}
.sb-ann-strip {
  position: absolute; top: 0; z-index: 8; box-sizing: border-box; width: 76px; padding: 6px;
  display: grid; grid-template-columns: 32px 32px; gap: 4px; justify-content: center;
  background: #ffffff; border-radius: 14px; border: 1px solid rgba(40, 32, 16, 0.08);
  box-shadow: 0 6px 18px rgba(40, 32, 16, 0.16), 0 1px 3px rgba(40, 32, 16, 0.12);
  font: 12px/1 system-ui, -apple-system, "Segoe UI", sans-serif;
}
.sb-ann-strip[data-side="outside"] { left: calc(100% + 10px); }
.sb-ann-strip[data-side="inside"] { right: 6px; top: 6px; }
.sb-ann-strip button {
  all: unset; box-sizing: border-box; width: 32px; height: 32px; border-radius: 8px;
  display: inline-flex; align-items: center; justify-content: center; cursor: pointer; color: #3a3f47;
}
.sb-ann-strip button:hover { background: #f1efe9; }
.sb-ann-strip button:focus-visible { box-shadow: 0 0 0 2px #1f6fd1; }
.sb-ann-strip button[aria-pressed="true"] { background: #e3edfb; color: #1f6fd1; box-shadow: inset 0 0 0 1.5px #1f6fd1; }
.sb-ann-strip button:disabled { opacity: 0.32; cursor: default; background: none; }
.sb-ann-strip svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.sb-ann-sep { grid-column: 1 / -1; height: 1px; margin: 2px 2px; background: #ebe7de; }
.sb-ann-strip .sb-ann-swatch span { width: 18px; height: 18px; border-radius: 50%; box-shadow: inset 0 0 0 1.5px rgba(0, 0, 0, 0.12); }
.sb-ann-strip .sb-ann-swatch[aria-pressed="true"] { background: none; box-shadow: none; }
.sb-ann-strip .sb-ann-swatch[aria-pressed="true"] span { box-shadow: 0 0 0 2px #fff, 0 0 0 4px currentColor; }
.sb-ann-strip .sb-ann-delete { color: #c0392b; }
.sb-ann-strip .sb-ann-delete[hidden] { display: none; }
.sb-ann-strip .sb-ann-save { grid-column: 1 / -1; width: 100%; background: #1f6fd1; color: #fff; }
.sb-ann-strip .sb-ann-save:hover { background: #185bb0; }
`;

export function ensureAnnotateStyle(doc: Document = document): void {
  if (doc.getElementById(STYLE_ID)) return;
  const style = doc.createElement("style");
  style.id = STYLE_ID;
  style.textContent = ANNOTATE_CSS;
  doc.head.appendChild(style);
}
