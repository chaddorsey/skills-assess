// The family on the surface (task D1, plan
// docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md, "Family-ready
// pass"). Loaded on demand, only when the URL carries `family=` (see main.ts);
// without the switch none of this exists and the surface is unchanged.
//
// Owner decisions this follows:
// - FR-9: the family may take centre stage over the simulation, more than
//   three at a time. Slots are spread across the middle of the simulation's
//   frame, not beside it (at 1280 x 800 there is no room beside it, D4).
// - FR-9a: the simulation stays live and keeps running. The family is drawn on
//   Hazbot's stage canvas, which takes no pointer events, so nothing blocks
//   the simulation's controls; collisions are logged (docs/completion/FR-D4.md).
// - FR-11: only chick, crocodile and rabbit are built. A layout with more
//   slots repeats ids as stand-ins, e.g. `family=chick,crocodile,rabbit,chick,rabbit`.
//
// `family=1` means the three built characters.
import { FamilyCharacter, SIGN_DEFAULTS, posedVertices, setUpTable, type FamilyAssetUrls, type Hand, type TableSetup } from "@hazbot/stage";
import { NOTEBOOK_WORDS, type ActionRequest, type IdeaId, type TableEntrance, type Point, type SiblingId, type Sign, type SignLayout } from "@hazbot/contracts";
import type { FamilyOps, SignOrigin, SignPick } from "../actions/dispatcher";
import { approvedSignWords } from "../actions/sign-words";
import type { FeatureContext } from "../main";
import type { Hazbot } from "./hazbot";
import type { Surface } from "../surface";
import { clampSeconds, planSquabble, seeded, talkersAt, type SquabblePlan } from "./squabble";
import { sharedSignPx, staggerTextOptions } from "./sign-length";
import skeleton from "../../../../assets/family/skeleton.json?url";
import chickManifest from "../../../../assets/family/chick/manifest.json?url";
import chickGlb from "../../../../assets/family/chick/chick.glb?url";
import chickClips from "../../../../assets/family/chick/clips.json?url";
import crocodileManifest from "../../../../assets/family/crocodile/manifest.json?url";
import crocodileGlb from "../../../../assets/family/crocodile/crocodile.glb?url";
import crocodileClips from "../../../../assets/family/crocodile/clips.json?url";
import rabbitManifest from "../../../../assets/family/rabbit/manifest.json?url";
import rabbitGlb from "../../../../assets/family/rabbit/rabbit.glb?url";
import rabbitClips from "../../../../assets/family/rabbit/clips.json?url";

// SIBLINGS and SIGN_LAYOUTS live in `@hazbot/contracts` (plan 008, unit A1:
// the action vocabulary names them); re-exported here so importers compile
// unchanged.
export { SIBLINGS, SIGN_LAYOUTS } from "@hazbot/contracts";
export type { SiblingId, SignLayout } from "@hazbot/contracts";

const ASSETS: Record<SiblingId, FamilyAssetUrls> = {
  chick: { manifest: chickManifest, glb: chickGlb, clips: chickClips, skeleton },
  crocodile: { manifest: crocodileManifest, glb: crocodileGlb, clips: crocodileClips, skeleton },
  rabbit: { manifest: rabbitManifest, glb: rabbitGlb, clips: rabbitClips, skeleton },
};

// `parseFamily` lives in ./family-port.ts (plan 008, unit A2: the page knows
// its siblings from the URL before this module loads); re-exported here.
import { parseFamily } from "./family-port";
export { parseFamily };

/**
 * Foot points of `n` slots, centre stage over the simulation frame (FR-9):
 * spread evenly across its middle, at most `maxGap` px apart, feet on one
 * ground line `ground` of the way down the frame.
 */
export function slotsOver(sim: { x: number; y: number; width: number; height: number }, n: number, { span = 0.8, maxGap = 240, ground = 0.82 } = {}): Point[] {
  const gap = n > 1 ? Math.min(maxGap, (sim.width * span) / (n - 1)) : 0;
  const cx = sim.x + sim.width / 2;
  const y = sim.y + sim.height * ground;
  return Array.from({ length: n }, (_, i) => ({ x: cx + (i - (n - 1) / 2) * gap, y }));
}

// Plan 030 EA (the owner's round-5 R5-covered = fix, "Yes: place the signs clear of the model's controls";
// docs/pedagogy/review/answers-2026-12-11-intro-round-5/responses.json): the slots spread between two fractions of the
// simulation's width (`left`, `right`), on the same ground line as slotsOver. Used for the intro triad on a simulation
// whose layout names `introFamilySlots` (Evolution Readiness: its toolbar sits at the model frame's lower left).
export function slotsBetween(sim: { x: number; y: number; width: number; height: number }, n: number, left: number, right: number, { ground = 0.82 } = {}): Point[] {
  const x0 = sim.x + sim.width * left;
  const x1 = sim.x + sim.width * right;
  const y = sim.y + sim.height * ground;
  if (n <= 1) return [{ x: (x0 + x1) / 2, y }];
  return Array.from({ length: n }, (_, i) => ({ x: x0 + ((x1 - x0) * i) / (n - 1), y }));
}

// Plan 031 unit N (N8): where the floating note "Whom do you agree or disagree with? Pick a sign." stands: its anchor (the
// centre of its bottom edge; the note is drawn above it) over the middle of the boards shown, 14 px above the highest,
// kept on screen; null (no note) unless two or more signs are up and nothing is picked yet. Pure.
export function pickNotePlace(
  rects: readonly ({ x: number; y: number; w: number; h: number } | null)[],
  texts: readonly (string | null | undefined)[],
  picked: number | null,
  view: { readonly width: number; readonly noteWidth: number; readonly noteHeight: number },
): { x: number; y: number } | null {
  const up = rects.filter((r, k): r is { x: number; y: number; w: number; h: number } => r !== null && texts[k] != null);
  if (up.length < 2 || picked !== null) return null;
  const left = Math.min(...up.map((r) => r.x));
  const right = Math.max(...up.map((r) => r.x + r.w));
  const top = Math.min(...up.map((r) => r.y));
  const half = Math.min(180, view.noteWidth / 2);
  return { x: Math.max(half + 8, Math.min(view.width - half - 8, (left + right) / 2)), y: Math.max(8 + view.noteHeight, top - 14) };
}

