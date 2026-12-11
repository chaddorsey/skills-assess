// Plan 029, unit DU1 (docs/plans/2026-12-10-029-feat-demo-users-and-shared-records-plan.md, DU-D1): a user id.
//
// Three different words from the fixed list (users/id-words.ts) and two digits, joined by hyphens:
// `quiet-otter-lamp-42`. The words and the digits are drawn with the browser's crypto randomness (rejection sampling,
// so every word is equally likely). The digits run 10..99, so an id never has a leading zero to drop when said aloud.
// 344 * 343 * 342 * 90 is about 3.6 * 10^9 ids: unguessable enough for a demonstration, NOT a secret (DU-D11).
//
// An id carries nothing about a person: no name, no email, no time. Ids are validated by SHAPE only (isUserId), so an
// id made from another list (a later list, or DU2's server) is still accepted.
import { USER_ID_WORDS } from "./id-words";

export type UserId = string;

// Shape only: three runs of 2..12 lower-case letters and two digits, joined by hyphens.
export const USER_ID_SHAPE = /^[a-z]{2,12}-[a-z]{2,12}-[a-z]{2,12}-[0-9]{2}$/;

export const isUserId = (s: unknown): s is UserId => typeof s === "string" && USER_ID_SHAPE.test(s);

// The id as typed or pasted: trimmed and lower-cased; null when it is not the shape of an id.
export function parseUserId(input: string | null | undefined): UserId | null {
  if (typeof input !== "string") return null;
  const s = input.trim().toLowerCase();
  return isUserId(s) ? s : null;
}

// A source of uniform 32-bit unsigned integers (crypto.getRandomValues in the browser; a fixed sequence in tests).
export type RandomU32 = () => number;

export const cryptoRandom: RandomU32 = () => {
  const a = new Uint32Array(1);
  globalThis.crypto.getRandomValues(a);
  return a[0]!;
};

// A uniform integer in [0, n), without modulo bias.
export function uniformBelow(n: number, random: RandomU32): number {
  if (!Number.isInteger(n) || n <= 0 || n > 2 ** 32) throw new Error(`uniformBelow: bad bound ${n}`);
  const limit = 2 ** 32 - (2 ** 32 % n);
  for (;;) {
    const x = random() >>> 0;
    if (x < limit) return x % n;
  }
}

export function makeUserId(random: RandomU32 = cryptoRandom, words: readonly string[] = USER_ID_WORDS): UserId {
  const picked: string[] = [];
  while (picked.length < 3) {
    const w = words[uniformBelow(words.length, random)]!;
    if (!picked.includes(w)) picked.push(w);
  }
  const digits = 10 + uniformBelow(90, random);
  return `${picked.join("-")}-${digits}`;
}
