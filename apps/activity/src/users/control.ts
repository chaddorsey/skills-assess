// Plan 029, unit DU1 (docs/plans/2026-12-10-029-feat-demo-users-and-shared-records-plan.md, DU-D3): the user control.
// A small pill at the BOTTOM of the page, below the simulation's left edge: the storyboard's toggle is at
// the upper right; the dispute button and the Prove / Change my mind panels at the lower right; the central question
// band is centred at the top. Checked in the browser (2026-12-10, 1440x900, flood a2p1 and wildfire): the corner
// itself covered "Next page"; just right of it (left 118px) covered the hint under "Next page" while a run plays; the
// upper left covered the top of wildfire's notebook column. On the dashboard and
// the summary it sits in the corner (their title is at the upper left). It opens a small panel above it with:
//  - the current id, "Copy id" and "Copy link" (the address with `user=<id>`);
//  - "New user" (a new id; the page reloads as it, on the same page);
//  - "Start this user over" behind an in-page confirm (DU-D9: the id is kept; the old state is a local backup);
//  - "Switch user": the other ids this browser has used, each with the page it was last on and when, and a box for
//    any id (checked by shape). A switch reloads the page as that user on the page it was last on (DU-D7).
// Words: users/words.ts (W-DU-*, drafts). Shown only with the switch (users/switch.ts).
//
// Plan 029, unit DU2 (docs/completion/029-DU2.md): with the shared backing the control also shows
//  - the sync state (saved / saving / not saved yet / changed elsewhere / not found), in the panel and, when it needs
//    attention, in the pill; "changed elsewhere" offers "Reload this user"; an id the server does not know offers
//    "Start it as a new user"; both open the panel by themselves;
//  - the entries this browser kept after a conflict, listed, with "Copy them";
//  - "Make my own copy" (both backings);
//  - "Copy link" gives a link another person can open (session.shareLink).
//
// Plan 029, unit DU2b (DU-D12; docs/completion/029-DU2b.md): a user open in VIEW mode shows the VIEW BAR beside the
// pill, on the same bottom row (the question band is at the top centre, the storyboard toggle at the upper right, the
// evidence signal's corner at the lower right): "You are viewing <id>. Changes here are not saved." with
// "Continue as this user" (asks first when the viewer did something), "Make my own copy" and "Reload". The pill says
// "viewing" (its id is hidden: the bar shows it); the panel does not offer "Start this user over". The dashboard and
// the summary show a compact form. While the storyboard is open (it covers the page and its bottom row is the drawer)
// the pill and the bar move to the top, between the storyboard's page tabs and its toggle, above the storyboard.
// A page modal (the opening, the context deck, a replay) is in the browser's top layer and covers the bar while it
// is up.
import { parseUserId } from "./id";
import type { UsersSession } from "./boot";
import type { KnownUser, SyncState } from "./seam";
import { userWord as w } from "./words";

