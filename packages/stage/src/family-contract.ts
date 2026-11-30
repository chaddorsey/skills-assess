// The family rig contract (plan Unit F1): what a Hazbot-family GLB must hold
// beyond `rig-contract.ts`, checked the same way for the mannequin and for
// every character. Pure, like `rig-contract.ts`: it imports only that file, so
// it can check a rig described from a GLB read in Node (`family-glb.ts`) or
// from three.js at load time (Unit F2).
//
// Source: docs/design/family/rig/family-rig-contract.md, as overruled by
// docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md ("What this plan
// overrules"). Each problem carries the contract's check id. What changed:
// - the skeleton is Hazbot's as built (assets/family/skeleton.json), so the
//   family HAS `helmet`, `brow_L`, `brow_R`; rest tolerance is the plan's 1e-5;
// - `tele_*` is a SIBLING of `hand_*` under `arm_lower_*` (Amendment F0-a);
// - faces are modelled (eye discs on `eye_*`, brows on `brow_*`, a `mouth`
//   bone, a `screen_card` bone whose rest scale is 0), so the canvas-face
//   checks C-FACE-1..4, C-MESH-3's eye rule, C-MESH-4/6/7/8/9 do not apply;
// - the look is Hazbot's (one material per tone), so C-MESH-1's primitive
//   limit does not apply;
// - sided clips are not mirrored at load: sign clips bake both arms, so
//   C-TRACK-3's "only _R bones" does not apply;
// - 25 shared clips, not 37 (plan FK4).
// Not built in F1 and therefore not required here: the rig spec's sockets
// `fingers_*`, `lamp`, `head_top`, `emote`, `face_centre` (a character adds
// any of them as spec `bones`), `family-clips.glb`, and `sign.glb` (the sign
// is the stage's, plan FK5). Checks that need Blender (level B) or the stage
// (level S) are not here.
import { checkRig, describeProblem, isEyeBone, type ClipManifestEntry } from "./rig-contract";

// ---- the shared library: plan FK4's 25 clips, with the loop flag and the
// duration of docs/design/family/rig/FAMILY-RIG.md section 5.1 (seconds; the
// build rounds to whole frames at 24 fps, so a file is within 1/48 s of these)
export interface SharedClipSpec {
  readonly name: string;
  readonly loop: boolean;
  readonly seconds: number;
  readonly channel: "body" | "sign" | "eye";
}
export const FAMILY_SHARED_CLIPS: readonly SharedClipSpec[] = [
  { name: "idle", loop: true, seconds: 4.0, channel: "body" },
  { name: "travel", loop: true, seconds: 0.8, channel: "body" },
  { name: "point", loop: false, seconds: 0.25, channel: "body" },
  { name: "look-hold", loop: false, seconds: 0.2, channel: "body" },
  { name: "speak", loop: true, seconds: 2.5, channel: "body" },
  { name: "indicate-region", loop: false, seconds: 1.6, channel: "body" },
  { name: "react-positive", loop: false, seconds: 1.0, channel: "body" },
  { name: "react-concern", loop: false, seconds: 1.2, channel: "body" },
  { name: "celebrate", loop: false, seconds: 1.6, channel: "body" },
  { name: "go-home", loop: false, seconds: 0.8, channel: "body" },
  { name: "scramble-run", loop: true, seconds: 0.48, channel: "body" },
  { name: "skid-stop", loop: false, seconds: 0.25, channel: "body" },
  { name: "settle-shuffle", loop: false, seconds: 0.35, channel: "body" },
  { name: "eager-idle", loop: true, seconds: 3.0, channel: "body" },
  { name: "look-at-neighbour", loop: false, seconds: 0.25, channel: "body" },
  { name: "react-surprise", loop: false, seconds: 0.3, channel: "body" },
  { name: "change-of-mind", loop: false, seconds: 0.7, channel: "body" },
  { name: "produce-sign", loop: false, seconds: 0.3, channel: "sign" },
  { name: "sign-hold", loop: true, seconds: 3.0, channel: "sign" },
  { name: "raise-sign", loop: false, seconds: 0.25, channel: "sign" },
  { name: "rest-sign", loop: false, seconds: 0.2, channel: "sign" },
  { name: "flip-sign", loop: false, seconds: 0.3, channel: "sign" },
  { name: "swap-hands", loop: false, seconds: 0.6, channel: "sign" },
  { name: "thrust-sign", loop: false, seconds: 0.9, channel: "sign" },
  { name: "blink", loop: false, seconds: 0.35, channel: "eye" },
];
export const FAMILY_SHARED_CLIP_NAMES: readonly string[] = FAMILY_SHARED_CLIPS.map((c) => c.name);
export const DURATION_TOLERANCE = 0.05; // seconds, the plan's
export const REST_TOLERANCE = 1e-5; // the plan's (FK1)
export const MAX_FAMILY_GLB_BYTES = 1_300_000; // C-SIZE-1
export const MAX_ANIMATION_BYTES = 500_000; // C-SIZE-2
export const MAX_JOINTS = 40; // C-NODE-6
export const FPS = 24;

