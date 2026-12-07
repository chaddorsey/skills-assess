// The inspector's five views. Each renders one panel from a ViewCtx; none
// holds state of its own (mount.ts keeps the filters, the selection and the
// evaluation chosen). Every number shown names where it comes from in
// docs/completion/inspector.md.
import {
  ENGINE_BUDGET,
  INVESTIGATION_GAPS,
  LADDER_RUNGS,
  LADDER_WAIT_MS,
  NOTICING_TARGET_IDS,
  REASONING_DIMENSIONS,
  type AssistanceState,
  type EvidenceEntry,
  type LadderRung,
} from "@hazbot/contracts";
import { append, h, type Child } from "./dom";
import {
  ASSISTANCE_STYLE,
  budgetFromRecord,
  episodesFromRecord,
  questionClosedAt,
  recordRow,
  runRow,
  savedView,
  IDEAS_NO_STATEMENTS,
  SAVED_NO_ATTACHMENTS,
  SAVED_NONE,
  SAVED_NOTE,
  RUNS_EMPTY_NO_LIFECYCLE,
  RUNS_EMPTY_NONE_YET,
  ACTOR_LABEL,
  seconds,
  type Derived,
  type GenericRuns,
  type IdeasView,
  type EvaluationPoint,
  type Explained,
  type InspectedEngine,
  type RowActor,
  type SavedView,
} from "./model";

export interface ViewCtx {
  readonly entries: readonly EvidenceEntry[];
  readonly derived: () => Derived;
  // The record's clock now (live), or the last entry's time (a loaded file).
  readonly now: number;
  readonly live: boolean;
  readonly engine: InspectedEngine | null;
  seqLink(seq: number): HTMLElement;
  // When the inspector first saw episode `id` waiting at `rung`; null if not seen.
  waitSince(id: number, rung: number): number | null;
}

const KIND_SHORT: Record<string, string> = {
  "student-event": "event",
  "action-dispatched": "action",
  "action-rejected": "rejected",
  "action-expired": "expired",
  "hold-released": "hold off",
  "hold-expired": "hold end",
  "intent-refused": "refused",
  elicitation: "question",
};

export function assistChip(a: AssistanceState | null): Child {
  if (a === null) return h("span", { class: "hi-note" }, "—");
  const s = ASSISTANCE_STYLE[a];
  return h("span", { class: "hi-assist", style: `background:${s.colour}`, "data-assistance": a }, s.label);
}

const seqs = (ctx: ViewCtx, xs: readonly number[]): Child => {
  if (xs.length === 0) return h("span", { class: "hi-note" }, "no entries");
  const span = h("span");
  xs.forEach((s, i) => append(span, i ? " " : "", ctx.seqLink(s)));
  return span;
};
const kv = (...pairs: [string, Child][]): HTMLElement => {
  const dl = h("dl", { class: "hi-kv" });
  for (const [k, v] of pairs) append(dl, h("dt", {}, k), h("dd", {}, v));
  return dl;
};

// ---- Record ---------------------------------------------------------------------------

export interface RecordUi {
  readonly hiddenKinds: ReadonlySet<string>;
  readonly hiddenActors: ReadonlySet<RowActor>;
  readonly expanded: ReadonlySet<number>;
  readonly hideMouse: boolean;
  toggleMouse(): void;
  toggleKind(kind: string): void;
  toggleActor(actor: RowActor): void;
  toggleRow(seq: number): void;
}

