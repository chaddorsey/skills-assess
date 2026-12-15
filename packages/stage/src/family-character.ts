// A member of the Hazbot family on the stage (plan Unit F2, FK6:
// "FamilyCharacter extends Character in a new file"). `character.ts` is not
// edited: everything here goes through Character's public and protected-free
// surface (the constructor, `mixer`, `actions`, `model`, `update`, `play`).
//
// What it adds to Character:
// - `load` fetches the sidecar (`manifest.json`), the GLB, the clip manifest
//   and the family skeleton, runs the stage's rig contract (`checkRig`) and the
//   family contract (`checkFamilyRig`, on the GLB's own floats), and rejects
//   with every problem named.
// - Size: a family character is sized by PIXELS PER GLB UNIT, not by its
//   bounding box, so skeletons stay in proportion (Amendment F1-a: the
//   mannequin has no helmet and its box is shorter than Hazbot's). A character
//   of manifest scale s gets s x the pixels per unit of a scale-1 character,
//   which is Hazbot's: `sizeLike(hazbot)`.
// - Sign clips: the shared sign clips key BOTH arms (mirror images, F1
//   decision 5); the stage plays only the holding arm's tracks, over the body
//   clips, with its own player (below), so the body clips go on for the rest
//   of the body. `swap-hands` plays both arms.
// - The pictogram card (ScreenCard), with blink suspended while it shows
//   (Amendment F1-c).
//
// Why a separate sign player rather than a second AnimationMixer or more
// actions on Character's mixer: three.js's mixer averages the weights of every
// action on a property, so a sign clip at weight 1 over `idle` at weight 1
// would come out half-way between the two; and a second mixer writes a
// property only when ITS value changed since its last frame, so a held sign
// pose (a clamped one-shot) would lose to the body clip under it. The player
// below samples the sign clip's tracks with their own interpolants and writes
// the bones every frame, after the body mixer.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Character, RigContractError, describeLoadedRig, type CharacterLoadOptions } from "./character";
import type { Stage, ScreenPoint } from "./stage";
import { checkRig, type ClipManifestEntry } from "./rig-contract";
import type { ClipTravel } from "./family-contract";
import {
  checkFamilyRig,
  describeFamilyProblem,
  type FamilyProblem,
  type FamilySidecar,
  type SkeletonBone,
} from "./family-contract";
import { familyRigFromGlb } from "./family-rig-bytes";
import { ScreenCard, type CardContent } from "./screen-card";
import { SIGN_DEFAULTS, SignProp, type Hand, type SignHost, type SignOptions, type SignPlayOptions } from "./sign-prop";
import { canvasMeasure, drawSignText, layoutSignText, type Measure, type SignTextLayout, type SignTextOptions } from "./sign-text";

/** The sidecar `assets/family/<id>/manifest.json` written by build_character.py (the fields the stage reads). */
export interface FamilyManifest extends FamilySidecar {
  readonly id: string;
  readonly scale: number;
  readonly glb: string;
  readonly clips_json: string;
  readonly bounds: { readonly min: readonly number[]; readonly max: readonly number[] };
  readonly face: {
    readonly hide_nodes: readonly string[];
    /** FR-13: false on a sibling whose costume has a mouth; the `mouth` node is kept at scale 0. Absent = true. */
    readonly screen_mouth?: boolean;
    readonly card: { readonly node: string; readonly material: string; readonly width: number; readonly height: number };
  };
  readonly telescope: { readonly stroke: number; readonly nodes: Readonly<Record<Hand, readonly string[]>> };
  readonly sign: {
    readonly default_hand: Hand;
    readonly sockets: Readonly<Record<Hand, string>>;
    readonly arm_bones: Readonly<Record<Hand, readonly string[]>>;
    /** Amendment F3-a: per-character pole geometry, GLB units unscaled. */
    readonly clear?: { readonly top?: number; readonly margin?: number; readonly tilt_deg?: number; readonly pole_length?: number };
  };
  /** Amendment F3-b: stowed props (e.g. the chick's lower eggshell), shown by their own clips. */
  readonly props?: Readonly<
    Record<string, { readonly node: string; readonly bone: string; readonly stowed_scale: number; readonly shown_scale: number; readonly clips: readonly string[] }>
  >;
  readonly clips: FamilySidecar["clips"] &
    Readonly<Record<string, { readonly contact?: number; readonly sided?: string; readonly held?: boolean; readonly shows?: readonly string[]; readonly to?: string; readonly travel?: ClipTravel; readonly sign_hand?: Hand }>>;
}

/**
 * Every file of a family character by its own URL (task D1): for a bundler that
 * renames assets (Vite's `?url` imports add a content hash), where the files
 * no longer share a folder under their manifest names.
 */
export interface FamilyAssetUrls {
  manifest: string;
  glb: string;
  clips: string;
  skeleton: string;
}

export interface FamilyLoadOptions extends Omit<CharacterLoadOptions, "url" | "clipsUrl" | "pixelHeight"> {
  /** The character's folder, ending in "/", e.g. "/assets/family/mannequin/". Ignored with `urls`. */
  base?: string;
  /** Each file's URL; when given, `base`, `skeletonUrl` and the manifest's file names are not used. */
  urls?: FamilyAssetUrls;
  /** The family skeleton (default: `${base}../skeleton.json`). */
  skeletonUrl?: string;
  /** Pixels per GLB unit of a scale-1 character (Hazbot's). Default DEFAULT_UNIT_PIXELS. */
  unitPixels?: number;
}

/**
 * Pixels per GLB unit of a scale-1 character when nothing better is known:
 * Hazbot at the stage's default 160 px is 160 / 2.008 = 79.7 (2.008 is
 * Hazbot's three.js bounding-box height, `Character.modelHeight`). Use
 * `sizeLike(hazbot)` to match a Hazbot actually on the stage.
 */
export const DEFAULT_UNIT_PIXELS = 80;

/** Accent clips that also play on their own while idle (owner, 2026-11-30). */
export const IDLE_ACCENTS: readonly string[] = ["nose-twitch"];

/** How long a fading exit takes (FR-10f), seconds. */
export const LEAVE_FADE_SECONDS = 0.4;

/** The materials of a family character's (and Hazbot's) visor glass. */
export const VISOR_MATERIALS = ["screen", "screen_dk"] as const;

export class FamilyContractError extends Error {
  readonly problems: readonly FamilyProblem[];
  constructor(url: string, problems: readonly FamilyProblem[]) {
    super(`${url} breaks the family contract: ${problems.map(describeFamilyProblem).join("; ")}`);
    this.name = "FamilyContractError";
    this.problems = problems;
  }
}

// Not for a data: or blob: URL (a production build inlines small assets; see character.ts withCacheBust).
const bust = (url: string): string => (/^(data|blob):/i.test(url) ? url : `${url}${url.includes("?") ? "&" : "?"}v=${Date.now()}`);

async function fetchOk(url: string): Promise<Response> {
  const res = await fetch(bust(url));
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res;
}

/**
 * World positions bounding the skinned meshes whose material is named in
 * `materials`, as currently posed. Works on any character from a GLB (Hazbot's
 * visor too); project them to get an on-screen rectangle.
 *
 * A mesh whose every vertex is bound rigidly to ONE bone (the visor glass is,
 * to `head`) is reported as the 8 corners of its bind-pose bounding box moved
 * by that bone: a box that contains the mesh, so a rectangle from it is never
 * smaller than the mesh's. Skinning every vertex every frame cost too much
 * under SwiftShader for a 180-frame check. Any other mesh is skinned vertex by
 * vertex.
 */
