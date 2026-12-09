// Plan 012, unit G11: with no claim table supplied, both snapshots are what
// they were before G11, byte for byte. The pinned bytes are
// fixtures/claims-map/snapshots/<fixture>.snapshot.json, written ONCE from the
// code at HEAD 6a41e9a before G11 changed either builder (the sha1 of each is
// in docs/completion/012-G11.md); this test never writes them, in any mode.
// Re-pinned once, by hand, on 2026-12-05 (plan 015 unit A2c, docs/completion/015-A2c.md, "Pins changed"): the
// eight flood files only. The nine statements the owner approved add, and only add, two node entries
// (MC-F-100yr-schedule, MC-R-event-due) and the new statement posed on the fixture's page (a2p6 ST-F-034, a4p5
// ST-F-036, a5p2 ST-F-033); every line of the old bytes is kept. The wildfire files are unchanged.
// Re-pinned a second time, by hand, on 2026-12-05 (plan 018 unit 015-F2, docs/completion/018-015-F2.md): five flood
// files only (a1p7 two, a2p1 two, a5p2 one). ST-F-042, the owner-approved reason for ST-F-032, is on ST-F-032's pages
// a1p7, a2p1 and a5p2, so it adds, and only adds, one statement entry on each; every line of the old bytes is kept.
// Re-pinned a third time, by hand, on 2026-12-08 (plan 019 unit G3a, docs/completion/019-G3a.md; owner's hand-over
// item 1): the eight flood files only. ST-F-043 and ST-F-044 (approved 2026-12-07) put two misconception nodes in
// flood-nodes.ts, so each file adds, and only adds, the two node entries MC-F-rain-only-in-river and
// MC-F-groundwater-lake ("not-observed"); every line of the old bytes is kept. The wildfire files are unchanged.
// Re-pinned a fourth time, by hand, on 2026-12-09 (plan 020 unit CG2, docs/completion/020-CG2.md; CG1's best guesses
// CG-01, 02, 11 and 12): two flood files only (a2p6, a5p2). ST-F-012 and ST-F-013 (a2p6) and ST-F-017 and ST-F-033 (a5p2)
// moved from about (risk-and-consequence) to claim records, so each of their statement entries changes exactly two
// values, `claim` null -> the kind and `about` "risk-and-consequence" -> null (8 lines in each file, nothing else). sha1
// a2p6 6c88410f7e72 -> 037141636dc5, a5p2 5c3b75e2c1ed -> 4369315dfb18. The other six flood files and the wildfire files
// are unchanged.
// Re-pinned a fifth time, by hand, on 2026-12-09 (plan 020 unit PA3, docs/completion/020-PA3.md; the owner's "agree on
// the combines"): the two a4p5 flood files only (claims-flood-synthetic and flood-facts-synthetic-a4p5-levee-mid-run).
// a4p7 is combined into a4p5, so (1) a4p5's page row is the union of the two rows: three prescribed `source` strings
// name both PAGES.md lines, the starting water level's prescribed values add "medium" (also in the three per-run
// coverage entries), and two flags are added (a4p7's targets note and the PA3 note); (2) a4p7's statements
// (ST-F-018, 023, 024, 025) are now posed on a4p5, so each adds its statement entry. Every other line of the old bytes is
// kept but the three `source` lines. sha1 claims-flood-synthetic 09e60cfc4672 -> ac5b13c5d4f4, a4p5
// b7a069e96ce2 -> 46f9de0c344f. The other six flood files and the wildfire files are unchanged.
// With a claim table, the snapshot is the same bytes with one key, `claims`,
// added last.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ROOT } from "./load.testkit";
import { SNAPSHOTS_DIR_NAME, snapshotCases, snapshotText } from "./snapshot-cases.testkit";

const DIR = new URL(SNAPSHOTS_DIR_NAME, ROOT);

describe("no claim table: each snapshot equals its pre-G11 bytes", () => {
  const cases = snapshotCases();

  // Fixtures added after G11 have no pre-G11 bytes: there is no file to pin them to. The
  // merge of saved-runs (docs/completion/MERGE-005-012.md) added engine/saved-and-attached.jsonl. For it,
  // only the second property is checked below (with the table: the same bytes plus `claims`).
  const ADDED_AFTER_G11 = ["wildfire-engine-saved-and-attached"];
  const pinnedCases = cases.filter((c) => !ADDED_AFTER_G11.includes(c.name));

  it("every pinned file has a case and every case a pinned file (10 wildfire, 8 flood), besides the cases added after G11", () => {
    const files = readdirSync(DIR).filter((f) => f.endsWith(".snapshot.json")).map((f) => f.replace(/\.snapshot\.json$/, "")).sort();
    expect(files).toEqual(pinnedCases.map((c) => c.name).sort());
    expect(cases.filter((c) => ADDED_AFTER_G11.includes(c.name)).map((c) => c.name)).toEqual(ADDED_AFTER_G11);
    expect(pinnedCases.filter((c) => c.sim === "wildfire-model")).toHaveLength(10);
    expect(pinnedCases.filter((c) => c.sim === "flooding-model")).toHaveLength(8);
  });

  for (const c of cases.filter((x) => ADDED_AFTER_G11.includes(x.name))) {
    it(`${c.name} (${c.page}), added after G11: with the table, the same bytes plus \`claims\` last`, () => {
      const now = c.snapshot();
      expect("claims" in now).toBe(false);
      const withClaims = c.snapshot({}) as unknown as Record<string, unknown>;
      expect(Object.keys(withClaims).at(-1)).toBe("claims");
      const { claims: _c, ...rest } = withClaims;
      expect(snapshotText(rest)).toBe(snapshotText(now));
    });
  }

  for (const c of pinnedCases) {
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