const STYLE_ID = "hz-users-style";
const CSS = `
.hz-users{position:fixed;left:12px;bottom:10px;z-index:2147482980;font:400 13px/1.35 system-ui,sans-serif;color:#2f2a22}
.hz-users-pill{display:flex;align-items:center;gap:6px;padding:3px 10px;border-radius:14px;border:1px solid rgba(52,44,34,.28);
  background:rgba(255,253,248,.94);color:inherit;font:inherit;cursor:pointer;box-shadow:0 1px 3px rgba(52,44,34,.12)}
.hz-users-pill:focus-visible,.hz-users button:focus-visible,.hz-users input:focus-visible{outline:3px solid rgba(63,111,159,.55);outline-offset:1px}
.hz-users-pill b{font-weight:600;font-family:ui-monospace,Menlo,monospace;font-size:12px}
.hz-users-panel{position:absolute;left:0;bottom:calc(100% + 6px);width:300px;max-width:calc(100vw - 20px);max-height:calc(100vh - 80px);
  overflow:auto;padding:10px 12px;border-radius:10px;border:1px solid rgba(52,44,34,.25);background:#fffdf8;box-shadow:0 6px 20px rgba(52,44,34,.2)}
.hz-users-panel[hidden]{display:none}
.hz-users[data-place="activity"]{left:310px}
.hz-users-id{font-family:ui-monospace,Menlo,monospace;font-size:13px;font-weight:600;word-break:break-all;user-select:all}
.hz-users-row{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
.hz-users button.hz-u-btn{font:inherit;padding:2px 9px;border-radius:6px;border:1px solid rgba(52,44,34,.3);background:#fff;color:inherit;cursor:pointer}
.hz-users button.hz-u-btn:hover{background:#f4efe4}
.hz-users button.hz-u-warn{border-color:#c98a3a}
.hz-users h3{margin:10px 0 4px;font-size:12px;font-weight:600;color:#5b5140;text-transform:none}
.hz-users ul{list-style:none;margin:0;padding:0}
.hz-users li button{display:block;width:100%;text-align:left;margin:2px 0;padding:3px 6px;border-radius:6px;border:1px solid transparent;
  background:transparent;font:inherit;color:inherit;cursor:pointer}
.hz-users li button:hover{background:#f4efe4;border-color:rgba(52,44,34,.15)}
.hz-users li .hz-u-where{display:block;font-size:11px;color:#6b604d}
.hz-users input{font:inherit;font-family:ui-monospace,Menlo,monospace;font-size:12px;flex:1;min-width:0;padding:2px 6px;border-radius:6px;border:1px solid rgba(52,44,34,.3)}
.hz-users-note{font-size:12px;color:#6b604d;margin:4px 0 0}
.hz-users-note[data-bad="true"]{color:#9a3b1c}
.hz-users-confirm{margin:6px 0;padding:6px 8px;border-radius:8px;background:#fff5e6;border:1px solid #e0b872}
.hz-users-pill i{font-style:normal;font-size:12px;color:#9a3b1c}
.hz-users-pill i:empty{display:none}
.hz-users-sync{margin:6px 0;font-size:12px;color:#4d6b3a}
.hz-users-sync[data-state="offline"],.hz-users-sync[data-state="conflict"],.hz-users-sync[data-state="unknown"],.hz-users-sync[data-state="refused"]{
  padding:6px 8px;border-radius:8px;background:#fff5e6;border:1px solid #e0b872;color:#5b3a12}
.hz-users-kept{margin:6px 0;font-size:12px}
.hz-users[data-mode="view"]{display:flex;align-items:flex-end;gap:8px;right:34px;pointer-events:none}
.hz-users[data-mode="view"]>*{pointer-events:auto}
.hz-users[data-mode="view"]>.hz-users-pill{flex:none}
.hz-users[data-mode="view"]>.hz-users-pill b{display:none}
body:has(.storyboard[data-open="true"]) .hz-users[data-mode="view"]{top:12px;bottom:auto;align-items:flex-start;z-index:2147483001}
body:has(.storyboard[data-open="true"]) .hz-users[data-mode="view"] .hz-users-panel{top:calc(100% + 6px);bottom:auto}
.hz-users-bar{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;min-width:0;padding:3px 5px 3px 10px;border-radius:14px;font-size:12px;
  border:1px solid #c98a3a;background:#fff5e6;color:#5b3a12;box-shadow:0 1px 3px rgba(52,44,34,.12)}
.hz-users-bar b{font-weight:600;font-family:ui-monospace,Menlo,monospace;font-size:11.5px}
.hz-users-bar .hz-users-row{gap:4px}
.hz-users-bar .hz-u-btn{padding:1px 8px}
.hz-users-bar [data-users="continue-confirm"]{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}
.hz-users-bar [hidden]{display:none}
`;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}

