// @vitest-environment jsdom
// Plan 018, unit FT1 (docs/completion/018-FT1.md; plan 018 "Amendment 2026-12-06", FT1, with the owner's rulings of
// 2026-12-06): the triad poser, behind `triads=1` with `family=`, on flood (with the flood card) and on wildfire (with
// wildfire's card, engine=causal). SYNTHETIC records only, the real cards in a real DOM, the real poser, and a gate
// that records what it is given as the page's dispatcher does.
//  - the table equals the authored stores (the generator's own test, scripts/pedagogy-triads-table.test.mjs, pins it
//    against the JSON; here: the contracts table the page reads);
//  - pose with three siblings: three signs in one showSigns; a pick opens the card; the record names the triad;
//  - a family of two or one refuses a three-sign triad (family-too-small): never fewer signs;
//  - a proposal sign is refused; a retired triad is refused; switch off gives the old bytes;
//  - wildfire: the same debug handle with wildfire's table and sign wordings.
import { FLOOD_SIGN_WORDINGS, FLOOD_STATEMENTS, FLOOD_TRIADS, POSE_TRIAD_MOVE, MOVES, MOVES_NOT_BUILT, WILDFIRE_SIGN_WORDINGS, WILDFIRE_STATEMENTS, WILDFIRE_TRIADS, type ActionRequest, type EvidenceEntry, type StreamEvent } from "@hazbot/contracts";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { recordSignPick } from "../evidence/sign-pick";
import { statementLinkProblem, statementProblem } from "../evidence/statement";
import { createMemoryStore } from "../evidence/store";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { createSurface } from "../surface";
import { floodRunOpen, mountFloodStatement } from "./flood-statement";
import { mountStatement, type StatementFamily } from "./statement";
import { TRIADS_PARAM, TRIAD_REFUSALS, createTriadPoser, triadsOn, type TriadPoseResult } from "./statement-family";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const PAGE = "a2p1";
const row = (id: string) => FLOOD_STATEMENTS.find((s) => s.id === id)!;
const FLOOD_ON = "?sim=flooding-model&page=a2p1&statements=1&opening=beside&family=1&triads=1";

const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const started = ev("SimulationStarted", { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] });

let t = 1_000;
const floodRecord = (page = PAGE): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "ft1-test", runLifecycle: floodRunLifecycle });
  r.setRung(page);
  return r;
};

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
const family = (record: EvidenceRecord, siblings: StatementFamily["siblings"]) => {
  const g = gate(record);
  return { g, family: { siblings, dispatch: g.dispatch } as StatementFamily };
};

let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});
const ctxFor = (key = "flooding-model") => ({ sim: (key === "flooding-model" ? floodAdapter : { key }) as never, surface: createSurface(app), debug: {} as Record<string, unknown> as never });
const handle = (ctx: { debug: unknown }) => (ctx.debug as Record<string, any>).triads;