export function renderRecord(panel: HTMLElement, ctx: ViewCtx, ui: RecordUi): void {
  const { entries } = ctx;
  const start = entries[0]?.at ?? 0;
  const counts = new Map<string, number>();
  for (const e of entries) counts.set(e.kind, (counts.get(e.kind) ?? 0) + 1);
  const kinds = h("div", { class: "hi-filters", role: "group", "aria-label": "Show kinds" }, h("span", { class: "hi-flabel" }, "Kinds:"));
  for (const [k, n] of counts) {
    const b = h("button", { type: "button", class: "hi-chip", "aria-pressed": String(!ui.hiddenKinds.has(k)), "data-filter-kind": k }, `${k} ${n}`);
    b.addEventListener("click", () => ui.toggleKind(k));
    kinds.append(b);
  }
  const actors = h("div", { class: "hi-filters", role: "group", "aria-label": "Show actors" }, h("span", { class: "hi-flabel" }, "Actors:"));
  for (const a of ["student", "hazbot", "activity", "sibling"] as const) {
    const b = h("button", { type: "button", class: "hi-chip", "aria-pressed": String(!ui.hiddenActors.has(a)), "data-filter-actor": a }, a);
    b.addEventListener("click", () => ui.toggleActor(a));
    actors.append(b);
  }
  const isMouse = (e: EvidenceEntry): boolean => e.kind === "student-event" && /^SimulationMouse(Enter|Leave)$/.test(e.name);
  const mouseCount = entries.filter(isMouse).length;
  const mouse = h("button", { type: "button", class: "hi-chip", "aria-pressed": String(!ui.hideMouse), "data-testid": "inspector-filter-mouse" }, `mouse enter/leave ${mouseCount}`);
  mouse.addEventListener("click", () => ui.toggleMouse());
  actors.append(mouse);
  const body = h("tbody");
  let shown = 0;
  for (const e of entries) {
    if (ui.hideMouse && isMouse(e)) continue;
    const r = recordRow(e, start);
    if (ui.hiddenKinds.has(r.kind) || ui.hiddenActors.has(r.actor)) continue;
    shown++;
    const open = ui.expanded.has(r.seq);
    const tr = h(
      "tr",
      { class: "hi-row", tabindex: 0, "data-seq": r.seq, "data-kind": r.kind, "data-actor": r.actor, "aria-expanded": String(open), "data-testid": "inspector-record-row" },
      h("td", { class: "hi-mono" }, r.seq),
      h("td", { class: "hi-mono" }, r.t),
      h("td", { title: r.kind }, KIND_SHORT[r.kind] ?? r.kind),
      h("td", { class: "hi-what" }, r.what),
      h("td", { class: "hi-actor" }, ACTOR_LABEL[r.actor]),
      h("td", {}, assistChip(r.assistance)),
      h("td", {}, r.source ?? ""),
    );
    tr.addEventListener("click", () => ui.toggleRow(r.seq));
    tr.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        ui.toggleRow(r.seq);
      }
    });
    body.append(tr);
    if (open) body.append(h("tr", { class: "hi-detail", "data-detail-seq": r.seq }, h("td", { colspan: 7 }, h("pre", { class: "hi-json", "data-testid": "inspector-json" }, JSON.stringify(e, null, 2)))));
  }
  const table = h(
    "table",
    { class: "hi-table hi-rec", "aria-label": "Record entries" },
    h("colgroup", {}, h("col", { style: "width:2.6em" }), h("col", { style: "width:3.9em" }), h("col", { style: "width:4.3em" }), h("col"), h("col", { style: "width:4.9em" }), h("col", { style: "width:6.2em" }), h("col", { style: "width:2.8em" })),
    h("thead", {}, h("tr", {}, ...["seq", "time", "kind", "what", "actor", "help", "src"].map((c) => h("th", { scope: "col" }, c)))),
    body,
  );
  panel.replaceChildren(
    kinds,
    actors,
    h("p", { class: "hi-note", "data-testid": "inspector-record-count" }, `${shown} of ${entries.length} entries shown. Time is since the first entry. Click a row (or Enter) for its JSON.`),
    table,
  );
}

// ---- Runs -----------------------------------------------------------------------------

export function renderRuns(panel: HTMLElement, ctx: ViewCtx): void {
  const d = ctx.derived();
  const f = d.facts;
  const out: Child[] = [
    h("p", { class: "hi-note" }, `Page ${d.page ?? "none"}; the page's variable: ${f.targetVariable ?? "none"}. From deriveFacts over the record (the engine's own facts).`),
  ];
  if (f.inProgress) out.push(h("p", { class: "hi-big" }, "A run is in progress (started at ", ctx.seqLink(f.inProgress.startedSeq), ")."));
  if (f.runs.length === 0) out.push(h("p", {}, "No completed run on this page yet."));
  for (const r of [...f.runs].reverse()) {
    const row = runRow(r);
    out.push(
      h(
        "section",
        { class: "hi-card", "data-test": row.testKind, "data-testid": "inspector-run", "aria-label": `Run ${row.run}` },
        h("h4", {}, `Run ${row.run} — ${row.test}`),
        kv(
          ["entries", h("span", {}, ctx.seqLink(r.startedSeq), " to ", ctx.seqLink(r.endedSeq))],
          ["setup", h("span", {}, ...row.zones.flatMap((z, i) => [i ? h("br") : null, z]))],
          ["sparks, wind", `${row.sparks}; ${row.wind}`],
          ["zones differ on", row.differBetweenZones || "nothing (zones identical)"],
          ["vs previous run", row.differFromPrevious || "same setup"],
          ["at starting state", r.atStartingState === null ? "unknown for this page" : r.atStartingState ? "yes" : "no"],
          ["burned", row.burned.join("; ")],
          ["level-2 code", h("span", { class: "hi-mono" }, row.code)],
          ["graph after", row.graphAfter],
        ),
      ),
    );
  }
  if (f.abandoned.length) {
    out.push(h("h3", {}, "Runs cut short"));
    out.push(h("ul", { class: "hi-list" }, ...f.abandoned.map((a) => h("li", {}, "started ", ctx.seqLink(a.startedSeq), `, ended by ${a.endedBy} at `, ctx.seqLink(a.endedSeq)))));
  }
  out.push(h("h3", {}, "The researchers' codes for the page"));
  out.push(
    kv(
      ["level 2", h("span", { class: "hi-mono" }, f.codes.level2 || "—")],
      ["level 3", h("span", { class: "hi-mono" }, f.codes.level3 || "—")],
      ["simGroup / ecGroup", `${f.codes.simGroup} / ${f.codes.ecGroup} (category labels, not scores)`],
      ["fair-test runs", f.coverage.fairTestRuns.join(", ") || "none"],
      ["confounded runs", f.coverage.confoundedRuns.join(", ") || "none"],
      ["target values used", `${f.coverage.targetValuesUsed.join(", ") || "none"}${f.coverage.targetValuesAvailable ? ` (the page offers ${f.coverage.targetValuesAvailable.join(", ")})` : ""}`],
    ),
  );
  out.push(...savedSection(ctx, savedView(ctx.entries)));
  panel.replaceChildren(...(out.filter(Boolean) as Node[]));
}