const whenText = (at: number): string => {
  try {
    return new Date(at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  } catch {
    return "";
  }
};

export interface UserControl {
  readonly root: HTMLElement;
  open(): void;
  close(): void;
}

// `place`: "activity" (clear of "Next page" and its hint) or "report" (the dashboard and the summary: the corner).
export function mountUserControl(session: UsersSession, host: HTMLElement = document.body, place: "activity" | "report" = "activity"): UserControl {
  if (!document.getElementById(STYLE_ID)) {
    const style = el("style", { id: STYLE_ID });
    style.textContent = CSS;
    document.head.append(style);
  }
  const id = session.user.id;
  const root = el("div", { class: "hz-users", "data-user": id, "data-place": place });
  const pill = el("button", { type: "button", class: "hz-users-pill", "aria-expanded": "false", "aria-label": w("W-DU-open"), "data-users": "pill" });
  const pillState = el("i", { "data-users": "pill-state" });
  pill.append(el("span", {}, w("W-DU-label")), el("b", {}, id), pillState);
  const panel = el("div", { class: "hz-users-panel", role: "dialog", "aria-label": w("W-DU-label"), "data-users": "panel" });
  panel.hidden = true;

  const note = el("p", { class: "hz-users-note", "data-users": "note", "aria-live": "polite" });
  const say = (text: string, bad = false): void => {
    note.textContent = text;
    note.dataset.bad = String(bad);
  };

  // The id and copying.
  const copy = async (text: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text);
      say(w("W-DU-copied"));
    } catch {
      say(w("W-DU-copy-failed"), true);
    }
  };
  const idLine = el("div", { class: "hz-users-id", "data-users": "id" }, id);
  const copyRow = el("div", { class: "hz-users-row" });
  const copyId = el("button", { type: "button", class: "hz-u-btn", "data-users": "copy" }, w("W-DU-copy"));
  const copyLink = el("button", { type: "button", class: "hz-u-btn", "data-users": "copy-link" }, w("W-DU-copy-link"));
  copyId.addEventListener("click", () => void copy(id));
  copyLink.addEventListener("click", () => void copy(session.shareLink(id)));
  copyRow.append(copyId, copyLink);

  // New user; start this user over (with its confirm).
  const actRow = el("div", { class: "hz-users-row" });
  const fresh = el("button", { type: "button", class: "hz-u-btn", "data-users": "new" }, w("W-DU-new"));
  const reset = el("button", { type: "button", class: "hz-u-btn hz-u-warn", "data-users": "reset" }, w("W-DU-reset"));
  // Plan 029 DU2: Make my own copy.
  const own = el("button", { type: "button", class: "hz-u-btn", "data-users": "copy-own" }, w("W-DU2-copy-own"));
  own.addEventListener("click", () => {
    own.disabled = true;
    session.debug.copy().catch((e: unknown) => {
      own.disabled = false;
      say((e as Error)?.message === "not-saved" ? w("W-DU2-copy-wait") : w("W-DU2-copy-failed"), true);
    });
  });
  // Plan 029 DU2b: a viewer is not offered to empty someone's user.
  const viewing = session.user.view !== undefined;
  if (viewing) actRow.append(fresh, own);
  else actRow.append(fresh, own, reset);
  fresh.addEventListener("click", () => {
    fresh.disabled = true;
    session.debug.create();
  });
  const confirm = el("div", { class: "hz-users-confirm", "data-users": "reset-confirm" });
  confirm.hidden = true;
  const yes = el("button", { type: "button", class: "hz-u-btn hz-u-warn", "data-users": "reset-yes" }, w("W-DU-reset-yes"));
  const no = el("button", { type: "button", class: "hz-u-btn", "data-users": "reset-no" }, w("W-DU-cancel"));
  const confirmRow = el("div", { class: "hz-users-row" });
  confirmRow.append(yes, no);
  confirm.append(el("div", {}, w("W-DU-reset-ask")), confirmRow);
  reset.addEventListener("click", () => {
    confirm.hidden = false;
    yes.focus();
  });
  no.addEventListener("click", () => {
    confirm.hidden = true;
    reset.focus();
  });
  yes.addEventListener("click", () => {
    yes.disabled = true;
    no.disabled = true;
    session.debug.reset().catch((e: unknown) => {
      yes.disabled = false;
      no.disabled = false;
      say(String((e as Error)?.message ?? e), true);
    });
  });

  // Switch user.
  const list = el("ul", { "data-users": "known" });
  const drawList = (users: readonly KnownUser[]): void => {
    const others = users.filter((u) => u.id !== id);
    list.replaceChildren();
    if (others.length === 0) {
      list.append(el("li", { class: "hz-users-note" }, w("W-DU-switch-none")));
      return;
    }
    for (const u of others) {
      const b = el("button", { type: "button", "data-users": "switch", "data-user": u.id });
      const where = u.place ? `${u.place.page ?? w("W-DU-first-page")} · ${u.place.sim} · ${whenText(u.place.at)}` : w("W-DU-first-page");
      b.append(el("span", { class: "hz-users-id" }, u.id), el("span", { class: "hz-u-where" }, where));
      b.addEventListener("click", () => void session.debug.switchTo(u.id));
      list.append(el("li", {}, undefined));
      list.lastElementChild!.append(b);
    }
  };
  const enterRow = el("form", { class: "hz-users-row", "data-users": "enter" });
  const input = el("input", { type: "text", "aria-label": w("W-DU-enter"), placeholder: w("W-DU-enter"), spellcheck: "false", autocomplete: "off", "data-users": "enter-id" });
  const go = el("button", { type: "submit", class: "hz-u-btn", "data-users": "go" }, w("W-DU-go"));
  enterRow.append(input, go);
  enterRow.addEventListener("submit", (e) => {
    e.preventDefault();
    const t = parseUserId(input.value);
    if (t === null) {
      say(w("W-DU-bad-id"), true);
      return;
    }
    // Plan 029 DU2: an id the shared place does not know is not opened silently.
    if (session.store.backing === "shared" && t !== id) {
      go.disabled = true;
      void session.store.exists(t).then((known) => {
        go.disabled = false;
        if (known === false) {
          say(w("W-DU2-unknown-typed"), true);
          const start = el("button", { type: "button", class: "hz-u-btn", "data-users": "start-typed" }, w("W-DU2-start-new"));
          start.addEventListener("click", () => {
            start.disabled = true;
            // Plan 029 DU2b: made here, so it opens live.
            void session.store.create(t).then((ok) => (ok ? (session.adopt(t), session.debug.switchTo(t)) : ((start.disabled = false), false)));
          });
          note.append(" ", start);
          return;
        }
        void session.debug.switchTo(t);
      });
      return;
    }
    void session.debug.switchTo(t);
  });

  // Plan 029 DU2: the sync state, its actions, and what this browser kept.
  const sync = session.user.sync ?? null;
  const syncLine = el("div", { class: "hz-users-sync", "data-users": "sync" });
  const kept = el("div", { class: "hz-users-kept", "data-users": "kept" });
  const drawKept = (): void => {
    kept.replaceChildren();
    const lots = sync?.kept() ?? [];
    if (lots.length === 0) {
      kept.hidden = true;
      return;
    }
    kept.hidden = false;
    const ul = el("ul");
    for (const k of lots) {
      ul.append(el("li", { "data-users": "kept-lot" }, w("W-DU2-kept-line").replace("{n}", String(k.entries.length)).replace("{sim}", k.sim).replace("{time}", whenText(k.at))));
    }
    const copyKept = el("button", { type: "button", class: "hz-u-btn", "data-users": "copy-kept" }, w("W-DU2-copy-kept"));
    copyKept.addEventListener("click", () => void copy(lots.flatMap((k) => k.entries.map((e) => JSON.stringify(e) + "\n")).join("")));
    kept.append(el("div", {}, w("W-DU2-kept")), ul, copyKept);
  };
  const STATE_WORD: Record<SyncState, Parameters<typeof w>[0]> = {
    saved: "W-DU2-saved",
    saving: "W-DU2-saving",
    offline: "W-DU2-offline",
    conflict: "W-DU2-conflict",
    unknown: "W-DU2-unknown",
    refused: "W-DU2-refused",
  };
  const PILL_WORD: Partial<Record<SyncState, Parameters<typeof w>[0]>> = {
    offline: "W-DU2-pill-offline",
    conflict: "W-DU2-pill-conflict",
    unknown: "W-DU2-pill-unknown",
    refused: "W-DU2-pill-refused",
  };
  const drawSync = (state: SyncState): void => {
    root.dataset.sync = state;
    syncLine.dataset.state = state;
    syncLine.replaceChildren(el("span", {}, w(STATE_WORD[state])));
    const pw = PILL_WORD[state];
    pillState.textContent = pw ? `· ${w(pw)}` : "";
    if (state === "refused" && sync?.detail()) syncLine.append(el("span", { class: "hz-u-where" }, ` (${sync.detail()})`));
    if (state === "conflict") {
      const again = el("button", { type: "button", class: "hz-u-btn", "data-users": "reload" }, w("W-DU2-reload"));
      again.addEventListener("click", () => window.location.reload());
      syncLine.append(el("div", { class: "hz-users-row" }, undefined));
      syncLine.lastElementChild!.append(again);
    }
    if (state === "unknown") {
      const start = el("button", { type: "button", class: "hz-u-btn", "data-users": "start-new" }, w("W-DU2-start-new"));
      start.addEventListener("click", () => {
        start.disabled = true;
        void sync?.startAsNew().then((ok) => {
          if (!ok) start.disabled = false;
          else {
            // Plan 029 DU2b: made here, so it opens live.
            session.adopt(id);
            void session.debug.switchTo(id);
          }
        });
      });
      syncLine.append(el("div", { class: "hz-users-row" }, undefined));
      syncLine.lastElementChild!.append(start);
    }
  };
  const backingNote = el("p", { class: "hz-users-note", "data-users": "backing" }, w(session.store.backing === "shared" ? "W-DU2-shared" : "W-DU-local"));
  if (sync) panel.append(syncLine);
  panel.append(idLine, copyRow, actRow, confirm, kept, el("h3", {}, w("W-DU-switch")), list, enterRow, note, backingNote);
  drawKept();
  if (session.debug.status().refused !== null) say(w("W-DU-refused"), true);

  const open = (): void => {
    panel.hidden = false;
    pill.setAttribute("aria-expanded", "true");
    void session.store.known().then(drawList);
  };
  const close = (): void => {
    panel.hidden = true;
    confirm.hidden = true;
    pill.setAttribute("aria-expanded", "false");
  };
  pill.addEventListener("click", () => (panel.hidden ? open() : close()));
  root.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !panel.hidden) {
      close();
      pill.focus();
    }
  });
  root.append(panel, pill);
  if (viewing) {
    root.dataset.mode = "view";
    pillState.textContent = `· ${w("W-DU3-pill-viewing")}`;
    root.append(viewBar(session, place));
  }
  host.append(root);
  if (session.debug.status().refused !== null) open();
  if (sync) {
    drawSync(sync.state());
    // Opens by itself when it needs attention, or when this load kept unsent entries (within the last minute).
    if (sync.state() === "conflict" || sync.state() === "unknown" || sync.kept().some((k) => Date.now() - k.at < 60_000)) open();
    sync.subscribe((state) => {
      drawSync(state);
      if (state === "conflict" || state === "unknown" || state === "refused") open();
    });
  }
  return { root, open, close };
}

