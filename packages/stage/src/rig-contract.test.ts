import { describe, expect, it } from "vitest";
import { readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { NodeIO, type Document } from "@gltf-transform/core";
import {
  MAX_GLB_BYTES,
  REQUIRED_CLIPS,
  REQUIRED_NODES,
  checkRig,
  describeProblem,
  type ClipManifestEntry,
  type RigDescription,
} from "./rig-contract";

const GLB = fileURLToPath(new URL("../public/placeholder.glb", import.meta.url));
const CLIPS = fileURLToPath(new URL("../public/placeholder-clips.json", import.meta.url));

// Build a RigDescription from a glTF document read in Node.
function describe_(doc: Document, byteLength?: number): RigDescription {
  const root = doc.getRoot();
  return {
    nodes: root.listNodes().map((n) => n.getName()),
    clips: root.listAnimations().map((a) => ({
      name: a.getName(),
      trackNodes: a.listChannels().map((c) => c.getTargetNode()?.getName() ?? ""),
    })),
    ...(byteLength === undefined ? {} : { byteLength }),
  };
}

const goodRig = (): RigDescription => ({
  nodes: [...REQUIRED_NODES, "body"],
  clips: [
    ...REQUIRED_CLIPS.map((name) => ({ name, trackNodes: ["body", "head"] })),
    { name: "blink", trackNodes: ["eye_L", "eye_R"] },
  ],
});

describe("rig contract", () => {
  it("accepts a conforming rig", () => {
    expect(checkRig(goodRig())).toEqual([]);
  });

  it("rejects a rig missing a required clip, naming the clip", () => {
    const rig = goodRig();
    const missing = { ...rig, clips: rig.clips.filter((c) => c.name !== "react-concern") };
    const problems = checkRig(missing);
    expect(problems).toEqual([{ kind: "missing-clip", clip: "react-concern" }]);
    expect(problems.map(describeProblem).join("; ")).toContain('"react-concern"');
  });

  it("rejects a body clip that keys an eye bone", () => {
    const rig = goodRig();
    const bad = {
      ...rig,
      clips: rig.clips.map((c) => (c.name === "speak" ? { ...c, trackNodes: ["head", "eye_L"] } : c)),
    };
    expect(checkRig(bad)).toEqual([{ kind: "eye-track-in-body-clip", clip: "speak", node: "eye_L" }]);
  });

  it("the placeholder GLB on disk passes", async () => {
    const bytes = readFileSync(GLB);
    expect(bytes.byteLength).toBe(statSync(GLB).size);
    expect(bytes.byteLength).toBeLessThan(MAX_GLB_BYTES);
    const doc = await new NodeIO().readBinary(new Uint8Array(bytes));
    const rig = describe_(doc, bytes.byteLength);
    expect(checkRig(rig).map(describeProblem)).toEqual([]);
    // and it really has all ten clips plus the eye clip
    for (const c of REQUIRED_CLIPS) expect(rig.clips.map((x) => x.name)).toContain(c);
    expect(rig.clips.find((c) => c.name === "blink")?.trackNodes.every((n) => /^eye/.test(n))).toBe(true);
  });

  it("the placeholder's clip manifest lists every clip in the GLB", async () => {
    const manifest = JSON.parse(readFileSync(CLIPS, "utf8")) as ClipManifestEntry[];
    const doc = await new NodeIO().readBinary(new Uint8Array(readFileSync(GLB)));
    const names = doc.getRoot().listAnimations().map((a) => a.getName()).sort();
    expect(manifest.map((m) => m.name).sort()).toEqual(names);
    expect(manifest.find((m) => m.name === "idle")?.loop).toBe(true);
    expect(manifest.find((m) => m.name === "travel")?.loop).toBe(true);
  });
});
