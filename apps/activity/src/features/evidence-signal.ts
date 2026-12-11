// The evidence signal (the owner, 2026-12-10: "make it clearer during our demos that evidence toward these is being
// generated live ... a subtle-but-just-noticeable animation"). On every simulation's page:
//  - the page's lower-right corner looks slightly turned up, showing the reporting pages' background colour under it.
//    Hovering turns it a little more and shows the link pointer; pressing it opens the summary page
//    (summary.html?sim=<key>) in a new tab;
//  - when the record gains a piece of evidence, a small blue-purple page-shaped card appears in the lower-right, just
//    above the corner, lifts (about 0.2 s), drops into the corner, glows briefly as it enters,
//    and fades with an accelerating ease while the corner lifts to take it. About 1.15 s in all.
//
// What counts as evidence is decided in the reporting layer, which no page module imports
// (sims/reporting-boundary.test.ts). This file starts that layer's worker (reporting/live/worker.ts) as a separate
// script, posts it the record, and gets back two counts. It learns nothing else: no item, no indicator, no level.
// Evidence already in the record when the page opens is not announced.
//
// The switch: `signal=1` on, `signal=0` off; with neither, it follows the defaults profile (defaults.ts): on in the dev
// server and a build, OFF under the Playwright configuration, so no existing spec sees the corner, the card or the
// worker. Rejected: always on (the e2e suite takes hours and could not be re-run for this change).
//
// The card and the corner carry no words and are hidden from assistive technology, except the link's label. With
// "reduce motion" set, no card flies: the corner lifts and settles.
import { createBrowserStore, evidencePrefix } from "../evidence/store";
import { currentUser, userRecordStorage } from "../users/seam";
// Plan 029, unit DU4: the corner's address for the current user.
import { userPageHref } from "../users/links";

export const SIGNAL_PARAM = "signal";
export function signalOn(search: string, defaultsOn: boolean): boolean {
  const v = new URLSearchParams(search).get(SIGNAL_PARAM);
  return v === "1" ? true : v === "0" ? false : defaultsOn;
}

// The flight, in milliseconds. LIFT_MS is the lift; the corner starts to rise SWALLOW_AT of the way through.
export const FLIGHT_MS = 1150;
export const LIFT_MS = 200;
const SWALLOW_AT = 0.72;
const POLL_MS = 600;
// Where the card appears (the CSS below says the same): the lower-right, just above the corner. The owner,
// 2026-12-10, after seeing the first version throw the card across the page from the lower-left: "Cards should
// appear in the lower right, just above the corner, then lift-drop into the lower-right corner, not fly across the
// page."
const CARD_RIGHT = 14;
const CARD_BOTTOM = 58;
const SETTLE_MS = 350;

const CSS = String.raw`
.evidence-corner { position: fixed; right: 0; bottom: 0; z-index: 2147483000; display: block; width: var(--ec, 20px); height: var(--ec, 20px);
  cursor: pointer; transition: width .22s cubic-bezier(.3,1.4,.5,1), height .22s cubic-bezier(.3,1.4,.5,1); outline: none; --ec-reveal: #f3f5f7; --ec-flap: #f8f5ef; }
@media (prefers-color-scheme: dark) { .evidence-corner { --ec-reveal: #10161b; } }
.evidence-corner:hover, .evidence-corner:focus-visible { --ec: 32px; }
.evidence-corner.swallow { --ec: 40px; }
.evidence-corner .reveal { position: absolute; inset: 0; background: var(--ec-reveal); clip-path: polygon(100% 0, 100% 100%, 0 100%); }
.evidence-corner .lift { position: absolute; inset: 0; filter: drop-shadow(-1px -1px 2px rgba(40, 32, 20, .28)); }
.evidence-corner .flap { position: absolute; inset: 0; clip-path: polygon(0 0, 100% 0, 0 100%);
  background: linear-gradient(135deg, var(--ec-flap) 0%, var(--ec-flap) 30%, #dcd6cb 50%); }
.evidence-corner:focus-visible .lift { filter: drop-shadow(0 0 3px #1b4791); }
.evidence-card-x, .evidence-card-y { position: fixed; right: 14px; bottom: 58px; width: 40px; height: 52px; pointer-events: none; z-index: 2147483001; }
.evidence-card-y { position: absolute; left: 0; bottom: 0; filter: drop-shadow(0 2px 3px rgba(40, 30, 90, .35)); }
.evidence-card { position: absolute; inset: 0; opacity: 0; border-radius: 5px; background: linear-gradient(150deg, #5672f2 0%, #7a5ff3 55%, #9357ee 100%);
  clip-path: polygon(0 0, 70% 0, 100% 23%, 100% 100%, 0 100%); }
.evidence-card::before { content: ""; position: absolute; right: 0; top: 0; width: 30%; height: 23%; background: rgba(255, 255, 255, .55); clip-path: polygon(0 0, 0 100%, 100% 100%); }
.evidence-card::after { content: ""; position: absolute; left: 18%; right: 22%; top: 42%; height: 3px; border-radius: 2px; background: rgba(255, 255, 255, .7);
  box-shadow: 0 9px 0 rgba(255, 255, 255, .55), 0 18px 0 rgba(255, 255, 255, .4); }
`;

