// Plan 033, unit G4 (docs/completion/033-G4.md): the guidance inspector. A read-only developer and researcher panel,
// only when the URL carries BOTH a known `guidance=` mode and `inspect=1`. It is its own small panel at the lower
// right (the existing inspector's drawer and its tabs are untouched). It reads the journal and the replay; it never
// appends to the native record, dispatches, answers, or sends anything.
//
// Two views:
//  - LIVE: one row per opportunity in this page's journal: the boundary, what was detected, the hard checks, who
//    owned the decision, the decision(s), what was presented (in this build: nothing; a reservation is "planned
//    only"), and what the learner did afterwards, in a separate column that no decision could see.
//  - REPLAY: a synthetic investigation from fixtures/guidance, run through the same reader, detectors, selector and
//    coordinator, printed step by step (guidance/replay.ts). `guidance-replay=<fixture id>` opens one at load.
//
// Every element it creates carries a `data-guidance` attribute; without the switches none exists.
import type { JournalRow, JournalSink } from "@hazbot/contracts";
import { renderTrace, replayFixture, type RecordedOutcomes, type ReplayFixture } from "../guidance/replay";

export const GUIDANCE_REPLAY_PARAM = "guidance-replay";
const STYLE_ID = "hazbot-guidance-panel-style";
const CSS = `
[data-guidance="panel"]{position:fixed;right:8px;bottom:8px;z-index:2147483000;width:min(344px,calc(100vw - 16px));max-height:55vh;overflow:auto;
  box-sizing:border-box;padding:6px 10px 8px;border-radius:8px;border:1px solid #1f2a44;background:#f7f9fc;color:#14192b;font:12px/1.4 ui-monospace,Menlo,monospace;
  box-shadow:0 4px 16px rgba(0,0,0,.25)}
[data-guidance="panel"] summary{cursor:pointer;font-weight:700}
[data-guidance="panel"] table{border-collapse:collapse;width:100%;margin-top:6px}
[data-guidance="panel"] th,[data-guidance="panel"] td{border-top:1px solid #c9d2e3;padding:3px 5px;text-align:left;vertical-align:top}
[data-guidance="panel"] th{font-weight:700;background:#e9eef7}
[data-guidance="later"]{background:#fff6e0}
[data-guidance="panel"] pre{white-space:pre-wrap;margin:6px 0 0;padding:6px;background:#10162a;color:#e8ecf6;border-radius:6px;max-height:34vh;overflow:auto}
[data-guidance="panel"] select,[data-guidance="panel"] button{font:inherit;margin-right:6px}
[data-guidance="note"]{margin:4px 0 0;color:#4a5570}
`;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, role: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.dataset.guidance = role;
  if (text !== undefined) e.textContent = text;
  return e;
}

// One line per opportunity, from the journal's rows alone.
export interface PanelRow {
  readonly opportunityId: string;
  readonly boundary: string;
  readonly detected: string;
  readonly checks: string;
  readonly owner: string;
  readonly decisions: string;
  readonly presented: string;
  readonly later: string;
}
export function panelRows(rows: readonly JournalRow[]): PanelRow[] {
  const by = new Map<string, JournalRow[]>();
  for (const r of rows) by.set(r.opportunityId, [...(by.get(r.opportunityId) ?? []), r]);
  return [...by.entries()].map(([opportunityId, rs]) => {
    const of = <T extends JournalRow["payload"]["type"]>(type: T) => rs.flatMap((r) => (r.payload.type === type ? [r.payload as Extract<JournalRow["payload"], { type: T }>] : []));
    const boundary = of("boundary")[0];
    const detected = of("detected")[0];
    const eligibility = of("eligibility")[0];
    const ownership = of("ownership")[0];
    const withdrawal = of("withdrawal")[0];
    const reserved = of("reservation").some((x) => x.held);
    const deliveries = of("delivery");
    const closures = of("closure");
    return {
      opportunityId,
      boundary: boundary ? `${boundary.trigger} @ seq ${boundary.cutoff.throughSeq}` : "",
      detected: detected ? `${detected.rule} on ${detected.focus} (${detected.confidence})${detected.competing ? `; or: ${detected.competing}` : ""}` : "nothing",
      checks: eligibility ? (eligibility.eligible ? "passed" : `excluded: ${eligibility.exclusions.join(", ")}`) : "",
      owner: ownership ? `${ownership.owner} (${ownership.mode})` : opportunityId.startsWith("native-") ? "native host" : "",
      decisions: [...of("decision").map((d) => `${d.source}${d.passive ? " (passive)" : ""}: ${d.code}`), ...(withdrawal ? [`withdrawn: ${withdrawal.code}`] : [])].join(" · "),
      presented: deliveries.length > 0 ? deliveries.map((d) => `${d.realization} by ${d.presenter}, render ${d.render}`).join("; ") + (closures.length > 0 ? ` → ${closures.map((c) => c.cause).join(", ")}` : "") : reserved ? "reserved; planned only" : "nothing",
      later: of("learner").map((l) => `${l.what} (${l.relation}) @ seq ${l.seq}`).join("; "),
    };
  });
}

type FixtureLoader = () => Promise<unknown>;

// Unit G5: what the server said at load (features/guidance.ts ServerStatus), for the panel's one line about it.
export interface PanelServer {
  readonly reached: boolean;
  readonly reviewCode: "set" | "missing";
  readonly serverDelivery: boolean;
  readonly arm: "wait" | "glance" | null;
  readonly why: string | null;
  readonly journal: "kept" | "unavailable" | "not-kept";
  readonly live: boolean;
}
export const serverLine = (v: PanelServer): string =>
  v.reached
    ? `server: delivery ${v.serverDelivery ? "allowed" : "off"} · reviewer code ${v.reviewCode} · arm ${v.arm ?? "none"} · journal ${v.journal} · this session ${v.why === null ? "DELIVERS" : `does not deliver (${v.why})`}`
    : `server: not reached (${v.why ?? "unknown"}) · reviewer code ${v.reviewCode} · this session does not deliver`;

