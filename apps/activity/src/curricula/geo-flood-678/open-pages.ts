// Plan 019, unit F5 (OD2, confirmed in plan 019 section 6a): the flood curriculum's open-pages member (K13). The open
// page (`page=open&open=1`) -> the curriculum pages that use each map, from pages.json's `preset` (checked against
// pages.json in features/open-statements.test.ts). Read only with open-statements=1 (features/open-statements.ts).
//
// A TypeScript data module, not the `open-pages.json` plan 019 F5's Files list names: the reporting extractor reaches
// this curriculum (through the registry), and the extractor runs under Playwright, which refuses a JSON import
// (sims/flooding-model/reporting/extractor-stances.test.ts, "no module the extractor reaches imports a .json file").
// Data only: it imports nothing.
// Plan 020, unit PA3: a4p7 (present) and a5p4 (future) are retired into a4p5 and a5p5 (contracts FLOOD_RETIRED_PAGES),
// so they leave the lists; their statements are now a4p5's and a5p5's, so the open page poses the same union.
export const FLOOD_OPEN_PAGES = {
  open: {
    maps: {
      past: ["a1p7", "a2p1", "a2p6"],
      present: ["a3p4", "a4p5", "a5p2"],
      future: ["a5p5"],
    },
  },
} as const;
