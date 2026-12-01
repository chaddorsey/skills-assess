// The family line-up page (plan Unit F6), 1280 x 800: Hazbot at the left; the
// chick, crocodile and rabbit in three fixed slots at the right, at their
// manifest scales, on one ground line. No conductor: fixed slots and a fixed
// timeline (frame counts at 60 Hz), then a settled frame. Exposes
// `window.__lineup` for e2e/lineup.spec.ts.
import * as THREE from "three";
import { Character, Stage } from "../src/index";
import { FamilyCharacter, VISOR_MATERIALS, posedVertices, rectOf } from "../src/family-character";

export const GROUND_Y = 660; // viewport px; every character's foot point is placed here
const SLOTS = { hazbot: 170, chick: 560, crocodile: 860, rabbit: 1120 } as const;
// Boards stay on the outer side of each character: the chick (left slot) holds
// with its right hand (the viewer's left), the rabbit (right slot) with its left
// (the viewer's right), the crocodile (middle) with its right (the viewer's left,
// over the open ground between it and the chick).
const HANDS = { chick: "R", crocodile: "R", rabbit: "L" } as const;
type Animal = keyof typeof HANDS;
const ANIMALS: Animal[] = ["chick", "crocodile", "rabbit"];

const stage = new Stage();
const status = document.getElementById("status")!;

function project(v: THREE.Vector3): { x: number; y: number } {
  const p = v.clone().project(stage.camera);
  const r = stage.canvas.getBoundingClientRect();
  return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height };
}
const rectOfWorld = (points: readonly THREE.Vector3[]) => rectOf(points.map(project));
const visorRect = (c: Character) => rectOfWorld(posedVertices(c.model, VISOR_MATERIALS));

/**
 * The lowest projected point (largest viewport y) of the feet: every skinned
 * vertex whose heaviest bone weight is `foot_L` or `foot_R`, posed. The same
 * measure for all four characters.
 */
function feetBottom(c: Character): number {
  c.model.updateMatrixWorld(true);
  let lowest = -Infinity;
  const v = new THREE.Vector3();
  c.model.traverse((o) => {
    const mesh = o as THREE.SkinnedMesh;
    if (!mesh.isSkinnedMesh) return;
    const idx = mesh.geometry.getAttribute("skinIndex");
    const wt = mesh.geometry.getAttribute("skinWeight");
    const pos = mesh.geometry.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      let top = 0;
      for (let k = 1; k < 4; k++) if (wt.getComponent(i, k) > wt.getComponent(i, top)) top = k;
      const name = mesh.skeleton.bones[idx.getComponent(i, top)]!.name;
      if (name !== "foot_L" && name !== "foot_R") continue;
      v.fromBufferAttribute(pos, i);
      mesh.applyBoneTransform(i, v);
      lowest = Math.max(lowest, project(v.applyMatrix4(mesh.matrixWorld)).y);
    }
  });
  return lowest;
}

