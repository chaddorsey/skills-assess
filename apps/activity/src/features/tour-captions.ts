// Plan 020, unit FR2 (docs/completion/020-FR2.md): captions on page-tour steps. The owner's G-2 B in plan 020's round 3
// ("As captions on tour steps (reverses the wordless-tour rulings; only 4 pages)"), which knowingly reverses plan 009
// amendment 12 and plan 019 OD11 for approved `W-FR-*` caption rows only, never free text. The F1 sheet,
// docs/pedagogy/review/framing-flood-2026-12-09.md section 11 item 5, is the design.
//
// What it is. While a page tour plays (features/tour.ts, `tour=1` only), at the step that rings a control, a small box
// of words beside that control: the page's affordance line ("Drag the time slider to any moment of the flood.", plan 031 I3-T3). The words are
// an approved wording row's, from the page's caption table (the curriculum's context member, `framing.tourCaptions`;
// flood: curricula/geo-flood-678/context.ts). Like a gloss (features/glosses.ts) it is not Hazbot speaking: it
// dispatches nothing, writes nothing into the record, presses nothing, and has `pointer-events: none`.
//
// How. The tour's script text gets one `caption activity <anchor> <row>` line right after the FIRST `pulse <anchor>` of
// the tour (the step that rings the control), for each caption of its page whose row is APPROVED (a draft row, even with
// drafts=1, is left out: the brief admits approved rows only). This happens only on the page side with tour=1
// (features/tour-mount.ts), so the simulation's scripts (`sims/flooding-model/scripts.ts`, also playable with
// `script=tour-<page>`) are byte-identical. The tour admits a `caption` only when its row is one of those rows
// (`wordlessOnly`), and draws it itself instead of dispatching it (`TourOptions.captions`); the dispatcher would refuse
// one (realisers/index.ts).
//
// How long. A caption shows from its step until the next caption, or the tour's end (finished, stopped by the
// student's act, the page left), whichever comes first. One at a time.
//
// Plan 024, round 4, FR-a4p7 (unit AP4; docs/completion/024-AP4.md): a page's table may give one anchor two rows (a4p5's
// Levees step: W-FR-a4p5-aff-1, then W-FR-a4p7-aff-1). Both lines go after that first `pulse`, in table order, and a
// caption for the anchor already captioned adds its words to the box showing (a second paragraph) instead of replacing
// it: one box, two approved rows, read together for the step. Was: one caption per anchor (the first in the table), and
// every show replaced the box.
//
// Where. Beside its anchor and never over any anchor, placed exactly as a gloss is (`placeGloss`, `simBands`); it
// follows its anchor (polled as the gloss is) and ends when its anchor is gone; with no free place it is not shown
// (logged).
//
// Without tour=1 nothing here is created (features/tour-mount.ts returns before calling it).
//
// Plan 031, unit Q (docs/completion/031-Q.md; features/tour-words.ts): the same box also draws a control's
// FIRST-ENCOUNTER words at a ringed control with no caption row on its page (`opts.words`: its approved first-use gloss
// lines, or a proposed draft under drafts=1, marked "[draft]"), one paragraph per line; a page anchor (flood's open page)
// is found through `opts.ringRect` and placed in the viewport; `show` returns whether the words were placed (the tour
// then records them, `tour-words`). The caption rows above are unchanged.
import type { AnchorLookup, CurriculumContext, Rect, ScaffoldWordRow, SimScripts } from "@hazbot/contracts";
import type { FeatureContext } from "../main";
import { GLOSS_CLEARANCE_PX, placeGloss, simBands } from "./glosses";
import { RING_POLL_MS } from "./ring";

// ---- Pure: the rows, the scripts ----------------------------------------------------------------------------------

// The page's caption rows that may be shown in its tour: those of its table whose row is approved, in table order.
export function approvedCaptions(member: Pick<CurriculumContext, "framing" | "wording">, page: string): readonly { readonly anchor: string; readonly row: string; readonly text: string }[] {
  const table = member.framing?.tourCaptions[page] ?? [];
  const out: { anchor: string; row: string; text: string }[] = [];
  for (const c of table) {
    const r = member.wording.find((w) => w.id === c.row);
    if (r === undefined) throw new Error(`tour captions: no wording row ${c.row} (page ${page})`);
    if (r.status === "approved" && typeof r.text === "string") out.push({ anchor: c.anchor, row: c.row, text: r.text });
  }
  return out;
}

