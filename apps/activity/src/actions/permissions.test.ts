import { describe, expect, it } from "vitest";
import { ACTION_SPECS, ACTION_TYPES, DEFAULT_PERMISSIONS, SOURCES, TIERS } from "@hazbot/contracts";
import type { Action, Permissions } from "@hazbot/contracts";
import { checkPermission, tierOf } from "./permissions";

const operate: Action = { type: "operate", anchor: "start-button" };
const hold: Action = {
  type: "hold",
  presenter: "activity",
  anchor: "start-button",
  reason: "r",
  until: "sim.runEnded",
  maxMs: 1000,
};

describe("permissions", () => {
  it("tierOf reads the tier from ACTION_SPECS for every action", () => {
    for (const t of ACTION_TYPES) expect(tierOf(t)).toBe(ACTION_SPECS[t].tier);
  });
  it("operate is rejected under default permissions for every source", () => {
    for (const source of SOURCES) {
      const p = checkPermission(source, operate);
      expect(p.ok).toBe(false);
      if (!p.ok) {
        expect(p.code).toBe("not-permitted");
        expect(p.reason).toContain("operate");
        expect(p.reason).toContain(source);
      }
    }
  });
  it("the model may not gate or edit by default; scripts and rules may", () => {
    expect(checkPermission("model", hold).ok).toBe(false);
    expect(checkPermission("model", { type: "cover", anchor: "terrain-button" }).ok).toBe(false);
    expect(checkPermission("model", { type: "clearPrompt" }).ok).toBe(false);
    expect(checkPermission("script", hold).ok).toBe(true);
    expect(checkPermission("rules", hold).ok).toBe(true);
    expect(checkPermission("model", { type: "goHome" }).ok).toBe(true);
  });
  it("a tier that is off in a lesson's table is not permitted, and only that tier", () => {
    for (const off of TIERS) {
      const table = Object.fromEntries(
        SOURCES.map((s) => [s, Object.fromEntries(TIERS.map((t) => [t, t !== off]))]),
      ) as unknown as Permissions;
      for (const type of ACTION_TYPES) {
        const p = checkPermission("script", { type } as Action, table);
        expect(p.ok, `${type} with ${off} off`).toBe(ACTION_SPECS[type].tier !== off);
      }
    }
  });
  it("a lesson may switch operate on", () => {
    const table: Permissions = { ...DEFAULT_PERMISSIONS, script: { ...DEFAULT_PERMISSIONS.script, operate: true } };
    expect(checkPermission("script", operate, table).ok).toBe(true);
    expect(checkPermission("rules", operate, table).ok).toBe(false);
  });
  it("a table with a missing row or cell denies rather than throws", () => {
    const broken = { script: { indicate: true } } as unknown as Permissions;
    expect(checkPermission("rules", { type: "goHome" }, broken).ok).toBe(false);
    expect(checkPermission("script", operate, broken).ok).toBe(false);
    expect(checkPermission("script", { type: "goHome" }, broken).ok).toBe(true);
  });
});
