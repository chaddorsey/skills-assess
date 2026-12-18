// The clip viewer / turntable page (plan Unit FR-B5): any character, any clip,
// any angle, at the stage size students see. Plays the clips straight on the
// character's AnimationMixer (no conductor, no fades) so playback, speed,
// scrub and single-frame stepping are exact. `?character=<id>` picks the
// character (hazbot, mannequin, chick, crocodile, rabbit, owl); `?compare=<id>`
// opens a second slot. Exposes `window.__viewer` for e2e/viewer.spec.ts.
import * as THREE from "three";
import { Character, Stage } from "../src/index";
import { FamilyCharacter } from "../src/family-character";

const IDS = ["hazbot", "mannequin", "chick", "crocodile", "rabbit", "owl"] as const;
const SPEEDS = [0.25, 0.5, 1, 2];
const FPS = 24; // the clips are authored at 24 fps
const GROUND_Y = 700;
const HAZBOT_PX = 160; // the line-up's Hazbot height
const HAZBOT_MODEL_HEIGHT = 2.008; // Character.modelHeight of Hazbot (family-character.ts DEFAULT_UNIT_PIXELS note)
const CLOSE_UP = 2.5;
const CENTER_X = 810;
const AUTO_DEG_PER_S = 20;

const params = new URLSearchParams(location.search);
const idParam = (key: string, fallback: string | null): string | null => {
  const v = params.get(key) ?? fallback;
  if (v !== null && !/^[a-z][a-z0-9-]*$/.test(v)) throw new Error(`bad character id "${v}"`);
  return v;
};

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const stage = new Stage();
stage.stop(); // the page runs its own frame loop

interface Slot {
  id: string;
  c: Character;
  /** Clip names in clips.json order. */
  clips: string[];
  /** Per-clip tag: shared / replaced / own (family characters), "" for Hazbot. */
  tags: Record<string, "shared" | "replaced" | "own" | "">;
  action: THREE.AnimationAction | null;
}

const state = {
  slots: [] as Slot[],
  clip: null as string | null,
  playing: true,
  loop: true,
  speed: 1,
  yaw: 0,
  auto: false,
  close: false,
  sign: false,
  card: false,
  ready: false,
  character: "",
};

// ---------------------------------------------------------------- pictograms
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
function question(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = "#0d1b2a";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#7fe3ff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 ${h * 0.7}px system-ui, sans-serif`;
  ctx.fillText("?", w / 2, h / 2 + h * 0.04);
}

// ---------------------------------------------------------------- loading
async function loadSlot(id: string): Promise<Slot> {
  let c: Character;
  let clips: string[];
  const tags: Slot["tags"] = {};
  if (id === "hazbot") {
    c = await Character.load(stage, { url: "/assets/hazbot/hazbot.glb", clipsUrl: "/assets/hazbot/clips.json", pixelHeight: HAZBOT_PX, home: { x: CENTER_X, y: GROUND_Y } });
    clips = Object.keys(c.meta);
    for (const n of clips) tags[n] = "";
  } else {
    const f = await FamilyCharacter.load(stage, { base: `/assets/family/${id}/`, home: { x: CENTER_X, y: GROUND_Y } });
    c = f;
    clips = Object.keys(f.meta);
    const m = f.manifest as unknown as { own_clips?: string[]; replaces_shared?: string[] };
    for (const n of clips) tags[n] = m.own_clips?.includes(n) ? "own" : m.replaces_shared?.includes(n) ? "replaced" : "shared";
  }
  c.setReducedMotion(true); // no ambient bob: the pose is the clip's alone
  return { id, c, clips, tags, action: null };
}

function disposeSlots(): void {
  for (const s of state.slots) s.c.dispose();
  state.slots = [];
}

// ---------------------------------------------------------------- layout
function layout(): void {
  const k = state.close ? CLOSE_UP : 1;
  const two = state.slots.length > 1;
  const xs = two ? [CENTER_X - 190 * Math.min(k, 1.6), CENTER_X + 190 * Math.min(k, 1.6)] : [CENTER_X];
  state.slots.forEach((s, i) => {
    if (s.c instanceof FamilyCharacter) s.c.setUnitPixels((HAZBOT_PX / HAZBOT_MODEL_HEIGHT) * k);
    else s.c.setPixelHeight(HAZBOT_PX * k);
    s.c.setHome(xs[i]!, GROUND_Y);
    s.c.setPosition(xs[i]!, GROUND_Y);
    s.c.model.rotation.y = THREE.MathUtils.degToRad(state.yaw);
  });
}

// ---------------------------------------------------------------- playback
const primary = (): Slot | undefined => state.slots[0];
const duration = (s: Slot): number => s.action?.getClip().duration ?? 0;

