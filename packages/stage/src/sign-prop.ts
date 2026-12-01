// The sign a family character holds at its side (plan FK5 and Unit F2): a pole
// and a board built at runtime, attached to the `grip_L` or `grip_R` socket.
//
// - The pole runs along the socket's +Y, which the shared clips hold at world
//   up in `sign-hold`, `rest-sign` and `thrust-sign` (F1 guidance for F2).
// - A STANCE sets how high on the pole the hand sits: the fraction of the
//   pole's length below the fist. The board sits on the top of the pole.
// - The board is `cols` x `rows` cells with a canvas texture on each face, so a
//   longer answer is a wider or taller board. How long answers are laid out
//   among several characters is group design and is NOT decided here (FK5).
// - The board turns about the pole to face the character's front, so the face
//   reads to the camera whatever the socket's roll; `flip` turns it half a
//   turn, showing the back face.
// - The pole may lean (sign.clear.tilt_deg) but the board stays level: it
//   turns in its own plane against the lean (owner decision FR-1).
// - `thrust` plays `thrust-sign` (which slides the hand up the telescope) and
//   ALSO slides the pole up through the fist (rig spec: "the pole shoots up
//   through the fist"; Amendment F1-b). The slide follows the telescope's own
//   extension, so it starts, peaks and ends with the clip.
// - Under reduced motion `thrust` does nothing: the sign stays in `sign-hold`.
//
// Sizes are in the character's GLB units (the prop is a child of the socket,
// so it takes the character's scale). Positions reported are world space;
// project them with the stage or the camera.
import * as THREE from "three";
import { contentTexture, type CardContent } from "./screen-card";

export type Hand = "L" | "R";
export type SignState = "stowed" | "producing" | "hold" | "raising" | "resting" | "rest" | "flipping" | "swapping" | "thrusting";

/** How a sign op ended: true when it ran to its end, false when a later op superseded it. */
export type SignResult = boolean;

export interface SignPlayOptions {
  loop?: boolean;
  reverse?: boolean;
  /** Cross-fade from the current sign pose, seconds. */
  fade?: number;
}

/** What a character offers a sign. FamilyCharacter implements it. */
export interface SignHost {
  readonly model: THREE.Object3D;
  readonly reducedMotion: boolean;
  readonly defaultHand: Hand;
  /**
   * Per-character sign geometry from the sidecar (`manifest.json` sign.clear,
   * Amendment F3-a), GLB units unscaled: `pole_length` = grip socket to the
   * board's bottom edge along the pole; `tilt_deg` = how far the pole leans
   * outward about the front axis at the grip, to clear the head.
   */
  readonly signClear?: { readonly pole_length?: number; readonly tilt_deg?: number };
  /** The grip socket of a hand. */
  grip(hand: Hand): THREE.Object3D;
  /** How far the telescope of an arm is extended, 0 (rest) .. 1 (full stroke). */
  telescopeExtension(hand: Hand): number;
  /** Play a sign clip's tracks for one arm ("L"/"R") or both, over the body clips. Resolves true at its end, false if superseded. */
  playSign(name: string, side: Hand | "both", opts?: SignPlayOptions): Promise<boolean>;
  /** Progress of the sign clip playing, 0..1 in the direction of play; null when none. */
  signProgress(): number | null;
  /** Stop the sign clip and put the bones it moved back to rest. */
  stopSign(): void;
  /** Seconds and the hand-over point of a clip, from the sidecar. */
  clipInfo(name: string): { seconds: number; contact?: number } | undefined;
  /** Called by the sign when it is created and disposed. */
  adoptSign(sign: SignProp | null): void;
}

export interface SignOptions {
  /** Board width in cells (default 1). */
  cols?: number;
  /** Board height in cells (default 1). */
  rows?: number;
  /** Edge of a cell, character GLB units (default 0.5: about 40 px on a scale-1 character beside a 160 px Hazbot). */
  cellSize?: number;
  /** Pole length from its foot to the board's bottom edge, GLB units (default 1.55). */
  poleLength?: number;
  /** Fraction of the pole below the fist, 0..1 (default 0.3). */
  stance?: number;
  /** Outward lean of the pole about the character's front axis, degrees (default: the sidecar's sign.clear.tilt_deg, else 0). */
  tiltDeg?: number;
  /** How far the pole slides up through the fist at the thrust's peak, GLB units (default 0.4). */
  thrustSlide?: number;
  /** What the front and back faces show (default: blank boards). */
  front?: CardContent;
  back?: CardContent;
}

