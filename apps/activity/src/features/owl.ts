// The owl on the surface (docs/completion/034-OWL.md): the family member that asks. Loaded on demand, only when the
// URL carries `owl=1` (features/owl-switch.ts; main.ts); without the switch none of this exists.
//
// The owner, 2026-12-17, verbatim: "One thing we want to add is the ability to pose questions to the student. We'd like
// to add a new family member for this -- an owl that can flap down from the sky and "perch" on an invisible branch
// while holding a question and open response field."
//
// WHAT IT DOES
//  1. `owlAsk { presenter: "sibling", text }` (any source that may edit: scripts and rules; a model may not by
//     default) reaches `ask` once its `action-dispatched` entry is written. The owl flies down on a slant from the top
//     of the screen (its `enter-swoop` loop along a path, then `perch-land`: FamilyCharacter.enter) and perches at the
//     perch point, in the air: no branch is drawn. Already perched, it stays where it is.
//  2. The question card then unrolls under its talons, hung from them by two cords: the question, an open response
//     field, and Send. The owl tips its head (`ask-tilt`). The card is ours (DOM), under the stage's canvas, so the owl
//     is drawn over its top edge; the canvas takes no pointer events, so the field is typed in as any other.
//     The simulation stays live and reachable everywhere the card is not (as the family's FR-9a).
//  3. Send (or Ctrl/Cmd+Enter) with words in the field appends ONE `owl-response` entry (contracts evidence.ts): the
//     student's words as sent, naming the `owlAsk`'s seq and repeating its question. The card closes, the owl nods
//     (`hoot-nod`) and flies off by itself (`take-off`, then `enter-swoop` along a path off the top), unless another
//     question has arrived meanwhile. Listeners (`onResponse`) and the window event `owl:answered` hear each response;
//     the page predicate `owl.answered` is fed from `onResponse` (features/script.ts).
//  4. A new `owlAsk` replaces the question held (the earlier one simply has no response in the record). `owlLeave`
//     withdraws the question and sends the owl off. Nothing is recorded by this module but the response.
//  5. RELOAD: the page's last `owlAsk` that has no response and was not withdrawn (evidence/owl.ts `owlOpenQuestion`)
//     is brought back at load: the owl placed on its perch at once, the card reopened, empty. Nothing is written.
//  6. Reduced motion: the owl is placed and removed at once, the card appears without the unroll, no clip but the idle.
//
// WORDS: the question is the caller's (as `say`'s text is). The card's only other word is its button, the approved
// "Send" of the Change my mind panel (row W-CM-send), reused. The field is named by the question itself
// (aria-labelledby), so the card adds no words of its own.
//
// Debug: `window.__hazbot.owl` — `ask(text)` and `leave()` dispatch through the page's single gate as source script
// (so they are recorded like any action); `respond(text)` is Send's own path; `status()` is plain data.
import { FamilyCharacter, type FamilyAssetUrls } from "@hazbot/stage";
import { CHANGE_MY_MIND_WORDS, OWL_RESPONSE_MAX_CHARS, type ActionRequest } from "@hazbot/contracts";
import type { OwlHandle, OwlPicture, SignOrigin } from "../actions/dispatcher";
import type { EvidenceRecord } from "../evidence/record";
import { owlOpenQuestion } from "../evidence/owl";
import { pictureById, pictureUrl } from "../pictures/allowlist";
import { buildOwlPicture } from "./owl-picture";
import type { FeatureContext } from "../main";
import type { Hazbot } from "./hazbot";
import { OWL_CARD_MAX_HEIGHT, OWL_CORD_PX, owlPerchOf, owlPlace, type OwlOps, type OwlPlace } from "./owl-switch";
import skeleton from "../../../../assets/family/skeleton.json?url";
import owlManifest from "../../../../assets/family/owl/manifest.json?url";
import owlGlb from "../../../../assets/family/owl/owl.glb?url";
import owlClips from "../../../../assets/family/owl/clips.json?url";

const ASSETS: FamilyAssetUrls = { manifest: owlManifest, glb: owlGlb, clips: owlClips, skeleton };

export type OwlPhase = "away" | "arriving" | "perched" | "leaving";

