// The table set-up (plan 021, docs/plans/2026-12-09-021-feat-change-my-mind-table-plan.md):
// a family character walks on from the right, produces a folding table out of
// nowhere, unfolds it, throws a white cloth over it (painted "CHANGE MY MIND"
// in dull red), sets a sign with its words on the table's right-hand side,
// and perches behind the table, visible to the left of the sign.
//
// Timing (the owner's brief, 2026-12-09): about seven seconds in all.
//   0.0 - 3.0 s  the walk on, from off the right edge to the spot;
//   3.0 - 5.5 s  the table: it appears folded, standing on its edge in front
//                of the character (who steadies it by its top edge), opens
//                sideways, is tipped flat with a little toss while its legs
//                swing down, lands, and the cloth is thrown over it;
//   5.5 - 7.0 s  the sign appears in the left hand (the viewer's right), is
//                set on the table and shoved along to its place, and the
//                character hops up onto its perch behind the table's left.
//
// How it is built (plan 021, "Decided"): nothing is authored in Blender and no
// GLB changes. The props are built here at runtime (as SignProp is); the
// character's own clips play underneath (`travel` while walking, `idle`
// after), and the routine poses only what it must over them, each frame,
// through FamilyCharacter's pose hook: both arms by two-bone IK to the props
// (with the telescope's slide where the arm is short), the legs into a seat,
// and the root (the walk, a lean, the hop onto the perch). Every pose is a
// pure function of the routine's time, so a frame can be computed for any t,
// and under reduced motion the end pose is shown at once.
//
// Staging (unit T1, docs/completion/021-T1.md; the heights are unit T4's): the stage's camera is
// orthographic and looks straight at the front, so depth shows only as what
// hides what. The characters are mostly head, and the table is tall for them
// (its top at 0.78 to 0.95 GLB units, above the shoulders of a standing
// sibling): the cloth's front drop must be DROP_MIN_PX long on the chick
// (49 px per unit) and leave LEGS_BARE of the table's height bare. So
// "perching" is a hop UP onto an unseen stool behind the table, which brings
// head, shoulders and hands above the table's back edge; the top and the
// cloth's drop hide everything of the character below that from then on.
//
// Polish (unit T1b, docs/completion/021-T1b.md):
// - The whole table stands in front of the character (x 1.4 .. 2.1; the
//   crocodile's snout reaches 1.09), so nothing of any character passes
//   through it. The hands and the sign's grip work nearer the body: from the
//   front, the only view, they are seen at the table's edge and the board's.
// - The gaze: at the table as it appears and opens, at the cloth as it flies,
//   at the sign as it is placed, at the viewer at the end (`lookingAt`). Once
//   the set-up is done the routine sets the gaze no more: it is the caller's.
// - The cloth in the air is its own mesh, posed by `clothInFlight` (a pure
//   function of its progress): flung up and over, ballooning, spreading from
//   a bundle, shaded by its folds, with a darker line round its edge.
// - The carried sign is held beyond the character's widest point and above
//   the table, its far end up, and comes level as it is set down.
// - A long table (a long sign) appears no wider than FOLDED_MAX and grows to
//   its length as it opens.
//
// The three-quarter view (unit T4, the owner 2026-12-09: "Make this more obviously a table now -- maybe rotated
// 15 degrees or so clockwise, with the tablecloth appearing more draped, and with the table legs apparent at the
// bottom"; docs/completion/021-T4.md). Seen dead-on by the stage's level orthographic camera the finished set-up
// was a flat white banner. Now the props (table, cloth, sign) hang under one fixed matrix, `view`: a yaw of
// VIEW_YAW clockwise seen from above (the right-hand end comes toward the viewer, so that end shows), then a
// shear that draws what is nearer the viewer lower on screen (VIEW_DROP per unit of depth), as a camera looking
// down a little would: the top shows as a plane the sign stands on, the long edges run down to the right, and
// verticals stay vertical. It is a cheat of the props only: the camera and the character do not change. The
// turn and the shear pivot on the top's back edge in front of the character, so that edge is where it was. The
// cloth's front drop stops LEGS_BARE of the table's height above the ground, so the folding legs show; the
// character's hands, the sign's carry and the gaze aim at the props as drawn (`seen`).
//
// Coordinates: the props live in a group at the character's spot, in the
// character's GLB units and glTF axes (+X toward the viewer, +Y up, +Z the
// character's right = the viewer's left), so every size below is relative to
// the character, whatever its scale. The camera looks down -X: world -Z is
// screen right.
import * as THREE from "three";
import type { FamilyCharacter, CharacterRoutine } from "./family-character";
import { contentTexture } from "./screen-card";
import { canvasMeasure, drawSignText, layoutSignText, type Measure, type SignTextLayout, type SignTextOptions } from "./sign-text";
import type { ScreenPoint } from "./stage";

/** Phase lengths, seconds (the owner's brief). */
export const TABLE_TIMING = { walk: 3.0, table: 2.5, sign: 1.5 } as const;
export const TABLE_SECONDS = TABLE_TIMING.walk + TABLE_TIMING.table + TABLE_TIMING.sign;
/** The set-up alone, without the walk on (plan 021, Amendment 1: the `inPlace` form), seconds. */
export const TABLE_SETUP_SECONDS = TABLE_TIMING.table + TABLE_TIMING.sign;
/** In the `inPlace` form, a character whose set-up would not fit where it stands sidesteps within this long. */
export const SIDESTEP_SECONDS = 0.5;
/** How long packing up takes, seconds. */
export const PACK_SECONDS = 0.6;
/** What the cloth says. */
export const CLOTH_TEXT = "CHANGE MY MIND";
/** Dull red paint. */
export const CLOTH_INK = "#97392f";

// ---- geometry, GLB units of the character, relative to its standing foot point
const DROP_MIN_PX = 28; // the cloth's front drop is at least this long on screen (its words are two thirds of it tall)
const LEGS_BARE = 0.42; // this much of the table's height is left bare under the cloth's hem: the legs show
const TOP_Y_MIN = 0.78; // the top's mid-plane height: this, or what DROP_MIN_PX needs (the chick: 0.95)
const TOP_Y_MAX = 1.03;
const LEG_IN = 0.42; // the leg frames stand this far in from the table's ends (clear of the cloth's corner swags)
// The three-quarter view (see the header).
const VIEW_YAW = THREE.MathUtils.degToRad(15); // the table's turn, clockwise seen from above
const VIEW_SWING = 1.1; // a long table turns less: its length times sin(turn) is at most this (a 4.2 table turns the full 15 degrees)
const VIEW_DROP = 0.42; // screen-down per unit of depth toward the viewer
const TOP_T = 0.04; // the top's thickness
const DEPTH = 0.7; // front to back
// The top's centre, front-back: the table spans x 1.75 .. 2.45 before its turn, wholly in front of every character
// (the crocodile's snout reaches x 1.09) with its left end turned back toward it too. T1 had it at 0.6 .. 1.3, and
// the crocodile's snout passed through the bare top. Depth shows only as what hides what, so the distance is free.
const TABLE_X = 2.1;
const APRON = 0.05; // a rail under each long edge: from the front the bare table is a bar, not a hairline
const LEG_R = 0.034;
const CLOTH_T = 0.01;
const CLOTH_OVER = 0.04; // the cloth's overhang past the top's edges
const SIGN_THICK = 0.03;
const SIGN_TILT = THREE.MathUtils.degToRad(7); // the board leans back
const SIGN_X = TABLE_X + 0.05; // the board's foot, front-back: on the table
const SIGN_GAP = 0.2; // between the character's widest point and the board's left edge
const SIGN_SHOVE = 0.1; // how far the sign slides after it is set down
const RIGHT_MARGIN = 0.25; // table past the board's right edge
const LEFT_MARGIN = 0.25; // table past the character's widest point, to the viewer's left
const MIN_WIDTH = 3.6; // the cloth's words need room
const HIPS_Y = 0.345; // the shared skeleton's hips (assets/family/skeleton.json)
const PERCH_UNDER = 0.05; // perched, the hips are this far below the table's top: seen from the waist up
const STAND_X = 1.9; // where the folded table stands on its edge, front-back (as it is tipped flat, nothing of it comes nearer than x 1.55)
const FOLDED_MAX = 1.8; // the folded table appears no wider than this; a longer table grows to its length as it opens
const TOSS = 0.16; // how far above its place the table is tossed as it is tipped flat
const HAND_X = 0.27; // how far forward the hands work (the arm is 0.39 long)

// ---- the beats, seconds into their phase
const TABLE_AT = 0.24; // the folded table appears
const LAND = 1.62; // it lands on its legs
const FLY: readonly [number, number] = [1.68, 2.08]; // the cloth is in the air: thrown from the hands, it billows and settles
const UNROLL: readonly [number, number] = [2.02, 2.42]; // the drape unrolls down the front
const CARRY_OUT = 0.14; // the carried sign's near edge is this far beyond the character's widest point
const SIGN_AT = 0.04; // the sign appears in the hand
const HOP: readonly [number, number] = [0.26, 0.7]; // the hop onto the perch (it lands as the "perch" phase begins)
const SHOVE: readonly [number, number] = [0.74, 0.98]; // the sign slides to its place
const LEAN = 0.1; // radians, toward the sign as it is set down
// the shared skeleton's shoulders (assets/family/skeleton.json: arm_upper_* at y 0.77, z +-0.27)
const SHOULDER_Y = 0.77;
const SHOULDER_Z = 0.27;

// ---- easing
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
/** 0..1 progress of t through [a, b]. */
const span = (t: number, a: number, b: number): number => clamp01((t - a) / (b - a));
const smooth = (x: number): number => x * x * (3 - 2 * x);
const easeOut = (x: number): number => 1 - (1 - x) ** 3;
const easeIn = (x: number): number => x * x * x;
/** Ease out past 1 and back (an overshoot of about 10%). */
const backOut = (x: number, s = 1.70158): number => {
  const y = x - 1;
  return 1 + (s + 1) * y ** 3 + s * y ** 2;
};
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
/** A damped wobble that starts at 1 and dies by the end of [0, 1]. */
const wobble = (x: number, cycles = 2): number => (x <= 0 || x >= 1 ? 0 : Math.sin(x * Math.PI * 2 * cycles) * (1 - x) ** 2);