// Bones every family rig has beyond skeleton.json's (which it has in full).
export const TELE_BONES = ["tele_L", "tele_R"] as const;
export const GRIP_SOCKETS = ["grip_L", "grip_R"] as const;
export const FACE_BONES = ["mouth", "screen_card"] as const;
export const FAMILY_BONES: readonly string[] = [...TELE_BONES, ...GRIP_SOCKETS, ...FACE_BONES];
export const FAMILY_PARENTS: Readonly<Record<string, string>> = {
  tele_L: "arm_lower_L",
  tele_R: "arm_lower_R",
  grip_L: "hand_L",
  grip_R: "hand_R",
  mouth: "head",
  screen_card: "head",
};
// No clip may key these (C-TRACK-5 and the plan: "no clip keys screen_card").
// `mouth` is here because the runtime scales it to 0 while the card shows.
export const NEVER_KEYED: readonly string[] = [...GRIP_SOCKETS, ...FACE_BONES];
// The card's rest scale is 0; every other node's is 1 (C-REST-2).
export const ZERO_SCALE_NODES: readonly string[] = ["screen_card"];
// Nodes that carry no vertices (C-MESH-3, minus the eye bones, which carry the eye discs).
export const UNWEIGHTED: readonly string[] = ["root", "hips", ...GRIP_SOCKETS];
// The pose a one-shot starts from when it is not the rest pose (C-CLIP-11).
export const FROM_POSE_CLIPS: readonly string[] = ["raise-sign", "rest-sign", "flip-sign", "swap-hands", "thrust-sign"];
export const ARM_CHAIN = /^(arm_upper|arm_lower|hand)_[LR]$/;

export interface FamilyNode {
  readonly name: string;
  readonly parent: string | null; // the parent node's name
  readonly joint: boolean; // a joint of the skin
  readonly translation: readonly number[];
  readonly rotation: readonly number[]; // x, y, z, w
  readonly scale: readonly number[];
  readonly matrix: readonly number[]; // local, column-major
  readonly world: readonly number[]; // scene space, column-major
}
export interface FamilyTrack {
  readonly node: string;
  readonly path: string; // translation | rotation | scale | weights
  readonly interpolation: string;
  readonly times: ArrayLike<number>;
  readonly values: ArrayLike<number>;
  readonly width: number; // numbers per key
}
export interface FamilyClip {
  readonly name: string;
  readonly tracks: readonly FamilyTrack[];
}
export interface FamilyRig {
  readonly nodes: readonly FamilyNode[];
  readonly clips: readonly FamilyClip[];
  readonly byteLength: number;
  readonly animationBytes: number; // bytes of all animation sampler accessors
  readonly extensionsRequired: readonly string[];
  readonly cameras: number;
  readonly lights: number;
  readonly weightedJoints: readonly string[]; // joints at least one vertex is bound to
  readonly rigid: boolean; // every vertex has one weight >= 0.999 and the rest <= 0.001
  readonly minY: number; // mesh bounding box, rest pose
  readonly maxY: number;
}
export interface SkeletonBone {
  readonly name: string;
  readonly parent: string | null;
  readonly matrix: readonly number[];
  readonly world: readonly number[];
}
// The part of manifest.json (the sidecar written by build_character.py) the checks read.
export interface FamilySidecar {
  readonly id: string;
  readonly scale: number;
  readonly skeleton: { readonly addon_bones: readonly string[] };
  readonly shared_clips: readonly string[];
  readonly own_clips: readonly string[];
  readonly clips: Readonly<
    Record<
      string,
      {
        readonly channel: string;
        readonly loop: boolean;
        readonly shared: boolean;
        readonly seconds: number;
        readonly digest: string;
        readonly telescope?: boolean;
        readonly from?: string;
        readonly replaces_shared?: boolean;
        /** Task A4 (plan "Family-ready pass"): GLB units the runtime carries the character per play, in a window of clip time 0..1. */
        readonly travel?: ClipTravel;
        /** Retired free-text note; replaced by `travel` (C-TRAVEL-2). */
        readonly moves?: unknown;
      }
    >
  >;
}
/**
 * Shared clips a character may replace with its own (sidecar
 * `replaces_shared`). Amendment F1-d allowed only `eager-idle`; owner decision
 * FR-3 (plan "Family-ready pass", 2026-11-29) adds the four arm clips whose
 * shared arcs meet wide heads. Every other shared clip stays byte-identical
 * across characters. Mirror this list in assets/family/blender/build_character.py.
 */