export interface OwlResponse {
  readonly askedSeq: number;
  readonly question: string;
  readonly text: string;
  // The `owl-response` entry's seq.
  readonly seq: number;
}

export interface OwlStatus {
  readonly phase: OwlPhase;
  // The question held now (its card is showing), or null.
  readonly question: string | null;
  // Plan 033, unit O2: the allowlist ID of the picture on the card, or null.
  readonly picture: string | null;
  readonly askedSeq: number | null;
  // The talons' place and the card's box on screen (viewport px); the card's box is null while no card shows.
  readonly perch: { readonly x: number; readonly y: number };
  readonly card: { readonly x: number; readonly y: number; readonly width: number; readonly height: number } | null;
  readonly responses: number;
}

export interface Owl extends OwlOps {
  readonly character: FamilyCharacter;
  status(): OwlStatus;
  /** Send's own path: what is in the field becomes `text`, then it is sent. False when nothing was sent. */
  respond(text: string): boolean;
  /** Called with every response, after its entry is written. Returns the unsubscribe. */
  onResponse(listener: (response: OwlResponse) => void): () => void;
}

// The page's single gate, for the debug handle (main.ts passes `actions.dispatcher.dispatch`).
export type OwlGate = (request: ActionRequest) => { readonly accepted: Promise<unknown>; readonly completed: Promise<unknown> };

// ---- Pure ---------------------------------------------------------------------------------------------------------------

// The words to record for what is in the field: trimmed; null when there is nothing to send or it is too long.
export function owlResponseText(raw: string): string | null {
  const t = raw.trim();
  return t === "" || t.length > OWL_RESPONSE_MAX_CHARS ? null : t;
}

// The card's one word that is not the question: the approved "Send" (W-CM-send).
export function owlSendWord(): string {
  const row = CHANGE_MY_MIND_WORDS.find((r) => r.id === "W-CM-send");
  if (!row || row.status !== "approved" || row.text === null) throw new Error("owl: the approved Send word (W-CM-send) is missing");
  return row.text;
}

// ---- DOM ----------------------------------------------------------------------------------------------------------------

// Plan 033, unit O2: how tall the picture is on the card (the card's own height limit is unchanged).
export const OWL_PICTURE_PX = 64;

const STYLE_ID = "hazbot-owl-style";
// Under the stage's canvas (z-index 20, features/hazbot.ts), so the owl is drawn over the card's top edge.
export const OWL_CSS = `
.owl-card{position:fixed;z-index:19;box-sizing:border-box;padding:10px 12px 10px;border-radius:12px;border:2.5px solid #070D28;
  background:#FFF8EA;color:#1d1a2b;font:15px/1.4 system-ui,sans-serif;box-shadow:0 3px 0 rgba(7,13,40,.22),0 8px 18px rgba(7,13,40,.18);
  max-height:${OWL_CARD_MAX_HEIGHT}px;display:flex;flex-direction:column;gap:8px;transform-origin:50% 0}
.owl-card[hidden]{display:none}
.owl-cords{position:absolute;left:50%;bottom:100%;width:96px;height:${OWL_CORD_PX}px;margin-left:-48px;overflow:visible;pointer-events:none}
.owl-cords line{stroke:#070D28;stroke-width:2.5;stroke-linecap:round}
.owl-picture{flex:0 0 auto;display:block;padding:0;margin:0;border:2px solid #070D28;border-radius:8px;background:#fff;overflow:hidden;cursor:zoom-in;height:${OWL_PICTURE_PX}px}
.owl-picture img{display:block;width:100%;height:100%;object-fit:cover}
.owl-card[data-picture] .owl-response{min-height:40px;flex:1 1 40px}
.owl-card[data-picture] .owl-question{flex:0 0 auto;max-height:64px}
.owl-picture-large{position:fixed;inset:0;z-index:2147483001;display:flex;align-items:center;justify-content:center;background:rgba(7,13,40,.72);cursor:zoom-out;border:0;padding:24px;margin:0}
.owl-picture-large img{max-width:100%;max-height:100%;border-radius:10px;border:3px solid #FFF8EA;background:#fff}
.owl-question{margin:0;font-weight:650;overflow-wrap:anywhere;overflow:auto;flex:0 1 auto}
.owl-response{width:100%;box-sizing:border-box;min-height:62px;max-height:110px;resize:none;padding:6px 8px;border-radius:8px;
  border:2px solid #B0703A;background:#fff;color:inherit;font:inherit;flex:1 1 auto}
.owl-actions{display:flex;justify-content:flex-end;gap:8px}
.owl-not-now{font:inherit;padding:4px 12px;border-radius:999px;border:2px solid transparent;background:transparent;color:inherit;text-decoration:underline;cursor:pointer}
.owl-send{font:inherit;font-weight:650;padding:4px 16px;border-radius:999px;border:2.5px solid #070D28;background:#F5B41B;color:#070D28;cursor:pointer}
.owl-send:disabled{background:#ece3d2;color:#7b7466;border-color:#a59d8e;cursor:default}
.owl-card :focus-visible{outline:3px solid #2BB3EF;outline-offset:1px}
@keyframes owl-unroll{from{transform:scaleY(.05);opacity:0}to{transform:scaleY(1);opacity:1}}
.owl-card[data-unroll]{animation:owl-unroll .22s cubic-bezier(.2,.9,.3,1.2)}
@media (prefers-reduced-motion: reduce){.owl-card[data-unroll]{animation:none}}
@media (prefers-color-scheme: dark){.owl-card{background:#2b2620;color:#f3ede2}.owl-response{background:#1f1b17;border-color:#c98a52}
  .owl-cords line{stroke:#e9dcc6}.owl-card{border-color:#e9dcc6}}
`;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}