/** Distance travelled through the walk, 0..1, at u = t / walk: a trapezoid speed (ramp up, cruise, brake). */
export function walkProgress(u: number, accel = 0.12, brake = 0.2): number {
  const x = clamp01(u);
  const vmax = 1 / (1 - accel / 2 - brake / 2);
  if (x < accel) return (vmax * x * x) / (2 * accel);
  if (x < 1 - brake) return vmax * (accel / 2) + vmax * (x - accel);
  const r = 1 - x;
  return 1 - (vmax * r * r) / (2 * brake);
}

export type TablePhase = "walk" | "table" | "sign" | "perch" | "done" | "packing" | "packed" | "cancelled";

/** When each phase begins, seconds from the start. */
export const TABLE_PHASES: readonly { readonly phase: TablePhase; readonly t: number }[] = [
  { phase: "walk", t: 0 },
  { phase: "table", t: TABLE_TIMING.walk },
  { phase: "sign", t: TABLE_TIMING.walk + TABLE_TIMING.table },
  { phase: "perch", t: TABLE_TIMING.walk + TABLE_TIMING.table + 0.7 },
  { phase: "done", t: TABLE_SECONDS },
];

/** The `inPlace` form's phases (Amendment 1): the same set-up, with no walk before it. */
export const TABLE_SETUP_PHASES: readonly { readonly phase: TablePhase; readonly t: number }[] = TABLE_PHASES.filter((x) => x.phase !== "walk").map((x) => ({ phase: x.phase, t: x.t - TABLE_TIMING.walk }));

/** The phase at time t of a phase table (default: the `walkOn` form's, TABLE_PHASES). */
export function phaseAt(t: number, phases: readonly { readonly phase: TablePhase; readonly t: number }[] = TABLE_PHASES): TablePhase {
  let p: TablePhase = phases[0]!.phase;
  for (const x of phases) if (t >= x.t) p = x.phase;
  return p;
}

/** How the set-up begins (Amendment 1): with the walk on from the right, or where the character stands. */
export type TableEntrance = "walkOn" | "inPlace";

export interface TableSetupOptions {
  /** The sign's words. */
  readonly text: string;
  /**
   * Where the whole set-up (character, table and sign) is centred: viewport x,
   * and the ground line y (the feet). The character's own spot is worked out
   * from it, so the set-up fits; clamped inside the stage.
   * Ignored by the `inPlace` form. Default: the middle of the stage, on the character's own ground line.
   */
  readonly centre?: ScreenPoint;
  /**
   * `walkOn` (default): the walk on from the right (3.0 s), then the set-up
   * (4.0 s); a character already on the stage walks from where it stands.
   * `inPlace`: the set-up alone (4.0 s), where the character stands; if it
   * would not fit on the stage from there, the spot is moved the least
   * distance that makes it fit and the character sidesteps to it within
   * SIDESTEP_SECONDS.
   */
  readonly entrance?: TableEntrance;
  /**
   * Keep the whole set-up between these viewport x (unit T4: the activity passes the simulation frame's left and
   * right edges, so a table set up in place by the right-hand sibling does not hang over the frame's edge).
   * Default, and never beyond: the stage's own edges. Both forms; a set-up wider than the range keeps its left end in.
   */
  readonly within?: { readonly left: number; readonly right: number };
  /** Where the walk starts (default: just off the right edge, on the ground line; or where the character stands, if it is on the stage). */
  readonly from?: ScreenPoint;
  /** What the cloth says (default CLOTH_TEXT). */
  readonly cloth?: string;
  /** The sign's text layout (defaults: TABLE_SIGN_TEXT). */
  readonly textOptions?: Partial<SignTextOptions>;
  readonly measure?: Measure;
}

/** The sign's text layout on the table: wider than a held sign's (it sits on a table, it is not carried). */
export const TABLE_SIGN_TEXT: Partial<SignTextOptions> = { aspect: 2.4, maxCols: 16, maxRows: 6 };
/** Cell edge of the table sign, GLB units (as a held sign's, SIGN_DEFAULTS.cellSize). */
export const TABLE_SIGN_CELL = 0.5;

type Rect = { x: number; y: number; w: number; h: number };

// ----------------------------------------------------------------- arm IK
const _v = [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector3());
const _q = [0, 1, 2].map(() => new THREE.Quaternion());

/** Rotate `bone` so that the world direction `from` becomes `to` (both from the bone's own origin). */
function aimBone(bone: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3, weight: number): void {
  const delta = _q[0]!.setFromUnitVectors(from.clone().normalize(), to.clone().normalize());
  const world = bone.getWorldQuaternion(_q[1]!);
  const parent = bone.parent!.getWorldQuaternion(_q[2]!);
  const target = parent.invert().multiply(delta.multiply(world));
  bone.quaternion.slerp(target, weight);
  bone.updateMatrixWorld(true);
}

/** Two-bone IK: upper and lower arm turn so the hand's origin reaches `target` (world), the elbow toward `pole`. */
function reach(upper: THREE.Object3D, lower: THREE.Object3D, hand: THREE.Object3D, target: THREE.Vector3, pole: THREE.Vector3, weight: number): void {
  if (weight <= 0) return;
  const S = upper.getWorldPosition(_v[0]!);
  const E = lower.getWorldPosition(_v[1]!);
  const W = hand.getWorldPosition(_v[2]!);
  const a = S.distanceTo(E);
  const b = E.distanceTo(W);
  const toT = target.clone().sub(S);
  const d = Math.min(Math.max(toT.length(), Math.abs(a - b) + 1e-4), (a + b) * 0.999);
  const dir = toT.normalize();
  const x = (a * a - b * b + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, a * a - x * x));
  const side = pole.clone().addScaledVector(dir, -pole.dot(dir));
  if (side.lengthSq() < 1e-10) side.set(0, -1, 0);
  side.normalize();
  const elbow = S.clone().addScaledVector(dir, x).addScaledVector(side, h);
  aimBone(upper, E.clone().sub(S), elbow.clone().sub(S), weight);
  const E2 = lower.getWorldPosition(_v[3]!);
  const W2 = hand.getWorldPosition(_v[4]!);
  const T2 = S.clone().addScaledVector(dir, d);
  aimBone(lower, W2.clone().sub(E2), T2.sub(E2), weight);
}

// ----------------------------------------------------------------- textures
/** A tiny seeded generator, so the paint's specks are the same every time. */
function seeded(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 2 ** 32;
  };
}

const CLOTH_GROUND = "#f8f6f0";

/**
 * The cloth's front drop: white cloth, the words brushed across it by hand in dull red (unit T4, the owner
 * 2026-12-09: "make the painted text a bit more brushed -- the ends of some letter descenders or the like should
 * appear a bit paint-frayed"; capitals have no descenders, so: the lower ends of the strokes). Each letter is set
 * down a little unevenly (height, size, lean); the paint is heavier at the top of the strokes, where the brush
 * lands, and thinner and streaky lower down, where it lifts; at the feet of most letters, and at the open ends of
 * C, G and E, the stroke breaks into bristle marks: thin dry gaps running into the stroke and thin streaks of
 * paint trailing past its end. Seeded: the same picture every time. `folds`: how many soft folds the drop hangs
 * in (drapeGeometry's), so the shading lies in the folds.
 */