// Plan 005, unit V4: saved items and, per wording of the idea, its
// attachments, at the foot of the Runs view (the whole record, every page).
export function savedSection(ctx: ViewCtx, view: SavedView): HTMLElement[] {
  const out: HTMLElement[] = [h("h3", {}, "Saved items and attachments"), h("p", { class: "hi-note" }, SAVED_NOTE)];
  if (view.items.length === 0) out.push(h("p", { "data-testid": "inspector-saved-none" }, SAVED_NONE));
  else
    out.push(
      h(
        "table",
        { class: "hi-table", "aria-label": "Saved items", "data-testid": "inspector-saved-items" },
        h("thead", {}, h("tr", {}, ...["item", "kind", "page", "saved", "shelf", "replay", "attached"].map((c) => h("th", { scope: "col" }, c)))),
        h(
          "tbody",
          {},
          ...view.items.map((i) =>
            h(
              "tr",
              { "data-testid": "inspector-saved-item", "data-item": i.item, "data-on-shelf": String(i.onShelf) },
              h("td", { class: "hi-mono" }, i.item),
              h("td", {}, i.kind),
              h("td", {}, i.page),
              h("td", {}, ctx.seqLink(i.savedSeq)),
              h("td", {}, i.onShelf ? "on the shelf" : "removed"),
              h("td", {}, i.reproducible),
              h("td", {}, i.attached ? "attached" : "never attached"),
            ),
          ),
        ),
      ),
    );
  if (view.current !== null) out.push(h("p", { "data-testid": "inspector-saved-current" }, view.current));
  if (view.wordings.length === 0) {
    if (view.items.length > 0) out.push(h("p", { class: "hi-note", "data-testid": "inspector-saved-no-attachments" }, SAVED_NO_ATTACHMENTS));
    return out;
  }
  for (const w of view.wordings) {
    const list =
      w.attachments.length === 0
        ? h("p", { class: "hi-note" }, "nothing attached now")
        : h(
            "ul",
            { class: "hi-list" },
            ...w.attachments.map((a) =>
              h(
                "li",
                { "data-testid": "inspector-saved-attachment", "data-item": a.item, "data-stance": a.stance, "data-bears": a.bears === null ? "absent" : String(a.bears) },
                h("strong", {}, a.stance),
                " ",
                h("span", { class: "hi-mono" }, a.item),
                ` (${a.kind ?? "?"}${a.onShelf ? "" : ", removed from the shelf"}), by `,
                ctx.seqLink(a.seq),
                `; page ${a.page}; ${a.run}; ${a.bearing}`,
              ),
            ),
          );
    out.push(
      h(
        "div",
        { class: "hi-card", "data-testid": "inspector-saved-wording", "data-seq": w.seq, "data-current": String(w.current) },
        h("h4", {}, `Wording v${w.version} `, ctx.seqLink(w.seq), `${w.current ? " (the current idea)" : ""}`),
        kv(["page", w.page], ["frame", w.frame]),
        list,
      ),
    );
  }
  return out;
}

