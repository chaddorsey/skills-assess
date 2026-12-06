// @vitest-environment jsdom
// Plan 014, unit P1 (design D-G): the inspector's header names the flood
// chooser's file and how many of its items fired, only when the chooser is
// mounted; otherwise it reads exactly as before.
import { afterEach, describe, expect, it } from "vitest";
import type { EvidenceEntry } from "@hazbot/contracts";
import { floodChooserNote } from "./model";
import { mountInspector, type Inspector } from "./mount";

describe("floodChooserNote", () => {
  it("is empty without the chooser, and names the file and the count with it", () => {
    expect(floodChooserNote(undefined)).toBe("");
    expect(floodChooserNote(null)).toBe("");
    expect(floodChooserNote({ name: "flood-demo-a2p1", fired: 2, total: 4 })).toBe(" · flood chooser: replaying recorded proposals flood-demo-a2p1 (fired 2 of 4)");
  });
});

describe("the inspector's header on a flood page", () => {
  let inspector: Inspector | null = null;
  afterEach(() => {
    inspector?.dispose();
    inspector = null;
    document.body.replaceChildren();
    document.head.querySelectorAll("style[data-inspector]").forEach((s) => s.remove());
  });
  const entries: EvidenceEntry[] = [];
  const record = { entries: () => entries, subscribe: () => () => {}, sessionId: "p1-test" };
  const header = () => document.body.textContent ?? "";

  it("without the chooser: as before", () => {
    inspector = mountInspector({ record, engine: null, sim: "flooding-model" });
    expect(header()).toContain("Live session · page none · 0 entries · no engine for this simulation");
    expect(header()).not.toContain("flood chooser");
  });
  it("with the chooser: the header appends its file and count", () => {
    inspector = mountInspector({ record, engine: null, sim: "flooding-model", floodChooser: () => ({ name: "flood-demo-a2p1", fired: 1, total: 4 }) });
    expect(header()).toContain("Live session · page none · 0 entries · no engine for this simulation · flood chooser: replaying recorded proposals flood-demo-a2p1 (fired 1 of 4)");
  });
});
