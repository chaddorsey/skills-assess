// The recorded proposal files, bundled into the page (plan Unit E8, KE10).
// `model=recorded:<name>` selects fixtures/engine/proposals/<name>.json from
// this table. The files are imported at build time, so nothing is fetched:
// no request is made for them, from the page or from a test.
const modules = import.meta.glob("../../../../../fixtures/wildfire-model/engine/proposals/*.json", { eager: true, import: "default" }) as Record<string, unknown>;

export const RECORDED_PROPOSALS: Readonly<Record<string, unknown>> = Object.fromEntries(
  Object.entries(modules).map(([path, json]) => [path.replace(/^.*\//, "").replace(/\.json$/, ""), json]),
);
