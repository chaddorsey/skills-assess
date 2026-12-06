// @vitest-environment jsdom
// Plan 018, unit DF1: the defaults profile (defaults.ts). Merge precedence (the URL wins), `defaults=off` and the
// build-time "off" byte-identical, and every switch in the profile read as on by its own parse function from the
// merged parameters; features that default their `search` read the merged parameters (pageSearch()).
import { afterEach, describe, expect, it } from "vitest";
import { DEFAULTS_PROFILE, defaultsChoice, mergeDefaults, pageSearch, setPageSearch } from "./defaults";
import { simByKey } from "./sims/index";
import { resolveFrame } from "./sim-frame";
import { chooseEngine, claimsOn, floodLadderOn } from "./features/engine";
import { floodAskOn, floodRevisitOn, floodSignsOn, floodSituationsOn, floodStatementsOn } from "./features/flood-statement";
import { floodFactsOn, floodTiersOn } from "./features/flood-facts";
import { glossesOn } from "./features/glosses";
import { resourcesOn } from "./features/resources";
import { draftsOn } from "./features/scaffold-words";
import { signsOn, triadsOn } from "./features/statement-family";
import { tourOn } from "./features/tour";
import { parseFamily } from "./features/family-port";
import { mountScript } from "./features/script";

const ON = { on: true, source: "build" } as const;
const OFF = { on: false, source: "build" } as const;
const q = (s: string) => new URLSearchParams(s);

afterEach(() => setPageSearch(null));

describe("defaultsChoice", () => {
  it("the URL's defaults=on|off wins over the build-time value", () => {
    expect(defaultsChoice("?defaults=on", "off")).toEqual({ on: true, source: "url" });
    expect(defaultsChoice("?defaults=off", undefined)).toEqual({ on: false, source: "url" });
    expect(defaultsChoice("?defaults=off", "on")).toEqual({ on: false, source: "url" });
  });
  it("without it, the build-time value: on unless exactly \"off\"", () => {
    expect(defaultsChoice("", undefined)).toEqual({ on: true, source: "build" });
    expect(defaultsChoice("?sim=flooding-model", "on")).toEqual({ on: true, source: "build" });
    expect(defaultsChoice("?sim=flooding-model", "off")).toEqual({ on: false, source: "build" });
    expect(defaultsChoice("?defaults=maybe", "off")).toEqual({ on: false, source: "build" });
    expect(defaultsChoice("?defaults=maybe", undefined)).toEqual({ on: true, source: "build" });
  });
});

describe("mergeDefaults: off is byte-identical", () => {
  const searches = [
    "",
    "?",
    "?sim=flooding-model&page=a2p1",
    "?page=a2p5&engine=causal&family=1&signs=1",
    "?sim=flooding-model&page=a2p1&claims=1&statements=1&facts=1&tiers=1&situations=1&ask=1&revisit=1&glosses=1&resources=1&flood-ladder=1&drafts=1&opening=beside",
    "?sim=flooding-model&page=a2p1&defaults=off&x=%20y+z",
  ];
  for (const s of searches) {
    it(`"${s}" with the build value off, and with defaults=off`, () => {
      const choice = defaultsChoice(s, "off");
      expect(mergeDefaults(s, simByKey(q(s).get("sim")).key, choice)).toEqual({ search: s, on: false, source: choice.source, added: [] });
      const withOff = s === "" || s === "?" ? "?defaults=off" : `${s}&defaults=off`;
      expect(mergeDefaults(withOff, "flooding-model", defaultsChoice(withOff, undefined)).search).toBe(withOff);
    });
  }
  it("an unknown simulation gets nothing, even with the profile on", () => {
    expect(mergeDefaults("?sim=nope", null, ON).search).toBe("?sim=nope");
    expect(mergeDefaults("?sim=connected-bio-spaces", "connected-bio-spaces", ON).search).toBe("?sim=connected-bio-spaces");
  });
});