export function posedVertices(root: THREE.Object3D, materials: readonly string[]): THREE.Vector3[] {
  root.updateMatrixWorld(true);
  const out: THREE.Vector3[] = [];
  root.traverse((o) => {
    const mesh = o as THREE.SkinnedMesh;
    if (!mesh.isMesh) return;
    const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    if (!mat || !materials.includes(mat.name)) return;
    const pos = mesh.geometry.getAttribute("position");
    if (mesh.isSkinnedMesh) {
      const bone = rigidBone(mesh);
      if (bone !== null) {
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        const box = mesh.geometry.boundingBox!;
        const skin = new THREE.Matrix4().multiplyMatrices(mesh.skeleton.bones[bone]!.matrixWorld, mesh.skeleton.boneInverses[bone]!);
        const m = new THREE.Matrix4().multiplyMatrices(mesh.matrixWorld, mesh.bindMatrixInverse).multiply(skin).multiply(mesh.bindMatrix);
        for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
          out.push(new THREE.Vector3(x, y, z).applyMatrix4(m));
        }
        return;
      }
    }
    for (let i = 0; i < pos.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(pos, i);
      if (mesh.isSkinnedMesh) mesh.applyBoneTransform(i, v);
      out.push(v.applyMatrix4(mesh.matrixWorld));
    }
  });
  return out;
}

/** The one bone every vertex of a skinned mesh is bound to with weight 1, or null. Cached on the geometry. */
function rigidBone(mesh: THREE.SkinnedMesh): number | null {
  const cached = mesh.geometry.userData.rigidBone as number | null | undefined;
  if (cached !== undefined) return cached;
  const idx = mesh.geometry.getAttribute("skinIndex");
  const wt = mesh.geometry.getAttribute("skinWeight");
  let bone: number | null = null;
  let rigid = !!idx && !!wt;
  for (let i = 0; rigid && i < idx.count; i++) {
    let top: number | null = null;
    for (let k = 0; k < 4; k++) {
      const w = wt.getComponent(i, k);
      if (w >= 0.999) top = idx.getComponent(i, k);
      else if (w > 0.001) rigid = false;
    }
    if (top === null || (bone !== null && top !== bone)) rigid = false;
    bone = top;
  }
  const result = rigid ? bone : null;
  mesh.geometry.userData.rigidBone = result;
  return result;
}

// ---------------------------------------------------------------- sign player
interface OverlayTrack {
  readonly node: THREE.Object3D;
  readonly prop: "quaternion" | "position" | "scale";
  readonly interpolant: THREE.Interpolant;
}
interface OverlayClip {
  readonly name: string;
  readonly duration: number;
  readonly tracks: readonly OverlayTrack[];
}
interface Snapshot {
  readonly node: THREE.Object3D;
  readonly prop: OverlayTrack["prop"];
  readonly value: number[];
}

const getProp = (node: THREE.Object3D, prop: OverlayTrack["prop"]): THREE.Quaternion | THREE.Vector3 => node[prop];

/** A routine that owns a family character for a while (plan 021; table-routine.ts). */
export interface CharacterRoutine {
  /** Put everything away with motion, then end. Resolves true when packed, false if cancelled meanwhile. */
  pack(): Promise<boolean>;
  /** End at once: props gone, the bones and root handed back. */
  cancel(): void;
}

export class FamilyCharacter extends Character implements SignHost {
  /**
   * Fetch the sidecar (`manifest.json`), the GLB, `clips.json` and the family
   * skeleton; check the stage's rig contract and the family contract; build.
   * Rejects with RigContractError or FamilyContractError naming every problem.
   * Takes `{ base }` (the character's folder), `{ urls }` (each file by its own
   * URL, task D1), or Character's `{ url }`, whose folder is then the base.
   */
  static override async load(stage: Stage, opts: FamilyLoadOptions | CharacterLoadOptions): Promise<FamilyCharacter> {
    const fo = opts as Partial<FamilyLoadOptions>;
    const urls = fo.urls;
    let base = "";
    if (!urls) {
      const given = fo.base ?? (opts as CharacterLoadOptions).url.slice(0, (opts as CharacterLoadOptions).url.lastIndexOf("/") + 1);
      base = given.endsWith("/") ? given : `${given}/`;
    }
    const manifest = (await (await fetchOk(urls?.manifest ?? `${base}manifest.json`)).json()) as FamilyManifest;
    const url = urls?.glb ?? `${base}${manifest.glb}`;
    const [glbRes, clipsRes, skelRes] = await Promise.all([
      fetchOk(url),
      fetchOk(urls?.clips ?? `${base}${manifest.clips_json}`),
      fetchOk(urls?.skeleton ?? (fo.skeletonUrl || `${base}../skeleton.json`)),
    ]);
    const [buffer, clipMeta, skeleton] = await Promise.all([
      glbRes.arrayBuffer(),
      clipsRes.json() as Promise<ClipManifestEntry[]>,
      skelRes.json() as Promise<{ bones: SkeletonBone[] }>,
    ]);
    const gltf = await new GLTFLoader().parseAsync(buffer, base);
    const stageProblems = checkRig(describeLoadedRig(gltf, buffer.byteLength));
    if (stageProblems.length) throw new RigContractError(url, stageProblems);
    const familyProblems = checkFamilyRig({ rig: familyRigFromGlb(buffer), skeleton: skeleton.bones, manifest: clipMeta, sidecar: manifest });
    if (familyProblems.length) throw new FamilyContractError(url, familyProblems);
    return new FamilyCharacter(stage, gltf, clipMeta, manifest, opts as Partial<FamilyLoadOptions>);
  }

  readonly manifest: FamilyManifest;
  /** The skeleton's size relative to Hazbot's (manifest `scale`). */
  readonly scale: number;
  readonly card: ScreenCard;
  readonly defaultHand: Hand;
  readonly signClear?: FamilyManifest["sign"]["clear"];
  sign: SignProp | null = null;
  /** Pixels per GLB unit of a scale-1 character. */
  unitPixels: number;

  /** The bob given to the torso this frame (FR-2), taken off at the next. */
  private readonly torsoBob = new THREE.Vector3();
  private moving = false;
  private moveToken = 0;
  private readonly sockets: Record<Hand, THREE.Object3D>;
  private readonly tele: Record<Hand, { node: THREE.Object3D; rest: THREE.Vector3 }>;
  private readonly restValues = new Map<string, number[]>();
  private readonly overlayCache = new Map<string, OverlayClip>();
  private overlay: OverlayClip | null = null;
  private overlayTime = 0;
  private overlayDir = 1;
  private overlayLoop = false;
  private overlayDone: ((finished: boolean) => void) | null = null;
  private overlayFinished = false;
  private fadeFrom: Snapshot[] = [];
  private fadeLeft = 0;
  private fadeTotal = 0;