// Plan 029 DU2b (DU-D12): the view bar. `place` "report" (the dashboard, the summary) shows the compact words.
function viewBar(session: UsersSession, place: "activity" | "report"): HTMLElement {
  const id = session.user.id;
  const view = session.user.view!;
  const bar = el("div", { class: "hz-users-bar", role: "region", "aria-label": w("W-DU3-label"), "data-users": "view-bar" });
  const words = !view.loaded ? w("W-DU3-view-failed") : place === "report" ? w("W-DU3-view-short") : w("W-DU3-view");
  const [before, after] = words.split("{id}");
  const text = el("span", { "data-users": "view-text" });
  text.append(before ?? "", el("b", {}, id), after ?? "");
  const main = el("span", { class: "hz-users-row", style: "margin:0" });
  const cont = el("button", { type: "button", class: "hz-u-btn", "data-users": "continue" }, w("W-DU3-continue"));
  const own = el("button", { type: "button", class: "hz-u-btn", "data-users": "view-copy" }, w("W-DU3-copy-own"));
  const reload = el("button", { type: "button", class: "hz-u-btn", "data-users": "view-reload" }, w("W-DU3-reload"));
  const note = el("span", { class: "hz-users-note", "data-users": "view-note", "aria-live": "polite", style: "margin:0" });
  main.append(cont, own, reload);
  const ask = el("span", { "data-users": "continue-confirm" });
  ask.hidden = true;
  const yes = el("button", { type: "button", class: "hz-u-btn hz-u-warn", "data-users": "continue-yes" }, w("W-DU3-continue-yes"));
  const no = el("button", { type: "button", class: "hz-u-btn", "data-users": "continue-no" }, w("W-DU-cancel"));
  ask.append(el("span", {}, w("W-DU3-continue-ask")), yes, no);
  cont.addEventListener("click", () => {
    // What the viewer did lives in memory only and is dropped by the reload: asked first when there is any.
    if (view.changed()) {
      main.hidden = true;
      ask.hidden = false;
      yes.focus();
      return;
    }
    cont.disabled = true;
    session.debug.continueLive();
  });
  yes.addEventListener("click", () => {
    yes.disabled = true;
    no.disabled = true;
    session.debug.continueLive();
  });
  no.addEventListener("click", () => {
    ask.hidden = true;
    main.hidden = false;
    cont.focus();
  });
  own.addEventListener("click", () => {
    own.disabled = true;
    session.debug.copy().catch(() => {
      own.disabled = false;
      note.textContent = w("W-DU2-copy-failed");
    });
  });
  reload.addEventListener("click", () => window.location.reload());
  bar.append(text, main, ask, note);
  return bar;
}
