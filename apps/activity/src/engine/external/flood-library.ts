// Plan 014, unit P1 (design D-C): the recorded proposal files of the FLOOD
// chooser, bundled into the page (`model=recorded:<name>` on a flood page with
// `claims=1`). A NEW table beside wildfire's (library.ts), so wildfire's
// bundled list and its pin (recorded.test.ts) are unchanged: exactly the files
// fixtures/claims-map/proposals/flood-*.json. They are imported at build time,
// so nothing is fetched. Each names flood's triggers (FLOOD_PROPOSAL_TRIGGERS)
// and is parsed with them by features/engine.ts mountFloodChooser.
const modules = import.meta.glob("../../../../../fixtures/claims-map/proposals/flood-*.json", { eager: true, import: "default" }) as Record<string, unknown>;

export const FLOOD_RECORDED_PROPOSALS: Readonly<Record<string, unknown>> = Object.fromEntries(
  Object.entries(modules).map(([path, json]) => [path.replace(/^.*\//, "").replace(/\.json$/, ""), json]),
);