export const FAMILY_REPLACEABLE_CLIPS: readonly string[] = [
  "eager-idle", "celebrate", "react-positive", "point", "indicate-region",
  // FR-10b (owner, 2026-11-30): widened; replacing is allowed, not required
  "react-concern", "change-of-mind", "react-surprise", "scramble-run",
  // FR-13 (owner, 2026-11-30): no screen mouth on the siblings; a character's
  // own `speak` moves its jaw, beak or muzzle (siblings may speak, FR-10e)
  "speak",
];

/**
 * How far the runtime carries a character while a clip plays (task A4): per
 * play of the clip (per loop for a loop), `forward` GLB units along its facing
 * (negative = back) and `up` GLB units, spread evenly over the clip-time
 * window [start, end] (0..1).
 */
export interface ClipTravel {
  readonly forward: number;
  readonly up: number;
  readonly window: readonly [number, number];
}
export interface FamilyCheckInput {
  readonly rig: FamilyRig;
  readonly skeleton: readonly SkeletonBone[];
  readonly manifest: readonly ClipManifestEntry[]; // clips.json
  readonly sidecar: FamilySidecar; // manifest.json
}
export interface FamilyProblem {
  readonly check: string; // the contract's id, e.g. "C-REST-1"
  readonly message: string;
}

const NODE_NAME = /^[a-z]+(_[a-z]+)*(_[LR])?(_[0-9]+)?$/; // C-NODE-4
const CLIP_NAME = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/; // C-CLIP-3

const maxDiff = (a: ArrayLike<number>, b: ArrayLike<number>): number => {
  let m = 0;
  for (let i = 0; i < Math.max(a.length, b.length); i++) m = Math.max(m, Math.abs((a[i] ?? NaN) - (b[i] ?? NaN)));
  return Number.isNaN(m) ? Infinity : m;
};
const key = (t: FamilyTrack, i: number): number[] => Array.from({ length: t.width }, (_, k) => t.values[i * t.width + k]!);
const dot = (a: readonly number[], b: readonly number[]): number => a.reduce((s, v, i) => s + v * b[i]!, 0);
const restOf = (node: FamilyNode, path: string): readonly number[] =>
  path === "translation" ? node.translation : path === "rotation" ? node.rotation : node.scale;
// distance between a key and a rest value; q and -q are one rotation
const fromRest = (value: readonly number[], rest: readonly number[], path: string): number => {
  const sign = path === "rotation" && dot(value, rest) < 0 ? -1 : 1;
  return Math.max(...value.map((v, i) => Math.abs(sign * v - rest[i]!)));
};

// Does `clip` key `node`? The build strips every channel a clip did not
// author and every channel that never leaves rest, so in a family GLB "keys X"
// is simply "has a channel on X".
export function clipKeys(clip: FamilyClip, node: string): boolean {
  return clip.tracks.some((t) => t.node === node);
}

