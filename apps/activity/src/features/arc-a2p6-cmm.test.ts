// @vitest-environment jsdom
// Plan 030 BR4 (docs/completion/030-BR4.md): the owner's round-3 answer BR3-adapt-cmm = "count" ("Yes: a 'Change my
// mind' answer counts"; docs/pedagogy/review/answers-2026-12-11-evo-round-3/responses.json, the row as the owner saw it
// in docs/pedagogy/review/evo-round-3-2026-12-11/extra-sections.json). On a2p6, under flood's whole defaults profile
// (cmm=1), the first moment of ST-F-010 (a misconception) is posed as a "Change my mind" session in place of its card
// (030-BR3.md). The student's answer in that session (a `disagree` citing the attached saved run, PW1's shape) is the
// FIRST answer of the adapt rule (evidence/arc-stages.ts adaptMomentAt: an earlier Agree or Disagree citing a run); a
// later run's moment then brings the ordinary card back (R-revisit, after the revisit spacing), and its answer raises
// R-adapt. The real card, "Change my mind" (mounted as main.ts mounts it) and situations chooser; a SYNTHETIC record.
// jsdom mounts no notebook, so the card has no "Test this" and R-adapt is refused here (as in arc-a2p6-reach.test.ts);
// the browser spec e2e/arc-walk.spec.ts sees it delivered.
// Plan 031 unit M (M2, named edits; the owner, 2026-12-15: "Retire the nudge"; docs/completion/031-M.md): R-adapt is
// retired, so the BR4 rule it served is gone. The walk is kept: it still pins the session's answer and the revisit it
// brings; the R-adapt expectations now read "none".
import { describe, expect, it, vi } from "vitest";
import type { ActionRequest, SavedEntry } from "@hazbot/contracts";
import { HEAVY_LONG, LiveRecord, curveSeries } from "../engine/external/flood-situations.testkit";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { createSurface } from "../surface";
import { mergeDefaults } from "../defaults";
import { itemOf, NOT_REPRODUCIBLE_BEFORE_REPLAY } from "../evidence/saved";
import { mountFloodChooser } from "./engine";
import { mountFloodStatement } from "./flood-statement";
import { mountChangeMyMind } from "./change-my-mind";
import { isProvePosing } from "../evidence/prove";

const LONG = curveSeries(HEAVY_LONG, 337);