// Plan 008, unit A2: the family also offers the operations the dispatcher's
// family realisers call (FamilyOps, realisers/types.ts), and unit A3 the
// picks. None of them changes what the debug handle's calls do.
export interface Family extends FamilyOps {
  readonly ids: readonly SiblingId[];
  readonly members: readonly FamilyCharacter[];
  slots(): Point[];
  /** FR-16: enter without signs, look, huddle, squabble silently, emerge, show the signs. */
  deliberate(texts: (string | null)[], opts?: DeliberateOptions): Promise<DeliberateReport>;
  /**
   * Plan 008, unit A3: called with every pick of a sign, after the
   * `family:signpicked` window event, in pick order (the page records each as
   * a `sign-pick` entry; unit A5's page predicate `family.signPicked` can
   * subscribe here). Returns the unsubscribe.
   */
  onPick(listener: (pick: SignPick) => void): () => void;
  /**
   * Plan 008, unit A4 (amendment 13): each sibling's body box on screen
   * (viewport px, the posed body without its sign), null while off stage.
   * Hazbot's standing spot keeps clear of these (features/stand-aside.ts).
   */
  bodies(): ({ x: number; y: number; width: number; height: number } | null)[];
  /**
   * Plan 008 amendment 18: each sibling's sign board on screen (viewport px),
   * null while off stage or with no board out (stowed). Hazbot's standing spot
   * keeps clear of these too (features/stand-aside.ts).
   */
  boards(): ({ x: number; y: number; width: number; height: number } | null)[];
  /**
   * Plan 024, unit CM2 (the owner's round-4 answer CM-reload: "Brings the table and chat back"): a "Change my mind"
   * session's table brought back after a reload, WITHOUT the page's gate, so nothing is recorded (the session's
   * `changeMyMind` is already in the record; `origin` carries its seq). A sibling off the stage is put at the table's
   * place at once (no walk: its entrance with no clip, FamilyCharacter.enter's "placed at once"), then the table is set
   * up there in the routine's in-place form (plan 021, Amendment 1: `inPlace`, 4.0 s). Not a dispatcher operation: no
   * script, rule or model can call it through an action.
   */
  restoreTable(sign: Sign, origin: SignOrigin): { readonly done: Promise<boolean>; cancel(): void };
}

export interface DeliberateOptions {
  /** Length of the squabble, clamped to 3-5 s (default 4). */
  seconds?: number;
  /** Seed for the turn-taking plan (default: random). */
  seed?: number;
  /** Sign layout once they emerge (default "stagger", owner decision FR-12). */
  layout?: SignLayout;
}
export type DeliberatePhase = "idle" | "enter" | "look" | "huddle" | "squabble" | "emerge" | "signs" | "done" | "cancelled";
export interface DeliberateReport {
  completed: boolean;
  /** Seconds from the call at which each phase began. */
  phases: { phase: DeliberatePhase; t: number }[];
  plan: SquabblePlan | null;
  layouts: LayoutReport[];
}

type Rect = { x: number; y: number; w: number; h: number };
type LayoutReport = { cols: number; rows: number; px: number; overflow: boolean } | null;

// Plan 021, unit T2: the page's single gate, for the debug handle's `changeMyMind` (main.ts passes
// `actions.dispatcher.dispatch`). Absent, the handle's `changeMyMind` reports that it cannot dispatch.
export type FamilyGate = (request: ActionRequest) => { readonly accepted: Promise<unknown>; readonly completed: Promise<unknown> };