export function paintCloth(ctx: CanvasRenderingContext2D, w: number, h: number, words = CLOTH_TEXT, ink = CLOTH_INK, folds = Math.max(3, Math.round(w / h) * 2)): void {
  ctx.fillStyle = CLOTH_GROUND;
  ctx.fillRect(0, 0, w, h);
  const rng = seeded(7);
  // the words: one line, as large as fits, a heavy face
  const font = (px: number) => `900 ${px}px "Arial Black", "Impact", "Helvetica Neue", system-ui, sans-serif`;
  let px = h * 0.66;
  ctx.font = font(px);
  const maxW = w * 0.9;
  const measured = ctx.measureText(words).width;
  if (measured > maxW) px *= maxW / measured;
  const base = h * 0.41 + px * 0.36; // the letters' feet: the capitals (about 0.72 of the size tall) are centred at 0.41 of the drop
  // the paint, on a layer of its own (so the brush's gaps show the cloth, whatever is under it)
  const layer = document.createElement("canvas");
  layer.width = w;
  layer.height = h;
  const L = layer.getContext("2d", { willReadFrequently: true })!;
  L.font = font(px);
  L.textAlign = "left";
  L.textBaseline = "alphabetic";
  L.fillStyle = ink;
  const advances = [...words].map((ch) => L.measureText(ch).width);
  const tw = advances.reduce((a, b) => a + b, 0);
  const x0 = w / 2 - tw / 2;
  const glyphs: { ch: string; x0: number; x1: number; fray: number }[] = [];
  let x = x0;
  [...words].forEach((ch, i) => {
    const adv = advances[i]!;
    if (ch.trim()) {
      // set down by hand: a little up or down, leaning, larger or smaller
      const dy = px * 0.035 * (rng() - 0.5);
      const lean = 0.04 * (rng() - 0.5);
      const sx = 1 + 0.04 * (rng() - 0.5);
      const sy = 1 + 0.07 * (rng() - 0.5);
      L.save();
      L.translate(x + adv / 2, base + dy);
      L.rotate(lean);
      L.scale(sx, sy);
      L.fillText(ch, -adv / 2, 0);
      L.fillText(ch, -adv / 2 + px * 0.012, -px * 0.01); // a second pass, a hair off: uneven edges
      L.restore();
      glyphs.push({ ch, x0: x, x1: x + adv, fray: rng() });
    }
    x += adv;
  });
  // heavier where the brush lands (the top of the strokes)
  L.globalCompositeOperation = "source-atop";
  const heavy = L.createLinearGradient(0, base - px * 0.75, 0, base);
  heavy.addColorStop(0, "rgba(70,14,10,0.3)");
  heavy.addColorStop(0.5, "rgba(70,14,10,0.06)");
  heavy.addColorStop(1, "rgba(70,14,10,0)");
  L.fillStyle = heavy;
  L.fillRect(0, 0, w, h);
  // where there is paint just above the letters' feet (before any is taken off)
  const row = L.getImageData(0, Math.max(0, Math.round(base - px * 0.07)), w, 1).data;
  const inked = (at: number): boolean => (row[Math.min(w - 1, Math.max(0, Math.round(at))) * 4 + 3] ?? 0) > 128;
  const bw = Math.max(1, px * 0.022); // a bristle's mark
  // thinner and streaky where it lifts: dry streaks along the strokes, more of them lower down
  L.globalCompositeOperation = "destination-out";
  L.fillStyle = "#000";
  for (let i = 0; i < (tw * px) / 800; i++) {
    L.globalAlpha = 0.12 + 0.25 * rng();
    const low = rng() * rng();
    L.fillRect(x0 + rng() * tw, base - px * (0.08 + 0.6 * low) - px * 0.2, Math.max(1, px * 0.012), px * (0.12 + 0.3 * rng()));
  }
  for (let i = 0; i < (tw * px) / 2400; i++) {
    L.globalAlpha = 0.15 + 0.2 * rng();
    L.fillRect(x0 + rng() * tw, base - px * 0.68 * rng(), px * (0.15 + 0.4 * rng()), Math.max(1, px * 0.012));
  }
  // the frayed ends
  for (const g of glyphs) {
    if (g.fray < 0.28) continue; // some letters keep clean feet
    const strength = 0.55 + 0.75 * g.fray;
    for (let bx = g.x0; bx < g.x1; bx += bw * (1.2 + 1.6 * rng())) {
      const r = rng();
      const a = rng();
      const b = rng();
      if (!inked(bx)) continue;
      if (r < 0.42) {
        // a dry gap running up into the stroke from its end
        const len = Math.min(0.28, 0.05 + 0.22 * a * a) * px * strength;
        L.globalCompositeOperation = "destination-out";
        L.globalAlpha = 0.6 + 0.4 * b;
        L.fillStyle = "#000";
        L.fillRect(bx, base - len, bw * (0.5 + 0.7 * b), len + px * 0.08);
      } else if (r < 0.62) {
        // a bristle's streak of paint trailing past the end
        const len = px * (0.03 + 0.11 * a) * strength;
        L.globalCompositeOperation = "source-over";
        L.globalAlpha = 0.45 + 0.45 * b;
        L.fillStyle = ink;
        L.fillRect(bx, base - px * 0.04, bw * (0.45 + 0.5 * b), len + px * 0.04);
      }
    }
    if ("CGE".includes(g.ch)) {
      // the open ends of the curved and the barred letters: gaps running in from the right
      L.globalCompositeOperation = "destination-out";
      L.fillStyle = "#000";
      for (let by = base - px * 0.7; by < base; by += bw * (1.5 + 2 * rng())) {
        const a = rng();
        const b = rng();
        if (a > 0.28) continue;
        L.globalAlpha = 0.55 + 0.4 * b;
        const len = px * (0.04 + 0.12 * b) * strength;
        L.fillRect(g.x1 - px * 0.06 - len, by, len + px * 0.06, bw * 0.6);
      }
    }
  }
  // two drips, where the brush was loaded
  L.globalCompositeOperation = "source-over";
  L.globalAlpha = 1;
  L.fillStyle = ink;
  for (const f of [0.23, 0.71]) {
    let dx = x0 + tw * (f + 0.04 * rng());
    for (let n = 0; n < px && !inked(dx); n++) dx += 1;
    const len = px * (0.12 + 0.16 * rng());
    const dw = Math.max(2, px * 0.045);
    L.fillRect(dx - dw / 2, base - px * 0.1, dw, len + px * 0.1);
    L.beginPath();
    L.arc(dx, base + len, dw * 0.8, 0, Math.PI * 2);
    L.fill();
  }
  ctx.drawImage(layer, 0, 0);
  // the folds: a soft shadow in each hollow between two folds, deeper toward the hem
  const fw = (w / folds) * 0.34;
  for (let i = 0; i < folds; i++) {
    const fx = w * ((i + 0.5 + 0.12 * (rng() - 0.5)) / folds);
    const g = ctx.createLinearGradient(fx - fw, 0, fx + fw, 0);
    g.addColorStop(0, "rgba(120,125,140,0)");
    g.addColorStop(0.5, "rgba(120,125,140,0.075)");
    g.addColorStop(1, "rgba(120,125,140,0)");
    ctx.fillStyle = g;
    ctx.fillRect(fx - fw, h * 0.03, 2 * fw, h * 0.97);
    ctx.fillRect(fx - fw, h * 0.45, 2 * fw, h * 0.55);
  }
  // where it breaks over the table's edge, and the hem
  const edge = ctx.createLinearGradient(0, 0, 0, h * 0.09);
  edge.addColorStop(0, "rgba(120,125,140,0.2)");
  edge.addColorStop(1, "rgba(120,125,140,0)");
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, w, h * 0.09);
  ctx.fillStyle = "rgba(120,125,140,0.3)";
  ctx.fillRect(0, h - Math.max(2, h * 0.025), w, Math.max(2, h * 0.025));
}

/** The cloth over the right-hand end: plain cloth in shade, one hollow, darker toward the back. (w: front to back.) */
function paintClothEnd(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = "#e6e2d9";
  ctx.fillRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, "rgba(120,125,140,0)");
  g.addColorStop(0.5, "rgba(120,125,140,0.16)");
  g.addColorStop(0.8, "rgba(120,125,140,0.04)");
  g.addColorStop(1, "rgba(120,125,140,0.2)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "rgba(120,125,140,0.3)";
  ctx.fillRect(0, h - Math.max(2, h * 0.025), w, Math.max(2, h * 0.025));
}

/** The cloth lying on the top: lighter than the drops, a little rumpled (soft creases along it). (w: front to back, h: along the table.) */
function paintClothTop(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = "#fbfaf5";
  ctx.fillRect(0, 0, w, h);
  const rng = seeded(23);
  ctx.lineCap = "round";
  for (let i = 0; i < Math.max(3, Math.round(h / w)); i++) {
    // a crease: a soft grey line across the cloth, a lighter one beside it
    const y = h * rng();
    const tilt = w * 0.5 * (rng() - 0.5);
    for (const [dy, style, lw] of [[0, "rgba(120,125,140,0.09)", w * 0.05], [w * 0.045, "rgba(255,255,255,0.8)", w * 0.04]] as const) {
      ctx.strokeStyle = style;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(w * 0.05, y + dy - tilt);
      ctx.quadraticCurveTo(w * 0.5, y + dy + w * 0.2 * (rng() - 0.5), w * 0.95, y + dy + tilt);
      ctx.stroke();
    }
  }
  // it turns down at its edges
  for (const [x0, x1] of [[0, w * 0.12], [w, w * 0.88]] as const) {
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, "rgba(120,125,140,0.16)");
    g.addColorStop(1, "rgba(120,125,140,0)");
    ctx.fillStyle = g;
    ctx.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), h);
  }
}

/** The lowest the hem hangs (at a corner's swag), as a multiple of the drop's length. */
const HEM_MAX = 1.1;
/** Above this fraction of the drop the cloth hangs straight (the words are there); below it the hem's shape takes over. */
const HEM_FREE = 0.7;

/**
 * How long the cloth hangs at u (-0.5 .. 0.5 across a drop `width` wide), as a multiple of the drop's length: a
 * scalloped hem (it rides up in each hollow between two of its `folds`), a little uneven, and a swag at each
 * corner (cornerA at u = -0.5, cornerB at u = 0.5; 0 for none), where a rectangular cloth's corner hangs lowest.
 * Between 0.91 and HEM_MAX.
 */
export function hemLength(u: number, width: number, folds: number, cornerA = 1, cornerB = 1): number {
  const hollow = 0.5 - 0.5 * Math.cos(2 * Math.PI * (u + 0.5) * folds);
  const swag = (d: number): number => Math.exp(-(((d * width) / 0.2) ** 2));
  return 1 - 0.07 * hollow + 0.02 * Math.sin(u * width * 5.8) + (HEM_MAX - 1.02) * (cornerA * swag(u + 0.5) + cornerB * swag(0.5 - u));
}

/** A drop of the cloth: a plane `width` wide whose top edge is at y = 0, hanging in soft folds to a scalloped hem (hemLength). */
function drapeGeometry(width: number, dropH: number, folds: number, cornerA: number, cornerB: number): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(width, dropH, Math.max(24, folds * 12), 24);
  geo.translate(0, -dropH / 2, 0); // the top edge at y = 0
  const pos = geo.attributes.position!;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) / width;
    const down = -pos.getY(i) / dropH; // 0 at the top edge, 1 at the hem
    if (down > HEM_FREE) pos.setY(i, -dropH * (HEM_FREE + ((down - HEM_FREE) / (1 - HEM_FREE)) * (hemLength(u, width, folds, cornerA, cornerB) - HEM_FREE)));
    // the folds stand out toward the viewer, the hollows fall back; deeper toward the hem
    pos.setZ(i, (Math.cos(2 * Math.PI * (u + 0.5) * folds) * 0.022 + Math.sin(u * 37.1) * 0.004) * (0.15 + down));
  }
  return geo;
}

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d", { willReadFrequently: true })!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// the cloth in the air: a grid (across the width, front edge to back edge) posed each frame by TableSetup.fly
const FLY_U = 30;
const FLY_V = 10;
const FLY_LIGHT = new THREE.Color("#f8f6f0"); // its top face
const FLY_SHADE = new THREE.Color("#d2cfc8"); // its underside, and the hollows of its folds
const FLY_EDGE = 0x7d8594; // the line round its edge
const FLY_EDGE_W = 0.022;

/**
 * The thrown cloth's shape at k (0 thrown .. 1 landed), a pure function: where the point (u, v) of the cloth is,
 * as [height above the table's top, sideways position as a fraction of the half-width from the cloth's own centre].
 * u: -1 .. 1 across the width; v: 0 the leading edge (it lands at the table's front) .. 1 the trailing edge (the
 * hands hold it). The leading edge is flung up and over and comes down in front; the middle balloons; the cloth
 * spreads sideways from a bundle; ripples run along it and die as it lands. At k = 1 it lies flat (height 0, full width).
 */
