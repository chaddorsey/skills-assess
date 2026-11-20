// The rig contract: what a character file must contain for the stage to drive
// it. Stated once here and checked the same way for the placeholder (Unit 4)
// and for Hazbot (Unit 5). This file is pure — it imports nothing — so it can
// check a rig described from three.js at load time or from a GLB read in Node.
//
// Conventions a conforming GLB follows (Dot's, carried over):
// - glTF space: +Y up, the character's FRONT is +X. The stage's camera sits on
//   +X looking at the origin, so a conforming model already faces it. In Blender
//   terms the character is built facing +X with +Z up, and exported with +Y up.
// - The scene origin is the FOOT POINT: ground contact, centred under the body.
// - One animation per clip, named exactly as below (underscores or hyphens,
//   never dots — three.js strips dots from track names).
// - The layering contract: a body clip never keys an eye bone, so procedural
//   gaze and blink compose over whatever body clip is playing.

export const REQUIRED_CLIPS = [
  "idle",
  "travel",
  "point",
  "look-hold",
  "speak",
  "indicate-region",
  "react-positive",
  "react-concern",
  "celebrate",
  "go-home",
] as const;
export type RequiredClip = (typeof REQUIRED_CLIPS)[number];

// Nodes the stage looks up by name: the head (gaze, and where a speech bubble
// attaches), both eyes (procedural gaze and blink), both hands (pointing).
export const REQUIRED_NODES = ["head", "eye_L", "eye_R", "hand_L", "hand_R"] as const;
export type RequiredNode = (typeof REQUIRED_NODES)[number];

// Any node whose name matches is an eye bone.
export const EYE_BONE_PATTERN = /^(eye|eyelid|pupil)/i;

// Clips whose names match are eye clips: they may key eye bones, and must key
// nothing else. Every other clip is a body clip.
export const EYE_CLIP_PATTERN = /^(blink|eye)/i;

export const MAX_GLB_BYTES = 3_000_000;

// One entry of the clip manifest (`clips.json`) that ships beside a GLB.
export interface ClipManifestEntry {
  readonly name: string;
  readonly seconds: number;
  readonly loop: boolean;
}

// A rig, described neutrally.
export interface RigDescription {
  readonly nodes: readonly string[];
  readonly clips: readonly {
    readonly name: string;
    // The name of the node each track animates.
    readonly trackNodes: readonly string[];
  }[];
  readonly byteLength?: number;
}

export type RigProblem =
  | { readonly kind: "missing-clip"; readonly clip: string }
  | { readonly kind: "missing-node"; readonly node: string }
  | { readonly kind: "eye-track-in-body-clip"; readonly clip: string; readonly node: string }
  | { readonly kind: "body-track-in-eye-clip"; readonly clip: string; readonly node: string }
  | { readonly kind: "too-large"; readonly byteLength: number; readonly limit: number };

export function isEyeBone(node: string): boolean {
  return EYE_BONE_PATTERN.test(node);
}

export function isEyeClip(clip: string): boolean {
  return EYE_CLIP_PATTERN.test(clip);
}

// Every way the rig breaks the contract; empty when it conforms.
export function checkRig(rig: RigDescription): RigProblem[] {
  const problems: RigProblem[] = [];
  const clipNames = new Set(rig.clips.map((c) => c.name));
  for (const clip of REQUIRED_CLIPS) {
    if (!clipNames.has(clip)) problems.push({ kind: "missing-clip", clip });
  }
  const nodeNames = new Set(rig.nodes);
  for (const node of REQUIRED_NODES) {
    if (!nodeNames.has(node)) problems.push({ kind: "missing-node", node });
  }
  for (const clip of rig.clips) {
    const eyeClip = isEyeClip(clip.name);
    for (const node of new Set(clip.trackNodes)) {
      if (!eyeClip && isEyeBone(node)) {
        problems.push({ kind: "eye-track-in-body-clip", clip: clip.name, node });
      } else if (eyeClip && !isEyeBone(node)) {
        problems.push({ kind: "body-track-in-eye-clip", clip: clip.name, node });
      }
    }
  }
  if (rig.byteLength !== undefined && rig.byteLength >= MAX_GLB_BYTES) {
    problems.push({ kind: "too-large", byteLength: rig.byteLength, limit: MAX_GLB_BYTES });
  }
  return problems;
}

export function describeProblem(problem: RigProblem): string {
  switch (problem.kind) {
    case "missing-clip":
      return `required clip "${problem.clip}" is missing`;
    case "missing-node":
      return `required node "${problem.node}" is missing`;
    case "eye-track-in-body-clip":
      return `body clip "${problem.clip}" keys eye bone "${problem.node}"`;
    case "body-track-in-eye-clip":
      return `eye clip "${problem.clip}" keys non-eye node "${problem.node}"`;
    case "too-large":
      return `file is ${problem.byteLength} bytes; the limit is under ${problem.limit}`;
  }
}
