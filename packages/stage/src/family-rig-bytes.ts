// Browser-safe: read a family GLB's bytes into the neutral `FamilyRig` that
// `family-contract.ts` checks (plan Unit F2: `FamilyCharacter.load` runs the
// family contract in the browser, on the very floats the file holds).
//
// This is `readFamilyGlb` of `family-glb.ts` without Node (no `fs`, no
// `Buffer`, no `crypto`) and without the clip digests, which the browser does
// not need. `family-glb.ts` is left as F1 wrote it; `family-rig-bytes.test.ts`
// asserts that both readers give deep-equal rigs for the committed GLBs, so
// the two copies cannot drift apart unnoticed.
import type { FamilyClip, FamilyNode, FamilyRig, FamilyTrack } from "./family-contract";

interface Gltf {
  nodes: { name?: string; children?: number[]; translation?: number[]; rotation?: number[]; scale?: number[] }[];
  accessors: { bufferView: number; byteOffset?: number; componentType: number; count: number; type: string; min?: number[]; max?: number[] }[];
  bufferViews: { byteOffset?: number; byteLength: number }[];
  animations?: { name: string; channels: { sampler: number; target: { node: number; path: string } }[]; samplers: { input: number; output: number; interpolation?: string }[] }[];
  skins?: { joints: number[] }[];
  meshes?: { primitives: { attributes: Record<string, number>; material?: number }[] }[];
  cameras?: unknown[];
  extensionsRequired?: string[];
  extensions?: Record<string, { lights?: unknown[] }>;
}

const WIDTH: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const SIZE: Record<number, number> = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };

// column-major 4x4 from TRS, and a x b (the same arithmetic as family-glb.ts)
const compose = (t: number[], q: number[], s: number[]): number[] => {
  const [x, y, z, w] = q as [number, number, number, number];
  const [sx, sy, sz] = s as [number, number, number];
  return [
    (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    t[0]!, t[1]!, t[2]!, 1,
  ];
};
const multiply = (a: number[], b: number[]): number[] => {
  const out = new Array<number>(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[c * 4 + r]! += a[k * 4 + r]! * b[c * 4 + k]!;
  return out;
};

/** Parse a GLB (as fetched) into the description `checkFamilyRig` takes. */
export function familyRigFromGlb(bytes: ArrayBuffer | Uint8Array): FamilyRig {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const view = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (view.getUint32(0, true) !== 0x46546c67) throw new Error("not a GLB");
  const jsonLength = view.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(u8.subarray(20, 20 + jsonLength))) as Gltf;
  const binLength = view.getUint32(20 + jsonLength, true);
  const binStart = 28 + jsonLength;

  // absolute byte range of an accessor's data in the file
  const rangeOf = (index: number): { start: number; length: number } => {
    const acc = json.accessors[index]!;
    const bv = json.bufferViews[acc.bufferView]!;
    const start = binStart + (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
    const length = acc.count * WIDTH[acc.type]! * SIZE[acc.componentType]!;
    if (start + length > binStart + binLength) throw new Error(`accessor ${index} runs past the binary chunk`);
    return { start, length };
  };
  const floats = (index: number): Float32Array => {
    const { start, length } = rangeOf(index);
    const out = new Float32Array(length / 4);
    for (let i = 0; i < out.length; i++) out[i] = view.getFloat32(start + i * 4, true);
    return out;
  };

  const parentOf = new Map<number, number>();
  json.nodes.forEach((n, i) => n.children?.forEach((c) => parentOf.set(c, i)));
  const jointSet = new Set(json.skins?.flatMap((s) => s.joints) ?? []);
  const local = json.nodes.map((n) => compose(n.translation ?? [0, 0, 0], n.rotation ?? [0, 0, 0, 1], n.scale ?? [1, 1, 1]));
  const world = (i: number): number[] => (parentOf.has(i) ? multiply(world(parentOf.get(i)!), local[i]!) : local[i]!);
  const nodes: FamilyNode[] = json.nodes.map((n, i) => ({
    name: n.name ?? `#${i}`,
    parent: parentOf.has(i) ? (json.nodes[parentOf.get(i)!]!.name ?? `#${parentOf.get(i)!}`) : null,
    joint: jointSet.has(i),
    translation: n.translation ?? [0, 0, 0],
    rotation: n.rotation ?? [0, 0, 0, 1],
    scale: n.scale ?? [1, 1, 1],
    matrix: local[i]!,
    world: world(i),
  }));

  const samplerAccessors = new Set<number>();
  const clips: FamilyClip[] = (json.animations ?? []).map((anim) => {
    const tracks: FamilyTrack[] = anim.channels.map((ch) => {
      const sampler = anim.samplers[ch.sampler]!;
      samplerAccessors.add(sampler.input).add(sampler.output);
      return {
        node: nodes[ch.target.node]!.name,
        path: ch.target.path,
        interpolation: sampler.interpolation ?? "LINEAR",
        times: floats(sampler.input),
        values: floats(sampler.output),
        width: WIDTH[json.accessors[sampler.output]!.type]!,
      };
    });
    return { name: anim.name, tracks };
  });

  const joints = json.skins?.[0]?.joints ?? [];
  const weighted = new Set<string>();
  let rigid = true;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const mesh of json.meshes ?? []) {
    for (const prim of mesh.primitives) {
      const position = json.accessors[prim.attributes.POSITION!]!;
      minY = Math.min(minY, position.min![1]!);
      maxY = Math.max(maxY, position.max![1]!);
      if (prim.attributes.JOINTS_0 === undefined || prim.attributes.WEIGHTS_0 === undefined) continue;
      const ja = json.accessors[prim.attributes.JOINTS_0]!;
      const wa = json.accessors[prim.attributes.WEIGHTS_0]!;
      const jr = rangeOf(prim.attributes.JOINTS_0).start;
      const wr = rangeOf(prim.attributes.WEIGHTS_0).start;
      for (let v = 0; v < ja.count; v++) {
        let top = 0;
        for (let k = 0; k < 4; k++) {
          const joint = ja.componentType === 5121 ? view.getUint8(jr + v * 4 + k) : view.getUint16(jr + (v * 4 + k) * 2, true);
          const weight = wa.componentType === 5126 ? view.getFloat32(wr + (v * 4 + k) * 4, true) : view.getUint8(wr + v * 4 + k) / 255;
          if (weight > 0.001 && weight < 0.999) rigid = false;
          if (weight >= 0.999) {
            top++;
            weighted.add(nodes[joints[joint]!]!.name);
          }
        }
        if (top !== 1) rigid = false;
      }
    }
  }
  let animationBytes = 0;
  for (const index of samplerAccessors) animationBytes += rangeOf(index).length;

  return {
    nodes,
    clips,
    byteLength: u8.byteLength,
    animationBytes,
    extensionsRequired: json.extensionsRequired ?? [],
    cameras: json.cameras?.length ?? 0,
    lights: json.extensions?.KHR_lights_punctual?.lights?.length ?? 0,
    weightedJoints: [...weighted].sort(),
    rigid,
    minY,
    maxY,
  };
}
