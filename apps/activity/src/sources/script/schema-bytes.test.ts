// schema.json must be buildScriptSchema() written out, byte for byte. The test in
// language.test.ts compares parsed JSON, which would not notice a change of key order,
// indentation or trailing newline; this one compares the bytes on disk (plan 004, S0;
// gate C). The serialisation is the repository's convention for generated schemas
// (engine/external/snapshot.test.ts writes snapshot.schema.json the same way): two-space
// JSON with one trailing newline.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildScriptSchema } from "./language";

const SCHEMA_PATH = new URL("./schema.json", import.meta.url);

function serialiseScriptSchema(): Buffer {
  return Buffer.from(JSON.stringify(buildScriptSchema(), null, 2) + "\n", "utf8");
}

describe("schema.json bytes", () => {
  it("are exactly buildScriptSchema() serialised (two-space JSON, one trailing newline)", () => {
    const onDisk = readFileSync(process.env.HAZBOT_SCHEMA_BYTES_PATH ?? SCHEMA_PATH);
    const built = serialiseScriptSchema();
    const firstDiff = (() => {
      const n = Math.min(onDisk.length, built.length);
      for (let i = 0; i < n; i++) if (onDisk[i] !== built[i]) return i;
      return onDisk.length === built.length ? -1 : n;
    })();
    expect(firstDiff, `first differing byte offset (on disk ${onDisk.length} bytes, built ${built.length} bytes)`).toBe(-1);
    expect(onDisk.equals(built)).toBe(true);
  });
});
