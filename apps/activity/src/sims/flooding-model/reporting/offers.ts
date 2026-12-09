// What a flood page offers, as data for reports (plan 010, unit C8). See
// wildfire-model/reporting/offers.ts for what an offer is. For reports only:
// nothing in the page, the engine, the record or the learner state imports it.
//
// Where each fact comes from:
//  - tabs, levees: the page's `params` in apps/activity/src/sims/flooding-model/pages.json.
//    `tabs` lists the side-panel tabs: a2p1 has [maps,graph]; a4p5 has
//    [maps,graph,gauge1,gauge2,gauge3]. `maxLevees` is "0" on a2p1 (no levee can
//    be placed) and "10" on a4p5. So: graph on both, gauge only where a gauge tab
//    is listed, levee (and the `levees` setting) only where maxLevees is above 0.
//  - statements: plan 010, unit C13 puts plan 007's statement card on flood
//    pages, but ONLY with the page switch `statements=1` (features/flood-statement.ts;
//    off by default). So the offer depends on the switch, as wildfire's
//    thinking box depends on `engine=causal`:
//      - `floodOffer(page)` (switch off, the default) lists no statement, as
//        before C13. Every flood record fixture was recorded with no card (the
//        switch did not exist), so this is the offer the C8 replay uses, and its
//        output is unchanged.
//      - `floodOffer(page, { statements: true })` lists "statements poseable
//        here": the rows of FLOOD_STATEMENTS whose `pages` name the page (the
//        page's posing rule, flood-statement.ts `floodPoseProblem`), with
//        `misconception` from the row's `nodeKind`.
//    With the switch off: no competing pair. With it on: the pairs of those
//    statements whose idea nodes compete, by `floodStatementsCompete`
//    (FLOOD_IDEA_NODES `competesWith`, plan 012 G5; the extractor's function).
//    Either way: no thinking box on these pages (the open page: below), unless the `thinking` switch is passed
//    (plan 019 G7, below).
//  - settings: rain amount, storm length, starting water level and the time
//    period, with their dimensions from ./dimensions.ts. NOT ESTABLISHED per
//    page: which of these the student can change on that page (they are the
//    model's own controls, embedded; pages.json holds presets and switches, not
//    control lists; the page title "Starting Water Level" on a2p6 hints that
//    a2p1 may not offer it). The offer says all four on every page.
//  - map-click, map-layer, permeability-layer, time-slider, pause: NOT
//    ESTABLISHED per page. They are controls of the embedded model that the
//    extractor reads events for (SimulationClicked, MapLayerChanged,
//    TimeSliderChanged, SimulationStopped); the offer says they are on every page.
//  - zones: false (flood has one map, no zones).
//
// Plan 019, unit G2e (the owner's "all recommendations" of 2026-12-07, item 1, "build it now";
// docs/completion/019-G2e.md): the OPEN page (`page=open&open=1`, plan 018 P2, decision D15), so a record written
// there can be rated (with no offer for `open`, `rate` throws on an item bearing on an indicator the offer gives no
// opportunity). Read from what the page really has:
//  - gauges and levees: contracts FLOOD_OPEN_PAGE_ROW (`displays` lists gauge1 to gauge3; `leveesMax` 10 on the
//    present map it opens on; none on the past map, which the offer, being one per page, does not split);
//  - settings: all five, time period included (the page's own Time Period buttons, between runs);
//  - thinking box: yes. The flood words box (features/flood-words.ts, F8: box "think", a run slot) is on the page
//    with `facts=1`, which is in flood's defaults profile (src/defaults.ts). NOT changed for the curriculum pages
//    (a2p1, a4p5 still say no box): that would move the replay (its records are on those pages);
//  - companions: the simulations the curriculum's K15 member (`companions.pages.open`, curricula/geo-flood-678)
//    puts beside the page: the Lab water model (`lab`). Written here as data, not imported (the curriculum module
//    reaches JSON, which the replay under Playwright refuses); a test checks it against the curriculum;
//  - statements (G2e follow-up, the coordinator's go on the recorded best guess): with `statements: true`, the
//    union over the page's maps of the statements of the curriculum pages that use each map (the curriculum's K13
//    member, curricula/geo-flood-678/open-pages.ts FLOOD_OPEN_PAGES, which F5's `open-statements=1` poses from;
//    in flood's defaults profile with statements=1). No statement's `pages` names `open` itself. Without the
//    switch: none, as every page.
//
// Plan 019, unit G7 (the owner's "And please draft the entries for the other flood pages", 2026-12-08,
// docs/completion/REVIEW-GUIDE-2026-12-08.md, last section; docs/completion/019-G7.md; review sheet
// docs/pedagogy/review/flood-offers-2026-12-08.md, PROPOSED, NOT APPROVED): the other seven curriculum pages, a1p7,
// a2p6, a3p4, a4p7, a5p2, a5p4 and a5p5, written exactly as a2p1 and a4p5 were (plan 010, unit C8):
//  - gauges from the page's `tabs` in pages.json (a gauge tab listed: every page but a1p7, whose tabs are
//    [maps,graph] as a2p1's); levees from its `maxLevees` (10 on a4p7 and a5p5, as a4p5; 0 on the other five);
//  - no thinking box (without the `thinking` switch, below) and no companions, as a2p1 and a4p5 (K15 puts the Lab
//    beside the open page only);
//  - settings, the other displays and statements by the same rules as every flood page (above). Not established
//    per page, as before: which settings the student can change. Measured by plan 018, unit M0
//    (docs/completion/018-M0.md): no curriculum page shows the Time Period buttons, yet `time-period` is listed on
//    every page, as on a2p1 and a4p5; it changes no opportunity (its dimension, materials, is also rain amount's).
//    Plan 020, unit PA2: a3p4 and a5p4 now show the Time Period buttons (pages.json `timePeriodButtons=true`), so on
//    those two pages the student can change the time period; their offers are unchanged (time-period was listed
//    already), and nothing here moved.
//  Owner's answers, 2026-12-08, verbatim: "1) yes; 2) c; 3) go with your guess" (REVIEW-GUIDE-2026-12-08.md, last
//  section): the seven offers APPROVED as drafted; C2 (a), time-period kept; C1 (c), built here: a `thinking` switch.
//  The words box (features/flood-words.ts, `thinking` entries with box "think") is on a page only with `facts=1`, a
//  page switch the record does not name, as `statements=1`. So, on every curriculum page:
//      - `floodOffer(page)` (switch off, the default; what the C8 replay uses, unchanged): no thinking box;
//      - `floodOffer(page, { thinking: true })`: the thinking box. The dashboard (reporting/dashboard/pipeline.ts)
//        passes it when the record holds a `thinking` entry on that page.
//  The open page's box stays on with or without the switch (G2e).
//
// Plan 020, unit RS3 (the owner's decisions review, round 2, 2026-12-09: RP-1 to RP-12 at their best guesses on
// docs/pedagogy/review/reporting-020-evidence-2026-12-09.md, whose "Offer" lines these are): three more switches,
// passed through to the offer's optional fields as `thinking` is (absent: off, the default, what the replay uses, so
// its offers are unchanged):
//  - `question`: "fixed" when the page shows the activity's question, "open" when the student writes or chooses one
//    (plan 020 CQ1, `question=1` and the curriculum's `questions` member);
//  - `notebook`: claims as cards (plan 020 CL1, `notebook=1`);
//  - `counterclaims`: the statements the counterclaim card can pose on the page (plan 020 PW1, `prove=1`; on the
//    page, `floodCounterable(page)`, which this module does not import: it reaches the engine's situation table).
//  The dashboard (reporting/dashboard/pipeline.ts `offerFor`) infers each from the record.
//  Plan 020, unit RS4 (decisions review round 3, item RS3-limits; docs/completion/020-RS4.md): the offline replay now
//  infers them too, with the dashboard's function (pipeline.ts `floodSwitchesOf`, also `statements` and `thinking`),
//  merged over the records on a page. Every repository fixture shows no switch, so it still gets `floodOffer(page)`.