describe("the switch and the table", () => {
  it("triads=1 only; the refusals are a closed list", () => {
    expect(TRIADS_PARAM).toBe("triads");
    expect(triadsOn("?triads=1")).toBe(true);
    expect(triadsOn("?triads=0")).toBe(false);
    expect(triadsOn("")).toBe(false);
    expect(TRIAD_REFUSALS).toEqual(["unknown-triad", "retired", "family-too-small", "proposal-sign", "statement-refused", "run-open", "dispatch-refused"]);
  });

  it("the contracts tables are the authored stores' triads, in file order, signs in order (ids, targets, proposals)", () => {
    for (const [file, table] of [
      ["docs/pedagogy/store/authored/triads-flood.json", FLOOD_TRIADS],
      ["docs/pedagogy/store/authored/triads-wildfire.json", WILDFIRE_TRIADS],
    ] as const) {
      const doc = JSON.parse(readFileSync(path.join(ROOT, file), "utf8")) as { triads: { id: string; kind: string; target: { statement: string }; retired?: unknown; positions: { statement?: string; proposal?: string; proposed: boolean; stance: string }[] }[] };
      expect(table).toEqual(
        doc.triads.map((x) => ({
          id: x.id,
          kind: x.kind,
          target: x.target.statement,
          retired: Boolean(x.retired),
          signs: x.positions.map((p) => ({ ref: p.proposed ? p.proposal : p.statement, stance: p.stance, proposed: p.proposed })),
        })),
      );
    }
    expect(FLOOD_TRIADS).toHaveLength(17);
    expect(WILDFIRE_TRIADS).toHaveLength(21);
  });

  // Plan 018 FT2 (changed in the open; the cleanup the FS1/FT1 review deferred to FT2, the owner's answer 3 of
  // 2026-12-06): pose:triad is a row of MOVES with the rule channel, offered on a menu; "dispute-triad" is removed.
  it("pose:triad is a row of MOVES (FT2); MOVES_NOT_BUILT no longer has dispute-triad; channels rule and debug-handle, offered on a menu; its code references exist", () => {
    expect(MOVES.filter((m) => m.id === "pose:triad")).toEqual([POSE_TRIAD_MOVE]);
    expect(MOVES_NOT_BUILT.map((n) => n.id)).not.toContain("dispute-triad");
    expect(POSE_TRIAD_MOVE.channels).toEqual(["rule", "debug-handle"]);
    expect(POSE_TRIAD_MOVE.menu.offered).toBe(true);
    for (const c of POSE_TRIAD_MOVE.code) expect(readFileSync(path.join(ROOT, c.file), "utf8"), c.symbol ?? undefined).toMatch(new RegExp(`export (async )?(function|const) ${c.symbol}\\b`));
  });
});