  constructor(
    stage: Stage,
    gltf: ConstructorParameters<typeof Character>[1],
    clipMeta: readonly ClipManifestEntry[],
    manifest: FamilyManifest,
    opts: Partial<FamilyLoadOptions> = {},
  ) {
    super(stage, gltf, clipMeta, { home: opts.home, fontUrl: opts.fontUrl, handTip: opts.handTip });
    this.manifest = manifest;
    this.scale = manifest.scale;
    this.defaultHand = manifest.sign.default_hand;
    this.signClear = manifest.sign.clear;
    // stowed props (Amendment F3-b): three.js computes a skinned mesh's bounds
    // once, while the prop is stowed; never cull it when it is shown
    for (const prop of Object.values(manifest.props ?? {})) {
      this.model.getObjectByName(prop.node)?.traverse((o) => {
        o.frustumCulled = false;
      });
    }
    const node = (name: string): THREE.Object3D => {
      const o = this.model.getObjectByName(name);
      if (!o) throw new FamilyContractError("model", [{ check: "C-NODE-1", message: `no node "${name}"` }]);
      return o;
    };
    this.sockets = { L: node(manifest.sign.sockets.L), R: node(manifest.sign.sockets.R) };
    const teleOf = (h: Hand) => {
      const n = node(manifest.telescope.nodes[h][0]!);
      return { node: n, rest: n.position.clone() };
    };
    this.tele = { L: teleOf("L"), R: teleOf("R") };
    // rest values of every node a sign, companion or accent clip moves (the bones are still at rest: no mixer update has run)
    for (const [name, a] of Object.entries(this.actions)) {
      const ch = (manifest.clips[name] as { channel?: string } | undefined)?.channel;
      if (ch !== "sign" && ch !== "addon" && !manifest.clips[name]?.sign_hand) continue;
      for (const t of a.getClip().tracks) {
        const [nodeName, prop] = this.splitTrack(t.name);
        const n = this.model.getObjectByName(nodeName);
        if (n) this.restValues.set(`${n.uuid}.${prop}`, getProp(n, prop).toArray() as number[]);
      }
    }
    // FR-4: right-hand forms of the left-only clips, mirrored at load
    for (const name of MIRRORED_CLIPS) {
      const a = this.actions[name];
      if (!a) continue;
      const face = new Set([...manifest.face.hide_nodes, manifest.face.card.node]);
      const mirrored = mirrorClip(this.model, a.getClip(), mirrorName(name), face);
      this.actions[mirrorName(name)] = this.mixer.clipAction(mirrored);
      this.actions[mirrorName(name)]!.setLoop(a.loop, a.repetitions);
      this.actions[mirrorName(name)]!.clampWhenFinished = a.clampWhenFinished;
      const meta = this.meta[name];
      if (meta) this.meta[mirrorName(name)] = { ...meta, name: mirrorName(name) };
    }
    const card = manifest.face.card;
    this.card = new ScreenCard(this.model, {
      hideNodes: manifest.face.hide_nodes,
      node: card.node,
      material: card.material,
      aspect: card.width / card.height,
      // FR-13: no screen mouth on a sibling whose costume has one
      alwaysHidden: manifest.face.screen_mouth === false ? ["mouth"] : [],
    });
    this.card.enforce();
    this.unitPixels = opts.unitPixels ?? DEFAULT_UNIT_PIXELS;
    this.setUnitPixels(this.unitPixels);
  }

  // ------------------------------------------------------------ size
  /** Size so that one GLB unit is `px` x scale pixels on screen (px: a scale-1 character's pixels per unit). */
  setUnitPixels(px: number): void {
    this.unitPixels = px;
    this.setPixelHeight(px * this.scale * this.modelHeight);
  }

  /** Match a character on the stage (Hazbot): same pixels per GLB unit, times this character's scale. */
  sizeLike(reference: Character): void {
    this.setUnitPixels(reference.pixelHeight / reference.modelHeight);
  }

  // ------------------------------------------------------------ card
  /** Show a pictogram on the visor: the card scales to 1, the eyes, brows and mouth to 0. Blinking stops. */
  showCard(content: CardContent): void {
    this.actions.blink?.stop();
    this.card.show(content);
  }

  /** Hide the card and give the face back. */
  hideCard(): void {
    this.card.hide();
  }

  /**
   * Blink is suspended while the card shows (Amendment F1-c). A clip that
   * shows a stowed prop (sidecar `shows`, Amendment F3-b) starts with no
   * cross-fade, or the prop is seen growing. Any clip can be started without a
   * fade with `play(name, { fade: 0 })` or `setBase(name, 0)`.
   */
  override play(name: string, opts: Parameters<Character["play"]>[1] = {}): Promise<void> {
    if (name === "blink" && this.card?.showing) return Promise.resolve();
    this.pathSpent?.delete(name); // played afresh: its travel applies again (see stepTravel)
    return super.play(name, this.showsProp(name) ? { ...opts, fade: 0 } : opts);
  }

  override setBase(name: string, fade?: number): void {
    if (this.actions[name]) this.baseName = name;
    this.pathSpent?.delete(name); // started afresh: its travel applies again (see stepTravel)
    super.setBase(name, this.showsProp(name) ? 0 : fade);
  }

  /** Does this clip show a stowed prop? */
  showsProp(name: string): boolean {
    return (this.manifest?.clips[name]?.shows?.length ?? 0) > 0;
  }

  // ------------------------------------------------------------ sign
  /** Make a sign and take it out (produce-sign). Any sign already held is disposed. */
  produceSign(opts: SignOptions & { hand?: Hand; text?: string; textOptions?: Partial<SignTextOptions>; measure?: Measure } = {}): {
    sign: SignProp;
    done: Promise<boolean>;
    layout?: SignTextLayout;
  } {
    this.sign?.dispose();
    let layout: SignTextLayout | undefined;
    let o: SignOptions = opts;
    if (opts.text !== undefined) {
      // task C1: the board grows in cells to hold the text at >= 14 px on screen
      layout = this.signTextLayout(opts.text, { ...opts.textOptions, cellSize: opts.cellSize }, opts.measure);
      o = { ...opts, cols: layout.cols, rows: layout.rows, front: drawSignText(layout) };
    }
    const sign = new SignProp(this, o);
    return { sign, done: sign.produce(opts.hand ?? this.defaultHand), layout };
  }

  /** On-screen pixels per GLB unit of this character (its scale times a scale-1 character's). */
  get screenUnitPixels(): number {
    return this.unitPixels * this.scale;
  }

  /** Lay out answer text for this character's board at its on-screen size (task C1; see sign-text.ts). */
  signTextLayout(text: string, opts: Partial<SignTextOptions> & { cellSize?: number } = {}, measure?: Measure): SignTextLayout {
    const cellPx = (opts.cellSize ?? SIGN_DEFAULTS.cellSize) * this.screenUnitPixels;
    const m = measure ?? canvasMeasure(document.createElement("canvas").getContext("2d")!);
    return layoutSignText(text, m, { ...opts, cellPx });
  }

  grip(hand: Hand): THREE.Object3D {
    return this.sockets[hand];
  }

  telescopeExtension(hand: Hand): number {
    const t = this.tele[hand];
    const stroke = this.manifest.telescope.stroke;
    return stroke > 0 ? Math.min(1, t.node.position.distanceTo(t.rest) / stroke) : 0;
  }

  clipInfo(name: string): { seconds: number; contact?: number } | undefined {
    const c = this.manifest.clips[name];
    return c ? { seconds: c.seconds, contact: c.contact } : undefined;
  }

  adoptSign(sign: SignProp | null): void {
    if (sign === null) {
      this.sign = null;
      return;
    }
    if (this.sign && this.sign !== sign) this.sign.dispose();
    this.sign = sign;
  }

  /** Play a sign clip's tracks for one arm (or both) over the body clips. */
  playSign(name: string, side: Hand | "both", { loop = false, reverse = false, fade = 0 }: SignPlayOptions = {}): Promise<boolean> {
    const clip = this.overlayClip(name, side);
    // snapshot the pose for a cross-fade, and release bones the new clip does not move
    const moved = new Set(clip.tracks.map((t) => `${t.node.uuid}.${t.prop}`));
    this.fadeFrom = [];
    if (this.overlay) {
      for (const t of this.overlay.tracks) {
        const key = `${t.node.uuid}.${t.prop}`;
        if (moved.has(key)) {
          if (fade > 0) this.fadeFrom.push({ node: t.node, prop: t.prop, value: getProp(t.node, t.prop).toArray() as number[] });
        } else {
          this.restore(t);
        }
      }
    }
    this.fadeTotal = this.fadeLeft = this.fadeFrom.length ? fade : 0;
    const previous = this.overlayDone;
    this.overlayDone = null;
    previous?.(false);
    this.overlay = clip;
    this.overlayLoop = loop;
    this.overlayDir = reverse ? -1 : 1;
    this.overlayTime = reverse ? clip.duration : 0;
    this.overlayFinished = false;
    this.applyOverlay();
    return new Promise((resolve) => {
      this.overlayDone = resolve;
    });
  }

