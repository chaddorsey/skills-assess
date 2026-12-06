// Plan 018 (orchestrator's fix after S2, 2026-12-05): each flood page's load
// tab (pages.json `params.activeTab`) as a TypeScript table, so modules that
// Playwright loads (through claims/snapshot-part.ts) never import a JSON file.
// Playwright's loader refuses `import ... from "./pages.json"` without an import
// attribute: claims-demo.spec.ts found no tests once claims/tiers.ts imported
// pages.json (unit F3, reached through snapshot-part.ts since unit F4).
// load-tabs.test.ts keeps this table equal to pages.json.
export const FLOOD_LOAD_TABS: Readonly<Record<string, string>> = {
  a1p7: "graph",
  a2p1: "graph",
  a2p6: "graph",
  a3p4: "graph",
  a4p5: "graph",
  a4p7: "graph",
  a5p2: "graph",
  a5p4: "graph",
  a5p5: "graph",
};