//
// Plan 020, unit PA3 (the owner's "agree on the combines"; docs/completion/020-PA3.md): a4p7 and a5p4 are retired into
// a4p5 and a5p5 (contracts FLOOD_RETIRED_PAGES, the one alias table). The combined offers are the union of the two
// pages': a4p5 + a4p7 are identical (gauges, 10 levees); a5p5 (gauges, 10 levees) already offered everything a5p4 did
// (gauges, no levees). So no surviving page's row changed, and a4p5's offer (the replay's) is byte-identical. A record
// written on a retired page before PA3 still reports (best guess, the rejected alternative in the completion note):
//  - its page's own row stays in PAGES, marked retired: what that page physically offered when the record was written
//    (a5p4 had no levees, so an old a5p4 record is not rated as having had a levee to place);
//  - its statements are its survivor's (`floodStatementsOffered`): the statements' `pages` now name the survivor only
//    (scripts/pedagogy-statements-table.mjs reads a retired lesson page as its survivor).
import { FLOOD_OPEN_PAGE_ROW, FLOOD_RETIRED_PAGES, FLOOD_STATEMENTS } from "@hazbot/contracts";
import type { ActivityOffer, OfferDisplay, OfferedStatement } from "@hazbot/reporting";
import { FLOOD_SETTING_DIMENSION, FLOOD_SETTINGS } from "./dimensions";
import { FLOOD_SIM, floodStatementsCompete } from "./extractor";
import { FLOOD_OPEN_PAGES } from "../../../curricula/geo-flood-678/open-pages";

interface PageOffer {
  readonly gauges: boolean;
  readonly maxLevees: number;
  // Plan 019, unit G2e: the thinking box and the companion simulations (absent: none).
  readonly thinkingBox?: boolean;
  readonly companions?: readonly string[];
}