  signProgress(): number | null {
    const o = this.overlay;
    if (!o || o.duration <= 0) return null;
    const p = this.overlayTime / o.duration;
    return this.overlayDir > 0 ? p : 1 - p;
  }

  stopSign(): void {
    if (this.overlay) for (const t of this.overlay.tracks) this.restore(t);
    this.overlay = null;
    this.fadeFrom = [];
    const done = this.overlayDone;
    this.overlayDone = null;
    done?.(false);
  }

  /** The name of the sign clip playing, or null. */
  get signClip(): string | null {
    return this.overlay?.name ?? null;
  }

  private splitTrack(trackName: string): [string, OverlayTrack["prop"]] {
    const dot = trackName.lastIndexOf(".");
    return [trackName.slice(0, dot), trackName.slice(dot + 1) as OverlayTrack["prop"]];
  }

  private overlayClip(name: string, side: Hand | "both"): OverlayClip {
    const key = `${name}:${side}`;
    const cached = this.overlayCache.get(key);
    if (cached) return cached;
    const action = this.actions[name];
    if (!action) throw new Error(`no clip "${name}"`);
    const source = action.getClip();
    const keep = side === "both" ? null : new Set(this.manifest.sign.arm_bones[side]);
    const tracks: OverlayTrack[] = [];
    for (const t of source.tracks) {
      const [nodeName, prop] = this.splitTrack(t.name);
      if (keep && !keep.has(nodeName)) continue;
      const node = this.model.getObjectByName(nodeName);
      if (!node || !["quaternion", "position", "scale"].includes(prop)) continue;
      // set per track by three.js (setInterpolation); missing from its typings
      const interpolant = (t as unknown as { createInterpolant(): THREE.Interpolant }).createInterpolant();
      tracks.push({ node, prop, interpolant });
    }
    const clip = { name, duration: source.duration, tracks };
    this.overlayCache.set(key, clip);
    return clip;
  }

  private restore(t: { node: THREE.Object3D; prop: OverlayTrack["prop"] }): void {
    const rest = this.restValues.get(`${t.node.uuid}.${t.prop}`);
    if (rest) getProp(t.node, t.prop).fromArray(rest);
    this.remixNext(t.node, t.prop);
  }

  /**
   * Make the body mixer write this property on its next update even if its
   * value has not changed. three.js's PropertyMixer.apply writes a bone only
   * when the mixed value differs from the previous frame's, so under a HELD
   * body pose (e.g. `play("point", { hold: true })`) a bone the sign player
   * hands back would otherwise stay wherever the sign player left it (task A3:
   * stowing a sign during a held point left the arm up to 98 deg off).
   * Both accumulator regions of the binding's buffer get a finite sentinel:
   * the one written next frame is overwritten, the other then differs, so the
   * value is written. (Finite, not NaN: with no weight on the binding three.js
   * computes accu * 0 + original, and NaN * 0 is NaN.) Reads three.js's
   * private `_bindings`; family-ready.test.ts fails if that ever changes.
   */
  private remixNext(node: THREE.Object3D, prop: string): void {
    const bindings = (this.mixer as unknown as { _bindings?: { binding: { node?: THREE.Object3D; parsedPath?: { propertyName?: string } }; buffer: Float64Array | number[]; valueSize: number }[] })._bindings;
    if (!bindings) return;
    for (const pm of bindings) {
      if (pm.binding.node !== node || pm.binding.parsedPath?.propertyName !== prop) continue;
      const n = pm.valueSize;
      for (let i = n; i < 3 * n; i++) pm.buffer[i] = 1e30; // accu0 and accu1
    }
  }

  private stepOverlay(dt: number): void {
    const o = this.overlay;
    if (!o) return;
    if (!this.overlayFinished) {
      this.overlayTime += dt * this.overlayDir;
      if (this.overlayLoop) {
        this.overlayTime = ((this.overlayTime % o.duration) + o.duration) % o.duration;
      } else if (this.overlayTime >= o.duration || this.overlayTime <= 0) {
        this.overlayTime = Math.min(o.duration, Math.max(0, this.overlayTime));
        this.overlayFinished = true;
      }
    }
    if (this.fadeLeft > 0) this.fadeLeft = Math.max(0, this.fadeLeft - dt);
    this.applyOverlay();
    if (this.overlayFinished && this.overlayDone) {
      const done = this.overlayDone;
      this.overlayDone = null;
      done(true); // a one-shot holds its last pose until the next sign op
    }
  }

  private applyOverlay(): void {
    const o = this.overlay;
    if (!o) return;
    const k = this.fadeTotal > 0 ? 1 - this.fadeLeft / this.fadeTotal : 1;
    for (const t of o.tracks) {
      const v = t.interpolant.evaluate(this.overlayTime) as ArrayLike<number>;
      const target = getProp(t.node, t.prop);
      if (t.prop === "quaternion") {
        const q = target as THREE.Quaternion;
        q.set(v[0]!, v[1]!, v[2]!, v[3]!);
      } else {
        (target as THREE.Vector3).set(v[0]!, v[1]!, v[2]!);
      }
      if (k < 1) {
        const from = this.fadeFrom.find((s) => s.node === t.node && s.prop === t.prop);
        if (!from) continue;
        if (t.prop === "quaternion") {
          const q = target as THREE.Quaternion;
          const a = new THREE.Quaternion().fromArray(from.value);
          q.copy(a.slerp(q.clone(), k));
        } else {
          const p = target as THREE.Vector3;
          p.copy(new THREE.Vector3().fromArray(from.value).lerp(p.clone(), k));
        }
      }
    }
  }

  // ------------------------------------------------------------ sides (FR-4)
  /**
   * Which arm gestures toward a screen x: the arm on the target's side; but
   * never the arm holding a sign (the sign player owns that arm), so with a
   * sign up the free arm gestures. "L" plays the authored clip, "R" its mirror.
   */
  gestureSide(px: number): Hand {
    const held = this.sign && this.sign.state !== "stowed" ? this.sign.hand : null;
    if (held) return held === "L" ? "R" : "L";
    // the character's left is screen right (model -Z = world -Z = screen +x)
    return px >= this.footPoint().x ? "L" : "R";
  }

  /** As Character.pointAt, with the arm from gestureSide (FR-4). */
  override pointAt(px: number, py: number): Promise<void> {
    if (this.gestureSide(px) === "L") return super.pointAt(px, py);
    const right = px > this.footPoint().x;
    this.faceTurn(right);
    this.lookAt(px, py);
    return this.play(mirrorName("point"), { hold: true });
  }

  /** As Character.indicateAt, with the arm from gestureSide (FR-4). */
  override indicateAt(px: number, py: number): Promise<void> {
    if (this.gestureSide(px) === "L") return super.indicateAt(px, py);
    const right = px > this.footPoint().x;
    this.faceTurn(right);
    this.lookAt(px, py);
    return this.play(mirrorName("indicate-region"));
  }

  /** Look at the neighbour on one side of the screen: "left" or "right" as the viewer sees it. */
  lookAtNeighbour(side: "left" | "right"): Promise<void> {
    // the authored clip turns to the character's left, which is screen right
    return this.play(side === "right" ? "look-at-neighbour" : mirrorName("look-at-neighbour"));
  }

  /**
   * Character.pointAt's three-quarter turn toward the target. Its facing field
   * is private to character.ts, which this file does not edit (shared with
   * Hazbot and the session on main), so it is set through a cast; the same
   * 0.38 turn as Character.pointAt and indicateAt.
   */
  private faceTurn(right: boolean): void {
    if (this.facingOverride) return;
    (this as unknown as { targetFacing: number }).targetFacing = (right ? 1 : -1) * Math.PI * 0.38;
  }

