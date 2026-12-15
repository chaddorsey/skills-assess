// Ported from Dot's web/src/character.js (`Axolotl`). Kept as Dot had it: the
// animation mixer and one-shot/base clip layering, quaternion hemisphere
// repair, stripping of rest-pose tracks, screen-space locomotion with Dot's
// motion profile (attack ramp, uniform cruise, sharp late brake, overshoot-
// settle on arrival), procedural gaze over body clips, scheduled blink, eased
// facing, ambient bob, emotes, depth-occluder covers.
//
// Generalised for Hazbot (plan Unit 4):
// - Instances, not a singleton (R12): any number may share one Stage.
// - `Character.load` checks the file against the rig contract
//   (rig-contract.ts) and rejects a non-conforming file, naming each problem.
// - The root is the FOOT POINT (rig contract: the GLB origin is ground
//   contact). Dot lifted its model so the root was the body centre; here
//   `moveTo(x, y)` leaves the feet at (x, y).
// - Clip names are the contract's ten (see CLIP MAPPING below).
// - Reduced motion: roaming fades out and in at the destination instead of
//   flying, and the ambient bob stops (plan "Interaction defaults").
// - A new movement command resolves the one in flight with `false`
//   ("superseded") and takes over from where the character is — Dot's
//   "interruptible by design" rule.
//
// CLIP MAPPING (Dot -> Hazbot): idle -> idle; swim -> travel; point_L/point_R
// -> point; curious -> look-hold; tap_L/tap_R -> indicate-region; nod ->
// react-positive; droop -> react-concern; celebrate -> celebrate. New: speak,
// go-home. Dropped (Hazbot does not sleep or do kitten business): dozeoff,
// sleep, hop, wave, scratch, dance, nod_L/R, tinkerbell, stretch, …
// `blink` stays an optional EYE clip.
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { EmoteBubble, DEFAULT_FONT_URL } from "./emotes";
import { PointDouble, type PointDoubleOptions } from "./props";
import type { Stage, ScreenPoint, Updatable } from "./stage";
import {
  REQUIRED_NODES,
  checkRig,
  describeProblem,
  type ClipManifestEntry,
  type RequiredClip,
  type RigDescription,
  type RigProblem,
} from "./rig-contract";

const FRONT = new THREE.Vector3(1, 0, 0); // character faces +X at rest
// Dot's model was 3.7 units tall; sizes Dot tuned in model units are scaled
// by (this model's height / DOT_HEIGHT) so proportions carry over.
const DOT_HEIGHT = 3.7;

export type ClipName = RequiredClip | "blink" | (string & {});

export class RigContractError extends Error {
  readonly problems: readonly RigProblem[];
  constructor(url: string, problems: readonly RigProblem[]) {
    super(`${url} breaks the rig contract: ${problems.map(describeProblem).join("; ")}`);
    this.name = "RigContractError";
    this.problems = problems;
  }
}

/** Describe a loaded glTF for `checkRig`. Track node names are read raw. */
export function describeLoadedRig(gltf: Pick<GLTF, "scene" | "animations">, byteLength?: number): RigDescription {
  const nodes: string[] = [];
  gltf.scene.traverse((o) => {
    if (o.name) nodes.push(o.name);
  });
  const clips = gltf.animations.map((clip) => ({
    name: clip.name,
    trackNodes: clip.tracks.map((t) => t.name.slice(0, t.name.lastIndexOf("."))),
  }));
  return byteLength === undefined ? { nodes, clips } : { nodes, clips, byteLength };
}

export interface CharacterLoadOptions {
  url: string;
  clipsUrl: string;
  // Display height in pixels (default 160).
  pixelHeight?: number;
  // Where `goHome()` goes, in viewport pixels (the foot point).
  home?: ScreenPoint;
  fontUrl?: string;
  // Offset of the hand tip from the hand node origin, in the node's local
  // frame (Dot's PAW_TIP was [0, 0.30, 0]). Default: the node origin.
  handTip?: readonly [number, number, number];
}

export interface MoveOptions {
  pixelsPerSecond?: number;
  // true: brake and settle on arrival; false: carry speed (waypoint chains).
  arrive?: boolean;
  // "float" (default): no limb cycle; the idle clip stays the base while the
  // root glides with a forward lean and a bob, built in code. "walk": the
  // `travel` clip (or `base`) plays, exactly as before.
  gait?: Gait;
  // Base clip while walking (default "travel"). Ignored when floating.
  base?: ClipName;
}

export type Gait = "float" | "walk";

// Float constants. Lean: forward tilt at full speed. Bob: peak lift of the
// gentle vertical bob, in Dot-model units scaled by modelHeight / DOT_HEIGHT
// (always >= 0, so it reads as hovering, and small enough to stay inside the
// foot-point tolerance of the stage e2e).
export const FLOAT_LEAN_RADIANS = 0.14; // ~8 degrees
const FLOAT_BOB = 0.08;
const FLOAT_BOB_RADIANS_PER_SECOND = 3.4;
const FLOAT_SPEED_PX_PER_SECOND = 300;

export interface PlayOptions {
  fade?: number;
  // Keep the final pose until release().
  hold?: boolean;
}

type FlyMotion = {
  kind: "fly";
  target: THREE.Vector3;
  cruise: number;
  v: number;
  arrive: boolean;
  gait: Gait;
  resolve: (arrived: boolean) => void;
  settle: number;
  dir: THREE.Vector3 | null;
};
type FadeMotion = {
  kind: "fade";
  target: THREE.Vector3;
  phase: "out" | "in";
  resolve: (arrived: boolean) => void;
};
type Motion = FlyMotion | FadeMotion;

const FADE_SECONDS = 0.2;

