// The table set-up (plan 021, docs/plans/2026-12-09-021-feat-change-my-mind-table-plan.md):
// a family character walks on from the right, produces a folding table out of
// nowhere, unfolds it, throws a white cloth over it (painted "CHANGE MY MIND"
// in dull red), sets a sign with its words on the table's right-hand side,
// and perches behind the table, visible to the left of the sign.
//
// Timing (the owner's brief, 2026-12-09): about seven seconds in all.
//   0.0 - 3.0 s  the walk on, from off the right edge to the spot;
//   3.0 - 5.5 s  the table: it appears in the hands, unfolds, its legs swing
//                down, it is set on the ground, and the cloth is thrown on;
//   5.5 - 7.0 s  the sign is placed on the table's right, and the character
//                perches behind the table's left.
//
// How it is built (plan 021, "Decided"): nothing is authored in Blender and no
// GLB changes. The props are built here at runtime (as SignProp is); the
// character's own clips play underneath (`travel` while walking, `eager-idle`
// after), and the routine poses only what it must over them, each frame,
// through FamilyCharacter's pose hook: both arms by two-bone IK to the props,
// the legs into a seat, and the root (the walk, then the perch's drop). Every
// pose is a pure function of the routine's time, so a frame can be computed
// for any t, and under reduced motion the end pose is shown at once.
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
/** How long packing up takes, seconds. */
export const PACK_SECONDS = 0.6;
/** What the cloth says. */
export const CLOTH_TEXT = "CHANGE MY MIND";
/** Dull red paint. */
export const CLOTH_INK = "#97392f";

// ---- geometry, GLB units of the character, relative to its standing foot point
const TOP_Y = 0.5; // the top's mid-plane height
const TOP_T = 0.035; // the top's thickness
const DEPTH = 0.55; // front to back
const TABLE_X = 0.44; // the top's centre, front-back
const LEG_R = 0.016;
const CLOTH_T = 0.008;
const CLOTH_OVER = 0.03; // the cloth's overhang past the top's edges
const SIGN_THICK = 0.03;
const SIGN_TILT = THREE.MathUtils.degToRad(9); // the board leans back
const SIGN_GAP = 0.14; // between the character's widest point and the board's left edge
const RIGHT_MARGIN = 0.28; // table past the board's right edge
const LEFT_REACH = 0.85; // table past the character's centre, to the viewer's left
const MIN_WIDTH = 3.6; // the cloth's words need room
const PERCH_DROP = 0.2; // how far the seat lowers the root
const HOLD_Y = 0.7; // the folded table's height while held
const HOLD_X = 0.4;

/** The table's top surface height, GLB units (the cloth sits on it). */
export const TABLE_TOP_Y = TOP_Y + TOP_T / 2;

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

export function phaseAt(t: number): TablePhase {
  let p: TablePhase = "walk";
  for (const x of TABLE_PHASES) if (t >= x.t) p = x.phase;
  return p;
}

export interface TableSetupOptions {
  /** The sign's words. */
  readonly text: string;
  /**
   * Plan 021 amendment 1: "walkOn" (default) or "inPlace" (no walk; `centre` ignored).
   * STUB in branch change-my-mind-api (unit T2) so the action typechecks: the field is not read here;
   * unit T1's table-routine.ts (branch change-my-mind) implements it and wins the merge.
   */
  readonly entrance?: "walkOn" | "inPlace";
  /**
   * Where the whole set-up (character, table and sign) is centred: viewport x,
   * and the ground line y (the feet). The character's own spot is worked out
   * from it, so the set-up fits; clamped inside the stage.
   */
  readonly centre: ScreenPoint;
  /** Where the walk starts (default: off the right edge, on the ground line; or where the character stands, if it is on the stage). */
  readonly from?: ScreenPoint;
  /** What the cloth says (default CLOTH_TEXT). */
  readonly cloth?: string;
  /** The sign's text layout (defaults: TABLE_SIGN_TEXT). */
  readonly textOptions?: Partial<SignTextOptions>;
  readonly measure?: Measure;
}

/** The sign's text layout on the table: wider than a held sign's (it sits on a table, it is not carried). */
export const TABLE_SIGN_TEXT: Partial<SignTextOptions> = { aspect: 2.4, maxCols: 12, maxRows: 4 };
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