  // ------------------------------------------------------------ sign companions
  // A clip whose sidecar has `sign_hand` (the rabbit's `ears-sweep` /
  // `ears-sweep-left`, docs/completion/FR-E-rabbit.md "For the orchestrator")
  // is held while a sign is up in that hand: it starts when the sign does,
  // plays once and holds its last frame in every sign state, and is applied
  // LAST, over the body clips and the sign player, so nothing swings the ears
  // back under the board. When the sign changes hands (swap-hands, at its
  // contact point) the old one fades out and the new one in over 0.25 s; when
  // the sign is stowed it fades out over 0.3 s. Under reduced motion it jumps
  // to its end pose and is removed at once. Each frame starts its bones from
  // rest and lets the body mixer write them first (remixNext), so the layer
  // blends over whatever the body clips do and nothing accumulates.
  private companions: { name: string; clip: OverlayClip; time: number; weight: number; target: 0 | 1; rate: number }[] = [];

  /** The companion clip for a sign in `hand`, or null. */
  companionFor(hand: Hand): string | null {
    for (const [name, c] of Object.entries(this.manifest.clips)) if (c.sign_hand === hand && this.actions[name]) return name;
    return null;
  }

  /** Names and weights of the companion layers now applied (for tests). */
  get companionLayers(): { name: string; weight: number; time: number }[] {
    return this.companions.map((c) => ({ name: c.name, weight: c.weight, time: c.time }));
  }

  private resetCompanionBones(): void {
    for (const c of this.companions) for (const t of c.clip.tracks) this.restore(t);
  }

  private stepCompanions(dt: number): void {
    const sign = this.sign && this.sign.state !== "stowed" ? this.sign : null;
    const want = sign ? this.companionFor(sign.hand) : null;
    const reduced = this.reducedMotion;
    const swapping = sign?.state === "swapping";
    for (const c of this.companions) if (c.name !== want && c.target === 1) {
      c.target = 0;
      c.rate = 1 / (swapping ? 0.25 : 0.3);
    }
    if (want && !this.companions.some((c) => c.name === want && c.target === 1)) {
      const clip = this.overlayClip(want, "both");
      const fresh = this.companions.length === 0 || !swapping;
      this.companions.push({ name: want, clip, time: reduced ? clip.duration : 0, weight: fresh || reduced ? 1 : 0, target: 1, rate: 1 / 0.25 });
    }
    for (const c of this.companions) {
      c.time = reduced ? c.clip.duration : Math.min(c.clip.duration, c.time + dt);
      c.weight = reduced ? c.target : c.target > c.weight ? Math.min(1, c.weight + dt * c.rate) : Math.max(0, c.weight - dt * c.rate);
    }
    // drop finished layers, handing their bones back to the body clips
    const gone = this.companions.filter((c) => c.target === 0 && c.weight <= 0);
    this.companions = this.companions.filter((c) => !gone.includes(c));
    for (const c of gone) for (const t of c.clip.tracks) this.restore(t);
    for (const c of this.companions) {
      for (const t of c.clip.tracks) {
        const v = t.interpolant.evaluate(c.time) as ArrayLike<number>;
        const target = getProp(t.node, t.prop);
        if (t.prop === "quaternion") {
          const q = target as THREE.Quaternion;
          q.slerp(new THREE.Quaternion(v[0]!, v[1]!, v[2]!, v[3]!), c.weight);
        } else {
          (target as THREE.Vector3).lerp(new THREE.Vector3(v[0]!, v[1]!, v[2]!), c.weight);
        }
      }
    }
  }

  // ------------------------------------------------------------ travel (task A4)
  // A clip's sidecar `travel` (contract key C-TRAVEL-1) says how far the
  // runtime carries the character per play of the clip, spread evenly over a
  // window of clip time: a hop advances while airborne, a slide all the loop.
  // Two ways it applies:
  // - FREE: whenever a travel clip plays (e.g. `play("hop-back")`), the root
  //   moves by the clip's own vector — forward along the facing, up in the
  //   world — scaled by the clip's weight.
  // - PATH: `enter()` plays an entrance loop a whole number of times so the
  //   character lands exactly on its mark at the end of a cycle: the cycle
  //   count is the distance over the clip's stride, rounded, and the stride is
  //   stretched to fit. Then the clip's follow-up (sidecar `from` = the
  //   entrance, `to` = "rest") plays, e.g. `prone-to-stand`, `hatch`.
  //   Once the path has ended on its mark, that play of the clip carries the
  //   character no further: the clip may still be running while it fades out
  //   under the next base clip (the rabbit's `enter-hop` has no follow-up and
  //   fades over 0.2 s), and that fade is not FREE travel. The clip's travel
  //   applies again when it is next started (`play`, `setBase`, a new path).
  //   docs/completion/FAMILY-LANDING-FIX.md.

  /** A clip's travel (sidecar), or undefined. */
  travelOf(name: string): ClipTravel | undefined {
    return this.manifest?.clips[name]?.travel;
  }

  /** The character's entrance: its own looping clip with travel (enter-hop, enter-slide, enter-drop), or null. */
  entranceClip(): string | null {
    for (const name of this.manifest.own_clips) {
      const c = this.manifest.clips[name];
      if (c?.loop && c.travel && c.travel.forward >= 0) return name;
    }
    return null;
  }

  /** The clip that takes an entrance back to rest (sidecar from = entrance, to = "rest"), or null. */
  followUpOf(entrance: string): string | null {
    for (const name of this.manifest.own_clips) {
      const c = this.manifest.clips[name];
      if (c?.from === entrance && c.to === "rest") return name;
    }
    return null;
  }

  /**
   * Enter the stage and land with the foot point at (px, py): the entrance
   * loop carries the character from `from` (default: off the nearer side edge
   * for a forward entrance, above the top for a vertical one), then its
   * follow-up plays (`then`, default followUpOf; null for none) and the base
   * clip from before resumes. Resolves true when it has landed and the
   * follow-up has ended; false if superseded (stop, moveTo, another enter).
   * Under reduced motion, or with no entrance clip, it is placed at once.
   */
  async enter(px: number, py: number, opts: { clip?: string; from?: ScreenPoint; then?: string | null } = {}): Promise<boolean> {
    this.cancelRoutine();
    this.endPath(false);
    this.endLeaveFade(false);
    this.setFamilyOpacity(1);
    const clip = opts.clip ?? this.entranceClip();
    const tr = clip ? this.travelOf(clip) : undefined;
    if (!clip || !tr || this.reducedMotion) {
      this.setPosition(px, py);
      return true;
    }
    const margin = this.pixelHeight + 40;
    const start = opts.from ?? (tr.forward !== 0 ? { x: px > this.stage.width / 2 ? this.stage.width + margin : -margin, y: py } : { x: px, y: -margin });
    const from = this.stage.worldFromScreen(start.x, start.y);
    const to = this.stage.worldFromScreen(px, py);
    this.root.position.copy(from);
    if (tr.forward !== 0) this.faceToward(px);
    this.model.updateMatrixWorld(true);
    const unit = this.model.getWorldScale(new THREE.Vector3()).x; // world units per GLB unit
    const stride = Math.hypot(tr.forward, tr.up) * unit;
    const cycles = Math.max(1, Math.round(from.distanceTo(to) / stride));
    const prevBase = this.baseName ?? "idle";
    const token = ++this.moveToken;
    this.moving = true;
    this.setBase(clip, 0);
    this.travelLast.set(clip, 0);
    const landed = await new Promise<boolean>((resolve) => {
      this.path = { clip, from, to, cycles, progress: 0, wraps: 0, resolve };
    });
    if (token === this.moveToken) this.moving = false;
    if (!landed) return false;
    this.faceToward(this.footPoint().x); // face the viewer
    const then = opts.then === undefined ? this.followUpOf(clip) : opts.then;
    this.setBase(prevBase, then ? 0 : 0.2);
    if (then) await this.play(then, { fade: 0 });
    return token === this.moveToken;
  }

