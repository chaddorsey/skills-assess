// Plan 019, unit G6: the dashboard's DOM. Renders a DashboardView (./model.ts); computes nothing. Text is always set
// as text (the inspector's `h`), never as HTML.
import { append, h, type Child } from "../../features/inspector/dom";
import { elapsed } from "../../features/inspector/model";
import { DASHBOARD_SIMS, type DashboardSim } from "./pipeline";
import { NEEDS_MODEL, STATUS_WORDS, type DashboardView, type IndicatorView, type ItemView, type MoveView } from "./model";

export const SIM_LABEL: { readonly [S in DashboardSim]: string } = { "wildfire-model": "Wildfire", "flooding-model": "Flood" };

export interface LiveStatus {
  readonly updatedAt: number;
  readonly why: string;
}

const clock = (at: number | null): string => (at === null ? "—" : new Date(at).toLocaleTimeString([], { hour12: false }));

function cell(k: string, v: Child, testid: string, cls = ""): HTMLElement {
  return h("div", { class: `cell ${cls}` }, h("span", { class: "k" }, k), h("span", { class: "v", "data-testid": testid }, v));
}

function itemList(items: readonly ItemView[], firstAt: number | null): HTMLElement {
  const ul = h("ul", { class: "items" });
  for (const i of items) {
    const seqs = h("ul", { class: "seqs" });
    for (const s of i.seqs) {
      seqs.append(
        h(
          "li",
          { "data-seq": s.seq },
          h("b", {}, `#${s.seq}`),
          ` ${s.at === null ? "—" : `${clock(s.at)} (+${elapsed(s.at - (firstAt ?? s.at))})`} · page ${s.page ?? "—"} · ${s.summary}`,
        ),
      );
    }
    ul.append(
      h(
        "li",
        { "data-testid": "dash-item", "data-item-id": i.id, "data-descriptor": i.descriptor, "data-seqs": i.seqs.map((s) => s.seq).join(","), "data-page": i.page },
        h("span", { class: "desc" }, i.descriptor),
        ` · page ${i.page} · ${i.assistance}`,
        i.statement ? ` · ${i.statement}` : "",
        i.facets.length ? h("span", { class: "muted" }, ` · ${i.facets.join("; ")}`) : "",
        h("div", { class: "muted" }, i.description),
        i.text !== null ? h("div", {}, `As written (names withheld): “${i.text}”`) : "",
        seqs,
      ),
    );
  }
  return ul;
}

function indicator(ind: IndicatorView, hasLevels: boolean, firstAt: number | null, open: ReadonlySet<string>): HTMLElement {
  const head = h(
    "div",
    { class: "ind-head" },
    h("span", { class: "ind-id" }, ind.id),
    h("span", { class: "ind-name" }, ind.name),
    h("span", { class: `chip st-${ind.status}`, "data-testid": "dash-status" }, STATUS_WORDS[ind.status]),
    ind.level ? h("span", { class: "chip level", "data-testid": "dash-level" }, `provisional: ${ind.level.level}`) : "",
    ...ind.pages.map((p) => h("span", { class: `chip page s-${p.state}`, title: p.state }, `${p.page}: ${p.level ?? p.state.replace(/-/g, " ")}`)),
  );
  const box = h("div", { class: "ind", "data-testid": "dash-indicator", "data-ind": ind.id, "data-framework": ind.framework, "data-status": ind.status }, head);
  if (ind.level) {
    box.append(h("p", { class: "basis" }, `Basis (simulation-wide, rule ${ind.level.rule}): ${ind.level.reason} Rests on ${ind.level.basis.length} item(s).`));
  } else if (hasLevels && ind.ratingState === "not-enough-evidence") {
    box.append(h("p", { class: "basis muted" }, "No rule's evidence is present yet (no provisional level)."));
  }
  for (const n of ind.notRuled) {
    box.append(
      h("p", { class: "nr" }, n.needsModel ? h("span", { class: "chip model" }, NEEDS_MODEL) : h("span", { class: "chip" }, "not ruled"), ` ${n.levels.join(", ")}: ${n.reason}`),
    );
  }
  if (ind.items.length > 0) {
    const key = `ind:${ind.key}`;
    const d = h("details", { "data-key": key, open: open.has(key) }, h("summary", {}, `${ind.items.length} evidence item(s)`), itemList(ind.items, firstAt));
    box.append(d);
  }
  return box;
}

