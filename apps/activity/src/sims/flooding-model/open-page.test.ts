// Plan 018, unit P2: the open flood page (decision D15) exists only behind
// `open=1`, is never the default page, and leaves the nine curriculum pages and
// their list exactly as they were.
import { describe, expect, it } from "vitest";
import { FLOOD_LIVE_PAGE_IDS, FLOOD_OPEN_PAGE_ID, FLOOD_OPEN_PAGE_SWITCH } from "@hazbot/contracts";
import { simByKey } from "../index";
import { resolveFrame } from "../../sim-frame";
import { FLOOD_OPEN_PAGE, FLOOD_PAGES, floodAdapter, floodQuery } from "./adapter";
import pages from "./pages.json";

describe("the open page is behind open=1 and nowhere else", () => {
  it("resolves ?sim=flooding-model&page=open&open=1 to the open page's own query", () => {
    const r = resolveFrame("?sim=flooding-model&page=open&open=1", simByKey);
    expect(r.ok && r.page.id).toBe(FLOOD_OPEN_PAGE_ID);
    expect(r.ok && r.params).toBe(
      "preset=present&timePeriodButtons=true&tabs=[maps,graph,gauge1,gauge2,gauge3]&mapType=street&activeTab=graph&view3d=true",
    );
  });

  it("without open=1 (absent, 0, or anything else) page=open is an unknown page, stated exactly as before", () => {
    for (const search of ["?sim=flooding-model&page=open", "?sim=flooding-model&page=open&open=0", "?sim=flooding-model&page=open&open=true"]) {
      expect(resolveFrame(search, simByKey), search).toEqual({
        ok: false,
        // PA3 named edit: the known pages are the seven served (was FLOOD_PAGE_IDS, the nine).
        message: `Unknown page "open" for the simulation "flooding-model". Known pages: ${FLOOD_LIVE_PAGE_IDS.join(", ")}.`,
      });
    }
  });

  it("open=1 alone changes neither the default page nor any curriculum page's query", () => {
    const d = resolveFrame("?sim=flooding-model&open=1", simByKey);
    expect(d.ok && d.page.id).toBe("a1p7");
    for (const p of FLOOD_PAGES) {
      const a = resolveFrame(`?sim=flooding-model&page=${p.id}`, simByKey);
      const b = resolveFrame(`?sim=flooding-model&page=${p.id}&open=1`, simByKey);
      expect(b, p.id).toEqual(a);
    }
  });

  // Plan 020, unit PA3 (named edit; was "the nine pages" and FLOOD_PAGE_IDS): the seven pages served.
  it("the seven pages are pages.json's, in order; the open page is only in behindSwitch", () => {
    expect(floodAdapter.pages.list).toBe(FLOOD_PAGES);
    expect(FLOOD_PAGES.map((p) => p.id)).toEqual(pages.map((p) => p.id));
    expect(FLOOD_PAGES.map((p) => p.id)).toEqual([...FLOOD_LIVE_PAGE_IDS]);
    expect(floodAdapter.pages.behindSwitch).toEqual([{ param: FLOOD_OPEN_PAGE_SWITCH, page: FLOOD_OPEN_PAGE }]);
    expect(FLOOD_OPEN_PAGE_SWITCH).toBe("open");
  });

  it("the open page's query sets no named preset that hides the Time Period buttons without turning them on", () => {
    const q = new URLSearchParams(floodQuery(FLOOD_OPEN_PAGE));
    // The simulation's named presets past, present and future set timePeriodButtons
    // false (docs/completion/018-M0.md section 3); a URL value overrides a preset's.
    expect(q.get("timePeriodButtons")).toBe("true");
    expect(q.get("preset")).toBe("present");
    expect(q.has("maxLevees")).toBe(false);
  });
});
