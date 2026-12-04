// The recorded proposal files, bundled into the page (plan Unit E8, KE10).
// `model=recorded:<name>` selects fixtures/engine/proposals/<name>.json from
// this table. The files are imported at build time, so nothing is fetched:
// no request is made for them, from the page or from a test.
//
// Plan 012, unit G12 (the owner's leave of 2026-12-03, "Go with your
// recommendations on the three decisions from G11", decision 3): the one pick
// file the worked demonstration plays, fixtures/claims-map/proposals/
// claims-demo.json, is bundled as well, by its exact path; no other file of
// fixtures/claims-map/ is. Its picks are checked only with `claims=1`
// (features/engine.ts); without it a pick is an unknown key, as before G11.
const modules = import.meta.glob("../../../../../fixtures/wildfire-model/engine/proposals/*.json", { eager: true, import: "default" }) as Record<string, unknown>;
const demo = import.meta.glob("../../../../../fixtures/claims-map/proposals/claims-demo.json", { eager: true, import: "default" }) as Record<string, unknown>;

export const RECORDED_PROPOSALS: Readonly<Record<string, unknown>> = Object.fromEntries(
  Object.entries({ ...modules, ...demo }).map(([path, json]) => [path.replace(/^.*\//, "").replace(/\.json$/, ""), json]),
);
