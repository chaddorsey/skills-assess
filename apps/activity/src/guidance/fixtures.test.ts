// Plan 033, units G3 and G4: the committed fixtures under fixtures/guidance/ are exactly what fixtures.testkit.ts
// builds (HAZBOT_WRITE_FIXTURES=1 rewrites them), are synthetic, and keep the expected decisions out of the inputs.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GUIDANCE_CATALOG } from "./catalog";
import { buildFixtures, fixtureJson } from "./fixtures.testkit";

const DIR = new URL("../../../../fixtures/guidance/", import.meta.url);
const WRITE = process.env.HAZBOT_WRITE_FIXTURES === "1";
const built = buildFixtures();

describe("fixtures/guidance", () => {
  it.each(built.map(([f, x]) => [f.id, f, x] as const))("%s: the committed files are what the builders make", (id, fixture, expected) => {
    const file = new URL(`${id}.json`, DIR);
    const want = new URL(`${id}.expected.json`, DIR);
    if (WRITE) {
      mkdirSync(DIR, { recursive: true });
      writeFileSync(file, fixtureJson(fixture));
      writeFileSync(want, fixtureJson(expected));
    }
    expect(existsSync(file), `${id}.json`).toBe(true);
    expect(readFileSync(file, "utf8")).toBe(fixtureJson(fixture));
    expect(readFileSync(want, "utf8")).toBe(fixtureJson(expected));
  });

  it("two builds give identical bytes", () => {
    expect(fixtureJson(buildFixtures())).toBe(fixtureJson(built));
  });

  it("the inputs never carry the expected decisions, and every fixture says it is synthetic", () => {
    for (const [f, x] of built) {
      const text = fixtureJson(f);
      expect(f.synthetic).toBe(true);
      for (const code of [...x.steps.map((s) => s.code), x.localAtFirstStep ?? "pick:never"]) expect(text, `${f.id} holds ${code}`).not.toContain(code);
      expect(x.steps.map((s) => s.label)).toEqual(f.steps.map((s) => s.label));
      // Every step's cutoff is inside the record, and steps never go back in time.
      for (const s of f.steps) expect(f.entries.some((e) => e.seq === s.throughSeq)).toBe(true);
      expect([...f.steps].map((s) => s.throughSeq)).toEqual([...f.steps].map((s) => s.throughSeq).sort((a, b) => a - b));
    }
  });

  it("every case the catalog's bindings name has a fixture expecting that code", () => {
    const last = new Map(built.map(([f, x]) => [f.id, x.steps.at(-1)!.code]));
    for (const b of GUIDANCE_CATALOG.bindings.bindings) for (const c of b.cases) expect(last.get(c.id), `${b.id} ${c.id}`).toBe(c.expect);
  });
});