// The generic Runs view (plan 004, K5, K9): for a simulation whose adapter has
// no engine. The core fields of each completed run and whatever the adapter's
// formatter returns; an empty-state line when there is none.
export function renderGenericRuns(panel: HTMLElement, ctx: ViewCtx, view: GenericRuns): void {
  const out: Child[] = [h("p", { class: "hi-note" }, "From the simulation's own run lifecycle and run data (no engine on this simulation).")];
  if (view.inProgress !== null) out.push(h("p", { class: "hi-big" }, "A run is in progress (started at ", ctx.seqLink(view.inProgress), ")."));
  if (view.runs.length === 0) {
    out.push(h("p", { "data-testid": "inspector-runs-empty" }, view.lifecycle ? RUNS_EMPTY_NONE_YET : RUNS_EMPTY_NO_LIFECYCLE));
  }
  for (const r of [...view.runs].reverse()) {
    const c = r.core;
    out.push(
      h(
        "section",
        { class: "hi-card", "data-testid": "inspector-run", "aria-label": `Run ${c.run}` },
        h("h4", {}, `Run ${c.run}`),
        kv(
          ["entries", h("span", {}, ctx.seqLink(c.startedSeq), " to ", ctx.seqLink(c.endedSeq))],
          ["page", c.rung ?? "none"],
          ["supports", seqs(ctx, c.supports.map((s) => s.seq))],
          ...r.lines.map((l): [string, Child] => [l.label, l.value]),
        ),
      ),
    );
  }
  if (view.abandoned.length) {
    out.push(h("h3", {}, "Runs cut short"));
    out.push(h("ul", { class: "hi-list" }, ...view.abandoned.map((a) => h("li", {}, "started ", ctx.seqLink(a.startedSeq), ", recorded at ", ctx.seqLink(a.seq)))));
  }
  panel.replaceChildren(...(out.filter(Boolean) as Node[]));
}

// ---- Learner state ----------------------------------------------------------------------

const GAP_TEXT: Record<string, string> = {
  "not-run": "no completed run on the page",
  "prediction-not-made": "runs completed, and no think version was saved before the first",
  "at-starting-state": "no fair test yet; runs at the page's starting state",
  "target-not-varied": "no fair test yet; no run varied the page's variable between zones",
  "single-condition": "no fair test yet; every run used one value of the page's variable",
  confounded: "no fair test yet; runs varied the page's variable together with another",
  "sparks-missing": "no fair test yet; runs varied only the variable, without one spark per zone",
  "graph-not-seen": "a fair test exists; the graph was not in view after any fair run",
  "claim-not-stated": "no think version on the page",
  "claim-not-revisited": "a fair test and a claim exist; the claim was not saved or kept after the first fair run",
};