export const SIGN_DEFAULTS = {
  cols: 1,
  rows: 1,
  cellSize: 0.5,
  poleLength: 1.55,
  stance: 0.3,
  thrustSlide: 0.4,
} as const;

const POLE_RADIUS = 0.022;
const BOARD_THICKNESS = 0.03;
const TEXTURE_PX_PER_CELL = 128;
const THRUST_FADE = 0.08;
// FR-1: the board is fully levelled while the pole is within LEVEL_FULL of
// upright, follows the pole beyond LEVEL_NONE, and blends between.
const LEVEL_FULL = THREE.MathUtils.degToRad(25);
const LEVEL_NONE = THREE.MathUtils.degToRad(50);
const LOOK_RATE = 14; // 1/s: emphasis easing (about 0.2 s to settle)
const REATTACH_RATE = 12; // 1/s: how fast the pole settles into the new fist after a hand-over

const smooth = (t: number): number => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

export class SignProp {
  readonly host: SignHost;
  /** Child of the grip socket; its origin is the fist. */
  readonly holder = new THREE.Group();
  /** Child of the holder: slides along the pole axis (the thrust's slide). */
  readonly slider = new THREE.Group();
  readonly pole: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshStandardMaterial>;
  readonly board: THREE.Mesh<THREE.BoxGeometry, THREE.Material[]>;
  /** The point on the pole the fist holds (the stance point). */
  readonly gripMarker = new THREE.Object3D();
  readonly cols: number;
  readonly rows: number;
  readonly cellSize: number;
  readonly poleLength: number;
  readonly thrustSlide: number;
  /** Outward lean of the pole, radians (toward the holding hand's side). */
  readonly tilt: number;

  hand: Hand;
  state: SignState = "stowed";
  /** True when the back face is toward the viewer. */
  flipped = false;

  private stance: number;
  private flipAngle = 0;
  private tiltSide = 1; // eased: +1 leaning to the right hand's side, -1 to the left's, 0 upright
  private slide = 0;
  /** Emphasis (task C4, owner 2026-11-30): eased toward `lookTarget`; see setLook. */
  private look = { lift: 0, opacity: 1, bright: 1 };
  private lookTarget = { lift: 0, opacity: 1, bright: 1 };
  private growth = 1;
  private op = 0; // the current op's token: a later op supersedes an earlier one
  private contactDone = false;
  private swapFrom: Hand = "R";
  private readonly faces: { front: THREE.MeshBasicMaterial; back: THREE.MeshBasicMaterial; edge: THREE.MeshStandardMaterial };
  private disposed = false;