// The tour text with each caption's line after the first line that rings its anchor (`pulse <anchor>`). A caption
// whose anchor no step rings is not placed (it is not shown). Lines are matched trimmed; the text is otherwise unchanged.
export function withCaptions(text: string, captions: readonly { readonly anchor: string; readonly row: string }[]): string {
  const lines = text.split("\n");
  const placed = new Set<string>();
  const out: string[] = [];
  for (const l of lines) {
    out.push(l);
    const m = /^pulse\s+(\S+)$/.exec(l.trim());
    if (m === null || placed.has(m[1]!)) continue;
    // Plan 024, round 4, FR-a4p7 (unit AP4; was the first caption of the anchor only): every caption of the anchor.
    const cs = captions.filter((x) => x.anchor === m[1]);
    if (cs.length === 0) continue;
    placed.add(m[1]!);
    for (const c of cs) out.push(`caption activity ${c.anchor} ${c.row}`);
  }
  return out.join("\n");
}

// The captions whose anchor the tour rings (and so are shown), and those it does not (never shown).
export function captionPlacement(text: string, captions: readonly { readonly anchor: string; readonly row: string }[]): { readonly placed: readonly string[]; readonly notRung: readonly string[] } {
  const rung = new Set(text.split("\n").flatMap((l) => /^pulse\s+(\S+)$/.exec(l.trim())?.[1] ?? []));
  return { placed: captions.filter((c) => rung.has(c.anchor)).map((c) => c.row), notRung: captions.filter((c) => !rung.has(c.anchor)).map((c) => c.row) };
}

// The page tours with their captions (only the `tour-<page>` scripts of pages with approved captions change), and, per
// page, the rows a tour may caption with.
export function captionedTours(scripts: SimScripts, member: Pick<CurriculumContext, "framing" | "wording"> | null): { readonly scripts: SimScripts; readonly rows: (page: string) => ReadonlySet<string> } {
  if (member?.framing === undefined) return { scripts, rows: () => new Set() };
  const out: Record<string, string> = { ...scripts };
  const rowsByPage = new Map<string, ReadonlySet<string>>();
  for (const page of Object.keys(member.framing.tourCaptions)) {
    const name = `tour-${page}`;
    const text = Object.hasOwn(scripts, name) ? scripts[name] : undefined;
    const caps = approvedCaptions(member, page);
    if (text === undefined || caps.length === 0) continue;
    out[name] = withCaptions(text, caps);
    rowsByPage.set(page, new Set(caps.map((c) => c.row)));
  }
  return { scripts: out, rows: (page) => rowsByPage.get(page) ?? new Set() };
}

// ---- The page: the box -------------------------------------------------------------------------------------------

export type CaptionLogLine =
  | { readonly row: string; readonly anchor: string; readonly shown: true; readonly rect: Rect }
  | { readonly row: string; readonly anchor: string; readonly shown: false; readonly why: string }
  | { readonly row: string; readonly ended: string };

export interface CaptionBox {
  // Plan 031, unit Q: true when the row's words are now showing (placed), false when not (logged). Was: void.
  show(anchor: string, row: string): boolean;
  clear(why: string): void;
  // Plan 024, round 4, FR-a4p7 (unit AP4): `rows`, every row the box shows (`row` is its first). Was without `rows`.
  showing(): { readonly row: string; readonly rows: readonly string[]; readonly anchor: string; readonly rect: Rect } | null;
  log(): CaptionLogLine[];
}

export interface CaptionBoxOptions {
  readonly pollMs?: number;
  readonly host?: HTMLElement;
  // Plan 031, unit T (T1): more rectangles the box is never placed over (the tour's gloss box, features/tour-glosses.ts).
  // Absent: none, as before.
  readonly avoid?: () => readonly Rect[];
  // Plan 031, unit T (T3): rectangles kept clear only when the box is PLACED (shown), not when it follows its anchor
  // (Hazbot's box at the stop: he stands first, the box goes beside him; when he floats on, the box stays put).
  readonly placeAvoid?: () => readonly Rect[];
  // Plan 031, unit Q (Q2(b), (c); features/tour-words.ts): the words of a row that is not one of `rows` (a control's
  // first-encounter words: its approved first-use gloss lines, or a proposed draft under drafts=1, each line marked as a
  // draft gloss line is). Null: no such words (the row is refused as before). Absent: none, as before.
  readonly words?: (anchor: string, row: string) => readonly { readonly row: string; readonly text: string; readonly draft: boolean }[] | null;
  // Plan 031, unit Q: where an anchor the simulation's bridge does not know is (a page anchor of flood's open page:
  // page:question, page:notebook, model-tab:lab:*), as features/tour-glosses.ts finds it (unit G); such a box is placed
  // in the page's viewport. Absent: the bridge only, as before.
  readonly ringRect?: (anchor: string) => AnchorLookup | null;
}