/** The cloth's front: white cloth, the words painted across it in dull red, a little dry-brushed and dripping. */
export function paintCloth(ctx: CanvasRenderingContext2D, w: number, h: number, words = CLOTH_TEXT, ink = CLOTH_INK): void {
  ctx.fillStyle = "#f7f5ef";
  ctx.fillRect(0, 0, w, h);
  // faint weave
  const rng = seeded(7);
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = "#b9b4a8";
  for (let i = 0; i < (w * h) / 900; i++) ctx.fillRect(rng() * w, rng() * h, 1 + rng() * 3, 1);
  ctx.globalAlpha = 1;
  // the words: as large as fits, a heavy brush-ish face
  const font = (px: number) => `900 ${px}px "Arial Black", "Impact", "Helvetica Neue", system-ui, sans-serif`;
  let px = h * 0.52;
  ctx.font = font(px);
  const maxW = w * 0.86;
  const measured = ctx.measureText(words).width;
  if (measured > maxW) px *= maxW / measured;
  ctx.font = font(px);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const cy = h * 0.42;
  // two passes, a hair apart: uneven paint
  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.9;
  ctx.fillText(words, w / 2, cy);
  ctx.globalAlpha = 0.55;
  ctx.fillText(words, w / 2 + px * 0.012, cy - px * 0.01);
  ctx.globalAlpha = 1;
  // drips under a few letters
  const tw = Math.min(maxW, ctx.measureText(words).width);
  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.8;
  for (let i = 0; i < 4; i++) {
    const x = w / 2 - tw / 2 + tw * (0.12 + 0.23 * i + 0.05 * rng());
    const len = px * (0.18 + 0.35 * rng());
    const y0 = cy + px * 0.32;
    const dw = Math.max(2, px * 0.05);
    ctx.fillRect(x - dw / 2, y0, dw, len);
    ctx.beginPath();
    ctx.arc(x, y0 + len, dw * 0.75, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // dry-brush: knock specks out of the paint
  ctx.globalCompositeOperation = "destination-out";
  for (let i = 0; i < (tw * px) / 60; i++) {
    ctx.globalAlpha = 0.25 + 0.5 * rng();
    ctx.fillRect(w / 2 - tw / 2 + rng() * tw, cy - px * 0.45 + rng() * px * 0.9, 1 + rng() * px * 0.08, 1 + rng() * 2);
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  // the specks show cloth, not nothing
  ctx.globalCompositeOperation = "destination-over";
  ctx.fillStyle = "#f7f5ef";
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = "source-over";
}

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ----------------------------------------------------------------- the set-up
export class TableSetup implements CharacterRoutine {
  readonly character: FamilyCharacter;
  readonly text: string;
  readonly layout: SignTextLayout;
  /** The table's width (left to right), GLB units. */
  readonly width: number;
  /** The board's width and height, GLB units. */
  readonly board: { readonly width: number; readonly height: number };
  /** The character's spot (its feet, standing), viewport px. */
  readonly spot: ScreenPoint;
  /** Resolves true when the set-up is complete (the character perched), false if cancelled or packed first. */
  readonly done: Promise<boolean>;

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
  private readonly sign = new THREE.Group(); // origin: the board's bottom-left, on the table
  private readonly puffs: { mesh: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>; dir: THREE.Vector3; at: "table" | "sign" }[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly textures: THREE.Texture[] = [];

  private readonly from: THREE.Vector3; // world, the walk's start
  private readonly spotWorld: THREE.Vector3;
  private readonly unit: number; // world units per GLB unit
  private readonly zLeft: number; // the table's left end (viewer's left), z
  private readonly zSignLeft: number; // the board's left edge, z
  private readonly touched = new Map<THREE.Object3D, { before: THREE.Quaternion; after: THREE.Quaternion }>();

  constructor(character: FamilyCharacter, opts: TableSetupOptions) {
    this.character = character;
    this.text = opts.text;
    const stage = character.stage;
    this.done = new Promise((r) => (this.resolveDone = r));

    // the sign's words, laid out at >= 14 px on screen (sign-text.ts)
    const measure = opts.measure ?? canvasMeasure(document.createElement("canvas").getContext("2d")!);
    const cellPx = TABLE_SIGN_CELL * character.screenUnitPixels;
    this.layout = layoutSignText(opts.text, measure, { ...TABLE_SIGN_TEXT, ...opts.textOptions, cellPx });
    this.board = { width: this.layout.cols * TABLE_SIGN_CELL, height: this.layout.rows * TABLE_SIGN_CELL };

    // widths: the character's widest point decides where the board may start
    const b = character.manifest.bounds;
    const half = Math.max(Math.abs(b.min[2]!), Math.abs(b.max[2]!));
    this.zLeft = LEFT_REACH;
    this.zSignLeft = -(half + SIGN_GAP);
    const right = this.zSignLeft - this.board.width - RIGHT_MARGIN;
    this.width = Math.max(MIN_WIDTH, this.zLeft - right);

    // where the character stands: the set-up (character's left side to the
    // table's right end) centred on opts.centre, kept on the stage
    const px = character.screenUnitPixels;
    const leftPx = Math.max(half, this.zLeft) * px; // left of the spot
    const rightPx = (this.width - this.zLeft) * px; // right of the spot
    let x = opts.centre.x - (rightPx - leftPx) / 2;
    x = Math.min(Math.max(x, leftPx + 8), Math.max(leftPx + 8, stage.width - rightPx - 8));
    this.spot = { x, y: opts.centre.y };

    const wasOff = character.offstage;
    const stood = character.footPoint();
    character.beginRoutine(this);
    character.model.updateMatrixWorld(true);
    this.unit = character.model.getWorldScale(new THREE.Vector3()).x;
    this.spotWorld = stage.worldFromScreen(this.spot.x, this.spot.y);
    const startPx = opts.from ?? (wasOff ? null : stood);
    const margin = character.pixelHeight + 40;
    this.from = stage.worldFromScreen(startPx?.x ?? stage.width + margin, startPx?.y ?? this.spot.y);
    character.root.position.copy(this.from);

    this.build(opts.cloth ?? CLOTH_TEXT);
    this.group.position.copy(this.spotWorld);
    this.group.scale.setScalar(this.unit);
    stage.scene.add(this.group);

    if (character.reducedMotion) this.t = TABLE_SECONDS; // the end pose at once
    character.setBase("travel", 0.15);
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
    const plastic = this.mat(new THREE.MeshStandardMaterial({ color: 0xd8d5cc, roughness: 0.7 }));
    const metal = this.mat(new THREE.MeshStandardMaterial({ color: 0x4f5561, roughness: 0.45, metalness: 0.3 }));
    // the body's origin: the seam, at the top's mid-plane; the left half spans z 0..W/2
    const halfGeo = new THREE.BoxGeometry(DEPTH, TOP_T, W / 2);
    const halfA = new THREE.Mesh(halfGeo, plastic);
    halfA.position.set(0, 0, W / 4);
    this.tableBody.add(halfA);
    const bMesh = new THREE.Mesh(halfGeo, plastic);
    bMesh.position.set(0, -TOP_T / 2, -W / 4);
    this.halfB.position.set(0, TOP_T / 2, 0); // hinged at the top surface
    this.halfB.add(bMesh);
    this.tableBody.add(this.halfB);
    // legs: a U-frame near each outer end, hinged under the top
    const legLen = TOP_Y - TOP_T / 2;
    const legGeo = new THREE.CylinderGeometry(LEG_R, LEG_R, legLen, 8);
    const barGeo = new THREE.CylinderGeometry(LEG_R, LEG_R, DEPTH - 0.1, 8);
    const frame = (parent: THREE.Object3D, z: number, y: number, fold: number) => {
      const pivot = new THREE.Group();
      pivot.position.set(0, y, z);
      for (const sx of [-1, 1]) {
        const leg = new THREE.Mesh(legGeo, metal);
        leg.position.set(sx * (DEPTH / 2 - 0.05), -legLen / 2, 0);
        pivot.add(leg);
      }
      const bar = new THREE.Mesh(barGeo, metal);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(0, -legLen + LEG_R, 0);
      pivot.add(bar);
      parent.add(pivot);
      this.legs.push({ pivot, fold });
    };
    frame(this.tableBody, W / 2 - 0.12, -TOP_T / 2, Math.PI / 2); // folds toward the seam (-z)
    frame(this.halfB, -W / 2 + 0.12, -TOP_T, -Math.PI / 2); // in halfB's frame: folds toward +z
    this.group.add(this.tableBody);

    // the cloth: a sheet over the top and a drape down the front, painted
    const clothMat = this.mat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, side: THREE.DoubleSide }));
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(DEPTH + 2 * CLOTH_OVER, CLOTH_T, W + 2 * CLOTH_OVER), this.mat(new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.95 })));
    sheet.position.set(0, CLOTH_T / 2, 0);
    this.cloth.add(sheet);
    const dropH = TABLE_TOP_Y + CLOTH_T - 0.012; // to just above the ground
    const dW = W + 2 * CLOTH_OVER;
    const geo = new THREE.PlaneGeometry(dW, dropH, 64, 6);
    // folds: the cloth hangs in soft vertical waves, deeper toward the hem
    const pos = geo.attributes.position!;
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) / dW;
      const down = 0.5 - pos.getY(i) / dropH; // 0 at the top edge, 1 at the hem
      pos.setZ(i, (Math.sin(u * Math.PI * 2 * (W / 0.55)) * 0.012 + Math.sin(u * 37.1) * 0.004) * (0.25 + down));
    }
    geo.computeVertexNormals();
    const tex = canvasTexture(Math.round(Math.min(4096, 256 * dW)), Math.round(256 * dropH), (c, w, h) => paintCloth(c, w, h, words));
    this.textures.push(tex);
    clothMat.map = tex;
    const front = new THREE.Mesh(geo, clothMat);
    front.name = "table_cloth_front";
    front.rotation.y = Math.PI / 2; // face +X (the viewer); the plane's +x runs to -z, the viewer's right
    front.position.set(0, -dropH / 2, 0);
    this.drape.position.set(DEPTH / 2 + CLOTH_OVER, CLOTH_T, 0);
    this.drape.add(front);
    this.cloth.add(this.drape);
    this.cloth.position.set(TABLE_X, TABLE_TOP_Y, this.zLeft - W / 2);
    this.group.add(this.cloth);

    // the sign: a board leaning back on the table, the words on its front
    const { width: bw, height: bh } = this.board;
    const edge = this.mat(new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.8 }));
    const faceTex = contentTexture(drawSignText(this.layout), this.layout.cols * 128, this.layout.rows * 128, { background: "#fffdf6", ink: "#1d2433", border: 10, flipY: true });
    this.textures.push(faceTex);
    const face = this.mat(new THREE.MeshBasicMaterial({ map: faceTex }));
    const back = this.mat(new THREE.MeshStandardMaterial({ color: 0xe9e4d6, roughness: 0.9 }));
    // BoxGeometry groups: +x (front, toward the viewer), -x, +y, -y, +z, -z
    const boardMesh = new THREE.Mesh(new THREE.BoxGeometry(SIGN_THICK, bh, bw), [face, back, edge, edge, edge, edge]);
    boardMesh.name = "table_sign_board";
    // BoxGeometry's +x face: u runs along -z (the viewer's left to right), so the words read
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
    this.group.add(this.sign);

    // puffs: the magic of appearing
    const puffGeo = new THREE.SphereGeometry(0.09, 10, 8);
    const rng = seeded(11);
    for (const at of ["table", "table", "table", "table", "table", "table", "table", "sign", "sign", "sign", "sign", "sign"] as const) {
      const m = this.mat(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
      const mesh = new THREE.Mesh(puffGeo, m);
      const a = rng() * Math.PI * 2;
      const dir = new THREE.Vector3(0.3 * rng(), Math.sin(a), Math.cos(a));
      this.group.add(mesh);
      this.puffs.push({ mesh, dir, at });
    }
  }

  // ------------------------------------------------------------- pose
  /** A point in the set-up's frame (GLB units at the spot) in world space. */
  private local(x: number, y: number, z: number): THREE.Vector3 {
    return new THREE.Vector3(x, y, z).multiplyScalar(this.unit).add(this.spotWorld);
  }

  private bone(name: string): THREE.Object3D {
    return this.character.model.getObjectByName(name)!;
  }

  /** Before posing a bone this frame: if the clips did not pose it since last frame, take last frame's pose off. */
  private untouch(): void {
    for (const [bone, q] of this.touched) if (bone.quaternion.equals(q.after)) bone.quaternion.copy(q.before);
    this.touched.clear();
  }

  private remember(bones: THREE.Object3D[], before: THREE.Quaternion[]): void {
    bones.forEach((b, i) => this.touched.set(b, { before: before[i]!, after: b.quaternion.clone() }));
  }

  private frame(dt: number): void {
    if (this.ended) return;
    if (this.packT >= 0) this.packT += dt;
    else this.t = Math.min(TABLE_SECONDS, this.t + dt);
    const c = this.character;
    const t = this.t;
    const T1 = TABLE_TIMING.walk;
    const T2 = T1 + TABLE_TIMING.table;
    const pk = this.packT >= 0 ? smooth(span(this.packT, 0, PACK_SECONDS * 0.7)) : 0; // 0 -> 1 packing away
    const gone = this.packT >= 0 ? easeIn(span(this.packT, 0.08, PACK_SECONDS * 0.8)) : 0; // props shrinking away

    // ---- the root: the walk, then the perch
    const w = walkProgress(t / T1);
    const perch = smooth(span(t, T2 + 0.7, T2 + 1.15)) * (1 - pk);
    const settle = 0.08 * wobble(span(t, T2 + 1.05, T2 + 1.5), 1) * (1 - pk);
    c.root.position.lerpVectors(this.from, this.spotWorld, w);
    c.root.position.y -= (PERCH_DROP * perch - settle * PERCH_DROP) * this.unit;
    const walking = t < T1 && this.packT < 0;
    c.setRoutineMoving(walking);
    if (walking) {
      c.faceToward(t < T1 - 0.25 ? this.spot.x : c.footPoint().x);
      const travel = c.actions.travel;
      if (travel) {
        const pxPerS = (this.from.distanceTo(this.spotWorld) * c.stage.pixelsPerUnit) / T1;
        travel.timeScale = Math.min(1.5, Math.max(0.6, pxPerS / 260));
      }
    } else if (!this.settledBase) {
      this.settledBase = true;
      c.faceToward(c.footPoint().x);
      c.setBase("eager-idle", 0.3);
    }
    c.model.updateMatrixWorld(true);

    // ---- the table body
    const tr = t - T1; // time into the table phase
    const appear = backOut(span(tr, 0.25, 0.55));
    const unfold = backOut(span(tr, 0.55, 1.2), 1.2);
    const legs = backOut(span(tr, 1.1, 1.6), 1.4);
    const down = smooth(span(tr, 1.05, 1.65));
    const W = this.width;
    const seamHeld = -W / 4;
    const seamFinal = this.zLeft - W / 2;
    const thump = 0.03 * wobble(span(tr, 1.6, 1.95), 1.5);
    this.tableBody.position.set(
      lerp(HOLD_X, TABLE_X, down),
      lerp(HOLD_Y, TOP_Y, down) + thump * (down >= 1 ? 1 : 0),
      lerp(seamHeld, seamFinal, smooth(span(tr, 0.9, 1.65))),
    );
    this.tableBody.rotation.x = 0.12 * wobble(span(tr, 0.25, 0.9), 1);
    this.tableBody.scale.setScalar(Math.max(1e-4, appear * (1 - gone)));
    this.tableBody.visible = tr > 0.25 && gone < 1;
    this.halfB.rotation.x = Math.PI * (1 - unfold);
    for (const l of this.legs) l.pivot.rotation.x = l.fold * (1 - legs);

    // ---- the cloth: thrown on from above, the drape unrolls
    const fall = easeIn(span(tr, 1.7, 1.95));
    const unroll = backOut(span(tr, 1.9, 2.35), 2.2);
    this.cloth.visible = tr > 1.7 && gone < 1;
    this.cloth.position.y = TABLE_TOP_Y + 0.45 * (1 - fall) + thump * (tr > 1.6 ? 1 : 0);
    const shrink = Math.max(1e-4, 1 - gone);
    this.cloth.scale.set(shrink, shrink, lerp(0.7, 1, fall) * shrink);
    this.drape.scale.y = Math.max(0.02, unroll);
    this.drape.rotation.z = 0.5 * (1 - fall) + 0.08 * wobble(span(tr, 2.0, 2.5), 1.5);

    // ---- the sign: appears in the left hand (the viewer's right), carried onto the table
    const sr = t - T2;
    const zSign = this.zSignLeft;
    const signTop = TABLE_TOP_Y + CLOTH_T;
    const grip = new THREE.Vector3(TABLE_X - 0.05, signTop + this.board.height * 0.45, zSign + 0.06); // the board's left edge, where the hand holds it
    const carry = smooth(span(sr, 0.15, 0.6));
    const startGrip = new THREE.Vector3(0.3, 0.86, -0.42);
    const g = startGrip.clone().lerp(grip, carry);
    g.y += 0.18 * Math.sin(Math.PI * carry);
    const grow = lerp(0.35, 1, easeOut(span(sr, 0.0, 0.6))) * backOut(span(sr, 0, 0.18));
    const s = Math.max(1e-4, grow * (1 - gone));
    // the sign's origin is its bottom-left; the grip is offset from it
    const gripOffset = new THREE.Vector3(grip.x - TABLE_X, grip.y - signTop, grip.z - zSign);
    this.sign.position.copy(g).addScaledVector(gripOffset, -s);
    this.sign.scale.setScalar(s);
    this.sign.rotation.x = 0.06 * wobble(span(sr, 0.6, 1.0), 1.5);
    this.sign.rotation.z = -0.25 * (1 - carry) + 0.05 * wobble(span(sr, 0.6, 1.0), 1.5);
    this.sign.visible = sr > 0 && gone < 1;

    // ---- puffs
    for (const p of this.puffs) {
      const k = p.at === "table" ? span(tr, 0.25, 0.7) : span(sr, 0, 0.4);
      const m = p.mesh;
      m.visible = k > 0 && k < 1;
      if (!m.visible) continue;
      const o = p.at === "table" ? new THREE.Vector3(HOLD_X, HOLD_Y, seamHeld + W / 4) : startGrip;
      m.position.copy(o).addScaledVector(p.dir, (p.at === "table" ? 0.55 : 0.3) * easeOut(k));
      m.scale.setScalar(0.4 + 1.2 * easeOut(k));
      m.material.opacity = 0.85 * (1 - k);
    }

    // ---- the body over the clips: legs into a seat, arms by IK
    this.untouch();
    const arms = ["L", "R"] as const;
    const chain = arms.map((h) => [this.bone(`arm_upper_${h}`), this.bone(`arm_lower_${h}`), this.bone(`hand_${h}`)] as const);
    const legBones = arms.map((h) => [this.bone(`leg_upper_${h}`), this.bone(`leg_lower_${h}`)] as const);
    const all = [...chain.flatMap((x) => [x[0], x[1]]), ...legBones.flatMap((x) => [x[0], x[1]])];
    const before = all.map((b) => b.quaternion.clone());

    // the seat: thighs forward, shins down (under the cloth)
    if (perch > 0) {
      const axis = new THREE.Vector3(0, 0, 1).applyQuaternion(c.root.quaternion);
      for (const [up, low] of legBones) {
        const q = new THREE.Quaternion().setFromAxisAngle(axis, (Math.PI / 2) * perch);
        const world = up.getWorldQuaternion(new THREE.Quaternion());
        const parent = up.parent!.getWorldQuaternion(new THREE.Quaternion());
        up.quaternion.copy(parent.invert().multiply(q.multiply(world)));
        up.updateMatrixWorld(true);
        const q2 = new THREE.Quaternion().setFromAxisAngle(axis, (-Math.PI / 2) * perch);
        const w2 = low.getWorldQuaternion(new THREE.Quaternion());
        const p2 = low.parent!.getWorldQuaternion(new THREE.Quaternion());
        low.quaternion.copy(p2.invert().multiply(q2.multiply(w2)));
        low.updateMatrixWorld(true);
      }
    }

    // where each hand goes, in the set-up's frame (z: +ve is the character's right hand's side)
    const seamNow = this.tableBody.position;
    const edgeX = seamNow.x - DEPTH / 2 + 0.03; // the table's back edge, while held
    const topNow = seamNow.y + TOP_T / 2;
    const flick = Math.sin(Math.PI * span(tr, 1.6, 2.05));
    const rest = (h: "L" | "R") => new THREE.Vector3(TABLE_X - 0.13, TABLE_TOP_Y + 0.05 - PERCH_DROP * 0.0, h === "L" ? -0.14 : 0.14);
    const targets: Record<"L" | "R", { p: THREE.Vector3; w: number }> = { L: { p: new THREE.Vector3(), w: 0 }, R: { p: new THREE.Vector3(), w: 0 } };
    for (const h of arms) {
      const side = h === "L" ? -1 : 1;
      // the table phase: up to the slab, hold its back edge, set it down, flick the cloth on
      const hold = new THREE.Vector3(Math.max(0.14, edgeX), topNow + 0.02, side * 0.2);
      hold.y += 0.12 * flick;
      hold.x += 0.1 * flick;
      const wTable = smooth(span(tr, 0.0, 0.3)) * (1 - smooth(span(tr, 2.1, 2.5)));
      let p = hold;
      let wt = wTable;
      // the sign phase: the left hand carries the sign
      if (h === "L" && sr > -0.1) {
        const wSign = smooth(span(sr, -0.1, 0.12)) * (1 - smooth(span(sr, 0.65, 0.95)));
        p = wSign > 0 ? g.clone() : p;
        wt = Math.max(wt, wSign);
      }
      // the perch: both hands rest on the table
      const wRest = smooth(span(sr, 0.75, 1.2));
      if (wRest > 0) {
        p = wt > 0 ? p.clone().lerp(rest(h), wRest) : rest(h);
        wt = Math.max(wt * (1 - wRest), wRest);
      }
      targets[h] = { p, w: wt * (1 - pk) };
    }
    for (const [i, h] of arms.entries()) {
      const tg = targets[h];
      if (tg.w <= 0) continue;
      const [up, low, hand] = chain[i]!;
      const side = h === "L" ? -1 : 1;
      const pole = new THREE.Vector3(-0.4, -1, side * 0.9).applyQuaternion(c.root.quaternion);
      reach(up, low, hand, this.local(tg.p.x, tg.p.y, tg.p.z), pole, tg.w);
    }
    this.remember(all, before);

    // ---- milestones
    if (!this.reported && t >= TABLE_SECONDS && this.packT < 0) {
      this.reported = true;
      this.resolveDone(true);
    }
    if (this.packT >= PACK_SECONDS) this.finish(true);
  }
  private settledBase = false;
  private reported = false;

  // ------------------------------------------------------------- state
  /** The phase now. */
  get phase(): TablePhase {
    if (this.ended) return this.packT >= PACK_SECONDS ? "packed" : "cancelled";
    if (this.packT >= 0) return "packing";
    return phaseAt(this.t);
  }

  /** Viewport rectangles of the props as drawn now (null while not shown). */
  rects(): { table: Rect | null; cloth: Rect | null; sign: Rect | null } {
    const r = (o: THREE.Object3D): Rect | null => {
      if (!o.visible || this.ended) return null;
      o.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(o);
      if (box.isEmpty()) return null;
      const pts: ScreenPoint[] = [];
      for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) pts.push(this.character.stage.screenFromWorld(new THREE.Vector3(x, y, z)));
      const xs = pts.map((p) => p.x);
      const ys = pts.map((p) => p.y);
      return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
    };
    const board = this.sign.userData.board as THREE.Object3D;
    return { table: r(this.tableBody), cloth: this.cloth.visible ? r(this.drape) : null, sign: this.sign.visible ? r(board) : null };
  }

  /** Put the table and sign away (they shrink into a puff) and stand up. Resolves true when packed. */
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

  /** End now: the props are removed and the character handed back where it is. */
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
    // stand where the feet are (the perch's drop taken off)
    c.root.position.copy(this.from).lerp(this.spotWorld, walkProgress(this.t / TABLE_TIMING.walk));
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
