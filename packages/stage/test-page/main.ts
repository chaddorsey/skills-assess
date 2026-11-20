// Mounts the stage with the placeholder character and exposes a debug handle
// on `window.__stageTest` for e2e/stage.spec.ts.
import * as THREE from "three";
import { Character, SpeechBubble, Stage } from "../src/index";
import type { DegradedReason } from "../src/index";

const clicks = document.getElementById("clicks")!;
document.getElementById("under")!.addEventListener("click", () => {
  clicks.textContent = String(Number(clicks.textContent) + 1);
});

const degradedEvents: { degraded: boolean; reason: DegradedReason | null }[] = [];
const stage = new Stage({ onDegraded: (degraded, reason) => degradedEvents.push({ degraded, reason }) });
stage.start();

const ASSETS = { url: "/placeholder.glb", clipsUrl: "/placeholder-clips.json" };

// Project an object's world origin through the camera to viewport pixels —
// independently of Stage.screenFromWorld, so tests can check that mapping.
function project(obj: THREE.Object3D): { x: number; y: number } {
  obj.updateWorldMatrix(true, false);
  const v = new THREE.Vector3().setFromMatrixPosition(obj.matrixWorld).project(stage.camera);
  const r = stage.canvas.getBoundingClientRect();
  return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
}

const ready = (async () => {
  const character = await Character.load(stage, { ...ASSETS, pixelHeight: 160, home: { x: 120, y: 700 } });
  const speech = new SpeechBubble({
    anchor: () => character.headPoint(),
    onSpeak: () => void character.play("speak"),
  });
  stage.add(speech);
  return { character, speech };
})();

Object.assign(window, {
  __stageTest: { stage, Character, Stage, ASSETS, degradedEvents, ready, project },
});