describe("mergeDefaults: precedence", () => {
  it("appends only what the URL omits, keeping the URL's own text first", () => {
    const m = mergeDefaults("?sim=flooding-model&page=a2p1&claims=0&family=chick,rabbit", "flooding-model", ON);
    expect(m.search.startsWith("?sim=flooding-model&page=a2p1&claims=0&family=chick,rabbit&")).toBe(true);
    expect(q(m.search).getAll("claims")).toEqual(["0"]);
    // One family, the URL's: the profile's family=1 is not added beside it (so the family loads once).
    expect(q(m.search).getAll("family")).toEqual(["chick,rabbit"]);
    expect(m.added).not.toContain("family=1");
    expect(m.added).not.toContain("claims=1");
    expect(claimsOn(m.search)).toBe(false);
  });
  it("an empty value is a value the URL names (family= turns the family off)", () => {
    const m = mergeDefaults("?sim=flooding-model&family=", "flooding-model", ON);
    expect(q(m.search).getAll("family")).toEqual([""]);
  });
  it("the whole profile when the URL names nothing; each key once", () => {
    const f = mergeDefaults("?sim=flooding-model&page=a2p1", "flooding-model", ON);
    expect(f.added).toEqual(DEFAULTS_PROFILE["flooding-model"]!.map(([k, v]) => `${k}=${v}`));
    for (const [k] of DEFAULTS_PROFILE["flooding-model"]!) expect(q(f.search).getAll(k)).toHaveLength(1);
    const w = mergeDefaults("", "wildfire-model", ON);
    expect(w.search).toBe("?engine=causal&claims=1&triads=1&family=1");
  });
  it("the profile's contents, as plan 018's amendment (unit DF1) lists them", () => {
    expect(Object.fromEntries(DEFAULTS_PROFILE["flooding-model"]!)).toEqual({
      claims: "1", statements: "1", facts: "1", tiers: "1", situations: "1", ask: "1", revisit: "1", glosses: "1",
      resources: "1", "flood-ladder": "1", triads: "1", drafts: "1", open: "1", family: "1",
    });
    expect(Object.fromEntries(DEFAULTS_PROFILE["wildfire-model"]!)).toEqual({ engine: "causal", claims: "1", triads: "1", family: "1" });
    // Off: signs=1, model=, script=, opening= (and everything else not listed).
    for (const rows of Object.values(DEFAULTS_PROFILE)) {
      for (const [k] of rows) expect(["signs", "model", "script", "opening", "tour", "affordance", "inspect", "sim", "page"]).not.toContain(k);
    }
  });
});

describe("every switch in the profile reads the merged value", () => {
  it("flood: each parse function sees its switch on; signs, tour stay off", () => {
    const s = mergeDefaults("?sim=flooding-model&page=a2p1", "flooding-model", ON).search;
    expect(claimsOn(s)).toBe(true);
    expect(floodStatementsOn(s)).toBe(true);
    expect(floodFactsOn(s)).toBe(true);
    expect(floodTiersOn(s)).toBe(true);
    expect(floodSituationsOn(s)).toBe(true);
    expect(floodAskOn(s)).toBe(true);
    expect(floodRevisitOn(s)).toBe(true);
    expect(glossesOn(s)).toBe(true);
    expect(resourcesOn(s)).toBe(true);
    expect(floodLadderOn(s)).toBe(true);
    expect(triadsOn(s)).toBe(true);
    expect(draftsOn(s)).toBe(true);
    expect(parseFamily(q(s).get("family")!)).toEqual(parseFamily("1"));
    expect(floodSignsOn(s)).toBe(false);
    expect(signsOn(s)).toBe(false);
    expect(tourOn(s)).toBe(false);
    expect(q(s).get("model")).toBeNull();
    expect(q(s).get("opening")).toBeNull();
    // open=1: the open page resolves from the merged parameters, and not from the address alone.
    const open = mergeDefaults("?sim=flooding-model&page=open", "flooding-model", ON).search;
    expect(resolveFrame(open, simByKey)).toMatchObject({ ok: true, page: { id: "open" } });
    expect(resolveFrame("?sim=flooding-model&page=open", simByKey).ok).toBe(false);
    // Flood refuses engine=causal; the profile does not give it.
    const flood = simByKey("flooding-model");
    expect(chooseEngine(s, flood.ok ? flood.adapter : (null as never))).toEqual({ kind: "off" });
  });
  it("wildfire: the engine on, claims on (DF2), triads on, the family; no other flood switch", () => {
    const s = mergeDefaults("?page=a2p5", "wildfire-model", ON).search;
    const lookup = simByKey(null);
    expect(lookup.ok && lookup.key).toBe("wildfire-model");
    expect(chooseEngine(s, lookup.ok ? lookup.adapter : (null as never))).toMatchObject({ kind: "on" });
    expect(triadsOn(s)).toBe(true);
    expect(parseFamily(q(s).get("family")!)).toEqual(parseFamily("1"));
    expect(claimsOn(s)).toBe(true);
    expect(draftsOn(s)).toBe(false);
    expect(signsOn(s)).toBe(false);
  });
  it("pageSearch() is the merged value once set, the address's before; a feature's default reads it", () => {
    window.history.replaceState(null, "", "/?script=nope-address");
    expect(pageSearch()).toBe("?script=nope-address");
    setPageSearch("?script=nope-merged");
    expect(pageSearch()).toBe("?script=nope-merged");
    const feature = mountScript({ dispatch: () => ({ ok: true }) } as never, { subscribe: () => () => {} }, { key: "x", scripts: {} });
    expect(feature.name).toBe("nope-merged");
    window.history.replaceState(null, "", "/");
  });
});
