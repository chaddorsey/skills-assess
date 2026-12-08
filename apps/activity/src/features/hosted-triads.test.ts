// @vitest-environment jsdom
// Plan 019, unit G2a (docs/completion/019-G2a.md): the Lab's approved triads TR-F-L1 (saturation) and TR-F-L2 (runoff)
// posed on the open flood page only (plan 016 L5 sheet rows 7 and 8, approved at (a) by the owner on 2026-12-07,
// docs/pedagogy/review/lab-link-2026-12-07.md), through the existing triad poser (plan 018 FT1/FT2) with triads=1.
//  - the bank: curricula/hosted-triads.ts adds them to the open page's bank only (from the Lab paths' `fits.pages`);
//  - on page open, triads=1, a family of three, open-statements=1: FT2's rules (the target a statement of the page as
//    viewed, no open run, amendment 11, a family at least as large as the triad) decide, and a pose puts up the three
//    signs in the triad's order;
//  - never posed on a1p7 to a5p5 (not in the bank: unknown-triad), nor on the Lab pages a2p5 and a3p2 (the Lab face's
//    triads stay in `drafts`: the poser is refused without drafts=1).
// SYNTHETIC records only (unit F2's LiveRecord), the real flood card, the real open view, the real poser, and a gate that
// records what it is given.
import { beforeEach, describe, expect, it } from "vitest";
import { FLOOD_PAGE_IDS, FLOOD_TRIADS, LAB_TRIADS, type ActionRequest, type StreamEvent } from "@hazbot/contracts";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { HEAVY_LONG, LiveRecord, curveSeries } from "../engine/external/flood-situations.testkit";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { labAdapter } from "../sims/lab/adapter";
import { labRunLifecycle } from "../sims/lab/run-lifecycle";
import openPageJson from "../sims/flooding-model/open-page.json";
import { floodCurriculum } from "../curricula/geo-flood-678/index";
import { labFace } from "../curricula/geo-flood-678/lab";
import { curriculumOf } from "../curricula/index";
import { hostedTriads, triadBankOf } from "../curricula/hosted-triads";
import { createSurface } from "../surface";
import { mountFloodStatement } from "./flood-statement";
import { mountOpenView } from "./open-statements";
import type { StatementFamily } from "./statement";

const LONG = curveSeries(HEAVY_LONG, 337);
const PRESET = openPageJson.params.preset;
const BASE = "?sim=flooding-model&page=open&open=1&statements=1&family=1&triads=1";
const ON = `${BASE}&open-statements=1`;

let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});
const ctxFor = (sim: unknown = floodAdapter) => ({ sim: sim as never, surface: createSurface(app), debug: {} as Record<string, unknown> as never });
const dbg = (ctx: { debug: unknown }) => ctx.debug as Record<string, any>;

function gate(record: EvidenceRecord) {
  const requests: ActionRequest[] = [];
  const dispatch = (request: ActionRequest) => {
    requests.push(request);
    const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action } as never);
    const out = Promise.resolve({ ok: true as const, seq: e.seq });
    return { accepted: out, completed: out };
  };
  return { requests, dispatch };
}
const familyOf = (record: EvidenceRecord, n = 3) => {
  const g = gate(record);
  return { g, family: { siblings: (["chick", "kit", "pup"] as const).slice(0, n), dispatch: g.dispatch } as unknown as StatementFamily };
};

// The open page: optionally a switch to `map`, then a run that ends by itself (a completed run).
function openPage(search: string, map: string | null, opts: { n?: number; complete?: boolean } = {}) {
  const r = new LiveRecord("open", "g2a-open");
  if (map !== null) r.ev("TimePeriodChanged", { value: map });
  r.start({ storm: 3, period: map ?? PRESET, water: "high" });
  if (opts.complete !== false) r.end(LONG);
  const ctx = ctxFor();
  const { g, family } = familyOf(r.record, opts.n ?? 3);
  const view = mountOpenView(ctx, r.record, "open", PRESET, search);
  const card = mountFloodStatement(ctx, r.record, "open", search, family, undefined, view);
  return { r, ctx, g, card, triads: dbg(ctx).triads as Record<string, any> | undefined };
}

describe("the bank (curricula/hosted-triads.ts)", () => {
  it("the open flood page: flood's bank, then TR-F-L1 and TR-F-L2 (the Lab paths' fits.pages name 'open')", () => {
    expect(hostedTriads(floodCurriculum, "open", curriculumOf).map((t) => t.id)).toEqual(["TR-F-L1", "TR-F-L2"]);
    const bank = triadBankOf(floodCurriculum, "open", curriculumOf);
    expect(bank.map((t) => t.id)).toEqual([...FLOOD_TRIADS.map((t) => t.id), "TR-F-L1", "TR-F-L2"]);
    // The very rows of the generated Lab table (no copy).
    expect(bank.slice(-2)).toEqual([...LAB_TRIADS]);
  });

  it("a1p7 to a5p5: exactly flood's bank (no companion is hosted there)", () => {
    for (const p of FLOOD_PAGE_IDS) {
      expect(hostedTriads(floodCurriculum, p, curriculumOf)).toEqual([]);
      expect(triadBankOf(floodCurriculum, p, curriculumOf)).toBe(FLOOD_TRIADS);
    }
  });

  it("the Lab pages: the Lab face hosts nothing (its own bank is LAB_TRIADS, gated by drafts)", () => {
    for (const p of ["a2p5", "a3p2"]) expect(hostedTriads(labFace, p, curriculumOf)).toEqual([]);
    expect(labFace.drafts).toContain("triads");
  });
});

