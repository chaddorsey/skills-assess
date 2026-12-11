// Plan 019, unit G6: the dashboard's DOM. Renders a DashboardView (./model.ts); computes nothing. Text is always set
// as text (the inspector's `h`), never as HTML.
//
// Plan 019, unit G8 (docs/completion/019-G8.md): arranged for a glance. A summary band of critical-thinking subskill
// cards, each indicator a four-segment level ladder (./glance.ts arranges them); the systems-reasoning profile in its
// own band of evidence counts, never a level (ruling S5); an indicator's evidence in a side panel opened by a button
// (a drawer on wide screens, a full-width sheet under 900 px), kept open and in place across the 2 s live refresh.
import { append, h, type Child } from "../../features/inspector/dom";
import { elapsed } from "../../features/inspector/model";
import { DASHBOARD_SIMS, type DashboardSim } from "./pipeline";
// Plan 029, unit DU4: links to another simulation keep the demo user (nothing is added without one).
import { userLinkSuffix } from "./read";
import { CRITICAL_THINKING_RUBRIC } from "@hazbot/contracts";
import { FORM_WORDS, INQUIRY_NOTE, REVISION_WORDS, SOURCE_WORDS, type InquiryClaim, type InquiryQuestion, type InquiryView } from "./inquiry";
import { DRAFT_NOTE, ER_UNWEIGHED_ITEM, EVO_UNWEIGHED_WORDS, NEEDS_MODEL, STATUS_WORDS, type DashboardView, type EvoNotMeasured, type EvoSection, type EvoView, type FrameworkView, type IndicatorView, type ItemView, type MoveView } from "./model";
import { STORYBOARD_NOTE, STORYBOARD_WORDS, type StoryboardOne, type StoryboardView, type StoryEdit, type StoryLine } from "./storyboard";
import {
  buildGlance,
  evidenceLog,
  indicatorByKey,
  LEVELS,
  levelIndex,
  NEEDS_MODEL_BADGE,
  NO_LEVEL_YET,
  TILE_WORDS,
  tileState,
  type Glance,
  type TileState,
  type TileView,
} from "./glance";

// Plan 028, unit DB: "Evolution Readiness" added (was wildfire's and flood's only).
export const SIM_LABEL: { readonly [S in DashboardSim]: string } = { "wildfire-model": "Wildfire", "flooding-model": "Flood", "evolution-readiness": "Evolution Readiness" };

export interface LiveStatus {
  readonly updatedAt: number;
  readonly why: string;
}

const clock = (at: number | null): string => (at === null ? "—" : new Date(at).toLocaleTimeString([], { hour12: false }));

function cell(k: string, v: Child, testid: string, cls = ""): HTMLElement {
  return h("div", { class: `cell ${cls}` }, h("span", { class: "k" }, k), h("span", { class: "v", "data-testid": testid }, v));
}