export interface EvidenceSignal {
  // Play the card once (also what a new piece of evidence does). Returns false when one is already queued.
  fire(): boolean;
  state(): { fired: number; total: number; flying: boolean };
  dispose(): void;
}

// The record in this browser's storage, as a cheap fingerprint: how many entries and the last key.
function signatureOf(storage: Storage, prefix: string): string {
  let n = 0;
  let last = "";
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k === null || !k.startsWith(prefix)) continue;
    n++;
    if (k > last) last = k;
  }
  return `${n}|${last}`;
}

export function mountEvidenceSignal(sim: string, doc: Document = document): EvidenceSignal {
  const win = doc.defaultView!;
  const style = doc.createElement("style");
  style.textContent = CSS;
  doc.head.append(style);

  const corner = doc.createElement("a");
  corner.className = "evidence-corner";
  // Plan 029, unit DU4 (DU-D13; SB-I's finding F3): with demo users on, the summary of the CURRENT user
  // (`summary.html?sim=<key>&user=<id>`, users/links.ts). Without a user, the same address as before.
  const user = currentUser();
  corner.href = user ? userPageHref("summary", sim, user.id, win.location.search) : `./summary.html?sim=${encodeURIComponent(sim)}`;
  corner.target = "_blank";
  corner.rel = "noopener";
  corner.setAttribute("aria-label", "Open the learning summary in a new tab");
  corner.dataset.testid = "evidence-corner";
  const reveal = doc.createElement("span");
  reveal.className = "reveal";
  const lift = doc.createElement("span");
  lift.className = "lift";
  const flap = doc.createElement("span");
  flap.className = "flap";
  lift.append(flap);
  corner.append(reveal, lift);
  doc.body.append(corner);

  let fired = 0;
  let total = 0;
  let flying = false;
  let queued = false;
  const timers = new Set<number>();
  const later = (fn: () => void, ms: number): void => {
    const t = win.setTimeout(() => {
      timers.delete(t);
      fn();
    }, ms);
    timers.add(t);
  };
  const swallow = (ms: number): void => {
    corner.classList.add("swallow");
    later(() => corner.classList.remove("swallow"), ms);
  };
  const done = (): void => {
    flying = false;
    if (queued) {
      queued = false;
      play();
    }
  };

  function play(): boolean {
    if (flying) {
      if (queued) return false;
      queued = true;
      return true;
    }
    flying = true;
    fired++;
    corner.dataset.fired = String(fired);
    const still = win.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
    const x = doc.createElement("div");
    if (still || typeof x.animate !== "function") {
      swallow(600);
      later(done, 700);
      return true;
    }
    x.className = "evidence-card-x";
    x.setAttribute("aria-hidden", "true");
    x.dataset.testid = "evidence-card";
    const y = doc.createElement("div");
    y.className = "evidence-card-y";
    const card = doc.createElement("div");
    card.className = "evidence-card";
    y.append(card);
    x.append(y);
    doc.body.append(x);

    // From the card's place (CARD_RIGHT, CARD_BOTTOM, 40 x 52) straight down and a little right, so that its centre
    // ends just inside the corner.
    const dx = CARD_RIGHT + 20 - 12;
    const dy = CARD_BOTTOM + 26 - 10;
    const lifted = LIFT_MS / FLIGHT_MS;
    const hang = lifted + 0.12;
    const timing = { duration: FLIGHT_MS, fill: "forwards" as const };
    // Sideways: only the small drift into the corner, during the fall.
    x.animate(
      [
        { transform: "translateX(0)", offset: 0 },
        { transform: "translateX(0)", offset: hang, easing: "cubic-bezier(.45, 0, .85, .7)" },
        { transform: `translateX(${dx}px)`, offset: 1 },
      ],
      timing,
    );
    // Up and down: the lift, a moment at the top, then the fall, quickening as a dropped thing does.
    y.animate(
      [
        { transform: "translateY(8px)", offset: 0, easing: "cubic-bezier(.2, .8, .3, 1)" },
        { transform: "translateY(-18px)", offset: lifted, easing: "ease-in-out" },
        { transform: "translateY(-20px)", offset: hang, easing: "cubic-bezier(.4, 0, .75, .55)" },
        { transform: `translateY(${dy}px)`, offset: 1 },
      ],
      timing,
    );
    // The glow as it enters the corner.
    y.animate(
      [
        { filter: "drop-shadow(0 2px 3px rgba(40, 30, 90, .35))", offset: 0 },
        { filter: "drop-shadow(0 6px 7px rgba(40, 30, 90, .3))", offset: lifted },
        { filter: "drop-shadow(0 3px 4px rgba(40, 30, 90, .3))", offset: 0.74 },
        { filter: "drop-shadow(0 0 12px rgba(150, 130, 255, 1)) brightness(1.25)", offset: 0.86 },
        { filter: "drop-shadow(0 0 4px rgba(150, 130, 255, .6)) brightness(1.05)", offset: 1 },
      ],
      timing,
    );
    // The card itself: it appears, tips as it flies, then shrinks and fades, faster and faster.
    const flight = card.animate(
      [
        { opacity: 0, transform: "scale(.6) rotate(-4deg)", offset: 0, easing: "ease-out" },
        { opacity: 1, transform: "scale(1) rotate(-3deg)", offset: 0.09 },
        { opacity: 1, transform: "scale(1.04) rotate(2deg)", offset: lifted },
        { opacity: 1, transform: "scale(.9) rotate(14deg)", offset: 0.8, easing: "cubic-bezier(.5, 0, 1, .6)" },
        { opacity: 0, transform: "scale(.2) rotate(30deg)", offset: 1 },
      ],
      timing,
    );
    later(() => swallow(FLIGHT_MS * (1 - SWALLOW_AT) + 160), FLIGHT_MS * SWALLOW_AT);
    const end = (): void => {
      x.remove();
      done();
    };
    flight.onfinish = end;
    flight.oncancel = end;
    return true;
  }

  // The record, posted to the reporting layer's worker when it changes; the worker answers with counts only.
  let worker: Worker | null = null;
  let poll = 0;
  try {
    // Plan 029, unit DU1 (users/seam.ts; added by plan 025 unit SB-I): with demo users on (users=1 or user=<id>), the
    // current user's record storage, as reporting/summary/main.ts reads it. Without a user, win.localStorage as before.
    const storage = (currentUser() ? userRecordStorage() : null) ?? win.localStorage;
    const prefix = evidencePrefix(sim);
    worker = new Worker(new URL("../reporting/live/worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<{ fresh: number; total: number }>) => {
      total = e.data.total;
      corner.dataset.total = String(total);
      if (e.data.fresh > 0) play();
    };
    let signature: string | null = null;
    let pending = 0;
    let waiting = false;
    let stale = false;
    const send = (): void => {
      pending = 0;
      // One reading at a time: a record that changed while the worker was reading is read again when it answers.
      if (waiting) {
        stale = true;
        return;
      }
      waiting = true;
      worker?.postMessage({ sim, entries: [...createBrowserStore(storage, prefix, sim).load()] });
    };
    worker.addEventListener("message", () => {
      waiting = false;
      if (!stale) return;
      stale = false;
      send();
    });
    const check = (): void => {
      const s = signatureOf(storage, prefix);
      if (s === signature) return;
      const first = signature === null;
      signature = s;
      if (first) return send();
      // The record often gains several entries at once: read it a moment after the first of them. The wait is not
      // restarted by later entries, so a record that keeps growing (a model running) is still read.
      if (pending === 0) pending = win.setTimeout(send, SETTLE_MS);
    };
    poll = win.setInterval(check, POLL_MS);
    check();
  } catch {
    // No worker or no storage (a test page, a locked-down browser): the corner still opens the summary.
    worker = null;
  }

  return {
    fire: play,
    state: () => ({ fired, total, flying }),
    dispose() {
      win.clearInterval(poll);
      for (const t of timers) win.clearTimeout(t);
      worker?.terminate();
      corner.remove();
      style.remove();
      for (const el of doc.querySelectorAll(".evidence-card-x")) el.remove();
    },
  };
}