  constructor(host: SignHost, opts: SignOptions = {}) {
    this.host = host;
    this.cols = Math.max(1, Math.round(opts.cols ?? SIGN_DEFAULTS.cols));
    this.rows = Math.max(1, Math.round(opts.rows ?? SIGN_DEFAULTS.rows));
    this.cellSize = opts.cellSize ?? SIGN_DEFAULTS.cellSize;
    this.poleLength = opts.poleLength ?? SIGN_DEFAULTS.poleLength;
    this.stance = opts.stance ?? SIGN_DEFAULTS.stance;
    // the sidecar's geometry (Amendment F3-a), unless the caller set the pole:
    // the board's bottom edge sits sign.clear.pole_length above the fist, and
    // the pole below the fist keeps the default length (it must stay longer
    // than the thrust's slide, or the pole would leave the fist)
    const clear = host.signClear;
    if (opts.poleLength === undefined && opts.stance === undefined && clear?.pole_length !== undefined) {
      const below = SIGN_DEFAULTS.stance * SIGN_DEFAULTS.poleLength;
      this.poleLength = clear.pole_length + below;
      this.stance = below / this.poleLength;
    }
    this.tilt = THREE.MathUtils.degToRad(opts.tiltDeg ?? clear?.tilt_deg ?? 0);
    this.thrustSlide = opts.thrustSlide ?? SIGN_DEFAULTS.thrustSlide;
    this.hand = host.defaultHand;

    const w = this.cols * this.cellSize;
    const h = this.rows * this.cellSize;
    const edge = new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.8, metalness: 0 });
    const face = (content: CardContent | undefined) =>
      new THREE.MeshBasicMaterial({
        map: contentTexture(content ?? "", this.cols * TEXTURE_PX_PER_CELL, this.rows * TEXTURE_PX_PER_CELL, {
          background: "#fffdf6",
          ink: "#1d2433",
          border: 10,
          flipY: true, // BoxGeometry UVs: v 0 = bottom
        }),
      });
    this.faces = { front: face(opts.front), back: face(opts.back), edge };
    // BoxGeometry groups: +x, -x, +y, -y, +z (front), -z (back)
    this.board = new THREE.Mesh(new THREE.BoxGeometry(w, h, BOARD_THICKNESS), [edge, edge, edge, edge, this.faces.front, this.faces.back]);
    this.board.name = "sign_board";
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.55, metalness: 0.1 });
    // the pole runs up behind the board to its middle
    this.pole = new THREE.Mesh(new THREE.CylinderGeometry(POLE_RADIUS, POLE_RADIUS, 1, 12), poleMat);
    this.pole.name = "sign_pole";
    this.gripMarker.name = "sign_grip";
    this.slider.add(this.pole, this.board, this.gripMarker);
    this.holder.add(this.slider);
    this.holder.name = "sign";
    this.holder.visible = false;
    this.layout();
    host.adoptSign(this);
  }

  // ------------------------------------------------------------ layout
  /** Fraction of the pole below the fist, 0..1. */
  getStance(): number {
    return this.stance;
  }

  setStance(s: number): void {
    this.stance = Math.min(0.95, Math.max(0.05, s));
    this.layout();
  }

  /** Width and height of the board, GLB units of the character. */
  get boardSize(): { width: number; height: number } {
    return { width: this.cols * this.cellSize, height: this.rows * this.cellSize };
  }

  setFace(which: "front" | "back", content: CardContent): void {
    const m = this.faces[which];
    m.map?.dispose();
    m.map = contentTexture(content, this.cols * TEXTURE_PX_PER_CELL, this.rows * TEXTURE_PX_PER_CELL, {
      background: "#fffdf6",
      ink: "#1d2433",
      border: 10,
          flipY: true, // BoxGeometry UVs: v 0 = bottom
    });
    m.needsUpdate = true;
  }

  private layout(): void {
    const P = this.poleLength;
    const below = this.stance * P; // pole below the fist
    const above = P - below; // fist to the board's bottom edge
    const { height: h } = this.boardSize;
    const length = P + h / 2;
    this.pole.scale.set(1, length, 1);
    this.pole.position.set(0, -below + length / 2, 0);
    // the board sits in front of the pole (+Z of the holder faces the character's front)
    this.board.position.set(0, above + h / 2, POLE_RADIUS + BOARD_THICKNESS / 2);
    this.gripMarker.position.set(0, 0, 0);
  }

  // ------------------------------------------------------------ ops
  /** Take the sign out into `hand` (default: the sidecar's default hand) and hold it at the side. */
  async produce(hand: Hand = this.host.defaultHand): Promise<SignResult> {
    const token = this.begin("producing");
    this.attach(hand);
    this.growth = 0;
    this.holder.visible = true;
    const done = await this.host.playSign("produce-sign", hand);
    if (token !== this.op) return false;
    this.growth = 1;
    if (!done) return false;
    this.hold();
    return true;
  }

  /** From the rest pose, raise the sign back into the hold. */
  async raise(): Promise<SignResult> {
    const token = this.begin("raising");
    const done = await this.host.playSign("raise-sign", this.hand);
    if (token !== this.op || !done) return false;
    this.hold();
    return true;
  }

  /** Lower the sign to rest at the side; holds there until another op. */
  async rest(): Promise<SignResult> {
    const token = this.begin("resting");
    const done = await this.host.playSign("rest-sign", this.hand);
    if (token !== this.op || !done) return false;
    this.state = "rest";
    return true;
  }

  /** Turn the board half a turn to show the other face, then hold. */
  async flip(): Promise<SignResult> {
    const token = this.begin("flipping");
    const done = await this.host.playSign("flip-sign", this.hand);
    if (token !== this.op) return false;
    this.flipped = !this.flipped;
    this.flipAngle = this.flipped ? Math.PI : 0;
    if (!done) return false;
    this.hold();
    return true;
  }

  /** Pass the sign to the other hand. `swap-hands` is authored right to left; left to right plays it backwards. */
  async swapHands(): Promise<SignResult> {
    const token = this.begin("swapping");
    this.swapFrom = this.hand;
    this.contactDone = false;
    const done = await this.host.playSign("swap-hands", "both", { reverse: this.hand === "L" });
    if (token !== this.op) return false;
    if (!this.contactDone) this.handOver();
    if (!done) return false;
    this.hold();
    return true;
  }

  /**
   * Thrust the sign high: the arm telescopes up and the pole slides up through
   * the fist, then both come back and the hold resumes. Under reduced motion
   * this does nothing and resolves false: the sign stays where it is.
   */
  async thrust(): Promise<SignResult> {
    if (this.host.reducedMotion) return false;
    const token = this.begin("thrusting");
    const done = await this.host.playSign("thrust-sign", this.hand, { fade: THRUST_FADE });
    if (token !== this.op) return false;
    this.setSlide(0);
    if (!done) return false;
    this.hold();
    return true;
  }

  /**
   * Emphasis without a clip (task C4; owner, 2026-11-30: unpicked signs "lower
   * a bit and fade slightly"; a hovered unpicked sign brightens and rises a
   * little). `lift` slides the pole through the fist along its axis, in GLB
   * units of the holder (negative lowers; the fist does not move, so the grip
   * stays exact); `opacity` fades board, edge and pole; `bright` multiplies
   * the faces' colour (> 1 brightens). Eased over about 0.2 s; at once under
   * reduced motion. Omitted fields return to neutral (0, 1, 1).
   */
  setLook(look: { lift?: number; opacity?: number; bright?: number } = {}): void {
    this.lookTarget = { lift: look.lift ?? 0, opacity: look.opacity ?? 1, bright: look.bright ?? 1 };
    if (this.host.reducedMotion) this.applyLook(this.lookTarget);
  }

  /** The emphasis now applied (eased) and its target. */
  getLook(): { now: { lift: number; opacity: number; bright: number }; target: { lift: number; opacity: number; bright: number } } {
    return { now: { ...this.look }, target: { ...this.lookTarget } };
  }

  private applyLook(l: { lift: number; opacity: number; bright: number }): void {
    this.look = { ...l };
    const mats = [this.faces.front, this.faces.back, this.faces.edge, this.pole.material as THREE.Material];
    for (const m of mats) {
      const transparent = l.opacity < 0.999;
      if (m.transparent !== transparent) {
        m.transparent = transparent;
        m.needsUpdate = true;
      }
      m.opacity = l.opacity;
    }
    this.faces.front.color.setScalar(l.bright);
    this.faces.back.color.setScalar(l.bright);
  }

  /** Put the sign away at once: the prop hides and the arms return to the body clips. */
  stow(): void {
    this.begin("stowed");
    this.host.stopSign();
    this.holder.visible = false;
  }

  /** End whatever op is running and hold the sign (sign-hold from its start). */
  hold(): void {
    if (this.state === "stowed") return;
    this.op++;
    this.setSlide(0);
    this.state = "hold";
    void this.host.playSign("sign-hold", this.hand, { loop: true });
  }

  private begin(state: SignState): number {
    this.op++;
    this.state = state;
    this.setSlide(0);
    return this.op;
  }

  private setSlide(y: number): void {
    this.slide = y;
    this.slider.position.set(0, y, 0);
  }

  private attach(hand: Hand): void {
    this.hand = hand;
    this.tiltSide = hand === "R" ? 1 : -1;
    const socket = this.host.grip(hand);
    socket.add(this.holder);
    this.holder.position.set(0, 0, 0);
  }

  /** Move the pole to the other socket, keeping it where it is in the world; it then settles into the new fist. */
  private handOver(): void {
    this.contactDone = true;
    const to: Hand = this.swapFrom === "R" ? "L" : "R";
    this.host.grip(to).attach(this.holder);
    this.hand = to;
  }

  // ------------------------------------------------------------ per frame
  /** Called by the character after its clips have posed the bones. */
  update(dt: number): void {
    if (this.disposed || this.state === "stowed") return;
    const progress = this.host.signProgress();
    if (this.state === "producing" && progress !== null) this.growth = smooth(progress * 1.6);
    if (this.state === "swapping" && progress !== null && !this.contactDone) {
      const contact = this.host.clipInfo("swap-hands")?.contact ?? 0.5;
      if (progress >= contact) this.handOver();
    }
    let flip = this.flipped ? Math.PI : 0;
    if (this.state === "flipping" && progress !== null) flip += Math.PI * smooth(progress);
    this.flipAngle = flip;
    // lean toward the holding hand's side; upright while the hands pass the pole
    const side = this.state === "swapping" ? 0 : this.hand === "R" ? 1 : -1;
    this.tiltSide += (side - this.tiltSide) * Math.min(1, dt * 10);
    const lk = Math.min(1, dt * LOOK_RATE);
    const t = this.lookTarget;
    if (this.host.reducedMotion) this.applyLook(t);
    else
      this.applyLook({
        lift: this.look.lift + (t.lift - this.look.lift) * lk,
        opacity: this.look.opacity + (t.opacity - this.look.opacity) * lk,
        bright: this.look.bright + (t.bright - this.look.bright) * lk,
      });
    this.setSlide((this.state === "thrusting" ? this.thrustSlide * this.host.telescopeExtension(this.hand) : 0) + this.look.lift);
    this.holder.scale.setScalar(Math.max(1e-3, this.growth));
    // settle into the fist after a hand-over
    const k = Math.min(1, dt * REATTACH_RATE);
    this.holder.position.multiplyScalar(1 - k);
    if (this.holder.position.lengthSq() < 1e-12) this.holder.position.set(0, 0, 0);
    this.orient();
  }

  /** Turn the holder about the pole axis (the socket's +Y) so the board's front faces the character's front. */
  private orient(): void {
    const socket = this.holder.parent;
    if (!socket) return;
    socket.updateWorldMatrix(true, false);
    const qSocket = socket.getWorldQuaternion(new THREE.Quaternion());
    const front = new THREE.Vector3(1, 0, 0).applyQuaternion(this.host.model.getWorldQuaternion(new THREE.Quaternion()));
    // the pole axis: the socket's +Y, leaned outward about the front axis
    // (model +Y toward model +Z, the right hand's side, for a positive angle)
    const y = new THREE.Vector3(0, 1, 0).applyQuaternion(qSocket).normalize();
    if (this.tilt) y.applyAxisAngle(front, this.tilt * this.tiltSide);
    let z = front.clone().addScaledVector(y, -front.dot(y));
    if (z.lengthSq() < 1e-6) {
      // the pole points at the front (start of produce-sign): face world up instead
      z = new THREE.Vector3(0, 1, 0).addScaledVector(y, -y.y);
      if (z.lengthSq() < 1e-6) z.set(1, 0, 0);
    }
    z.normalize();
    const x = new THREE.Vector3().crossVectors(y, z).normalize();
    const qWorld = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    if (this.flipAngle) qWorld.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.flipAngle));
    this.holder.quaternion.copy(qSocket.invert().multiply(qWorld));
    this.level(qWorld);
  }

  /**
   * Keep the board level while the pole leans (owner decision FR-1, plan
   * "Family-ready pass"): turn the board about its centre, in the board's own
   * plane, so its top edge is horizontal in the world. Only while the pole is
   * near upright; when it is far from upright (the start of produce-sign) the
   * board fades back to following the pole, so it never spins about the fist.
   */
  private level(qHolderWorld: THREE.Quaternion): void {
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(qHolderWorld.clone().invert());
    const phi = Math.atan2(-up.x, up.y); // board +Y rotated by phi about local Z lands on the world up's projection
    const a = Math.abs(phi);
    const weight = a <= LEVEL_FULL ? 1 : a >= LEVEL_NONE ? 0 : 1 - smooth((a - LEVEL_FULL) / (LEVEL_NONE - LEVEL_FULL));
    this.board.rotation.set(0, 0, phi * weight);
  }

  // ------------------------------------------------------------ measures
  /** The eight corners of the board, world space, as currently posed. */
  boardCorners(): THREE.Vector3[] {
    this.board.updateWorldMatrix(true, false);
    const { width: w, height: h } = this.boardSize;
    const out: THREE.Vector3[] = [];
    for (const sx of [-0.5, 0.5]) for (const sy of [-0.5, 0.5]) for (const sz of [-0.5, 0.5]) {
      out.push(new THREE.Vector3(sx * w, sy * h, sz * BOARD_THICKNESS).applyMatrix4(this.board.matrixWorld));
    }
    return out;
  }

  /** The grip point on the pole, world space. */
  gripPoint(): THREE.Vector3 {
    this.gripMarker.updateWorldMatrix(true, false);
    return new THREE.Vector3().setFromMatrixPosition(this.gripMarker.matrixWorld);
  }

  dispose(): void {
    if (this.disposed) return;
    this.stow();
    this.disposed = true;
    this.holder.parent?.remove(this.holder);
    this.pole.geometry.dispose();
    this.pole.material.dispose();
    this.board.geometry.dispose();
    for (const m of [this.faces.front, this.faces.back]) {
      m.map?.dispose();
      m.dispose();
    }
    this.faces.edge.dispose();
    this.host.adoptSign(null);
  }
}