describe("on the open page with triads=1 and a family: FT2's rules", () => {
  it("open-statements=1, the past map, a completed run: TR-F-L1 fits and may be posed; TR-F-L2's target is not of open:past", () => {
    const { triads } = openPage(ON, "past");
    expect(triads!.list()).toContain("TR-F-L1");
    expect(triads!.whyNot("TR-F-L1")).toBeNull();
    expect(triads!.whyNot("TR-F-L2")).toEqual({ code: "statement-refused", reason: "TR-F-L2: ST-F-035 is not a statement of this page (open:past)" });
  });

  it("open-statements=1, the present map, a completed run: TR-F-L2 may be posed; TR-F-L1's target is not of open:present", () => {
    const { triads } = openPage(ON, "present");
    expect(triads!.whyNot("TR-F-L2")).toBeNull();
    expect(triads!.whyNot("TR-F-L1")).toEqual({ code: "statement-refused", reason: "TR-F-L1: ST-F-034 is not a statement of this page (open:present)" });
  });

  it("a pose puts up the three signs in the triad's order (target, rival, beside), from the rules", async () => {
    const { triads, g } = openPage(ON, "past");
    const out = await triads!.pose("TR-F-L1");
    expect(out.ok).toBe(true);
    const shown = g.requests.find((q) => q.action.type === "showSigns")!;
    expect(shown.source).toBe("rules");
    expect((shown.action as unknown as { signs: { idea: string }[] }).signs.map((s) => s.idea)).toEqual(["ST-F-034", "ST-F-010", "ST-F-011"]);
    const two = openPage(ON, "present");
    const out2 = await two.triads!.pose("TR-F-L2");
    expect(out2.ok).toBe(true);
    const shown2 = two.g.requests.find((q) => q.action.type === "showSigns")!;
    expect((shown2.action as unknown as { signs: { idea: string }[] }).signs.map((s) => s.idea)).toEqual(["ST-F-035", "ST-F-015", "ST-F-014"]);
  });

  it("a run in progress refuses (no pose while a run is open)", async () => {
    const { triads, g } = openPage(ON, "past", { complete: false });
    expect(triads!.whyNot("TR-F-L1")).toEqual({ code: "statement-refused", reason: "TR-F-L1: a run is in progress" });
    expect((await triads!.pose("TR-F-L1")).ok).toBe(false);
    expect(g.requests).toEqual([]);
  });

  it("a family of two: family-too-small (a triad is never posed with fewer signs)", () => {
    const { triads } = openPage(ON, "past", { n: 2 });
    expect(triads!.whyNot("TR-F-L1")?.code).toBe("family-too-small");
  });

  it("without open-statements=1 the target is not a statement of page open: refused", () => {
    const { triads } = openPage(BASE, "past");
    expect(triads!.whyNot("TR-F-L1")).toEqual({ code: "statement-refused", reason: "TR-F-L1: ST-F-034 is not a statement of this page (open)" });
  });
});

describe("never posed on a1p7 to a5p5, nor on the Lab pages", () => {
  it("a1p7 to a5p5 with triads=1 and a family: TR-F-L1 and TR-F-L2 are unknown triads there; nothing is put up", async () => {
    for (const p of FLOOD_PAGE_IDS) {
      const r = new LiveRecord(p, `g2a-${p}`);
      r.start({ storm: 3 }).end(LONG);
      const ctx = ctxFor();
      const { g, family } = familyOf(r.record);
      mountFloodStatement(ctx, r.record, p, `?sim=flooding-model&page=${p}&statements=1&family=1&triads=1`, family);
      const triads = dbg(ctx).triads;
      expect(triads.list()).toEqual(FLOOD_TRIADS.map((t) => t.id));
      for (const id of ["TR-F-L1", "TR-F-L2"]) {
        expect(triads.whyNot(id)?.code).toBe("unknown-triad");
        expect((await triads.pose(id)).ok).toBe(false);
      }
      expect(g.requests).toEqual([]);
    }
  });

  it("the Lab pages a2p5 and a3p2 with triads=1 and a family (no drafts=1): the triad poser is refused", () => {
    for (const p of ["a2p5", "a3p2"]) {
      let t = 1796700000000;
      const r = createRecord({ store: createMemoryStore([], "lab"), now: () => ++t, sessionId: "g2a-lab", runLifecycle: labRunLifecycle });
      r.setRung(p);
      r.appendStreamEvent({ name: "StartedModel", data: { rainProbability: 0.5, template: "state/low-res/water-table-low.json" }, at: 0 } as StreamEvent);
      const ctx = ctxFor(labAdapter);
      const { g, family } = familyOf(r);
      expect(mountFloodStatement(ctx, r, p, `?sim=lab&page=${p}&statements=1&family=1&triads=1`, family)).not.toBeNull();
      expect(dbg(ctx).triads).toBeUndefined();
      expect(dbg(ctx).triadsRefused).toMatch(/has its triads proposed, not approved/);
      expect(g.requests).toEqual([]);
    }
  });
});