interface Card {
  readonly root: HTMLElement;
  readonly field: HTMLTextAreaElement;
  readonly send: HTMLButtonElement;
}

// Plan 033, unit Q1: the card's second word, "Not now": the student puts the question away without answering, and
// nothing is asked of them to go on (Plan 033 A3: "Never require a response to continue"). A DRAFT word: it has no
// wording row and no review yet (docs/completion/033-Q1.md).
export const OWL_NOT_NOW_WORD = "Not now";

function buildCard(question: string, onSend: () => void, picture: OwlPicture | null = null, onNotNow: (() => void) | null = null): Card {
  const root = el("section", { class: "owl-card", role: "group", "aria-labelledby": "owl-question", "data-testid": "owl-card", "data-unroll": "" });
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "owl-cords");
  svg.setAttribute("viewBox", `0 0 96 ${OWL_CORD_PX}`);
  svg.setAttribute("aria-hidden", "true");
  for (const [x1, x2] of [[42, 6], [54, 90]] as const) {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", String(x1));
    line.setAttribute("y1", "0");
    line.setAttribute("x2", String(x2));
    line.setAttribute("y2", String(OWL_CORD_PX));
    svg.append(line);
  }
  const q = el("p", { class: "owl-question", id: "owl-question", "data-testid": "owl-question", "aria-live": "polite" }, question);
  const field = el("textarea", { class: "owl-response", "data-testid": "owl-response", "aria-labelledby": "owl-question", maxlength: String(OWL_RESPONSE_MAX_CHARS), rows: "3" });
  const actions = el("div", { class: "owl-actions" });
  const send = el("button", { class: "owl-send", type: "button", "data-testid": "owl-send" }, owlSendWord());
  send.disabled = true;
  field.addEventListener("input", () => {
    send.disabled = owlResponseText(field.value) === null;
  });
  field.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      onSend();
    }
  });
  send.addEventListener("click", onSend);
  if (onNotNow) {
    const notNow = el("button", { class: "owl-not-now", type: "button", "data-testid": "owl-not-now" }, OWL_NOT_NOW_WORD);
    notNow.addEventListener("click", onNotNow);
    actions.append(notNow);
  }
  actions.append(send);
  if (picture) {
    root.setAttribute("data-picture", picture.id);
    root.append(svg, buildOwlPicture(picture), q, field, actions);
  } else root.append(svg, q, field, actions);
  return { root, field, send };
}

// ---- Mount --------------------------------------------------------------------------------------------------------------

