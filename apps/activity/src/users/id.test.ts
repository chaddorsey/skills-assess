// Plan 029, unit DU1 (DU-D1): the user id and its word list.
import { describe, expect, it } from "vitest";
import { USER_ID_WORDS } from "./id-words";
import { isUserId, makeUserId, parseUserId, uniformBelow, USER_ID_SHAPE } from "./id";

// A fixed sequence of 32-bit values, repeated.
const seq = (...xs: number[]) => {
  let i = 0;
  return () => xs[i++ % xs.length]!;
};

describe("the word list", () => {
  it("is 344 sorted, distinct, lower-case words of 3 to 8 letters", () => {
    expect(USER_ID_WORDS.length).toBe(344);
    expect([...USER_ID_WORDS].sort()).toEqual(USER_ID_WORDS);
    expect(new Set(USER_ID_WORDS).size).toBe(USER_ID_WORDS.length);
    for (const w of USER_ID_WORDS) expect(w).toMatch(/^[a-z]{3,8}$/);
  });

  it("has none of the words its header says were left out (names, homophones, rude or insulting words)", () => {
    const leftOut = [
      "robin", "rose", "lily", "daisy", "ivy", "holly", "hazel", "olive", "ruby", "amber", "jade", "pearl", "crystal", "coral",
      "willow", "aspen", "sage", "basil", "poppy", "river", "brook", "meadow", "forest", "storm", "sunny", "misty", "dusty",
      "sandy", "rusty", "ginger", "pepper", "honey", "indigo", "violet", "scarlet", "raven", "wren", "reed", "glen", "dale",
      "cliff", "fern", "bear", "hare", "deer", "whale", "pear", "berry", "pea", "rain", "sail", "bell", "lynx", "horse", "moose",
      "llama", "toucan", "cereal", "flour", "lead", "wind", "bow", "tear", "dove", "row", "gray", "grey", "cozy", "cosy",
      "woolly", "harbor", "harbour", "donut", "yogurt", "donkey", "turkey", "chicken", "weasel", "pig", "rat", "snake", "worm",
      "shrimp", "hippo", "beaver", "melon", "cherry", "banana", "slug", "dodo",
    ];
    expect(USER_ID_WORDS.filter((w) => leftOut.includes(w))).toEqual([]);
  });
});

describe("makeUserId", () => {
  it("is three different words and two digits 10..99, in the shape", () => {
    const id = makeUserId(seq(0, 1, 2, 0));
    expect(id).toBe(`${USER_ID_WORDS[0]}-${USER_ID_WORDS[1]}-${USER_ID_WORDS[2]}-10`);
    expect(isUserId(id)).toBe(true);
  });

  it("never repeats a word in one id", () => {
    const id = makeUserId(seq(5, 5, 5, 6, 6, 7, 89));
    expect(id).toBe(`${USER_ID_WORDS[5]}-${USER_ID_WORDS[6]}-${USER_ID_WORDS[7]}-99`);
  });

  it("with crypto randomness: 200 ids, all in the shape, all different", () => {
    const ids = Array.from({ length: 200 }, () => makeUserId());
    for (const id of ids) expect(id).toMatch(USER_ID_SHAPE);
    expect(new Set(ids).size).toBe(200);
  });

  it("uniformBelow rejects the biased top of the range", () => {
    // 2^32 % 3 = 1, so the one value 2^32 - 1 is rejected and the next value is used.
    expect(uniformBelow(3, seq(2 ** 32 - 1, 4))).toBe(1);
    expect(() => uniformBelow(0, seq(1))).toThrow();
  });
});

describe("validating an id (shape only)", () => {
  it("accepts any three words and two digits, trimmed and lower-cased", () => {
    expect(parseUserId("  Quiet-Otter-Lamp-42 ")).toBe("quiet-otter-lamp-42");
    expect(parseUserId("zz-yy-xx-00")).toBe("zz-yy-xx-00");
  });
  it("refuses anything else", () => {
    for (const bad of ["", "quiet-otter-42", "quiet-otter-lamp-4", "quiet-otter-lamp-421", "quiet otter lamp 42", "a.b-c-d-11", "q/o-l-m-12", "jane@x.org", null, undefined]) {
      expect(parseUserId(bad as string | null)).toBeNull();
    }
  });
});