// Gaze. Eye slide caps are fractions of the distance between the eyes (on
// Hazbot that is 14.9 art units, eye radius 3.37: hazbot/blender/01). Side
// 1.8 art units keeps the outer eye's edge inside the screen glass; up 0.7
// keeps it clear of the brows; down 1.2 is about as far as reads as "a little"
// below. LIFT moves the eyes toward the viewer as they slide, so an eye moving
// toward the face's centre (where the face bulges) is never cut by the glass;
// the camera looks straight down that axis, so it does not show.
const EYE_MAX_SIDE = 1.8 / 14.9;
const EYE_MAX_UP = 0.7 / 14.9;
const EYE_MAX_DOWN = 1.2 / 14.9;
const EYE_LIFT = 0.6 / 14.9;
// Head turn caps (radians).
const HEAD_MAX_YAW = THREE.MathUtils.degToRad(15);
const HEAD_MAX_PITCH_UP = THREE.MathUtils.degToRad(8);
const HEAD_MAX_PITCH_DOWN = THREE.MathUtils.degToRad(6);
// Plan 031, unit G (G4; the owner, 2026-12-15: "Leave Hazbot's point for now -- can he look upward? Turn his head
// sideways-up?"): while Hazbot holds a point (pointAt) at a target ABOVE his head, the head may pitch up to 20 degrees
// instead of 8. With his body turned three-quarters toward the target (pointAt), that pitch tips the face up and toward
// the target's side on screen: the "sideways-up" look. Procedural, on the existing head bone, on top of the point clip
// (no new art; the clip and the eye slide caps are unchanged). Any other gaze keeps the caps above. Tried and dropped:
// an extra on-screen roll of the head toward the target, which in the three-quarter view works against the pitch (the
// pitch already moves the top of the head away from the target) and cancelled most of the upward read.
export const HEAD_POINT_UP_PITCH = THREE.MathUtils.degToRad(20);
// Plan 031, unit K (K3; docs/completion/031-K.md; the owner, 2026-12-15, verbatim: "When Hazbot is trying to point to
// Next Page while standing at home, he points to the left instead of down. Can we have him tilt his head down slightly
// and move his hand inward to point down?"): while Hazbot holds a point (pointAt) at a target well BELOW his pointing
// shoulder (more than POINT_DOWN_MIN_ANGLE under the horizontal, on screen), two procedural offsets on top of the point
// clip, no new art:
//  - the arm: the pointing arm's upper bone (the ancestor of hand_L that hangs from the head's parent, arm_upper_L on
//    Hazbot's rig) turns about the camera's axis, so the hand swings in the picture plane from the clip's level point
//    toward the target: down and in toward the body. The turn is the angle, on screen, between shoulder->hand and
//    shoulder->target, capped at ARM_AIM_MAX, eased like the head;
//  - the head: its downward pitch cap is HEAD_POINT_DOWN_PITCH (12 degrees) instead of 6 ("tilt his head down slightly").
// Both end with the point (release, faceForward, clearGaze, stop), easing back. A level or upward point is unchanged
// (G4's upward look included). A rig with no such arm bone (or whose hand hangs from the head's parent directly) gets
// the head's tilt only.
export const POINT_DOWN_MIN_ANGLE = THREE.MathUtils.degToRad(25);
export const ARM_AIM_MAX = THREE.MathUtils.degToRad(80);
export const HEAD_POINT_DOWN_PITCH = THREE.MathUtils.degToRad(12);
// Critically damped springs (rad/s): the eyes settle (95%) in ~0.14 s, the head in ~0.43 s.
const EYE_OMEGA = 34;
const HEAD_OMEGA = 11;
// The gaze is at full deflection once the target is this many body heights
// from the head, and proportionally less nearer.
const GAZE_FULL_AT_BODY_HEIGHTS = 0.75;

/** One exact step of a critically damped spring toward `target`. */
function springStep(x: number, v: number, target: number, omega: number, dt: number): [number, number] {
  const y = x - target;
  const e = Math.exp(-omega * dt);
  const c = v + omega * y;
  return [target + (y + c * dt) * e, (v - omega * c * dt) * e];
}

function withCacheBust(url: string): string {
  // stale cached GLBs after asset rebuilds have repeatedly masqueraded as
  // animation bugs (Dot)
  // A production build inlines a small asset (clips.json, 789 bytes) as a data: URL, and a query string on a data: URL
  // is not a valid URL: the fetch failed and Hazbot never reached the stage on the deployed site (plan 032, 2026-12-15).
  if (/^(data|blob):/i.test(url)) return url;
  return `${url}${url.includes("?") ? "&" : "?"}v=${Date.now()}`;
}

export class Character implements Updatable {
  static async load(stage: Stage, opts: CharacterLoadOptions): Promise<Character> {
    const { url, clipsUrl } = opts;
    const [glbRes, clipsRes] = await Promise.all([fetch(withCacheBust(url)), fetch(withCacheBust(clipsUrl))]);
    if (!glbRes.ok) throw new Error(`${url}: HTTP ${glbRes.status}`);
    if (!clipsRes.ok) throw new Error(`${clipsUrl}: HTTP ${clipsRes.status}`);
    const [buffer, clipMeta] = await Promise.all([
      glbRes.arrayBuffer(),
      clipsRes.json() as Promise<ClipManifestEntry[]>,
    ]);
    const base = url.slice(0, url.lastIndexOf("/") + 1);
    const gltf = await new GLTFLoader().parseAsync(buffer, base);
    const problems = checkRig(describeLoadedRig(gltf, buffer.byteLength));
    if (problems.length) throw new RigContractError(url, problems);
    return new Character(stage, gltf, clipMeta, opts);
  }