export function renderLearner(panel: HTMLElement, ctx: ViewCtx): void {
  const d = ctx.derived();
  const s = d.state;
  const out: Child[] = [h("p", { class: "hi-note" }, `From deriveState over the record (page ${d.page ?? "none"}, inquiry ${s.inquiry ?? "none"}). No field is a score.`)];

  out.push(h("h3", {}, "Process gaps"));
  const inv = s.process.investigation;
  if (!inv) out.push(h("p", {}, "No investigation: the page has no inquiry type."));
  else {
    out.push(h("p", {}, `Well formed: ${inv.wellFormed === null ? "undetermined" : inv.wellFormed ? "yes (no gap)" : "no"}${inv.undetermined ? ` — ${inv.undetermined}` : ""}. Fair-test runs: ${inv.fairTestRuns.join(", ") || "none"}.`));
    if (inv.gaps.length)
      out.push(
        h(
          "ul",
          { class: "hi-list", "data-testid": "inspector-gaps" },
          ...inv.gaps.map((g) => h("li", {}, h("strong", {}, g.gap), ` (${INVESTIGATION_GAPS[g.gap]}): ${GAP_TEXT[g.gap] ?? ""} — `, seqs(ctx, g.seqs))),
        ),
      );
  }
  out.push(h("h3", {}, "Process observed"));
  for (const [phase, obs] of Object.entries(s.process.phases)) {
    out.push(h("p", {}, h("strong", {}, `${phase}: `), obs.length === 0 ? h("span", { class: "hi-note" }, "nothing observed") : h("span", {}, ...obs.flatMap((o, i) => [i ? "; " : "", `${o.fact}${o.fact === "run-cited" ? " (old run slot)" : ""} `, seqs(ctx, o.seqs)]))));
  }

  out.push(h("h3", {}, "Noticing, per target"));
  const nbody = h("tbody");
  for (const t of NOTICING_TARGET_IDS) {
    const n = s.noticing[t];
    const first: Child =
      n.status === "done"
        ? h("span", {}, `${n.first.actor} `, assistChip(n.first.assistance), " ", ctx.seqLink(n.first.seq))
        : n.status === "not-observable"
          ? h("span", { class: "hi-note", title: n.reason }, "not observable")
          : h("span", { class: "hi-note" }, "not observed");
    const byStudent: Child = n.status === "done" ? (n.firstByStudent ? h("span", {}, assistChip(n.firstByStudent.assistance), " ", ctx.seqLink(n.firstByStudent.seq)) : "never") : "";
    nbody.append(h("tr", {}, h("td", {}, t), h("td", {}, first), h("td", {}, byStudent), h("td", {}, n.highestRungReached === null ? "—" : `${n.highestRungReached} ${LADDER_RUNGS[n.highestRungReached]!.name}`)));
  }
  out.push(
    h(
      "table",
      { class: "hi-table" },
      h("colgroup", {}, h("col", { style: "width:7.5em" }), h("col"), h("col", { style: "width:9em" }), h("col", { style: "width:6em" })),
      h("thead", {}, h("tr", {}, ...["target", "first, by whom", "first by student", "highest rung"].map((c) => h("th", { scope: "col" }, c)))),
      nbody,
    ),
  );

  out.push(h("h3", {}, "Reasoning: dimensions"));
  for (const dim of REASONING_DIMENSIONS) {
    const ds = s.reasoning.dimensions[dim];
    out.push(h("p", {}, h("strong", {}, `${dim}: `), ds.status === "not-observed" ? h("span", { class: "hi-note" }, "not observed") : h("span", {}, ...ds.by.flatMap((b, i) => [i ? "; " : "", `${b.source} `, seqs(ctx, b.seqs)]))));
  }
  if (s.reasoning.links.length) out.push(h("p", {}, "Links: ", ...s.reasoning.links.flatMap((l, i) => [i ? "; " : "", `${l.box} v${l.version} links ${l.dimensions.join(" + ")} `, ctx.seqLink(l.seq)])));
  out.push(h("h3", {}, "Reasoning: warrants"));
  for (const [k, w] of Object.entries(s.reasoning.warrants)) {
    out.push(h("p", {}, h("strong", {}, `${k}: `), w.status === "not-observable" ? h("span", { class: "hi-note" }, `not observable — ${w.reason}`) : h("span", {}, `${w.status} `, seqs(ctx, w.seqs))));
  }

  out.push(h("h3", {}, "Claim (the think box)"));
  const c = s.claim;
  if (!c) out.push(h("p", { class: "hi-note" }, "No claim saved on this page."));
  else {
    out.push(h("blockquote", { class: "hi-quote" }, c.current.text || "(empty)"));
    out.push(
      kv(
        ["version", h("span", {}, `${c.current.version}${c.history.length > 1 ? ` of ${c.history.length}` : ""} `, ctx.seqLink(c.current.seq))],
        ["frame", c.current.frame ? `${c.current.frame.variable} → ${c.current.frame.outcome} will ${c.current.frame.direction}` : "free text (no frame)"],
        ["help", assistChip(c.current.assistance)],
        // Plan 005, V4: these read the old run slot and the latest run, never
        // an attached item (attachments are in the Runs view).
        ["cites runs (old run slot)", c.current.citedRuns.join(", ") || "none"],
        ["latest bearing run (the latest run, not an attached item)", c.latestRelevantRun ? `run ${c.latestRelevantRun.run} (${c.latestRelevantRun.comparison}, ${c.latestRelevantRun.controlled ? "controlled" : "not controlled"}; observed ${c.latestRelevantRun.observed ?? "?"}; agrees ${c.latestRelevantRun.agrees ?? "?"})` : "none"],
        ["since this version", between(ctx, c.sinceCurrent)],
      ),
    );
    out.push(h("p", { class: "hi-note" }, "Versions, oldest first, with what happened between them:"));
    out.push(
      h(
        "ol",
        { class: "hi-list" },
        ...c.history.map((v) =>
          h(
            "li",
            {},
            h("strong", {}, `v${v.version} `),
            ctx.seqLink(v.seq),
            `${v.prediction ? " (prediction)" : ""}${v.frameChanged ? " frame changed" : v.frameChanged === false ? " frame unchanged" : ""}`,
            h("br"),
            "between: ",
            between(ctx, v.between),
            v.previousTestedBy ? h("span", {}, h("br"), `previous version tested by run ${v.previousTestedBy.run}: observed ${v.previousTestedBy.observed ?? "?"}, agrees ${v.previousTestedBy.agrees ?? "?"}`) : null,
          ),
        ),
      ),
    );
  }
  panel.replaceChildren(...(out.filter(Boolean) as Node[]));
}

function between(ctx: ViewCtx, b: { runsCompleted: readonly number[]; runsAbandoned: readonly number[]; supports: readonly number[]; elicitationsAnswered: readonly number[] }): Child {
  const parts: Child[] = [];
  const add = (label: string, c: Child) => parts.push(parts.length ? "; " : "", label, c);
  if (b.runsCompleted.length) add(`runs ${b.runsCompleted.join(", ")} completed`, "");
  if (b.runsAbandoned.length) add("runs cut short ", seqs(ctx, b.runsAbandoned));
  if (b.supports.length) add("supports ", seqs(ctx, b.supports));
  if (b.elicitationsAnswered.length) add("answers ", seqs(ctx, b.elicitationsAnswered));
  return parts.length ? h("span", {}, ...parts) : h("span", { class: "hi-note" }, "nothing");
}