  /**
   * Leave the stage (owner decision FR-10f, plan "Family-ready pass"). Any
   * sign is put away first. A character whose entrance travels forward
   * (rabbit `enter-hop`, crocodile `enter-slide`) turns toward the nearer side
   * edge (or `to`) and plays that loop off-stage, a whole number of cycles as in
   * `enter`; if its entrance has a follow-up (the crocodile's `prone-to-stand`)
   * that follow-up is first played backwards, so it goes down before it
   * slides. Any other character (the chick's entrance is a fall) fades out.
   * Under reduced motion, or with `instant`, it disappears at once. Off-stage the root is hidden
   * (`offstage` true); `enter` brings it back. Resolves true when gone, false
   * if superseded (stop, moveTo, enter, another leave).
   */
  async leave(opts: { to?: "left" | "right"; instant?: boolean } = {}): Promise<boolean> {
    // plan 021: a routine (the table) is packed up first, then the character leaves as before
    const routine = this.routine;
    if (routine) {
      if (opts.instant || this.reducedMotion) this.cancelRoutine();
      else {
        const token = ++this.moveToken;
        await routine.pack();
        if (token !== this.moveToken) return false;
      }
    }
    this.endPath(false);
    this.endLeaveFade(false);
    const token = ++this.moveToken;
    if (this.sign) {
      this.sign.dispose();
      this.sign = null;
    }
    const clip = this.entranceClip();
    const tr = clip ? this.travelOf(clip) : undefined;
    if (this.reducedMotion || opts.instant) {
      this.setFamilyOpacity(0);
      return true;
    }
    if (!clip || !tr || tr.forward <= 0) {
      const gone = await new Promise<boolean>((resolve) => {
        this.leaveFade = { left: LEAVE_FADE_SECONDS, resolve };
      });
      return gone && token === this.moveToken;
    }
    this.moving = true;
    const here = this.footPoint();
    const right = opts.to ? opts.to === "right" : here.x > this.stage.width / 2;
    const margin = this.pixelHeight + 40;
    const exitX = right ? this.stage.width + margin : -margin;
    this.faceToward(exitX);
    const down = this.followUpOf(clip);
    if (down) {
      this.setBase(clip, 0);
      const a = this.actions[down]!;
      const played = this.play(down, { fade: 0.15 });
      a.timeScale = -1;
      a.time = a.getClip().duration;
      await played;
      a.timeScale = 1;
      if (token !== this.moveToken) return false;
    }
    const from = this.root.position.clone();
    const to = this.stage.worldFromScreen(exitX, here.y);
    this.model.updateMatrixWorld(true);
    const unit = this.model.getWorldScale(new THREE.Vector3()).x;
    const cycles = Math.max(1, Math.round(from.distanceTo(to) / (Math.hypot(tr.forward, tr.up) * unit)));
    this.setBase(clip, down ? 0 : 0.2);
    this.travelLast.set(clip, 0);
    const out = await new Promise<boolean>((resolve) => {
      this.path = { clip, from, to, cycles, progress: 0, wraps: 0, resolve };
    });
    if (token === this.moveToken) this.moving = false;
    if (!out) return false;
    this.setFamilyOpacity(0);
    this.setBase("idle", 0);
    return true;
  }

  /** True after `leave` has taken the character off the stage. */
  get offstage(): boolean {
    return !this.root.visible;
  }

  private leaveFade: { left: number; resolve: (gone: boolean) => void } | null = null;

  private setFamilyOpacity(o: number): void {
    (this as unknown as { setOpacity(o: number): void }).setOpacity(o);
  }

  private endLeaveFade(gone: boolean): void {
    const f = this.leaveFade;
    this.leaveFade = null;
    f?.resolve(gone);
  }

  private stepLeaveFade(dt: number): void {
    const f = this.leaveFade;
    if (!f) return;
    f.left -= dt;
    this.setFamilyOpacity(Math.max(0, f.left / LEAVE_FADE_SECONDS));
    if (f.left <= 0) this.endLeaveFade(true);
  }

  private path: { clip: string; from: THREE.Vector3; to: THREE.Vector3; cycles: number; progress: number; wraps: number; resolve: (landed: boolean) => void } | null = null;
  private readonly travelLast = new Map<string, number>();
  /** Clips whose path has ended on its mark and which have not been started again or stopped since: no FREE travel. */
  private readonly pathSpent = new Set<string>();
  private baseName: string | null = null;

  private endPath(landed: boolean): void {
    const p = this.path;
    this.path = null;
    p?.resolve(landed);
  }

  /** Move the root by every travel clip playing this frame (after the mixer has advanced). */
  private stepTravel(): void {
    const clips = this.manifest?.clips;
    if (!clips) return;
    const W = (t: number, w: readonly [number, number]) => Math.min(1, Math.max(0, (t - w[0]) / (w[1] - w[0])));
    for (const name of this.manifest.own_clips) {
      const tr = clips[name]?.travel;
      const a = this.actions[name];
      if (!tr || !a) continue;
      const running = a.enabled && a.isRunning();
      const t = a.time / a.getClip().duration;
      const last = this.travelLast.get(name);
      this.travelLast.set(name, running ? t : NaN);
      if (!running) this.pathSpent.delete(name);
      if (!running || last === undefined || Number.isNaN(last)) continue;
      const loop = a.loop === THREE.LoopRepeat;
      const wrapped = loop && t < last - 1e-9;
      const restarted = !loop && t < last - 1e-9; // a one-shot played again
      const dW = wrapped ? W(1, tr.window) - W(last, tr.window) + W(t, tr.window) : W(t, tr.window) - W(restarted ? 0 : last, tr.window);
      const p = this.path;
      if (p && p.clip === name) {
        this.pathSpent.delete(name);
        p.progress += dW;
        if (wrapped) p.wraps++;
        this.root.position.lerpVectors(p.from, p.to, Math.min(1, p.progress / p.cycles));
        if (p.wraps >= p.cycles) {
          this.root.position.copy(p.to);
          this.pathSpent.add(name);
          this.endPath(true);
        }
        continue;
      }
      if (this.pathSpent.has(name)) continue; // fading out after its path landed: not a free play
      if (dW === 0) continue;
      this.model.updateMatrixWorld(true);
      const unit = this.model.getWorldScale(new THREE.Vector3()).x;
      const k = dW * a.getEffectiveWeight() * unit;
      const fwd = new THREE.Vector3(1, 0, 0).applyQuaternion(this.root.quaternion);
      this.root.position.addScaledVector(fwd, tr.forward * k);
      this.root.position.y += tr.up * k;
    }
  }

  // ------------------------------------------------------------ frame
  override update(dt: number): void {
    // take off last frame's bob before the clips pose the bones (a clip that
    // keys the torso overwrites it anyway; one that does not leaves it at rest)
    const torso = this.bone("torso");
    torso.position.sub(this.torsoBob);
    this.torsoBob.set(0, 0, 0);
    this.resetCompanionBones();
    this.resetAccentBones();
    // holdStill (task C4): the body's clock stops; the sign's emphasis still eases
    const body = this.still ? 0 : dt;
    super.update(body);
    this.stepTravel();
    this.stepLeaveFade(dt);
    this.stepOverlay(body);
    this.bobUpperBodyOnly();
    this.stepCompanions(body);
    this.stepAccents(body);
    for (const hook of [...this.poseHooks]) hook(body);
    this.sign?.update(dt);
    this.card.enforce();
  }

  // ------------------------------------------------------------ routines (plan 021)
  // A routine (the table set-up, table-routine.ts) owns the character's root
  // while it runs: it walks, places and seats the character itself, and poses
  // bones over the clips through a pose hook. Anything else that moves the
  // character (moveTo, enter, stop) cancels it at once; leave() packs it up
  // first, then leaves as before.
  private readonly poseHooks = new Set<(dt: number) => void>();
  private routine: CharacterRoutine | null = null;

