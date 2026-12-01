// Node-only: read a family GLB from disk into the neutral `FamilyRig` that
// `family-contract.ts` checks, and digest its clips. Used by the family GLB
// tests (family-mannequin.test.ts and each character's *-glb.test.ts); not
// part of the browser bundle (index.ts does not export it).
//
// The GLB is parsed by hand so that key times and values are the very float32s
// the file holds: "byte-identical shared clips" is checked on them.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import type { FamilyClip, FamilyNode, FamilyRig, FamilyTrack } from "./family-contract";

interface Gltf {
  nodes: { name?: string; children?: number[]; translation?: number[]; rotation?: number[]; scale?: number[]; mesh?: number }[];
  accessors: { bufferView: number; byteOffset?: number; componentType: number; count: number; type: string; normalized?: boolean; min?: number[]; max?: number[] }[];
  bufferViews: { byteOffset?: number; byteLength: number; byteStride?: number }[];
  animations?: { name: string; channels: { sampler: number; target: { node: number; path: string } }[]; samplers: { input: number; output: number; interpolation?: string }[] }[];
  skins?: { joints: number[] }[];
  meshes?: { primitives: { attributes: Record<string, number>; material?: number }[] }[];
  materials?: { name: string }[];
  cameras?: unknown[];
  extensionsRequired?: string[];
  extensions?: Record<string, { lights?: unknown[] }>;
}
export interface FamilyGlb {
  readonly rig: FamilyRig;
  readonly json: Gltf;
  // sha256 per clip; equal to the `digest` build_character.py writes in manifest.json
  readonly digests: Readonly<Record<string, string>>;
  // primitives by material name, with their attribute names
  readonly primitives: readonly { material: string; attributes: readonly string[]; uv: Float32Array | null }[];
}

const WIDTH: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const SIZE: Record<number, number> = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };

// column-major 4x4 from TRS, and a x b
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

export function readFamilyGlb(path: string): FamilyGlb {
  const file = readFileSync(path);
  if (file.readUInt32LE(0) !== 0x46546c67) throw new Error(`${path} is not a GLB`);
  const jsonLength = file.readUInt32LE(12);
  const json = JSON.parse(file.subarray(20, 20 + jsonLength).toString("utf8")) as Gltf;
  const binLength = file.readUInt32LE(20 + jsonLength);
  const bin = file.subarray(28 + jsonLength, 28 + jsonLength + binLength);

  const bytesOf = (index: number): Buffer => {
    const acc = json.accessors[index]!;
    const view = json.bufferViews[acc.bufferView]!;
    const start = (view.byteOffset ?? 0) + (acc.byteOffset ?? 0);
    return bin.subarray(start, start + acc.count * WIDTH[acc.type]! * SIZE[acc.componentType]!);
  };
  const floats = (index: number): Float32Array => {
    const raw = bytesOf(index);
    const out = new Float32Array(raw.length / 4);
    for (let i = 0; i < out.length; i++) out[i] = raw.readFloatLE(i * 4);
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

  const digests: Record<string, string> = {};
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
    // the same digest as clip_digests() in assets/family/blender/lib.py
    const hash = createHash("sha256");
    const rows = anim.channels
      .map((ch) => {
        const sampler = anim.samplers[ch.sampler]!;
        return { id: [nodes[ch.target.node]!.name, ch.target.path, sampler.interpolation ?? "LINEAR"], sampler };
      })
      .sort((a, b) => (a.id.join("\0") < b.id.join("\0") ? -1 : 1));
    for (const row of rows) {
      hash.update(Buffer.from(`${row.id.join("\0")}\0`, "utf8"));
      hash.update(bytesOf(row.sampler.input));
      hash.update(bytesOf(row.sampler.output));
    }
    digests[anim.name] = hash.digest("hex");
    return { name: anim.name, tracks };
  });

  // mesh: bounding box, which joints carry vertices, and whether skinning is rigid
  const joints = json.skins?.[0]?.joints ?? [];
  const weighted = new Set<string>();
  let rigid = true;
  let minY = Infinity;
  let maxY = -Infinity;
  const primitives: { material: string; attributes: string[]; uv: Float32Array | null }[] = [];
  for (const mesh of json.meshes ?? []) {
    for (const prim of mesh.primitives) {
      const position = json.accessors[prim.attributes.POSITION!]!;
      minY = Math.min(minY, position.min![1]!);
      maxY = Math.max(maxY, position.max![1]!);
      primitives.push({
        material: json.materials?.[prim.material ?? -1]?.name ?? "",
        attributes: Object.keys(prim.attributes).sort(),
        uv: prim.attributes.TEXCOORD_0 !== undefined ? floats(prim.attributes.TEXCOORD_0) : null,
      });
      if (prim.attributes.JOINTS_0 === undefined || prim.attributes.WEIGHTS_0 === undefined) continue;
      const ja = json.accessors[prim.attributes.JOINTS_0]!;
      const wa = json.accessors[prim.attributes.WEIGHTS_0]!;
      const jraw = bytesOf(prim.attributes.JOINTS_0);
      const wraw = bytesOf(prim.attributes.WEIGHTS_0);
      for (let v = 0; v < ja.count; v++) {
        let top = 0;
        for (let k = 0; k < 4; k++) {
          const joint = ja.componentType === 5121 ? jraw.readUInt8(v * 4 + k) : jraw.readUInt16LE((v * 4 + k) * 2);
          const weight = wa.componentType === 5126 ? wraw.readFloatLE((v * 4 + k) * 4) : wraw.readUInt8(v * 4 + k) / 255;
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
  for (const index of samplerAccessors) animationBytes += bytesOf(index).length;

  return {
    json,
    digests,
    primitives,
    rig: {
      nodes,
      clips,
      byteLength: file.length,
      animationBytes,
      extensionsRequired: json.extensionsRequired ?? [],
      cameras: json.cameras?.length ?? 0,
      lights: json.extensions?.KHR_lights_punctual?.lights?.length ?? 0,
      weightedJoints: [...weighted].sort(),
      rigid,
      minY,
      maxY,
    },
  };
}
