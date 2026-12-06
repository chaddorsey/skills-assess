// Plan 019, unit A2 (widened by A7): a feature that reads the curriculum's members tests no simulation's key. None of
// the files below may contain the string "wildfire-model" or "flooding-model" (quoted).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const FILES = ["features/opening.ts", "features/affordance-tour.ts", "features/page-change.ts"];
const KEY_STRINGS = ['"wildfire-model"', '"flooding-model"'];

const offencesIn = (file: string, text: string): string[] => KEY_STRINGS.filter((k) => text.includes(k)).map((k) => `${file} contains ${k}`);
const offences = (file: string): string[] => offencesIn(file, readFileSync(new URL(`../${file}`, import.meta.url), "utf8"));

describe("no feature tests the simulation's key", () => {
  it("none of the retrofitted feature files contains a simulation key string", () => {
    expect(FILES.flatMap(offences)).toEqual([]);
  });

  it("the check bites", () => {
    expect(offencesIn("x.ts", 'if (ctx.sim.key !== "flooding-model") return null;')).toEqual(['x.ts contains "flooding-model"']);
  });
});