  /**
   * Run `fn(dt)` every frame after the clips, overlays, companions and accents
   * have posed the bones, before the sign and the card (dt is 0 while the
   * character holds still). Returns the remover.
   */
  addPoseHook(fn: (dt: number) => void): () => void {
    this.poseHooks.add(fn);
    return () => void this.poseHooks.delete(fn);
  }

  /**
   * Hand the character to a routine: any path, leave fade, move or earlier
   * routine is superseded, any held sign is put away, and the character is
   * shown at full opacity.
   */
  beginRoutine(routine: CharacterRoutine): void {
    this.cancelRoutine();
    this.endPath(false);
    this.endLeaveFade(false);
    this.moveToken++;
    this.moving = false;
    super.stop(0.2);
    if (this.sign) {
      this.sign.dispose();
      this.sign = null;
    }
    this.setFamilyOpacity(1);
    this.routine = routine;
  }

  /** Called by a routine when it has ended (finished packing, or cancelled). */
  endRoutine(routine: CharacterRoutine): void {
    if (this.routine === routine) this.routine = null;
  }

  /** The routine in charge of the character, or null. */
  get activeRoutine(): CharacterRoutine | null {
    return this.routine;
  }

  /** While a routine walks the character, the bob stays on the whole model, as in moveTo (FR-2). */
  setRoutineMoving(on: boolean): void {
    this.moving = on;
  }

  private cancelRoutine(): void {
    const r = this.routine;
    this.routine = null;
    r?.cancel();
  }

  // ------------------------------------------------------------ hold still (task C4)
  // Owner, 2026-11-30: while the pointer is over a sign, that sign stops
  // bobbing, and resumes when it leaves. The sign rides the hand, so the whole
  // character holds still: every clip, the ambient bob and the accents pause
  // (their clock gets 0 s a frame); the sign's own emphasis (setLook) keeps
  // easing. A travel or exit in progress is paused too.
  private still = false;

  /** Pause (true) or resume (false) the character's motion; see above. */
  holdStill(on: boolean): void {
    this.still = on;
  }

  get holdingStill(): boolean {
    return this.still;
  }

  // ------------------------------------------------------------ accents
  // A clip whose sidecar channel is "addon" (the rabbit's `nose-twitch` and
  // `teeth-chatter`, docs/completion/FR-E2-rabbit.md) keys only a character's
  // add-on bones; `accent(name)` plays it once as the top layer, over whatever
  // the body is doing (fade in 0.06 s, out over its last 0.1 s), the same way
  // the sign companions are layered. IDLE_ACCENTS also play on their own now
  // and then (every 3-8 s, like a blink) while the character is not moving or
  // holding still and motion is not reduced (owner, 2026-11-30: "Go with the
  // nose twitch").
  private accents: { name: string; clip: OverlayClip; time: number; resolve: (done: boolean) => void }[] = [];
  private accentIn = 3 + Math.random() * 5;
  /**
   * False pauses the IDLE_ACCENTS (an explicit `accent()` still plays). The
   * activity's huddle (FR-16) turns them off while the siblings argue: the
   * rabbit's squabble clips key its muzzle and teeth every frame, and a nose
   * twitch layered on top would put the mouth out of step
   * (docs/completion/FR-H-rabbit.md, judgement point 5).
   */
  idleAccents = true;

  /** Clip names with sidecar channel "addon" (accents). */
  get accentClips(): string[] {
    return Object.entries(this.manifest?.clips ?? {})
      .filter(([n, c]) => (c as { channel?: string }).channel === "addon" && this.actions[n])
      .map(([n]) => n);
  }

  /** Play an accent clip once over the body (see above). Resolves true when it ends, false if replaced or not an accent. */
  accent(name: string): Promise<boolean> {
    if (!this.accentClips.includes(name) || this.reducedMotion) return Promise.resolve(false);
    for (const a of this.accents) a.resolve(false);
    for (const a of this.accents) for (const t of a.clip.tracks) this.restore(t);
    return new Promise((resolve) => {
      this.accents = [{ name, clip: this.overlayClip(name, "both"), time: 0, resolve }];
    });
  }

  /** The accent playing, or null (for tests). */
  get accentPlaying(): string | null {
    return this.accents[0]?.name ?? null;
  }

  private resetAccentBones(): void {
    for (const a of this.accents) for (const t of a.clip.tracks) this.restore(t);
  }

  private stepAccents(dt: number): void {
    if (dt > 0 && this.idleAccents && !this.moving && !this.reducedMotion && this.accents.length === 0) {
      this.accentIn -= dt;
      if (this.accentIn <= 0) {
        this.accentIn = 3 + Math.random() * 5;
        const idle = IDLE_ACCENTS.find((n) => this.accentClips.includes(n));
        if (idle) void this.accent(idle);
      }
    }
    const a = this.accents[0];
    if (!a) return;
    a.time += dt;
    const d = a.clip.duration;
    if (a.time >= d) {
      this.accents = [];
      for (const t of a.clip.tracks) this.restore(t);
      a.resolve(true);
      return;
    }
    const w = Math.min(1, a.time / 0.06, (d - a.time) / 0.1);
    for (const t of a.clip.tracks) {
      const v = t.interpolant.evaluate(a.time) as ArrayLike<number>;
      const target = getProp(t.node, t.prop);
      if (t.prop === "quaternion") (target as THREE.Quaternion).slerp(new THREE.Quaternion(v[0]!, v[1]!, v[2]!, v[3]!), w);
      else (target as THREE.Vector3).lerp(new THREE.Vector3(v[0]!, v[1]!, v[2]!), w);
    }
  }

  /**
   * Owner decision FR-2 (plan "Family-ready pass"): a family character's
   * ambient bob moves the upper body only, so its feet stay on the ground line.
   * Character's update lifts the whole model by the bob (Hazbot keeps that);
   * here the lift is taken off the model and given to the `torso` bone, in the
   * hips' frame, so everything above the hips rises and the legs do not.
   * During a moveTo the model's lift is left alone (travel and float bobs move
   * the whole body by design).
   */
  private bobUpperBodyOnly(): void {
    const lift = this.model.position.y;
    if (this.moving || lift === 0) return;
    const torso = this.bone("torso");
    const parent = this.model.parent;
    if (!parent) return;
    this.model.position.y = 0;
    this.model.updateMatrixWorld(true);
    const hips = this.bone("hips");
    const a = parent.localToWorld(this.model.position.clone());
    const b = parent.localToWorld(this.model.position.clone().setY(lift));
    const delta = hips.worldToLocal(b).sub(hips.worldToLocal(a));
    torso.position.add(delta);
    this.torsoBob.copy(delta);
    this.model.updateMatrixWorld(true);
  }

  private readonly boneCache = new Map<string, THREE.Object3D>();
  /** A shared skeleton bone by name (checked present by the family contract at load). */
  private bone(name: string): THREE.Object3D {
    let b = this.boneCache.get(name);
    if (!b) {
      b = this.model.getObjectByName(name);
      if (!b) throw new Error(`family character has no bone "${name}"`);
      this.boneCache.set(name, b);
    }
    return b;
  }

  /** As Character.moveTo; while it runs the bob stays on the whole model (FR-2). */
  override moveTo(px: number, py: number, opts?: Parameters<Character["moveTo"]>[2]): Promise<boolean> {
    this.cancelRoutine();
    this.endPath(false);
    const token = ++this.moveToken;
    this.moving = true;
    return super.moveTo(px, py, opts).finally(() => {
      if (token === this.moveToken) this.moving = false;
    });
  }

  /** Stop everything, as Character.stop; a sign mid-op goes back to the hold (a thrust's telescope back to rest). */
  override stop(fade?: number): void {
    this.cancelRoutine();
    this.endPath(false);
    this.endLeaveFade(false);
    this.moveToken++; // an enter() waiting on its follow-up resolves false
    this.moving = false;
    super.stop(fade);
    if (this.sign && this.sign.state !== "stowed" && this.sign.state !== "hold" && this.sign.state !== "rest") this.sign.hold();
  }

