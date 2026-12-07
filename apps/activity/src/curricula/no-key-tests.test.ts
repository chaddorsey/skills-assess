// Plan 019, unit A2 (widened by A4, which added the two statement mounts, by A6, flood-facts.ts, and by A7, every file
// under features/ but inspector/): a feature reads the curriculum's and the simulation's members and tests no
// simulation's key. None of the files below may contain the string "wildfire-model" or "flooding-model" (quoted).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";

// A7: every non-test .ts file under features/, in every folder but inspector/ (the exception plan 019 A7 names).
const featureFiles = (dir: string): string[] =>
  readdirSync(new URL(`../${dir}/`, import.meta.url)).flatMap((f) => {
    const rel = `${dir}/${f}`;
    if (statSync(new URL(`../${rel}`, import.meta.url)).isDirectory()) return rel === "features/inspector" ? [] : featureFiles(rel);
    return f.endsWith(".ts") && !/\.(test|testkit)\.ts$/.test(f) ? [rel] : [];
  });
const FILES = featureFiles("features");
const KEY_STRINGS = ['"wildfire-model"', '"flooding-model"'];

const offencesIn = (file: string, text: string): string[] => KEY_STRINGS.filter((k) => text.includes(k)).map((k) => `${file} contains ${k}`);
const offences = (file: string): string[] => offencesIn(file, readFileSync(new URL(`../${file}`, import.meta.url), "utf8"));

describe("no feature tests the simulation's key", () => {
  it("none of the retrofitted feature files contains a simulation key string", () => {
    expect(FILES).toEqual(expect.arrayContaining(["features/opening.ts", "features/glosses.ts", "features/resources.ts", "features/engine.ts", "features/flood-words.ts"]));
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