  readonly stage: Stage;
  readonly root = new THREE.Group(); // screen position (the foot point) + facing
  readonly model: THREE.Object3D;
  readonly modelHeight: number;
  readonly mixer: THREE.AnimationMixer;
  readonly actions: Record<string, THREE.AnimationAction> = {};
  readonly meta: Record<string, ClipManifestEntry & { anchorShift?: [number, number] }> = {};
  readonly bones: Record<(typeof REQUIRED_NODES)[number], THREE.Object3D>;
  readonly emotes: EmoteBubble;

  pixelHeight = 160;
  home: ScreenPoint;
  reducedMotion = false;
  facingOverride = false;
  speedFactor = 1;

  private base: THREE.AnimationAction | null = null;
  private oneShot: THREE.AnimationAction | null = null;
  private holdingOneShot = false;
  private oneShotDone: (() => void) | null = null;
  private gaze: ScreenPoint | null = null;
  // Plan 031, unit G (G4): the screen side of a held point's target above the head (+1 right, -1 left), or 0 (none).
  private pointUpSide: -1 | 0 | 1 = 0;
  // Plan 031, unit K (K3): the held point's target when it is well below the pointing shoulder (null: none), the arm's
  // eased aim turn (radians about the camera axis) and its bookkeeping (undone before each mixer update, as the head's).
  private pointDownAt: ScreenPoint | null = null;
  private readonly armAim = { a: 0, v: 0 };
  private aimBone: THREE.Object3D | null = null;
  private readonly armBase = new THREE.Quaternion();
  private armApplied = false;
  // eased gaze, in units of the caps: e* = eyes, h* = head; x right, y up
  private readonly gazeState = { ex: 0, vex: 0, ey: 0, vey: 0, hx: 0, vhx: 0, hy: 0, vhy: 0 };
  private eyeSlide = { right: new THREE.Vector3(), up: new THREE.Vector3(), front: new THREE.Vector3() };
  private readonly eyeOffset = new THREE.Vector3();
  private readonly headBase = new THREE.Quaternion();
  private headApplied = false;
  private motion: Motion | null = null;
  private facing = 0;
  private targetFacing = 0;
  private clock = 0;
  private blinkAt = 2;
  private bobAmp = 0;
  private floatAmt = 0; // 0..1: how much of the float bob is applied
  private leanAmt = 0; // 0..1 of FLOAT_LEAN_RADIANS
  private opacity = 1;
  private covers: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  private readonly handTip: THREE.Vector3;
  private readonly materials: THREE.Material[] = [];
  private disposed = false;

