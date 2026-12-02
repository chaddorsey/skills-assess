// The browser reader (family-rig-bytes.ts) against F1's Node reader
// (family-glb.ts): the same rig, number for number, for every committed GLB.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { familyRigFromGlb } from "./family-rig-bytes";
import { readFamilyGlb } from "./family-glb";
import { checkFamilyRig, describeFamilyProblem, type FamilySidecar, type SkeletonBone } from "./family-contract";
import type { ClipManifestEntry } from "./rig-contract";

const repo = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const file = (...p: string[]) => join(repo, ...p);
const plain = (rig: ReturnType<typeof familyRigFromGlb>) =>
  JSON.parse(JSON.stringify(rig, (_k, v: unknown) => (v instanceof Float32Array ? Array.from(v) : v))) as unknown;

describe("familyRigFromGlb (browser reader)", () => {
  it.each([
    ["assets/family/mannequin/mannequin.glb"],
    ["assets/hazbot/hazbot.glb"],
    ["packages/stage/public/placeholder.glb"],
  ])("reads %s exactly as readFamilyGlb does", (path) => {
    const bytes = readFileSync(file(path));
    const fromBytes = familyRigFromGlb(new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength));
    expect(plain(fromBytes)).toEqual(plain(readFamilyGlb(file(path)).rig));
  });

  it("takes an ArrayBuffer as fetch returns it", () => {
    const bytes = readFileSync(file("assets/family/mannequin/mannequin.glb"));
    const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    expect(familyRigFromGlb(ab).byteLength).toBe(bytes.byteLength);
  });

  it("gives a rig the family contract passes for the mannequin", () => {
    const bytes = readFileSync(file("assets/family/mannequin/mannequin.glb"));
    const skeleton = (JSON.parse(readFileSync(file("assets/family/skeleton.json"), "utf8")) as { bones: SkeletonBone[] }).bones;
    const manifest = JSON.parse(readFileSync(file("assets/family/mannequin/clips.json"), "utf8")) as ClipManifestEntry[];
    const sidecar = JSON.parse(readFileSync(file("assets/family/mannequin/manifest.json"), "utf8")) as FamilySidecar;
    const problems = checkFamilyRig({ rig: familyRigFromGlb(bytes), skeleton, manifest, sidecar });
    expect(problems.map(describeFamilyProblem)).toEqual([]);
  });

  it("rejects bytes that are not a GLB", () => {
    expect(() => familyRigFromGlb(new Uint8Array(32))).toThrow("not a GLB");
  });
});
