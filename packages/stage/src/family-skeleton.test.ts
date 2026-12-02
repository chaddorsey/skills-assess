// Unit F0 (docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md):
// Hazbot rebuilt with four socket bones (tele_L/R, grip_L/R) is still Hazbot.
// assets/family/skeleton.json and assets/family/hazbot-clips-before.json were
// extracted from the UNMODIFIED hazbot.glb (sha1 b077c0c3…) by
// tools/extract-skeleton.mjs; assets/hazbot/renders-before/ was rendered from
// the unmodified build. If a check here fails, fix the build — never this test,
// the fixtures or the tolerance.
import { beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { NodeIO, type Document, type Node } from "@gltf-transform/core";
import { PNG } from "pngjs";

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, "..", "..", "..");
const glbPath = join(repo, "assets", "hazbot", "hazbot.glb");

interface SkeletonBone {
  readonly name: string;
  readonly parent: string | null;
  readonly matrix: number[];
  readonly world: number[];
}
interface ClipDuration {
  readonly name: string;
  readonly seconds: number;
}

const NEW_BONES = ["tele_L", "tele_R", "grip_L", "grip_R"] as const;
const MATRIX_TOLERANCE = 1e-5;
const PIXEL_TOLERANCE = 2;
const VIEWS = ["front", "side", "back"] as const;

const skeleton = JSON.parse(readFileSync(join(repo, "assets", "family", "skeleton.json"), "utf8")) as {
  bones: SkeletonBone[];
};
const clipsBefore = JSON.parse(
  readFileSync(join(repo, "assets", "family", "hazbot-clips-before.json"), "utf8"),
) as { clips: ClipDuration[] };

let doc: Document;
let byName: Map<string, Node>;

beforeAll(async () => {
  doc = await new NodeIO().read(glbPath);
  byName = new Map(doc.getRoot().listNodes().map((n) => [n.getName(), n]));
});

const maxAbsDiff = (a: ArrayLike<number>, b: ArrayLike<number>): number => {
  let m = 0;
  for (let i = 0; i < 16; i++) m = Math.max(m, Math.abs(a[i]! - b[i]!));
  return m;
};

describe("assets/family/skeleton.json", () => {
  it("holds Hazbot's 21 bones as built, without the F0 sockets", () => {
    expect(skeleton.bones).toHaveLength(21);
    for (const name of NEW_BONES) expect(skeleton.bones.map((b) => b.name)).not.toContain(name);
  });
});

describe("rebuilt hazbot.glb against the skeleton extracted before F0", () => {
  it.each(skeleton.bones.map((b) => [b.name, b] as const))("%s: same parent and rest matrix", (name, bone) => {
    const node = byName.get(name);
    expect(node, `node ${name}`).toBeDefined();
    // skeleton.json's parent is the parent JOINT; null means the parent is not a joint
    const skinJoints = new Set(doc.getRoot().listSkins()[0]!.listJoints());
    const parent = node!.getParentNode();
    const parentJoint = parent && skinJoints.has(parent) ? parent.getName() : null;
    expect(parentJoint).toBe(bone.parent);
    expect(maxAbsDiff(node!.getMatrix(), bone.matrix)).toBeLessThanOrEqual(MATRIX_TOLERANCE);
    expect(maxAbsDiff(node!.getWorldMatrix(), bone.world)).toBeLessThanOrEqual(MATRIX_TOLERANCE);
  });

  it("has nodes tele_L, tele_R, grip_L, grip_R, each a joint of the skin", () => {
    const joints = new Set(doc.getRoot().listSkins()[0]!.listJoints().map((n) => n.getName()));
    for (const name of NEW_BONES) {
      expect(byName.has(name), name).toBe(true);
      expect(joints.has(name), `${name} in skin`).toBe(true);
    }
  });

  it("puts tele_* under arm_lower_* and grip_* under hand_*", () => {
    for (const side of ["L", "R"]) {
      expect(byName.get(`tele_${side}`)!.getParentNode()?.getName()).toBe(`arm_lower_${side}`);
      expect(byName.get(`grip_${side}`)!.getParentNode()?.getName()).toBe(`hand_${side}`);
    }
  });

  it("weights no vertex to any of the four new bones", () => {
    const skin = doc.getRoot().listSkins()[0]!;
    const joints = skin.listJoints();
    const newIndex = new Set(
      NEW_BONES.map((name) => joints.findIndex((j) => j.getName() === name)).filter((i) => i >= 0),
    );
    expect(newIndex.size).toBe(4);
    let weighted = 0;
    for (const mesh of doc.getRoot().listMeshes()) {
      for (const prim of mesh.listPrimitives()) {
        for (let set = 0; ; set++) {
          const j = prim.getAttribute(`JOINTS_${set}`);
          const w = prim.getAttribute(`WEIGHTS_${set}`);
          if (!j || !w) break;
          const ja = j.getArray()!;
          const wa = w.getArray()!;
          for (let i = 0; i < ja.length; i++) if (newIndex.has(ja[i]!) && wa[i]! > 0) weighted++;
        }
      }
    }
    expect(weighted).toBe(0);
  });

  it("has all eleven clips with the durations recorded before F0", () => {
    const after = doc
      .getRoot()
      .listAnimations()
      .map((anim) => ({
        name: anim.getName(),
        seconds: Math.max(...anim.listSamplers().map((s) => s.getInput()!.getMax([0])[0]!)),
      }));
    expect(clipsBefore.clips).toHaveLength(11);
    expect(after.map((c) => c.name).sort()).toEqual(clipsBefore.clips.map((c) => c.name).sort());
    for (const before of clipsBefore.clips) {
      const now = after.find((c) => c.name === before.name)!;
      expect(Math.abs(now.seconds - before.seconds), before.name).toBeLessThanOrEqual(1e-6);
    }
  });

  it("keys none of the four new bones in any clip", () => {
    const keyed: string[] = [];
    for (const anim of doc.getRoot().listAnimations()) {
      for (const channel of anim.listChannels()) {
        const target = channel.getTargetNode()?.getName() ?? "";
        if ((NEW_BONES as readonly string[]).includes(target)) keyed.push(`${anim.getName()}:${target}`);
      }
    }
    expect(keyed).toEqual([]);
  });
});

describe("renders after F0 against assets/hazbot/renders-before", () => {
  it.each(VIEWS)("%s: every pixel within 2 in every channel", (view) => {
    const name = `hazbot-${view}.png`;
    const before = PNG.sync.read(readFileSync(join(repo, "assets", "hazbot", "renders-before", name)));
    const after = PNG.sync.read(readFileSync(join(repo, "assets", "hazbot", "renders", name)));
    expect([after.width, after.height]).toEqual([before.width, before.height]);
    let maxDiff = 0;
    let over = 0;
    for (let i = 0; i < before.data.length; i += 4) {
      let px = 0;
      for (let c = 0; c < 4; c++) px = Math.max(px, Math.abs(before.data[i + c]! - after.data[i + c]!));
      maxDiff = Math.max(maxDiff, px);
      if (px > PIXEL_TOLERANCE) over++;
    }
    expect({ view, over }).toEqual({ view, over: 0 });
    expect(maxDiff).toBeLessThanOrEqual(PIXEL_TOLERANCE);
  });
});