export function clothInFlight(u: number, v: number, k: number, bundle = 0.12): readonly [number, number] {
  const x = clamp01(k);
  const calm = 1 - smooth(span(x, 0.55, 1)); // 1 in the air, 0 landed
  const lead = 0.14 * (1 - smooth(span(x, 0.35, 0.8))) + 0.52 * easeOut(span(x, 0, 0.42)) * (1 - smooth(span(x, 0.36, 0.84)));
  const trail = (0.14 + 0.1 * Math.sin(Math.PI * span(x, 0, 0.5))) * (1 - smooth(span(x, 0.5, 1)));
  const air = Math.sin(Math.PI * x);
  const dome = 0.3 * air * Math.sin(Math.PI * v) * (1 - 0.55 * u * u);
  const lag = -0.2 * air * u * u * (1 - v) ** 1.5; // the leading corners trail behind the middle
  const ripple = (0.032 * Math.sin(7 * u + 11 * x + 3 * v) + 0.02 * Math.sin(13 * u - 9 * x + 5 * v)) * calm * (0.4 + 0.6 * span(x, 0, 0.2));
  const y = lerp(lead, trail, v) + dome + lag + ripple;
  const open = easeOut(span(x, 0, 0.7));
  const held = 1 - 0.4 * v * (1 - smooth(span(x, 0.25, 0.8))); // the held edge is gathered in the hands
  const flare = 1 + 0.05 * Math.sin(5 * v + 9 * x) * calm;
  return [y, u * lerp(bundle, 1, open) * held * flare];
}

type Puff = { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; rim: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | null; dir: THREE.Vector3; at: "table" | "sign" | "pack"; size: number };

// ----------------------------------------------------------------- the set-up
export class TableSetup implements CharacterRoutine {
  readonly character: FamilyCharacter;
  readonly text: string;
  readonly layout: SignTextLayout;
  /** The table's width (left to right), GLB units. */
  readonly width: number;
  /** The board's width and height, GLB units. */
  readonly board: { readonly width: number; readonly height: number };
  /** The character's spot (its feet, standing; it perches above it), viewport px. */
  readonly spot: ScreenPoint;
  /** Resolves true when the set-up is complete (the character perched), false if cancelled or packed first. */
  readonly done: Promise<boolean>;
  /** The form: with the walk on, or in place (Amendment 1). */
  readonly entrance: TableEntrance;
  /** The form's length, seconds: 7.0 with the walk on, 4.0 in place. */
  readonly seconds: number;
  /** The form's phases and when each begins, seconds from the start. */
  readonly phases: readonly { readonly phase: TablePhase; readonly t: number }[];
  private readonly walk: number; // seconds of walk before the set-up: 3.0, or 0 in place

  /** Seconds since the start. */
  t = 0;
  private packT = -1;
  private ended = false;
  private resolveDone!: (ok: boolean) => void;
  private packResolve: ((ok: boolean) => void) | null = null;
  private readonly removeHook: () => void;