// Every way the rig breaks the family contract; empty when it conforms.
export function checkFamilyRig(input: FamilyCheckInput): FamilyProblem[] {
  const { rig, skeleton, manifest, sidecar } = input;
  const problems: FamilyProblem[] = [];
  const bad = (check: string, message: string): void => void problems.push({ check, message });
  const byName = new Map(rig.nodes.map((n) => [n.name, n]));
  const joints = rig.nodes.filter((n) => n.joint);
  const jointNames = joints.map((j) => j.name);
  const addons = new Set(sidecar.skeleton.addon_bones);
  const shared = new Set(skeleton.map((b) => b.name));
  const core = new Set([...shared, ...TELE_BONES]);

  // ---- 1. the stage's own contract
  for (const p of checkRig({
    nodes: rig.nodes.map((n) => n.name),
    clips: rig.clips.map((c) => ({ name: c.name, trackNodes: c.tracks.map((t) => t.node) })),
    byteLength: rig.byteLength,
  })) {
    bad("C-STAGE-1", describeProblem(p));
  }
  if (rig.extensionsRequired.length > 0) bad("C-STAGE-3", `extensionsRequired: ${rig.extensionsRequired.join(", ")}`);

  // ---- 2. nodes
  for (const name of [...shared, ...FAMILY_BONES]) {
    const count = jointNames.filter((j) => j === name).length;
    if (count !== 1) bad("C-NODE-1", `"${name}" occurs ${count} times among the skin's joints`);
  }
  const jointParent = (n: FamilyNode): string | null => (n.parent && byName.get(n.parent)?.joint ? n.parent : null);
  for (const bone of skeleton) {
    const node = byName.get(bone.name);
    if (node && jointParent(node) !== bone.parent) {
      bad("C-NODE-2", `"${bone.name}" has parent ${jointParent(node)}, skeleton.json says ${bone.parent}`);
    }
  }
  for (const [name, parent] of Object.entries(FAMILY_PARENTS)) {
    const node = byName.get(name);
    if (node && node.parent !== parent) bad("C-NODE-2", `"${name}" has parent ${node.parent}, expected ${parent}`);
  }
  const allowed = new Set([...shared, ...FAMILY_BONES, ...addons]);
  for (const name of jointNames) {
    if (!allowed.has(name)) bad("C-NODE-3", `joint "${name}" is neither shared, family nor a declared add-on`);
    if (!NODE_NAME.test(name)) bad("C-NODE-4", `joint name "${name}"`);
  }
  for (const name of addons) if (!jointNames.includes(name)) bad("C-NODE-3", `declared add-on "${name}" is not a joint`);
  const eyes = rig.nodes.map((n) => n.name).filter(isEyeBone).sort();
  if (eyes.join() !== "eye_L,eye_R") bad("C-NODE-5", `eye-pattern nodes are ${eyes.join(", ")}`);
  if (joints.length > MAX_JOINTS) bad("C-NODE-6", `${joints.length} joints; the limit is ${MAX_JOINTS}`);
  for (const name of jointNames) {
    const twin = name.replace(/_L(?=_|$)/, "_#").replace(/_R(?=_|$)/, "_L").replace("_#", "_R");
    if (twin !== name && !jointNames.includes(twin)) bad("C-NODE-7", `"${name}" has no counterpart "${twin}"`);
  }

  // ---- 3. rest pose
  for (const bone of skeleton) {
    const node = byName.get(bone.name);
    if (!node) continue;
    const d = Math.max(maxDiff(node.matrix, bone.matrix), maxDiff(node.world, bone.world));
    if (!(d <= REST_TOLERANCE)) bad("C-REST-1", `"${bone.name}" differs from skeleton.json by ${d}`);
  }
  for (const node of rig.nodes) {
    const want = ZERO_SCALE_NODES.includes(node.name) ? 0 : 1;
    if (node.scale.some((s) => Math.abs(s - want) > 1e-6)) {
      bad("C-REST-2", `"${node.name}" has rest scale ${node.scale.join(", ")}; expected ${want}`);
    }
  }
  const root = byName.get("root");
  if (root && Math.max(...[12, 13, 14].map((i) => Math.abs(root.world[i]!))) > 1e-6) {
    bad("C-REST-3", `root rests at ${root.world.slice(12, 15).join(", ")}, not the origin`);
  }
  for (let n = root?.parent ? byName.get(root.parent) : undefined; n; n = n.parent ? byName.get(n.parent) : undefined) {
    if (maxDiff(n.translation, [0, 0, 0]) > 1e-6 || maxDiff(n.rotation, [0, 0, 0, 1]) > 1e-6) {
      bad("C-REST-3", `"${n.name}", an ancestor of root, is transformed`);
    }
  }
  for (const node of joints) {
    // C-REST-5: left and right are mirror images across glTF Z = 0; unsided bones lie on it
    const m = /^(.*)_L((_[0-9]+)?)$/.exec(node.name);
    const p = node.world.slice(12, 15);
    if (m) {
      const twin = byName.get(`${m[1]}_R${m[2]}`);
      if (twin && maxDiff(p, [twin.world[12]!, twin.world[13]!, -twin.world[14]!]) > 1e-5) {
        bad("C-REST-5", `"${node.name}" and "${twin.name}" are not mirror images at rest`);
      }
    } else if (!/_R(_[0-9]+)?$/.test(node.name) && Math.abs(p[2]!) > 1e-5) {
      bad("C-REST-5", `unsided "${node.name}" rests off the centre plane (z = ${p[2]})`);
    }
  }
  if (rig.minY < -0.03 || rig.minY > 0.04) bad("C-REST-6", `mesh lowest point is y = ${rig.minY}; expected about 0`);
  for (const side of ["L", "R"]) {
    const tele = byName.get(`tele_${side}`);
    const hand = byName.get(`hand_${side}`);
    if (tele && hand && maxDiff(tele.world.slice(12, 15), hand.world.slice(12, 15)) > REST_TOLERANCE) {
      bad("C-REST-7", `tele_${side} does not rest at the wrist`);
    }
  }

  // ---- 4. mesh
  if (!rig.rigid) bad("C-MESH-2", "skinning is not rigid");
  for (const name of UNWEIGHTED) if (rig.weightedJoints.includes(name)) bad("C-MESH-3", `vertices are bound to "${name}"`);
  if (rig.cameras > 0 || rig.lights > 0) bad("C-MESH-10", `${rig.cameras} cameras, ${rig.lights} lights`);

  // ---- 6. clips present
  const clipNames = rig.clips.map((c) => c.name);
  const expected = [...sidecar.shared_clips, ...sidecar.own_clips];
  for (const spec of FAMILY_SHARED_CLIPS) if (!clipNames.includes(spec.name)) bad("C-CLIP-2", `shared clip "${spec.name}" is missing`);
  if ([...clipNames].sort().join() !== [...expected].sort().join()) {
    bad("C-CLIP-2", `the GLB's clips are not the sidecar's shared_clips + own_clips`);
  }
  if ([...sidecar.shared_clips].sort().join() !== [...FAMILY_SHARED_CLIP_NAMES].sort().join()) {
    bad("C-CLIP-1", "the sidecar's shared_clips are not the 25 of plan FK4");
  }
  if ([...manifest.map((m) => m.name)].sort().join() !== [...clipNames].sort().join()) {
    bad("C-CLIP-5", "clips.json does not list exactly the GLB's animations");
  }
  for (const clip of rig.clips) {
    const name = clip.name;
    const entry = manifest.find((m) => m.name === name);
    const side = sidecar.clips[name];
    const spec = FAMILY_SHARED_CLIPS.find((s) => s.name === name);
    const channel = side?.channel ?? spec?.channel ?? "body";
    if (!CLIP_NAME.test(name)) bad("C-CLIP-3", `clip name "${name}"`);
    if (name !== "blink" && /^(blink|eye)/i.test(name)) bad("C-CLIP-4", `"${name}" would be taken for an eye clip`);
    if (clip.tracks.length === 0) {
      bad("C-CLIP-9", `"${name}" has no channel`);
      continue;
    }
    if (!side) bad("C-MAN-4", `"${name}" has no entry in the sidecar`);
    const end = Math.max(...clip.tracks.map((t) => t.times[t.times.length - 1]!));
    if (entry) {
      const keysOk = Object.keys(entry).sort().join() === "loop,name,seconds";
      if (!keysOk || Math.abs(entry.seconds - end) > 1e-3) bad("C-CLIP-5", `clips.json entry for "${name}" does not match the GLB`);
      if (side && (side.loop !== entry.loop || Math.abs(side.seconds - entry.seconds) > 1e-9)) {
        bad("C-CLIP-5", `"${name}": clips.json and the sidecar disagree`);
      }
    }
    if (spec) {
      if (entry && entry.loop !== spec.loop) bad("C-CLIP-6", `"${name}" loop is ${entry.loop}; section 5.1 says ${spec.loop}`);
      if (Math.abs(end - spec.seconds) > DURATION_TOLERANCE) bad("C-CLIP-6", `"${name}" lasts ${end} s; section 5.1 says ${spec.seconds}`);
      if (side && side.replaces_shared && side.loop !== spec.loop) bad("C-OVR-2", `"${name}" override changes the loop flag`);
      if (side && side.replaces_shared && (name === "blink" || spec.channel === "sign")) {
        bad("C-OVR-3", `"${name}" may not be replaced`);
      }
      if (side && side.shared !== !side.replaces_shared) bad("C-OVR-1", `"${name}": shared and replaces_shared disagree`);
      if (side && side.replaces_shared && !FAMILY_REPLACEABLE_CLIPS.includes(name)) bad("C-OVR-4", `"${name}" is not one of the replaceable shared clips (FR-3)`);
    }
    if (side?.moves !== undefined) bad("C-TRAVEL-2", `"${name}" has a free-text "moves" note; use "travel"`);
    if (side?.travel !== undefined) {
      const tr = side.travel;
      const w = tr.window;
      const ok =
        Number.isFinite(tr.forward) && Number.isFinite(tr.up) && (tr.forward !== 0 || tr.up !== 0) &&
        Array.isArray(w) && w.length === 2 && w[0] >= 0 && w[1] <= 1 && w[0] < w[1];
      if (!ok) bad("C-TRAVEL-1", `"${name}" travel is not {forward, up, window: [start < end in 0..1]} with some distance`);
      if (spec) bad("C-TRAVEL-1", `shared clip "${name}" may not carry travel`);
    }
    const loop = entry?.loop ?? spec?.loop ?? false;
    const fromPose = side?.from !== undefined || FROM_POSE_CLIPS.includes(name);
    const telescope = side?.telescope === true;
    for (const t of clip.tracks) {
      const where = `${name} ${t.node}.${t.path}`;
      const node = byName.get(t.node);
      const last = t.times.length - 1;
      if (!["translation", "rotation", "scale"].includes(t.path)) bad("C-FACE-5", `${where}: path`);
      if (!node) {
        bad("C-TRACK-4", `${where}: no such node`);
        continue;
      }
      const rest = restOf(node, t.path);
      if (loop && maxDiff(key(t, 0), key(t, last)) > 1e-4) bad("C-CLIP-7", `${where}: the loop does not close`);
      if (t.path === "rotation") {
        for (let i = 1; i <= last; i++) {
          if (dot(key(t, i), key(t, i - 1)) < 0) {
            bad("C-CLIP-8", `${where}: quaternion flips hemisphere at key ${i}`);
            break;
          }
        }
      }
      if (t.times[0] !== 0 || Math.abs(t.times[last]! * FPS - Math.round(t.times[last]! * FPS)) > 1e-4) {
        bad("C-CLIP-10", `${where}: keys run ${t.times[0]} .. ${t.times[last]}`);
      }
      if (!loop && !fromPose && fromRest(key(t, 0), rest, t.path) > 1e-4) bad("C-CLIP-11", `${where}: does not start from rest`);
      let moves = false;
      for (let i = 0; i <= last && !moves; i++) moves = fromRest(key(t, i), rest, t.path) > 1e-6;
      if (!moves) bad("C-TRACK-0", `${where}: never leaves the rest value`);

      // ---- 7. the layering contract
      if (NEVER_KEYED.includes(t.node)) bad("C-TRACK-5", `${where}: no clip may key this node`);
      if (t.node === "root") bad("C-TRACK-7", `${where}: no family clip keys root (jumps move hips)`);
      const isTele = (TELE_BONES as readonly string[]).includes(t.node);
      const handSlide = /^hand_[LR]$/.test(t.node) && t.path === "translation";
      if (isTele || handSlide) {
        if (!telescope || name !== "thrust-sign") bad("C-TRACK-6", `${where}: only thrust-sign telescopes`);
        if (t.path !== "translation") bad("C-TRACK-6", `${where}: a telescope track must be a translation`);
        if (fromRest(key(t, 0), rest, t.path) > 1e-4 || fromRest(key(t, last), rest, t.path) > 1e-4) {
          bad("C-TRACK-6", `${where}: must start and end at rest`);
        }
      }
      const isAddon = addons.has(t.node);
      if (t.path === "translation" && !(isAddon || isTele || handSlide || /^(hips|brow_[LR])$/.test(t.node))) {
        bad("C-TRACK-8", `${where}: translation is not allowed on this bone`);
      }
      if (t.path === "scale" && !(isAddon || /^(torso|head|eye_[LR])$/.test(t.node))) {
        bad("C-TRACK-8", `${where}: scale is not allowed on this bone`);
      }
      if (channel === "eye") {
        if (name === "blink" && t.path !== "scale") bad("C-TRACK-1", `${where}: blink keys eye scale only`);
      } else if (channel === "body") {
        if (!shared.has(t.node) || t.node === "helmet") bad("C-TRACK-2", `${where}: not a bone a body clip may key`);
      } else if (channel === "sign") {
        if (!(ARM_CHAIN.test(t.node) || (isTele && telescope))) bad("C-TRACK-3", `${where}: a sign clip keys arm chains only`);
      } else if (channel === "addon") {
        if (!isAddon) bad("C-TRACK-9", `${where}: an addon clip keys add-on bones only`);
      } else if (channel === "signature") {
        if (!(isAddon || (shared.has(t.node) && !isEyeBone(t.node)))) bad("C-TRACK-10", `${where}: not allowed in a signature clip`);
      } else {
        bad("C-MAN-4", `"${name}" has unknown channel "${channel}"`);
      }
      if (side?.shared && !core.has(t.node)) bad("C-TRACK-4", `${where}: a shared clip keys a non-shared bone`);
    }
    if (name === "blink" && clip.tracks.map((t) => t.node).sort().join() !== "eye_L,eye_R") {
      bad("C-TRACK-1", "blink must have exactly two tracks, eye_L and eye_R");
    }
  }

  // ---- 9. size, 10. sidecar
  if (rig.byteLength >= MAX_FAMILY_GLB_BYTES) bad("C-SIZE-1", `${rig.byteLength} bytes; the limit is under ${MAX_FAMILY_GLB_BYTES}`);
  if (rig.animationBytes >= MAX_ANIMATION_BYTES) bad("C-SIZE-2", `${rig.animationBytes} animation bytes`);
  if (!(sidecar.scale > 0 && sidecar.scale <= 1)) bad("C-MAN-2", `scale ${sidecar.scale} is not in (0, 1]`);
  return problems;
}

