import { clamp } from "../gestures/utils.ts";
import { isStill } from "./still.ts";
import type { Stage } from "./stage.ts";

/** What the bar on top does while the page is read: nothing, leave, become a card, or stop being one. */
export type StripScroll = "stay" | "hide" | "float" | "dock";

/** What the bar needs to know of the page. */
export interface StripOptions {
  /** The shell or site around the bar; it gets `data-read` once the page has been scrolled. */
  root: HTMLElement;
  /** What scrolls below the bar: an element, or the page itself. */
  scroller: HTMLElement;
  /** Plays the way between a full bar and a card. */
  stage: Stage;
  /** What goes away together with the bar: its ground, links that stand in it. */
  companions: () => HTMLElement[];
  /** Whether it has to stay, for example while its menu is open. */
  isHeld: () => boolean;
}

/** A bar that answers to the scrolling of the page. */
export interface Strip {
  /** Reads the place of the page anew, after a change that no scroll event tells. */
  update: () => void;
  /** Catches up with a scroll down the page that was over before this code was there. */
  catchUp: () => void;
  /** Brings the bar back into sight. */
  show: () => void;
  /** Stops listening and brings the bar back. */
  destroy: () => void;
}

/** How long the page has to stand before the bar settles, in ms. */
const STILL = 140;
/** The way of the bar once it has been let go. */
const SETTLE = "translate 260ms cubic-bezier(0.32, 0.72, 0, 1)";
/** Pixels of scrolling at which a bar becomes a card, and the ones at which it turns back. */
const READ_FROM = 32;
const READ_UNTIL = 8;

/** Attaches the bar of a page to its scrolling. */
export function attachStrip(
  bar: HTMLElement,
  { root, scroller, stage, companions, isHeld }: StripOptions,
): Strip {
  const page = scroller.ownerDocument;
  const isPage = scroller === page.scrollingElement;
  const source: EventTarget = isPage ? page : scroller;
  /** Pixels the bar has gone up, and its whole way. */
  let gone = 0;
  let full = 0;
  let last = 0;
  let isTouched = false;
  let timer = 0;

  /** Reads what the bar does while the page scrolls. */
  const mode = (): StripScroll => (bar.getAttribute("data-when-scrolled") as StripScroll) ?? "stay";

  /** Reads the way of the bar out of sight. A sticky one tells its distance to the edge only in its style. */
  const wayOut = (): number => (Number.parseFloat(getComputedStyle(bar).top) || 0) + bar.offsetHeight;

  /** Puts the bar somewhere on its way out. */
  function lift(to: number, isSoft: boolean): void {
    if (to === gone && !isSoft) return;
    gone = to;
    for (const { style } of [bar, ...companions()]) {
      style.transition = isSoft && !isStill(root) ? SETTLE : "none";
      style.translate = to ? `0 ${-to}px` : "";
    }
    root.toggleAttribute("data-strip-away", full > 0 && to >= full);
  }

  /** Lets a bar that stands between go to the nearer end. */
  function settle(): void {
    clearTimeout(timer);
    if (isTouched || gone === 0 || gone === full) return;
    lift(gone > full / 2 && scroller.scrollTop > full ? full : 0, true);
  }

  /** Waits until the page stands. */
  function settleSoon(): void {
    clearTimeout(timer);
    timer = window.setTimeout(settle, STILL);
  }

  /** Makes the bar a card once the page is read, or the other way round. One spring, not tied to the finger. */
  function snap(y: number): void {
    const wasRead = root.hasAttribute("data-read");
    const isRead = y > (wasRead ? READ_UNTIL : READ_FROM);
    if (isRead === wasRead) return;
    root.toggleAttribute("data-read", isRead);
    if (mode() === "float" || mode() === "dock") stage.play();
  }

  /** Goes with the page, pixel by pixel. Bouncing past an end moves nothing. */
  function onScroll(): void {
    const y = clamp(scroller.scrollTop, 0, Math.max(0, scroller.scrollHeight - scroller.clientHeight));
    const way = y - last;
    last = y;
    snap(y);
    if (mode() !== "hide" || isHeld() || !way) return;
    if (!gone) full = wayOut();
    lift(Math.min(clamp(gone + way, 0, full), y), false);
    settleSoon();
  }

  /** Lets the bar leave softly when the page already stands further down than the bar is high. */
  function catchUp(): void {
    if (mode() !== "hide" || isHeld() || gone) return;
    full = wayOut();
    if (scroller.scrollTop > full) lift(full, true);
  }

  /** Waits for the finger: a bar must not settle under it. */
  function onTouch(event: Event): void {
    isTouched = event.type === "touchstart";
    if (!isTouched) settleSoon();
  }

  /** Brings the bar back, for example for a key or a menu. */
  function show(): void {
    clearTimeout(timer);
    if (gone) lift(0, true);
  }

  const touches = ["touchstart", "touchend", "touchcancel"];
  source.addEventListener("scroll", onScroll, { passive: true });
  for (const name of touches) source.addEventListener(name, onTouch, { passive: true });
  bar.addEventListener("focusin", show);
  last = Math.max(0, scroller.scrollTop);
  return {
    update: onScroll,
    catchUp,
    show,
    /** Leaves the bar where the stylesheet has it. */
    destroy() {
      clearTimeout(timer);
      source.removeEventListener("scroll", onScroll);
      for (const name of touches) source.removeEventListener(name, onTouch);
      bar.removeEventListener("focusin", show);
      for (const { style } of [bar, ...companions()]) style.transition = style.translate = "";
      root.removeAttribute("data-strip-away");
      root.removeAttribute("data-read");
    },
  };
}