async function walk(waters: readonly string[], intro: boolean, citeInSession = true) {
  document.body.innerHTML = "<div id=app></div>";
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
  // Plan 030 EA (named edit; was `""` for intro off): intro is in flood's profile now (the owner's round-5 R5-merge), so
  // the off walk names intro=0.
  const search = mergeDefaults(`?sim=flooding-model&page=a2p6${intro ? "&intro=1" : "&intro=0"}`, "flooding-model", { on: true, source: "build" }).search;
  const r = new LiveRecord("a2p6", "br4-a2p6");
  const clock = r as unknown as { t: number };
  vi.setSystemTime(clock.t);
  const ctx = { sim: floodAdapter as never, surface: createSurface(document.getElementById("app")!), debug: {} as Record<string, any> as never };
  const dispatch = (q: ActionRequest) => {
    const e = r.record.append({ kind: "action-dispatched", source: q.source, action: q.action } as never);
    const o = Promise.resolve({ ok: true as const, seq: e.seq });
    return { accepted: o, completed: o };
  };
  const family = { ids: ["chick", "crocodile", "rabbit"] as const, loading: Promise.resolve({}) };
  const card = mountFloodStatement(ctx, r.record, "a2p6", search, { siblings: ["chick", "crocodile", "rabbit"], dispatch } as never);
  const cmm = mountChangeMyMind(ctx as never, r.record, "a2p6", search, { family: family as never, dispatch: dispatch as never });
  const chooser = mountFloodChooser(ctx, { record: r.record, dispatcher: { dispatch } } as never, "a2p6", search, card, null, null, cmm as never)!;
  const d = ctx.debug as Record<string, any>;
  const wait = async (s: number) => {
    for (let k = 0; k < s; k++) {
      vi.advanceTimersByTime(1000);
      for (let i = 0; i < 20; i++) await Promise.resolve();
    }
    clock.t = Date.now();
  };
  const q = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  const answer = (): string | null => {
    const c = q("statement-card");
    const ag = c?.querySelector<HTMLButtonElement>('[data-testid="statement-agree"]');
    if (!c || !ag || ag.disabled) return null;
    ag.click();
    const sel = c.querySelector<HTMLSelectElement>('[data-testid="statement-run"]')!;
    sel.value = [...sel.options].map((o) => o.value).filter((x) => x !== "").at(-1)!;
    sel.dispatchEvent(new Event("change"));
    c.querySelector<HTMLButtonElement>('[data-testid="statement-use-run"]')!.click();
    return "card " + (r.entries().filter((e) => e.kind === "statement" && e.response !== null).at(-1)!.statementId as string);
  };
  const cmmAnswer = (item: string): string | null => {
    if (!q("cmm-panel")) return null;
    if (!citeInSession) {
      (q("cmm-close") as HTMLButtonElement).click();
      return "cmm closed";
    }
    q("cmm-attach-open")!.click();
    const box = document.querySelector<HTMLInputElement>(`[data-testid="cmm-picker-check"][data-item="${item}"]`);
    if (!box) return "cmm: no box";
    box.checked = true;
    box.dispatchEvent(new Event("change"));
    q("cmm-picker-attach")!.click();
    (q("cmm-send") as HTMLButtonElement).click();
    (q("cmm-close") as HTMLButtonElement | null)?.click();
    return "cmm " + (r.entries().filter((e) => e.kind === "statement" && e.response !== null).at(-1)?.statementId ?? "none");
  };
  const log: string[] = [];
  for (let k = 0; k < waters.length; k++) {
    vi.setSystemTime(clock.t);
    if (k > 0) r.restart();
    r.start({ rain: "heavy", storm: 3, water: waters[k] });
    r.end(LONG);
    const start = r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").at(-1)!;
    const id = itemOf(r.entries(), start.seq, null)!;
    const s = r.record.append({ kind: "saved", ...id, pieces: ["picture"], reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY }) as SavedEntry;
    await wait(40);
    log.push(`run ${k + 1}: ${cmmAnswer(s.item) ?? answer() ?? "nothing"}`);
    await wait(40);
  }
  const decisions = (d.floodChooser.decisions() as { decisionKey: string; outcome: string; why?: string | null }[]).map((x) => `${x.decisionKey.replace(/^(R-[a-z-]+):\d+(?=:| |$)/, (m, row) => (row === "R-adapt" ? m : row))} ${x.outcome}${x.why ? `: ${x.why}` : ""}`);
  const es = r.entries();
  const answered = es.filter((e) => e.kind === "statement" && e.response !== null && e.statementId === "ST-F-010") as unknown as { seq: number; response: string; evidence: unknown[]; posedSeq: number }[];
  const answers = answered.map((a) => ({ response: a.response, cited: a.evidence.length, prove: isProvePosing(es, es.find((e) => e.seq === a.posedSeq)!) }));
  chooser.dispose();
  vi.useRealTimers();
  return { decisions, log, refused: d.cmmRefused as unknown, answers, lastAnswerSeq: answered.at(-1)?.seq ?? null };
}

describe("plan 030 BR4: a \"Change my mind\" answer counts toward the adapt point (BR3-adapt-cmm count)", () => {
  it("a2p6, Low/High water: run 2 poses ST-F-010 in a session (answered citing run 2); run 4 brings its card back (R-revisit); no R-adapt (retired, plan 031 M2)", async () => {
    const w = await walk(["low", "high", "low", "high"], true);
    expect(w.refused).toBeUndefined();
    expect(w.log).toEqual(["run 1: nothing", "run 2: cmm ST-F-010", "run 3: nothing", "run 4: card ST-F-010"]);
    expect(w.decisions.filter((d) => /^R-(prove|revisit)/.test(d))).toEqual(["R-prove:ST-F-010 delivered", "R-revisit delivered"]);
    // The only earlier answer to ST-F-010 is the session's: a disagree citing a run, on the counterclaim's posing.
    expect(w.answers).toEqual([
      { response: "disagree", cited: 1, prove: true },
      { response: "agree", cited: 1, prove: false },
    ]);
    expect(w.decisions.filter((d) => d.startsWith("R-adapt"))).toEqual([]);
  });

  it("without the session's answer (Close with no run cited writes none) the card never comes back on this visit, and no R-adapt", async () => {
    const w = await walk(["low", "high", "low", "high"], true, false);
    expect(w.log).toEqual(["run 1: nothing", "run 2: cmm closed", "run 3: nothing", "run 4: nothing"]);
    expect(w.decisions.filter((d) => d.startsWith("R-adapt") || d.startsWith("R-revisit"))).toEqual([]);
  });

  it("intro off: the same walk raises no R-adapt (the arc is behind intro=1); the session and the revisit are as with intro on", async () => {
    const w = await walk(["low", "high", "low", "high"], false);
    expect(w.log).toEqual(["run 1: nothing", "run 2: cmm ST-F-010", "run 3: nothing", "run 4: card ST-F-010"]);
    expect(w.decisions.filter((d) => d.startsWith("R-adapt"))).toEqual([]);
  });
});
