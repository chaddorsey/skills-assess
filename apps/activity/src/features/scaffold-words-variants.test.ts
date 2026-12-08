// Plan 019, unit G2b (docs/completion/019-G2b.md, fault 6): wildfire's picker labels for an unfinished run read the
// common rows W15-stopped and W15-ended-early through the curriculum's draft variants (contracts
// WILDFIRE_RUN_LABEL_WORDS): "hour {h}" with drafts=1, marked; the approved common rows ("day {d}") otherwise, and on
// flood always. No approved row's words or status change.
import { COMMON_SCAFFOLD_WORDS, WILDFIRE_RUN_LABEL_WORDS, WILDFIRE_SCAFFOLD_WORDS, WILDFIRE_WORDING_VARIANTS } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { wildfireCurriculum } from "../curricula/wildfire-830/index";
import { floodCurriculum } from "../curricula/geo-flood-678/index";
import { scaffoldWording, scaffoldWordingVariant } from "./scaffold-words";

const IDS = ["W15-stopped", "W15-ended-early"] as const;

describe("G2b: wildfire's W15 variants", () => {
  it("the curriculum names the two draft variants; its wording member is still the resource table alone", () => {
    expect(wildfireCurriculum.wordingVariants).toEqual({ rows: WILDFIRE_RUN_LABEL_WORDS, of: WILDFIRE_WORDING_VARIANTS });
    expect(WILDFIRE_WORDING_VARIANTS).toEqual({ "W15-stopped": "W15-W-stopped", "W15-ended-early": "W15-W-ended-early" });
    expect(WILDFIRE_RUN_LABEL_WORDS.map((r) => [r.id, r.status])).toEqual([["W15-W-stopped", "draft"], ["W15-W-ended-early", "draft"]]);
    expect(wildfireCurriculum.wording).toBe(WILDFIRE_SCAFFOLD_WORDS);
    expect(floodCurriculum.wordingVariants).toBeUndefined();
  });

  it("with drafts=1 wildfire shows the hour wording, marked as a draft", () => {
    expect(IDS.map((id) => scaffoldWordingVariant(id, "?sim=wildfire-model&drafts=1", wildfireCurriculum))).toEqual([
      { text: "Run {n}, stopped at hour {h} of {length}: {setup}", draft: true, row: "W15-W-stopped" },
      { text: "Run {n}, ended at hour {h} of {length}: {setup}", draft: true, row: "W15-W-ended-early" },
    ]);
  });

  it("without drafts=1 wildfire keeps today's approved common rows, unchanged", () => {
    expect(IDS.map((id) => scaffoldWordingVariant(id, "?sim=wildfire-model", wildfireCurriculum))).toEqual([
      { text: "Run {n}, stopped at day {d} of {length}: {setup}", draft: false, row: "W15-stopped" },
      { text: "Run {n}, ended at day {d} of {length}: {setup}", draft: false, row: "W15-ended-early" },
    ]);
    for (const id of IDS) expect(COMMON_SCAFFOLD_WORDS.find((r) => r.id === id)!.status).toBe("approved");
  });

  it("flood, with or without drafts=1, reads the common rows exactly as scaffoldWording does", () => {
    for (const search of ["?sim=flooding-model", "?sim=flooding-model&drafts=1"]) {
      for (const id of IDS) {
        const w = scaffoldWording(id, search, floodCurriculum.wording ?? null)!;
        expect(scaffoldWordingVariant(id, search, floodCurriculum)).toEqual({ ...w, row: id });
      }
    }
  });
});