// ---- Policy -----------------------------------------------------------------------------

export interface PolicyUi {
  readonly points: readonly EvaluationPoint[];
  // "now", or the seq of the engine action whose evaluation is shown.
  readonly selected: number | "now";
  readonly automatic: boolean;
  readonly explained: Explained | null;
  // The live session's `model=` value, or null: then the built-in policy is off.
  readonly externalModel: string | null;
  select(value: string): void;
}

const STATUS_TEXT = { fired: "FIRED", "would-fire": "WOULD FIRE", "not-applicable": "NOT APPLICABLE" } as const;

export function renderPolicy(panel: HTMLElement, ctx: ViewCtx, ui: PolicyUi): void {
  const select = h("select", { id: "hi-eval", "data-testid": "inspector-eval" });
  append(select, h("option", { value: "auto", selected: ui.automatic }, "Latest evaluation (follows the record)"));
  append(select, h("option", { value: "now", selected: !ui.automatic && ui.selected === "now" }, ctx.live ? "Now, re-evaluated" : "At the end of the file"));
  for (const p of [...ui.points].reverse()) append(select, h("option", { value: String(p.seq), selected: !ui.automatic && ui.selected === p.seq }, `Before ${p.label}`));
  select.addEventListener("change", () => ui.select(select.value));
  const ex = ui.explained;
  const out: Child[] = [
    ui.externalModel !== null
      ? h(
          "p",
          { class: "hi-warn", role: "note", "data-testid": "inspector-policy-off" },
          `The built-in policy is OFF: model=${ui.externalModel} is driving Hazbot. The rows below say what the built-in policy WOULD do; none of them acts.`,
        )
      : null,
    h("p", {}, h("label", { for: "hi-eval" }, "Evaluation: "), select),
    h(
      "p",
      { class: "hi-note", "data-testid": "inspector-eval-label" },
      ui.selected === "now"
        ? `Re-evaluated over the whole record ${ctx.live ? "now" : "at its last entry"}.`
        : `What the engine read just before it wrote #${ui.selected}: the record up to #${ui.selected - 1}, at that entry's time.`,
      ex ? ` Fired keys ${ex.firedFrom === "live" ? "are the engine's own set" : "are rebuilt from the record (as after a reload)"}.` : "",
    ),
  ];
  if (!ex) {
    panel.replaceChildren(...(out as Node[]), h("p", {}, "Nothing to evaluate."));
    return;
  }
  const e = ex.explanation;
  out.push(h("p", {}, `Latest completed run: ${e.latestRun ?? "none"}${e.runInProgress ? "; a run is in progress" : ""}.${e.gate ? ` Gate: ${e.gate}.` : ""}`));
  const body = h("tbody");
  for (const r of e.rows) {
    body.append(
      h(
        "tr",
        { "data-row": r.row, "data-status": r.status, "data-testid": "inspector-policy-row" },
        h("td", { class: "hi-mono" }, r.row),
        h("td", {}, h("span", { class: "hi-status", "data-status": r.status }, STATUS_TEXT[r.status])),
        h("td", {}, h("div", {}, r.name), h("div", { class: r.status === "not-applicable" ? "hi-note" : "" }, r.reason)),
      ),
    );
  }
  out.push(
    h(
      "table",
      { class: "hi-table", "aria-label": "Policy rows" },
      h("colgroup", {}, h("col", { style: "width:1.8em" }), h("col", { style: "width:9.8em" }), h("col")),
      h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "row"), h("th", { scope: "col" }, "status"), h("th", { scope: "col" }, "condition, and why"))),
      body,
    ),
  );
  const firing = e.rows.filter((r) => r.status === "fired").flatMap((r) => r.decisions);
  out.push(h("p", { class: "hi-note" }, firing.length ? `The engine acts on the first fired decision (${firing[0]!.key}); the rest wait for the next evaluation. An episode or a question card already open makes it wait.` : "No row fires: the engine does nothing at this evaluation."));
  out.push(h("h3", {}, "Fired keys"));
  out.push(h("p", { class: "hi-mono", "data-testid": "inspector-fired-keys" }, ex.fired.length ? ex.fired.join("  ") : "none"));
  panel.replaceChildren(...(out as Node[]));
}

// ---- Ladder -----------------------------------------------------------------------------

const rungLabel = (r: number | null): string => (r === null ? "—" : `${r} ${LADDER_RUNGS[r]?.name ?? ""}`);

