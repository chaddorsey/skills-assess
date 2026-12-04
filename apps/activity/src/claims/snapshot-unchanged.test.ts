// Plan 012, unit G11: with no claim table supplied, both snapshots are what
// they were before G11, byte for byte. The pinned bytes are
// fixtures/claims-map/snapshots/<fixture>.snapshot.json, written ONCE from the
// code at HEAD 6a41e9a before G11 changed either builder (the sha1 of each is
// in docs/completion/012-G11.md); this test never writes them, in any mode.
// With a claim table, the snapshot is the same bytes with one key, `claims`,
// added last.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ROOT } from "./load.testkit";
import { SNAPSHOTS_DIR_NAME, snapshotCases, snapshotText } from "./snapshot-cases.testkit";

const DIR = new URL(SNAPSHOTS_DIR_NAME, ROOT);

describe("no claim table: each snapshot equals its pre-G11 bytes", () => {
  const cases = snapshotCases();

  it("every pinned file has a case and every case a pinned file (10 wildfire, 8 flood)", () => {
    const files = readdirSync(DIR).filter((f) => f.endsWith(".snapshot.json")).map((f) => f.replace(/\.snapshot\.json$/, "")).sort();
    expect(files).toEqual(cases.map((c) => c.name).sort());
    expect(cases.filter((c) => c.sim === "wildfire-model")).toHaveLength(10);
    expect(cases.filter((c) => c.sim === "flooding-model")).toHaveLength(8);
  });

  for (const c of cases) {
    it(`${c.name} (${c.page})`, () => {
      const pinned = readFileSync(new URL(`${c.name}.snapshot.json`, DIR), "utf8");
      const now = c.snapshot();
      expect(snapshotText(now)).toBe(pinned);
      expect("claims" in now).toBe(false);
      // With the table: the same bytes plus `claims`, written last.
      const withClaims = c.snapshot({}) as unknown as Record<string, unknown>;
      expect(Object.keys(withClaims).at(-1)).toBe("claims");
      const { claims: _c, ...rest } = withClaims;
      expect(snapshotText(rest)).toBe(pinned);
    });
  }
});
