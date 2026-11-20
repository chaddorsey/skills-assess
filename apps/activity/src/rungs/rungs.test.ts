import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { RUNGS, rungById, rungQuery } from "./rungs";

// Repo-root sequence file: src/rungs -> src -> activity -> apps -> repo root.
const SEQUENCE_PATH = fileURLToPath(
  new URL("../../../../docs/inputs/concord-sequence-830.json", import.meta.url),
);

interface Embed {
  ai: number;
  pi: number;
  name: string;
  ruleSet: string;
  params: Record<string, string>;
}

// Same parsing rule as the rung extraction: text after the first "?", split on "&",
// skip empty pieces, key before the first "=", value verbatim, "" when there is no "=".
function parseQuery(url: string): Record<string, string> {
  const query = url.slice(url.indexOf("?") + 1);
  const params: Record<string, string> = {};
  for (const piece of query.split("&")) {
    if (piece === "") continue;
    const eq = piece.indexOf("=");
    const key = eq === -1 ? piece : piece.slice(0, eq);
    params[key] = eq === -1 ? "" : piece.slice(eq + 1);
  }
  return params;
}

function sequenceEmbeds(): Embed[] {
  const seq = JSON.parse(readFileSync(SEQUENCE_PATH, "utf8"));
  const embeds: Embed[] = [];
  seq.activities.forEach((activity: any, ai: number) =>
    activity.pages.forEach((page: any, pi: number) =>
      (page.sections ?? []).forEach((section: any) =>
        (section.embeddables ?? []).forEach((e: any) => {
          if (typeof e.url === "string" && e.url.includes("preset=")) {
            const params = parseQuery(e.url);
            const { hazbotRules, ...rest } = params;
            embeds.push({ ai, pi, name: page.name, ruleSet: hazbotRules ?? "", params: rest });
          }
        }),
      ),
    ),
  );
  return embeds;
}

const EMBEDS = sequenceEmbeds();

describe("rungs", () => {
  it("has exactly 11 rungs in sequence order with the expected rule-sets", () => {
    expect(EMBEDS).toHaveLength(11);
    expect(RUNGS).toHaveLength(11);
    expect(RUNGS.map((r) => r.index)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(RUNGS.map((r) => r.ruleSet)).toEqual([
      "23", "24", "25", "32", "33", "34", "35", "41", "44", "46", "54",
    ]);
  });

  it("starts at plainsTwoZone (rule 23) and ends at fiveTownsThreeZone (rule 54)", () => {
    expect(RUNGS[0]?.params.preset).toBe("plainsTwoZone");
    expect(RUNGS[0]?.ruleSet).toBe("23");
    expect(RUNGS[10]?.params.preset).toBe("fiveTownsThreeZone");
    expect(RUNGS[10]?.ruleSet).toBe("54");
  });

  it("matches the sequence file's parameters for every rung, key for key", () => {
    RUNGS.forEach((rung, i) => {
      const embed = EMBEDS[i];
      expect(embed).toBeDefined();
      expect({ ...rung.params, hazbotRules: rung.ruleSet }).toEqual({
        ...embed!.params,
        hazbotRules: embed!.ruleSet,
      });
    });
  });

  it("has no hazbotRules key in any rung's params", () => {
    for (const rung of RUNGS) {
      expect(Object.keys(rung.params)).not.toContain("hazbotRules");
    }
  });

  it("builds the exact query string for rung 0", () => {
    expect(rungQuery(RUNGS[0]!)).toBe(
      "preset=plainsTwoZone&helitackAvailable=false&fireLineAvailable=false&severeDroughtAvailable=false&showBurnIndex=false&forestWithSuppressionAvailable=false&showZoneLines",
    );
  });

  it("has titles matching the page names and ids matching their source positions", () => {
    RUNGS.forEach((rung, i) => {
      const embed = EMBEDS[i]!;
      expect(rung.title).toBe(embed.name);
      expect(rung.id).toMatch(new RegExp(`^a${rung.sourceActivity}p${rung.sourcePage}$`));
      expect(rung.sourceActivity).toBe(embed.ai + 1);
      expect(rung.sourcePage).toBe(embed.pi + 1);
      expect(rungById(rung.id)).toBe(rung);
    });
  });
});