  constructor(stage: Stage, gltf: Pick<GLTF, "scene" | "animations">, clipMeta: readonly ClipManifestEntry[], opts: Partial<CharacterLoadOptions> = {}) {
    this.stage = stage;
    this.model = gltf.scene;
    // the GLB origin is the foot point: no lift, unlike Dot
    const bbox = new THREE.Box3().setFromObject(this.model);
    this.modelHeight = Math.max(1e-3, bbox.max.y - Math.min(0, bbox.min.y));
    this.root.add(this.model);
    this.handTip = new THREE.Vector3(...(opts.handTip ?? [0, 0, 0]));
    stage.scene.add(this.root);

    // enforce hemisphere continuity on quaternion tracks: the exporter may
    // canonicalize key signs (q and -q are the same rotation), and linear
    // interpolation across such a flip takes the long way around
    for (const clip of gltf.animations) {
      for (const tr of clip.tracks) {
        if (!tr.name.endsWith(".quaternion")) continue;
        const v = tr.values;
        for (let i = 4; i < v.length; i += 4) {
          const dot = v[i]! * v[i - 4]! + v[i + 1]! * v[i - 3]! + v[i + 2]! * v[i - 2]! + v[i + 3]! * v[i - 1]!;
          if (dot < 0) {
            v[i] = -v[i]!;
            v[i + 1] = -v[i + 1]!;
            v[i + 2] = -v[i + 2]!;
            v[i + 3] = -v[i + 3]!;
          }
        }
      }
    }

    // An exporter may bake rest-pose tracks for every node into every clip,
    // which voids the layering contract at runtime: clips fight each other on
    // nodes they don't animate. Strip tracks that are constant at the bind
    // value; keep constant-but-posed tracks. (The contract check above ran on
    // the raw file, before this.)
    for (const clip of gltf.animations) {
      clip.tracks = clip.tracks.filter((tr) => {
        const stride = tr.getValueSize();
        const v = tr.values;
        for (let i = stride; i < v.length; i++) {
          if (Math.abs(v[i]! - v[i % stride]!) > 1e-4) return true; // animated
        }
        const dot = tr.name.lastIndexOf(".");
        const node = this.model.getObjectByName(tr.name.slice(0, dot));
        if (!node) return false;
        const prop = tr.name.slice(dot + 1);
        if (prop === "quaternion") {
          const q = node.quaternion;
          const d = v[0]! * q.x + v[1]! * q.y + v[2]! * q.z + v[3]! * q.w;
          return Math.abs(d) < 0.9999; // constant but not rest
        }
        const bind = (prop === "position" ? node.position : node.scale).toArray();
        for (let i = 0; i < stride; i++) {
          if (Math.abs(v[i]! - bind[i]!) > 1e-3) return true;
        }
        return false; // constant at rest: drop
      });
      clip.resetDuration();
    }

    this.mixer = new THREE.AnimationMixer(this.model);
    for (const m of clipMeta) this.meta[m.name] = m;
    for (const clip of gltf.animations) {
      const a = this.mixer.clipAction(clip);
      const loop = this.meta[clip.name]?.loop;
      a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
      a.clampWhenFinished = true;
      this.actions[clip.name] = a;
    }
    // blink bypasses the managed one-shot path (raw timer play), so it must
    // not clamp at its final frame — a clamped finished blink holds the eyes
    // at full weight forever, halving every later eye animation
    if (this.actions.blink) this.actions.blink.clampWhenFinished = false;

    const bones: Partial<Record<(typeof REQUIRED_NODES)[number], THREE.Object3D>> = {};
    for (const n of REQUIRED_NODES) {
      const b = this.model.getObjectByName(n);
      if (!b) throw new RigContractError("model", [{ kind: "missing-node", node: n }]);
      bones[n] = b;
    }
    this.bones = bones as Record<(typeof REQUIRED_NODES)[number], THREE.Object3D>;
    // Plan 031, unit K (K3): the pointing arm's upper bone, the ancestor of hand_L whose parent is the head's parent
    // (arm_upper_L under torso on Hazbot's rig). None when hand_L itself hangs there (no arm to turn) or no such ancestor.
    {
      const torso = this.bones.head.parent;
      let n: THREE.Object3D | null = this.bones.hand_L;
      while (n && n.parent && n.parent !== torso) n = n.parent;
      this.aimBone = n && n.parent === torso && n !== this.bones.hand_L ? n : null;
    }
    // bind-pose bookkeeping for the gaze pass: each eye's rest position, and
    // the slide directions (screen-right, up, front at rest) as vectors in the
    // eyes' parent frame, each as long as the distance between the eyes
    this.model.updateMatrixWorld(true);
    for (const n of ["eye_L", "eye_R"] as const) this.bones[n].userData.restPosition = this.bones[n].position.clone();
    {
      const eyeL = this.bones.eye_L;
      const parent = eyeL.parent ?? this.model;
      const pL = eyeL.getWorldPosition(new THREE.Vector3());
      const spacing = Math.max(1e-6, pL.distanceTo(this.bones.eye_R.getWorldPosition(new THREE.Vector3())));
      // model-frame directions in world (the model is not yet yawed or scaled
      // by the root, but the GLB's own node transforms are honoured)
      const qModel = this.model.getWorldQuaternion(new THREE.Quaternion());
      const local = (dir: THREE.Vector3) => {
        const w = dir.applyQuaternion(qModel).multiplyScalar(spacing).add(pL);
        return parent.worldToLocal(w).sub(parent.worldToLocal(pL.clone()));
      };
      this.eyeSlide = {
        right: local(new THREE.Vector3(0, 0, -1)),
        up: local(new THREE.Vector3(0, 1, 0)),
        front: local(FRONT.clone()),
      };
      // (both shipped rigs parent both eyes to the head, so this one vector
      // means the same on both; a rig that split them would still get
      // parallel eyes as long as the two parents share an orientation)
    }

    this.model.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        if (this.materials.includes(m)) continue;
        m.userData.baseOpacity = m.opacity;
        m.userData.baseTransparent = m.transparent;
        this.materials.push(m);
      }
    });

    // Emotes float above the head; Dot's sizes were tuned for a 3.7-unit
    // model, so the bubble lives in a holder scaled to this model.
    const k = this.modelHeight / DOT_HEIGHT;
    const emoteHolder = new THREE.Group();
    emoteHolder.scale.setScalar(k);
    this.root.add(emoteHolder);
    this.emotes = new EmoteBubble(emoteHolder, { height: DOT_HEIGHT + 0.85, fontUrl: opts.fontUrl ?? DEFAULT_FONT_URL });

    this.mixer.addEventListener("finished", (e) => {
      if (e.action === this.oneShot && !this.holdingOneShot) this.endOneShot();
    });

    this.setBase("idle", 0);
    this.home = opts.home ?? { x: stage.width / 2, y: stage.height / 2 };
    this.setPixelHeight(opts.pixelHeight ?? 160);
    this.setPosition(this.home.x, this.home.y);
    stage.add(this);
  }

  // ------------------------------------------------------------ placement
  /** Put the foot point at a viewport pixel, immediately. */
  setPosition(px: number, py: number): void {
    this.root.position.copy(this.stage.worldFromScreen(px, py));
  }

  /** The foot point in viewport pixels. */
  footPoint(): ScreenPoint {
    return this.stage.screenFromWorld(this.root.position);
  }

  /** The head node in viewport pixels, as currently animated. */
  headPoint(): ScreenPoint {
    this.root.updateMatrixWorld(true);
    return this.stage.screenFromWorld(this.bones.head.getWorldPosition(new THREE.Vector3()));
  }

  /** Display height of the character in pixels. */
  setPixelHeight(px: number): void {
    this.pixelHeight = px;
    this.root.scale.setScalar(px / (this.modelHeight * this.stage.pixelsPerUnit));
  }

  setHome(px: number, py: number): void {
    this.home = { x: px, y: py };
  }

  setReducedMotion(on: boolean): void {
    this.reducedMotion = on;
  }

  // ------------------------------------------------------------ animation
  setBase(name: ClipName, fade = 0.35): void {
    const next = this.actions[name];
    if (!next || this.base === next) return;
    next.reset().fadeIn(fade).play();
    if (this.base) this.base.fadeOut(fade);
    this.base = next;
  }

  /**
   * Play a one-shot clip over/instead of the base loop. With `hold`, keep the
   * final pose until release(). Resolves when the clip finishes (immediately
   * for holds, and for a clip the rig does not have).
   */
  play(name: ClipName, { fade = 0.25, hold = false }: PlayOptions = {}): Promise<void> {
    const a = this.actions[name];
    if (!a) return Promise.resolve();
    if (name === "blink") {
      a.reset().play();
      return Promise.resolve();
    }
    if (this.oneShot) this.endOneShot(0.1);
    // clips with net root displacement are authored with the END pose as rest
    // frame; shift the screen anchor by the same offset at launch, with zero
    // fade, so the takeoff is seamless and it ends parked at the new anchor
    const shift = this.meta[name]?.anchorShift;
    if (shift) {
      const s = this.root.scale.x;
      this.root.position.z -= shift[0] * s; // std x(right) -> world -z
      this.root.position.y += shift[1] * s;
      fade = 0;
    }
    this.oneShot = a;
    this.holdingOneShot = hold;
    a.reset().fadeIn(fade).play();
    this.base?.fadeOut(fade);
    if (hold) return Promise.resolve();
    return new Promise((res) => {
      this.oneShotDone = res;
    });
  }

  /** Make `name` the base loop while a held one-shot owns the pose: no fade in, so
   *  the hold keeps full weight; endOneShot() fades the new base in on release. */
  private setBaseUnderHold(name: ClipName): void {
    const next = this.actions[name];
    if (!next || this.base === next) return;
    this.base?.stop();
    next.reset().setEffectiveWeight(0).play();
    this.base = next;
  }

  release(fade = 0.35): void {
    this.pointUpSide = 0;
    this.pointDownAt = null;
    if (this.oneShot) this.endOneShot(fade);
  }

  /** Plan 031 iteration 3, I3-T1: back to the neutral pose, facing the viewer: a held point is released, the gaze
   *  cleared and the yaw eased back to 0. Motion in flight is not touched (a move faces its way and settles facing
   *  forward, as before). */
  faceForward(fade = 0.35): void {
    this.release(fade);
    this.clearGaze();
    if (!this.motion && !this.facingOverride) this.targetFacing = 0;
  }

  /** Cancel any in-flight motion / one-shot / hold / gaze / emote and return
   *  to the idle base. Pending moveTo promises resolve `false`. */
  stop(fade = 0.2): void {
    this.endMotion(false);
    this.setOpacity(1);
    this.targetFacing = 0;
    if (this.oneShot) this.endOneShot(fade);
    this.clearGaze();
    this.clearEmote();
    this.clearCovers(); // never leave the body half-hidden
    this.setBase("idle", fade);
  }

  private endOneShot(fade = 0.35): void {
    this.oneShot?.fadeOut(fade);
    this.oneShot = null;
    this.holdingOneShot = false;
    this.base?.reset().fadeIn(fade).play();
    const done = this.oneShotDone;
    this.oneShotDone = null;
    done?.();
  }

  // ------------------------------------------------------------ locomotion
  /**
   * Travel so the FOOT POINT ends at viewport pixel (px, py). Resolves `true`
   * on arrival, `false` if a later command superseded it. Under reduced
   * motion it fades out, jumps, and fades in instead of flying.
   */
  moveTo(px: number, py: number, { pixelsPerSecond, arrive = true, base = "travel", gait = "float" }: MoveOptions = {}): Promise<boolean> {
    const speed = pixelsPerSecond ?? (gait === "float" ? FLOAT_SPEED_PX_PER_SECOND : 260) * this.speedFactor;
    const target = this.stage.worldFromScreen(px, py);
    const carryV = this.motion?.kind === "fly" ? this.motion.v : 0; // chained legs keep their speed
    this.endMotion(false);
    return new Promise((resolve) => {
      if (this.reducedMotion) {
        this.motion = { kind: "fade", target, phase: "out", resolve };
        return;
      }
      // a float keeps the idle clip as its base: no limb cycle at all
      // (a float that begins while a walk's limb cycle is still fading out
      // cuts it over 0.2 s; from rest there is nothing to cut)
      if (gait === "float") this.setBase("idle", 0.2);
      else this.setBase(base);
      // Dot's motion profile: attack ramp -> uniform cruise -> sharp late
      // brake; arrive:true adds the overshoot-settle, arrive:false carries
      // speed through the corner for waypoint chains
      this.motion = {
        kind: "fly",
        target,
        cruise: speed / this.stage.pixelsPerUnit,
        v: carryV,
        arrive,
        gait,
        resolve,
        settle: -1,
        dir: null,
      };
    });
  }

  /** Go to the home point (rest position): floats by default; with
   *  `gait: "walk"` the go-home clip is the travel clip. */
  goHome(opts: Omit<MoveOptions, "base"> = {}): Promise<boolean> {
    return this.moveTo(this.home.x, this.home.y, { ...opts, base: "go-home" });
  }

  private endMotion(arrived: boolean): void {
    const m = this.motion;
    this.motion = null;
    m?.resolve(arrived);
  }

  /** Face a screen x (yaw only); within 30 px faces the viewer. */
  faceToward(px: number): void {
    if (this.facingOverride) return;
    const here = this.footPoint();
    this.targetFacing = Math.abs(px - here.x) < 30 ? 0 : px > here.x ? Math.PI / 2 : -Math.PI / 2;
  }

  /** Viewport position of a hand tip (Dot's pawScreen). */
  handPoint(side: "L" | "R" = "L"): ScreenPoint {
    const b = this.bones[`hand_${side}`];
    this.root.updateMatrixWorld(true);
    const p = b.getWorldPosition(new THREE.Vector3());
    const q = b.getWorldQuaternion(new THREE.Quaternion());
    const s = b.getWorldScale(new THREE.Vector3()).x;
    p.add(this.handTip.clone().applyQuaternion(q).multiplyScalar(s));
    return this.stage.screenFromWorld(p);
  }

  /** Turn three-quarters toward a point, look at it, and point; the pose
   *  holds until release(). */
  pointAt(px: number, py: number): Promise<void> {
    const right = px > this.footPoint().x;
    this.targetFacing = (right ? 1 : -1) * Math.PI * 0.38;
    this.lookAt(px, py);
    // Plan 031, unit G (G4): a target above the head gets the upward, sideways-up look (gazePass), until the point is
    // released or the gaze cleared.
    this.pointUpSide = py < this.headPoint().y ? (right ? 1 : -1) : 0;
    // Plan 031, unit K (K3): a target well below the pointing shoulder gets the downward point (aimPass, gazePass).
    this.pointDownAt = this.pointsDown(px, py) ? { x: px, y: py } : null;
    return this.play("point", { hold: true });
  }

  /** Turn toward a region and sweep a gesture over it (one-shot). */
  indicateAt(px: number, py: number): Promise<void> {
    const right = px > this.footPoint().x;
    this.targetFacing = (right ? 1 : -1) * Math.PI * 0.38;
    this.lookAt(px, py);
    return this.play("indicate-region");
  }

  /** Spawn a visual double of a point at (px, py) — see props.ts. */
  spawnDot(px: number, py: number, opts?: PointDoubleOptions): PointDouble {
    return new PointDouble(this.stage, px, py, opts);
  }

  // ------------------------------------------------------------ covers
  // "Behind furniture" is faked with depth-occluder quads: invisible
  // (colorWrite:false) depth-writing rectangles between the camera and the
  // character, rendered first — fragments behind them fail the depth test and
  // the transparent canvas shows the page through.

  /** Hide whatever parts of the body sit behind these viewport rects. */
  coverRects(rects: readonly { x: number; y: number; w: number; h: number }[]): void {
    this.clearCovers();
    const ppu = this.stage.pixelsPerUnit;
    this.covers = rects.map((r) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(r.w / ppu, r.h / ppu), new THREE.MeshBasicMaterial({ colorWrite: false }));
      const c = this.stage.worldFromScreen(r.x + r.w / 2, r.y + r.h / 2);
      m.position.set(4, c.y, c.z); // between camera (+X) and the character
      m.rotation.y = Math.PI / 2; // face the ortho camera
      m.renderOrder = -1; // depth-fill before the character renders
      this.stage.scene.add(m);
      return m;
    });
  }

  clearCovers(): void {
    for (const m of this.covers) {
      m.parent?.remove(m);
      m.geometry.dispose();
      m.material.dispose();
    }
    this.covers = [];
  }

  // ------------------------------------------------------------ emotes
  /** Show '?', '!', or '?!' bobbing above the head. duration 0 = sticky. */
  emote(symbols: string, opts?: { duration?: number }): Promise<void> {
    return this.emotes.show(symbols, opts);
  }

  clearEmote(): void {
    this.emotes.hide();
  }

  // ------------------------------------------------------------ gaze
  // The eyes are flat buttons on the face. Rotating their bones (Dot's way)
  // swings them about a pivot deep inside the head and shears them off the
  // face, so gaze instead SLIDES both eyes, by one shared offset, across the
  // face toward the target, and turns the head a little after them.
  lookAt(px: number, py: number): void {
    this.gaze = { x: px, y: py };
  }

  clearGaze(): void {
    this.gaze = null;
    this.pointUpSide = 0;
    this.pointDownAt = null;
  }

  // Plan 031, unit K (K3): the pointing shoulder on screen (the aim bone's origin; no aim bone: the head's).
  private shoulderPoint(): ScreenPoint {
    this.root.updateMatrixWorld(true);
    const b = this.aimBone ?? this.bones.head;
    return this.stage.screenFromWorld(b.getWorldPosition(new THREE.Vector3()));
  }

  /** Plan 031, unit K (K3): whether a point at (px, py) is a downward point: the target is more than
   *  POINT_DOWN_MIN_ANGLE below the horizontal through the pointing shoulder, on screen. */
  pointsDown(px: number, py: number): boolean {
    const s = this.shoulderPoint();
    const dy = py - s.y;
    return dy > 0 && Math.atan2(dy, Math.abs(px - s.x)) > POINT_DOWN_MIN_ANGLE;
  }

  /** Plan 031, unit K (K3): undo last frame's arm turn before the mixer runs (the head's rule, unGazeHead). */
  private unAimArm(): void {
    if (this.armApplied && this.aimBone) this.aimBone.quaternion.copy(this.armBase);
    this.armApplied = false;
  }

  /** Plan 031, unit K (K3): turn the pointing arm, about the camera's axis, from where the clip put the hand toward a
   *  downward point's target (capped), eased; eases back to 0 when no downward point is held. */
  private aimPass(dt: number): void {
    const bone = this.aimBone;
    if (!bone) return;
    let want = 0;
    this.root.updateMatrixWorld(true);
    if (this.pointDownAt) {
      const s = this.stage.screenFromWorld(bone.getWorldPosition(new THREE.Vector3()));
      const h = this.handPoint("L");
      const t = this.pointDownAt;
      const hx = h.x - s.x;
      const hy = h.y - s.y;
      const tx = t.x - s.x;
      const ty = t.y - s.y;
      if (Math.hypot(hx, hy) > 1e-3 && Math.hypot(tx, ty) > 1e-3) {
        // the turn, on screen (x right, y down), from shoulder->hand to shoulder->target, in (-pi, pi]
        let d = Math.atan2(ty, tx) - Math.atan2(hy, hx);
        while (d > Math.PI) d -= 2 * Math.PI;
        while (d <= -Math.PI) d += 2 * Math.PI;
        // The hand is measured where the clip alone put it (last frame's turn was undone before the mixer ran). A turn by
        // +a about world +X (toward the camera) is a turn by -a on screen (y down): the stage's mapping, screen right =
        // world -Z, screen down = world -Y.
        want = Math.max(-ARM_AIM_MAX, Math.min(ARM_AIM_MAX, -d));
      } else want = this.armAim.a;
    }
    if (this.reducedMotion) {
      this.armAim.a = want;
      this.armAim.v = 0;
    } else [this.armAim.a, this.armAim.v] = springStep(this.armAim.a, this.armAim.v, want, HEAD_OMEGA, dt);
    if (Math.abs(this.armAim.a) < 1e-6) return;
    const parentWorld = bone.parent ? bone.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion();
    const aroundCamera = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), this.armAim.a);
    const local = parentWorld.clone().invert().multiply(aroundCamera).multiply(parentWorld);
    this.armBase.copy(bone.quaternion);
    bone.quaternion.premultiply(local);
    this.armApplied = true;
  }

  /** Undo last frame's head turn, so the mixer (or nothing, when no playing
   *  clip keys the head) starts from the un-offset pose: the offset can never
   *  accumulate. Called before mixer.update. */
  private unGazeHead(): void {
    if (this.headApplied) this.bones.head.quaternion.copy(this.headBase);
    this.headApplied = false;
  }

  private gazePass(dt: number): void {
    // where the character wants to look, in its own model frame (front +X,
    // up +Y, screen-right at rest -Z), as a direction whose length (0..1)
    // saturates once the target is about a body height from the head
    let ex = 0;
    let ey = 0;
    this.root.updateMatrixWorld(true);
    if (this.gaze) {
      const head = this.stage.screenFromWorld(this.bones.head.getWorldPosition(new THREE.Vector3()));
      const sx = this.gaze.x - head.x;
      const sy = this.gaze.y - head.y;
      const dist = Math.hypot(sx, sy);
      if (dist > 1e-6) {
        const amount = Math.min(1, dist / (GAZE_FULL_AT_BODY_HEIGHTS * this.pixelHeight));
        const a = this.stage.worldFromScreen(head.x, head.y);
        const dirWorld = this.stage
          .worldFromScreen(head.x + (sx / dist) * 100, head.y + (sy / dist) * 100)
          .sub(a)
          .normalize();
        const qModel = this.model.getWorldQuaternion(new THREE.Quaternion());
        const d = dirWorld.applyQuaternion(qModel.invert()).multiplyScalar(amount);
        // a target straight ahead of a side-on character projects to ~0 here:
        // it is already looking that way
        ex = Math.max(-1, Math.min(1, -d.z));
        ey = Math.max(-1, Math.min(1, d.y));
      }
    }

    const g = this.gazeState;
    // eyes: a quick, saccade-like critically damped ease
    [g.ex, g.vex] = springStep(g.ex, g.vex, ex, EYE_OMEGA, dt);
    [g.ey, g.vey] = springStep(g.ey, g.vey, ey, EYE_OMEGA, dt);
    // head: follows more slowly; none under reduced motion
    const headScale = this.reducedMotion ? 0 : 1;
    [g.hx, g.vhx] = springStep(g.hx, g.vhx, ex * headScale, HEAD_OMEGA, dt);
    [g.hy, g.vhy] = springStep(g.hy, g.vhy, ey * headScale, HEAD_OMEGA, dt);

    // eye slide, in the eyes' parent (head) frame: one offset for both eyes
    const s = this.eyeSlide;
    const up = g.ey >= 0 ? EYE_MAX_UP : EYE_MAX_DOWN;
    const lift = EYE_LIFT * Math.min(1, Math.max(Math.abs(g.ex), Math.abs(g.ey)));
    this.eyeOffset
      .copy(s.right)
      .multiplyScalar(g.ex * EYE_MAX_SIDE)
      .addScaledVector(s.up, g.ey * up)
      .addScaledVector(s.front, lift);
    for (const n of ["eye_L", "eye_R"] as const) {
      const b = this.bones[n];
      b.position.copy(b.userData.restPosition as THREE.Vector3).add(this.eyeOffset);
    }

    // head turn: an offset on top of whatever the mixer produced this frame,
    // about the character's own up (yaw) and sideways (pitch) axes
    const head = this.bones.head;
    this.headBase.copy(head.quaternion);
    const yaw = g.hx * HEAD_MAX_YAW;
    // Plan 031, unit G (G4): during a point at a target above, the larger upward pitch.
    const upLook = this.pointUpSide !== 0 && g.hy > 0;
    // Plan 031, unit K (K3): during a downward point, the larger downward pitch ("tilt his head down slightly").
    const downLook = this.pointDownAt !== null && g.hy < 0;
    const pitch = g.hy * (g.hy >= 0 ? (upLook ? HEAD_POINT_UP_PITCH : HEAD_MAX_PITCH_UP) : downLook ? HEAD_POINT_DOWN_PITCH : HEAD_MAX_PITCH_DOWN);
    if (Math.abs(yaw) > 1e-6 || Math.abs(pitch) > 1e-6) {
      // model-frame axes, expressed in the head's parent frame
      const toParent = head.parent ? head.parent.getWorldQuaternion(new THREE.Quaternion()).invert() : new THREE.Quaternion();
      toParent.multiply(this.model.getWorldQuaternion(new THREE.Quaternion()));
      const yawAxis = new THREE.Vector3(0, 1, 0).applyQuaternion(toParent);
      const pitchAxis = new THREE.Vector3(0, 0, 1).applyQuaternion(toParent);
      // +X (front) toward -Z (screen right) is +yaw about +Y; toward +Y (up) is +pitch about +Z
      const offset = new THREE.Quaternion()
        .setFromAxisAngle(yawAxis, yaw)
        .multiply(new THREE.Quaternion().setFromAxisAngle(pitchAxis, pitch));
      head.quaternion.premultiply(offset);
      this.headApplied = true;
    }
  }

  // ------------------------------------------------------------ fading
  private setOpacity(o: number): void {
    this.opacity = o;
    for (const m of this.materials) {
      const wantTransparent = o < 1 || (m.userData.baseTransparent as boolean);
      if (m.transparent !== wantTransparent) {
        m.transparent = wantTransparent;
        m.needsUpdate = true;
      }
      m.opacity = (m.userData.baseOpacity as number) * o;
    }
    this.root.visible = o > 0.001;
  }

  // ------------------------------------------------------------ frame tick
  update(dt: number): void {
    if (this.disposed) return;
    this.clock += dt;
    this.unGazeHead();
    this.unAimArm();
    this.mixer.update(dt);

    const m = this.motion;
    if (m?.kind === "fade") {
      if (m.phase === "out") {
        this.setOpacity(Math.max(0, this.opacity - dt / FADE_SECONDS));
        if (this.opacity <= 0) {
          this.root.position.copy(m.target);
          m.phase = "in";
        }
      } else {
        this.setOpacity(Math.min(1, this.opacity + dt / FADE_SECONDS));
        if (this.opacity >= 1) {
          this.root.position.copy(m.target);
          this.endMotion(true);
        }
      }
    } else if (m?.kind === "fly") {
      if (m.settle >= 0) {
        // arrival ritual: small overshoot past the target, ease back, done
        m.settle += dt;
        const s = m.settle;
        const ov = 0.16 * Math.sin(Math.min(1, s / 0.28) * Math.PI) * Math.max(0, 1 - s / 0.45);
        this.root.position.copy(m.target).addScaledVector(m.dir!, ov);
        if (s >= 0.45) {
          this.root.position.copy(m.target);
          // A one-shot held since before arrival (a point that began while this move was still
          // flying: the dispatcher abandons a realiser after 20 s, so under a stalled page the next
          // action can start mid-flight) keeps its facing and its weight. Swap the base to idle
          // underneath it without fading it in; release() fades it in (docs/completion/M3a.md,
          // "the lost point hold"; plan 004 amendment 99).
          if (this.holdingOneShot) this.setBaseUnderHold("idle");
          else if (!this.facingOverride) {
            this.targetFacing = 0;
            this.setBase("idle");
          }
          this.endMotion(true);
        }
      } else {
        const delta = m.target.clone().sub(this.root.position);
        const dist = delta.length();
        // attack fast, cruise uniform, brake sharply near the target
        // a float eases in and out more softly than a walk
        const floating = m.gait === "float";
        const brakeDist = m.arrive ? m.cruise * (floating ? 0.5 : 0.24) : 0;
        const want = dist < brakeDist ? Math.max((floating ? 0.12 : 0.18) * m.cruise, m.cruise * (dist / brakeDist) ** 1.5) : m.cruise;
        m.v += (want - m.v) * Math.min(1, dt * (want > m.v ? (floating ? 4 : 10) : floating ? 9 : 16));
        const step = m.v * dt;
        // a held gesture (a point) owns the facing until release(); see the arrival settle below
        if (!this.holdingOneShot) this.faceToward(this.stage.screenFromWorld(m.target).x);
        if (dist <= Math.max(step, 0.02)) {
          m.dir = dist > 1e-5 ? delta.normalize() : new THREE.Vector3(0, 0, -1);
          if (m.arrive) {
            m.settle = 0; // begin the overshoot-settle
          } else {
            this.root.position.copy(m.target); // chained leg: keep speed, go
            this.endMotion(true);
          }
        } else {
          delta.normalize();
          m.dir = delta;
          this.root.position.addScaledVector(delta, step);
          if (!floating) this.root.position.y += Math.sin(this.clock * 5) * 0.012; // travel bob
        }
      }
    }

    // facing (eased yaw)
    this.facing += (this.targetFacing - this.facing) * Math.min(1, dt * 6);
    this.root.rotation.y = this.facing;

    // blink scheduling (eye clip, if the rig has one)
    if (this.clock > this.blinkAt) {
      void this.play("blink");
      this.blinkAt = this.clock + 1.8 + Math.random() * 3.5;
    }

    // ambient bounce; none under reduced motion
    const bobTarget = this.reducedMotion ? 0 : 0.05 * (this.modelHeight / DOT_HEIGHT);
    this.bobAmp += (bobTarget - this.bobAmp) * Math.min(1, dt * 1.5);

    // float: lean toward the direction of travel (the model faces +X in its
    // own frame, which the yaw turns toward the destination) and a gentle
    // bob; both ease in and out, and neither exists under reduced motion
    const flying = m?.kind === "fly" && m.gait === "float" && m.settle < 0 && !this.reducedMotion;
    const leanTarget = flying ? Math.min(1, m.v / m.cruise) : 0;
    this.leanAmt += (leanTarget - this.leanAmt) * Math.min(1, dt * 6);
    this.floatAmt += ((flying ? 1 : 0) - this.floatAmt) * Math.min(1, dt * 5);
    this.model.rotation.z = -FLOAT_LEAN_RADIANS * this.leanAmt;
    const unit = this.modelHeight / DOT_HEIGHT;
    this.model.position.y =
      Math.sin(this.clock * 2.1) * this.bobAmp * (1 - this.floatAmt) +
      this.floatAmt * FLOAT_BOB * unit * (0.6 + 0.4 * Math.sin(this.clock * FLOAT_BOB_RADIANS_PER_SECOND));

    this.emotes.update(dt, this.facing);
    this.gazePass(dt);
    // Plan 031, unit K (K3): after the clip and the gaze, the downward point's arm turn.
    this.aimPass(dt);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.endMotion(false);
    const done = this.oneShotDone;
    this.oneShotDone = null;
    done?.();
    this.clearCovers();
    this.stage.remove(this);
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.model);
    this.emotes.dispose();
    this.root.parent?.remove(this.root);
    this.root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) mesh.geometry.dispose();
    });
    for (const mat of this.materials) mat.dispose();
  }
}
