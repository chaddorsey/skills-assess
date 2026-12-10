// Plan 012, unit G6: "the claim table is a parameter: with no claim table
// supplied, nothing in any existing output changes".
//  1. With no map (null or undefined) both folds return null and read nothing.
//  2. Byte-identical existing outputs: for every engine fixture of wildfire and
//     every facts fixture of flood, the existing facts, learner state and flood
//     snapshot are computed before and after the claim folds run over the same
//     (deep-frozen) entries, and the bytes are equal; and the wildfire facts and
//     states equal the committed fixtures/wildfire-model/engine/<name>.facts.json
//     and .state.json byte for byte, the flood facts the committed
//     fixtures/flooding-model/<name>.facts.json. Nothing on the page, in the
//     engine, the reports or a snapshot imports ./state.ts or ./experiences.ts
//     (checked below), so no other output can see them.
import { readdirSync, readFileSync } from "node:fs";
import { FLOOD_CLAIM_MAP, WILDFIRE_CLAIM_MAP, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { deriveFacts } from "../engine/facts/index";
import { deriveState } from "../engine/state/index";
import { buildFloodSnapshot } from "../sims/flooding-model/facts/snapshot";
import { deriveFloodFacts } from "../sims/flooding-model/facts/fold";
import { deriveExperiences } from "./experiences";
import { ROOT, loadedFixtures } from "./load.testkit";
import { deriveClaimStates } from "./state";

const json = (x: unknown) => JSON.stringify(x, null, 2) + "\n";
const ENGINE = new URL("fixtures/wildfire-model/engine/", ROOT);
const FLOOD = new URL("fixtures/flooding-model/", ROOT);

function deepFreeze<T>(x: T): T {
  if (x !== null && typeof x === "object" && !Object.isFrozen(x)) {
    Object.freeze(x);
    for (const v of Object.values(x as object)) deepFreeze(v);
  }
  return x;
}

describe("with no claim table, nothing is derived", () => {
  it("both folds return null for null and for undefined, on records of both simulations", () => {
    for (const f of loadedFixtures()) {
      const entries = f.entries();
      expect(deriveClaimStates(entries, null)).toBeNull();
      expect(deriveClaimStates(entries, undefined)).toBeNull();
      expect(deriveExperiences(entries, null)).toBeNull();
      expect(deriveExperiences(entries, undefined)).toBeNull();
    }
  });

  it("a map of the other simulation is refused, not misread (page ids such as a3p4 and a5p5 exist in both)", () => {
    const wf = loadedFixtures().find((f) => f.sim === "wildfire-model")!.entries();
    const fl = loadedFixtures().find((f) => f.sim === "flooding-model")!.entries();
    expect(() => deriveClaimStates(wf, FLOOD_CLAIM_MAP)).toThrow(/record is of wildfire-model/);
    expect(() => deriveExperiences(fl, WILDFIRE_CLAIM_MAP)).toThrow(/record is of flooding-model/);
  });
});

describe("existing outputs are byte-identical whether or not the claim folds ran", () => {
  for (const f of loadedFixtures()) {
    it(f.name, () => {
      const entries = deepFreeze(f.entries()) as readonly EvidenceEntry[];
      const pages = [...new Set(entries.flatMap((e) => (e.kind === "student-event" && e.rung !== null ? [e.rung] : [])))];
      const existing = () =>
        f.sim === "wildfire-model"
          ? pages.map((p) => {
              const facts = deriveFacts(entries, p);
              return json(facts) + json(deriveState(entries, facts, p));
            })
          : pages.map((p) => json(deriveFloodFacts(entries, p)) + json(buildFloodSnapshot(entries, p)));
      const before = existing();
      const map = f.sim === "wildfire-model" ? WILDFIRE_CLAIM_MAP : FLOOD_CLAIM_MAP;
      expect(deriveClaimStates(entries, map)).not.toBeNull();
      expect(deriveExperiences(entries, map)).not.toBeNull();
      expect(existing()).toEqual(before);
    });
  }

  it("the wildfire engine fixtures' facts and states equal their committed files byte for byte, after the folds ran", () => {
    const all = readdirSync(ENGINE).filter((x) => x.endsWith(".jsonl")).map((x) => x.replace(/\.jsonl$/, ""));
    // The merge of saved-runs (docs/completion/MERGE-005-012.md) added engine/saved-and-attached.jsonl, which has
    // no committed .facts.json or .state.json (its committed output is plan 005's .saved.json,
    // checked by engine/facts/saved.test.ts). The eight with committed files are checked here.
    const names = all.filter((n) => readdirSync(ENGINE).includes(`${n}.facts.json`));
    expect(all.filter((n) => !names.includes(n))).toEqual(["saved-and-attached"]);
    expect(names).toHaveLength(8);
    for (const name of names) {
      const entries = loadedFixtures().find((f) => f.name === `wildfire-engine-${name}`)!.entries();
      deriveClaimStates(entries, WILDFIRE_CLAIM_MAP);
      deriveExperiences(entries, WILDFIRE_CLAIM_MAP);
      const facts = deriveFacts(entries, "a2p3");
      expect(json(facts)).toBe(readFileSync(new URL(`${name}.facts.json`, ENGINE), "utf8"));
      expect(json(deriveState(entries, facts, "a2p3"))).toBe(readFileSync(new URL(`${name}.state.json`, ENGINE), "utf8"));
    }
  });

  it("the flood facts fixtures' facts equal their committed files byte for byte, after the folds ran", () => {
    const names = readdirSync(FLOOD).filter((x) => /^facts-.*\.facts\.json$/.test(x) && !x.includes("with-series")).map((x) => x.replace(/\.facts\.json$/, ""));
    expect(names).toHaveLength(6);
    for (const name of names) {
      const f = loadedFixtures().find((x) => x.name === `flood-${name}`)!;
      const entries = f.entries();
      deriveClaimStates(entries, FLOOD_CLAIM_MAP);
      deriveExperiences(entries, FLOOD_CLAIM_MAP);
      const page = /^facts-(?:synthetic|captured)-(a\dp\d)-/.exec(name)![1]!;
      expect(json(deriveFloodFacts(entries, page))).toBe(readFileSync(new URL(`${name}.facts.json`, FLOOD), "utf8"));
    }
  });

  // Plan 012, unit G11 (changed from "no module outside src/claims imports
  // the claim folds", which held through G10): the two snapshot builders and
  // their schemas, and wildfire's proposal check, now import the claims part
  // (./snapshot-part.ts) and the pick check (./pick.ts), and nothing else of
  // src/claims; each calls them only when a claim table is supplied
  // (snapshot-unchanged.test.ts pins the bytes without one). Test files and
  // testkits are not counted.
  it("outside src/claims, only the snapshot builders, their schemas and the proposal check import from it, and only snapshot-part.ts and pick.ts", () => {
    const src = new URL("../", import.meta.url);
    const hits: string[] = [];
    const walk = (dir: URL, rel: string) => {
      for (const d of readdirSync(dir, { withFileTypes: true })) {
        if (d.isDirectory()) {
          if (rel === "" && d.name === "claims") continue;
          walk(new URL(`${d.name}/`, dir), `${rel}${d.name}/`);
        } else if (/\.(ts|tsx)$/.test(d.name) && !/\.(test|testkit)\.tsx?$/.test(d.name)) {
          const text = readFileSync(new URL(d.name, dir), "utf8");
          for (const m of text.matchAll(/from\s+["']((?:\.\.?\/)+)claims\/([^"']+)["']/g)) hits.push(`${rel}${d.name} -> claims/${m[2]}`);
        }
      }
    };
    walk(src, "");
    // Unit G2d (owner's best-guess instruction 2026-12-07; was the list below without the line
    // "engine/external/lab-situations-reader.ts -> claims/lab-situations"): the Lab face's situations rows (plan 016 L8)
    // get a page mount; their reader hands unit L8's pure readers (claims/lab-situations.ts) to the common scheduler, so
    // it is the one module outside src/claims that imports them (docs/completion/019-G2d.md).
    // Plan 023, unit EC9 (was the list below without the two `er-situations-reader.ts` lines): Evolution Readiness's
    // situations reader holds its card to the face's claims part with the moment check, as the Lab's does through
    // claims/lab-situations.ts (docs/completion/023-EC9.md).
    expect(hits.sort()).toEqual([
      "engine/external/er-situations-reader.ts -> claims/pick",
      "engine/external/er-situations-reader.ts -> claims/snapshot-part",
      "engine/external/lab-situations-reader.ts -> claims/lab-situations",
      "engine/external/propose.ts -> claims/pick",
      "engine/external/propose.ts -> claims/snapshot-part",
      "engine/external/snapshot-schema.ts -> claims/snapshot-part",
      "engine/external/snapshot.ts -> claims/snapshot-part",
      "sims/flooding-model/facts/snapshot-schema.ts -> claims/snapshot-part",
      "sims/flooding-model/facts/snapshot.ts -> claims/snapshot-part",
      // Plan 019, unit G2c, so the linked-piece descriptor reaches reports (docs/completion/019-G2c.md). Unit G2e
      // (owner, 2026-12-07, 'all recommendations' item 1, build it now; was without this line).
      "sims/flooding-model/reporting/extractor.ts -> claims/linked",
      // Plan 018, R1 merge: allowed by the owner on 2026-12-05 ("adding that line is ok"), so E6 reaches reports.
      "sims/flooding-model/reporting/extractor.ts -> claims/stances",
    ]);
  });
});
