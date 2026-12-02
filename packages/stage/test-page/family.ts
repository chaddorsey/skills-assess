// The family test page (plan Unit F2): Hazbot and one family character on one
// stage. `?character=<id>` picks `assets/family/<id>/` (default mannequin), so
// later units run the same checks on the chick, crocodile and rabbit
// (e2e/family.spec.ts). Exposes `window.__familyTest` for the e2e.
import * as THREE from "three";
import { Character, Stage } from "../src/index";
import { FamilyCharacter, VISOR_MATERIALS, posedVertices, rectOf } from "../src/family-character";
import type { SignOptions } from "../src/sign-prop";

const params = new URLSearchParams(location.search);
const id = params.get("character") ?? "mannequin";
if (!/^[a-z][a-z0-9-]*$/.test(id)) throw new Error(`bad character id "${id}"`);

const stage = new Stage();
stage.start();
const status = document.getElementById("status")!;

/** World point -> viewport pixels through the camera (independent of Stage.screenFromWorld). */
function project(v: THREE.Vector3): { x: number; y: number } {
  const p = v.clone().project(stage.camera);
  const r = stage.canvas.getBoundingClientRect();
  return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height };
}
function projectObject(o: THREE.Object3D): { x: number; y: number } {
  o.updateWorldMatrix(true, false);
  return project(new THREE.Vector3().setFromMatrixPosition(o.matrixWorld));
}
const rectOfWorld = (points: readonly THREE.Vector3[]) => rectOf(points.map(project));

/** Projected distance from the `root` bone's origin to the `head` bone's origin (Amendment F1-a). */
function skeletonHeight(c: Character): number {
  const a = projectObject(c.model.getObjectByName("root")!);
  const b = projectObject(c.model.getObjectByName("head")!);
  return Math.hypot(a.x - b.x, a.y - b.y);
}
/** Stop every clip so the skeleton is at rest. */
function restPose(c: Character): void {
  c.mixer.stopAllAction();
  if (c instanceof FamilyCharacter) c.stopSign();
  c.model.updateMatrixWorld(true);
}
const visorRect = (c: Character) => rectOfWorld(posedVertices(c.model, VISOR_MATERIALS));

/** A bar-chart pictogram. */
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
/** A question-mark pictogram for the card. */
function question(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = "#0d1b2a";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#7fe3ff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 ${h * 0.7}px system-ui, sans-serif`;
  ctx.fillText("?", w / 2, h / 2 + h * 0.04);
}

const ready = (async () => {
  const hazbot = await Character.load(stage, { url: "/assets/hazbot/hazbot.glb", clipsUrl: "/assets/hazbot/clips.json", pixelHeight: 160, home: { x: 300, y: 660 } });
  const character = await FamilyCharacter.load(stage, { base: `/assets/family/${id}/`, home: { x: 820, y: 660 } });
  character.sizeLike(hazbot);
  status.textContent = `${id} loaded: scale ${character.scale}, ${character.unitPixels.toFixed(3)} px per unit (Hazbot's)`;
  return { hazbot, character };
})();
ready.catch((e: unknown) => {
  status.textContent = `failed: ${String(e)}`;
});

const sign = (opts: SignOptions = {}) => ready.then(({ character }) => character.produceSign({ front: bars, back: "?", ...opts }));

document.querySelector(".controls")!.addEventListener("click", (e) => {
  const op = (e.target as HTMLElement).dataset.op;
  void ready.then(({ character }): unknown => {
    const s = character.sign;
    switch (op) {
      case "produce": return sign();
      case "produce3": return sign({ cols: 3 });
      case "thrust": return s?.thrust();
      case "swap": return s?.swapHands();
      case "flip": return s?.flip();
      case "rest": return s?.rest();
      case "raise": return s?.raise();
      case "stow": return s?.dispose();
      case "card": return character.showCard(question);
      case "nocard": return character.hideCard();
      case "reduced": return character.setReducedMotion(!character.reducedMotion);
    }
    return undefined;
  });
});

Object.assign(window, {
  __familyTest: { id, stage, ready, THREE, FamilyCharacter, project, projectObject, rectOfWorld, skeletonHeight, restPose, visorRect, bars, question },
});
