// Plan 019, unit A2 (widened by A4, which adds the two statement mounts, and by A7): a feature that reads the curriculum's members tests no simulation's key. None of
// the files below may contain the string "wildfire-model" or "flooding-model" (quoted).
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const FILES = ["features/opening.ts", "features/affordance-tour.ts", "features/page-change.ts", "features/flood-statement.ts", "features/statement-mount.ts", "features/flood-facts.ts"];
const KEY_STRINGS = ['"wildfire-model"', '"flooding-model"'];

const offencesIn = (file: string, text: string): string[] => KEY_STRINGS.filter((k) => text.includes(k)).map((k) => `${file} contains ${k}`);
const offences = (file: string): string[] => offencesIn(file, readFileSync(new URL(`../${file}`, import.meta.url), "utf8"));

describe("no feature tests the simulation's key", () => {
  it("none of the retrofitted feature files contains a simulation key string", () => {
    expect(FILES.flatMap(offences)).toEqual([]);
  });

  // Plan 019, unit A3: the claims machinery's two-way ternaries on the key are gone (plan 019 A3's check, run here).
  it("no non-test file under claims/ tests sim === a simulation key", () => {
    const dir = new URL("../claims/", import.meta.url);
    const files = readdirSync(dir).filter((f) => f.endsWith(".ts") && !/\.(test|testkit)\.ts$/.test(f));
    const hits = files.flatMap((f) => (readFileSync(new URL(f, dir), "utf8").match(/sim === "(wildfire|flooding)-model"/g) ?? []).map((m) => `claims/${f}: ${m}`));
    expect(files.length).toBeGreaterThan(10);
    expect(hits).toEqual([]);
  });

  it("the check bites", () => {
    expect(offencesIn("x.ts", 'if (ctx.sim.key !== "flooding-model") return null;')).toEqual(['x.ts contains "flooding-model"']);
  });
});