export async function mountOwl(ctx: FeatureContext, hazbotReady: Promise<Hazbot>, record: Pick<EvidenceRecord, "append" | "entries">, page: string, gate?: OwlGate): Promise<Owl> {
  const hazbot = await hazbotReady;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const c = await FamilyCharacter.load(hazbot.stage, { urls: ASSETS, home: { x: -1000, y: -1000 } });
  c.sizeLike(hazbot.character);
  c.setReducedMotion(reduced);
  c.setBase("eager-idle", 0);
  void c.leave({ instant: true });
  if (!document.getElementById(STYLE_ID)) {
    const style = el("style", { id: STYLE_ID });
    style.textContent = OWL_CSS;
    document.head.append(style);
  }

  const perch = owlPerchOf(ctx.sim.layout);
  const place = (): OwlPlace => owlPlace(ctx.surface.rectOf("sim"), { width: window.innerWidth, height: window.innerHeight }, perch, c.pixelHeight);

  let phase: OwlPhase = "away";
  // Bumped by every ask and every leave: a continuation that finds it changed has been overtaken.
  let token = 0;
  let arrival: Promise<boolean> | null = null;
  let departure: Promise<void> | null = null;
  let held: { readonly question: string; readonly picture: OwlPicture | null; readonly origin: SignOrigin; readonly card: Card } | null = null;
  let responses = 0;
  const listeners = new Set<(r: OwlResponse) => void>();

  const layoutCard = (): void => {
    if (!held) return;
    const p = place();
    held.card.root.style.left = `${p.card.x}px`;
    held.card.root.style.top = `${p.card.y}px`;
    held.card.root.style.width = `${p.width}px`;
  };
  const closeCard = (): void => {
    held?.card.root.remove();
    document.querySelector(".owl-picture-large")?.remove();
    held = null;
  };
  const openCard = (question: string, origin: SignOrigin, picture: OwlPicture | null = null): void => {
    closeCard();
    const card = buildCard(question, () => void send(), picture, () => void notNow());
    held = { question, picture, origin, card };
    layoutCard();
    document.body.append(card.root);
  };

  // Fly down to the perch (or wait for the flight under way). True once perched.
  const arrive = (): Promise<boolean> => {
    if (phase === "perched") return Promise.resolve(true);
    if (phase === "arriving" && arrival) return arrival;
    phase = "arriving";
    const p = place();
    const landing = c.enter(p.perch.x, p.perch.y, { from: p.from }).then((landed) => {
      if (arrival !== landing) return false;
      arrival = null;
      // A leave asked for meanwhile has taken the phase ("leaving") and waits for this landing: it keeps it.
      if (phase === "arriving") phase = landed ? "perched" : "away";
      return landed;
    });
    arrival = landing;
    return landing;
  };

  const depart = (): Promise<void> => {
    if (phase === "away") return Promise.resolve();
    if (phase === "leaving" && departure) return departure;
    const landed = phase === "arriving" && arrival ? arrival : Promise.resolve(true);
    phase = "leaving";
    const going = (async () => {
      await landed;
      if (!reduced) {
        await c.play("take-off", { fade: 0.1 });
        const p = place();
        await c.enter(p.exit.x, p.exit.y, { clip: "enter-swoop", from: c.footPoint(), then: null });
      }
      await c.leave({ instant: true });
      departure = null;
      phase = "away";
    })();
    departure = going;
    return going;
  };

  const ask = (text: string, origin: SignOrigin, picture?: OwlPicture): OwlHandle => {
    const mine = ++token;
    closeCard();
    let cancelled = false;
    const done = (async () => {
      if (phase === "leaving" && departure) await departure;
      if (mine !== token || cancelled) return false;
      const perched = await arrive();
      if (!perched || mine !== token || cancelled) return false;
      openCard(text, origin, picture ?? null);
      if (!reduced) void c.play("ask-tilt");
      return true;
    })();
    return {
      done,
      cancel() {
        cancelled = true;
        if (held?.origin === origin) closeCard();
      },
    };
  };

  const leave = (): Promise<void> => {
    ++token;
    closeCard();
    return depart();
  };

  // Unit Q1: "Not now". The question is put away and the owl leaves. The page hears it first (the window event
  // `owl:dismissed`, with the question's seq), then the owl is sent off through the page's gate as `owlLeave`, so the
  // record shows the card was put away and a reload does not bring the question back. Nothing else is written: the
  // record has no entry that says WHO put it away; the guidance journal does (a closure, `declined`).
  async function notNow(): Promise<void> {
    const h = held;
    if (!h) return;
    window.dispatchEvent(new CustomEvent("owl:dismissed", { detail: { askedSeq: h.origin.seq } }));
    if (gate) await gate({ source: "rules", action: { type: "owlLeave" } }).completed;
    else await leave();
  }

  async function send(): Promise<boolean> {
    const h = held;
    if (!h) return false;
    const text = owlResponseText(h.card.field.value);
    if (text === null) return false;
    const askedSeq = h.origin.seq;
    if (askedSeq === null) {
      console.warn("owl: the question held was put up by no recorded action, so its response cannot be recorded");
      return false;
    }
    const entry = record.append({ kind: "owl-response", actor: "student", askedSeq, question: h.question, text });
    responses++;
    const mine = ++token;
    closeCard();
    const response: OwlResponse = { askedSeq, question: h.question, text, seq: entry.seq };
    for (const listener of [...listeners]) {
      try {
        listener(response);
      } catch (e) {
        console.warn("an owl response listener failed:", e);
      }
    }
    window.dispatchEvent(new CustomEvent("owl:answered", { detail: response }));
    // Thanks, then off, unless a listener has already asked the next question (or sent the owl away).
    if (!reduced && mine === token) await c.play("hoot-nod");
    if (mine === token) void leave();
    return true;
  }

  window.addEventListener("resize", () => {
    layoutCard();
    if (phase === "perched") {
      const p = place();
      c.setPosition(p.perch.x, p.perch.y);
    }
  });

  // RELOAD: the question still open on this page comes back, the owl placed at once. Nothing is written.
  const open = owlOpenQuestion(record.entries(), page);
  if (open !== null) {
    const p = place();
    await c.enter(p.perch.x, p.perch.y, { clip: "" });
    phase = "perched";
    // Plan 033, unit O2: the picture comes back with it (an ID the allowlist no longer holds: the question alone).
    const entry = open.picture === null ? null : pictureById(open.picture);
    openCard(open.question, { seq: open.askedSeq }, entry ? { id: entry.id, src: pictureUrl(entry), alt: entry.alt } : null);
    held!.card.root.removeAttribute("data-unroll");
  }

  const status = (): OwlStatus => {
    const p = place();
    const box = held?.card.root.getBoundingClientRect();
    return {
      phase,
      question: held?.question ?? null,
      picture: held?.picture?.id ?? null,
      askedSeq: held?.origin.seq ?? null,
      perch: phase === "away" ? p.perch : c.footPoint(),
      card: box ? { x: box.x, y: box.y, width: box.width, height: box.height } : null,
      responses,
    };
  };

  const owl: Owl = {
    character: c,
    ask,
    leave,
    status,
    respond(text) {
      if (!held || owlResponseText(text) === null) return false;
      held.card.field.value = text;
      held.card.send.disabled = false;
      void send();
      return true;
    },
    onResponse(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };

  const cannot = { ok: false, reason: "this owl has no gate to dispatch through" };
  ctx.debug.owl = {
    status: () => JSON.parse(JSON.stringify(status())) as OwlStatus,
    // Through the page's gate, as source script: recorded like any action. Resolves with the dispatch outcome.
    ask: (text: string) => (gate ? gate({ source: "script", action: { type: "owlAsk", presenter: "sibling", text } }).completed : Promise.resolve(cannot)),
    // Plan 033, unit O2: the same with a picture of the allowlist.
    askPicture: (text: string, picture: string) => (gate ? gate({ source: "script", action: { type: "owlAskPicture", presenter: "sibling", text, picture } }).completed : Promise.resolve(cannot)),
    leave: () => (gate ? gate({ source: "script", action: { type: "owlLeave" } }).completed : Promise.resolve(cannot)),
    respond: (text: string) => owl.respond(text),
    notNow: () => notNow(),
  };
  return owl;
}
