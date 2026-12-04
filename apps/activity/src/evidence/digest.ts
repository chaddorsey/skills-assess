import type { RunModelState } from "@hazbot/contracts";

// The digest of a run's model state (plan 005, K11), computed by our page:
// SHA-256 over the model state only — model time, the burn map including
// survivors, burned cells per zone, and wind — in one fixed byte encoding.
// It excludes everything a viewer cannot be expected to share (whether the
// graph is open, the vegetation key, the speed setting, the end reason, graph
// samples and annotations, unlocked questions): none of them is in
// `RunModelState`, whose reader (sim-host, `toModelState`) copies only these
// fields. A replay is exact when its digest at the item's last tick equals
// the item's. Nothing is rounded: every number is encoded as the 64-bit float
// the model holds.
//
// The encoding, little-endian throughout:
//   "hazbot-model-state/1" in ASCII
//   time                      float64
//   gridWidth, gridHeight     uint32, uint32
//   one byte per cell, row-major: FireState (0, 1, 2) + 4 if the cell survived
//   zones with burned cells   uint32 count, then per zone ascending: index uint32, cells float64
//   wind speed, direction     float64, float64
// A zone recorded with 0 burned cells and a zone not recorded are the same
// state (the model creates the entry at the zone's first burning cell).

const TAG = "hazbot-model-state/1";
const SURVIVED = 4;

// The bytes the digest is taken over. Throws on a state that cannot be one
// (a burn map not of the grid's size, a survivor outside it).
export function modelStateBytes(s: RunModelState): Uint8Array<ArrayBuffer> {
  const cells = s.gridWidth * s.gridHeight;
  if (s.fireState.length !== cells) throw new Error(`the burn map has ${s.fireState.length} cells, the grid ${cells}`);
  const zones = Object.entries(s.burnedCellsInZone)
    .map(([k, v]) => [Number(k), v] as const)
    .filter(([, v]) => v !== 0)
    .sort((a, b) => a[0] - b[0]);
  const size = TAG.length + 8 + 4 + 4 + cells + 4 + zones.length * 12 + 16;
  const bytes = new Uint8Array(size);
  const view = new DataView(bytes.buffer);
  let at = 0;
  for (let i = 0; i < TAG.length; i++) bytes[at++] = TAG.charCodeAt(i);
  view.setFloat64(at, s.time, true);
  at += 8;
  view.setUint32(at, s.gridWidth, true);
  view.setUint32(at + 4, s.gridHeight, true);
  at += 8;
  for (let i = 0; i < cells; i++) {
    const f = s.fireState[i]!;
    if (!(Number.isInteger(f) && f >= 0 && f < SURVIVED)) throw new Error(`cell ${i} has fire state ${f}`);
    bytes[at + i] = f;
  }
  for (const i of s.survivors) {
    if (!(Number.isInteger(i) && i >= 0 && i < cells)) throw new Error(`survivor ${i} is not a cell`);
    bytes[at + i] = (bytes[at + i] ?? 0) | SURVIVED;
  }
  at += cells;
  view.setUint32(at, zones.length, true);
  at += 4;
  for (const [zone, burned] of zones) {
    view.setUint32(at, zone, true);
    view.setFloat64(at + 4, burned, true);
    at += 12;
  }
  view.setFloat64(at, s.wind.speed, true);
  view.setFloat64(at + 8, s.wind.direction, true);
  return bytes;
}

const hex = (buf: ArrayBuffer): string => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

// The digest, as 64 lowercase hex digits.
export async function digestOf(s: RunModelState, subtle: SubtleCrypto = globalThis.crypto.subtle): Promise<string> {
  return hex(await subtle.digest("SHA-256", modelStateBytes(s)));
}

// ---- The browser engine (K11: each check is recorded with it) ----------------------

export interface BrowserEngine {
  // "chromium", "gecko", "webkit", or "unknown".
  readonly family: string;
  // The engine's major version, or 0 when unknown.
  readonly major: number;
}

// From a user-agent string: Chromium (Chrome, Edge, Opera: "Chrome/<n>"),
// Gecko ("Firefox/<n>"), WebKit (Safari: "Version/<n> … Safari"). Anything
// else is unknown, which never equals a known engine.
export function browserEngine(ua: string): BrowserEngine {
  const m = (re: RegExp): number => Number(re.exec(ua)?.[1] ?? 0);
  if (/Chrome\/\d+/.test(ua) || /Chromium\/\d+/.test(ua)) return { family: "chromium", major: m(/Chrom(?:e|ium)\/(\d+)/) };
  if (/Firefox\/\d+/.test(ua)) return { family: "gecko", major: m(/Firefox\/(\d+)/) };
  if (/AppleWebKit\//.test(ua) && /Safari\//.test(ua)) return { family: "webkit", major: m(/Version\/(\d+)/) };
  return { family: "unknown", major: 0 };
}

export const sameEngine = (a: BrowserEngine, b: BrowserEngine): boolean => a.family !== "unknown" && a.family === b.family && a.major === b.major;
