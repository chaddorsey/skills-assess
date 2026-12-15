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
import { startersOn } from "./features/words-box";
import { openStatementsOn } from "./features/open-statements";
import { nextPageOn } from "./features/page-change";
import { questionOn } from "./features/question-switch";
import { certaintyOn } from "./features/statement";
import { notebookOn } from "./features/notebook";
import { proveOn } from "./features/prove-switch";
// Plan 024, round 4, CM-Q2 (unit AP4): cmm=1 in flood's profile.
import { cmmOn } from "./features/cmm-switch";
import { storyboardOn } from "./storyboard/switch";
import { companionChoice, readSwitch } from "./features/companion";
import { introOn } from "./evidence/intro-sequence";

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
    // Plan 019, unit DF3 (proposed named edit; was "?engine=causal&claims=1&triads=1&family=1").
    // Plan 020, unit PA2 (named edit): drafts=1 is out of every profile (the owner: "Can be off, actually"). Was ending "&drafts=1".
    // Plan 025, "Owner's answers after round 6" (unit SB-I, named edit; was ending "&starters=1"): the owner, "go with B for wildfire
    // and approve 1&2.", adds notebook=1 and storyboard=1 after starters.
    // Plan 019, unit AM1 (named edit; the plan's amendment of 2026-12-11, "the About this model modals"; the owner: "they need images"): pictures=1 appended after storyboard=1. Was ending "&storyboard=1".
    // Plan 020, unit WF5 (named edit; plan 020 "The owner approves building WF4's recommended package (2026-12-11, verbatim)": "Please do, yes."): cards=1 appended after pictures=1. Was ending "&pictures=1".
    // Plan 030 WA (named edit; the owner's round-10 WP-default = on): intro=1 appended last. Was ending "&cards=1".
    // Plan 031 iteration 2, I2-P1 (named edit): next=1 appended last (features/next-point.ts). Was ending "&intro=1".
    // Plan 031, unit W3 (named edit; the owner, "Turn on wildfire tour by default."): tour=1 appended last. Was ending "&next=1".
    // Plan 031, unit W1 (named edit): question=1 and context=1 appended after tour=1. Was ending "&tour=1".
    // Plan 031 unit M (M1, named edit): cmm=1 appended last. Was ending "&context=1".
    expect(w.search).toBe("?engine=causal&claims=1&triads=1&family=1&ask=1&revisit=1&glosses=1&resources=1&starters=1&notebook=1&storyboard=1&pictures=1&cards=1&intro=1&next=1&tour=1&question=1&context=1&cmm=1");
  });
  it("the profile's contents, as plan 018's amendment (unit DF1) lists them", () => {
    // Plan 020, unit PA2 (named edit; was with facts: "1", tiers: "1" after statements, and no question): facts and
    // tiers are implied by situations=1 (features/situations-implies.ts); question=1 appended (the owner's fix 5).
    expect(Object.fromEntries(DEFAULTS_PROFILE["flooding-model"]!)).toEqual({
      claims: "1", statements: "1", situations: "1", ask: "1", revisit: "1", glosses: "1",
      // Plan 020, unit PA2 (named edit): drafts=1 is out of every profile (the owner: "Can be off, actually"). Was with drafts: "1" after triads.
      resources: "1", "flood-ladder": "1", triads: "1", open: "1", family: "1",
      // Plan 019, unit DF3 (proposed named edit; was: the list ending at family).
      starters: "1", "open-statements": "1", nextpage: "1",
      // Unit G5 (owner, 2026-12-08: "Re: the farther-above question collapse until a student opens it, then turn it on by default."; was: the list ending at nextpage).
      attach: "1",
      question: "1",
      // Plan 020, unit CX2 (named edit; was: the list ending at question): the owner, 2026-12-09, "CX-on".
      context: "1",
      // Plan 021, unit OX5 (named edit; OX-D1 (a); was: the list ending at context, after the merge with CX2): notebook,
      // prove and the Lab companion.
      // Plan 024, round 4, CM-Q2 (unit AP4, named edit; was prove: "1"): cmm=1 replaces prove=1 in place.
      notebook: "1", cmm: "1", companion: "lab:a2p5,lab:a3p2",
      // Plan 020, unit AP2 (named edit; was: the list ending at companion): the owner's round 2, "put `fade=1` in flood's profile".
      fade: "1",
      // Plan 024, round 4, FR-tour (unit AP4, named edit; was: the list ending at fade): the owner, "Add tour=1 to flood's default settings".
      tour: "1",
      // Plan 025, round 5, SB-profile (unit SB-G, named edit; was: the list ending at tour): storyboard=1 in flood's profile.
      storyboard: "1",
      // Plan 019, unit AM1 (named edit; the plan's amendment of 2026-12-11, "the About this model modals"; the owner: "they need images"): pictures=1 appended. Was: the list ending at storyboard.
      pictures: "1",
      // Plan 030 EA (named edit; the owner's round-5 R5-merge, "Merge and leave intro=1 on for testing"): intro=1 appended last. Was ending at "pictures".
      intro: "1",
      // Plan 031 iteration 2, I2-P1 (named edit): next=1 appended last (features/next-point.ts). Was ending at "intro".
      next: "1",
    });
    // Plan 019, unit DF3 (proposed named edit; was { engine: "causal", claims: "1", triads: "1", family: "1" }).
    expect(Object.fromEntries(DEFAULTS_PROFILE["wildfire-model"]!)).toEqual({
      // Plan 020, unit PA2 (named edit): drafts=1 is out of every profile (the owner: "Can be off, actually"). Was ending drafts: "1".
      engine: "causal", claims: "1", triads: "1", family: "1", ask: "1", revisit: "1", glosses: "1", resources: "1", starters: "1",
      // Plan 025, "Owner's answers after round 6" (unit SB-I, named edit; was: the list ending at starters): option B, "go with B for wildfire".
      notebook: "1", storyboard: "1",
      // Plan 019, unit AM1 (named edit; the plan's amendment of 2026-12-11, "the About this model modals"; the owner: "they need images"): pictures=1 appended. Was: the list ending at storyboard.
      pictures: "1",
      // Plan 020, unit WF5 (named edit; plan 020 "The owner approves building WF4's recommended package (2026-12-11, verbatim)": "Please do, yes."): cards=1 appended after pictures=1. Was: the list ending at pictures.
      cards: "1",
      // Plan 030 WA (named edit; the owner's round-10 WP-default = on): intro=1 appended last. Was: the list ending at cards.
      intro: "1",
      // Plan 031 iteration 2, I2-P1 (named edit): next=1 appended last (features/next-point.ts). Was ending at "intro".
      next: "1",
      // Plan 031, unit W3 (named edit; the owner, "Turn on wildfire tour by default."): tour=1 appended. Was ending at "next".
      tour: "1",
      // Plan 031, unit W1 (named edit; the owner, "Add questions and slides to wildfire and use for pills."): question=1 and
      // context=1 appended. Was ending at "tour".
      question: "1", context: "1",
      // Plan 031 unit M (M1, named edit; the owner, 2026-12-15: "build for wildfire and evo, but not for Lab"): cmm=1
      // appended. Was ending at "context".
      cmm: "1",
    });
    // Off: signs=1, model=, script=, opening= (and everything else not listed). Plan 020, unit PA2: and facts, tiers
    // (implied by situations=1) and certainty (retired), in no profile.
    // Plan 024, round 4, FR-tour (unit AP4, named edit; was with "tour" in this list for every profile): tour=1 is in
    // flood's profile, so "tour" is checked here only for wildfire and the Lab.
    // Plan 028, unit AP2 (named edit; was "tour" checked for every profile but flood's): tour=1 is in evo's profile too.
    // Plan 031, unit W3 (named edit; was "tour" checked for wildfire too): the owner lifted FR-tour's flood-only ruling for
    // wildfire ("Turn on wildfire tour by default."), so "tour" is checked here only for the Lab.
    for (const [sim, rows] of Object.entries(DEFAULTS_PROFILE)) {
      // Plan 031, unit K (K1; named edit; was "tour" checked for the Lab): the owner's "1) Yes" puts tour=1 in the Lab's profile too.
      for (const [k] of rows) expect([...(sim === "flooding-model" || sim === "evolution-readiness" || sim === "wildfire-model" || sim === "lab" ? [] : ["tour"]), "signs", "model", "script", "opening", "affordance", "inspect", "sim", "page", "facts", "tiers", "certainty"]).not.toContain(k);
    }
  });
});