function itemList(items: readonly ItemView[], firstAt: number | null, on?: ReadonlyMap<string, readonly string[]>, onWords = "bears on"): HTMLElement {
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
        on?.get(i.id)?.length ? h("span", { class: "on" }, ` · ${onWords} ${on.get(i.id)!.join(", ")}`) : "",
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

// ---- The at-a-glance band (plan 019, unit G8) ------------------------------------------------------------------

// The four-segment ladder, in rubric order. Only a "level" tile fills segments (each in its own level colour); the
// other states paint every segment in their own non-level style (outlined, hatched, grey).
function ladder(state: TileState, idx: number): HTMLElement {
  const box = h("span", { class: `ladder st-${state}`, "aria-hidden": "true" });
  LEVELS.forEach((name, i) => {
    const filled = state === "level" && i <= idx;
    box.append(h("span", { class: `seg${filled ? ` fill l${i + 1}` : ""}${state === "level" && i === idx ? " reached" : ""}` }, h("span", { class: "seg-name" }, name)));
  });
  return box;
}

function levelChip(level: string, testid?: string): HTMLElement {
  return h("span", { class: `lvl l${levelIndex(level) + 1}`, "data-testid": testid }, level);
}

function tileButton(t: TileView, selected: string | null): HTMLElement {
  return h(
    "button",
    {
      type: "button",
      class: `tile st-${t.state}`,
      "data-testid": "dash-indicator",
      "data-key": t.key,
      "data-ind": t.id,
      "data-framework": "critical-thinking",
      "data-status": t.status,
      "data-state": t.state,
      "data-level": t.level ?? undefined,
      "aria-expanded": selected === t.key ? "true" : "false",
      "aria-controls": "dash-drawer",
    },
    h("span", { class: "tile-head" }, h("span", { class: "ind-id" }, t.id), h("span", { class: "tile-name" }, t.name)),
    ladder(t.state, t.levelIndex),
    h(
      "span",
      { class: "tile-foot" },
      t.state === "level" ? h("span", { class: "tile-words", "data-testid": "dash-level" }, `provisional: ${t.level}`) : h("span", { class: `tile-words w-${t.state}`, "data-testid": "dash-status" }, t.words),
      t.items > 0 ? h("span", { class: "count" }, `${t.items} item${t.items === 1 ? "" : "s"}`) : "",
      t.needsModel ? h("span", { class: "badge-model", title: NEEDS_MODEL }, NEEDS_MODEL_BADGE) : "",
    ),
  );
}

function legend(): HTMLElement {
  const sw = (state: TileState, idx: number, label: string, cls = "") => h("span", { class: `key ${cls}` }, ladderMini(state, idx), label);
  return h(
    "div",
    { class: "legend", "data-testid": "dash-legend", "aria-label": "Key" },
    h("span", { class: "legend-group" }, h("span", { class: "legend-title" }, "Levels (rubric order):"), ...LEVELS.map((l) => levelChip(l))),
    h(
      "span",
      { class: "legend-group" },
      h("span", { class: "legend-title" }, "Not a level:"),
      sw("seen", -1, TILE_WORDS.seen),
      sw("not-yet-seen", -1, TILE_WORDS["not-yet-seen"]),
      sw("no-opportunity", -1, TILE_WORDS["no-opportunity"]),
      sw("opportunity-unknown", -1, TILE_WORDS["opportunity-unknown"]),
      h("span", { class: "key" }, h("span", { class: "badge-model" }, NEEDS_MODEL_BADGE)),
    ),
  );
}
function ladderMini(state: TileState, idx: number): HTMLElement {
  const l = ladder(state, idx);
  l.classList.add("mini");
  return l;
}

function ctBand(g: Glance, v: DashboardView, selected: string | null): HTMLElement[] {
  const f = g.framework!;
  const out: HTMLElement[] = [];
  out.push(h("h2", { class: "band-title" }, f.name));
  out.push(
    h(
      "div",
      { class: "summary-block" },
      h("p", { class: "summary", "data-testid": "dash-summary" }, g.summary),
      h("p", { class: "counts", "data-testid": "dash-counts" }, g.counts),
      h("p", { class: "provisional", "data-testid": "dash-glance-rules" }, h("b", {}, "Levels are provisional: "), v.header.ruleSet.words, ` (${v.header.ruleSet.id} version ${v.header.ruleSet.version}).`),
    ),
  );
  out.push(
    h(
      "p",
      { class: "note" },
      `Per indicator, over all pages as one learner: whether it has been seen; "no chance yet" means no page so far offered it, which is not the same as "not yet seen"; and a PROVISIONAL level when the ${v.header.ruleSet.words} give one. Levels are for researchers and teachers; never shown to a student. Choose an indicator to see its evidence.`,
    ),
  );
  out.push(legend());
  const grid = h("div", { class: "subskills", "data-testid": "dash-subskills" });
  for (const s of g.subskills) {
    grid.append(
      h(
        "section",
        { class: "subskill", "data-testid": "dash-subskill", "data-subskill": s.id, "aria-label": `Subskill ${s.id}: ${s.name}` },
        h(
          "header",
          { class: "subskill-head" },
          h("h3", {}, h("span", { class: "sub-id" }, `${s.id}`), ` ${s.name}`),
          s.highest ? h("span", { class: "sub-high", "data-testid": "dash-subskill-highest" }, "highest: ", levelChip(s.highest.level)) : h("span", { class: "sub-high none", "data-testid": "dash-subskill-highest" }, NO_LEVEL_YET),
        ),
        h("div", { class: "tiles" }, ...s.tiles.map((t) => tileButton(t, selected))),
      ),
    );
  }
  out.push(grid);
  return out;
}

function systemsBand(g: Glance, selected: string | null): HTMLElement[] {
  if (g.systems === null) return [];
  const { framework: f, cards } = g.systems;
  return [
    h("h2", { class: "band-title" }, f.name),
    h("p", { class: "note" }, "Evidence only: no level, by design (ruling S5). Counts of evidence items, and whether each has been seen; never a level, never a level colour."),
    h(
      "div",
      { class: "systems", "data-testid": "dash-systems" },
      ...cards.map((c) =>
        h(
          "button",
          {
            type: "button",
            class: `sys st-${c.status}`,
            "data-testid": "dash-indicator",
            "data-key": c.key,
            "data-ind": c.id,
            "data-framework": f.id,
            "data-status": c.status,
            "aria-expanded": selected === c.key ? "true" : "false",
            "aria-controls": "dash-drawer",
          },
          h("span", { class: "sys-head" }, h("span", { class: "ind-id" }, c.id), h("span", { class: "sys-count", "data-testid": "dash-sys-count" }, String(c.items))),
          h("span", { class: "sys-name" }, c.name),
          h("span", { class: "sys-foot" }, h("span", { class: `tile-words w-${c.status}`, "data-testid": "dash-status" }, c.words), h("span", {}, `${c.items} item${c.items === 1 ? "" : "s"} · ${c.pagesWithChance} page${c.pagesWithChance === 1 ? "" : "s"} with a chance`)),
        ),
      ),
    ),
  ];
}

// ---- The Inquiry section (plan 021, unit OX7; OX-D15 (a); docs/completion/021-OX7.md) --------------------------
// Display only: cards in neutral ink and lines (as the systems band), never a level, a ladder or a ramp colour.

const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;
const quoted = (s: string): string => `“${s}”`;

function inquiryClaim(c: InquiryClaim, firstAt: number | null): HTMLElement {
  const evidence = [...c.runs.map((r) => `run ${r}`), ...c.items.map((i) => `saved item ${i.item} (${i.stance})`)];
  return h(
    "li",
    { class: "inq-claim", "data-testid": "dash-inq-claim", "data-claim": c.claim, "data-form": c.form },
    h("div", { class: "inq-claim-head" }, h("span", { class: "mono inq-id" }, c.claim), h("span", { class: "inq-tag" }, FORM_WORDS[c.form]), h("span", { class: "muted" }, `page ${c.page ?? "—"}`)),
    h("p", { class: "inq-text", "data-testid": "dash-inq-claim-text" }, quoted(c.text)),
    h("p", { class: "inq-line", "data-testid": "dash-inq-forms" }, h("span", { class: "k" }, "Form: "), c.forms.map((f) => FORM_WORDS[f]).join(" → ")),
    h("p", { class: "inq-line", "data-testid": "dash-inq-evidence" }, h("span", { class: "k" }, "Evidence now: "), evidence.length ? evidence.join(" · ") : "none"),
    h(
      "ol",
      { class: "inq-versions" },
      ...c.versions.map((v, i) =>
        h(
          "li",
          { "data-testid": "dash-inq-version", "data-seq": v.seq, "data-form": v.form },
          h("b", {}, `v${i + 1}`),
          ` #${v.seq} ${clock(v.at)} (+${elapsed(v.at - (firstAt ?? v.at))}) · ${FORM_WORDS[v.form]}${v.kept ? " (kept)" : ""} · ${quoted(v.text)}${v.evidence.length ? ` · ${v.evidence.join(", ")}` : ""}`,
        ),
      ),
    ),
  );
}

function inquiryClaims(cs: readonly InquiryClaim[], firstAt: number | null): HTMLElement {
  return cs.length === 0 ? h("p", { class: "muted inq-none" }, "No claim attached.") : h("ul", { class: "inq-claims" }, ...cs.map((c) => inquiryClaim(c, firstAt)));
}

function questionWords(q: InquiryQuestion): string {
  if (q.source === "none") return `No question recorded on page ${q.page ?? "—"}`;
  if (q.source === "written") return quoted(q.text ?? "");
  return `Activity ${q.activity ?? "?"}${q.approved !== null ? `: ${quoted(q.approved)}` : ""}`;
}

function inquiryQuestion(q: InquiryQuestion, n: number, firstAt: number | null): HTMLElement {
  return h(
    "article",
    { class: "inq-card", "data-testid": "dash-inq-question", "data-source": q.source, "data-page": q.page ?? "", "data-seqs": q.seqs.join(",") },
    h(
      "div",
      { class: "inq-head" },
      h("span", { class: "inq-n" }, `Q${n}`),
      h("span", { class: "inq-tag", "data-testid": "dash-inq-source" }, SOURCE_WORDS[q.source]),
      h("span", { class: "muted" }, `page ${q.page ?? "—"}${q.seqs.length ? ` · set at ${q.seqs.map((s) => `#${s}`).join(", ")}` : ""}${q.at !== null ? ` · ${clock(q.at)} (+${elapsed(q.at - (firstAt ?? q.at))})` : ""}`),
    ),
    h("p", { class: "inq-q", "data-testid": "dash-inq-question-text" }, questionWords(q)),
    q.variables !== null
      ? h("p", { class: "inq-line", "data-testid": "dash-inq-variables" }, h("span", { class: "k" }, "Variables confirmed: "), ...(q.variables.length ? q.variables.map((v) => h("span", { class: "inq-chip" }, v)) : ["none"]))
      : "",
    h("h4", {}, `Claims attached to the question · ${q.claims.length}`),
    inquiryClaims(q.claims, firstAt),
    h("h4", {}, `Sub-questions · ${q.subQuestions.length}`),
    q.subQuestions.length === 0
      ? h("p", { class: "muted inq-none" }, "None.")
      : h(
          "div",
          { class: "inq-subs" },
          ...q.subQuestions.map((s) =>
            h(
              "section",
              { class: "inq-sub", "data-testid": "dash-inq-subq", "data-subq": s.id },
              h("div", { class: "inq-head" }, h("span", { class: "mono inq-id" }, s.id), h("span", { class: "muted" }, `page ${s.page ?? "—"} · #${s.seq}`)),
              h("p", { class: "inq-subtext", "data-testid": "dash-inq-subq-text" }, quoted(s.text)),
              inquiryClaims(s.claims, firstAt),
            ),
          ),
        ),
  );
}

function inquirySection(iq: InquiryView, firstAt: number | null): HTMLElement[] {
  const out: HTMLElement[] = [h("h2", { class: "band-title" }, "Inquiry"), h("p", { class: "note", "data-testid": "dash-inquiry-note" }, INQUIRY_NOTE)];
  out.push(h("h3", {}, `Questions, in record order · ${iq.questions.length}`));
  out.push(iq.questions.length === 0 ? h("p", { class: "muted", "data-testid": "dash-inq-no-question" }, "No question in the record.") : h("div", { class: "inq-list" }, ...iq.questions.map((q, i) => inquiryQuestion(q, i + 1, firstAt))));
  if (iq.unattached.length > 0) {
    out.push(h("h3", {}, `Claims attached to nothing now · ${iq.unattached.length}`));
    out.push(h("div", { class: "inq-card", "data-testid": "dash-inq-unattached" }, inquiryClaims(iq.unattached, firstAt)));
  }
  out.push(h("h3", {}, `"Prove me wrong": the counterclaims and the answers · ${iq.refutations.length}`));
  out.push(
    iq.refutations.length === 0
      ? h("p", { class: "muted", "data-testid": "dash-inq-no-refutation" }, "None in the record.")
      : h(
          "ul",
          { class: "inq-plain" },
          ...iq.refutations.map((r) =>
            h(
              "li",
              { class: "inq-card", "data-testid": "dash-inq-refutation", "data-statement": r.statement, "data-seq": r.posedSeq },
              h("div", { class: "inq-head" }, h("span", { class: "mono inq-id" }, r.statement), h("span", { class: "muted" }, `posed #${r.posedSeq} · page ${r.page ?? "—"} · ${clock(r.at)}`)),
              h("p", { class: "inq-text" }, quoted(r.words)),
              r.answers.length === 0
                ? h("p", { class: "muted inq-none" }, "Not answered.")
                : h(
                    "ul",
                    { class: "inq-answers" },
                    ...r.answers.map((a) =>
                      h(
                        "li",
                        { "data-testid": "dash-inq-answer", "data-response": a.response, "data-seq": a.seq },
                        h("span", { class: "inq-tag" }, a.response),
                        ` #${a.seq} · ${a.evidence.length ? `cites ${a.evidence.join(", ")}` : a.noEvidence !== null ? `no evidence (${a.noEvidence})` : "cites nothing"}`,
                        a.reason !== null ? h("div", { "data-testid": "dash-inq-reason" }, `Reason (names withheld): ${quoted(a.reason)}`) : "",
                      ),
                    ),
                  ),
            ),
          ),
        ),
  );
  out.push(h("h3", {}, `Revisions · ${iq.revisions.length}`));
  out.push(
    iq.revisions.length === 0
      ? h("p", { class: "muted", "data-testid": "dash-inq-no-revision" }, "None in the record.")
      : h(
          "ul",
          { class: "inq-plain inq-revisions" },
          ...iq.revisions.map((r) =>
            h(
              "li",
              { "data-testid": "dash-inq-revision", "data-kind": r.kind, "data-claim": r.claim, "data-seq": r.seq },
              h("span", { class: "mono inq-id" }, r.claim),
              " ",
              h("span", { class: "inq-tag" }, REVISION_WORDS[r.kind]),
              ` #${r.seq}${r.fromSeq !== null ? ` (from #${r.fromSeq})` : ""} · page ${r.page ?? "—"}`,
              r.target !== null ? ` · from ${r.target}` : "",
              r.kept ? " · wording kept" : "",
              ` · between: ${r.runsBetween.length ? `run${r.runsBetween.length === 1 ? "" : "s"} ${r.runsBetween.join(", ")} completed` : "no run completed"}; ${plural(r.itemsAttachedBetween, "saved item")} attached`,
              r.before !== null && r.after !== null ? h("div", { class: "inq-diff" }, h("div", {}, `before: ${quoted(r.before)}`), h("div", {}, `after: ${quoted(r.after)}`)) : "",
            ),
          ),
        ),
  );
  return out;
}

// ---- The Storyboard section (plan 025, unit RD1; round 6, SBR-dash; docs/completion/025-RD1.md) -------------------
// Recorded, not rated: neutral ink, as the Inquiry section; never a level, a ladder or a ramp colour. Read only: the
// storyboard's editor is not mounted here; its content is drawn as lines.

// A link to what the dashboard already shows: an evidence item (in the evidence log) or a claim (in Inquiry). The
// page's click handler (uiOf) opens the folded section that holds it and scrolls to it.
function gotoLink(kind: "item" | "claim", id: string, text: string): HTMLElement {
  return h("a", { href: "#", class: "sb-link", [`data-goto-${kind}`]: id, "data-testid": `dash-sb-goto-${kind}` }, text);
}

function storyLine(l: StoryLine): HTMLElement {
  const base = { "data-testid": "dash-sb-line", "data-kind": l.kind, "data-block": l.block };
  switch (l.kind) {
    case "text":
      return h("li", base, h("span", { class: "inq-tag" }, "statement"), " ", h("span", { class: "sb-text" }, quoted(l.text)));
    case "claim":
      return h(
        "li",
        { ...base, "data-claim": l.claim },
        h("span", { class: "inq-tag" }, "claim"),
        ` ${l.claim}: ${l.text === null ? "(not in the record)" : quoted(l.text)}`,
        l.runs.length ? ` · runs checked: ${l.runs.join("; ")}` : "",
      );
    case "run":
      return h("li", { ...base, "data-item": l.item }, h("span", { class: "inq-tag" }, "run card"), ` ${l.label}`);
    case "artifact":
      return h(
        "li",
        { ...base, "data-item": l.item },
        h("span", { class: "inq-tag" }, "artifact card"),
        ` ${l.label} · views ${l.views.join(" + ")}`,
        l.moment !== null ? ` · moment ${l.moment}` : "",
        l.flipped ? ` · ${STORYBOARD_WORDS.flipped}` : "",
        l.drawn ? ` · ${STORYBOARD_WORDS.hasDrawing}` : "",
        l.callouts.length ? ` · callout${l.callouts.length === 1 ? "" : "s"}: ${l.callouts.map(quoted).join(", ")}` : "",
      );
  }
}

function storyboardBoard(b: StoryboardOne, firstAt: number | null): HTMLElement {
  const when = (at: number): string => `${clock(at)} (+${elapsed(at - (firstAt ?? at))})`;
  const c = b.counts;
  const facts = h(
    "dl",
    { class: "ev-facts sb-facts", "data-testid": "dash-sb-facts" },
    h("dt", {}, "Built"),
    h("dd", { "data-testid": "dash-sb-built" }, b.created === null ? "no (no entry creates it)" : `yes: created #${b.created.seq} ${when(b.created.at)}, on page ${b.created.page ?? "—"}; last edit ${when(b.lastAt)}; ${plural(b.edits, "edit")} recorded`),
    h("dt", {}, "Pages"),
    h("dd", { "data-testid": "dash-sb-pages" }, `${c.pages}${b.pages.length ? `: ${b.pages.map((p) => (p.title === "" ? STORYBOARD_WORDS.noTitle : quoted(p.title))).join(", ")}` : ""}`),
    h("dt", {}, "Cards"),
    h("dd", { "data-testid": "dash-sb-counts" }, `${plural(c.text, "text statement")} · ${plural(c.claim, "claim card")} · ${plural(c.run, "run card")} · ${plural(c.artifact, "artifact card")}`),
    h("dt", {}, "Drawings"),
    h("dd", { "data-testid": "dash-sb-drawings" }, `${c.drawings} (views of artifact cards with a drawing, now)`),
    h("dt", {}, "From a replay moment"),
    h("dd", { "data-testid": "dash-sb-moments" }, `${plural(c.fromMoment, "card")} made from a replay moment (over every edit)`),
    h("dt", {}, "In the drawer"),
    h("dd", {}, String(c.drawer)),
  );
  const runs = h(
    "ul",
    { class: "inq-plain sb-refs", "data-testid": "dash-sb-runs" },
    ...b.runs.map((r) =>
      h(
        "li",
        { "data-testid": "dash-sb-run", "data-item": r.item, "data-run": r.run ?? "" },
        `${r.label} `,
        h("span", { class: "muted mono" }, `(${r.item})`),
        r.items.length ? h("span", {}, " · evidence items: ", ...r.items.flatMap((id, i) => [i ? ", " : "", gotoLink("item", id, id)])) : h("span", { class: "muted" }, " · no evidence item rests on it"),
      ),
    ),
  );
  const claims = h(
    "ul",
    { class: "inq-plain sb-refs", "data-testid": "dash-sb-claims" },
    ...b.claims.map((cl) =>
      h(
        "li",
        { "data-testid": "dash-sb-claim", "data-claim": cl.claim },
        h("span", { class: "mono" }, cl.claim),
        cl.form !== null ? ` (${FORM_WORDS[cl.form]})` : "",
        `: ${cl.text === null ? "(not in the record)" : quoted(cl.text)}`,
        cl.inInquiry ? h("span", {}, " · ", gotoLink("claim", cl.claim, "in Inquiry")) : "",
        cl.items.length ? h("span", {}, " · evidence items: ", ...cl.items.flatMap((id, i) => [i ? ", " : "", gotoLink("item", id, id)])) : "",
      ),
    ),
  );
  return h(
    "article",
    { class: "inq-card sb-board", "data-testid": "dash-sb-board", "data-curriculum": b.curriculum },
    h("div", { class: "inq-head" }, h("span", { class: "mono inq-id" }, b.curriculum), h("span", { class: "muted" }, "curriculum")),
    facts,
    b.problem !== null ? h("p", { class: "problems" }, b.problem) : "",
    h("h4", {}, `Runs pulled in · ${b.runs.length}`),
    b.runs.length ? runs : h("p", { class: "muted inq-none" }, "None."),
    h("h4", {}, `Claims pulled in · ${b.claims.length}`),
    b.claims.length ? claims : h("p", { class: "muted inq-none" }, "None."),
    h("h4", {}, STORYBOARD_WORDS.content),
    h(
      "ol",
      { class: "sb-pages", "data-testid": "dash-sb-content" },
      ...b.pages.map((p, i) =>
        h(
          "li",
          { "data-testid": "dash-sb-page", "data-page": p.id },
          h("p", { class: "sb-page-title" }, h("b", {}, `Page ${i + 1}: `), p.title === "" ? STORYBOARD_WORDS.noTitle : quoted(p.title)),
          p.lines.length ? h("ul", { class: "sb-lines" }, ...p.lines.map(storyLine)) : h("p", { class: "muted inq-none" }, STORYBOARD_WORDS.emptyPage),
        ),
      ),
    ),
  );
}

function storyEdits(edits: readonly StoryEdit[], firstAt: number | null): HTMLElement {
  return h(
    "table",
    { "data-testid": "dash-sb-edits" },
    h("thead", {}, h("tr", {}, ...["seq", "time", "page", "edit", "what"].map((t) => h("th", { scope: "col" }, t)))),
    h(
      "tbody",
      {},
      ...edits.map((e) =>
        h(
          "tr",
          { "data-testid": "dash-sb-edit", "data-seq": e.seq, "data-op": e.op },
          h("td", { class: "mono" }, `#${e.seq}`),
          h("td", { class: "mono" }, `${clock(e.at)} (+${elapsed(e.at - (firstAt ?? e.at))})`),
          h("td", { class: "mono" }, e.page ?? "—"),
          h("td", { class: "mono" }, e.op),
          h("td", {}, e.what),
        ),
      ),
    ),
  );
}

function storyboardSection(sb: StoryboardView, firstAt: number | null, open: ReadonlySet<string>): Child[] {
  return [
    h("h2", { class: "band-title" }, STORYBOARD_WORDS.title),
    h("p", { class: "note", "data-testid": "dash-sb-note" }, STORYBOARD_NOTE),
    ...sb.boards.map((b) => storyboardBoard(b, firstAt)),
    collapsible("sec:storyboard-edits", `${STORYBOARD_WORDS.edits} · ${sb.edits.length}`, open, "dash-sb-edits-section", h("div", { class: "scroll-x" }, storyEdits(sb.edits, firstAt))),
  ];
}

// ---- The evidence panel ---------------------------------------------------------------------------------------

function evidenceCard(i: ItemView, firstAt: number | null, inBasis: boolean): HTMLElement {
  const seqs = h("ul", { class: "ev-seqs" });
  for (const s of i.seqs)
    seqs.append(
      h(
        "li",
        { "data-seq": s.seq },
        h("b", {}, `#${s.seq}`),
        h("span", {}, ` ${s.at === null ? "—" : `${clock(s.at)} (+${elapsed(s.at - (firstAt ?? s.at))})`}`),
        h("span", {}, ` · page ${s.page ?? "—"}`),
        h("span", { class: "muted" }, ` · ${s.summary}`),
      ),
    );
  return h(
    "li",
    { class: `ev${inBasis ? " basis-item" : ""}`, "data-testid": "dash-drawer-item", "data-item-id": i.id, "data-descriptor": i.descriptor, "data-seqs": i.seqs.map((s) => s.seq).join(",") },
    h("div", { class: "ev-head" }, h("span", { class: "ev-desc" }, i.descriptor), inBasis ? h("span", { class: "in-basis" }, "in the level's basis") : ""),
    i.description ? h("p", { class: "ev-what" }, i.description) : "",
    h(
      "dl",
      { class: "ev-facts" },
      h("dt", {}, "Page"),
      h("dd", { class: "mono" }, i.page),
      h("dt", {}, "Time"),
      h("dd", { class: "mono" }, `${clock(i.at)} (+${elapsed(i.at - (firstAt ?? i.at))})`),
      h("dt", {}, "Record seq"),
      h("dd", { class: "mono" }, i.seqs.map((s) => `#${s.seq}`).join(", ") || "—"),
      h("dt", {}, "Assistance"),
      h("dd", {}, i.assistance),
      i.statement ? h("dt", {}, "Statement") : "",
      i.statement ? h("dd", { class: "mono" }, i.statement) : "",
      i.facets.length ? h("dt", {}, "Facets") : "",
      i.facets.length ? h("dd", {}, i.facets.join("; ")) : "",
    ),
    i.text !== null ? h("blockquote", { class: "excerpt" }, h("span", { class: "k" }, "As written (names withheld)"), `“${i.text}”`) : "",
    seqs,
  );
}

function pageChips(ind: IndicatorView): HTMLElement {
  return h(
    "p",
    { class: "page-chips" },
    h("span", { class: "k" }, "Per page: "),
    ...(ind.pages.length ? ind.pages.map((p) => h("span", { class: `chip page s-${p.state}`, title: p.state }, `${p.page}: ${p.level ?? p.state.replace(/-/g, " ")}`)) : ["none"]),
  );
}

function drawerBody(framework: FrameworkView, ind: IndicatorView, v: DashboardView): HTMLElement[] {
  const firstAt = v.header.firstAt;
  const out: HTMLElement[] = [];
  const sub = framework.hasLevels ? CRITICAL_THINKING_SUBSKILL(ind.id) : null;
  out.push(h("p", { class: "crumb" }, framework.name, sub ? ` › ${sub}` : ""));
  out.push(h("h2", { id: "dash-drawer-title", tabindex: "-1", "data-testid": "dash-drawer-title" }, h("span", { class: "ind-id" }, ind.id), ` ${ind.name}`));
  if (framework.hasLevels) {
    const state = tileState(ind);
    const lv = h("section", { class: "dr-level", "data-testid": "dash-drawer-level" });
    if (ind.level) {
      lv.append(
        h("p", { class: "dr-reached" }, "Provisional level reached: ", levelChip(ind.level.level)),
        ladder(state, levelIndex(ind.level.level)),
        h("p", { class: "basis" }, `Basis (simulation-wide, rule ${ind.level.rule}): ${ind.level.reason} Rests on ${ind.level.basis.length} item(s).`),
      );
      for (const c of ind.level.cells)
        lv.append(h("blockquote", { class: "rubric", "data-testid": "dash-rubric-cell" }, h("span", { class: "k" }, `Rubric descriptor, ${c.part} ${c.level} (as stored)`), c.text));
      lv.append(h("p", { class: "provisional small" }, `Provisional: ${v.header.ruleSet.words}.`));
    } else {
      lv.append(h("p", { class: "dr-reached" }, `No provisional level: ${TILE_WORDS[state]}.`), ladder(state, -1));
      if (ind.ratingState === "not-enough-evidence") lv.append(h("p", { class: "basis muted" }, "No rule's evidence is present yet (no provisional level)."));
    }
    for (const n of ind.notRuled)
      lv.append(h("p", { class: "nr" }, n.needsModel ? h("span", { class: "badge-model" }, NEEDS_MODEL) : h("span", { class: "chip" }, "not ruled"), ` ${n.levels.join(", ")}: ${n.reason}`));
    out.push(lv);
  } else {
    out.push(
      h(
        "section",
        { class: "dr-level", "data-testid": "dash-drawer-level" },
        h("p", { class: "dr-reached" }, `Evidence only, no level (ruling S5): ${STATUS_WORDS[ind.status]}, ${ind.items.length} item(s).`),
      ),
    );
  }
  out.push(pageChips(ind));
  out.push(h("h3", { class: "ev-title" }, `Evidence (${ind.items.length} item${ind.items.length === 1 ? "" : "s"})`));
  if (ind.items.length === 0) out.push(h("p", { class: "muted" }, "No evidence item in the record yet."));
  else {
    const basis = new Set(ind.level?.basis ?? []);
    out.push(h("ul", { class: "evs" }, ...ind.items.map((i) => evidenceCard(i, firstAt, basis.has(i.id)))));
  }
  return out;
}

const SUBSKILL_OF = new Map<string, string>(
  CRITICAL_THINKING_RUBRIC.indicators.map((i) => [i.id, `${i.subskill} ${CRITICAL_THINKING_RUBRIC.subskills.find((s) => s.id === i.subskill)?.name ?? ""}`]),
);
const CRITICAL_THINKING_SUBSKILL = (id: string): string | null => SUBSKILL_OF.get(id) ?? null;

// ---- Live state kept across the 2 s re-renders -----------------------------------------------------------------

interface UiState {
  // The open panel's indicator, by key ("<framework>/<id>"); focus returns to its button on close.
  selected: string | null;
  // The latest view, so the panel is rebuilt from current data on every refresh.
  view: DashboardView | null;
  drawer: HTMLElement;
}
const UI = new WeakMap<HTMLElement, UiState>();

function uiOf(root: HTMLElement): UiState {
  let ui = UI.get(root);
  if (ui) return ui;
  const drawer = h("aside", { id: "dash-drawer", class: "drawer", role: "dialog", "aria-modal": "false", "aria-labelledby": "dash-drawer-title", "data-testid": "dash-drawer", hidden: true });
  root.after(drawer);
  const st: UiState = { selected: null, view: null, drawer };
  UI.set(root, st);
  // Plan 025, unit RD1: a Storyboard link goes to the evidence item or the Inquiry claim it names, opening the folded
  // section that holds it.
  root.addEventListener("click", (e) => {
    const a = (e.target as Element | null)?.closest?.("a[data-goto-item], a[data-goto-claim]");
    if (!a || !root.contains(a)) return;
    e.preventDefault();
    const item = a.getAttribute("data-goto-item");
    const claim = a.getAttribute("data-goto-claim");
    const target =
      item !== null
        ? root.querySelector(`[data-testid="dash-evidence-log"] [data-testid="dash-item"][data-item-id="${CSS.escape(item)}"]`)
        : root.querySelector(`[data-testid="dash-inq-claim"][data-claim="${CSS.escape(claim ?? "")}"]`);
    if (!(target instanceof HTMLElement)) return;
    for (let d = target.closest("details"); d; d = d.parentElement?.closest("details") ?? null) d.open = true;
    target.scrollIntoView?.({ block: "center" });
    target.classList.add("sb-target");
    window.setTimeout(() => target.classList.remove("sb-target"), 2000);
  });
  root.addEventListener("click", (e) => {
    const b = (e.target as Element | null)?.closest?.("button[data-key]");
    if (!b || !root.contains(b)) return;
    const key = b.getAttribute("data-key")!;
    if (st.selected === key) close(root, st);
    else open(root, st, key, true);
  });
  drawer.addEventListener("click", (e) => {
    if ((e.target as Element | null)?.closest?.("[data-close]")) close(root, st);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && st.selected !== null) {
      e.preventDefault();
      close(root, st);
    }
  });
  return st;
}

function markSelected(root: HTMLElement, key: string | null): void {
  for (const b of root.querySelectorAll("button[data-key]")) b.setAttribute("aria-expanded", b.getAttribute("data-key") === key ? "true" : "false");
}

function fillDrawer(st: UiState, focus: boolean): boolean {
  const found = st.view && st.selected ? indicatorByKey(st.view.frameworks, st.selected) : null;
  if (!found || !st.view) return false;
  const scroller = st.drawer.querySelector(".drawer-scroll");
  const top = scroller?.scrollTop ?? 0;
  const hadFocus = st.drawer.contains(document.activeElement) ? (document.activeElement as HTMLElement).getAttribute("data-focus-id") : null;
  const body = h("div", { class: "drawer-scroll" }, ...drawerBody(found.framework, found.indicator, st.view));
  st.drawer.replaceChildren(
    h("div", { class: "drawer-bar" }, h("span", { class: "drawer-kind" }, "Evidence"), h("button", { type: "button", class: "close", "data-close": "1", "data-focus-id": "close", "data-testid": "dash-drawer-close", "aria-label": "Close the evidence panel (Esc)" }, "Close ✕")),
    body,
  );
  st.drawer.dataset.key = st.selected!;
  body.scrollTop = top;
  if (focus) (st.drawer.querySelector("#dash-drawer-title") as HTMLElement | null)?.focus();
  else if (hadFocus) (st.drawer.querySelector(`[data-focus-id="${hadFocus}"]`) as HTMLElement | null)?.focus();
  return true;
}

function open(root: HTMLElement, st: UiState, key: string, focus: boolean): void {
  // A different indicator starts at the top of the panel; the same one keeps its scroll.
  if (st.selected !== key) st.drawer.replaceChildren();
  st.selected = key;
  st.drawer.hidden = false;
  document.body.classList.add("drawer-open");
  if (!fillDrawer(st, focus)) return close(root, st);
  markSelected(root, key);
}

function close(root: HTMLElement, st: UiState): void {
  const key = st.selected;
  st.selected = null;
  st.drawer.hidden = true;
  st.drawer.replaceChildren();
  delete st.drawer.dataset.key;
  document.body.classList.remove("drawer-open");
  markSelected(root, null);
  if (key !== null) (root.querySelector(`button[data-key="${CSS.escape(key)}"]`) as HTMLElement | null)?.focus();
}

// ---- The page --------------------------------------------------------------------------------------------------

function collapsible(key: string, title: string, open: ReadonlySet<string>, testid: string, ...body: Child[]): HTMLElement {
  return h("details", { class: "fold", "data-key": key, "data-testid": testid, open: open.has(key) }, h("summary", {}, h("span", { class: "fold-title" }, title)), ...body);
}

// ---- Plan 028, unit DB: Evolution Readiness's first version (docs/completion/028-DB.md) -------------------------
// What the extractor produces is shown as the other dashboards show it (the same item lists, moves table, pages table
// and Inquiry section); every section that needs weighing, a rating or a reader Evolution Readiness does not have is a
// dashed "not measured" box with its reason. Never a level, a ladder, a chance or a ramp colour.

const notMeasuredOf = (e: EvoView, section: EvoSection): EvoNotMeasured => e.notMeasured.find((n) => n.section === section)!;

function notMeasured(e: EvoView, section: EvoSection, headed = true): HTMLElement {
  const n = notMeasuredOf(e, section);
  return h(
    "div",
    { class: "not-measured", "data-testid": "dash-not-measured", "data-section": section },
    headed ? h("p", { class: "nm-title" }, n.title) : "",
    h("p", { class: "nm-reason" }, n.reason),
  );
}

function evoIndicatorTable(e: EvoView): HTMLElement {
  return h(
    "table",
    { "data-testid": "dash-evo-indicators" },
    h("thead", {}, h("tr", {}, ...["framework", "indicator", "items the extractor marks for it", "weighed"].map((t) => h("th", { scope: "col" }, t)))),
    h(
      "tbody",
      {},
      ...e.indicators.map((i) =>
        h(
          "tr",
          { "data-testid": "dash-evo-indicator", "data-framework": i.framework, "data-ind": i.id, "data-items": i.items },
          h("td", {}, i.frameworkName),
          h("td", {}, h("span", { class: "mono" }, i.id), ` ${i.name}`),
          h("td", { class: "mono" }, String(i.items)),
          h("td", { class: "evo-unweighed" }, EVO_UNWEIGHED_WORDS),
        ),
      ),
    ),
  );
}

function evoRunInputs(e: EvoView): HTMLElement {
  if (e.runInputs.length === 0) return h("p", { class: "muted", "data-testid": "dash-evo-inputs-none" }, "No run started in the record, so no student input is counted.");
  return h(
    "table",
    { "data-testid": "dash-evo-inputs" },
    h("thead", {}, h("tr", {}, ...["page", "run", "inputs", ...e.inputClasses].map((t) => h("th", { scope: "col" }, t)))),
    h(
      "tbody",
      {},
      ...e.runInputs.map((r) =>
        h(
          "tr",
          { "data-testid": "dash-evo-input", "data-page": r.page, "data-run": r.run, "data-inputs": r.interventions },
          h("td", { class: "mono" }, r.page),
          h("td", { class: "mono" }, String(r.run)),
          h("td", { class: "mono" }, String(r.interventions)),
          ...e.inputClasses.map((c) => h("td", { class: "mono" }, String(r.byClass[c]))),
        ),
      ),
    ),
  );
}

function evoBody(v: DashboardView, e: EvoView, open: ReadonlySet<string>): Child[] {
  const out: Child[] = [];
  const firstAt = v.header.firstAt;
  out.push(h("p", { class: "evo-draft", "data-testid": "dash-evo-note" }, e.note));

  out.push(h("h2", { class: "band-title" }, "Critical thinking and systems reasoning"));
  out.push(notMeasured(e, "levels"));
  out.push(notMeasured(e, "systems"));
  out.push(
    h(
      "p",
      { class: "note" },
      "What the extractor makes of the record, per indicator: how many of its items carry the indicator. The descriptors behind them are wildfire's and flood's, approved for those two simulations only; for Evolution Readiness the count is a fact about the extractor, not a finding about the learner. No item here is weighed.",
    ),
  );
  out.push(h("div", { class: "scroll-x" }, evoIndicatorTable(e)));

  out.push(h("h2", {}, "Student inputs per run"));
  out.push(
    h(
      "p",
      { class: "note" },
      "From the Evolution Readiness extractor's second reader (plan 025 RP9, K10: `erRunInterventions`): per run of each page, the student's inputs while it ran, by class. A count of what the record holds; not weighed.",
    ),
  );
  out.push(h("div", { class: "scroll-x" }, evoRunInputs(e)));

  out.push(
    v.inquiry.any
      ? h("section", { class: "band inquiry", "data-testid": "dash-inquiry" }, ...inquirySection(v.inquiry, firstAt))
      : h("section", { class: "band inquiry" }, h("h2", { class: "band-title" }, "Inquiry"), h("p", { class: "muted", "data-testid": "dash-inq-nothing" }, "No question, claim or counterclaim in the record.")),
  );

  out.push(h("h2", {}, "Indicators that need the learner's words"));
  out.push(notMeasured(e, "needs-model", false));
  out.push(h("h2", {}, "Claims: seen enough or not"));
  out.push(notMeasured(e, "claims", false));

  const reasoning: Child[] = [h("h3", {}, "Hazbot's moves in the record"), h("p", { class: "note", "data-testid": "dash-moves-note" }, v.movesNote), h("div", { class: "scroll-x" }, movesTable(v.moves, firstAt))];
  out.push(collapsible("sec:reasoning", `Hazbot's reasoning (moves) · ${v.moves.length} move${v.moves.length === 1 ? "" : "s"}`, open, "dash-reasoning", ...reasoning));

  out.push(
    collapsible(
      "sec:pages",
      `Pages · ${v.pages.length}`,
      open,
      "dash-pages-section",
      h(
        "table",
        { "data-testid": "dash-page-table" },
        h("thead", {}, h("tr", {}, h("th", {}, "page"), h("th", {}, "rated"), h("th", {}, "items"), h("th", {}, "note"))),
        h("tbody", {}, ...v.pages.map((p) => h("tr", { "data-page": p.page }, h("td", { class: "mono" }, p.page), h("td", {}, p.offered ? "yes" : "no"), h("td", {}, p.items), h("td", { class: "muted" }, p.note ?? "")))),
      ),
    ),
  );

  const log = evidenceLog(v.frameworks);
  out.push(
    collapsible(
      "sec:evidence",
      `Every evidence item that carries an indicator, in record order · ${log.length}`,
      open,
      "dash-evidence-log",
      h("p", { class: "note" }, "Each item once, with the indicators its descriptor carries (wildfire's and flood's descriptors; not weighed for Evolution Readiness). Items of recorded and draft descriptors are listed in their own sections below."),
      log.length === 0 ? h("p", { class: "muted", "data-testid": "dash-evidence-none" }, "The extractor made no item that carries an indicator from this record.") : itemList(log.map((r) => r.item), firstAt, new Map(log.map((r) => [r.item.id, r.on])), "carries (not weighed)"),
    ),
  );

  out.push(collapsible("sec:linked", "Linked pieces (mechanism and effect, with evidence)", open, "dash-linked", notMeasured(e, "linked", false)));
  out.push(collapsible("sec:recorded", `Recorded, read by no rule · ${v.recorded.length}`, open, "dash-recorded", v.recorded.length === 0 ? h("p", { class: "muted" }, "None in the record.") : itemList(v.recorded, firstAt)));
  out.push(
    collapsible(
      "sec:draft",
      `Draft descriptors, proposed and not approved · ${v.draft.length}`,
      open,
      "dash-draft",
      h("p", { class: "note", "data-testid": "dash-draft-note" }, DRAFT_NOTE),
      v.draft.length === 0
        ? h("p", { class: "muted", "data-testid": "dash-draft-none" }, "None in the record.")
        : itemList(
            v.draft.map((d) => d.item),
            firstAt,
            new Map(v.draft.map((d) => [d.item.id, d.proposed.length > 0 ? d.proposed : ["no indicator (recorded only)"]])),
            "proposed for",
          ),
    ),
  );
  out.push(
    h(
      "p",
      { class: "note" },
      "Not shown for Evolution Readiness: any level, rating, chance or profile (not weighed); the causal policy (wildfire only); a class view (each browser holds its own record and a record has no learner id, K5). Names in any text shown are withheld by the report's redaction.",
    ),
  );
  return out;
}

export function renderDashboard(root: HTMLElement, v: DashboardView, live: LiveStatus): void {
  const st = uiOf(root);
  st.view = v;
  const open = new Set([...root.querySelectorAll("details[open]")].map((d) => d.getAttribute("data-key") ?? ""));
  // Keep the page where it is and the focused control focused across a refresh.
  const y = window.scrollY;
  const focusKey = root.contains(document.activeElement) ? (document.activeElement as HTMLElement).getAttribute("data-key") : null;
  const out: Child[] = [];
  const sims = h("nav", { class: "sims", "aria-label": "Simulation" }, "Simulation:");
  // Plan 028, unit AP2 (the owner's round-2 answer DB-5 = yes: "Add \"Evolution Readiness\" to the simulation links on
  // the wildfire and flood dashboards"; was `v.evo === null ? WEIGHED_SIMS : DASHBOARD_SIMS`, unit DB): every dashboard
  // links to all three simulations.
  // Plan 029, unit DU4: the links keep the demo user (`userLinkSuffix`).
  for (const s of DASHBOARD_SIMS) sims.append(h("a", { href: `?sim=${s}${userLinkSuffix()}`, "aria-current": s === v.sim ? "page" : undefined }, SIM_LABEL[s]));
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
      // Orchestrator fix (2026-12-08, the owner: "The sessions section is munged"): short figures first, in even
      // grid cells; the long texts in wide cells. The one-row (nowrap) rule is gone: it crushed the cells when the
      // drawer narrowed the page.
      cell("Completed runs", hd.completedRuns, "dash-completed-runs", "fig"),
      cell("Run open now", hd.runOpen === null ? "no" : `yes, started at #${hd.runOpen}`, "dash-run-open", "fig"),
      cell("Runs cut short", hd.runsCutShort, "dash-cut", "fig"),
      cell("Pages seen", hd.pages.length ? hd.pages.join(", ") : "none", "dash-pages", "fig"),
      cell("Entries", `${hd.entries} (first ${clock(hd.firstAt)}, last ${clock(hd.lastAt)})`, "dash-entries", "wide"),
      cell("Session(s)", hd.sessions.length ? hd.sessions.map((s) => s.slice(0, 8)).join(", ") : "none", "dash-sessions", "mono"),
      cell("Learner", `${hd.learner} (one record, no learner id: K5)`, "dash-learner", "wide"),
      v.evo === null || v.evo.weighed
        ? cell("Rule set", `${hd.ruleSet.id} version ${hd.ruleSet.version}: ${hd.ruleSet.words}`, "dash-rules", "rules wide")
        : cell("Rule set", notMeasuredOf(v.evo, "rules").reason, "dash-rules", "rules wide"),
    ),
  );
  const finish = (): void => {
    root.replaceChildren(...(out as Node[]));
    if (st.selected !== null) {
      if (!fillDrawer(st, false)) close(root, st);
      else markSelected(root, st.selected);
    }
    if (focusKey !== null) (root.querySelector(`button[data-key="${CSS.escape(focusKey)}"]`) as HTMLElement | null)?.focus({ preventScroll: true });
    if (window.scrollY !== y) window.scrollTo(window.scrollX, y);
  };
  if (v.empty) {
    out.push(h("p", { class: "empty", "data-testid": "dash-empty" }, `No record of ${v.sim} in this browser yet. Open the activity in another tab of this browser; this page updates as the record grows.`));
    finish();
    return;
  }
  if (v.problems.length) out.push(h("div", { class: "problems", "data-testid": "dash-problems" }, h("b", {}, "Could not compute everything: "), ...v.problems.map((p) => h("div", {}, p))));
  // Plan 028, unit DB: Evolution Readiness's first version has its own body (below); wildfire's and flood's is unchanged.
  // Plan 028, unit SB: weighed, it takes wildfire's and flood's body (below) with its own sections added (`evoWeighed`).
  if (v.evo !== null && !v.evo.weighed) {
    out.push(...evoBody(v, v.evo, open));
    finish();
    return;
  }

  const g = buildGlance(v);
  if (g.framework) out.push(h("section", { class: "band", "data-testid": "dash-glance" }, ...ctBand(g, v, st.selected)));
  out.push(h("section", { class: "band band-sys" }, ...systemsBand(g, st.selected)));
  // Plan 021, unit OX7: the Inquiry section, when the record holds a question, a claim or a counterclaim.
  if (v.inquiry.any) out.push(h("section", { class: "band inquiry", "data-testid": "dash-inquiry" }, ...inquirySection(v.inquiry, v.header.firstAt)));
  // Plan 025, unit RD1: the Storyboard section, when the record holds a storyboard entry. Recorded, not rated.
  if (v.storyboard.any) out.push(h("section", { class: "band inquiry storyboard", "data-testid": "dash-storyboard" }, ...storyboardSection(v.storyboard, v.header.firstAt, open)));

  out.push(h("h2", {}, "Indicators that need the learner's words"));
  out.push(h("p", { class: "note" }, `These levels are not given by the rules: they need text read, and so a model. Each is marked "${NEEDS_MODEL}". None is guessed.`));
  out.push(
    h(
      "ul",
      { class: "needs", "data-testid": "dash-needs-model" },
      ...v.needsModel.map((n) => h("li", {}, h("span", { class: "badge-model" }, NEEDS_MODEL), ` ${n.indicator} ${n.name} — ${n.levels.join(", ")}: ${n.reason}`)),
    ),
  );

  if (v.claims) {
    out.push(h("h2", {}, "Flood claims: seen enough or not"));
    out.push(h("p", { class: "note" }, "Each claim with a seen-enough condition, and the runs that met it (flood's own seen-enough moments, from the record)."));
    out.push(
      h(
        "div",
        { class: "scroll-x" },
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
      ),
    );
  }

  // Below the levels, collapsible: Hazbot's reasoning, the pages, and every evidence item in record order.
  const reasoning: Child[] = [];
  if (v.policy) {
    const p = v.policy;
    reasoning.push(h("h3", {}, "The causal policy's evaluation"));
    reasoning.push(
      h(
        "p",
        { class: "note", "data-testid": "dash-policy-label" },
        `Page ${p.page ?? "none"}${p.causal ? "" : " (not a causal page: the policy reads no row here)"}. ${p.evaluation === "now" ? "Re-evaluated over the whole record now." : `What the engine read just before it wrote #${p.evaluation}.`} Latest completed run: ${p.latestRun ?? "none"}${p.runInProgress ? "; a run is in progress" : ""}.${p.gate ? ` Gate: ${p.gate}.` : ""} Fired keys rebuilt from the record: ${p.fired.length ? p.fired.join("  ") : "none"}. (The policy acts only with engine=causal on the activity page.)`,
      ),
    );
    if (p.problem) reasoning.push(h("p", { class: "problems" }, p.problem));
    else
      reasoning.push(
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
  reasoning.push(h("h3", {}, "Hazbot's moves in the record"));
  reasoning.push(h("p", { class: "note", "data-testid": "dash-moves-note" }, v.movesNote));
  reasoning.push(h("div", { class: "scroll-x" }, movesTable(v.moves, v.header.firstAt)));
  out.push(collapsible("sec:reasoning", `Hazbot's reasoning${v.policy ? " (policy and moves)" : " (moves)"} · ${v.moves.length} move${v.moves.length === 1 ? "" : "s"}`, open, "dash-reasoning", ...reasoning));

  out.push(
    collapsible(
      "sec:pages",
      `Pages · ${v.pages.length}`,
      open,
      "dash-pages-section",
      h(
        "table",
        { "data-testid": "dash-page-table" },
        h("thead", {}, h("tr", {}, h("th", {}, "page"), h("th", {}, "rated"), h("th", {}, "items"), h("th", {}, "note"))),
        h("tbody", {}, ...v.pages.map((p) => h("tr", { "data-page": p.page }, h("td", { class: "mono" }, p.page), h("td", {}, p.offered ? "yes" : "no"), h("td", {}, p.items), h("td", { class: "muted" }, p.note ?? "")))),
      ),
    ),
  );

  const log = evidenceLog(v.frameworks);
  out.push(
    collapsible(
      "sec:evidence",
      `Every evidence item, in record order · ${log.length}`,
      open,
      "dash-evidence-log",
      h("p", { class: "note" }, "Each item once, with the indicators it bears on. The same items open by indicator from the cards above."),
      itemList(
        log.map((r) => r.item),
        v.header.firstAt,
        new Map(log.map((r) => [r.item.id, r.on])),
      ),
    ),
  );

  out.push(collapsible("sec:linked", `Linked pieces (mechanism and effect, with evidence) · ${v.linked.length}`, open, "dash-linked", v.linked.length === 0 ? h("p", { class: "muted", "data-testid": "dash-linked-none" }, "None in the record.") : itemList(v.linked, v.header.firstAt)));
  out.push(collapsible("sec:recorded", `Recorded, read by no rule · ${v.recorded.length}`, open, "dash-recorded", v.recorded.length === 0 ? h("p", { class: "muted" }, "None in the record.") : itemList(v.recorded, v.header.firstAt)));
  // Plan 020, unit RP1: items of the draft descriptors, listed with what the review sheet proposes. No rating reads them.
  out.push(
    collapsible(
      "sec:draft",
      `Draft descriptors, proposed and not approved · ${v.draft.length}`,
      open,
      "dash-draft",
      h("p", { class: "note", "data-testid": "dash-draft-note" }, DRAFT_NOTE),
      v.draft.length === 0
        ? h("p", { class: "muted", "data-testid": "dash-draft-none" }, "None in the record.")
        : itemList(
            v.draft.map((d) => d.item),
            v.header.firstAt,
            new Map(v.draft.map((d) => [d.item.id, d.proposed.length > 0 ? d.proposed : ["no indicator (recorded only)"]])),
            "proposed for",
          ),
    ),
  );

  if (v.evo !== null) out.push(...evoWeighed(v.evo, open));
  out.push(
    h(
      "p",
      { class: "note" },
      "Not shown: a class view (each browser holds its own record and a record has no learner id, K5); any level from text (K4 not answered); the chooser's in-memory decisions. Names in any text shown are withheld by the report's redaction.",
    ),
  );
  finish();
}

// Plan 028, unit SB (docs/completion/028-SB.md): what Evolution Readiness's weighed page adds to wildfire's and flood's
// body: its note, the items not weighed (DB-1), the student inputs per run, and the two sections still not measured.
function evoWeighed(e: EvoView, open: ReadonlySet<string>): Child[] {
  const out: Child[] = [h("h2", {}, "Evolution Readiness")];
  out.push(h("p", { class: "note", "data-testid": "dash-evo-note" }, e.note));
  out.push(
    collapsible(
      "sec:evo-unweighed",
      `Items not weighed for Evolution Readiness · ${e.unweighed.length}`,
      open,
      "dash-evo-unweighed",
      h("p", { class: "note" }, `Each ${ER_UNWEIGHED_ITEM}.`),
      e.unweighed.length === 0 ? h("p", { class: "muted", "data-testid": "dash-evo-unweighed-none" }, "None in the record.") : h("ul", { class: "items" }, ...e.unweighed.map((id) => h("li", { class: "mono", "data-testid": "dash-evo-unweighed-item", "data-item": id }, id))),
    ),
  );
  out.push(h("h3", {}, "Student inputs per run"));
  out.push(h("p", { class: "note" }, "From the Evolution Readiness extractor's second reader (plan 025 RP9, K10: `erRunInterventions`): per run of each page, the student's inputs while it ran, by class. A count of what the record holds; not weighed."));
  out.push(h("div", { class: "scroll-x" }, evoRunInputs(e)));
  out.push(h("h3", {}, "Claims: seen enough or not"));
  out.push(notMeasured(e, "claims", false));
  out.push(h("h3", {}, "Linked pieces and revisits"));
  out.push(notMeasured(e, "linked", false));
  return out;
}


export function renderChooser(root: HTMLElement, unknown: string | null): void {
  const list = h("ul", {});
  for (const s of DASHBOARD_SIMS) append(list, h("li", {}, h("a", { href: `?sim=${s}${userLinkSuffix()}` }, `${SIM_LABEL[s]} (${s})`)));
  root.replaceChildren(
    h("h1", {}, "Researcher dashboard"),
    h("p", { class: "only" }, "Teachers and researchers only · read only · this browser's record"),
    unknown !== null ? h("p", { class: "problems" }, `No dashboard for simulation "${unknown}".`) : "",
    h("p", {}, "Pick a simulation:"),
    list,
  );
}
