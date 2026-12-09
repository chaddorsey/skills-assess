// Plan 014, unit M1 (design D-D): the flood menu offers the `proposal` channel
// only behind the option `floodProposals` (the flood chooser is on). Without
// it every menu is what it was (the pinned files: reach.test.ts,
// snapshot-part.test.ts, snapshot-unchanged.test.ts, flood-facts-claims.test.ts,
// all unedited); with it, on flood only `rule` is stripped.
// fixtures/claims-map/flood-chooser-a2p1.jsonl is SYNTHETIC (written by hand,
// session id "synthetic-flood-chooser-a2p1"): the A2P1 moment of plan 014 E1,
// a student who sets Amount of Rain to Heavy, runs, and lets the run end.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, type ClaimsSnapshot, type EvidenceEntry, type PageSwitch } from "@hazbot/contracts";
import { parseJsonl } from "../evidence/export";
import { CLAIMS_DIR, loadedFixtures } from "./load.testkit";
import { buildClaimsPart } from "./snapshot-part";

const table = { map: FLOOD_CLAIM_MAP, paths: FLOOD_CLAIM_PATHS };
const chooser = (): EvidenceEntry[] => parseJsonl(readFileSync(new URL("flood-chooser-a2p1.jsonl", CLAIMS_DIR), "utf8"));
const part = (entries: readonly EvidenceEntry[], page: string, menusFor: readonly string[], extra: { floodProposals?: boolean; switches?: Partial<Record<PageSwitch, boolean>> } = {}): ClaimsSnapshot =>
  buildClaimsPart(entries, page, { ...table, menusFor, ...extra });
const item = (p: ClaimsSnapshot, claim: string, move: string) => p.menus.find((m) => m.claim === claim)?.items.find((i) => i.move === move);

describe("(a) without the option, every flood menu is what it was", () => {
  // The pinned files are held by reach.test.ts, snapshot-part.test.ts and the
  // others, unedited. Here: `floodProposals: false` is the same as absent, on
  // every flood record fixture and every claim within reach.
  for (const f of loadedFixtures().filter((x) => x.sim === "flooding-model")) {
    it(f.name, () => {
      const entries = f.entries();
      const pages = [...new Set(entries.filter((e) => e.kind === "rung").map((e) => (e as { enteredRung: string }).enteredRung))];
      for (const page of pages.length > 0 ? pages : ["a2p1"]) {
        const reach = part(entries, page, []).reach.withinReach;
        const without = part(entries, page, reach);
        expect(part(entries, page, reach, { floodProposals: false })).toEqual(without);
        for (const m of without.menus) for (const i of m.items) expect(i.channels, `${page} ${m.claim} ${i.move}`).not.toContain("proposal");
      }
    });
  }
});

describe("(b) with the option, on claims-flood-synthetic (visit a4p5): ST-F-008's menu", () => {
  const f = loadedFixtures().find((x) => x.name === "claims-flood-synthetic")!;
  const entries = f.entries();
  const p = part(entries, "a4p5", ["ST-F-008"], { floodProposals: true });
  it("attend:hazbot can be set going by a script or a proposal", () => {
    expect(item(p, "ST-F-008", "attend:hazbot")!.channels).toEqual(["script", "proposal"]);
  });
  it("pose:flood-card can be set going by a proposal or the debug handle, and is not on this page's statements", () => {
    const card = item(p, "ST-F-008", "pose:flood-card")!;
    expect(card.channels).toEqual(["proposal", "debug-handle"]);
    expect(card.notNow).toContainEqual({ kind: "statement-not-on-page", statement: "ST-F-008", page: "a4p5" });
  });
  it("no item on any flood menu has the rule channel (every claim within reach, on every visit)", () => {
    // Plan 020, unit PA3 (named edit; was a5p4, the record's own page): a5p4 is retired into a5p5 and no claim's
    // availableOn names it now, so its menus are empty; the record's runs there are read on the page that serves it.
    for (const page of ["a3p4", "a5p5", "a4p5"]) {
      const all = part(entries, page, part(entries, page, []).reach.withinReach, { floodProposals: true });
      expect(all.menus.length).toBeGreaterThan(0);
      for (const m of all.menus) for (const i of m.items) expect(i.channels, `${page} ${m.claim} ${i.move}`).not.toContain("rule");
    }
  });
});

describe("(c) flood-chooser-a2p1.jsonl at its end (one natural heavy-rain run on A2P1)", () => {
  const entries = chooser();
  it("ST-F-005 and ST-F-008 are within reach", () => {
    const p = part(entries, "a2p1", [], { floodProposals: true });
    expect(p.reach.withinReach).toContain("ST-F-005");
    expect(p.reach.withinReach).toContain("ST-F-008");
  });
  it("with statements=1 on, pose:flood-card for ST-F-005 can be used now", () => {
    const p = part(entries, "a2p1", ["ST-F-005"], { floodProposals: true, switches: { "statements=1": true } });
    expect(item(p, "ST-F-005", "pose:flood-card")).toMatchObject({ channels: ["proposal", "debug-handle"], notNow: [] });
  });
  it("with statements=1 off, its only reason is the switch", () => {
    const p = part(entries, "a2p1", ["ST-F-005"], { floodProposals: true, switches: { "statements=1": false } });
    expect(item(p, "ST-F-005", "pose:flood-card")!.notNow).toEqual([{ kind: "switch-off", switch: "statements=1" }]);
  });
});

describe("(d) flood-chooser-a2p1.jsonl after the RainIntensityUpdated entry only", () => {
  const entries = chooser().slice(0, 3);
  it("is the prefix the plan names", () => {
    expect(entries.at(-1)).toMatchObject({ kind: "student-event", name: "RainIntensityUpdated", data: { value: "Heavy" }, actor: "student" });
  });
  it("attend:hazbot for ST-F-008 can be used now, by a proposal", () => {
    const p = part(entries, "a2p1", ["ST-F-008"], { floodProposals: true });
    expect(p.reach.withinReach).toContain("ST-F-008");
    const a = item(p, "ST-F-008", "attend:hazbot")!;
    expect(a.notNow).toEqual([]);
    expect(a.channels).toContain("proposal");
  });
});