export function mountGuidancePanel(o: { readonly sink: JournalSink; readonly search: string; readonly onChange: (listener: () => void) => void; readonly problem: string | null; readonly server?: PanelServer | null; readonly setReviewCode?: ((code: string | null) => boolean) | null }): { dispose(): void } {
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.dataset.guidance = "style";
    style.textContent = CSS;
    document.head.append(style);
  }
  const s = o.sink.header.session;
  const panel = el("details", "panel");
  // Found in the first hosted review (2026-12-18): at the lower LEFT, 620 px wide, the open panel lay over the
  // simulation's Setup and Spark controls and over Hazbot whenever the inspector (the same `inspect=1`) narrowed the
  // page. It now sits at the lower RIGHT, over the inspector's own column and no wider than it, so it never covers the
  // simulation, its controls or Hazbot. (Was: lower left; folded at first in a delivering session.)
  panel.open = true;
  const summary = el("summary", "summary");
  const mode = el("p", "note", `mode ${s.mode} · owner ${s.owner} · transport ${s.transport} · condition ${s.condition} · delivery ${s.delivery ? "ON" : "off (nothing is shown to the learner)"} · catalog ${s.catalogDigest}`);
  const table = el("table", "live");
  const head = el("tr", "head");
  for (const h of ["boundary", "detected", "hard checks", "owner", "decision", "presented"]) head.append(el("th", "th", h));
  const laterHead = el("th", "later", "later (no decision saw this)");
  head.append(laterHead);
  const body = el("tbody", "rows");
  table.append(head, body);
  const replayBar = el("div", "replay-bar");
  const select = el("select", "replay-select");
  const out = el("pre", "replay-trace");
  out.hidden = true;
  replayBar.append(el("span", "label", "Replay a synthetic investigation: "), select);
  panel.append(summary, mode);
  if (o.problem !== null) panel.append(el("p", "note", `unavailable: ${o.problem}`));
  if (o.server) panel.append(el("p", "server", serverLine(o.server)));
  // The reviewer code: typed once, kept for this tab only, used from the next page load. Never shown back.
  if (o.setReviewCode) {
    const keep = o.setReviewCode;
    const bar = el("form", "code-bar");
    const field = el("input", "code-field");
    field.type = "password";
    field.autocomplete = "off";
    field.placeholder = "reviewer code";
    field.setAttribute("aria-label", "Reviewer code");
    const save = el("button", "code-save", "Keep for this tab and reload");
    save.type = "submit";
    const forget = el("button", "code-forget", "Forget");
    forget.type = "button";
    bar.addEventListener("submit", (e) => {
      e.preventDefault();
      if (field.value.trim().length >= 8 && keep(field.value)) window.location.reload();
    });
    forget.addEventListener("click", () => {
      if (keep(null)) window.location.reload();
    });
    bar.append(field, save, forget);
    panel.append(bar);
  }
  panel.append(table, replayBar, out);
  document.body.append(panel);

  const draw = (): void => {
    const rows = panelRows(o.sink.rows());
    summary.textContent = `Guidance · ${s.mode} · ${rows.length} ${rows.length === 1 ? "opportunity" : "opportunities"} · ${o.sink.rows().length} journal rows`;
    body.replaceChildren(
      ...rows.map((r) => {
        const tr = el("tr", "opportunity");
        tr.dataset.opportunity = r.opportunityId;
        for (const cell of [r.boundary, r.detected, r.checks, r.owner, r.decisions, r.presented]) tr.append(el("td", "cell", cell));
        tr.append(el("td", "later", r.later));
        return tr;
      }),
    );
  };
  draw();
  o.onChange(draw);

  // The fixtures are loaded only when asked for (a separate chunk each); the expected files are never loaded.
  const all = import.meta.glob("../../../../fixtures/guidance/*.json") as Record<string, FixtureLoader>;
  const fixtures = new Map<string, FixtureLoader>();
  for (const [path, loader] of Object.entries(all)) {
    const name = path.split("/").at(-1)!.replace(/\.json$/, "");
    if (!name.endsWith(".expected") && !name.endsWith(".partner")) fixtures.set(name, loader);
  }
  const blank = el("option", "option", "(choose)");
  blank.value = "";
  select.append(blank);
  for (const id of [...fixtures.keys()].sort()) {
    const opt = el("option", "option", id);
    opt.value = id;
    select.append(opt);
  }
  const show = async (id: string): Promise<void> => {
    const loader = fixtures.get(id);
    if (!loader) {
      out.hidden = true;
      return;
    }
    const fixture = ((await loader()) as { default: ReplayFixture }).default;
    const partnerLoader = fixture.partner ? all[`../../../../fixtures/guidance/${fixture.partner}`] : undefined;
    const recorded = partnerLoader ? ((await partnerLoader()) as { default: RecordedOutcomes }).default : null;
    out.textContent = renderTrace(replayFixture(fixture, recorded));
    out.dataset.fixture = id;
    out.hidden = false;
  };
  select.addEventListener("change", () => void show(select.value));
  const asked = new URLSearchParams(o.search).get(GUIDANCE_REPLAY_PARAM);
  if (asked && fixtures.has(asked)) {
    select.value = asked;
    void show(asked);
  }
  return {
    dispose() {
      panel.remove();
      document.getElementById(STYLE_ID)?.remove();
    },
  };
}