export function renderLadder(panel: HTMLElement, ctx: ViewCtx): void {
  const d = ctx.derived();
  const out: Child[] = [];
  const quietMs = ENGINE_BUDGET.minQuietIntervalMs;
  const qClosed = questionClosedAt(d.signals, ctx.entries, ctx.now);
  const countdown = (until: number | null): string => (until === null ? "no interval running" : until > ctx.now ? `ends in ${seconds(until - ctx.now)}` : "over");
  if (ctx.live && ctx.engine) {
    const ls = ctx.engine.ladder();
    const st = ctx.engine.status();
    out.push(h("h3", {}, "Open episode"));
    if (ls.open) {
      const o = ls.open;
      const since = o.phase === "waiting" && o.rung !== null ? ctx.waitSince(o.id, o.rung) : null;
      const wait = o.rung !== null ? LADDER_WAIT_MS[o.rung as LadderRung] : null;
      const next =
        o.phase !== "waiting" || wait === null
          ? "realising the rung (the wait starts when its actions finish)"
          : since === null
            ? `waiting up to ${seconds(wait)} (started before the inspector looked)`
            : `${seconds(wait - (ctx.now - since))} until it climbs or ends (wait ${seconds(wait)})`;
      out.push(
        kv(
          ["intent → target", `${o.intent} → ${o.target}`],
          ["episode", `#${o.id}, source ${o.source}`],
          ["rung now", `${rungLabel(o.rung)} (started ${rungLabel(o.startRung)}, ceiling ${rungLabel(o.ceiling)})`],
          ["phase", o.phase],
          ["next climb", next],
          ["supports", seqs(ctx, o.supportSeqs)],
        ),
      );
    } else out.push(h("p", { class: "hi-note" }, `No episode open.${st.openQuestion ? ` A question card is open (${st.openQuestion}).` : ""}`));
    out.push(h("h3", {}, "Budget (this page visit)"));
    const used = ls.budget.started + st.questionsAsked;
    out.push(
      kv(
        ["used", `${used} of ${ENGINE_BUDGET.maxInterventionsPerPageVisit} (${ls.budget.started} episode(s) + ${st.questionsAsked} question(s))`],
        ["remaining", `${Math.max(0, ENGINE_BUDGET.maxInterventionsPerPageVisit - used)}`],
        ["quiet after episode", countdown(ls.budget.lastEndedAt === null ? null : ls.budget.lastEndedAt + quietMs)],
        ["quiet after question", countdown(qClosed === null ? null : qClosed + quietMs)],
        ["run in progress", ls.runInProgress ? `yes: nothing above rung ${ENGINE_BUDGET.maxRungDuringRun} (${LADDER_RUNGS[ENGINE_BUDGET.maxRungDuringRun].name})` : "no: no cap"],
        ["policy", `${st.active ? "active" : "inactive"} — ${st.note}`],
      ),
    );
    out.push(h("h3", {}, "Fade memory per target"));
    out.push(
      h(
        "table",
        { class: "hi-table" },
        h("thead", {}, h("tr", {}, ...["target", "last rung reached", "next start (fade)"].map((c) => h("th", { scope: "col" }, c)))),
        h("tbody", {}, ...Object.entries(ls.targets).map(([t, m]) => h("tr", {}, h("td", {}, t), h("td", {}, rungLabel(m.lastRung)), h("td", {}, m.fadeStart === null ? "the row's own rung" : rungLabel(m.fadeStart))))),
      ),
    );
  } else {
    const b = budgetFromRecord(ctx.entries, d.facts);
    out.push(h("p", { class: "hi-note" }, "From the record (a loaded file has no live ladder). Replies to a question, which the ladder does not count, are not told apart here."));
    const open = episodesFromRecord(ctx.entries).filter((e) => !e.holdBack && e.outcome === null).at(-1);
    out.push(h("h3", {}, "Open episode"));
    out.push(open ? kv(["intent → target", `${open.intent} → ${open.target}`], ["rungs so far", open.rungs.map(rungLabel).join(" → ")], ["supports", seqs(ctx, open.supportSeqs)]) : h("p", { class: "hi-note" }, "None open at the end of the record."));
    out.push(h("h3", {}, "Budget (the last page visit)"));
    const used = b.episodesShown + b.questionsAsked;
    out.push(
      kv(
        ["used", `${used} of ${b.max} (${b.episodesShown} episode(s) that showed something + ${b.questionsAsked} question(s))`],
        ["quiet after episode", countdown(b.lastEndedAt === null ? null : b.lastEndedAt + quietMs)],
        ["quiet after question", countdown(qClosed === null ? null : qClosed + quietMs)],
        ["run in progress", b.runInProgress ? `yes: nothing above rung ${ENGINE_BUDGET.maxRungDuringRun}` : "no"],
      ),
    );
  }
  out.push(h("h3", {}, "Recent episodes (newest first)"));
  const eps = episodesFromRecord(ctx.entries).slice(-8).reverse();
  if (eps.length === 0) out.push(h("p", { class: "hi-note" }, "None yet."));
  else
    out.push(
      h(
        "table",
        { class: "hi-table", "data-testid": "inspector-episodes" },
        h("colgroup", {}, h("col"), h("col", { style: "width:8em" }), h("col", { style: "width:7.5em" }), h("col", { style: "width:6.5em" })),
        h("thead", {}, h("tr", {}, ...["intent → target", "rungs", "outcome", "first support"].map((c) => h("th", { scope: "col" }, c)))),
        h(
          "tbody",
          {},
          ...eps.map((ep) =>
            h(
              "tr",
              {},
              h("td", {}, `${ep.intent} → ${ep.target}`, ep.decisionKey ? h("span", { class: "hi-note hi-mono" }, ` [${ep.decisionKey}]`) : null, ep.source !== "rules" ? ` (${ep.source})` : ""),
              h("td", {}, ep.rungs.join(" → ")),
              h("td", {}, ep.holdBack ? "hold back (nothing shown)" : (ep.outcome ?? "open")),
              h("td", {}, ctx.seqLink(ep.supportSeqs[0]!)),
            ),
          ),
        ),
      ),
    );
  panel.replaceChildren(...(out.filter(Boolean) as Node[]));
}

