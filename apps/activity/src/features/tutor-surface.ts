// Plan 033, unit T1 (docs/completion/033-T1.md): the tutor surface. The owner, 2026-12-18, verbatim: "For partner
// messages and tutor surface, we may need to create a window at upper left, to the right of the drawer, for now."
//
// A small window over the upper left corner of the simulation's frame (so: to the right of the page's left column,
// the notebook drawer or the thinking box). It is the ONLY place words written by ForeverLearning appear, and it says
// whose they are: its heading names the ForeverLearning tutor, and each message says whether it is live or a
// recording. Nothing a provider writes is ever shown as the owl, a sibling or Hazbot (Plan 033 A3).
//
// SAFETY OF WHAT IS SHOWN. A message's text is put on the page as TEXT (textContent): no markup, link, script or
// style a provider sends is interpreted, and a picture is shown only by an ID of the page's own picture allowlist
// (pictures/allowlist.ts), never by an address from the provider.
//
// It exists only in a session with a tutor route (`tutorRouteOf`): a recorded partner transport, or a server that
// says the live Learn route is available. It can be folded to its heading and closed; closed, it stays closed until a
// new message arrives. It never moves by itself, and it has no animation, so reduced motion changes nothing.
// DRAFT WORDS: the heading and the two source labels have no wording review.
import type { GuidanceSession } from "@hazbot/contracts";
import { pictureById, pictureUrl } from "../pictures/allowlist";

export type TutorSource = "live" | "recorded";
export interface TutorMessage {
  readonly text: string;
  readonly source: TutorSource;
  // An ID of the picture allowlist, or null.
  readonly picture?: string | null;
}
export interface TutorSurface {
  show(message: TutorMessage): void;
  // What it holds and how it stands (for tests and the debug handle).
  status(): { readonly messages: number; readonly folded: boolean; readonly closed: boolean; readonly box: { readonly x: number; readonly y: number; readonly width: number; readonly height: number } | null };
  dispose(): void;
}

export const TUTOR_HEADING = "ForeverLearning tutor";
export const TUTOR_SOURCE_WORDS: { readonly [S in TutorSource]: string } = { live: "live", recorded: "recorded, not live" };
export const TUTOR_WIDTH = 280;
export const TUTOR_MAX_HEIGHT = 260;
export const TUTOR_MAX_MESSAGES = 6;
export const TUTOR_TEXT_MAX_CHARS = 2000;

// Which tutor route this session has, or null (then no surface exists). `live`: the server said the Learn route is
// available AND this session may deliver. `recorded`: a partner's answers come from recordings.
export function tutorRouteOf(session: Pick<GuidanceSession, "transport" | "delivery">, serverLive: boolean): TutorSource | null {
  if (serverLive && session.delivery) return "live";
  if (session.transport === "recorded") return "recorded";
  return null;
}

const STYLE_ID = "hazbot-tutor-style";
// Over the simulation's frame, under the stage's canvas (z-index 20) and under the owl's card (19).
const CSS = `
.tutor-surface{position:fixed;z-index:18;box-sizing:border-box;width:${TUTOR_WIDTH}px;max-height:${TUTOR_MAX_HEIGHT}px;display:flex;flex-direction:column;
  border:2px solid #1f2a44;border-radius:10px;background:#f4f7fd;color:#14192b;font:14px/1.4 system-ui,sans-serif;box-shadow:0 4px 14px rgba(7,13,40,.2)}
.tutor-surface[hidden]{display:none}
.tutor-head{display:flex;align-items:center;gap:6px;padding:6px 8px;border-bottom:1px solid #c9d2e3;background:#e3eaf8;border-radius:8px 8px 0 0}
.tutor-surface[data-folded] .tutor-head{border-bottom:0;border-radius:8px}
.tutor-title{margin:0;flex:1 1 auto;font-size:13px;font-weight:700}
.tutor-head button{font:inherit;font-size:13px;line-height:1;padding:3px 7px;border-radius:6px;border:1.5px solid #1f2a44;background:#fff;color:inherit;cursor:pointer}
.tutor-body{overflow:auto;padding:8px;display:flex;flex-direction:column;gap:8px}
.tutor-surface[data-folded] .tutor-body{display:none}
.tutor-message{margin:0;padding:6px 8px;border-radius:8px;background:#fff;border:1px solid #c9d2e3}
.tutor-source{display:block;font-size:11px;font-weight:700;letter-spacing:.02em;text-transform:uppercase;color:#4a5570;margin-bottom:2px}
.tutor-text{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}
.tutor-picture{display:block;max-width:100%;max-height:90px;border-radius:6px;margin-top:6px;border:1px solid #c9d2e3}
.tutor-surface :focus-visible{outline:3px solid #2BB3EF;outline-offset:1px}
@media (prefers-color-scheme: dark){.tutor-surface{background:#1c2233;color:#e8ecf6;border-color:#c9d2e3}.tutor-head{background:#28304a}.tutor-message{background:#141a2a;border-color:#3a4566}
  .tutor-head button{background:#141a2a;border-color:#c9d2e3}.tutor-source{color:#aeb9d4}}
`;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}