  /** The visor glass's on-screen rectangle in viewport pixels (via Stage.screenFromWorld). */
  visorRect(): { x: number; y: number; w: number; h: number } {
    return rectOf(posedVertices(this.model, VISOR_MATERIALS).map((v) => this.stage.screenFromWorld(v)));
  }

  override dispose(): void {
    this.cancelRoutine();
    this.sign?.dispose();
    this.card.dispose();
    super.dispose();
  }
}

/** Axis-aligned bounds of screen points. */
export function rectOf(points: readonly ScreenPoint[]): { x: number; y: number; w: number; h: number } {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const p of points) {
    x0 = Math.min(x0, p.x);
    y0 = Math.min(y0, p.y);
    x1 = Math.max(x1, p.x);
    y1 = Math.max(y1, p.y);
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** Do two rectangles overlap (touching edges do not count)? */
export function rectsIntersect(a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

// ---------------------------------------------------------------- mirroring (FR-4)
/** Left-only shared clips that get a right-hand form at load (F1-e, owner decision FR-4). */
export const MIRRORED_CLIPS = ["point", "indicate-region", "look-at-neighbour"] as const;
export const mirrorName = (name: string): string => `${name}-mirror`;
const SIDE = /_([LR])(?=_|$)/;
const swapSide = (n: string): string => n.replace(SIDE, (_m, s: string) => (s === "L" ? "_R" : "_L"));

/**
 * Mirror a clip across the character's sagittal plane (model Z -> -Z: glTF
 * +X front, +Y up, -Z the character's left): every keyed bone's MODEL-space
 * transform is reflected and given to the opposite-side bone, then turned back
 * into that bone's local transform. A per-bone rest correction makes this
 * exact even when the left and right bones' local axes are not mirror images
 * of each other: at rest the mirrored clip reproduces the rest pose. Sampled at
 * every key time of the source; the bones are restored afterwards.
 */
export function mirrorClip(model: THREE.Object3D, clip: THREE.AnimationClip, name: string, exclude: ReadonlySet<string> = new Set()): THREE.AnimationClip {
  const bones = new Map<string, THREE.Object3D>();
  model.traverse((o) => {
    if ((o as THREE.Bone).isBone) bones.set(o.name, o);
  });
  const saved = new Map<THREE.Object3D, [THREE.Vector3, THREE.Quaternion, THREE.Vector3]>();
  for (const b of bones.values()) saved.set(b, [b.position.clone(), b.quaternion.clone(), b.scale.clone()]);
  const M = new THREE.Matrix4().makeScale(1, 1, -1);
  const modelInv = new THREE.Matrix4();
  const rel = (b: THREE.Object3D) => modelInv.clone().multiply(b.matrixWorld);
  const keyed = new Set<string>();
  for (const t of clip.tracks) keyed.add(t.name.slice(0, t.name.lastIndexOf(".")));
  // keyed bones, their opposites, and every bone below them: a bone that is not
  // keyed but hangs from a mirrored one would otherwise follow its parent's
  // mirrored frame with its own unmirrored rest offset, which is exact only when
  // the parent's left/right frames needed no rest correction (the crocodile's
  // tail tip under its own point: 0.25 GLB units off before this). Face nodes
  // (eyes, brows, mouth, card) that the clip does not key are left out: gaze,
  // blink and the card own them.
  const seed = new Set([...keyed].flatMap((n) => [n, swapSide(n)]).filter((n) => bones.has(n)));
  const below = new Set<string>(seed);
  for (const n of seed) bones.get(n)!.traverse((o) => {
    if ((o as THREE.Bone).isBone) below.add(o.name);
  });
  // (the exclusion applies only to bones added as descendants: a face node the
  // clip itself keys, such as a brow, is mirrored like any other keyed bone)
  const targets = [...below].filter((n) => bones.has(swapSide(n)) && (seed.has(n) || (!exclude.has(n) && !exclude.has(swapSide(n)))));
  // rest correction: F = (M R(src) M)^-1 R(dst), model space, so mirroring the rest pose gives the rest pose
  model.updateMatrixWorld(true);
  modelInv.copy(model.matrixWorld).invert();
  const fix = new Map<string, THREE.Matrix4>();
  for (const dst of targets) {
    const src = swapSide(dst);
    const mrm = M.clone().multiply(rel(bones.get(src)!)).multiply(M);
    fix.set(dst, mrm.invert().multiply(rel(bones.get(dst)!)));
  }
  const times = [...new Set(clip.tracks.flatMap((t) => Array.from(t.times)))].sort((a, b) => a - b);
  const interps = clip.tracks.map((t) => {
    const dot = t.name.lastIndexOf(".");
    return {
      node: bones.get(t.name.slice(0, dot)),
      prop: t.name.slice(dot + 1),
      interp: (t as unknown as { createInterpolant(): THREE.Interpolant }).createInterpolant(),
    };
  });
  const out = new Map<string, { q: number[]; p: number[]; s: number[] }>();
  for (const n of targets) out.set(n, { q: [], p: [], s: [] });
  const dstModel = new Map<string, THREE.Matrix4>();
  for (const t of times) {
    for (const [b, [p, q, sc]] of saved) {
      b.position.copy(p);
      b.quaternion.copy(q);
      b.scale.copy(sc);
    }
    for (const it of interps) {
      if (!it.node) continue;
      const v = it.interp.evaluate(t) as ArrayLike<number>;
      if (it.prop === "quaternion") it.node.quaternion.set(v[0]!, v[1]!, v[2]!, v[3]!);
      else if (it.prop === "position") it.node.position.set(v[0]!, v[1]!, v[2]!);
      else if (it.prop === "scale") it.node.scale.set(v[0]!, v[1]!, v[2]!);
    }
    model.updateMatrixWorld(true);
    dstModel.clear();
    for (const dst of targets) {
      const src = bones.get(swapSide(dst))!;
      dstModel.set(dst, M.clone().multiply(rel(src)).multiply(M).multiply(fix.get(dst)!));
    }
    for (const dst of targets) {
      const b = bones.get(dst)!;
      // parent's mirrored model matrix if the parent is mirrored too, else its current one
      const parent = b.parent!;
      const parentModel = dstModel.get(parent.name) ?? (parent === model ? new THREE.Matrix4() : rel(parent));
      const local = parentModel.clone().invert().multiply(dstModel.get(dst)!);
      const p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
      local.decompose(p, q, sc);
      const o = out.get(dst)!;
      // keep quaternion sign continuous between keys
      const n = o.q.length;
      if (n >= 4 && q.x * o.q[n - 4]! + q.y * o.q[n - 3]! + q.z * o.q[n - 2]! + q.w * o.q[n - 1]! < 0) q.set(-q.x, -q.y, -q.z, -q.w);
      o.q.push(q.x, q.y, q.z, q.w);
      o.p.push(p.x, p.y, p.z);
      o.s.push(sc.x, sc.y, sc.z);
    }
  }
  for (const [b, [p, q, sc]] of saved) {
    b.position.copy(p);
    b.quaternion.copy(q);
    b.scale.copy(sc);
  }
  model.updateMatrixWorld(true);
  const tracks: THREE.KeyframeTrack[] = [];
  for (const [n, o] of out) {
    tracks.push(new THREE.QuaternionKeyframeTrack(`${n}.quaternion`, times, o.q));
    tracks.push(new THREE.VectorKeyframeTrack(`${n}.position`, times, o.p));
    // only key scale where the source keyed it (the card and blink own scale elsewhere)
    if (keyed.has(swapSide(n)) && clip.tracks.some((t) => t.name === `${swapSide(n)}.scale`)) tracks.push(new THREE.VectorKeyframeTrack(`${n}.scale`, times, o.s));
  }
  return new THREE.AnimationClip(name, clip.duration, tracks);
}
