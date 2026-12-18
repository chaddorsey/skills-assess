// Plan 033, unit O2: the picture allowlist is closed, every file it names is committed, and every entry says what
// its picture shows.
import { existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { PICTURES, pictureById, pictureUrl } from "./allowlist";

const PUBLIC = fileURLToPath(new URL("../../public/", import.meta.url));

describe("the picture allowlist", () => {
  it("has at least one Wildfire and one Flood picture, each ID once", () => {
    expect(PICTURES.length).toBeGreaterThanOrEqual(4);
    expect(new Set(PICTURES.map((p) => p.id)).size).toBe(PICTURES.length);
    expect(PICTURES.some((p) => p.id.startsWith("wildfire-"))).toBe(true);
    expect(PICTURES.some((p) => p.id.startsWith("flood-"))).toBe(true);
  });

  it("every entry's file is committed under public/resource-media/, is a picture, and has alt text and a source", () => {
    for (const p of PICTURES) {
      expect(p.path, p.id).toMatch(/^resource-media\/(wildfire|flood)\/[^/]+\.(jpe?g|png|webp)$/);
      expect(existsSync(PUBLIC + p.path), p.path).toBe(true);
      expect(statSync(PUBLIC + p.path).size, p.path).toBeGreaterThan(1000);
      expect(p.alt.trim().length, p.id).toBeGreaterThanOrEqual(20);
      expect(p.alt, p.id).toBe(p.alt.trim());
      expect(p.source.trim(), p.id).not.toBe("");
      expect(pictureUrl(p)).toBe(`/${p.path}`);
    }
  });

  it("finds an entry by ID and nothing for an unknown one", () => {
    expect(pictureById("wildfire-two-forests")?.path).toBe("resource-media/wildfire/2typesofforest.jpg");
    expect(pictureById("no-such-picture")).toBeNull();
    expect(pictureById("")).toBeNull();
    expect(pictureById("resource-media/wildfire/2typesofforest.jpg")).toBeNull();
  });
});