// The box that draws a caption row's words beside its anchor (the realiser). `rows` gives the words (approved rows only).
export function createCaptionBox(
  ctx: Pick<FeatureContext, "sim" | "frame">,
  bridge: { readonly anchorRect: (anchor: string) => AnchorLookup },
  rows: readonly ScaffoldWordRow[],
  opts: CaptionBoxOptions = {},
): CaptionBox {
  const log: CaptionLogLine[] = [];
  const anchors = Object.keys(ctx.sim.vocabulary.anchors);
  const barIds = new Set(ctx.sim.layout.barControls);
  const panelId = ctx.sim.layout.panel?.panelAnchor ?? null;
  const frameBox = (): Rect => {
    const r = ctx.frame.getBoundingClientRect();
    return { x: r.left, y: r.top, width: r.width, height: r.height };
  };
  const obstacles = (placing = false): Rect[] => {
    const found = anchors.flatMap((id) => {
      const a = bridge.anchorRect(id);
      return a.found && a.rect.width > 0 && a.rect.height > 0 ? [{ id, rect: a.rect }] : [];
    });
    const bands = simBands(frameBox(), found.filter((f) => barIds.has(f.id)).map((f) => f.rect), found.find((f) => f.id === panelId)?.rect ?? null);
    return [...found.map((f) => f.rect), ...bands, ...(opts.avoid?.() ?? []), ...(placing ? (opts.placeAvoid?.() ?? []) : [])];
  };
  const overlaps = (a: Rect, b: Rect): boolean => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  const grow = (r: Rect, d: number): Rect => ({ x: r.x - d, y: r.y - d, width: r.width + 2 * d, height: r.height + 2 * d });
  // Plan 031, unit Q: a page anchor (not the simulation's) through `ringRect`, placed in the viewport (unit G's rule,
  // features/tour-glosses.ts). The simulation's own anchors exactly as before.
  const simAnchors = new Set(anchors);
  const lookup = (anchor: string): AnchorLookup => {
    const a = bridge.anchorRect(anchor);
    if (a.found || simAnchors.has(anchor) || opts.ringRect === undefined) return a;
    return opts.ringRect(anchor) ?? a;
  };
  const viewport = (): Rect => ({ x: 0, y: 0, width: window.innerWidth, height: window.innerHeight });
  const boundsFor = (anchor: string): Rect => (simAnchors.has(anchor) || opts.ringRect === undefined ? frameBox() : viewport());

  let showing: { row: string; rows: string[]; anchor: string; element: HTMLElement; rect: Rect; anchorRect: Rect; timer: number } | null = null;
  const clear = (why: string): void => {
    if (showing === null) return;
    window.clearInterval(showing.timer);
    showing.element.remove();
    // Plan 024, round 4, FR-a4p7 (unit AP4; was one line for showing.row): one ended line per row shown, in order.
    for (const row of showing.rows) log.push({ row, ended: why });
    showing = null;
  };
  const show = (anchor: string, row: string): boolean => {
    const r = rows.find((w) => w.id === row);
    // Plan 024, round 4, FR-a4p7 (unit AP4): a second row for the anchor already captioned (the same step) is added to
    // the box showing, re-placed for its new size; with no free place for the larger box, the added line is taken back
    // and not shown (logged), and the first stays as it was.
    if (showing !== null && showing.anchor === anchor && r !== undefined && r.status === "approved" && typeof r.text === "string") {
      const s = showing;
      const p = document.createElement("p");
      Object.assign(p.style, { margin: "4px 0 0 0" });
      p.textContent = r.text;
      p.dataset.row = row;
      s.element.appendChild(p);
      const box = s.element.getBoundingClientRect();
      const at = placeGloss(s.anchorRect, { width: box.width, height: box.height }, obstacles(true), boundsFor(anchor));
      if (at === null) {
        p.remove();
        log.push({ row, anchor, shown: false, why: `no free place beside ${anchor} for a second line` });
        return false;
      }
      Object.assign(s.element.style, { left: `${at.x}px`, top: `${at.y}px` });
      s.rect = at;
      s.rows.push(row);
      s.element.dataset.rows = s.rows.join(" ");
      log.push({ row, anchor, shown: true, rect: at });
      return true;
    }
    clear("the next caption");
    // Plan 031, unit Q: a row that is not a caption row: the control's first-encounter words, when `words` gives them
    // (approved gloss lines, or a draft under drafts=1, marked). Was: refused below.
    const extra = r === undefined ? (opts.words?.(anchor, row) ?? null) : null;
    // Approved rows only (never a draft, never free text): the tour admits no other, so this is a guard.
    const lines = extra !== null && extra.length > 0 ? extra : r !== undefined && r.status === "approved" && typeof r.text === "string" ? [{ row, text: r.text, draft: false }] : null;
    if (lines === null) {
      log.push({ row, anchor, shown: false, why: "the row is not an approved row" });
      return false;
    }
    const target = lookup(anchor);
    if (!target.found) {
      log.push({ row, anchor, shown: false, why: `anchor ${anchor} is not on screen` });
      return false;
    }
    const element = document.createElement("div");
    element.className = "tour-caption";
    element.setAttribute("data-testid", "tour-caption");
    element.dataset.row = row;
    element.dataset.anchor = anchor;
    element.setAttribute("role", "note");
    Object.assign(element.style, {
      position: "fixed",
      zIndex: "15",
      pointerEvents: "none",
      maxWidth: "260px",
      boxSizing: "border-box",
      padding: "6px 8px",
      background: "#fffbea",
      color: "#222",
      border: "1px solid #c9a227",
      borderRadius: "6px",
      boxShadow: "0 1px 4px rgba(0,0,0,0.25)",
      font: "13px/1.35 system-ui, sans-serif",
      left: "0px",
      top: "0px",
      visibility: "hidden",
    });
    // Plan 031, unit Q: one paragraph per line (a gloss may give several: flood's gauge, the levee); a draft line ends
    // " [draft]" with data-wording="draft", as features/glosses.ts marks one. A caption row is one line, as before.
    lines.forEach((l, i) => {
      const p = document.createElement("p");
      p.style.margin = i === 0 ? "0" : "4px 0 0 0";
      p.textContent = l.draft ? `${l.text} [draft]` : l.text;
      p.dataset.row = l.row; // Plan 024, round 4, FR-a4p7 (unit AP4): each line names its row
      if (l.draft) p.dataset.wording = "draft";
      element.appendChild(p);
    });
    element.dataset.rows = row; // Plan 024, round 4, FR-a4p7 (unit AP4): every row the box shows, in order
    (opts.host ?? document.body).appendChild(element);
    const box = element.getBoundingClientRect();
    const at = placeGloss(target.rect, { width: box.width, height: box.height }, obstacles(true), boundsFor(anchor));
    if (at === null) {
      element.remove();
      log.push({ row, anchor, shown: false, why: `no free place beside ${anchor}` });
      return false;
    }
    Object.assign(element.style, { left: `${at.x}px`, top: `${at.y}px`, visibility: "visible" });
    const s = { row, rows: [row], anchor, element, rect: at, anchorRect: target.rect, timer: 0 };
    showing = s;
    log.push({ row, anchor, shown: true, rect: at });
    s.timer = window.setInterval(() => {
      if (showing !== s) return;
      const now = lookup(anchor);
      if (!now.found || now.rect.width === 0) return clear(`anchor ${anchor} is gone`);
      const obs = obstacles();
      const moved = Math.abs(now.rect.x - s.anchorRect.x) > 1 || Math.abs(now.rect.y - s.anchorRect.y) > 1;
      const hit = obs.some((o) => overlaps(s.rect, grow(o, GLOSS_CLEARANCE_PX)));
      if (!moved && !hit) return;
      const again = placeGloss(now.rect, { width: s.rect.width, height: s.rect.height }, obs, boundsFor(anchor));
      if (again === null) return clear(`no free place beside ${anchor}`);
      s.rect = again;
      s.anchorRect = now.rect;
      Object.assign(s.element.style, { left: `${again.x}px`, top: `${again.y}px` });
    }, opts.pollMs ?? RING_POLL_MS);
    return true;
  };
  return {
    show,
    clear,
    showing: () => (showing === null ? null : { row: showing.row, rows: [...showing.rows], anchor: showing.anchor, rect: { ...showing.rect } }),
    log: () => JSON.parse(JSON.stringify(log)) as CaptionLogLine[],
  };
}