// Three different pictograms (front faces of the boards).
function bars(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const pad = Math.min(w, h) * 0.18;
  ctx.fillStyle = "#1d2433";
  ctx.fillRect(pad, h - pad, w - 2 * pad, Math.max(3, h * 0.03));
  const heights = [0.35, 0.7, 0.5, 0.9];
  const bw = (w - 2 * pad) / (heights.length * 1.6);
  heights.forEach((k, i) => {
    ctx.fillStyle = ["#2f6fd5", "#e0533b", "#2f6fd5", "#e0533b"][i]!;
    const bh = (h - 2 * pad) * k;
    ctx.fillRect(pad + bw * 0.3 + i * bw * 1.6, h - pad - bh, bw, bh);
  });
}
function dots(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const pad = Math.min(w, h) * 0.18;
  ctx.strokeStyle = "#1d2433";
  ctx.lineWidth = Math.max(3, h * 0.03);
  ctx.beginPath();
  ctx.moveTo(pad, pad);
  ctx.lineTo(pad, h - pad);
  ctx.lineTo(w - pad, h - pad);
  ctx.stroke();
  const pts: [number, number][] = [[0.15, 0.2], [0.3, 0.35], [0.42, 0.3], [0.55, 0.55], [0.68, 0.62], [0.8, 0.85]];
  ctx.fillStyle = "#2f9e5b";
  for (const [x, y] of pts) {
    ctx.beginPath();
    ctx.arc(pad + x * (w - 2 * pad), h - pad - y * (h - 2 * pad), Math.min(w, h) * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }
}
function pie(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const r = Math.min(w, h) * 0.32;
  let a = -Math.PI / 2;
  [[0.5, "#e0a21b"], [0.3, "#8a4fd0"], [0.2, "#2fb6c9"]].forEach(([share, colour]) => {
    ctx.fillStyle = colour as string;
    ctx.beginPath();
    ctx.moveTo(w / 2, h / 2);
    ctx.arc(w / 2, h / 2, r, a, a + (share as number) * Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    a += (share as number) * Math.PI * 2;
  });
}
const PICTOGRAMS = { chick: bars, crocodile: dots, rabbit: pie } as const;

type Cast = { hazbot: Character; chick: FamilyCharacter; crocodile: FamilyCharacter; rabbit: FamilyCharacter };

const ready: Promise<Cast> = (async () => {
  const hazbot = await Character.load(stage, { url: "/assets/hazbot/hazbot.glb", clipsUrl: "/assets/hazbot/clips.json", pixelHeight: 160, home: { x: SLOTS.hazbot, y: GROUND_Y } });
  const cast: Partial<Cast> = { hazbot };
  for (const id of ANIMALS) {
    const c = await FamilyCharacter.load(stage, { base: `/assets/family/${id}/`, home: { x: SLOTS[id], y: GROUND_Y } });
    c.sizeLike(hazbot);
    cast[id] = c;
  }
  return cast as Cast;
})();
ready.then(
  () => (status.textContent = "loaded"),
  (e: unknown) => (status.textContent = `failed: ${String(e)}`),
);

// ---- the fixed timeline, in frames at 60 Hz
const T = { idle: 0, chick: 30, crocodile: 60, rabbit: 90, thrust: 420, settle: 720 } as const;
let frame = 0;
const done: Record<string, boolean> = {};
let settled = false;

function fire(cast: Cast, f: number): void {
  if (f === T.idle) {
    cast.hazbot.setBase("idle", 0);
    for (const id of ANIMALS) cast[id].setBase("eager-idle", 0);
  }
  for (const id of ANIMALS) {
    if (f === T[id]) {
      const { done: d } = cast[id].produceSign({ hand: HANDS[id], front: PICTOGRAMS[id], back: "?" });
      void d.then((ok) => (done[`${id}-sign`] = ok));
    }
  }
  if (f === T.thrust) void cast.chick.sign!.thrust().then((ok) => (done["chick-thrust"] = ok));
  if (f === T.settle) {
    // the ambient bob (Dot's, about 2 px) would move the feet; the settled frame is the bob-free one
    for (const c of [cast.hazbot, cast.chick, cast.crocodile, cast.rabbit]) c.setReducedMotion(true);
    settled = true;
  }
}

/** Advance the fixed timeline by n frames of 1/60 s, firing events at their frames. Renders once at the end. */
async function advance(n: number): Promise<void> {
  const cast = await ready;
  for (let i = 0; i < n; i++) {
    fire(cast, frame);
    stage.tick(1 / 60);
    frame++;
  }
  stage.render();
}

// live viewing: one timeline frame per animation frame, from the moment all four are loaded.
// `?manual` runs no loop: the e2e advances the timeline itself, frame for frame.
let rafId: number | null = null;
if (!new URLSearchParams(location.search).has("manual")) {
  void ready.then(() => {
    rafId = requestAnimationFrame(function loop() {
      void advance(1);
      rafId = requestAnimationFrame(loop);
    });
  });
}
function stopLoop(): void {
  if (rafId !== null) cancelAnimationFrame(rafId);
  rafId = null;
}

Object.assign(window, {
  __lineup: {
    stage, ready, THREE, GROUND_Y, T, SLOTS, HANDS, ANIMALS,
    advance, stopLoop, project, rectOfWorld, visorRect, feetBottom,
    get frame() { return frame; },
    get settled() { return settled; },
    done,
  },
});