describe("flood: TR-F-03 on A2P1 (ST-F-008 target, ST-F-005 and ST-F-006 rivals)", () => {
  it("three siblings: three signs in one showSigns (stagger, the table's words); a pick of a rival writes the support naming the triad, then the posing; the card opens; the other signs come down", async () => {
    const ctx = ctxFor();
    const r = floodRecord();
    const { g, family: fam } = family(r, ["chick", "crocodile", "rabbit"]);
    mountFloodStatement(ctx, r, PAGE, FLOOD_ON, fam);
    const res = (await handle(ctx).pose("TR-F-03")) as TriadPoseResult;
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(g.requests).toEqual([
      { source: "rules", action: { type: "familyEnter", siblings: ["chick", "crocodile", "rabbit"] } },
      {
        source: "rules",
        action: {
          type: "showSigns",
          presenter: "sibling",
          signs: [
            { sibling: "chick", idea: "ST-F-008", text: row("ST-F-008").words },
            { sibling: "crocodile", idea: "ST-F-005", text: row("ST-F-005").words },
            { sibling: "rabbit", idea: "ST-F-006", text: row("ST-F-006").words },
          ],
          layout: "stagger",
        },
      },
    ]);
    // Nothing is posed until the pick; no card.
    expect(r.entries().some((e) => e.kind === "statement" || e.kind === "support")).toBe(false);
    expect(ctx.surface.thinking.querySelector('[data-testid="statement-card"]')).toBeNull();
    const shownSeq = res.showing.shownSeq;
    expect(handle(ctx).showing()).toEqual(res.showing);

    recordSignPick(r, { sibling: "crocodile", slot: 1, idea: "ST-F-005", text: row("ST-F-005").words, shownSeq });
    const support = r.entries().find((e) => e.kind === "support")!;
    expect({ ...support, seq: 0, at: 0 }).toEqual({ seq: 0, at: 0, rung: PAGE, kind: "support", intent: "rival", target: "ST-F-005", ladderRung: 6, source: "rules", presenter: "sibling", decisionKey: `TR-F-03:${shownSeq}` });
    const posing = r.entries().find((e) => e.kind === "statement")!;
    expect({ ...posing, seq: 0, at: 0 }).toEqual({ seq: 0, at: 0, rung: PAGE, kind: "statement", statementId: "ST-F-005", presenter: "sibling", sibling: "crocodile", words: row("ST-F-005").words, response: null, supportSeq: support.seq, shownSeq });
    expect(statementProblem(posing)).toBeNull();
    expect(statementLinkProblem(posing, r.entries().filter((e) => e.seq < posing.seq))).toBeNull();
    // Plan 031 unit N (N8; named edit): the pick sends every sibling of the showing away at once (ONE familyLeave of all three); was: lowerSigns of the other two.
    expect(g.requests.at(-1)).toEqual({ source: "rules", action: { type: "familyLeave", siblings: ["chick", "crocodile", "rabbit"] } });
    const card = ctx.surface.thinking.querySelector<HTMLElement>('[data-testid="statement-card"]')!;
    expect(card.querySelector('[data-testid="statement-card-text"]')!.textContent).toBe(row("ST-F-005").words);

    // The card's answer is tied to that posing (and its support).
    card.querySelector<HTMLButtonElement>('[data-testid="statement-wonder"]')!.click();
    for (const k of ["if", "then", "will", "because"]) card.querySelector<HTMLInputElement>(`[data-testid="statement-frame-${k}"]`)!.value = "an invented blank";
    card.querySelector<HTMLButtonElement>('[data-testid="statement-save-prediction"]')!.click();
    expect(r.entries().filter((e) => e.kind === "statement").at(-1)).toMatchObject({ statementId: "ST-F-005", posedSeq: posing.seq, response: "wonder", supportSeq: support.seq });

    // One pick per showing: a later pick of another sign of it poses nothing.
    const before = r.entries().length;
    recordSignPick(r, { sibling: "rabbit", slot: 2, idea: "ST-F-006", text: row("ST-F-006").words, shownSeq });
    expect(r.entries().length).toBe(before + 1);
    expect(r.entries().at(-1)!.kind).toBe("sign-pick");
  });

  it("a family of two (or one) refuses a three-sign triad: family-too-small, nothing dispatched, nothing recorded", async () => {
    for (const siblings of [["chick", "crocodile"], ["chick"]] as const) {
      document.body.replaceChildren((app = document.createElement("div")));
      const ctx = ctxFor();
      const r = floodRecord();
      const { g, family: fam } = family(r, siblings);
      mountFloodStatement(ctx, r, PAGE, FLOOD_ON, fam);
      const before = r.entries().length;
      const res = (await handle(ctx).pose("TR-F-03")) as TriadPoseResult;
      expect(res).toEqual({ ok: false, code: "family-too-small", reason: `TR-F-03 has 3 signs and the family ${siblings.length} sibling(s): a triad is never posed with fewer signs` });
      expect(handle(ctx).whyNot("TR-F-03")).toMatchObject({ code: "family-too-small" });
      expect(g.requests).toEqual([]);
      expect(r.entries().length).toBe(before);
    }
  });

  it("refusals: a proposal sign (TR-F-01 holds PROP-F-O1), an unknown id, a statement of another page, an open run; nothing dispatched", async () => {
    const ctx = ctxFor();
    const r = floodRecord();
    const { g, family: fam } = family(r, ["chick", "crocodile", "rabbit"]);
    mountFloodStatement(ctx, r, PAGE, FLOOD_ON, fam);
    const h = handle(ctx);
    // Plan 018 FT2 (changed in the open, the owner's answer 4 of 2026-12-06): PROP-F-O1 is in the triad table now, so
    // TR-F-01 is refused by the page rule (its target ST-F-001 is a1p7's), not as a proposal sign.
    expect(await h.pose("TR-F-01")).toMatchObject({ ok: false, code: "statement-refused", reason: "TR-F-01: ST-F-001 is not a statement of this page (a2p1)" });
    expect(await h.pose("TR-F-99")).toMatchObject({ ok: false, code: "unknown-triad" });
    expect(await h.pose("TR-W-04")).toMatchObject({ ok: false, code: "unknown-triad" });
    // TR-F-02's statements are a1p7's, not a2p1's.
    expect(await h.pose("TR-F-02")).toMatchObject({ ok: false, code: "statement-refused", reason: "TR-F-02: ST-F-004 is not a statement of this page (a2p1)" });
    r.appendStreamEvent(started);
    expect(await h.pose("TR-F-03")).toMatchObject({ ok: false, code: "statement-refused", reason: "TR-F-03: a run is in progress" });
    expect(g.requests).toEqual([]);
    expect(h.list()).toEqual(FLOOD_TRIADS.map((x) => x.id));
  });

  it("switch off: without triads=1, or without a family, there is no triads handle and the page is exactly as before", () => {
    const html = (search: string, withFamily: boolean) => {
      document.body.replaceChildren((app = document.createElement("div")));
      const ctx = ctxFor();
      const r = floodRecord();
      mountFloodStatement(ctx, r, PAGE, search, withFamily ? family(r, ["chick", "crocodile", "rabbit"]).family : undefined);
      return { html: app.outerHTML, keys: Object.keys(ctx.debug as object).sort(), entries: r.entries().length, triads: handle(ctx), refused: (ctx.debug as Record<string, unknown>).triadsRefused };
    };
    const base = html("?sim=flooding-model&page=a2p1&statements=1&opening=beside", true);
    const off = html("?sim=flooding-model&page=a2p1&statements=1&opening=beside&family=1", true);
    const noFamily = html("?sim=flooding-model&page=a2p1&statements=1&opening=beside&triads=1", false);
    expect(base.triads).toBeUndefined();
    expect(off).toEqual(base);
    expect({ ...noFamily, keys: noFamily.keys.filter((k) => k !== "triadsRefused"), refused: undefined }).toEqual(base);
    expect(noFamily.refused).toBe("triads=1 is refused: it needs a family on the page (family=)");
  });
});