function playClip(name: string): void {
  if (!state.slots.some((s) => s.clips.includes(name))) return;
  state.clip = name;
  for (const s of state.slots) {
    s.c.mixer.stopAllAction();
    s.action = null;
    if (s.c instanceof FamilyCharacter) s.c.stopSign();
    const a = s.c.actions[name];
    if (!a) continue;
    a.reset();
    a.setLoop(state.loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    a.clampWhenFinished = true;
    a.play();
    s.action = a;
    s.c.mixer.update(0);
  }
  state.playing = true;
  syncUi();
}

/** Put every slot at `t` seconds (clamped to its clip) and pause. */
function seek(t: number): void {
  state.playing = false;
  for (const s of state.slots) setTime(s, t);
  stage.tick(0);
  stage.render();
  syncUi();
}

function setTime(s: Slot, t: number): void {
  const a = s.action;
  if (!a) return;
  a.paused = false;
  a.enabled = true;
  a.time = Math.min(Math.max(t, 0), a.getClip().duration);
  s.c.mixer.update(0);
}

function setYaw(deg: number): void {
  state.yaw = deg;
  for (const s of state.slots) s.c.model.rotation.y = THREE.MathUtils.degToRad(deg);
  syncUi();
}

function applyLoop(): void {
  for (const s of state.slots) {
    if (!s.action) continue;
    const t = s.action.time;
    s.action.setLoop(state.loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    s.action.paused = false;
    s.action.enabled = true;
    s.action.time = t;
  }
}

function stepFrames(n: number): void {
  const p = primary();
  if (!p?.action) return;
  const d = duration(p);
  let t = Math.round(p.action.time * FPS) / FPS + n / FPS;
  t = state.loop && d > 0 ? ((t % d) + d) % d : Math.min(Math.max(t, 0), d);
  seek(t);
}

// ---------------------------------------------------------------- props
function setSign(on: boolean): void {
  state.sign = on;
  for (const s of state.slots) {
    if (!(s.c instanceof FamilyCharacter)) continue;
    if (on) {
      // Bring the sign out, then drop the produce overlay so the mixer's clip is what is seen with the prop in hand.
      const f = s.c;
      void f.produceSign({ front: bars, back: "?" }).done.then(() => f.stopSign());
    } else {
      s.c.stopSign();
      s.c.sign?.dispose();
    }
  }
}
function setCard(on: boolean): void {
  state.card = on;
  for (const s of state.slots) {
    if (!(s.c instanceof FamilyCharacter)) continue;
    if (on) s.c.showCard(question);
    else s.c.hideCard();
  }
}

// ---------------------------------------------------------------- UI
let scrubbing = false;
function syncUi(): void {
  const p = primary();
  $("playpause").textContent = state.playing ? "pause" : "play";
  $("loop").classList.toggle("on", state.loop);
  $("yaw").setAttribute("value", String(state.yaw));
  ($("yaw") as HTMLInputElement).value = String(state.yaw);
  $("yawlabel").textContent = `yaw ${Math.round(state.yaw)}`;
  $("zoom-stage").classList.toggle("on", !state.close);
  $("zoom-close").classList.toggle("on", state.close);
  document.querySelectorAll<HTMLElement>("#speeds button").forEach((b) => b.classList.toggle("on", Number(b.dataset.speed) === state.speed));
  document.querySelectorAll<HTMLElement>("#clips button").forEach((b) => b.classList.toggle("on", b.dataset.clip === state.clip));
  const family = state.slots.some((s) => s.c instanceof FamilyCharacter);
  ($("sign") as HTMLInputElement).disabled = !family;
  ($("card") as HTMLInputElement).disabled = !family;
  if (p?.action) {
    const d = duration(p);
    const scrub = $("scrub") as HTMLInputElement;
    scrub.max = String(d);
    if (!scrubbing) scrub.value = String(p.action.time);
    const frame = Math.round(p.action.time * FPS);
    $("time").textContent = `${p.action.time.toFixed(3)} s / ${d.toFixed(3)} s (frame ${frame} / ${Math.round(d * FPS)})`;
  }
}

function buildClipList(): void {
  const list = $("clips");
  list.textContent = "";
  const p = primary();
  if (!p) return;
  $("clipcount").textContent = `(${p.clips.length})`;
  for (const name of p.clips) {
    const b = document.createElement("button");
    b.dataset.clip = name;
    const tag = p.tags[name] ?? "";
    b.className = tag;
    b.innerHTML = `<span></span><span class="tag">${tag}</span>`;
    b.firstElementChild!.textContent = name;
    list.appendChild(b);
  }
}

// ---------------------------------------------------------------- wiring
async function load(id: string, compareId: string | null): Promise<void> {
  state.ready = false;
  $("status").textContent = `loading ${id}...`;
  disposeSlots();
  const slots = [await loadSlot(id)];
  if (compareId) slots.push(await loadSlot(compareId));
  state.slots = slots;
  state.character = id;
  layout();
  buildClipList();
  setSign(false);
  state.sign = false;
  state.card = false;
  ($("sign") as HTMLInputElement).checked = false;
  ($("card") as HTMLInputElement).checked = false;
  playClip(slots[0]!.clips.includes("idle") ? "idle" : slots[0]!.clips[0]!);
  $("status").textContent = `${id}${compareId ? ` vs ${compareId}` : ""}: ${slots[0]!.clips.length} clips`;
  state.ready = true;
}

const initialId = idParam("character", "mannequin")!;
const selA = $<HTMLSelectElement>("character");
const selB = $<HTMLSelectElement>("character2");
for (const id of IDS) {
  selA.add(new Option(id, id));
  selB.add(new Option(id, id));
}
const initialCompare = idParam("compare", null);
selA.value = initialId;
selB.value = initialCompare ?? IDS.find((i) => i !== initialId)!;
($("compare") as HTMLInputElement).checked = initialCompare !== null;

const reload = (): void => {
  const cmp = ($("compare") as HTMLInputElement).checked ? selB.value : null;
  const u = new URL(location.href);
  u.searchParams.set("character", selA.value);
  if (cmp) u.searchParams.set("compare", cmp);
  else u.searchParams.delete("compare");
  history.replaceState(null, "", u);
  const clip = state.clip;
  void load(selA.value, cmp).then(() => {
    if (clip && state.slots.some((s) => s.clips.includes(clip))) playClip(clip);
    setYaw(state.yaw);
  });
};
selA.addEventListener("change", reload);
selB.addEventListener("change", reload);
$("compare").addEventListener("change", reload);

for (const sp of SPEEDS) {
  const b = document.createElement("button");
  b.dataset.speed = String(sp);
  b.textContent = `${sp}x`;
  b.addEventListener("click", () => {
    state.speed = sp;
    syncUi();
  });
  $("speeds").appendChild(b);
}
$("clips").addEventListener("click", (e) => {
  const name = (e.target as HTMLElement).closest<HTMLElement>("button")?.dataset.clip;
  if (name) playClip(name);
});
$("playpause").addEventListener("click", () => {
  const p = primary();
  if (!state.playing && p?.action && !state.loop && p.action.time >= duration(p) - 1e-6) for (const s of state.slots) setTime(s, 0);
  state.playing = !state.playing;
  syncUi();
});
$("loop").addEventListener("click", () => {
  state.loop = !state.loop;
  applyLoop();
  syncUi();
});
$("stepback").addEventListener("click", () => stepFrames(-1));
$("stepfwd").addEventListener("click", () => stepFrames(1));
const scrub = $<HTMLInputElement>("scrub");
scrub.addEventListener("pointerdown", () => (scrubbing = true));
scrub.addEventListener("pointerup", () => (scrubbing = false));
scrub.addEventListener("input", () => seek(Number(scrub.value)));
$("yaw").addEventListener("input", () => setYaw(Number(($("yaw") as HTMLInputElement).value)));
document.querySelectorAll<HTMLElement>("[data-yaw]").forEach((b) => b.addEventListener("click", () => setYaw(Number(b.dataset.yaw))));
$("auto").addEventListener("change", () => (state.auto = ($("auto") as HTMLInputElement).checked));
const zoom = (close: boolean) => () => {
  state.close = close;
  layout();
  syncUi();
};
$("zoom-stage").addEventListener("click", zoom(false));
$("zoom-close").addEventListener("click", zoom(true));
$("sign").addEventListener("change", () => setSign(($("sign") as HTMLInputElement).checked));
$("card").addEventListener("change", () => setCard(($("card") as HTMLInputElement).checked));

// ---------------------------------------------------------------- frame loop
let last: number | null = null;
function frame(ms: number): void {
  const real = last === null ? 0 : Math.min((ms - last) / 1000, 0.1);
  last = ms;
  if (state.ready) {
    if (state.auto) {
      let y = state.yaw + AUTO_DEG_PER_S * real;
      if (y > 180) y -= 360;
      setYaw(y);
    }
    for (const s of state.slots) s.c.mixer.timeScale = state.speed;
    stage.tick(state.playing ? real : 0);
    stage.render();
    syncUi();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

load(initialId, initialCompare).catch((e: unknown) => {
  $("status").textContent = `failed: ${String(e)}`;
});

// ---------------------------------------------------------------- test handle
const bone = (name: string): THREE.Object3D => {
  const o = primary()!.c.model.getObjectByName(name);
  if (!o) throw new Error(`no bone "${name}"`);
  o.updateWorldMatrix(true, false);
  return o;
};
Object.assign(window, {
  __viewer: {
    get ready() { return state.ready; },
    get character() { return state.character; },
    get clips() { return primary()?.clips ?? []; },
    get time() { return primary()?.action?.time ?? 0; },
    get yaw() { return state.yaw; },
    play: playClip,
    seek,
    setYaw,
    stage,
    /** A bone's world matrix elements (column-major, 16 numbers). */
    boneWorld: (name: string): number[] => bone(name).matrixWorld.toArray(),
    /** A bone's origin in viewport pixels. */
    project: (name: string): { x: number; y: number } => {
      const p = new THREE.Vector3().setFromMatrixPosition(bone(name).matrixWorld).project(stage.camera);
      const r = stage.canvas.getBoundingClientRect();
      return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height };
    },
  },
});
