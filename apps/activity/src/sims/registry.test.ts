import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEFAULT_SIM_KEY, SIM_KEYS, SIMS, simByKey } from "./index";
import { wildfireAdapter } from "./wildfire-model/adapter";

const LOCK = JSON.parse(readFileSync(new URL("../../../../upstream.lock.json", import.meta.url), "utf8")) as Record<string, unknown>;

describe("the simulation registry", () => {
  it("returns the wildfire adapter for wildfire-model", () => {
    const found = simByKey("wildfire-model");
    expect(found).toEqual({ ok: true, key: "wildfire-model", adapter: wildfireAdapter });
  });

  it("returns the wildfire adapter when no key is given", () => {
    expect(DEFAULT_SIM_KEY).toBe("wildfire-model");
    for (const none of [undefined, null]) {
      const found = simByKey(none);
      expect(found.ok).toBe(true);
      expect(found.ok && found.adapter).toBe(wildfireAdapter);
      expect(found.key).toBe("wildfire-model");
    }
    const noArgument = simByKey();
    expect(noArgument.ok && noArgument.adapter).toBe(wildfireAdapter);
  });

  it("gives an unknown key a result naming the key and listing the known keys", () => {
    const found = simByKey("nope");
    // Plan 022, unit ER2 (named edit, P11: "registry.test.ts (five keys)"): the Evolution Readiness key joins, before the
    // Lab. Old values: known ["wildfire-model", "flooding-model", "connected-bio-spaces", "lab"]; message 'Unknown
    // simulation "nope". Known simulations: wildfire-model, flooding-model, connected-bio-spaces, lab.'.
    expect(found).toEqual({
      ok: false,
      key: "nope",
      known: ["wildfire-model", "flooding-model", "connected-bio-spaces", "evolution-readiness", "lab"],
      message: 'Unknown simulation "nope". Known simulations: wildfire-model, flooding-model, connected-bio-spaces, evolution-readiness, lab.',
    });
  });

  it("treats an empty key, and a key that is an Object property name, as unknown", () => {
    for (const key of ["", "constructor", "toString", "__proto__"]) {
      const found = simByKey(key);
      expect(found.ok, key).toBe(false);
      expect(found.key).toBe(key);
      expect(!found.ok && found.message).toContain(`"${key}"`);
    }
  });

  it("keys every adapter by its own key, and every key is an entry of upstream.lock.json", () => {
    expect(SIM_KEYS).toEqual(Object.keys(SIMS));
    for (const key of SIM_KEYS) {
      expect(SIMS[key]!.key).toBe(key);
      expect(Object.keys(LOCK)).toContain(key);
    }
  });
});