export function describeFamilyProblem(p: FamilyProblem): string {
  return `${p.check}: ${p.message}`;
}

// C-SHARE-1, "one library": the differences between two rigs' copies of the
// named clips. A clip is the same when both have exactly the same set of
// (node, path) channels and every key time and key value is equal BIT FOR BIT
// (values are compared with Object.is on the float32s the files hold, so
// +0 / -0 differ). Node numbering, accessor numbering and channel order do not
// matter. Empty when every clip is identical.
//
//   compareSharedClips(mannequin, chick, FAMILY_SHARED_CLIP_NAMES.filter((n) => n !== "eager-idle"))
export function compareSharedClips(a: FamilyRig, b: FamilyRig, names: readonly string[]): string[] {
  const out: string[] = [];
  for (const name of names) {
    const ca = a.clips.find((c) => c.name === name);
    const cb = b.clips.find((c) => c.name === name);
    if (!ca || !cb) {
      out.push(`${name}: missing from ${!ca ? "the first" : "the second"} rig`);
      continue;
    }
    const id = (t: FamilyTrack): string => `${t.node}.${t.path}`;
    const ka = ca.tracks.map(id).sort();
    const kb = cb.tracks.map(id).sort();
    if (ka.join() !== kb.join()) {
      out.push(`${name}: channels differ (${ka.filter((k) => !kb.includes(k)).concat(kb.filter((k) => !ka.includes(k))).join(", ")})`);
      continue;
    }
    for (const ta of ca.tracks) {
      const tb = cb.tracks.find((t) => id(t) === id(ta))!;
      const same = (x: ArrayLike<number>, y: ArrayLike<number>): boolean => {
        if (x.length !== y.length) return false;
        for (let i = 0; i < x.length; i++) if (!Object.is(x[i], y[i])) return false;
        return true;
      };
      if (ta.interpolation !== tb.interpolation || !same(ta.times, tb.times) || !same(ta.values, tb.values)) {
        out.push(`${name}: ${id(ta)} differs`);
      }
    }
  }
  return out;
}
