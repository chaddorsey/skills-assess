// Plan 025, unit SB-B (docs/plans/2026-12-10-025-feat-storyboard-plan.md, SB-D8..D10, D14): the storyboard cards'
// style, injected once per document. Paper cards on graph paper: white, a 1 px warm edge, a soft shadow, an 8 px
// radius, calm type; the notebook's hand (`--nb-hand`, with its own fallback so a card reads right anywhere). Controls
// are quiet until the card is hovered or focused. Every class starts `sbc-` (storyboard card).

export const CARD_STYLE_ID = "storyboard-card-style";

export function injectCardStyle(doc: Document): void {
  if (doc.getElementById(CARD_STYLE_ID)) return;
  const style = doc.createElement("style");
  style.id = CARD_STYLE_ID;
  style.textContent = CARD_CSS;
  doc.head.append(style);
}

export const CARD_CSS = `
.sbc, .sbc-tile {
  --sbc-hand: var(--nb-hand, "Notebook Hand", "Patrick Hand", "Comic Sans MS", cursive);
  --sbc-ink: #2f2a24;
  --sbc-soft: #6b6157;
  --sbc-quiet: #9a8f82;
  --sbc-edge: #e3d9c6;
  --sbc-wash: #faf7f0;
  --sbc-accent: #c48a16;
  --sbc-think: #5b7fa8;
  --sbc-claim: #3f7d4e;
  box-sizing: border-box;
  position: relative;
  background: #fff;
  border: 1px solid var(--sbc-edge);
  border-radius: 8px;
  box-shadow: 0 1px 2px rgba(52, 44, 34, 0.06), 0 6px 16px rgba(52, 44, 34, 0.08);
  color: var(--sbc-ink);
  font: 400 13px/1.35 system-ui, -apple-system, "Segoe UI", sans-serif;
  text-align: left;
}
.sbc *, .sbc *::before, .sbc *::after, .sbc-tile * { box-sizing: border-box; }
.sbc [hidden], .sbc-tile [hidden] { display: none !important; }

/* ---- controls: quiet until the card is hovered or focused ---- */
.sbc-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-width: 28px;
  height: 28px;
  padding: 0 6px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: var(--sbc-quiet);
  font: 500 12px/1 system-ui, -apple-system, "Segoe UI", sans-serif;
  cursor: pointer;
  transition: color 120ms ease, background-color 120ms ease, border-color 120ms ease;
}
.sbc:hover .sbc-btn, .sbc:focus-within .sbc-btn { color: var(--sbc-soft); }
.sbc-btn:hover:not(:disabled), .sbc-btn:focus-visible {
  color: var(--sbc-ink);
  background: rgba(52, 44, 34, 0.06);
}
.sbc-btn:focus-visible, .sbc-select:focus-visible, .sbc-check input:focus-visible {
  outline: 2px solid var(--sbc-accent);
  outline-offset: 1px;
}
.sbc-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.sbc-btn[aria-pressed="true"] { color: var(--sbc-ink); background: rgba(196, 138, 22, 0.14); }
.sbc-btn svg { width: 16px; height: 16px; flex: none; }
.sbc-btn-text {
  border-color: var(--sbc-edge);
  color: var(--sbc-soft);
  padding: 0 10px 0 8px;
}
.sbc:hover .sbc-btn-text, .sbc:focus-within .sbc-btn-text { color: var(--sbc-ink); border-color: #d6c9b1; }
.sbc-btn-text:hover:not(:disabled) { background: #fff8e3; border-color: var(--sbc-accent); }
.sbc-bar {
  display: flex;
  align-items: center;
  gap: 2px;
}
.sbc-spacer { flex: 1 1 auto; }
.sbc-label {
  font: 400 17px/1.15 var(--sbc-hand);
  color: var(--sbc-ink);
  overflow-wrap: anywhere;
}
.sbc-footnote {
  font-size: 11.5px;
  color: var(--sbc-soft);
  overflow-wrap: anywhere;
}

/* ---- the chips (the run card's look) ---- */
.sbc-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.sbc-chip {
  padding: 1px 7px;
  border-radius: 9px;
  background: var(--sbc-wash);
  box-shadow: 0 0 0 1px rgba(52, 44, 34, 0.16);
  font-size: 11px;
  line-height: 1.4;
  white-space: nowrap;
}

/* ---- a view drawn in a box ---- */
.sbc-view {
  position: relative;
  overflow: hidden;
  border-radius: 4px;
  background: var(--sbc-wash);
  box-shadow: inset 0 0 0 1px rgba(52, 44, 34, 0.08);
}
.sbc-view > svg:not(.sbc-icon) { display: block; }
.sbc-view-layer { position: absolute; inset: 0; }

/* ---- the claim card (SB-D8) ---- */
.sbc-claim {
  width: 320px;
  max-width: 100%;
  padding: 12px 14px 8px 16px;
  border-left: 4px solid var(--sbc-think);
}
.sbc-claim[data-state="claim"] { border-left-color: var(--sbc-claim); }
.sbc-claim-head {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 4px;
}
.sbc-state {
  font: 600 10.5px/1 system-ui, sans-serif;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--sbc-think);
}
.sbc-claim[data-state="claim"] .sbc-state { color: var(--sbc-claim); }
.sbc-where { margin-left: auto; font-size: 11px; color: var(--sbc-quiet); text-align: right; }
.sbc-claim-text {
  margin: 0 0 6px;
  font: 400 21px/1.25 var(--sbc-hand);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.sbc-expand svg { transition: transform 150ms ease; }
.sbc-expand[aria-expanded="true"] svg { transform: rotate(90deg); }
.sbc-claim-runs {
  display: grid;
  gap: 2px;
  margin: 2px 0 4px;
  padding: 6px 0 0;
  border-top: 1px dashed var(--sbc-edge);
  list-style: none;
}
.sbc-check {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 3px 4px;
  border-radius: 5px;
  cursor: pointer;
}
.sbc-check:hover { background: var(--sbc-wash); }
.sbc-check input { margin: 0; accent-color: var(--sbc-accent); width: 15px; height: 15px; }
.sbc-check-label { font: 400 16px/1.2 var(--sbc-hand); }
.sbc-none { margin: 4px 0; font-size: 12px; font-style: italic; color: var(--sbc-quiet); }

/* ---- the run card (SB-D9) ---- */
.sbc-run {
  width: 360px;
  max-width: 100%;
  padding: 10px 10px 6px;
  display: grid;
  gap: 8px;
}
.sbc-run-head { padding: 0 2px; }
.sbc-split {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 6px;
}
.sbc-split[data-split="one"] { grid-template-columns: minmax(0, 1fr); }
.sbc-split > .sbc-view { aspect-ratio: 4 / 3; }

/* ---- the artifact view card (SB-D10) ---- */
.sbc-art {
  width: 300px;
  max-width: 100%;
  perspective: 1400px;
  background: transparent;
  border: 0;
  box-shadow: none;
}
.sbc-art[data-dual="true"] { width: 520px; }
.sbc-flipper {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  transform-style: preserve-3d;
  transition: transform 480ms cubic-bezier(0.3, 0.7, 0.3, 1);
}
.sbc-art[data-flipped="true"] .sbc-flipper { transform: rotateY(180deg); }
.sbc-face {
  grid-area: 1 / 1;
  display: grid;
  grid-template-rows: auto 1fr auto;
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
  padding: 8px 8px 4px;
  background: #fff;
  border: 1px solid var(--sbc-edge);
  border-radius: 8px;
  box-shadow: 0 1px 2px rgba(52, 44, 34, 0.06), 0 8px 22px rgba(52, 44, 34, 0.1);
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}
.sbc-back { transform: rotateY(180deg); padding: 14px 16px 4px; align-content: start; }
.sbc-slots {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
}
.sbc-art[data-dual="true"] .sbc-slots { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
/* Plan 028, unit SB2 (docs/completion/028-SB2.md, the a8p4 overflow): a slot's one column is the slot's own width
   (was an implicit auto column, which grew to the picker's widest option, so a long view label such as an Evolution
   Readiness chart title pushed the second slot past the card's edge); the picker (min-width 0) then shrinks inside it
   and its label is cut with an ellipsis. Layout only: no label changes. */
.sbc-slot { display: grid; grid-template-columns: minmax(0, 1fr); gap: 3px; min-width: 0; }
.sbc-slot-head { display: flex; align-items: center; gap: 2px; min-height: 28px; min-width: 0; }
.sbc-slot-head > .sbc-btn { flex: none; }
.sbc-select {
  min-width: 0;
  flex: 1 1 auto;
  max-width: 100%;
  height: 26px;
  padding: 0 22px 0 6px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='M2 4l3 3 3-3' fill='none' stroke='%239a8f82' stroke-width='1.4' stroke-linecap='round'/%3E%3C/svg%3E") right 6px center / 10px no-repeat;
  font: 400 16px/1 var(--sbc-hand);
  color: var(--sbc-ink);
  appearance: none;
  -webkit-appearance: none;
  cursor: pointer;
  text-overflow: ellipsis;
}
.sbc-select:hover, .sbc-select:focus-visible { border-color: var(--sbc-edge); background-color: var(--sbc-wash); }
.sbc-slot-view { aspect-ratio: 4 / 3; }
.sbc-slot-view[data-annotating="true"] { overflow: visible; box-shadow: 0 0 0 2px var(--sbc-accent); }
.sbc-foot { border-top: 1px solid #f0e9dc; padding-top: 3px; }
.sbc-foot .sbc-footnote {
  min-width: 0;
  padding: 0 4px;
  text-align: right;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sbc-art[data-annotating="true"] .sbc-inert { opacity: 0.35; }
.sbc-moment {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 4px;
}
.sbc-range {
  flex: 1 1 auto;
  min-width: 60px;
  height: 20px;
  margin: 0;
  background: transparent;
  appearance: none;
  -webkit-appearance: none;
  cursor: pointer;
}
.sbc-range::-webkit-slider-runnable-track { height: 3px; border-radius: 2px; background: #e6dccb; }
.sbc-range::-moz-range-track { height: 3px; border-radius: 2px; background: #e6dccb; }
.sbc-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 14px;
  height: 14px;
  margin-top: -5.5px;
  border-radius: 50%;
  background: #fff;
  border: 2px solid var(--sbc-accent);
  box-shadow: 0 1px 2px rgba(52, 44, 34, 0.2);
}
.sbc-range::-moz-range-thumb { width: 10px; height: 10px; border-radius: 50%; background: #fff; border: 2px solid var(--sbc-accent); }
.sbc-range:focus-visible { outline: 2px solid var(--sbc-accent); outline-offset: 2px; border-radius: 4px; }
.sbc-moment[data-whole="true"] .sbc-range::-webkit-slider-thumb { border-color: var(--sbc-quiet); }
.sbc-moment[data-whole="true"] .sbc-range::-moz-range-thumb { border-color: var(--sbc-quiet); }
.sbc-moment[data-whole="true"] .sbc-moment-label { color: var(--sbc-soft); }
.sbc-moment-label {
  flex: none;
  min-width: 64px;
  text-align: right;
  white-space: nowrap;
  font: 400 17px/1 var(--sbc-hand);
  font-variant-numeric: tabular-nums;
}
.sbc-back-moment { margin: 2px 0 0; font: 400 17px/1.2 var(--sbc-hand); color: var(--sbc-accent); }
.sbc-stats {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 4px 14px;
  margin: 6px 0 4px;
  font: 400 18px/1.2 var(--sbc-hand);
}
.sbc-stats dt { color: var(--sbc-soft); }
.sbc-stats dd { margin: 0; }
.sbc-back-title { font: 400 22px/1.15 var(--sbc-hand); margin: 0; }
@media (prefers-reduced-motion: reduce) {
  .sbc-flipper, .sbc-art[data-flipped="true"] .sbc-flipper { transform: none; transition: none; }
  .sbc-face { transition: opacity 200ms ease; }
  .sbc-back { transform: none; opacity: 0; visibility: hidden; }
  .sbc-art[data-flipped="true"] .sbc-front { opacity: 0; visibility: hidden; }
  .sbc-art[data-flipped="true"] .sbc-back { opacity: 1; visibility: visible; }
}

/* ---- a source that is gone ---- */
.sbc-gone {
  width: 240px;
  padding: 16px;
  border-style: dashed;
  box-shadow: none;
  background: rgba(255, 255, 255, 0.7);
  color: var(--sbc-quiet);
  font-style: italic;
  font-size: 12.5px;
}

/* ---- drawer tiles ---- */
.sbc-tile {
  width: 150px;
  height: 92px;
  padding: 6px 7px;
  overflow: hidden;
  display: grid;
  grid-template-rows: 1fr auto;
  gap: 3px;
  border-radius: 6px;
  box-shadow: 0 1px 2px rgba(52, 44, 34, 0.07), 0 3px 8px rgba(52, 44, 34, 0.07);
}
.sbc-tile .sbc-view { min-height: 0; }
/* Round 5, SB-replay-other (unit SB-G): the note and the link to the run's page. */
.sbc-elsewhere { margin: 2px 4px 0; font-size: 12px; line-height: 1.35; color: var(--sbc-soft); }
.sbc-link {
  font: inherit;
  padding: 0;
  border: none;
  background: none;
  color: #3f6f9f;
  text-decoration: underline;
  text-underline-offset: 2px;
  cursor: pointer;
}
.sbc-link:hover, .sbc-link:focus-visible { color: #2c5580; }
.sbc-link[data-wording="draft"] { color: #8a5a00; }
/* Round 6, SB-link-quiet (unit SB-H): quiet while the page change is not allowed. */
.sbc-link[aria-disabled="true"], .sbc-link[aria-disabled="true"]:hover { color: var(--sbc-soft); opacity: 0.55; cursor: not-allowed; text-decoration: none; }
/* Round 5, SB-tile (unit SB-G): the graph and the map side by side. */
.sbc-tile-run[data-split="two"] { width: 232px; }
.sbc-tile-split { display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px; min-height: 0; }
.sbc-tile-run[data-split="two"] .sbc-tile-split { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
.sbc-tile-split > .sbc-view { position: relative; overflow: hidden; border-radius: 3px; }
.sbc-tile-label {
  font: 400 13px/1.1 var(--sbc-hand);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sbc-tile-claim { grid-template-rows: auto 1fr; border-left: 3px solid var(--sbc-think); }
.sbc-tile-claim[data-state="claim"] { border-left-color: var(--sbc-claim); }
.sbc-tile-claim .sbc-state { font-size: 9.5px; }
.sbc-tile-text {
  margin: 0;
  font: 400 15px/1.2 var(--sbc-hand);
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  align-self: start;
  max-height: 2.4em;
  overflow: hidden;
  overflow-wrap: anywhere;
}
.sbc-tile-gone { color: var(--sbc-quiet); font-style: italic; font-size: 11.5px; border-style: dashed; box-shadow: none; }
`;