// From pages.json: [tabs, maxLevees] of the pages the fixtures are replayed on.
// Plan 019, unit G2e: and the open page, from FLOOD_OPEN_PAGE_ROW and the curriculum's K15 member (above).
// Plan 019, unit G7: and the other seven curriculum pages, in Concord's order, from pages.json the same way (DRAFTED for
// the owner's review; their tabs and maxLevees are in each row's comment).
const PAGES: Readonly<Record<string, PageOffer>> = {
  a1p7: { gauges: false, maxLevees: 0 }, // tabs [maps,graph], maxLevees "0" (G7)
  a2p1: { gauges: false, maxLevees: 0 },
  a2p6: { gauges: true, maxLevees: 0 }, // tabs [maps,graph,gauge1,gauge2,gauge3], maxLevees "0" (G7)
  a3p4: { gauges: true, maxLevees: 0 }, // tabs [maps,graph,gauge1,gauge2,gauge3], maxLevees "0" (G7)
  a4p5: { gauges: true, maxLevees: 10 },
  a4p7: { gauges: true, maxLevees: 10 }, // RETIRED into a4p5 (PA3); tabs [maps,graph,gauge1,gauge2,gauge3], maxLevees "10" (G7)
  a5p2: { gauges: true, maxLevees: 0 }, // tabs [maps,graph,gauge1,gauge2,gauge3], maxLevees "0" (G7)
  a5p4: { gauges: true, maxLevees: 0 }, // RETIRED into a5p5 (PA3); tabs [maps,graph,gauge1,gauge2,gauge3], maxLevees "0" (G7)
  a5p5: { gauges: true, maxLevees: 10 }, // tabs [maps,graph,gauge1,gauge2,gauge3], maxLevees "10" (G7)
  [FLOOD_OPEN_PAGE_ROW.id]: {
    gauges: FLOOD_OPEN_PAGE_ROW.displays.some((d) => d.startsWith("gauge")),
    maxLevees: FLOOD_OPEN_PAGE_ROW.leveesMax,
    thinkingBox: true,
    companions: ["lab"],
  },
};

// What the page's URL switched on. Absent: the switch is off.
export interface FloodOfferSwitches {
  // `statements=1`: plan 007's card is on the page (plan 010, C13).
  readonly statements?: boolean;
  // `facts=1`'s words box is on the page (plan 011 F8; plan 019 G7, the owner's C1 (c)).
  readonly thinking?: boolean;
  // Plan 020, RS3: the question (CQ1), the notebook (CL1) and the counterclaim card's statements (PW1).
  readonly question?: "fixed" | "open";
  readonly notebook?: boolean;
  readonly counterclaims?: readonly string[];
}

// Plan 020, unit PA3: the page that serves `page`: a retired id's survivor, else the page itself.
const servedBy = (page: string): string => (FLOOD_RETIRED_PAGES as Readonly<Record<string, string>>)[page] ?? page;

// The curriculum pages whose statements `page` poses: an open page's (K13) every map's pages; any other page, itself
// (PA3: a retired page, its survivor).
// Plan 019, unit G2e follow-up.
function statementPagesOf(page: string): readonly string[] {
  const open = (FLOOD_OPEN_PAGES as Readonly<Record<string, { readonly maps: Readonly<Record<string, readonly string[]>> }>>)[page];
  return open === undefined ? [servedBy(page)] : Object.values(open.maps).flat();
}

// The approved flood statements whose `pages` name `page` (an open page: any of its maps' pages), in table order.
export function floodStatementsOffered(page: string): OfferedStatement[] {
  const pages = statementPagesOf(page);
  return FLOOD_STATEMENTS.filter((s) => (s.pages as readonly string[]).some((p) => pages.includes(p))).map((s) => ({ id: s.id, misconception: s.nodeKind === "misconception" }));
}

export function floodOffer(page: string, switches: FloodOfferSwitches = {}): ActivityOffer {
  const p = PAGES[page];
  if (p === undefined) throw new Error(`no flood offer is written for page "${page}"`);
  const levees = p.maxLevees > 0;
  const displays: OfferDisplay[] = ["graph", "time-slider", "pause", "map-click", "map-layer", "permeability-layer"];
  if (p.gauges) displays.push("gauge");
  if (levees) displays.push("levee");
  const statements = switches.statements === true ? floodStatementsOffered(page) : [];
  const competing: [string, string][] = [];
  for (let i = 0; i < statements.length; i++) {
    for (let j = i + 1; j < statements.length; j++) {
      if (floodStatementsCompete(statements[i]!.id, statements[j]!.id)) competing.push([statements[i]!.id, statements[j]!.id]);
    }
  }
  return {
    activity: { sim: FLOOD_SIM, page },
    runs: true,
    settings: FLOOD_SETTINGS.filter((s) => s !== "levees" || levees).map((name) => ({ name, dimension: FLOOD_SETTING_DIMENSION[name] })),
    zones: false,
    displays,
    thinkingBox: p.thinkingBox === true || switches.thinking === true,
    statements,
    competing,
    ...(p.companions !== undefined && p.companions.length > 0 ? { companions: p.companions } : {}),
    ...(switches.question !== undefined ? { question: switches.question } : {}),
    ...(switches.notebook === true ? { notebook: true } : {}),
    ...(switches.counterclaims !== undefined && switches.counterclaims.length > 0 ? { counterclaims: [...switches.counterclaims] } : {}),
  };
}
