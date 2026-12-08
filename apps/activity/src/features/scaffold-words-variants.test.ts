// Plan 019, unit G2b (docs/completion/019-G2b.md, fault 6): wildfire's picker labels for an unfinished run read the
// common rows W15-stopped and W15-ended-early through the curriculum's own variants (contracts
// WILDFIRE_RUN_LABEL_WORDS, "hour {h}"), APPROVED by the owner 2026-12-07 (docs/completion/019-G2-review.md, "Owner's
// later answers", item 3: "all recommendations"). Flood keeps the approved common rows ("day {d}"). One case per
// simulation, through each simulation's curriculum (curricula/index.ts curriculumOf). No common row changes.
// (Written as drafts earlier in G2b, where the wildfire variants showed only with drafts=1; this file was rewritten when
// the owner approved them, before any merge.)
import { COMMON_SCAFFOLD_WORDS, WILDFIRE_RUN_LABEL_WORDS, WILDFIRE_SCAFFOLD_WORDS, WILDFIRE_WORDING_VARIANTS } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { curriculumOf } from "../curricula/index";
import { wildfireCurriculum } from "../curricula/wildfire-830/index";
import { scaffoldWording, scaffoldWordingVariant, unfinishedRunLabel } from "./scaffold-words";

const IDS = ["W15-stopped", "W15-ended-early"] as const;
const RUN = { n: 2, at: 5, length: 14, setup: "the setup" };

describe("G2b: the W15 rows per simulation", () => {
  it("wildfire's curriculum names two approved variants; its wording member is still the resource table; the common rows are unchanged", () => {
    expect(wildfireCurriculum.wordingVariants).toEqual({ rows: WILDFIRE_RUN_LABEL_WORDS, of: WILDFIRE_WORDING_VARIANTS });
    expect(WILDFIRE_WORDING_VARIANTS).toEqual({ "W15-stopped": "W15-W-stopped", "W15-ended-early": "W15-W-ended-early" });
    expect(WILDFIRE_RUN_LABEL_WORDS.map((r) => [r.id, r.status, r.text])).toEqual([
      ["W15-W-stopped", "approved", "Run {n}, stopped at hour {h} of {length}: {setup}"],
      ["W15-W-ended-early", "approved", "Run {n}, ended at hour {h} of {length}: {setup}"],
    ]);
    expect(wildfireCurriculum.wording).toBe(WILDFIRE_SCAFFOLD_WORDS);
    expect(COMMON_SCAFFOLD_WORDS.filter((r) => r.id.startsWith("W15-")).map((r) => [r.id, r.status, r.text])).toEqual([
      ["W15-stopped", "approved", "Run {n}, stopped at day {d} of {length}: {setup}"],
      ["W15-ended-early", "approved", "Run {n}, ended at day {d} of {length}: {setup}"],
    ]);
  });

  it("wildfire (wildfire-model): a stopped or ended run reads in hours, with or without drafts=1, unmarked", () => {
    const c = curriculumOf("wildfire-model")!;
    for (const search of ["?sim=wildfire-model", "?sim=wildfire-model&drafts=1"]) {
      expect(IDS.map((id) => scaffoldWordingVariant(id, search, c))).toEqual([
        { text: "Run {n}, stopped at hour {h} of {length}: {setup}", draft: false, row: "W15-W-stopped" },
        { text: "Run {n}, ended at hour {h} of {length}: {setup}", draft: false, row: "W15-W-ended-early" },
      ]);
      expect(unfinishedRunLabel("stopped", { ...RUN, length: 180 }, search, c)).toEqual({ text: "Run 2, stopped at hour 5 of 180: the setup", draft: false, row: "W15-W-stopped" });
      expect(unfinishedRunLabel("ended-early", { ...RUN, length: 180 }, search, c)).toEqual({ text: "Run 2, ended at hour 5 of 180: the setup", draft: false, row: "W15-W-ended-early" });
    }
  });

  it("flood (flooding-model): a stopped or ended run keeps days, exactly the common rows", () => {
    const c = curriculumOf("flooding-model")!;
    expect(c.wordingVariants).toBeUndefined();
    for (const search of ["?sim=flooding-model", "?sim=flooding-model&drafts=1"]) {
      for (const id of IDS) expect(scaffoldWordingVariant(id, search, c)).toEqual({ ...scaffoldWording(id, search, c.wording ?? null)!, row: id });
      expect(unfinishedRunLabel("stopped", RUN, search, c)).toEqual({ text: "Run 2, stopped at day 5 of 14: the setup", draft: false, row: "W15-stopped" });
      expect(unfinishedRunLabel("ended-early", RUN, search, c)).toEqual({ text: "Run 2, ended at day 5 of 14: the setup", draft: false, row: "W15-ended-early" });
    }
  });
});