function movesTable(moves: readonly MoveView[], firstAt: number | null): HTMLElement {
  if (moves.length === 0) return h("p", { class: "muted", "data-testid": "dash-moves-none" }, "No move by Hazbot in the record.");
  const body = h("tbody");
  for (const m of moves) {
    body.append(
      h(
        "tr",
        { "data-testid": "dash-move", "data-seq": m.seq },
        h("td", { class: "mono" }, `#${m.seq}`),
        h("td", { class: "mono" }, `${clock(m.at)} (+${elapsed(m.at - (firstAt ?? m.at))})`),
        h("td", { class: "mono" }, m.page ?? "—"),
        h("td", {}, m.kind),
        h("td", {}, m.what),
        h("td", { class: "mono" }, m.source ?? "—"),
        h("td", { class: "mono" }, m.decisionKey === null ? "—" : `${m.row}${m.triggerSeq !== null ? ` after #${m.triggerSeq}` : ""}`),
        h("td", {}, m.outcome ?? "—"),
      ),
    );
  }
  return h(
    "table",
    { "data-testid": "dash-moves" },
    h("thead", {}, h("tr", {}, ...["seq", "time", "page", "entry", "what", "source", "decision (row, trigger)", "what came of it"].map((t) => h("th", { scope: "col" }, t)))),
    body,
  );
}

export function renderDashboard(root: HTMLElement, v: DashboardView, live: LiveStatus): void {
  const open = new Set([...root.querySelectorAll("details[open]")].map((d) => d.getAttribute("data-key") ?? ""));
  const out: Child[] = [];
  const sims = h("nav", { class: "sims", "aria-label": "Simulation" }, "Simulation:");
  for (const s of DASHBOARD_SIMS) sims.append(h("a", { href: `?sim=${s}`, "aria-current": s === v.sim ? "page" : undefined }, SIM_LABEL[s]));
  out.push(
    h(
      "div",
      { class: "top" },
      h("h1", {}, `Researcher dashboard: ${SIM_LABEL[v.sim]} (${v.sim})`),
      h("span", { class: "only" }, "Teachers and researchers only · read only · this browser's record"),
      sims,
      h("span", { class: "live", "data-testid": "dash-live" }, `Updated ${clock(live.updatedAt)} (${live.why}); re-read on every change to the record (storage event, and a check every 2 s).`),
    ),
  );
  const hd = v.header;
  out.push(
    h(
      "section",
      { class: "grid", "data-testid": "dashboard-header", "aria-label": "Record" },
      cell("Session(s)", hd.sessions.length ? hd.sessions.map((s) => s.slice(0, 8)).join(", ") : "none", "dash-sessions", "mono"),
      cell("Learner", `${hd.learner} (one record, no learner id: K5)`, "dash-learner"),
      cell("Pages seen", hd.pages.length ? hd.pages.join(", ") : "none", "dash-pages"),
      cell("Entries", `${hd.entries} (first ${clock(hd.firstAt)}, last ${clock(hd.lastAt)})`, "dash-entries"),
      cell("Completed runs", hd.completedRuns, "dash-completed-runs"),
      cell("Run open now", hd.runOpen === null ? "no" : `yes, started at #${hd.runOpen}`, "dash-run-open"),
      cell("Runs cut short", hd.runsCutShort, "dash-cut"),
      cell("Rule set", `${hd.ruleSet.id} version ${hd.ruleSet.version}: ${hd.ruleSet.words}`, "dash-rules", "rules"),
    ),
  );
  if (v.empty) {
    out.push(h("p", { class: "empty", "data-testid": "dash-empty" }, `No record of ${v.sim} in this browser yet. Open the activity in another tab of this browser; this page updates as the record grows.`));
    root.replaceChildren(...(out as Node[]));
    return;
  }
  if (v.problems.length) out.push(h("div", { class: "problems", "data-testid": "dash-problems" }, h("b", {}, "Could not compute everything: "), ...v.problems.map((p) => h("div", {}, p))));

  out.push(h("h2", {}, "Pages"));
  out.push(
    h(
      "table",
      { "data-testid": "dash-page-table" },
      h("thead", {}, h("tr", {}, h("th", {}, "page"), h("th", {}, "rated"), h("th", {}, "items"), h("th", {}, "note"))),
      h("tbody", {}, ...v.pages.map((p) => h("tr", { "data-page": p.page }, h("td", { class: "mono" }, p.page), h("td", {}, p.offered ? "yes" : "no"), h("td", {}, p.items), h("td", { class: "muted" }, p.note ?? "")))),
    ),
  );

  for (const f of v.frameworks) {
    out.push(h("h2", {}, f.name));
    out.push(
      h(
        "p",
        { class: "note" },
        f.hasLevels
          ? `Per indicator, over all pages as one learner: whether it has been seen; "no chance yet" means no page so far offered it, which is not the same as "not yet seen"; the per-page chips; and a PROVISIONAL level when the ${v.header.ruleSet.words} give one, with its basis. Levels are for researchers and teachers; never shown to a student.`
          : "Evidence only: no level, by design (ruling S5).",
      ),
    );
    for (const ind of f.indicators) out.push(indicator(ind, f.hasLevels, v.header.firstAt, open));
  }

  out.push(h("h2", {}, "Indicators that need the learner's words"));
  out.push(h("p", { class: "note" }, `These levels are not given by the rules: they need text read, and so a model. Each is marked "${NEEDS_MODEL}". None is guessed.`));
  out.push(
    h(
      "ul",
      { "data-testid": "dash-needs-model" },
      ...v.needsModel.map((n) => h("li", {}, h("span", { class: "chip model" }, NEEDS_MODEL), ` ${n.indicator} ${n.name} — ${n.levels.join(", ")}: ${n.reason}`)),
    ),
  );

  out.push(h("h2", {}, "Hazbot's reasoning"));
  if (v.policy) {
    const p = v.policy;
    out.push(h("h3", {}, "The causal policy's evaluation"));
    out.push(
      h(
        "p",
        { class: "note", "data-testid": "dash-policy-label" },
        `Page ${p.page ?? "none"}${p.causal ? "" : " (not a causal page: the policy reads no row here)"}. ${p.evaluation === "now" ? "Re-evaluated over the whole record now." : `What the engine read just before it wrote #${p.evaluation}.`} Latest completed run: ${p.latestRun ?? "none"}${p.runInProgress ? "; a run is in progress" : ""}.${p.gate ? ` Gate: ${p.gate}.` : ""} Fired keys rebuilt from the record: ${p.fired.length ? p.fired.join("  ") : "none"}. (The policy acts only with engine=causal on the activity page.)`,
      ),
    );
    if (p.problem) out.push(h("p", { class: "problems" }, p.problem));
    else
      out.push(
        h(
          "table",
          { "data-testid": "dash-policy" },
          h("thead", {}, h("tr", {}, h("th", {}, "row"), h("th", {}, "status"), h("th", {}, "condition, and why"))),
          h(
            "tbody",
            {},
            ...p.rows.map((r) =>
              h("tr", { "data-testid": "dash-policy-row", "data-row": r.row, "data-status": r.status }, h("td", { class: "mono" }, r.row), h("td", { class: `st-${r.status}` }, r.status.replace(/-/g, " ").toUpperCase()), h("td", {}, h("div", {}, r.name), h("div", { class: "muted" }, r.reason))),
            ),
          ),
        ),
      );
  }
  out.push(h("h3", {}, "Hazbot's moves in the record"));
  out.push(h("p", { class: "note", "data-testid": "dash-moves-note" }, v.movesNote));
  out.push(movesTable(v.moves, v.header.firstAt));

  if (v.claims) {
    out.push(h("h2", {}, "Flood claims: seen enough or not"));
    out.push(h("p", { class: "note" }, "Each claim with a seen-enough condition, and the runs that met it (flood's own seen-enough moments, from the record)."));
    out.push(
      h(
        "table",
        { "data-testid": "dash-claims" },
        h("thead", {}, h("tr", {}, h("th", {}, "claim"), h("th", {}, "condition"), h("th", {}, "seen enough"), h("th", {}, "moments"))),
        h(
          "tbody",
          {},
          ...v.claims.map((c) =>
            h(
              "tr",
              { "data-testid": "dash-claim", "data-claim": c.claim, "data-seen": c.seen ? "1" : "0" },
              h("td", { class: "mono" }, c.claim),
              h("td", { class: "mono" }, c.condition),
              h("td", {}, c.seen ? h("span", { class: "chip st-seen" }, "seen enough") : h("span", { class: "chip st-not-yet-seen" }, "not yet")),
              h("td", { class: "mono" }, c.moments.map((m) => `${m.page} run ${m.run ?? "cut/open"} (start #${m.startedSeq}, read #${m.seq}, hour ${m.hour}, ${m.how})`).join("; ") || "—"),
            ),
          ),
        ),
      ),
    );
  }

  out.push(h("h2", {}, "Linked pieces (mechanism and effect, with evidence)"));
  if (v.linked.length === 0) out.push(h("p", { class: "muted", "data-testid": "dash-linked-none" }, "None in the record."));
  else out.push(itemList(v.linked, v.header.firstAt));

  out.push(h("h2", {}, "Recorded, read by no rule"));
  if (v.recorded.length === 0) out.push(h("p", { class: "muted" }, "None in the record."));
  else out.push(itemList(v.recorded, v.header.firstAt));

  out.push(
    h(
      "p",
      { class: "note" },
      "Not shown: a class view (each browser holds its own record and a record has no learner id, K5); any level from text (K4 not answered); the chooser's in-memory decisions. Names in any text shown are withheld by the report's redaction.",
    ),
  );
  root.replaceChildren(...(out as Node[]));
}

export function renderChooser(root: HTMLElement, unknown: string | null): void {
  const list = h("ul", {});
  for (const s of DASHBOARD_SIMS) append(list, h("li", {}, h("a", { href: `?sim=${s}` }, `${SIM_LABEL[s]} (${s})`)));
  root.replaceChildren(
    h("h1", {}, "Researcher dashboard"),
    h("p", { class: "only" }, "Teachers and researchers only · read only · this browser's record"),
    unknown !== null ? h("p", { class: "problems" }, `No dashboard for simulation "${unknown}".`) : "",
    h("p", {}, "Pick a simulation:"),
    list,
  );
}