  // the props (world): group at the spot, in GLB units
  readonly group = new THREE.Group();
  private readonly tableBody = new THREE.Group(); // origin: the hinge line at the seam, mid-top
  private readonly halfB = new THREE.Group(); // the right half, hinged at the seam
  private readonly legs: { pivot: THREE.Group; fold: number }[] = [];
  private readonly cloth = new THREE.Group();
  private readonly drape = new THREE.Group(); // pivot at the top front edge
  private drapeFront!: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private drapeBase!: Float32Array; // the drape's vertices, fully unrolled
  private drapeLen = -1;
  private readonly dropH: number; // the front drop's length, table edge to hem
  private roll!: THREE.Mesh;
  private drapeEnd!: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; // the drop over the right-hand end
  private drapeEndBase!: Float32Array;
  /** The three-quarter view: the props' parent, with a fixed matrix (the turn and the shear; see the header). */
  private readonly view = new THREE.Group();
  private readonly viewM = new THREE.Matrix4();
  private readonly viewInv = new THREE.Matrix4();
  /** The table's turn, radians, clockwise seen from above (VIEW_YAW; less for a long table). */
  readonly viewYaw: number;
  private readonly flying = new THREE.Group(); // the cloth in the air (it is the `cloth` group once landed)
  private flyGeo!: THREE.BufferGeometry;
  private edgeGeo!: THREE.BufferGeometry;
  private flyK = -1;
  private readonly sign = new THREE.Group(); // origin: the board's bottom-left, on the table
  private readonly puffs: Puff[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly textures: THREE.Texture[] = [];

  private readonly from: THREE.Vector3; // world, the walk's start
  private readonly spotWorld: THREE.Vector3;
  private readonly unit: number; // world units per GLB unit
  private readonly sidestep: boolean; // in place, but the set-up had to be moved to fit
  private readonly zLeft: number; // the table's left end (viewer's left), z
  private readonly zSignLeft: number; // the board's left edge, z
  private readonly half: number; // the character's widest point from its middle, z
  private readonly folded: number; // the table's length when it appears, as a fraction of its full length (1 unless the sign is long)
  private gazing = false; // the routine has the character's gaze
  /** The table top's mid-plane height, GLB units: taller for a small character, so the cloth's drop is DROP_MIN_PX long. */
  readonly topY: number;
  private readonly topSurface: number; // the top's upper face (the cloth lies on it)
  private readonly perchUp: number; // how far the hop onto the perch raises the root
  private readonly touched = new Map<THREE.Object3D, { q0: THREE.Quaternion; q1: THREE.Quaternion; p0: THREE.Vector3; p1: THREE.Vector3 }>();

  constructor(character: FamilyCharacter, opts: TableSetupOptions) {
    this.character = character;
    this.text = opts.text;
    const stage = character.stage;
    this.done = new Promise((r) => (this.resolveDone = r));
    this.entrance = opts.entrance ?? "walkOn";
    const inPlace = this.entrance === "inPlace";
    this.walk = inPlace ? 0 : TABLE_TIMING.walk;
    this.seconds = this.walk + TABLE_SETUP_SECONDS;
    this.phases = inPlace ? TABLE_SETUP_PHASES : TABLE_PHASES;

    // the sign's words, laid out at >= 14 px on screen (sign-text.ts)
    const measure = opts.measure ?? canvasMeasure(document.createElement("canvas").getContext("2d")!);
    const cellPx = TABLE_SIGN_CELL * character.screenUnitPixels;
    this.layout = layoutSignText(opts.text, measure, { ...TABLE_SIGN_TEXT, ...opts.textOptions, cellPx });
    this.board = { width: this.layout.cols * TABLE_SIGN_CELL, height: this.layout.rows * TABLE_SIGN_CELL };

    // the table's height: the cloth's front drop (all but LEGS_BARE of the height) must be DROP_MIN_PX long on screen
    this.topY = Math.min(TOP_Y_MAX, Math.max(TOP_Y_MIN, DROP_MIN_PX / character.screenUnitPixels / (1 - LEGS_BARE) - TOP_T / 2 - CLOTH_T));
    this.topSurface = this.topY + TOP_T / 2;
    this.dropH = (this.topSurface + CLOTH_T) * (1 - LEGS_BARE);
    this.perchUp = this.topSurface - PERCH_UNDER - HIPS_Y;

    // widths: the character's widest point decides where the board may start
    const b = character.manifest.bounds;
    const half = Math.max(Math.abs(b.min[2]!), Math.abs(b.max[2]!));
    this.half = half;
    this.zLeft = half + LEFT_MARGIN;
    // (the turn is settled on a first estimate of the width, then the board is placed along the turned table so
    // that on screen its left edge is SIGN_GAP past the character's widest point)
    const backX = TABLE_X - DEPTH / 2; // the top's back edge: the view's pivot
    const yaw = Math.min(VIEW_YAW, Math.asin(Math.min(1, VIEW_SWING / Math.max(MIN_WIDTH, this.zLeft + half + SIGN_GAP + this.board.width + RIGHT_MARGIN))));
    this.viewYaw = yaw;
    const signNear = -((half + SIGN_GAP + (SIGN_X - backX) * Math.sin(yaw)) / Math.cos(yaw)); // the board's left edge, along the table
    const natural = this.zLeft - signNear + this.board.width + RIGHT_MARGIN;
    this.width = Math.max(MIN_WIDTH, natural);
    // a short sign on the minimum table stands a little further along, not hard against the character
    this.zSignLeft = signNear - Math.min(0.3, (this.width - natural) / 2);
    this.folded = Math.min(1, (2 * FOLDED_MAX) / this.width);
    // the view: turn about the vertical through the back edge in front of the character, then shear depth into screen-down
    const shear = new THREE.Matrix4().set(1, 0, 0, 0, -VIEW_DROP, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
    this.viewM.makeTranslation(backX, 0, 0).multiply(shear).multiply(new THREE.Matrix4().makeRotationY(-yaw)).multiply(new THREE.Matrix4().makeTranslation(-backX, 0, 0));
    this.viewInv.copy(this.viewM).invert();
    this.view.matrixAutoUpdate = false;
    this.view.matrix.copy(this.viewM);
    this.group.add(this.view);

    // where the character stands. With the walk on: the set-up (the table's
    // left end to its right end) centred on opts.centre. In place: where it
    // stands now. Either way kept on the stage (moved the least that fits).
    const px = character.screenUnitPixels;
    // (as drawn: the turned table's front-left corner is its leftmost point, its back-right corner its rightmost)
    const leftPx = (this.zLeft * Math.cos(yaw) + DEPTH * Math.sin(yaw)) * px; // left of the spot
    const rightPx = (this.width - this.zLeft) * Math.cos(yaw) * px; // right of the spot
    const wasOff = character.offstage;
    const stood = character.footPoint();
    const centre = opts.centre ?? { x: stage.width / 2, y: stood.y };
    let x = inPlace ? stood.x : centre.x - (rightPx - leftPx) / 2;
    const lo = Math.max(0, opts.within?.left ?? 0) + leftPx + 8;
    const hi = Math.min(stage.width, opts.within?.right ?? stage.width) - rightPx - 8;
    x = Math.min(Math.max(x, lo), Math.max(lo, hi));
    this.spot = { x, y: inPlace ? stood.y : centre.y };

    character.beginRoutine(this);
    character.model.updateMatrixWorld(true);
    this.unit = character.model.getWorldScale(new THREE.Vector3()).x;
    this.spotWorld = stage.worldFromScreen(this.spot.x, this.spot.y);
    const startPx = inPlace ? stood : (opts.from ?? (wasOff ? null : stood));
    // off the right edge: just out of sight, whichever way the character is turned
    const reach = Math.max(half, Math.abs(b.min[0]!), Math.abs(b.max[0]!)) * px + 16;
    this.from = stage.worldFromScreen(startPx?.x ?? stage.width + reach, startPx?.y ?? this.spot.y);
    character.root.position.copy(this.from);
    this.sidestep = inPlace && Math.abs(this.spot.x - stood.x) > 0.5;

    this.build(opts.cloth ?? CLOTH_TEXT);
    this.group.position.copy(this.spotWorld);
    this.group.scale.setScalar(this.unit);
    stage.scene.add(this.group);

    if (character.reducedMotion) this.t = this.seconds; // the end pose at once
    if (!inPlace || this.sidestep) character.setBase("travel", 0.15);
    this.removeHook = character.addPoseHook((dt) => this.frame(dt));
    this.frame(0);
  }

  // ------------------------------------------------------------- build
  private mat<M extends THREE.Material>(m: M): M {
    this.materials.push(m);
    return m;
  }

  private build(words: string): void {
    const W = this.width;
    // the top: moulded plastic, a raised border and a few ribs (it is seen face-on while the table stands on its edge)
    // (BoxGeometry's +y face: u runs front to back, v along the width)
    const topTex = canvasTexture(128, Math.round((128 * (W / 2)) / DEPTH), (c, w, h) => {
      c.fillStyle = "#d9d3c4";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "#b0a896";
      c.lineWidth = w * 0.05;
      c.strokeRect(w * 0.08, w * 0.08, w * 0.84, h - w * 0.16);
      c.strokeStyle = "rgba(255,255,255,0.6)";
      c.lineWidth = w * 0.02;
      c.strokeRect(w * 0.125, w * 0.125, w * 0.75, h - w * 0.25);
    });
    this.textures.push(topTex);
    const top = this.mat(new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.75 }));
    const under = this.mat(new THREE.MeshStandardMaterial({ color: 0x8e95a1, roughness: 0.8 }));
    const rim = this.mat(new THREE.MeshStandardMaterial({ color: 0x5b6270, roughness: 0.6 }));
    const metal = this.mat(new THREE.MeshStandardMaterial({ color: 0x3f4551, roughness: 0.45, metalness: 0.3 }));
    // BoxGeometry's material groups: +x, -x, +y (the top), -y (the underside), +z, -z
    const slab = [rim, rim, top, under, rim, rim];
    // the body's origin: the seam, at the top's mid-plane; the left half spans z 0..W/2
    const halfGeo = new THREE.BoxGeometry(DEPTH, TOP_T, W / 2);
    const halfA = new THREE.Mesh(halfGeo, slab);
    halfA.position.set(0, 0, W / 4);
    this.tableBody.add(halfA);
    const bMesh = new THREE.Mesh(halfGeo, slab);
    bMesh.position.set(0, -TOP_T / 2, -W / 4);
    this.halfB.position.set(0, TOP_T / 2, 0); // hinged at the top surface: it folds over onto the left half
    this.halfB.add(bMesh);
    this.tableBody.add(this.halfB);
    // a rail under each long edge of each half
    const railGeo = new THREE.BoxGeometry(0.03, APRON, W / 2 - 0.02);
    for (const sx of [-1, 1]) {
      const a = new THREE.Mesh(railGeo, rim);
      a.position.set(sx * (DEPTH / 2 - 0.015), -TOP_T / 2 - APRON / 2, W / 4);
      this.tableBody.add(a);
      const b2 = new THREE.Mesh(railGeo, rim);
      b2.position.set(sx * (DEPTH / 2 - 0.015), -TOP_T - APRON / 2, -W / 4);
      this.halfB.add(b2);
    }
    // legs: a U-frame near each outer end, hinged under the top
    const legLen = this.topY - TOP_T / 2 - LEG_R;
    const legGeo = new THREE.CylinderGeometry(LEG_R, LEG_R, legLen, 8);
    const barGeo = new THREE.CylinderGeometry(LEG_R, LEG_R, DEPTH - 0.16, 8);
    const frame = (parent: THREE.Object3D, z: number, y: number, fold: number) => {
      const pivot = new THREE.Group();
      pivot.position.set(0, y, z);
      for (const sx of [-1, 1]) {
        const leg = new THREE.Mesh(legGeo, metal);
        leg.position.set(sx * (DEPTH / 2 - 0.08), -legLen / 2, 0);
        pivot.add(leg);
      }
      for (const k of [0.45, 1]) {
        const bar = new THREE.Mesh(barGeo, metal);
        bar.rotation.z = Math.PI / 2;
        bar.position.set(0, -legLen * k + LEG_R, 0);
        pivot.add(bar);
      }
      pivot.name = "table_leg_frame";
      parent.add(pivot);
      this.legs.push({ pivot, fold });
    };
    frame(this.tableBody, W / 2 - LEG_IN, -TOP_T / 2 - LEG_R, Math.PI / 2); // folds toward the seam (-z)
    frame(this.halfB, -W / 2 + LEG_IN, -TOP_T - LEG_R, -Math.PI / 2); // in halfB's frame: folds toward +z
    this.tableBody.name = "table_body";
    this.view.add(this.tableBody);

    // the cloth: a sheet over the top, a drop down the front (painted) and one over the right-hand end, which
    // the turn shows. Unlit (as the sign's face is), so the white stays white and the paint its own dull red;
    // the three faces differ a little in tone (the top lightest, the end in shade), so the cloth reads as a solid.
    const dW = W + 2 * CLOTH_OVER;
    const dD = DEPTH + 2 * CLOTH_OVER;
    const dropH = this.dropH;
    const folds = Math.max(4, Math.round(dW / 0.62)); // soft vertical folds along the front
    // (BoxGeometry's +y face: u runs front to back, v along the width)
    const topTexC = canvasTexture(Math.round(128 * dD), Math.round(Math.min(2048, 128 * dW)), (c, w, h) => paintClothTop(c, w, h));
    this.textures.push(topTexC);
    const clothSide = this.mat(new THREE.MeshBasicMaterial({ color: 0xe9e5dc }));
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(dD, CLOTH_T, dW), [clothSide, clothSide, this.mat(new THREE.MeshBasicMaterial({ map: topTexC })), clothSide, clothSide, clothSide]);
    sheet.name = "table_cloth_top";
    sheet.position.set(0, CLOTH_T / 2 + 0.003, 0);
    this.cloth.add(sheet);
    const tex = canvasTexture(Math.round(Math.min(4096, 256 * dW)), Math.round(256 * dropH), (c, w, h) => paintCloth(c, w, h, words, CLOTH_INK, folds));
    this.textures.push(tex);
    const clothMat = this.mat(new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
    const front = new THREE.Mesh(drapeGeometry(dW, dropH, folds, 1, 1), clothMat);
    this.drapeBase = (front.geometry.attributes.position!.array as Float32Array).slice();
    front.name = "table_cloth_front";
    front.rotation.y = Math.PI / 2; // face +X (the viewer); the plane's +x runs to -z, the viewer's right
    this.drapeFront = front;
    this.drape.position.set(DEPTH / 2 + CLOTH_OVER, CLOTH_T, 0);
    this.drape.add(front);
    // the roll at the hem while the drape unrolls
    this.roll = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, dW, 12), this.mat(new THREE.MeshBasicMaterial({ color: 0xe4e0d6 })));
    this.roll.rotation.x = Math.PI / 2;
    this.drape.add(this.roll);
    this.cloth.add(this.drape);
    // the end drop: plain cloth, in shade; its front corner hangs with the front drop's (the corner's swag)
    const endTex = canvasTexture(Math.round(256 * dD), Math.round(256 * dropH), (c, w, h) => paintClothEnd(c, w, h));
    this.textures.push(endTex);
    const end = new THREE.Mesh(drapeGeometry(dD, dropH, 1, 1, 0.5), this.mat(new THREE.MeshBasicMaterial({ map: endTex, side: THREE.DoubleSide })));
    this.drapeEndBase = (end.geometry.attributes.position!.array as Float32Array).slice();
    end.name = "table_cloth_end";
    end.rotation.y = Math.PI; // face -Z (the viewer's right); the plane's +x runs to -x, front to back
    end.position.set(0, CLOTH_T, -dW / 2);
    this.drapeEnd = end;
    this.cloth.add(end);
    this.cloth.position.set(TABLE_X, this.topSurface, this.zLeft - W / 2);
    this.view.add(this.cloth);

    // the cloth in the air: a grid posed each frame (fly), shaded by its folds, with a darker line round its edge
    {
      const n = (FLY_U + 1) * (FLY_V + 1);
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      const idx: number[] = [];
      for (let j = 0; j < FLY_V; j++)
        for (let i = 0; i < FLY_U; i++) {
          const a = j * (FLY_U + 1) + i;
          idx.push(a, a + 1, a + FLY_U + 1, a + 1, a + FLY_U + 2, a + FLY_U + 1);
        }
      g.setIndex(idx);
      this.flyGeo = g;
      const sheetMesh = new THREE.Mesh(g, this.mat(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
      sheetMesh.frustumCulled = false;
      const m = 2 * (FLY_U + FLY_V); // the points round the edge
      const e = new THREE.BufferGeometry();
      e.setAttribute("position", new THREE.BufferAttribute(new Float32Array(m * 2 * 3), 3));
      const eidx: number[] = [];
      for (let i = 0; i < m; i++) {
        const a = 2 * i;
        const b2 = 2 * ((i + 1) % m);
        eidx.push(a, a + 1, b2, a + 1, b2 + 1, b2);
      }
      e.setIndex(eidx);
      this.edgeGeo = e;
      const edgeMesh = new THREE.Mesh(e, this.mat(new THREE.MeshBasicMaterial({ color: FLY_EDGE, side: THREE.DoubleSide })));
      edgeMesh.frustumCulled = false;
      this.flying.add(sheetMesh, edgeMesh);
      this.flying.name = "table_cloth_flying";
      this.flying.visible = false;
      this.view.add(this.flying);
    }

    // the sign: a board leaning back on the table, the words on its front
    const { width: bw, height: bh } = this.board;
    const edge = this.mat(new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.8 }));
    const faceTex = contentTexture(drawSignText(this.layout), this.layout.cols * 128, this.layout.rows * 128, { background: "#fffdf6", ink: "#1d2433", border: 10, flipY: true });
    this.textures.push(faceTex);
    const face = this.mat(new THREE.MeshBasicMaterial({ map: faceTex }));
    const back = this.mat(new THREE.MeshStandardMaterial({ color: 0xe9e4d6, roughness: 0.9 }));
    // BoxGeometry groups: +x (front, toward the viewer), -x, +y, -y, +z, -z;
    // on the +x face u runs along -z (the viewer's left to right), so the words read
    const boardMesh = new THREE.Mesh(new THREE.BoxGeometry(SIGN_THICK, bh, bw), [face, back, edge, edge, edge, edge]);
    boardMesh.name = "table_sign_board";
    boardMesh.position.set(0, bh / 2, -bw / 2);
    const lean = new THREE.Group();
    lean.rotation.z = SIGN_TILT; // top away from the viewer
    lean.add(boardMesh);
    // a prop behind, so it stands
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.02, bh * 0.8, 0.06), edge);
    strut.position.set(-bh * 0.22, bh * 0.38, -bw / 2);
    strut.rotation.z = -0.35;
    this.sign.add(lean, strut);
    this.sign.userData.board = boardMesh;
    this.view.add(this.sign);

    // puffs and sparks: the magic of appearing (and of going)
    const puffGeo = new THREE.SphereGeometry(0.1, 12, 8);
    const sparkGeo = new THREE.OctahedronGeometry(0.07);
    const rng = seeded(11);
    const kinds: Puff["at"][] = [...Array<Puff["at"]>(12).fill("table"), ...Array<Puff["at"]>(9).fill("sign"), ...Array<Puff["at"]>(12).fill("pack")];
    kinds.forEach((at, i) => {
      const spark = i % 3 === 2;
      const a = rng() * Math.PI * 2;
      const dir = new THREE.Vector3(0.25 * rng(), Math.sin(a), Math.cos(a)).multiplyScalar(0.55 + 0.45 * rng());
      const m = this.mat(new THREE.MeshBasicMaterial({ color: spark ? 0xf2b632 : 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
      const mesh = new THREE.Mesh(spark ? sparkGeo : puffGeo, m);
      mesh.renderOrder = 3;
      let rim: Puff["rim"] = null;
      if (!spark) {
        // a soft grey edge, so a white puff shows on a pale page
        rim = new THREE.Mesh(puffGeo, this.mat(new THREE.MeshBasicMaterial({ color: 0x93a1b5, transparent: true, opacity: 0, depthWrite: false, side: THREE.BackSide })));
        rim.scale.setScalar(1.12);
        rim.renderOrder = 2;
        mesh.add(rim);
      }
      if (spark) mesh.scale.set(0.5, 1.6, 1);
      mesh.visible = false;
      this.group.add(mesh);
      this.puffs.push({ mesh, rim, dir, at, size: 0.7 + 0.6 * rng() });
    });
  }

  // ------------------------------------------------------------- pose
  /** How far along from its start to its spot the character is at time t, 0..1: the walk on, or in place a sidestep. */
  private progress(t: number): number {
    if (this.walk > 0) return walkProgress(t / this.walk);
    return this.sidestep ? smooth(span(t, 0, SIDESTEP_SECONDS)) : 1;
  }

  /** A point in the set-up's frame (GLB units at the spot) in world space. */
  private local(p: THREE.Vector3): THREE.Vector3 {
    return p.clone().multiplyScalar(this.unit).add(this.spotWorld);
  }

  private bone(name: string): THREE.Object3D {
    return this.character.model.getObjectByName(name)!;
  }

  /** Before posing a bone this frame: if the clips did not pose it since last frame, take last frame's pose off. */
  private untouch(): void {
    for (const [bone, s] of this.touched) {
      if (bone.quaternion.equals(s.q1)) bone.quaternion.copy(s.q0);
      if (bone.position.equals(s.p1)) bone.position.copy(s.p0);
    }
    this.touched.clear();
  }

  /**
   * Pose the cloth in the air at k (0 thrown .. 1 landed): clothInFlight gives each point's height and sideways
   * place; front to back it already spans the table. It is seen from the front only, so what shows is its outline
   * (height against width), its shading (the underside where it rises toward the viewer, the hollows of its
   * ripples) and the line round its edge.
   */
  private fly(k: number, lift: number): void {
    if (Math.abs(k - this.flyK) < 1e-6) return;
    this.flyK = k;
    const W = this.width;
    const dW = W + 2 * CLOTH_OVER;
    const seam = this.zLeft - W / 2;
    const zc = lerp(0, seam, easeOut(span(k, 0, 0.7)));
    const bundle = Math.min(0.3, 0.7 / dW);
    const y0 = this.topSurface + CLOTH_T + lift;
    const xFront = TABLE_X + DEPTH / 2 + CLOTH_OVER + 0.02;
    const xBack = TABLE_X - DEPTH / 2 - CLOTH_OVER;
    const pos = this.flyGeo.attributes.position as THREE.BufferAttribute;
    const col = this.flyGeo.attributes.color as THREE.BufferAttribute;
    const at = (i: number, j: number) => j * (FLY_U + 1) + i;
    const ys: number[] = [];
    const zs: number[] = [];
    for (let j = 0; j <= FLY_V; j++)
      for (let i = 0; i <= FLY_U; i++) {
        const [y, z] = clothInFlight((2 * i) / FLY_U - 1, j / FLY_V, k, bundle);
        ys.push(y0 + y);
        zs.push(zc - z * (dW / 2)); // u = -1 is the viewer's left (+z)
        pos.setXYZ(at(i, j), lerp(xFront, xBack, j / FLY_V), y0 + y, zc - z * (dW / 2));
      }
    const c = new THREE.Color();
    for (let j = 0; j <= FLY_V; j++)
      for (let i = 0; i <= FLY_U; i++) {
        // rising toward the viewer: its underside shows; and the side of each ripple away from the light
        const dv = (ys[at(i, Math.max(0, j - 1))]! - ys[at(i, Math.min(FLY_V, j + 1))]!) / ((xFront - xBack) * (2 / FLY_V));
        const i0 = Math.max(0, i - 1);
        const i1 = Math.min(FLY_U, i + 1);
        const du = (ys[at(i1, j)]! - ys[at(i0, j)]!) / Math.max(1e-4, Math.abs(zs[at(i1, j)]! - zs[at(i0, j)]!));
        const shade = clamp01(0.75 * smooth(clamp01(dv * 1.4 + 0.15)) + 0.3 * clamp01(du * 0.5 + 0.1) + 0.12 * (j / FLY_V));
        c.copy(FLY_LIGHT).lerp(FLY_SHADE, shade);
        col.setXYZ(at(i, j), c.r, c.g, c.b);
      }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    // the edge: a ribbon round the outline as seen from the front (in y and z), a hair behind the cloth
    const ring: number[] = [];
    for (let i = 0; i <= FLY_U; i++) ring.push(at(i, 0));
    for (let j = 1; j <= FLY_V; j++) ring.push(at(FLY_U, j));
    for (let i = FLY_U - 1; i >= 0; i--) ring.push(at(i, FLY_V));
    for (let j = FLY_V - 1; j >= 1; j--) ring.push(at(0, j));
    const ep = this.edgeGeo.attributes.position as THREE.BufferAttribute;
    const m = ring.length;
    let cy = 0;
    let cz = 0;
    for (const r of ring) {
      cy += ys[r]! / m;
      cz += zs[r]! / m;
    }
    for (let n = 0; n < m; n++) {
      const a = ring[(n + m - 1) % m]!;
      const b = ring[(n + 1) % m]!;
      const r = ring[n]!;
      // the outline's normal in the picture plane, turned outward
      let ny = -(zs[b]! - zs[a]!);
      let nz = ys[b]! - ys[a]!;
      const len = Math.hypot(ny, nz);
      if (len < 1e-6) {
        ny = ys[r]! - cy;
        nz = zs[r]! - cz;
      }
      const l2 = Math.hypot(ny, nz) || 1;
      ny /= l2;
      nz /= l2;
      if (ny * (ys[r]! - cy) + nz * (zs[r]! - cz) < 0) {
        ny = -ny;
        nz = -nz;
      }
      const x = pos.getX(r) - 0.004;
      ep.setXYZ(2 * n, x, ys[r]! - ny * FLY_EDGE_W * 0.3, zs[r]! - nz * FLY_EDGE_W * 0.3);
      ep.setXYZ(2 * n + 1, x, ys[r]! + ny * FLY_EDGE_W, zs[r]! + nz * FLY_EDGE_W);
    }
    ep.needsUpdate = true;
  }

  /** Unroll the drops to `len` below the table's edge: what is still rolled up is gathered at the hem. */
  private unrollTo(len: number): void {
    if (Math.abs(len - this.drapeLen) < 1e-5) return;
    this.drapeLen = len;
    const k = Math.min(1, len / this.dropH);
    for (const [mesh, base] of [[this.drapeFront, this.drapeBase], [this.drapeEnd, this.drapeEndBase]] as const) {
      const pos = mesh.geometry.attributes.position!;
      for (let i = 0; i < pos.count; i++) {
        const y = base[i * 3 + 1]!;
        const hung = y >= -len;
        pos.setY(i, hung ? y : -len);
        pos.setZ(i, hung ? base[i * 3 + 2]! * k : 0);
      }
      pos.needsUpdate = true;
      mesh.geometry.computeBoundingBox();
      mesh.geometry.computeBoundingSphere();
    }
  }

  /** A point of the props (in the set-up's frame, before the view) where it is drawn: through the view's turn and shear. */
  private seen(p: THREE.Vector3): THREE.Vector3 {
    return p.clone().applyMatrix4(this.viewM);
  }

  private frame(dt: number): void {
    if (this.ended) return;
    if (this.packT >= 0) this.packT += dt;
    else this.t = Math.min(this.seconds, this.t + dt);
    const c = this.character;
    const t = this.t;
    const T1 = this.walk;
    const T2 = T1 + TABLE_TIMING.table;
    const tr = t - T1; // time into the table phase
    const sr = t - T2; // time into the sign-and-perch phase
    const packing = this.packT >= 0;
    const pk = packing ? smooth(span(this.packT, 0.0, PACK_SECONDS * 0.75)) : 0; // 0 -> 1: the character back on its feet
    const gone = packing ? easeIn(span(this.packT, 0.04, PACK_SECONDS * 0.7)) : 0; // 0 -> 1: the props shrinking away
    const W = this.width;
    const seam = this.zLeft - W / 2;

    // ---- the root: the walk; then a lean toward the sign, and the hop onto the perch
    const w = this.progress(t);
    const hop = span(sr, HOP[0], HOP[1]);
    const up = this.perchUp * smooth(hop) + 0.2 * Math.sin(Math.PI * hop) - 0.05 * wobble(span(sr, HOP[1], HOP[1] + 0.5), 1.5);
    const packHop = packing ? 0.12 * Math.sin(Math.PI * span(this.packT, 0, PACK_SECONDS * 0.75)) : 0;
    const lean = LEAN * smooth(span(sr, HOP[1] - 0.12, HOP[1] + 0.12)) * (1 - smooth(span(sr, SHOVE[1], SHOVE[1] + 0.3))) * (1 - pk);
    const rootY = up * (1 - pk) + packHop;
    // the root stays on the ground (it is the foot point, FamilyCharacter.footPoint): the hop lifts the hips
    c.root.position.lerpVectors(this.from, this.spotWorld, w);
    c.root.rotation.x = -lean; // toward the viewer's right
    this.untouch();
    const arms = ["L", "R"] as const;
    const hips = this.bone("hips");
    const chain = arms.map((h) => [this.bone(`arm_upper_${h}`), this.bone(`arm_lower_${h}`), c.grip(h)] as const);
    const slides = arms.map((h) => c.manifest.telescope.nodes[h].map((n) => this.bone(n)));
    const legBones = arms.map((h) => [this.bone(`leg_upper_${h}`), this.bone(`leg_lower_${h}`)] as const);
    const all = [hips, ...chain.flatMap((x) => [x[0], x[1]]), ...legBones.flatMap((x) => [x[0], x[1]]), ...slides.flat()];
    const before = all.map((b) => ({ q0: b.quaternion.clone(), p0: b.position.clone() }));
    hips.position.y += rootY; // GLB units: the root bone above the hips keeps +Y up at scale 1
    const walkFor = T1 > 0 ? T1 : this.sidestep ? SIDESTEP_SECONDS : 0;
    const walking = t < walkFor && !packing;
    c.setRoutineMoving(walking);
    if (walking) {
      // with the walk on it turns to the front as it arrives; a sidestep is made facing the front
      c.faceToward(T1 > 0 && t < T1 - 0.34 ? this.spot.x : c.footPoint().x);
      const travel = c.actions.travel;
      if (travel) {
        // the travel clip's steps are short (0.5 GLB units a cycle): quick little steps, slower as it brakes
        const h = 1 / 60;
        const pxPerS = ((this.progress(t + h) - this.progress(t - h)) / (2 * h)) * this.from.distanceTo(this.spotWorld) * c.stage.pixelsPerUnit;
        travel.timeScale = Math.min(2.2, Math.max(0.6, pxPerS / (130 * Math.sqrt(c.scale))));
      }
    } else if (!this.settledBase) {
      this.settledBase = true;
      c.faceToward(c.footPoint().x);
      c.setBase("idle", 0.3);
    }
    c.root.updateMatrixWorld(true);

    // ---- the table: it appears folded, standing on its front edge; opens; is tipped flat with a toss; lands
    const appear = backOut(span(tr, TABLE_AT, TABLE_AT + 0.3));
    const unfold = backOut(span(tr, 0.55, 1.08), 1.1);
    const tip = smooth(span(tr, 1.0, 1.42));
    const legs = backOut(span(tr, 1.2, 1.58), 1.6);
    const drop = easeIn(span(tr, 1.44, LAND));
    const thump = 0.03 * wobble(span(tr, LAND, LAND + 0.32), 1.5);
    const shrink = Math.max(1e-4, 1 - gone);
    const tableScale = Math.max(1e-4, appear) * shrink;
    // a long table (a long sign) appears FOLDED_MAX wide and grows to its length as it opens, from its left end
    const long = lerp(this.folded, 1, smooth(span(tr, 0.5, 1.12)));
    const seamNow = this.zLeft - (W / 2) * long;
    this.tableBody.position.set(
      lerp(STAND_X, TABLE_X, tip),
      lerp(DEPTH / 2 + 0.012, this.topY, tip) + TOSS * Math.sin((Math.PI / 2) * tip) * (1 - drop) + thump + 0.35 * gone,
      seamNow + (W / 4) * long * (1 - Math.min(1, appear)), // it pops from the folded panel's centre
    );
    this.tableBody.rotation.set(0.07 * wobble(span(tr, TABLE_AT, TABLE_AT + 0.5), 1.5), 0, -(Math.PI / 2) * (1 - tip));
    this.tableBody.scale.set(tableScale, tableScale, tableScale * long);
    this.tableBody.visible = tr >= TABLE_AT && gone < 1;
    this.halfB.rotation.x = Math.PI * (1 - unfold);
    for (const l of this.legs) l.pivot.rotation.x = l.fold * (1 - legs);

    // ---- the cloth: thrown from the hands, it billows up and over, spreads and settles; then the drape unrolls
    const fall = span(tr, FLY[0], FLY[1]);
    const unroll = easeOut(span(tr, UNROLL[0], UNROLL[1]));
    this.flying.visible = fall > 0 && fall < 1 && !packing;
    if (this.flying.visible) this.fly(fall, thump);
    this.cloth.visible = fall >= 1 && gone < 1;
    this.cloth.position.set(TABLE_X, this.topSurface + thump + 0.35 * gone, seam);
    this.cloth.scale.setScalar(shrink);
    const hemMax = this.dropH * HEM_MAX; // the corners' swags hang lower than the rest
    const hem = Math.min(hemMax, hemMax * (0.06 + 0.94 * unroll) * (1 + 0.035 * wobble(span(tr, UNROLL[1] - 0.04, UNROLL[1] + 0.3), 1.5)));
    this.unrollTo(hem);
    const rollR = 0.07 * (1 - unroll);
    this.roll.visible = rollR > 0.002;
    this.roll.position.set(rollR, -Math.min(hem, this.dropH), 0);
    this.roll.scale.set(Math.max(1e-4, rollR), 1, Math.max(1e-4, rollR));

    // ---- the sign: it appears in the left hand (the viewer's right), rides the hop, is set down, and shoved along
    const signTop = this.topSurface + CLOTH_T + 0.004;
    const bh = this.board.height;
    const gripUp = Math.min(0.24, bh * 0.45); // where on its left edge the hand holds it
    // (as drawn, `seen`: the carry is beside the character, which the view does not turn; the table's places are in the view)
    const home = this.seen(new THREE.Vector3(SIGN_X, signTop, this.zSignLeft)); // the board's bottom-left corner, placed
    const setDown = this.seen(new THREE.Vector3(SIGN_X, signTop, this.zSignLeft + SIGN_SHOVE));
    // carried: at the hand, out to the side of the body, wherever the hop has it
    // (clear of the head: beyond the character's widest point; and above the table's back edge, so the table does not hide it)
    const carried = new THREE.Vector3(setDown.x, Math.max(SHOULDER_Y + 0.08 - gripUp, setDown.y + VIEW_DROP * DEPTH * 0.6 + 0.05) + rootY, -(this.half + CARRY_OUT));
    const carried0 = carried.clone();
    const place = smooth(span(sr, HOP[1] - 0.2, HOP[1] + 0.02));
    const shove = easeOut(span(sr, SHOVE[0], SHOVE[1]));
    const origin = carried.lerp(setDown, place).lerp(home, shove);
    origin.y += 0.1 * Math.sin(Math.PI * place) + 0.35 * gone;
    const grow = lerp(0.35, 1, smooth(span(sr, SIGN_AT + 0.08, HOP[0] + 0.2))) * backOut(span(sr, SIGN_AT, SIGN_AT + 0.2));
    const s = Math.max(1e-4, grow * shrink);
    // while it is small it is held by the same point of its edge
    const signAt = new THREE.Vector3(origin.x, origin.y + gripUp * (1 - grow), origin.z); // as drawn
    this.sign.position.copy(signAt).applyMatrix4(this.viewInv);
    this.sign.scale.setScalar(s);
    const rock = wobble(span(sr, HOP[1], HOP[1] + 0.45), 1.5);
    // carried, its far end is held up (a little: its near top corner must stay clear of the head); set down, it comes level
    this.sign.rotation.set(Math.min(0.26, 0.13 / bh) * (1 - place) * smooth(span(sr, SIGN_AT, SIGN_AT + 0.3)) - 0.07 * rock, 0, -0.05 * wobble(span(sr, SHOVE[1] - 0.05, SHOVE[1] + 0.3), 1.5));
    this.sign.visible = sr >= SIGN_AT && gone < 1;
    const grip = new THREE.Vector3(HAND_X, signAt.y + gripUp * grow, signAt.z + 0.05);

    // ---- puffs
    const puffAt = {
      table: { k: span(tr, TABLE_AT - 0.04, TABLE_AT + 0.46), o: this.seen(new THREE.Vector3(STAND_X + 0.15, DEPTH / 2, this.zLeft - (W / 4) * this.folded)), r: new THREE.Vector3(1, 0.7, Math.min(1.6, (W / 4) * this.folded + 0.2)) },
      sign: { k: span(sr, SIGN_AT - 0.04, SIGN_AT + 0.4), o: new THREE.Vector3(SIGN_X + 0.1, carried0.y + gripUp, carried0.z - 0.08), r: new THREE.Vector3(1, 0.5, 0.5) },
      pack: { k: packing ? span(this.packT, 0.12, PACK_SECONDS) : 0, o: this.seen(new THREE.Vector3(STAND_X + 0.15, this.topY * 0.8, seam)), r: new THREE.Vector3(1, 0.8, Math.min(2.2, W / 3)) },
    };
    for (const p of this.puffs) {
      const { k, o, r } = puffAt[p.at];
      const m = p.mesh;
      m.visible = k > 0 && k < 1;
      if (!m.visible) continue;
      const e = easeOut(k);
      m.position.set(o.x + p.dir.x * r.x * e, o.y + p.dir.y * r.y * e, o.z + p.dir.z * r.z * e);
      const size = p.size * (0.5 + 1.1 * e) * (p.rim ? 1 : 1 - 0.6 * k);
      if (p.rim) m.scale.setScalar(size);
      else {
        m.scale.set(0.45 * size, 1.5 * size, size);
        m.rotation.x = k * 2 + p.dir.z * 3;
      }
      m.material.opacity = 0.95 * (1 - k * k);
      if (p.rim) p.rim.material.opacity = 0.7 * (1 - k * k);
    }

    // ---- the body over the clips: legs into a seat, arms by IK (with the telescope's slide)
    // the seat: thighs forward, shins down (behind the cloth; seen only from the side)
    const seat = smooth(hop) * (1 - pk);
    if (seat > 0) {
      const axis = new THREE.Vector3(0, 0, 1).applyQuaternion(c.root.quaternion);
      const turn = (bone: THREE.Object3D, angle: number) => {
        const q = new THREE.Quaternion().setFromAxisAngle(axis, angle);
        const world = bone.getWorldQuaternion(new THREE.Quaternion());
        const parent = bone.parent!.getWorldQuaternion(new THREE.Quaternion());
        bone.quaternion.copy(parent.invert().multiply(q.multiply(world)));
        bone.updateMatrixWorld(true);
      };
      for (const [upper, lower] of legBones) {
        turn(upper, (Math.PI / 2) * seat);
        turn(lower, (-Math.PI / 2) * seat);
      }
    }

    // where each hand goes, in the set-up's frame (z: +ve is the character's right hand's side)
    const body = this.tableBody;
    const a = body.rotation.z;
    // the edge nearest the character, its top (in the set-up's frame; the hands go to where it is drawn)
    const backEdge = new THREE.Vector3(body.position.x - (DEPTH / 2) * Math.cos(a) - (TOP_T / 2) * Math.sin(a), body.position.y + (DEPTH / 2) * Math.sin(-a) + (TOP_T / 2) * Math.cos(a), 0);
    const fling = Math.sin(Math.PI * span(tr, LAND, FLY[0] + 0.3)); // up and over, throwing the cloth
    const restEdge = new THREE.Vector3(TABLE_X - DEPTH / 2, this.topSurface + CLOTH_T, 0); // the cloth on the top's back edge
    for (const [i, h] of arms.entries()) {
      const side = h === "L" ? -1 : 1;
      // at rest: on the table's back edge, where it is drawn at that hand (the edge runs down to the viewer's right)
      const rest = new THREE.Vector3(HAND_X + 0.04, this.seen(restEdge.setZ(side * 0.44)).y + 0.1, side * 0.44);
      // the table phase: steady its top edge, follow it as it tips, throw the cloth
      let p = new THREE.Vector3(HAND_X + 0.06 * fling, this.seen(backEdge.setZ(side * 0.3)).y + 0.035 + 0.24 * fling, side * (0.3 + 0.1 * fling));
      let wt = smooth(span(tr, TABLE_AT - 0.2, TABLE_AT + 0.06)) * (1 - smooth(span(tr, FLY[0] + 0.32, FLY[0] + 0.64)));
      if (h === "L" && sr >= 0) {
        // the sign: carry it, set it down, shove it, then come to rest on the table
        const k = smooth(span(sr, SHOVE[1] + 0.05, SHOVE[1] + 0.4));
        p = grip.clone().lerp(rest, k);
        wt = Math.max(wt, smooth(span(sr, SIGN_AT - 0.12, SIGN_AT + 0.06)));
      } else if (h === "R" && sr >= 0) {
        p = rest;
        wt = Math.max(wt, smooth(span(sr, HOP[1] - 0.15, HOP[1] + 0.2)));
      }
      wt *= 1 - pk;
      if (wt <= 0) continue;
      const [upper, lower, hand] = chain[i]!;
      const target = this.local(p);
      // the telescope: slide out as far as the target is beyond the arm
      const S = upper.getWorldPosition(new THREE.Vector3());
      const armLen = S.distanceTo(lower.getWorldPosition(new THREE.Vector3())) + lower.getWorldPosition(new THREE.Vector3()).distanceTo(hand.getWorldPosition(new THREE.Vector3()));
      const stroke = c.manifest.telescope.stroke;
      const out = clamp01((S.distanceTo(target) / this.unit - (armLen / this.unit) * 0.97) / stroke) * wt;
      if (out > 0) {
        for (const n of slides[i]!) n.position.y += out * stroke;
        lower.updateMatrixWorld(true);
      }
      const pole = new THREE.Vector3(-0.5, -1, side * 0.8).applyQuaternion(c.root.quaternion);
      reach(upper, lower, hand, target, pole, wt);
    }
    all.forEach((b, i) => this.touched.set(b, { ...before[i]!, q1: b.quaternion.clone(), p1: b.position.clone() }));

    // ---- the gaze: at the table as it appears and opens, at the cloth as it flies, at the sign as it is
    // placed; at the viewer in between, and at the end (then the gaze is handed back: the routine sets it no more)
    let look: THREE.Vector3 | null = null;
    if (packing) look = new THREE.Vector3(TABLE_X, this.topY + 0.35 * gone, seam * 0.5);
    else if (c.reducedMotion || t >= this.seconds) look = null;
    else if (sr >= SIGN_AT - 0.04) {
      if (sr < SHOVE[1] + 0.1) look = this.sign.position.clone().add(new THREE.Vector3(0, (bh / 2) * s, -(this.board.width / 2) * s));
    } else if (tr >= FLY[0]) {
      if (tr < UNROLL[1] - 0.1) look = new THREE.Vector3(TABLE_X, this.topSurface + clothInFlight(0, 0, fall)[0] - hem * 0.5 * unroll, lerp(0, seam * 0.6, easeOut(fall)));
    } else if (tr >= TABLE_AT - 0.1) {
      // the folded panel in front of it; the half that swings open; then the whole table as it is tipped flat
      const zLook = lerp(lerp(this.zLeft - (W / 4) * long, seamNow - (W / 4) * long, clamp01(unfold)), seamNow * 0.6, tip);
      look = new THREE.Vector3(TABLE_X, this.tableBody.position.y, zLook);
    }
    if (look) {
      const p = c.stage.screenFromWorld(this.local(this.seen(look))); // where it is drawn
      c.lookAt(p.x, p.y);
      this.gazing = true;
      this.lookingAt = p;
    } else {
      if (this.gazing) c.clearGaze();
      this.gazing = false;
      this.lookingAt = null;
    }

    // ---- milestones
    if (!this.reported && t >= this.seconds && !packing) {
      this.reported = true;
      this.resolveDone(true);
    }
    if (this.packT >= PACK_SECONDS) this.finish(true);
  }
  private settledBase = false;
  /** Where the routine has the character looking now, viewport px; null: at the viewer (the routine does not hold the gaze). */
  lookingAt: ScreenPoint | null = null;
  private reported = false;

  // ------------------------------------------------------------- state
  /** The phase now. */
  get phase(): TablePhase {
    if (this.ended) return this.packT >= PACK_SECONDS ? "packed" : "cancelled";
    if (this.packT >= 0) return "packing";
    return phaseAt(this.t, this.phases);
  }

  /** Viewport rectangles of the props as drawn now (null while not shown): the table's frame, the cloth's front, the sign's board. */
  rects(): { table: Rect | null; cloth: Rect | null; sign: Rect | null } {
    const r = (o: THREE.Object3D): Rect | null => {
      if (!o.visible || this.ended) return null;
      this.group.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(o);
      if (box.isEmpty()) return null;
      const pts: ScreenPoint[] = [];
      for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) pts.push(this.character.stage.screenFromWorld(new THREE.Vector3(x, y, z)));
      const xs = pts.map((p) => p.x);
      const ys = pts.map((p) => p.y);
      return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
    };
    const board = this.sign.userData.board as THREE.Object3D;
    return { table: r(this.tableBody), cloth: this.cloth.visible ? r(this.drapeFront) : null, sign: this.sign.visible ? r(board) : null };
  }

  /** Put the table and sign away (they shrink into a puff) and hop down. Resolves true when packed. */
  pack(): Promise<boolean> {
    if (this.ended) return Promise.resolve(false);
    if (this.packT < 0) {
      this.packT = 0;
      if (this.character.reducedMotion) this.packT = PACK_SECONDS;
      if (!this.reported) {
        this.reported = true;
        this.resolveDone(false);
      }
    }
    return new Promise((r) => {
      const prev = this.packResolve;
      this.packResolve = (ok) => {
        prev?.(ok);
        r(ok);
      };
      if (this.packT >= PACK_SECONDS) this.frame(0);
    });
  }

  /** End now: the props are removed and the character handed back where it is, on its feet. */
  cancel(): void {
    this.finish(false);
  }

  private finish(packed: boolean): void {
    if (this.ended) return;
    this.ended = true;
    this.removeHook();
    this.untouch();
    const c = this.character;
    c.setRoutineMoving(false);
    // stand where the feet are (the perch came off with untouch; the lean here)
    c.root.position.copy(this.from).lerp(this.spotWorld, this.progress(this.t));
    c.root.rotation.x = 0;
    if (this.gazing) c.clearGaze();
    this.gazing = false;
    this.lookingAt = null;
    if (c.actions.travel) c.actions.travel.timeScale = 1;
    this.group.parent?.remove(this.group);
    for (const m of this.materials) m.dispose();
    for (const t of this.textures) t.dispose();
    this.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    c.endRoutine(this);
    if (!this.reported) {
      this.reported = true;
      this.resolveDone(false);
    }
    const r = this.packResolve;
    this.packResolve = null;
    r?.(packed);
  }
}

/** Set the table up for `character`: see TableSetup. */
export function setUpTable(character: FamilyCharacter, opts: TableSetupOptions): TableSetup {
  return new TableSetup(character, opts);
}