// Plan 007, unit T7. Plain data in, plain DOM out; nothing is coloured as good
// or bad, no polarity is called a finding, and no count is shown as a level.
export function renderIdeas(panel: HTMLElement, ctx: ViewCtx, view: IdeasView): void {
  const out: Child[] = [h("p", { class: "hi-note" }, "What the record holds, as filed by the engine's own derivation. An item is a response or a set-up, not a finding about the student; no response is right or wrong.")];

  out.push(h("h3", {}, "Statements posed and answered"));
  if (view.posings.length === 0) out.push(h("p", { class: "hi-note", "data-testid": "inspector-ideas-no-posings" }, IDEAS_NO_STATEMENTS));
  for (const p of view.posings) {
    const answers =
      p.answers.length === 0
        ? h("span", { class: "hi-note" }, "no answer")
        : h(
            "ol",
            { class: "hi-list" },
            ...p.answers.map((a) =>
              h(
                "li",
                { "data-testid": "inspector-ideas-answer", "data-seq": a.seq },
                ctx.seqLink(a.seq),
                // Plan 016, unit L6c (b): "items cited" only when the answer cites a saved item.
                ` ${a.response}; runs cited: ${a.runs.length ? a.runs.join(", ") : "none"}; ${a.items ? `items cited: ${a.items.join(", ")}; ` : ""}prediction ${a.predicted ? "given" : "not given"}; `,
                assistChip(a.assistance),
              ),
            ),
          );
    out.push(
      h(
        "div",
        { class: "hi-card", "data-testid": "inspector-ideas-posing", "data-seq": p.seq, "data-statement": p.statementId },
        h("h4", {}, ctx.seqLink(p.seq), ` ${p.statementId}`),
        h("p", { class: "hi-quote" }, p.words),
        kv(["presenter", p.presenter], ["support", p.supportSeq === null ? h("span", { class: "hi-note" }, "none") : ctx.seqLink(p.supportSeq)], ["answers", answers]),
      ),
    );
  }

  out.push(h("h3", {}, "Idea nodes"));
  if (view.nodesNote !== null) out.push(h("p", { class: "hi-note", "data-testid": "inspector-ideas-note" }, view.nodesNote));
  for (const n of view.nodes) {
    const items =
      n.items.length === 0
        ? h("span", { class: "hi-note" }, "not observed")
        : h(
            "ol",
            { class: "hi-list" },
            ...n.items.map((i) =>
              h(
                "li",
                { "data-testid": "inspector-ideas-item", "data-seq": i.seq },
                ctx.seqLink(i.seq),
                ` page ${i.page ?? "none"}; ${i.kind}; ${i.polarity}${i.statementId === null ? "" : `; ${i.statementId}`}; `,
                assistChip(i.assistance),
              ),
            ),
          );
    out.push(h("div", { class: "hi-card", "data-testid": "inspector-ideas-node", "data-node": n.nodeId, "data-observed": String(n.items.length > 0) }, h("h4", {}, n.nodeId, h("span", { class: "hi-note" }, ` ${n.nodeKind}`)), items));
  }
  panel.replaceChildren(...(out.filter(Boolean) as Node[]));
}