// Plan 030 EA (R5-covered = fix): `place`, where the slots spread (slotsBetween) on this page; null or absent: slotsOver,
// exactly as before. main.ts passes the layout's `introFamilySlots` only with intro on and on a page of the intro scope.
// Plan 030 ER2 (R5-covered = fix, the overlap EA saw and did not fix): `place.hand`, when given, the hand every sibling
// holds a stagger or focus sign in (instead of the outer hand), so all boards stand on the same side of their bodies and
// neighbours are a slot gap apart; the edge rule below still turns a board inward that would run off the screen.
export async function mountFamily(ctx: FeatureContext, hazbotReady: Promise<Hazbot>, value: string, gate?: FamilyGate, place?: { readonly left: number; readonly right: number; readonly hand?: Hand } | null): Promise<Family> {
  const ids = parseFamily(value);
  const hazbot = await hazbotReady;
  const surface: Surface = ctx.surface;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const members = await Promise.all(
    ids.map(async (id) => {
      const c = await FamilyCharacter.load(hazbot.stage, { urls: ASSETS[id], home: { x: -1000, y: -1000 } });
      c.sizeLike(hazbot.character);
      c.setReducedMotion(reduced);
      c.setBase("eager-idle", 0);
      return c;
    }),
  );
  // Plan 008 amendment 16: a simulation's layout may set the family's ground
  // line (`familyGround`, the fraction of the frame's height the feet stand
  // at; Connected Bio's clears its toolbar). Absent (wildfire, flood), the
  // default 0.82 of `slotsOver`, unchanged.
  const familyGround = (ctx.sim.layout as { readonly familyGround?: unknown }).familyGround;
  const slotOptions = typeof familyGround === "number" ? { ground: familyGround } : {};
  // Plan 024, unit CM1 (CM-D9): a simulation's layout may say where the "Change my mind" table stands (`familyTable`,
  // features/actions.ts SurfaceLayout). Absent: centred on the frame and kept inside it, as plan 021 built.
  const familyTable = (ctx.sim.layout as { readonly familyTable?: { readonly centre?: unknown; readonly right?: unknown } }).familyTable;
  const tablePlace = familyTable && typeof familyTable.centre === "number" && typeof familyTable.right === "number" ? { centre: familyTable.centre, right: familyTable.right } : null;
  const slots = () => (place ? slotsBetween(surface.rectOf("sim"), members.length, place.left, place.right, slotOptions) : slotsOver(surface.rectOf("sim"), members.length, slotOptions));
  // Plan 008, unit A4: a sibling's body is every mesh it loaded with, named by
  // material (taken now, before any sign exists, so a board and its pole are
  // never part of the body).
  const bodyMaterials = members.map((c) => {
    const names = new Set<string>();
    c.model.traverse((o) => {
      const m = (o as unknown as { isMesh?: boolean; material?: { name?: string } | { name?: string }[] }).material;
      if (!(o as unknown as { isMesh?: boolean }).isMesh || !m) return;
      for (const x of Array.isArray(m) ? m : [m]) if (x.name) names.add(x.name);
    });
    return [...names];
  });
  // Off-stage until entered: placed at their slots but hidden.
  slots().forEach((p, i) => {
    const c = members[i]!;
    c.setPosition(p.x, p.y);
    void c.leave({ instant: true });
  });

  const project = (pts: { x: number; y: number; z: number }[]): Rect => {
    const s = pts.map((v) => hazbot.stage.screenFromWorld(v as never));
    const xs = s.map((p) => p.x);
    const ys = s.map((p) => p.y);
    return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  };

  // ---------------------------------------------------------------- C2
  // Sign layouts for several long answers (task C2), prototypes for the owner
  // to judge with 3, 4 and 5 boards (FR-9, FR-11 stand-ins):
  // - "plain": every board as C1 lays it out (up to 9 x 4 cells), in the
  //   default hand. Boards overlap (FR-D4.md, 2026-11-30).
  // - "stagger": boards at most 1.8 slot gaps wide; every other sibling holds
  //   its board higher (the pole lengthened by the lower row's tallest board
  //   plus 12 px), so neighbours at the same height are two gaps apart; each
  //   holds its sign in the hand on the outer side.
  // - "focus": every board compact (at most one slot gap wide and two rows; a
  //   longer answer ends in an ellipsis); `address(i)` grows one to its full
  //   text, lifted above the others' row, and lowers the others.
  // Either way an edge sibling holds its board inward if the outer side would
  // run off the screen.
  let shown: { texts: (string | null)[]; layout: SignLayout; addressed: number | null; px?: number } | null = null;
  const gap = () => {
    const s = slots();
    return s.length > 1 ? s[1]!.x - s[0]!.x : surface.rectOf("sim").width * 0.4;
  };
  const outerHand = (i: number): Hand => {
    const s = slots();
    const cx = surface.rectOf("sim").x + surface.rectOf("sim").width / 2;
    return s[i]!.x > cx + 1 ? "L" : "R"; // a character faces the viewer: its right hand is on screen left
  };
  const cellPx = (c: FamilyCharacter) => SIGN_DEFAULTS.cellSize * c.screenUnitPixels;
  const signFor = (i: number, text: string, layout: SignLayout, addressed: boolean) => {
    const c = members[i]!;
    let hand: Hand = layout === "plain" && !addressed ? c.defaultHand : (place?.hand ?? outerHand(i));
    if (layout === "plain" && !addressed) {
      const r = c.produceSign({ text, hand });
      signLayouts[i] = r.layout ? { cols: r.layout.cols, rows: r.layout.rows, px: r.layout.px, overflow: r.layout.overflow } : null;
      return { done: r.done, layout: r.layout ?? null };
    }
    const g = gap();
    const px = cellPx(c);
    const maxCols = Math.max(1, Math.min(9, Math.floor(((layout === "stagger" ? 1.8 : 0.95) * g) / px)));
    const textOptions = layout === "stagger" ? staggerOptions(i) : compactOptions(i);
    let pole = {};
    if (layout === "stagger" && i % 2 === 1) {
      // the lower row's tallest board, from its text layout, plus 12 px
      const lowRows = Math.max(
        1,
        ...shown!.texts.map((t, k) => (k % 2 === 0 && t != null ? members[k]!.signTextLayout(t, staggerOptions(k)).rows * cellPx(members[k]!) : 0)),
      );
      pole = lengthened(c, lowRows + 12);
    }
    if (addressed) {
      // "focus": the grown board rises above the row of compact boards (the
      // tallest of the others, plus 12 px), so it is not hidden behind them
      const others = Math.max(
        1,
        ...shown!.texts.map((t, k) => (k !== i && t != null ? members[k]!.signTextLayout(t, compactOptions(k)).rows * cellPx(members[k]!) : 0)),
      );
      pole = lengthened(c, others + 12);
    }
    // an edge sibling holds its board inward when the outer side would run
    // off the screen (2026-11-30, 5-stagger.png: the right-hand board was cut)
    const w = c.signTextLayout(text, addressed ? {} : textOptions).cols * px;
    const x = slots()[i]!.x;
    const reach = w + 0.45 * c.pixelHeight; // board width plus the arm's reach beside the body
    if (hand === "R" && x - reach < 0) hand = "L";
    else if (hand === "L" && x + reach > window.innerWidth) hand = "R";
    const r = c.produceSign({ text, hand, textOptions: addressed ? undefined : textOptions, ...pole });
    signLayouts[i] = r.layout ? { cols: r.layout.cols, rows: r.layout.rows, px: r.layout.px, overflow: r.layout.overflow } : null;
    return { done: r.done, layout: r.layout ?? null };
  };
  // Owner, 2026-11-30: boards wrap their text and keep roughly a 3:2 landscape
  // shape (sign-text.ts `aspect`), and the signs shown together share one text
  // size (`px`): the largest size, 18 down to 14, at which every answer fits.
  // Both live in ./sign-length.ts (plan 008 amendment 17), so the length check
  // runs the page's own stagger rule.
  const staggerOptions = (k: number, px = shown?.px) => staggerTextOptions(gap(), cellPx(members[k]!), px);
  const sharedPx = (texts: (string | null)[]): number =>
    sharedSignPx((px) => !texts.every((t, k) => t == null || !members[k]!.signTextLayout(t, staggerOptions(k, px)).overflow));
  const compactOptions = (k: number) => ({ maxCols: Math.max(1, Math.min(9, Math.floor((0.95 * gap()) / cellPx(members[k]!)))), maxRows: 2 });
  /** Pole options that lift the board `px` screen pixels above where it would be. */
  const lengthened = (c: FamilyCharacter, px: number) => {
    const extra = px / c.screenUnitPixels; // GLB units of this character
    const below = SIGN_DEFAULTS.stance * SIGN_DEFAULTS.poleLength;
    const above = c.signClear?.pole_length ?? SIGN_DEFAULTS.poleLength - below;
    const poleLength = above + extra + below;
    return { poleLength, stance: below / poleLength };
  };
  const produceAll = async (jobs: ({ done: Promise<unknown>; layout: { cols: number; rows: number; px: number; overflow: boolean } | null } | null)[]): Promise<LayoutReport[]> => {
    await Promise.all(jobs.map((j) => j?.done));
    return jobs.map((j) => (j?.layout ? { cols: j.layout.cols, rows: j.layout.rows, px: j.layout.px, overflow: j.layout.overflow } : null));
  };
  const boardRects = () => members.map((c) => (c.sign && c.sign.state !== "stowed" ? project(c.sign.boardCorners()) : null));
  const bodies = () =>
    members.map((c, i) => {
      if (c.offstage) return null;
      const r = project(posedVertices(c.model, bodyMaterials[i]!));
      return { x: r.x, y: r.y, width: r.w, height: r.h };
    });
  // Plan 008, unit A4: each slot's last sign text layout (its text px), for measuring.
  const signLayouts: LayoutReport[] = members.map(() => null);
  // Plan 021, unit T2: each slot's table set-up (changeMyMind), with the idea on its sign and the action that
  // put it up; null when none, or once it has ended (packed, cancelled, superseded by a move or an entrance).
  const tables: ({ setup: TableSetup; idea: IdeaId; origin: SignOrigin } | null)[] = members.map(() => null);
  const tableOf = (i: number): TableSetup | null => {
    const t = tables[i];
    if (!t) return null;
    if (members[i]!.activeRoutine !== t.setup) {
      tables[i] = null;
      return null;
    }
    return t.setup;
  };
  // The union of a table set-up's rectangles (table, cloth, sign) on screen, or null when none is drawn.
  const tableRect = (i: number): Rect | null => {
    const t = tableOf(i);
    if (!t) return null;
    const rs = Object.values(t.rects()).filter((r): r is Rect => r !== null);
    if (rs.length === 0) return null;
    const x = Math.min(...rs.map((r) => r.x));
    const y = Math.min(...rs.map((r) => r.y));
    return { x, y, w: Math.max(...rs.map((r) => r.x + r.w)) - x, h: Math.max(...rs.map((r) => r.y + r.h)) - y };
  };
  const overlaps = () => {
    const b = boardRects();
    const out: { a: number; b: number; area: number }[] = [];
    for (let i = 0; i < b.length; i++)
      for (let j = i + 1; j < b.length; j++) {
        const p = b[i];
        const q = b[j];
        if (!p || !q) continue;
        const w = Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x);
        const h = Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y);
        if (w > 0 && h > 0) out.push({ a: i, b: j, area: Math.round(w * h) });
      }
    return out;
  };

  // ---------------------------------------------------------------- C4
  // Picking a sign (task C4; docs/completion/FR-C4-proposal.md; owner
  // decision FR-14). The stage canvas takes no pointer events (so the
  // simulation stays live, FR-9a), so while a pick is open a transparent
  // <button> lies over each shown board, and only there: it tracks the
  // board's on-screen rectangle every frame, padded 6 px. Tab moves through
  // the boards in slot order; Enter/Space or a click picks. The pick is
  // CHANGEABLE (FR-14): picking another sign makes that sibling react and
  // lowers and fades the rest (see "Looks" below). Hazbot does not comment (FR-14). Each pick is announced
  // as a `family:signpicked` window event { sibling, slot, text } and kept in
  // `picks()`; the stream event `family.signPicked` of FR-D2-proposal.md is
  // the engine plan's to add.
  const PICK_PAD = 6;
  // Plan 031 unit N (N8; docs/completion/031-N.md): the floating note beside a triad, the owner's words (row
  // W-NB-pick-sign, approved), shown above the signs while two or more pickable signs are up and nothing is picked yet
  // (every triad kind: intro, ordinary and the Lab's; a resource dispute's signs too, being the same pick). Null (no
  // note) were the row not approved.
  const noteRow = NOTEBOOK_WORDS.find((r) => r.id === "W-NB-pick-sign");
  const PICK_NOTE = noteRow && noteRow.status === "approved" && noteRow.text !== null ? noteRow.text : null;
  let pickNote: HTMLParagraphElement | null = null;
  let pickLayer: HTMLDivElement | null = null;
  let pickRaf = 0;
  let picked: number | null = null;
  const pickHistory: { sibling: SiblingId; slot: number; text: string }[] = [];
  const pickStyle = document.createElement("style");
  pickStyle.textContent = `
    .family-pick { position: fixed; inset: 0; z-index: 22; pointer-events: none; }
    .family-pick button { position: fixed; pointer-events: auto; background: transparent; border: 0; padding: 0;
      border-radius: 6px; cursor: pointer; }
    .family-pick button:hover, .family-pick button:focus-visible { outline: 3px solid #1f6feb; outline-offset: 0; }
    .family-pick button[aria-pressed="true"] { outline: 3px solid #1a7f37; }
    .family-pick-note { position: fixed; margin: 0; padding: 5px 12px; max-width: 360px; transform: translate(-50%, -100%);
      border-radius: 10px; background: #fffdf5; color: #2f2a24; box-shadow: 0 0 0 1px rgba(52, 44, 34, 0.25), 0 4px 12px rgba(52, 44, 34, 0.25);
      font: 400 19px/1.25 "Notebook Hand", "Patrick Hand", "Comic Sans MS", cursive; text-align: center; pointer-events: none; }
    .family-pick-note[hidden] { display: none; }
  `;
  document.head.append(pickStyle);

  // Looks (owner, 2026-11-30): after a pick the unpicked signs "lower a bit
  // and fade slightly"; hovering (or focusing) an unpicked sign brightens it
  // and raises it a little, inviting the click; hovering any sign makes that
  // sibling hold still (no bob) until the pointer leaves. Lifts are in screen
  // px, converted to each character's GLB units.
  const UNPICKED = { lift: -14, opacity: 0.55, bright: 0.92 };
  const INVITE = { lift: 8, opacity: 1, bright: 1.15 };
  let hovered: number | null = null;
  const lookIn = (c: FamilyCharacter, l: { lift: number; opacity: number; bright: number } | null) =>
    c.sign?.setLook(l ? { ...l, lift: l.lift / c.screenUnitPixels } : {});
  const restyle = () =>
    members.forEach((c, k) => lookIn(c, picked === null || k === picked ? null : k === hovered ? INVITE : UNPICKED));
  const hover = (k: number, on: boolean) => {
    if (on) hovered = k;
    else if (hovered === k) hovered = null;
    members[k]!.holdStill(on && reacting !== k);
    restyle();
  };
  let reacting: number | null = null;

  // Plan 008, unit A3: which action put each slot's sign up, and the idea it
  // gave it (SignOrigin's seq is filled in when that action is recorded);
  // null for a sign the debug handle put up, or none.
  let origins: ({ idea: IdeaId; origin: SignOrigin } | null)[] = members.map(() => null);
  const pickListeners = new Set<(pick: SignPick) => void>();

  const pickSign = async (i: number): Promise<void> => {
    const text = shown?.texts[i];
    if (text == null || !members[i]?.sign) return;
    picked = i;
    if (pickNote) pickNote.hidden = true;
    pickHistory.push({ sibling: ids[i]!, slot: i, text });
    pickLayer?.querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
    window.dispatchEvent(new CustomEvent("family:signpicked", { detail: { sibling: ids[i], slot: i, text } }));
    const tag = origins[i] ?? null;
    const pick: SignPick = { sibling: ids[i]!, slot: i, text, idea: tag?.idea ?? null, shownSeq: tag?.origin.seq ?? null };
    for (const l of [...pickListeners]) {
      try {
        l({ ...pick });
      } catch (e) {
        console.warn("a sign-pick listener failed:", e);
      }
    }
    restyle();
    // the picked sibling reacts even under the pointer, then holds still again if still hovered
    const c = members[i]!;
    reacting = i;
    c.holdStill(false);
    await c.play("react-positive");
    if (reacting === i) reacting = null;
    if (hovered === i && pickLayer) c.holdStill(true);
  };

  const placeHitAreas = () => {
    if (!pickLayer) return;
    const rects = boardRects();
    // Plan 031 unit N (N8): the note sits centred above the signs shown (their union), kept on screen.
    if (pickNote) {
      const at = pickNotePlace(rects, shown?.texts ?? [], picked, { width: window.innerWidth, noteWidth: pickNote.offsetWidth || 0, noteHeight: pickNote.offsetHeight || 0 });
      pickNote.hidden = at === null;
      if (at) {
        pickNote.style.left = `${at.x}px`;
        pickNote.style.top = `${at.y}px`;
      }
    }
    pickLayer.querySelectorAll("button").forEach((b, k) => {
      const r = rects[k];
      b.hidden = !r;
      if (!r) return;
      b.style.left = `${r.x - PICK_PAD}px`;
      b.style.top = `${r.y - PICK_PAD}px`;
      b.style.width = `${r.w + 2 * PICK_PAD}px`;
      b.style.height = `${r.h + 2 * PICK_PAD}px`;
    });
    pickRaf = requestAnimationFrame(placeHitAreas);
  };

  const openPick = (): number => {
    closePick();
    if (!shown) return 0;
    picked = null;
    pickLayer = document.createElement("div");
    pickLayer.className = "family-pick";
    pickLayer.dataset.testid = "family-pick";
    pickLayer.setAttribute("role", "group");
    pickLayer.setAttribute("aria-label", "Pick the idea you agree with");
    members.forEach((_, k) => {
      const b = document.createElement("button");
      b.type = "button";
      const t = shown!.texts[k];
      b.setAttribute("aria-label", `${ids[k]}'s idea: ${t ?? ""}`);
      b.setAttribute("aria-pressed", "false");
      b.dataset.slot = String(k);
      b.hidden = t == null;
      b.addEventListener("click", () => void pickSign(k));
      b.addEventListener("pointerenter", () => hover(k, true));
      b.addEventListener("pointerleave", () => hover(k, false));
      b.addEventListener("focus", () => hover(k, true));
      b.addEventListener("blur", () => hover(k, false));
      pickLayer!.append(b);
    });
    if (PICK_NOTE !== null) {
      pickNote = document.createElement("p");
      pickNote.className = "family-pick-note";
      pickNote.dataset.testid = "family-pick-note";
      pickNote.setAttribute("aria-live", "polite");
      pickNote.textContent = PICK_NOTE;
      pickNote.hidden = true;
      pickLayer.append(pickNote);
    }
    document.body.append(pickLayer);
    placeHitAreas();
    return pickLayer.querySelectorAll("button:not([hidden])").length;
  };

  function closePick(): void {
    cancelAnimationFrame(pickRaf);
    pickLayer?.remove();
    pickLayer = null;
    pickNote = null;
    hovered = null;
    for (const c of members) {
      c.holdStill(false);
      lookIn(c, null);
    }
  }

  // ---------------------------------------------------------------- FR-16
  // The huddle before the signs (owner decision FR-16, plan "Family-ready
  // pass"): the family comes on with no signs, looks at the simulation (and at
  // the student's thinking box when it is on screen), walks into a huddle,
  // turns toward each other and argues silently for 3-5 s, following a seeded
  // turn-taking plan (squabble.ts), now and then pointing at or sweeping a hand
  // over the simulation or the thinking box while the others look there
  // (owner, 2026-11-30); then they go back to their slots, face forward and
  // the signs come up one after another. No bubbles, no sound. Each sibling's
  // own clips squabble-talk / squabble-listen / squabble-interject (Fable,
  // FR-16) are used when its GLB has them; otherwise speak / eager-idle /
  // react-surprise. Under reduced motion: no walking and no squabble.
  const TURN = Math.PI * 0.38; // the three-quarter turn of pointAt
  const HUDDLE_GAP = 0.6; // of the tallest body height
  const SIGN_STAGGER_MS = 150;
  const LOOK_MS = 1500;
  const clipOr = (c: FamilyCharacter, name: string, fallback: string) => (c.clipInfo(name) ? name : fallback);
  const talkClip = (c: FamilyCharacter) => clipOr(c, "squabble-talk", "speak");
  const listenClip = (c: FamilyCharacter) => clipOr(c, "squabble-listen", "eager-idle");
  const interjectClip = (c: FamilyCharacter) => clipOr(c, "squabble-interject", "react-surprise");
  const setFacing = (c: FamilyCharacter, yaw: number) => {
    (c as unknown as { targetFacing: number }).targetFacing = yaw;
  };
  const faceAt = (c: FamilyCharacter, x: number) => setFacing(c, x > c.footPoint().x ? TURN : -TURN);
  const headOf = (c: FamilyCharacter) => {
    const f = c.footPoint();
    return { x: f.x, y: f.y - 0.75 * c.pixelHeight };
  };
  const thinkingRect = () => {
    const r = surface.rectOf("thinking");
    return r.width > 40 && r.height > 40 ? r : null;
  };
  const evidencePoint = (target: "sim" | "thinking", rng: () => number) => {
    const t = target === "thinking" ? thinkingRect() : null;
    const r = t ?? surface.rectOf("sim");
    // the simulation: somewhere in its upper middle (above the family's heads)
    const fy = t ? 0.3 + 0.4 * rng() : 0.15 + 0.35 * rng();
    return { x: r.x + r.width * (0.2 + 0.6 * rng()), y: r.y + r.height * fy };
  };
  const huddleSpots = (): Point[] => {
    const s = slots();
    const cx = s.reduce((a, p) => a + p.x, 0) / s.length;
    const hg = Math.min(gap(), HUDDLE_GAP * Math.max(...members.map((c) => c.pixelHeight)));
    return s.map((p, i) => ({ x: cx + (i - (s.length - 1) / 2) * hg, y: p.y }));
  };

  let deliberation = 0;
  let timers: ReturnType<typeof setTimeout>[] = [];
  const live: { phase: DeliberatePhase; plan: SquabblePlan | null; started: number; squabbleAt: number; gestures: { who: number; target: string; t: number }[] } = {
    phase: "idle",
    plan: null,
    started: 0,
    squabbleAt: 0,
    gestures: [],
  };
  const cancelDeliberation = () => {
    deliberation++;
    timers.forEach(clearTimeout);
    timers = [];
    for (const c of members) {
      c.facingOverride = false;
      c.idleAccents = true;
    }
    if (live.phase !== "idle" && live.phase !== "done") live.phase = "cancelled";
  };
  const later = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));
  const sleep = (ms: number, tok: number) => new Promise<boolean>((r) => later(ms, () => r(tok === deliberation)));

  const deliberate = async (
    texts: (string | null)[],
    opts: DeliberateOptions = {},
    tags: ({ idea: IdeaId; origin: SignOrigin } | null)[] | null = null,
  ): Promise<DeliberateReport> => {
    cancelDeliberation();
    const tok = deliberation;
    origins = members.map((_, k) => tags?.[k] ?? null);
    const t0 = performance.now();
    const phases: DeliberateReport["phases"] = [];
    const report = (completed: boolean, layouts: LayoutReport[] = []): DeliberateReport => ({ completed, phases, plan: live.plan, layouts });
    const enterPhase = (phase: DeliberatePhase) => {
      live.phase = phase;
      phases.push({ phase, t: Math.round(performance.now() - t0) / 1000 });
    };
    const rng = seeded(opts.seed ?? Math.floor(Math.random() * 2 ** 31));
    live.plan = null;
    live.gestures = [];
    live.started = t0;
    closePick();
    shown = null;
    for (const c of members) {
      c.sign?.stow();
      c.clearGaze();
    }

    // 1. enter, no signs
    enterPhase("enter");
    const home = slots();
    await Promise.all(
      members.map(async (c, i) => {
        if (!c.offstage) return c.moveTo(home[i]!.x, home[i]!.y, { gait: "walk" });
        await new Promise((r) => setTimeout(r, reduced ? 0 : i * 250));
        return c.enter(home[i]!.x, home[i]!.y);
      }),
    );
    if (tok !== deliberation) return report(false);

    if (reduced) {
      if (!(await sleep(400, tok))) return report(false);
    } else {
      // 2. look: two glances each at the simulation, staggered; one sibling
      // looks at the thinking box when it is on screen
      enterPhase("look");
      const watcher = thinkingRect() ? Math.floor(rng() * members.length) : -1;
      members.forEach((c, i) => {
        for (let k = 0; k < 2; k++) {
          const p = evidencePoint(i === watcher && k === 1 ? "thinking" : "sim", rng);
          later(i * 120 + k * (LOOK_MS / 2), () => tok === deliberation && c.lookAt(p.x, p.y));
        }
      });
      if (!(await sleep(LOOK_MS, tok))) return report(false);

      // 3. huddle in, then turn toward each other
      enterPhase("huddle");
      const spots = huddleSpots();
      for (const c of members) c.clearGaze();
      await Promise.all(members.map((c, i) => c.moveTo(spots[i]!.x, spots[i]!.y, { gait: "walk" })));
      if (tok !== deliberation) return report(false);
      for (const c of members) {
        c.facingOverride = true;
        c.idleAccents = false; // nothing layered over the argument mouths (FR-H-rabbit.md point 5)
      }

      // 4. squabble
      const plan = planSquabble(members.length, clampSeconds(opts.seconds), rng, { thinking: thinkingRect() !== null });
      live.plan = plan;
      enterPhase("squabble");
      live.squabbleAt = performance.now();
      const gesturing = new Set<number>();
      const lookingAtEvidence = new Map<number, { x: number; y: number }>();
      const listenTo = (k: number, who: number) => {
        const c = members[k]!;
        if (gesturing.has(k)) return;
        c.setBase(listenClip(c), 0.2);
        faceAt(c, members[who]!.footPoint().x);
        const ev = lookingAtEvidence.get(k);
        const h = ev ?? headOf(members[who]!);
        c.lookAt(h.x, h.y);
      };
      const startSegment = (g: SquabblePlan["segments"][number]) => {
        const talking = new Map(g.talk.map((x) => [x.who, x.at]));
        members.forEach((c, k) => {
          if (gesturing.has(k)) return;
          const at = talking.get(k);
          if (at !== undefined && at !== k) {
            c.setBase(talkClip(c), 0.2);
            faceAt(c, members[at]!.footPoint().x);
            const ev = lookingAtEvidence.get(k);
            const h = ev ?? headOf(members[at]!);
            c.lookAt(h.x, h.y);
          } else if (at !== undefined) {
            c.setBase(talkClip(c), 0.2); // alone: it argues at the evidence
          } else listenTo(k, g.talk[0]!.who);
        });
      };
      for (const g of plan.segments) later(g.start * 1000, () => tok === deliberation && startSegment(g));
      for (const m of plan.moments) {
        later(m.t * 1000, () => {
          if (tok !== deliberation) return;
          const c = members[m.who]!;
          if (m.kind === "interject") {
            if (gesturing.has(m.who)) return;
            faceAt(c, members[m.at!]!.footPoint().x);
            void c.play(interjectClip(c), { fade: 0.1 });
            return;
          }
          // evidence: the gesturer turns to it and points or sweeps; the
          // others look where it gestures
          const p = evidencePoint(m.target!, rng);
          gesturing.add(m.who);
          live.gestures.push({ who: m.who, target: m.target!, t: Math.round((performance.now() - live.squabbleAt) / 10) / 100 });
          c.facingOverride = false;
          if (m.gesture === "point") void c.pointAt(p.x, p.y);
          else void c.indicateAt(p.x, p.y);
          c.facingOverride = true;
          members.forEach((o, k) => {
            if (k === m.who) return;
            lookingAtEvidence.set(k, p);
            o.lookAt(p.x, p.y);
          });
          later(EVIDENCE_LOOK_MS, () => {
            if (tok !== deliberation) return;
            if (m.gesture === "point") c.release(0.25);
            gesturing.delete(m.who);
            members.forEach((_, k) => lookingAtEvidence.delete(k));
            const now = (performance.now() - live.squabbleAt) / 1000;
            const seg = plan.segments.find((g) => now >= g.start && now < g.end) ?? plan.segments[plan.segments.length - 1]!;
            startSegment(seg);
          });
        });
      }
      if (!(await sleep(plan.seconds * 1000, tok))) return report(false);

      // 5. emerge: back to the slots, face forward
      enterPhase("emerge");
      for (const c of members) {
        c.idleAccents = true;
        c.release(0.2);
        c.clearGaze();
        c.facingOverride = false;
        setFacing(c, 0);
        c.setBase("eager-idle", 0.25);
      }
      const back = slots();
      await Promise.all(members.map((c, i) => c.moveTo(back[i]!.x, back[i]!.y, { gait: "walk" })));
      if (tok !== deliberation) return report(false);
      for (const c of members) {
        setFacing(c, 0);
        c.setBase("eager-idle", 0.25);
      }
    }

    // 6. the signs, one after another
    enterPhase("signs");
    const layout = opts.layout ?? "stagger";
    shown = { texts, layout, addressed: null };
    if (layout === "stagger") shown.px = sharedPx(texts);
    const jobs = await Promise.all(
      texts.map(async (t, i) => {
        if (t == null || i >= members.length) return null;
        await new Promise((r) => setTimeout(r, reduced ? 0 : i * SIGN_STAGGER_MS));
        if (tok !== deliberation) return null;
        return signFor(i, t, layout, false);
      }),
    );
    const layouts = await produceAll(jobs);
    if (tok !== deliberation) return report(false, layouts);
    enterPhase("done");
    return report(true, layouts);
  };
  const EVIDENCE_LOOK_MS = 900;

  // Plan 021, unit T2: the debug handle's free ideas (`idea-<n>`), counted on this page.
  let freeIdeas = 0;

  // Debug handle (window.__hazbot.family), for tests and for looking: every
  // call returns plain data.
  ctx.debug.family = {
    ids: () => [...ids],
    slots: () => slots(),
    feet: () => members.map((c) => c.footPoint()),
    offstage: () => members.map((c) => c.offstage),
    visors: () => members.map((c) => c.visorRect()),
    boards: () => boardRects(),
    /** Plan 008, unit A4: each sibling's body box (no sign), null off stage. */
    bodies: () => bodies(),
    /** Plan 008, unit A4: each slot's last sign text layout, null if none was made. */
    signLayouts: () => signLayouts.map((l) => (l ? { ...l } : null)),
    /** Plan 008 amendment 17, for measuring: each slot's on-screen px per board cell. */
    cellPx: () => members.map((c) => cellPx(c)),
    /**
     * Plan 008 amendment 17, for measuring: how slot i would lay `text` out,
     * without showing it: "stagger" at text size `px` (the page's stagger
     * options), or "plain" (C1's defaults, as produceSign does).
     */
    layoutText: (i: number, text: string, layout: "stagger" | "plain", px?: number) => {
      const l = members[i]!.signTextLayout(text, layout === "stagger" ? staggerOptions(i, px) : {});
      return { cols: l.cols, rows: l.rows, px: l.px, lines: l.lines, overflow: l.overflow, cellPx: l.cellPx };
    },
    /** Plan 008 amendment 17, for measuring: the shared stagger text size for these texts. */
    sharedPx: (texts: (string | null)[]) => sharedPx(texts),
    /**
     * Plan 008, unit A4, for measuring only: draw the siblings (and their
     * signs) or not, so a test can read Hazbot's own pixels off the shared
     * stage canvas. Nothing else changes.
     */
    setDrawn: (on: boolean) => {
      for (const c of members) c.model.visible = on; // not root: root.visible is "on stage"
    },
    signText: () => members.map((c) => (c.sign ? c.sign.state : null)),
    /** Every sibling enters onto its slot, 250 ms apart; resolves with each result. */
    enter: async (): Promise<boolean[]> =>
      Promise.all(
        slots().map(async (p, i) => {
          await new Promise((r) => setTimeout(r, reduced ? 0 : i * 250));
          return members[i]!.enter(p.x, p.y);
        }),
      ),
    leave: async (): Promise<boolean[]> => {
      cancelDeliberation();
      return Promise.all(members.map((c) => c.leave()));
    },
    /**
     * Each sibling produces a sign with its text (task C1 layout); null for
     * none. `layout` picks a C2 prototype (see SIGN_LAYOUTS above).
     */
    showSigns: async (texts: (string | null)[], layout: SignLayout = "plain"): Promise<LayoutReport[]> => {
      origins = members.map(() => null);
      shown = { texts, layout, addressed: null };
      if (layout === "stagger") shown.px = sharedPx(texts);
      return produceAll(texts.map((t, i) => (t == null ? null : signFor(i, t, layout, false))));
    },
    /**
     * C2 prototype "focus": the addressed sibling's board grows to its full
     * text (produced afresh, so it grows from nothing) and the others lower
     * theirs; null puts every board back to its compact form, held.
     */
    address: async (i: number | null): Promise<LayoutReport[]> => {
      if (!shown) return [];
      const prev = shown.addressed;
      shown.addressed = i;
      const jobs = members.map((c, k) => {
        const t = shown!.texts[k];
        if (t == null || !c.sign) return null;
        if (k === i) return signFor(k, t, shown!.layout, true);
        if (k === prev) return signFor(k, t, shown!.layout, false);
        return i === null ? { done: c.sign.state === "rest" ? c.sign.raise() : Promise.resolve(true), layout: null } : { done: c.sign.rest(), layout: null };
      });
      return produceAll(jobs);
    },
    /** C4: open a pick over the shown boards; returns how many boards can be picked. */
    openPick: () => openPick(),
    closePick: () => closePick(),
    /** C4: pick slot i programmatically (as a click would); resolves when the reactions end. */
    pick: (i: number) => pickSign(i),
    picked: () => picked,
    picks: () => pickHistory.map((p) => ({ ...p })),
    /** C4: the hit areas' rectangles (null where hidden), or null when no pick is open. */
    hitAreas: () =>
      pickLayer
        ? [...pickLayer.querySelectorAll("button")].map((b) => (b.hidden ? null : (({ x, y, width, height }) => ({ x, y, w: width, h: height }))(b.getBoundingClientRect())))
        : null,
    signStates: () => members.map((c) => c.sign?.state ?? null),
    /** C4: each sign's emphasis target in screen px (lift), opacity and brightness; null without a sign. */
    signLooks: () =>
      members.map((c) => {
        const t = c.sign?.getLook().target;
        return t ? { lift: Math.round(t.lift * c.screenUnitPixels * 10) / 10, opacity: t.opacity, bright: t.bright } : null;
      }),
    stillness: () => members.map((c) => c.holdingStill),
    /** Pairs of shown boards that overlap on screen, with the overlap in px^2. */
    overlaps: () => overlaps(),
    /** FR-16: the huddle, squabble and signs; resolves with the phases' start times and the plan. */
    deliberate: (texts: (string | null)[], opts?: DeliberateOptions) => deliberate(texts, opts),
    /** FR-16: what the deliberation is doing now. */
    deliberation: () => {
      const now = live.phase === "squabble" && live.plan ? (performance.now() - live.squabbleAt) / 1000 : null;
      return {
        phase: live.phase,
        squabbleT: now,
        talking: now !== null && live.plan ? talkersAt(live.plan, now) : [],
        facing: members.map((c) => Math.round(c.root.rotation.y * 1000) / 1000),
        bases: members.map((c) => (c as unknown as { baseName: string | null }).baseName ?? null),
        gestures: live.gestures.map((g) => ({ ...g })),
        huddle: huddleSpots(),
      };
    },
    /**
     * Plan 021, unit T2: the table set-up as an action, through the page's single gate as source `script`:
     * `{ statement: "ST-…" }` puts that statement's approved sign words on the table's sign (idea = the id);
     * `{ text }` a custom message (idea = a fresh `idea-<n>`). Resolves with the dispatch outcome (plain data)
     * once accepted or refused, or once completed with `{ wait: true }`. An id in no approved table is not
     * dispatched: `{ ok: false, code: "no-approved-words" }`. Amendment 1: `{ entrance }` in either form,
     * "walkOn" (default) or "inPlace".
     */
    changeMyMind: async (
      sibling: SiblingId,
      what: ({ statement: string } | { text: string }) & { entrance?: TableEntrance },
      opts: { wait?: boolean } = {},
    ) => {
      if (!gate) return { ok: false, code: "no-gate", reason: "this family was mounted without the page's dispatcher" };
      let idea: string;
      let text: string;
      if ("statement" in what) {
        const words = approvedSignWords(what.statement);
        if (words === null) return { ok: false, code: "no-approved-words", reason: `${what.statement} is in no approved statement table` };
        idea = what.statement;
        text = words;
      } else {
        idea = `idea-${++freeIdeas}`;
        text = what.text;
      }
      const entrance: TableEntrance = what.entrance ?? "walkOn";
      const h = gate({ source: "script", action: { type: "changeMyMind", presenter: "sibling", sibling, idea, text, entrance } });
      return JSON.parse(JSON.stringify(await (opts.wait ? h.completed : h.accepted))) as unknown;
    },
    /** Plan 021, unit T2: each slot's table set-up (phase, idea, the dispatched seq, rectangles), null when none. */
    tables: () =>
      members.map((_, i) => {
        const t = tableOf(i);
        const tag = tables[i];
        if (!t || !tag) return null;
        const r = t.rects();
        return { phase: t.phase, idea: tag.idea, seq: tag.origin.seq, text: t.text, overflow: t.layout.overflow, px: t.layout.px, rects: JSON.parse(JSON.stringify(r)) as unknown };
      }),
  };

  // Slots follow the layout.
  window.addEventListener("resize", () => {
    slots().forEach((p, i) => {
      const c = members[i]!;
      if (!c.offstage) c.setPosition(p.x, p.y);
    });
  });

  // ---------------------------------------------------------------- plan 008
  // The operations the dispatcher's family realisers call (unit A2). A
  // sibling id names its first slot. Siblings stand on their slots: looking
  // and pointing happen from there (amendment 13).
  const slotOf = (s: SiblingId): number => ids.indexOf(s);
  const memberOf = (s: SiblingId): FamilyCharacter | undefined => members[slotOf(s)];
  const holding = (c: FamilyCharacter | undefined): boolean => !!c?.sign && c.sign.state !== "stowed";
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const textsOf = (signs: readonly Sign[]): (string | null)[] =>
    members.map((_, k) => signs.find((x) => slotOf(x.sibling) === k)?.text ?? null);
  const tagsOf = (signs: readonly Sign[], origin: SignOrigin) =>
    members.map((_, k) => {
      const x = signs.find((y) => slotOf(y.sibling) === k);
      return x ? { idea: x.idea, origin } : null;
    });
  const pickButton = (k: number): HTMLButtonElement | null =>
    (pickLayer?.querySelectorAll("button")[k] as HTMLButtonElement | undefined) ?? null;

  const ops: FamilyOps = {
    onStage: (s) => {
      const c = memberOf(s);
      return !!c && !c.offstage;
    },
    holdsSign: (s) => holding(memberOf(s)),
    async enterSiblings(siblings) {
      await Promise.all(
        siblings.map(async (s, n) => {
          const i = slotOf(s);
          const c = members[i];
          if (!c || !c.offstage) return;
          await wait(reduced ? 0 : n * 250);
          const p = slots()[i]!;
          await c.enter(p.x, p.y);
        }),
      );
    },
    async leaveSiblings(siblings) {
      cancelDeliberation();
      const leaving = new Set(siblings.map(slotOf));
      for (const i of leaving) {
        if (shown) shown.texts[i] = null;
        origins[i] = null;
        const b = pickButton(i);
        if (b) b.hidden = true;
      }
      if (members.every((c, k) => leaving.has(k) || c.offstage)) closePick();
      await Promise.all([...leaving].map((i) => (members[i]!.offstage ? true : members[i]!.leave())));
    },
    // Plan 008, unit A5: signs shown by an action are the student's to
    // answer (FR-14), so the sign-showing actions open the pick when their
    // signs are up (a deliberation cancelled by a leave opens nothing). The
    // debug handle's showSigns/deliberate still leave that to openPick().
    async deliberateSigns(signs, origin) {
      // The huddle's default layout (FR-12), named: amendment 18's check
      // (realisers/family.ts, DELIBERATE_LAYOUT) relies on it.
      const r = await deliberate(textsOf(signs), { layout: "stagger" }, tagsOf(signs, origin));
      if (r.completed) openPick();
    },
    cancelDeliberation: () => cancelDeliberation(),
    async showSigns(signs, layout, origin) {
      closePick();
      const texts = textsOf(signs);
      members.forEach((c, k) => {
        if (texts[k] == null && holding(c)) c.sign!.stow();
      });
      origins = tagsOf(signs, origin);
      shown = { texts, layout, addressed: null };
      if (layout === "stagger") shown.px = sharedPx(texts);
      await produceAll(texts.map((t, i) => (t == null ? null : signFor(i, t, layout, false))));
      openPick();
    },
    async changeSign(sign, origin) {
      const i = slotOf(sign.sibling);
      if (!shown) shown = { texts: members.map(() => null), layout: "plain", addressed: null };
      shown.texts[i] = sign.text;
      origins[i] = { idea: sign.idea, origin };
      const b = pickButton(i);
      if (b) {
        b.setAttribute("aria-label", `${ids[i]}'s idea: ${sign.text}`);
        b.hidden = false;
      }
      await signFor(i, sign.text, shown.layout, shown.addressed === i).done;
    },
    // Plan 008 amendment 18: the layout changeSign produces in (its fallback above).
    signLayout: () => shown?.layout ?? "plain",
    async lowerSigns(siblings) {
      await Promise.all(siblings.map((s) => memberOf(s)?.sign?.rest()));
    },
    async raiseSign(sibling, style) {
      const sign = memberOf(sibling)?.sign;
      if (!sign) return;
      await (style === "thrust" && !reduced ? sign.thrust() : sign.raise());
    },
    async react(sibling, emote) {
      await memberOf(sibling)?.play(emote);
    },
    lookAt(sibling, point) {
      memberOf(sibling)?.lookAt(point.x, point.y);
    },
    pointAt(sibling, point) {
      void memberOf(sibling)?.pointAt(point.x, point.y);
    },
    // Plan 021, unit T2: the table set-up. The sibling's held sign (if any) goes (the routine puts it away), so
    // its slot no longer shows a pickable sign: the pick is closed if that sign was in it, and the slot's shown
    // text and origin are cleared. One table per sibling: a second set-up for the same sibling replaces the
    // first (packed up, then the new one is set up: unit T4, below). Centred on the simulation frame,
    // feet on the family's ground line (slotsOver's `ground`, with the page's `familyGround`). Amendment 1: the
    // entrance is passed through (`inPlace`: the routine sets up where the sibling stands and ignores `centre`).
    changeMyMind(sign, origin, entrance) {
      const i = slotOf(sign.sibling);
      const c = members[i]!;
      if (pickLayer && shown?.texts[i] != null) closePick();
      if (shown) shown.texts[i] = null;
      origins[i] = null;
      const b = pickButton(i);
      if (b) b.hidden = true;
      // Unit T4 (docs/completion/021-T4.md): the set-up is kept inside the simulation frame (`within`), and a table
      // already standing is packed up first (its puff, 0.6 s) instead of vanishing in one frame; under reduced
      // motion it goes at once, as before. If the packing is itself cut short (the sibling was sent elsewhere),
      // the new table is not set up.
      const start = (): TableSetup => {
        const sim = surface.rectOf("sim");
        const centre0 = slotsOver(sim, 1, slotOptions)[0]!;
        const centre = tablePlace ? { x: sim.x + sim.width * tablePlace.centre, y: centre0.y } : centre0;
        const setup = setUpTable(c, { text: sign.text, centre, entrance, within: { left: sim.x, right: sim.x + sim.width * (tablePlace?.right ?? 1) } });
        tables[i] = { setup, idea: sign.idea, origin };
        return setup;
      };
      const old = tableOf(i);
      if (old && !reduced) {
        let cancelled = false;
        let setup: TableSetup | null = null;
        const done = old.pack().then((packed) => {
          if (cancelled || !packed) return false;
          setup = start();
          return setup.done;
        });
        return {
          done,
          cancel: () => {
            cancelled = true;
            (setup ?? old).cancel();
          },
        };
      }
      old?.cancel();
      const setup = start();
      return { done: setup.done, cancel: () => setup.cancel() };
    },
  };

  return {
    ids,
    members,
    slots,
    deliberate: (texts, opts) => deliberate(texts, opts),
    ...ops,
    bodies: () => bodies(),
    // Plan 021, unit T2: a sibling at a table holds no sign; its entry is the table set-up's rectangle (the
    // union of table, cloth and sign), so Hazbot's stand-aside keeps clear of it. One entry per member, as before.
    boards: () =>
      boardRects().map((r0, i) => {
        const r = r0 ?? tableRect(i);
        return r && !members[i]!.offstage ? { x: r.x, y: r.y, width: r.w, height: r.h } : null;
      }),
    restoreTable(sign, origin) {
      const c = memberOf(sign.sibling);
      if (c && c.offstage) {
        const sim = surface.rectOf("sim");
        const centre0 = slotsOver(sim, 1, slotOptions)[0]!;
        void c.enter(tablePlace ? sim.x + sim.width * tablePlace.centre : centre0.x, centre0.y, { clip: "" });
      }
      return ops.changeMyMind!(sign, origin, "inPlace");
    },
    onPick(listener) {
      pickListeners.add(listener);
      return () => {
        pickListeners.delete(listener);
      };
    },
  };
}