describe("every switch in the profile reads the merged value", () => {
  // Plan 024, round 4, FR-tour (unit AP4, named edit; was "signs, tour stay off" and tourOn false): tour=1 is in flood's profile.
  it("flood: each parse function sees its switch on (tour too, plan 024 AP4); signs stays off", () => {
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
    expect(draftsOn(s)).toBe(false); // PA2 named edit: drafts=1 out of every profile (was true)
    expect(parseFamily(q(s).get("family")!)).toEqual(parseFamily("1"));
    expect(floodSignsOn(s)).toBe(false);
    expect(signsOn(s)).toBe(false);
    expect(tourOn(s)).toBe(true); // Plan 024, round 4, FR-tour (unit AP4, named edit; was false): tour=1 in flood's profile
    // Plan 024, round 4, CM-Q2 (unit AP4, added): cmm=1, and no prove=1, so the page presents a counterclaim as Change my mind.
    expect(cmmOn(s)).toBe(true);
    expect(proveOn(s)).toBe(false);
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
    // Plan 019, unit DF3 (proposed named edit; was false): drafts=1 is OD13's.
    expect(draftsOn(s)).toBe(false); // PA2 named edit: drafts=1 out of every profile (was true)
    expect(signsOn(s)).toBe(false);
    // Plan 030 WA (added; the owner's round-10 WP-default = on): intro reads as on from the profile; intro=0 turns it off.
    expect(introOn(s)).toBe(true);
    const introOff = mergeDefaults("?page=a2p5&intro=0", "wildfire-model", ON);
    expect(introOff.added).not.toContain("intro=1");
    expect(introOn(introOff.search)).toBe(false);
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

// Plan 019, unit DF3 (added cases; the cases above are DF1's and DF2's). OD13's best guess ("Proceed on the guess: yes
// for internal testing"), OD13 amended (plan 019 section 6a: open-statements=1 and nextpage=1 join flood's profile),
// and plan 016 OL10 (a Lab entry, after L9). Each profile is the earlier one with the DF3 switches appended, in order.
describe("plan 019 DF3: the profile gains exactly OD13's switches and the Lab's entry", () => {
  // Plan 020, unit PA2 (named edit; was DF1's list with "facts", "tiers" after "statements"): implied by situations=1.
  const DF1_FLOOD = [
    // Plan 020, unit PA2 (named edit): drafts=1 is out of every profile (the owner: "Can be off, actually"). Was with "drafts" after "triads".
    "claims", "statements", "situations", "ask", "revisit", "glosses", "resources", "flood-ladder", "triads", "open", "family",
  ];
  const DF2_WILDFIRE = ["engine", "claims", "triads", "family"];
  const keys = (sim: string) => DEFAULTS_PROFILE[sim]!.map(([k]) => k);
  const all = (sim: string) => DEFAULTS_PROFILE[sim]!.map(([k, v]) => `${k}=${v}`);

  it("flood: DF1's switches, then starters, open-statements, nextpage", () => {
    // Unit G5 (owner, 2026-12-08: "Re: the farther-above question collapse until a student opens it, then turn it on by default.";
    // was [...DF1_FLOOD, "starters", "open-statements", "nextpage"] and slice(-3) ["starters=1", "open-statements=1",
    // "nextpage=1"]): attach=1 appended after DF3's switches.
    // Plan 020, unit PA2 (named edit; was ending at "attach" / slice(-4)): question=1 appended (the owner's fix 5).
    // Plan 020, unit CX2 (named edit; was ending at "question" / slice(-5)): context=1 appended (the owner, 2026-12-09, "CX-on").
    // Plan 021, unit OX5 (named edit; OX-D1 (a); was ending at "context" / slice(-6) ending "context=1", after the merge
    // with CX2): notebook, prove and companion appended after CX2's context.
    // Plan 020, unit AP2 (named edit; was ending at "companion" / slice(-9) ending "companion=lab:a2p5,lab:a3p2"): fade
    // appended (the owner's round 2, "put `fade=1` in flood's profile").
    // Plan 024, round 4, CM-Q2 and FR-tour (unit AP4, named edit; was "prove" in place of "cmm", ending at "fade" /
    // slice(-10) ending "fade=1"): cmm=1 replaces prove=1 in place; tour=1 appended after fade.
    // Plan 025, round 5, SB-profile (unit SB-G, named edit; was ending at "tour" / slice(-11) ending "tour=1"):
    // storyboard=1 appended after tour.
    // Plan 019, unit AM1 (named edit; the plan's amendment of 2026-12-11, "the About this model modals"; the owner: "they need images"): pictures appended after storyboard. Was ending at "storyboard" / slice(-12) ending "storyboard=1".
    // Plan 030 EA (named edit; the owner's round-5 R5-merge, "Merge and leave intro=1 on for testing"): intro=1 appended last. Was ending at "pictures".
    // Plan 031 iteration 2, I2-P1 (named edit): next=1 appended last (features/next-point.ts). Was ending at "intro" / slice(-14) ending "intro=1".
    expect(keys("flooding-model")).toEqual([...DF1_FLOOD, "starters", "open-statements", "nextpage", "attach", "question", "context", "notebook", "cmm", "companion", "fade", "tour", "storyboard", "pictures", "intro", "next"]);
    expect(all("flooding-model").slice(-15)).toEqual(["starters=1", "open-statements=1", "nextpage=1", "attach=1", "question=1", "context=1", "notebook=1", "cmm=1", "companion=lab:a2p5,lab:a3p2", "fade=1", "tour=1", "storyboard=1", "pictures=1", "intro=1", "next=1"]);
  });
  it("wildfire: DF2's switches, then ask, revisit, glosses, resources, starters, drafts; not open-statements, nextpage, situations", () => {
    // Plan 020, unit PA2 (named edit): drafts=1 is out of every profile (the owner: "Can be off, actually"). Was ending "drafts" / slice(-6) ending "drafts=1".
    // Plan 025, "Owner's answers after round 6" (unit SB-I, named edit; was ending "starters" / slice(-5) ending "starters=1"):
    // notebook=1 and storyboard=1 appended after starters ("go with B for wildfire").
    // Plan 019, unit AM1 (named edit; the plan's amendment of 2026-12-11, "the About this model modals"; the owner: "they need images"): pictures appended after storyboard. Was ending at "storyboard" / slice(-7) ending "storyboard=1".
    // Plan 020, unit WF5 (named edit; plan 020 "The owner approves building WF4's recommended package (2026-12-11, verbatim)": "Please do, yes."): cards=1 appended after pictures=1. Was ending at "pictures" / slice(-8) ending "pictures=1".
    // Plan 030 WA (named edit; the owner's round-10 WP-default = on): intro=1 appended last. Was ending at "cards" / slice(-9) ending "cards=1".
    // Plan 031 iteration 2, I2-P1 (named edit): next=1 appended last (features/next-point.ts). Was ending at "intro" / slice(-10) ending "intro=1".
    // Plan 031, unit W3 (named edit): tour=1 appended last. Was ending at "next" / slice(-11) ending "next=1".
    // Plan 031, unit W1 (named edit): question=1 and context=1 appended after tour=1. Was ending at "tour" / slice(-12) ending "tour=1".
    // Plan 031 unit M (M1, named edit): cmm=1 appended. Was ending at "context" / slice(-14) ending "context=1".
    expect(keys("wildfire-model")).toEqual([...DF2_WILDFIRE, "ask", "revisit", "glosses", "resources", "starters", "notebook", "storyboard", "pictures", "cards", "intro", "next", "tour", "question", "context", "cmm"]);
    expect(all("wildfire-model").slice(-15)).toEqual(["ask=1", "revisit=1", "glosses=1", "resources=1", "starters=1", "notebook=1", "storyboard=1", "pictures=1", "cards=1", "intro=1", "next=1", "tour=1", "question=1", "context=1", "cmm=1"]);
    for (const k of ["open-statements", "nextpage", "situations", "open"]) expect(keys("wildfire-model")).not.toContain(k);
  });
  it("the Lab (OL10): family=1 and the switches whose capability row is on-capable for the Lab, each in flood's profile", () => {
    // Unit G2d (owner's best-guess instruction 2026-12-07; was ["claims=1", "statements=1", "facts=1", "tiers=1", "flood-ladder=1", "drafts=1", "family=1"]).
    // Plan 020, unit PA2 (named edit; was with "facts=1", "tiers=1" after "statements=1"): implied by situations=1.
    // Plan 020, unit PA2 (named edit): drafts=1 is out of every profile (the owner: "Can be off, actually"). Was with "drafts=1" after "flood-ladder=1".
    // Plan 030 BR (named edit; was ending at "situations=1"): the owner's "Yes, add the notebook to the Lab's profile".
    // Plan 030 LB2 (named edit; was ending at "notebook=1"): the owner's LB-default = after-bring-back, with LB-bring-back
    // = run-end: intro=1 appended last (the arc's points only; the Lab has no intro triads).
    // Plan 031 iteration 2, I2-P1 (named edit): next=1 appended last (features/next-point.ts). Was ending at "intro=1".
    // Plan 031, unit W2 and W6 (named edit; was ending at "next=1"): question=1 (the owner, "Fine with pointing Lab at the
    // approved questions.") and back=1 (the "Back to the Activity" control, the Lab's own: not in flood's profile) appended.
    // Plan 031, unit K (K1; named edit; was ending at "back=1"): tour=1 and glosses=1 appended (the owner's "1) Yes"; the Lab's tour and its three
    // first-use glosses on by default).
    expect(all("lab")).toEqual(["claims=1", "statements=1", "flood-ladder=1", "family=1", "ask=1", "revisit=1", "starters=1", "situations=1", "notebook=1", "intro=1", "next=1", "question=1", "back=1", "tour=1", "glosses=1"]);
    for (const k of keys("lab").filter((x) => x !== "back")) expect(keys("flooding-model")).toContain(k);
    // Unit G2d (owner's best-guess instruction 2026-12-07; was ["situations", "triads", "ask", "revisit", "starters", "open", "open-statements", "nextpage", "glosses", "resources"]).
    // Plan 031, unit K (K1; named edit; was with "glosses" in this list): glosses=1 is in the Lab's profile.
    for (const k of ["triads", "open", "open-statements", "nextpage", "resources"]) {
      expect(keys("lab")).not.toContain(k);
    }
  });
  // Plan 028, unit AP2 (named edit; was "only wildfire, flood and the Lab ...", the three keys): + Evolution Readiness.
  it("only wildfire, flood, the Lab and Evolution Readiness have an entry (Connected Bio none)", () => {
    expect(Object.keys(DEFAULTS_PROFILE).sort()).toEqual(["evolution-readiness", "flooding-model", "lab", "wildfire-model"]);
  });
  it("no test switch is in any profile: signs, tour, inspect (plan 018 DF1: signs=1 'TEST SWITCH, never default')", () => {
    for (const sim of Object.keys(DEFAULTS_PROFILE)) {
      // Plan 020, unit PA2 (named edit; was with "question" in this list for every profile): question=1 is now in
      // flood's profile (the owner's fix 5), so it is checked only for wildfire and the Lab. FD1's fade stays in no
      // profile. Plan 020, unit CX2 (named edit; was with "context" for every profile): context=1 is now in flood's
      // profile (the owner, 2026-12-09, "CX-on"), so it is checked only for wildfire and the Lab.
      // Plan 021, unit OX5 (named edit; was with "companion", "notebook" and "prove" in this list for every profile):
      // OX-D1 (a) puts the three in flood's profile, so they are checked only for wildfire and the Lab.
      // Plan 020, unit AP2 (named edit; was with "fade" in this list for every profile): the owner's round 2 puts fade=1 in
      // flood's profile, so it is checked only for wildfire and the Lab.
      // Plan 024, round 4 (unit AP4, named edit; was "tour" for every profile and "prove" only for wildfire and the Lab):
      // FR-tour puts tour=1 in flood's profile, so it is checked only for wildfire and the Lab; CM-Q2 takes prove=1 out
      // of flood's profile (cmm=1 in its place), so "prove" is checked for every profile and "cmm" for wildfire and the Lab.
      // Plan 025, "Owner's answers after round 6" (unit SB-I, named edit; was "notebook" checked for wildfire too): option B puts
      // notebook=1 in wildfire's profile, so "notebook" is checked only for the Lab.
      // Plan 028, unit AP2 (named edit; was the flood-only list for every other profile): evo's profile holds tour,
      // question and context (and notebook), as flood's does; it holds no companion, cmm or fade.
      // Plan 031, unit W3 (named edit; was wildfire with the Lab's list, "tour" included): wildfire's profile holds tour=1.
      // Plan 031, unit W2 (named edit; was the Lab with "question" in its list): the Lab's profile holds question=1.
      // Plan 031, unit W1 (named edit; was wildfire with "question", "context" in its list): wildfire's profile holds both.
      // Plan 031, unit K (K1; named edit; was the Lab with "tour" in its list): the Lab's profile holds tour=1.
      // Plan 031 unit M (M1; named edit; was evo and wildfire with "cmm" in their lists): both profiles hold cmm=1 (the
      // owner: "build for wildfire and evo, but not for Lab"); the Lab's list keeps "cmm".
      const floodLike = sim === "flooding-model" ? [] : sim === "evolution-readiness" ? ["companion", "fade"] : sim === "wildfire-model" ? ["companion", "fade"] : ["context", "companion", "cmm", "fade"];
      // Plan 030 BR (named edit; was `...(sim === "lab" ? ["notebook"] : [])` at the end): the owner put notebook=1 in the
      // Lab's profile, so "notebook" is checked for no profile here.
      for (const k of ["signs", "inspect", "affordance", "model", "script", "opening", "certainty", "nextbutton", "sim", "page", "dispute", "prove", ...floodLike]) {
        expect([sim, k, keys(sim).includes(k)]).toEqual([sim, k, false]);
      }
    }
  });
  // Plan 024, round 4, FR-tour (unit AP4, named edit; was "signs and tour stay off" and tourOn(s) false).
  it("flood: the new switches read as on from the merged parameters (tour too, plan 024 AP4); signs stays off", () => {
    const s = mergeDefaults("?sim=flooding-model&page=a2p1", "flooding-model", ON).search;
    expect(startersOn(s)).toBe(true);
    expect(openStatementsOn(s)).toBe(true);
    expect(nextPageOn(s)).toBe(true);
    expect(signsOn(s)).toBe(false);
    expect(tourOn(s)).toBe(true);
    // The URL still wins: nextpage=0 and open-statements= turn them off.
    const off = mergeDefaults("?sim=flooding-model&page=a2p1&nextpage=0&open-statements=", "flooding-model", ON).search;
    expect(nextPageOn(off)).toBe(false);
    expect(openStatementsOn(off)).toBe(false);
  });
  it("wildfire: the new switches read as on; situations, open-statements, nextpage, signs stay off", () => {
    const s = mergeDefaults("?page=a2p5", "wildfire-model", ON).search;
    expect(floodAskOn(s)).toBe(true);
    expect(floodRevisitOn(s)).toBe(true);
    expect(glossesOn(s)).toBe(true);
    expect(resourcesOn(s)).toBe(true);
    expect(startersOn(s)).toBe(true);
    expect(draftsOn(s)).toBe(false); // PA2 named edit: drafts=1 out of every profile (was true)
    expect(floodSituationsOn(s)).toBe(false);
    expect(openStatementsOn(s)).toBe(false);
    expect(nextPageOn(s)).toBe(false);
    expect(signsOn(s)).toBe(false);
  });
  it("the Lab: its switches read as on from the merged parameters; the rest stay off", () => {
    const s = mergeDefaults("?sim=lab&page=a2p5", "lab", ON).search;
    // Unit G2d (owner's best-guess instruction 2026-12-07; was "?sim=lab&page=a2p5&claims=1&statements=1&facts=1&tiers=1&flood-ladder=1&drafts=1&family=1").
    // Plan 020, unit PA2 (named edit; was with "&facts=1&tiers=1" after "&statements=1"): implied by situations=1, so
    // floodFactsOn and floodTiersOn below still read true.
    // Plan 020, unit PA2 (named edit): drafts=1 is out of every profile (the owner: "Can be off, actually"). Was with "&drafts=1" after "&flood-ladder=1".
    // Plan 030 BR (named edit; was ending at "&situations=1"): + "&notebook=1" (the owner, 2026-12-11).
    // Plan 030 LB2 (named edit; was ending at "&notebook=1"): + "&intro=1" (the owner's LB-default, round 8).
    // Plan 031 iteration 2, I2-P1 (named edit): next=1 appended last (features/next-point.ts). Was ending "&intro=1".
    // Plan 031, unit W2 and W6 (named edit): question=1 and back=1 appended last. Was ending "&next=1".
    // Plan 031, unit K (K1; named edit): tour=1 and glosses=1 appended last. Was ending "&back=1".
    expect(s).toBe("?sim=lab&page=a2p5&claims=1&statements=1&flood-ladder=1&family=1&ask=1&revisit=1&starters=1&situations=1&notebook=1&intro=1&next=1&question=1&back=1&tour=1&glosses=1");
    // Plan 030 LB2 (added): intro reads as on from the profile, and intro=0 in the address turns it off.
    expect(introOn(s)).toBe(true);
    const introOff = mergeDefaults("?sim=lab&page=a2p5&intro=0", "lab", ON);
    expect(introOff.added).not.toContain("intro=1");
    expect(introOn(introOff.search)).toBe(false);
    expect(claimsOn(s)).toBe(true);
    expect(floodStatementsOn(s)).toBe(true);
    expect(floodFactsOn(s)).toBe(true);
    expect(floodTiersOn(s)).toBe(true);
    expect(floodLadderOn(s)).toBe(true);
    expect(draftsOn(s)).toBe(false); // PA2 named edit: drafts=1 out of every profile (was true)
    expect(parseFamily(q(s).get("family")!)).toEqual(parseFamily("1"));
    // Unit G2d (owner's best-guess instruction 2026-12-07; was false for each of floodSituationsOn, floodAskOn, floodRevisitOn, startersOn).
    expect(floodSituationsOn(s)).toBe(true);
    expect(triadsOn(s)).toBe(false);
    expect(floodAskOn(s)).toBe(true);
    expect(floodRevisitOn(s)).toBe(true);
    expect(startersOn(s)).toBe(true);
    expect(signsOn(s)).toBe(false);
    // Plan 031, unit K (K1; named edit; was false): tour=1 is in the Lab's profile (the owner's "1) Yes").
    expect(tourOn(s)).toBe(true);
    // Off is still byte-identical for the Lab.
    expect(mergeDefaults("?sim=lab&page=a2p5", "lab", OFF).search).toBe("?sim=lab&page=a2p5");
  });
});

// Plan 020, unit PA2 (added cases; docs/completion/020-PA2.md): the owner's fix 5 ("And do 5's suggestions.").
describe("plan 020 PA2: question in flood's profile; facts and tiers implied by situations; signs and certainty retired", () => {
  it("flood's profile gives question=1 and no facts or tiers; the merged parameters still read facts and tiers on", () => {
    const m = mergeDefaults("?sim=flooding-model&page=a3p4", "flooding-model", ON);
    expect(m.added).toContain("question=1");
    expect(m.added).not.toContain("facts=1");
    expect(m.added).not.toContain("tiers=1");
    expect(questionOn(m.search)).toBe(true);
    expect(floodFactsOn(m.search)).toBe(true);
    expect(floodTiersOn(m.search)).toBe(true);
  });
  it("a URL that names facts or tiers still decides it, with or without situations=1", () => {
    expect(floodFactsOn("?facts=1")).toBe(true);
    expect(floodTiersOn("?tiers=1")).toBe(true);
    expect(floodFactsOn("?situations=1")).toBe(true);
    expect(floodTiersOn("?situations=1")).toBe(true);
    for (const s of ["?situations=1&facts=0", "?situations=1&facts=", "?facts=0", "", "?situations=0", "?situations=true"]) expect(floodFactsOn(s), s).toBe(false);
    for (const s of ["?situations=1&tiers=0", "?situations=1&tiers=", "?tiers=0", "", "?situations=0"]) expect(floodTiersOn(s), s).toBe(false);
    // The profile on, the URL naming facts=0: the URL wins (the merge appends nothing for a named key).
    const off = mergeDefaults("?sim=flooding-model&page=a2p1&facts=0", "flooding-model", ON).search;
    expect(floodFactsOn(off)).toBe(false);
    expect(floodTiersOn(off)).toBe(true);
  });
  it("signs=1 and certainty=1 are inert: off for every URL, with or without the profile", () => {
    for (const s of ["?signs=1", "?sim=flooding-model&signs=1&family=1", mergeDefaults("?signs=1", "flooding-model", ON).search]) {
      expect(floodSignsOn(s), s).toBe(false);
      expect(signsOn(s), s).toBe(false);
    }
    for (const s of ["?certainty=1", "?page=a2p5&engine=causal&certainty=1", mergeDefaults("?certainty=1", "wildfire-model", ON).search]) expect(certaintyOn(s), s).toBe(false);
  });
});

// Plan 021, unit OX5 (added cases; docs/completion/021-OX5.md): OX-D1 (a) and OX-D10 (a), the owner's best guesses
// (2026-12-09, "All other OX decisions take their best guess"): notebook=1, prove=1 and companion=lab:a2p5,lab:a3p2 in
// flood's profile; the companion read only on the open page (silent elsewhere).
describe("plan 021 OX5: notebook, prove and the Lab companion in flood's profile", () => {
  it("flood's profile gives notebook=1, prove=1 and companion=lab:a2p5,lab:a3p2, last, and each reads as on", () => {
    const m = mergeDefaults("?sim=flooding-model&page=open", "flooding-model", ON);
    // Plan 020, unit AP2 (named edit; was slice(-3)): fade=1 is appended after them.
    // Plan 024, round 4, CM-Q2 and FR-tour (unit AP4, named edit; was slice(-4, -1) and "prove=1", proveOn true): cmm=1
    // in prove's place, and tour=1 appended after fade=1; prove=1 is no longer added.
    // Plan 025, round 5, SB-profile (unit SB-G, named edit; was slice(-5, -2)): storyboard=1 appended after tour=1.
    // Plan 019, unit AM1 (named edit; the plan's amendment of 2026-12-11, "the About this model modals"; the owner: "they need images"): pictures=1 appended after storyboard=1. Was slice(-6, -3).
    // Plan 030 EA (named edit; was slice(-7, -4)): intro=1 appended last.
    // Plan 031 iteration 2, I2-P1 (named edit): next=1 appended last (features/next-point.ts). Was slice(-8, -5).
    expect(m.added.slice(-9, -6)).toEqual(["notebook=1", "cmm=1", "companion=lab:a2p5,lab:a3p2"]);
    expect(notebookOn(m.search)).toBe(true);
    expect(proveOn(m.search)).toBe(false);
    expect(cmmOn(m.search)).toBe(true);
    expect(readSwitch(m.search)).toEqual({ on: true, ok: true, wanted: [{ sim: "lab", page: "a2p5" }, { sim: "lab", page: "a3p2" }] });
    // The URL still wins.
    const off = mergeDefaults("?sim=flooding-model&page=open&notebook=&prove=0&companion=lab:a2p5", "flooding-model", ON).search;
    expect(notebookOn(off)).toBe(false);
    expect(proveOn(off)).toBe(false);
    expect(new URLSearchParams(off).getAll("companion")).toEqual(["lab:a2p5"]);
  });
  it("the open page with the profile: the Lab tab row, both setups, unmarked; on a2p1 (and every activity page) nothing and no refusal", () => {
    const flood = simByKey("flooding-model");
    if (!flood.ok) throw new Error("flood");
    const open = mergeDefaults("?sim=flooding-model&page=open", "flooding-model", ON).search;
    const c = companionChoice(open, flood.adapter, "open", (k) => simByKey(k));
    expect(c?.ok).toBe(true);
    if (c?.ok) expect(c.tabs.map((t) => [t.id, t.words.text, t.words.draft])).toEqual([["host", "Town model", false], ["lab:a2p5", "Water close-up: water table", false], ["lab:a3p2", "Water close-up: farm and pavement", false]]);
    for (const p of ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a4p7", "a5p2", "a5p4", "a5p5"]) {
      expect(companionChoice(mergeDefaults(`?sim=flooding-model&page=${p}`, "flooding-model", ON).search, flood.adapter, p, (k) => simByKey(k)), p).toBeNull();
    }
  });
  // Plan 030 BR (named edit; was titled "... (notebook: not in the Lab's)" and expected the Lab's profile NOT to contain
  // "notebook"): the owner, 2026-12-11, "Yes, add the notebook to the Lab's profile".
  it("not in wildfire's or the Lab's profile (notebook: in both since plan 030 BR)", () => {
    // Plan 024, round 4 (unit AP4, named edit; was ["notebook", "prove", "companion"]): and cmm, tour.
    // Plan 025, "Owner's answers after round 6" (unit SB-I, named edit; was "notebook" for wildfire too): option B puts notebook=1
    // in wildfire's profile; the Lab's is unchanged.
    // Plan 031, unit W3 (named edit; was "tour" in this list for wildfire too): wildfire's profile holds tour=1 (the owner,
    // "Turn on wildfire tour by default."); the Lab's does not.
    // Plan 031, unit K (K1; named edit; was "tour" checked for the Lab): the Lab's profile holds tour=1 (the owner's "1) Yes").
    // Plan 031 unit M (M1, named edit; was "cmm" checked for wildfire too): wildfire's profile holds cmm=1; the Lab's does not.
    for (const sim of ["wildfire-model", "lab"]) for (const k of ["prove", "companion", ...(sim === "lab" ? ["cmm"] : [])]) expect(DEFAULTS_PROFILE[sim]!.map(([x]) => x)).not.toContain(k);
    expect(DEFAULTS_PROFILE["lab"]!.map(([x]) => x)).toContain("tour");
    expect(DEFAULTS_PROFILE["wildfire-model"]!.map(([x]) => x)).toContain("tour");
    expect(DEFAULTS_PROFILE["lab"]!.map(([x]) => x)).toContain("notebook");
    expect(DEFAULTS_PROFILE["wildfire-model"]!.map(([x]) => x)).toContain("notebook");
  });
});

// Plan 025, unit SB-G (added case; docs/completion/025-SBG.md): round 5, SB-profile, the owner's best guess "yes".
describe("plan 025 SB-G: storyboard=1 in flood's profile only", () => {
  // Plan 025, "Owner's answers after round 6" (unit SB-I, named edit; was: wildfire's do not, toBe(false)): option B puts
  // storyboard=1 in wildfire's profile; the Lab's still does not.
  it("flood's and wildfire's merged parameters turn the storyboard on; the Lab's do not; the URL still wins", () => {
    expect(storyboardOn(mergeDefaults("?sim=flooding-model&page=a2p1", "flooding-model", ON).search)).toBe(true);
    expect(storyboardOn(mergeDefaults("?page=a2p5", "wildfire-model", ON).search)).toBe(true);
    expect(storyboardOn(mergeDefaults("?page=a2p5&storyboard=0", "wildfire-model", ON).search)).toBe(false);
    expect(storyboardOn(mergeDefaults("?page=a2p5", "wildfire-model", OFF).search)).toBe(false);
    expect(storyboardOn(mergeDefaults("?sim=lab&page=a2p5", "lab", ON).search)).toBe(false);
    expect(storyboardOn(mergeDefaults("?sim=flooding-model&page=a2p1&storyboard=0", "flooding-model", ON).search)).toBe(false);
    expect(storyboardOn(mergeDefaults("?sim=flooding-model&page=a2p1", "flooding-model", OFF).search)).toBe(false);
  });
});
