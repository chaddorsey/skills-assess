// Hazbot's speech bubble (new in Unit 4; Dot was wordless).
//
// - A DOM bubble anchored above the character's head point, repositioned
//   every stage frame. It may receive pointer events; the canvas never does.
// - Renders ONLY lines whose presenter is 'hazbot' (R25). A line presented by
//   'activity' is ignored here — the surface's prompt area shows those.
// - A polite live region (role="log", aria-live="polite") carries every line
//   Hazbot says and every `announce()`d text equivalent of a nonverbal action
//   (plan "Interaction defaults": "Assistive text").
// - The last three lines are kept and can be shown again (`showRecent()`),
//   plan "Interaction defaults": "Missed speech".
// - Timing runs on stage time (`update(dt)`), not the wall clock.
import type { Presenter } from "@hazbot/contracts";
import type { ScreenPoint, Updatable } from "./stage";

export const RECENT_LIMIT = 3;

export interface SpeechLine {
  readonly presenter: Presenter;
  readonly text: string;
}

export interface SpeechOptions {
  // Where the bubble points: usually `() => character.headPoint()`.
  anchor: () => ScreenPoint | null;
  // Pixels between the anchor and the bubble's tail tip (default 56).
  offsetY?: number;
  parent?: HTMLElement;
  zIndex?: number;
  // Called when a hazbot line is shown, e.g. `() => character.play('speak')`.
  onSpeak?: (text: string) => void;
}

const VISUALLY_HIDDEN =
  "position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0;";

export class SpeechBubble implements Updatable {
  readonly element: HTMLDivElement;
  readonly liveRegion: HTMLDivElement;
  private readonly textEl: HTMLDivElement;
  private readonly anchor: () => ScreenPoint | null;
  private readonly offsetY: number;
  private readonly onSpeak: ((text: string) => void) | undefined;
  private readonly lines: string[] = [];
  private remaining = 0; // seconds of stage time left on screen; Infinity = until hidden

  constructor({ anchor, offsetY = 56, parent = document.body, zIndex = 1001, onSpeak }: SpeechOptions) {
    this.anchor = anchor;
    this.offsetY = offsetY;
    this.onSpeak = onSpeak;
    const doc = parent.ownerDocument;

    this.element = doc.createElement("div");
    this.element.className = "hazbot-speech";
    this.element.setAttribute("data-testid", "hazbot-speech");
    // The live region is what assistive technology reads; the visual bubble
    // would otherwise be read twice.
    this.element.setAttribute("aria-hidden", "true");
    Object.assign(this.element.style, {
      position: "fixed",
      left: "0",
      top: "0",
      display: "none",
      maxWidth: "280px",
      padding: "10px 14px",
      background: "#ffffff",
      color: "#1d2433",
      font: "15px/1.35 system-ui, sans-serif",
      borderRadius: "14px",
      boxShadow: "0 2px 10px rgba(0,0,0,0.22)",
      pointerEvents: "auto",
      zIndex: String(zIndex),
      transform: "translate(-50%, -100%)",
    } satisfies Partial<CSSStyleDeclaration>);
    this.textEl = doc.createElement("div");
    this.element.appendChild(this.textEl);
    const tail = doc.createElement("div");
    Object.assign(tail.style, {
      position: "absolute",
      left: "50%",
      bottom: "-8px",
      width: "0",
      height: "0",
      marginLeft: "-8px",
      borderLeft: "8px solid transparent",
      borderRight: "8px solid transparent",
      borderTop: "8px solid #ffffff",
    } satisfies Partial<CSSStyleDeclaration>);
    this.element.appendChild(tail);

    this.liveRegion = doc.createElement("div");
    this.liveRegion.setAttribute("role", "log");
    this.liveRegion.setAttribute("aria-live", "polite");
    this.liveRegion.setAttribute("data-testid", "hazbot-live");
    this.liveRegion.style.cssText = VISUALLY_HIDDEN;

    parent.appendChild(this.element);
    parent.appendChild(this.liveRegion);
  }

  /** Show a line if Hazbot presents it. Returns whether it was shown. */
  say(line: SpeechLine): boolean {
    if (line.presenter !== "hazbot") return false;
    const text = line.text;
    this.lines.push(text);
    if (this.lines.length > RECENT_LIMIT) this.lines.shift();
    this.showText([text]);
    this.remaining = Math.min(12, 2.5 + text.length * 0.06);
    this.writeLive(text);
    this.onSpeak?.(text);
    return true;
  }

  /** Write a text equivalent of a nonverbal action to the live region only. */
  announce(text: string): void {
    this.writeLive(text);
  }

  /** The last three lines Hazbot said, oldest first. */
  recent(): readonly string[] {
    return [...this.lines];
  }

  /** Show the last three lines again, until hidden. */
  showRecent(): void {
    if (!this.lines.length) return;
    this.showText(this.lines);
    this.remaining = Infinity;
  }

  hide(): void {
    this.remaining = 0;
    this.element.style.display = "none";
  }

  get visible(): boolean {
    return this.element.style.display !== "none";
  }

  update(dt: number): void {
    if (!this.visible) return;
    this.remaining -= dt;
    if (this.remaining <= 0) {
      this.hide();
      return;
    }
    this.position();
  }

  dispose(): void {
    this.element.remove();
    this.liveRegion.remove();
  }

  private showText(lines: readonly string[]): void {
    this.textEl.replaceChildren(
      ...lines.map((l, i) => {
        const p = this.textEl.ownerDocument.createElement("p");
        p.textContent = l; // text only, never markup
        p.style.margin = i === 0 ? "0" : "6px 0 0";
        if (lines.length > 1 && i < lines.length - 1) p.style.opacity = "0.7";
        return p;
      }),
    );
    this.element.style.display = "block";
    this.position();
  }

  private position(): void {
    const a = this.anchor();
    if (!a) return;
    const vw = window.innerWidth;
    const half = Math.min(this.element.offsetWidth / 2 || 140, vw / 2);
    const x = Math.min(Math.max(a.x, half + 4), vw - half - 4);
    const y = Math.max(a.y - this.offsetY, this.element.offsetHeight + 4);
    this.element.style.left = `${x}px`;
    this.element.style.top = `${y}px`;
  }

  private writeLive(text: string): void {
    const p = this.liveRegion.ownerDocument.createElement("p");
    p.textContent = text;
    this.liveRegion.appendChild(p);
    while (this.liveRegion.childElementCount > RECENT_LIMIT) this.liveRegion.firstElementChild?.remove();
  }
}
