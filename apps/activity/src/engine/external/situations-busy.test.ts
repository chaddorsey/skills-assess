// Plan 031 iteration 2, I2-T2 (docs/completion/031-T.md): the owner saw Start ringed too early in flood a1p7's page tour.
// The tour's own text rings Start once, last (features/tour-stops.test.ts); the early ring came from the situations,
// which flood's page mounted without the page's busy (main.ts gave `busy` to the engine only, and flood has no engine):
// R-first-run (a point at Start) is raised by the student's first act, and an opening answer is one
// (flood-situations.ts isFloodStudentAct), so it fell due while the tour, which waits for the opening, was playing. Now
// the situations sources deliver nothing while the page is busy (`busy`), and deliver what is due once it is not.
import { describe, expect, it } from "vitest";
import type { ActionRequest, EvidenceEntry } from "@hazbot/contracts";
import type { EvidenceRecord } from "../../evidence/record";
import { floodAdapter } from "../../sims/flooding-model/adapter";
import { createFloodExternal } from "./flood";
import { BUSY_RETRY_MS, createFloodSituationsSource } from "./flood-situations-source";
import { HEAVY_LONG, LiveRecord, curveSeries, prefixOf } from "./flood-situations.testkit";

const PAGE = "a2p1";

function clock(start: number) {
  let now = start;
  let timers: { fn: () => void; due: number }[] = [];
  return {
    now: () => now,
    schedule(fn: () => void, ms: number) {
      const t = { fn, due: now + ms };
      timers.push(t);
      return () => {
        timers = timers.filter((x) => x !== t);
      };
    },
    to(at: number) {
      now = Math.max(now, at);
      for (;;) {
        const due = timers.filter((t) => t.due <= now).sort((a, b) => a.due - b.due)[0];
        if (!due) break;
        timers = timers.filter((x) => x !== due);
        due.fn();
      }
    },
  };
}
const flush = () => new Promise<void>((r) => setImmediate(r));

function mount(r: LiveRecord, busy: () => boolean) {
  const c = clock(r.entries().at(-1)!.at);
  const requests: ActionRequest[] = [];
  const record = r.record as EvidenceRecord;
  const dispatch = (request: ActionRequest) => {
    requests.push(request);
    const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action } as never);
    const out = Promise.resolve({ ok: true as const, seq: e.seq });
    return { accepted: out, completed: out };
  };
  const external = createFloodExternal({ record: r.record, dispatch, page: PAGE, vocabulary: floodAdapter.vocabulary, switches: { "statements=1": true, family: false, "model=recorded": false }, rules: { pausedPastPeak: true } });
  const source = createFloodSituationsSource({ record: r.record, external, schedule: c.schedule, now: c.now, busy });
  return { c, requests, source };
}
const pointed = (r: LiveRecord): string[] =>
  (r.entries() as EvidenceEntry[]).flatMap((e) => (e.kind === "action-dispatched" && (e.action as { type: string }).type === "pointAt" ? [(e.action as { target: { id: string } }).target.id] : []));

describe("the situations deliver nothing while the page is busy (a tour), and what is due once it is not", () => {
  it("R-slider (a cut before the peak, due 20 s later) waits while busy, then points at the time slider", async () => {
    const r = new LiveRecord(PAGE, "i2t2-busy");
    let busy = true;
    const m = mount(r, () => busy);
    r.start({ storm: 3 }).cut("restart", 10, prefixOf(curveSeries(HEAVY_LONG, 337), 8));
    const cutAt = r.entries().at(-1)!.at;
    m.c.to(cutAt + 20_000);
    await flush();
    m.c.to(cutAt + 60_000);
    await flush();
    expect(pointed(r)).toEqual([]);
    expect(m.source.status().delivered).toBe(0);
    busy = false;
    m.c.to(m.c.now() + BUSY_RETRY_MS);
    await flush();
    expect(pointed(r)).toEqual(["time-slider"]);
    expect(m.source.status().delivered).toBe(1);
  });

  it("without `busy` (never busy): delivered on time, as before", async () => {
    const r = new LiveRecord(PAGE, "i2t2-free");
    const c = clock(r.entries().at(-1)!.at);
    const record = r.record as EvidenceRecord;
    const dispatch = (request: ActionRequest) => {
      const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action } as never);
      const out = Promise.resolve({ ok: true as const, seq: e.seq });
      return { accepted: out, completed: out };
    };
    const external = createFloodExternal({ record: r.record, dispatch, page: PAGE, vocabulary: floodAdapter.vocabulary, switches: { "statements=1": true, family: false, "model=recorded": false }, rules: { pausedPastPeak: true } });
    createFloodSituationsSource({ record: r.record, external, schedule: c.schedule, now: c.now });
    r.start({ storm: 3 }).cut("restart", 10, prefixOf(curveSeries(HEAVY_LONG, 337), 8));
    c.to(r.entries().at(-1)!.at + 20_000);
    await flush();
    expect(pointed(r)).toEqual(["time-slider"]);
  });
});