/**
 * Mounts the surface, hidden until its first message. `anchor`: the simulation frame's box now (viewport px); the
 * surface sits inside its upper left corner and is kept on the screen.
 */
export function mountTutorSurface(o: { readonly anchor: () => { readonly x: number; readonly y: number; readonly width: number; readonly height: number }; readonly host?: HTMLElement }): TutorSurface {
  const host = o.host ?? document.body;
  if (!document.getElementById(STYLE_ID)) {
    const style = el("style", { id: STYLE_ID });
    style.textContent = CSS;
    document.head.append(style);
  }
  const root = el("section", { class: "tutor-surface", role: "complementary", "aria-labelledby": "tutor-title", "data-testid": "tutor-surface" });
  root.hidden = true;
  const head = el("div", { class: "tutor-head" });
  const title = el("h2", { class: "tutor-title", id: "tutor-title", "data-testid": "tutor-title" }, TUTOR_HEADING);
  const fold = el("button", { type: "button", "data-testid": "tutor-fold", "aria-expanded": "true", "aria-controls": "tutor-body", "aria-label": "Fold the tutor window" }, "–");
  const close = el("button", { type: "button", "data-testid": "tutor-close", "aria-label": "Close the tutor window" }, "×");
  const body = el("div", { class: "tutor-body", id: "tutor-body", "data-testid": "tutor-body", role: "log", "aria-live": "polite" });
  head.append(title, fold, close);
  root.append(head, body);
  host.append(root);
  let folded = false;
  let closed = false;
  let count = 0;

  const place = (): void => {
    const a = o.anchor();
    const vw = typeof window === "undefined" ? 1280 : window.innerWidth;
    const x = Math.max(8, Math.min(a.x + 8, vw - TUTOR_WIDTH - 8));
    root.style.left = `${x}px`;
    root.style.top = `${Math.max(8, a.y + 8)}px`;
  };
  const setFolded = (v: boolean): void => {
    folded = v;
    if (v) root.setAttribute("data-folded", "");
    else root.removeAttribute("data-folded");
    fold.setAttribute("aria-expanded", String(!v));
    fold.setAttribute("aria-label", v ? "Unfold the tutor window" : "Fold the tutor window");
    fold.textContent = v ? "+" : "–";
  };
  fold.addEventListener("click", () => setFolded(!folded));
  close.addEventListener("click", () => {
    closed = true;
    root.hidden = true;
  });
  const onResize = (): void => place();
  window.addEventListener("resize", onResize);

  return {
    show(message) {
      const text = String(message.text ?? "").slice(0, TUTOR_TEXT_MAX_CHARS).trim();
      if (text === "") return;
      const item = el("article", { class: "tutor-message", "data-testid": "tutor-message", "data-source": message.source });
      item.append(el("span", { class: "tutor-source", "data-testid": "tutor-source" }, TUTOR_SOURCE_WORDS[message.source]));
      // TEXT, never markup: whatever a provider sent is shown as the characters it is.
      item.append(el("p", { class: "tutor-text", "data-testid": "tutor-text" }, text));
      const picture = message.picture ? pictureById(message.picture) : null;
      if (picture) item.append(el("img", { class: "tutor-picture", "data-testid": "tutor-picture", src: pictureUrl(picture), alt: picture.alt }));
      body.append(item);
      count++;
      while (body.children.length > TUTOR_MAX_MESSAGES) body.firstElementChild!.remove();
      closed = false;
      root.hidden = false;
      place();
      body.scrollTop = body.scrollHeight;
    },
    status() {
      const b = root.hidden ? null : root.getBoundingClientRect();
      return { messages: count, folded, closed, box: b ? { x: b.x, y: b.y, width: b.width, height: b.height } : null };
    },
    dispose() {
      window.removeEventListener("resize", onResize);
      root.remove();
      document.getElementById(STYLE_ID)?.remove();
    },
  };
}
