// @vitest-environment jsdom
// Plan 019, unit F2b (F2's amendment of 2026-12-07): the features that read a facts member on a page no engine poses
// decide by the facts member AND the curriculum's engine (curricula/parts.ts `engineFreeFacts`), never by the facts
// member's presence alone; flood-facts.ts checks flood's record-fold shape (`isFloodFoldFacts`) in place of A6's cast;
// wildfire's engine card reads wildfire's facts from the adapter, not by import.
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { SIMS } from "../sims/index";
import { floodFacts } from "../sims/flooding-model/facts/index";
import { labFacts } from "../sims/lab/facts/index";
import { wildfireFacts } from "../sims/wildfire-model/facts/index";
import { isFloodFoldFacts } from "../features/flood-facts";
import { ENGINE_POSES, engineFreeFacts } from "./parts";
import { statementCurriculum } from "../features/statement-mount";

describe("engineFreeFacts: the facts member the engine-free features read", () => {
  it("flood and the Lab: their facts member; wildfire: refused by its curriculum's engine; Connected Bio: no facts member", () => {
    expect(engineFreeFacts(SIMS["flooding-model"]!)).toEqual({ facts: floodFacts, missing: null, why: null });
    expect(engineFreeFacts(SIMS.lab!)).toEqual({ facts: labFacts, missing: null, why: null });
    expect(engineFreeFacts(SIMS["wildfire-model"]!)).toEqual({
      facts: null,
      missing: ENGINE_POSES,
      why: 'the simulation "wildfire-model" has a facts member, but the engine "causal" poses its curriculum\'s statements (the engine\'s own card, thinking box and chooser serve its pages)',
    });
    expect(engineFreeFacts(SIMS["connected-bio-spaces"]!)).toEqual({ facts: null, missing: "facts", why: 'the simulation "connected-bio-spaces" has no facts member' });
    expect(engineFreeFacts(null).missing).toBe("facts");
  });

  it("decides by the curriculum's engine, not by the key: wildfire's adapter without that engine would read its facts", () => {
    const w = SIMS["wildfire-model"]!;
    const claims = { ...w.curriculum!.claims! };
    delete (claims as { engine?: string }).engine;
    const noEngine = { ...w, curriculum: { ...w.curriculum!, claims } };
    expect(engineFreeFacts(noEngine).facts).toBe(wildfireFacts);
    // And a facts member that is not one (no fold) is no facts member.
    expect(engineFreeFacts({ key: "x", facts: { runOpen: () => false } }).missing).toBe("facts");
  });

  it("the statements=1 card's rule reads it: wildfire, which has a facts member now, still gets no statements=1 card", () => {
    expect(SIMS["wildfire-model"]!.facts).toBe(wildfireFacts);
    expect(statementCurriculum({ key: "wildfire-model" })).toBeNull();
  });
});

describe("isFloodFoldFacts: flood-facts.ts's typed check (in place of A6's cast)", () => {
  it("flood's member is of flood's record-fold shape; wildfire's and the Lab's are not", () => {
    expect(isFloodFoldFacts(floodFacts)).toBe(true);
    expect(isFloodFoldFacts(wildfireFacts)).toBe(false);
    expect(isFloodFoldFacts(labFacts)).toBe(false);
    expect(isFloodFoldFacts(undefined)).toBe(false);
    expect(isFloodFoldFacts(null)).toBe(false);
  });
});

describe("the wildfire engine card reads wildfire's facts from the adapter", () => {
  const src = (f: string) => readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), "..", f), "utf8");
  it("features/statement.ts imports no facts value from sims/wildfire-model/facts (types only), and reads `facts` through the adapter", () => {
    const s = src("features/statement.ts");
    expect(s).not.toMatch(/import \{[^}]*\bwildfireFacts\b[^}]*\} from "\.\.\/sims\/wildfire-model\/facts\/index"/);
    expect(s).toMatch(/import type \{[^}]*\} from "\.\.\/sims\/wildfire-model\/facts\/index"/);
    expect(s).toMatch(/resolveSim\(ctx\.sim\)\?\.facts/);
  });
  it("features/flood-facts.ts casts the facts member no more", () => {
    expect(src("features/flood-facts.ts")).not.toMatch(/\.facts as /);
  });
});