describe("the poser alone (sim-neutral)", () => {
  it("a retired triad is refused; a run that starts while the family enters stops the showing", async () => {
    const r = floodRecord();
    const g = gate(r);
    const poser = createTriadPoser({
      record: r,
      dispatch: (q) => {
        const out = g.dispatch(q);
        if (q.action.type === "familyEnter") r.appendStreamEvent(started);
        return out;
      },
      siblings: ["chick", "crocodile", "rabbit"],
      table: FLOOD_STATEMENTS,
      signWordings: FLOOD_SIGN_WORDINGS,
      triads: [...FLOOD_TRIADS, { id: "TR-F-RET", retired: true, target: "ST-F-001", signs: [] }],
      runOpen: floodRunOpen,
      whyNot: () => null,
    });
    expect(await poser.pose("TR-F-RET")).toMatchObject({ ok: false, code: "retired" });
    expect(await poser.pose("TR-F-03")).toMatchObject({ ok: false, code: "run-open" });
    expect(g.requests.map((q) => q.action.type)).toEqual(["familyEnter"]);
    expect(poser.showing()).toBeNull();
    poser.dispose();
  });
});

describe("wildfire: the same debug handle with wildfire's table and sign wordings (engine=causal, A2P5)", () => {
  const wfRecord = () => {
    const r = createRecord({ store: createMemoryStore([]), now: () => ++t, sessionId: "ft1-wf" });
    r.setRung("a2p5");
    return r;
  };
  const wf = (id: string) => WILDFIRE_STATEMENTS.find((s) => s.id === id)!;

  it("TR-W-04 (ST-W-011 target, ST-W-012 and ST-W-013 rivals): three signs; the pick of ST-W-012 opens wildfire's card; the support names the triad", async () => {
    const ctx = ctxFor("wildfire-model");
    const r = wfRecord();
    const { g, family: fam } = family(r, ["chick", "crocodile", "rabbit"]);
    mountStatement(ctx, r, fam, "?page=a2p5&engine=causal&family=1&triads=1");
    const res = (await handle(ctx).pose("TR-W-04")) as TriadPoseResult;
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const words = (id: string) => (Object.hasOwn(WILDFIRE_SIGN_WORDINGS, id) ? WILDFIRE_SIGN_WORDINGS[id] : wf(id).words);
    expect(g.requests[1]!.action).toEqual({
      type: "showSigns",
      presenter: "sibling",
      signs: ["ST-W-011", "ST-W-012", "ST-W-013"].map((id, i) => ({ sibling: ["chick", "crocodile", "rabbit"][i], idea: id, text: words(id) })),
      layout: "stagger",
    });
    recordSignPick(r, { sibling: "crocodile", slot: 1, idea: "ST-W-012", text: words("ST-W-012")!, shownSeq: res.showing.shownSeq });
    expect(r.entries().find((e) => e.kind === "support")).toMatchObject({ target: "ST-W-012", presenter: "sibling", decisionKey: `TR-W-04:${res.showing.shownSeq}` });
    expect(r.entries().find((e) => e.kind === "statement")).toMatchObject({ statementId: "ST-W-012", presenter: "sibling", sibling: "crocodile" });
    expect(ctx.surface.thinking.querySelector('[data-testid="statement-card-text"]')!.textContent).toBe(wf("ST-W-012").words);
  });

  it("wildfire refusals: a sign wording is used where one is approved (TR-W-03's ST-W-010 and ST-W-009), a two-sibling family is too small, TR-W-01's proposal signs are refused", async () => {
    const ctx = ctxFor("wildfire-model");
    const r = wfRecord();
    const { family: two } = family(r, ["chick", "crocodile"]);
    mountStatement(ctx, r, two, "?page=a2p5&engine=causal&family=chick,crocodile&triads=1");
    expect(await handle(ctx).pose("TR-W-04")).toMatchObject({ ok: false, code: "family-too-small" });
    document.body.replaceChildren((app = document.createElement("div")));
    const ctx3 = ctxFor("wildfire-model");
    const r3 = wfRecord();
    const three = family(r3, ["chick", "crocodile", "rabbit"]);
    mountStatement(ctx3, r3, three.family, "?page=a2p5&engine=causal&family=1&triads=1");
    expect(await handle(ctx3).pose("TR-W-01")).toMatchObject({ ok: false, code: "proposal-sign" });
    expect(await handle(ctx3).pose("TR-W-19")).toMatchObject({ ok: false, code: "retired" });
    // TR-W-03's statements are a2p4's: refused on a2p5; on a record whose page is a2p4 it is shown.
    expect(await handle(ctx3).pose("TR-W-03")).toMatchObject({ ok: false, code: "statement-refused", reason: "TR-W-03: ST-W-006 is not a statement of this page (a2p5)" });
    r3.setRung("a2p4");
    const res = (await handle(ctx3).pose("TR-W-03")) as TriadPoseResult;
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.showing.signs.map((s) => s.text)).toEqual([wf("ST-W-006").words, WILDFIRE_SIGN_WORDINGS["ST-W-010"], WILDFIRE_SIGN_WORDINGS["ST-W-009"]]);
  });

  it("without triads=1 wildfire's statement handle is as before (no triads handle)", () => {
    const ctx = ctxFor("wildfire-model");
    const r = wfRecord();
    mountStatement(ctx, r, family(r, ["chick", "crocodile", "rabbit"]).family, "?page=a2p5&engine=causal&family=1");
    expect(handle(ctx)).toBeUndefined();
    expect(Object.keys(ctx.debug as object)).toEqual(["statement"]);
    expect(([] as EvidenceEntry[]).length).toBe(0);
  });
});
