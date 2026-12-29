import type { PressEvent } from "@rivetjs/cdk/interactions/press";

import type { PressLayer } from "./context.ts";

/** A touch waits this long, in ms, so that the browser can take it for a scroll first. */
const TOUCH_DELAY = 80;

/** What the ripple asks its part for, each time it needs it. */
export interface RippleOptions {
  /** The element that shows the circle, once it exists. */
  element: () => HTMLElement | undefined;
  /** Whether a press shows no circle at the moment. */
  isDisabled: () => boolean;
  /** The shortest time in ms that the circle shows. */
  shortestPress: () => number;
}

/** The ripple as a layer of a press, with a way to end it. */
export interface RipplePress extends Required<Pick<PressLayer, "start" | "end">> {
  /** Ends what still waits, when the part leaves the page. */
  destroy(): void;
}

/** A touch that does not show yet, because it may still turn into a scroll. */
interface WaitingTouch {
  /** The press that the circle starts from. */
  event: PressEvent;
  /** Shows the circle when the wait is over. */
  timer: ReturnType<typeof setTimeout>;
  /** The window that says when the browser takes the touch for a scroll. */
  view: Window;
}

/** Shows and hides the circle of a press by attributes on its element. Styles do the motion. */
export function createRipplePress({ element, isDisabled, shortestPress }: RippleOptions): RipplePress {
  let startedAt = 0;
  let releaseTimer: ReturnType<typeof setTimeout> | undefined;
  let waiting: WaitingTouch | undefined;

  /** The element while a press may show on it. */
  const readyElement = (): HTMLElement | undefined => {
    const ripple = element();
    return ripple?.isConnected && !isDisabled() ? ripple : undefined;
  };

  /** Starts the circle at the point of the press. */
  const show = (event: PressEvent): void => {
    const ripple = readyElement();
    if (!ripple) return;
    clearTimeout(releaseTimer);
    placeCircle(ripple, event);
    ripple.removeAttribute("data-released");
    startGrowing(ripple);
    startedAt = performance.now();
  };

  /** Ends the wait of a touch, without a circle. */
  const forgetTouch = (): void => {
    if (!waiting) return;
    clearTimeout(waiting.timer);
    waiting.view.removeEventListener("pointercancel", forgetTouch, true);
    waiting = undefined;
  };

  /** Shows the circle a moment later, unless the browser takes the touch for a scroll until then. */
  const waitForScroll = (ripple: HTMLElement, event: PressEvent): void => {
    const view = ripple.ownerDocument.defaultView!;
    const timer = setTimeout(() => {
      forgetTouch();
      show(event);
    }, TOUCH_DELAY);
    waiting = { event, timer, view };
    // Capture on the window comes before the listeners that end the press, which would show the circle.
    view.addEventListener("pointercancel", forgetTouch, true);
  };

  const layer: RipplePress = {
    start(event) {
      const ripple = readyElement();
      if (!ripple) return;
      forgetTouch();
      if (event.pointerType === "touch") waitForScroll(ripple, event);
      else show(event);
    },
    end() {
      if (waiting) {
        const { event } = waiting;
        forgetTouch();
        show(event);
      }
      const ripple = element();
      if (!ripple?.isConnected || !ripple.hasAttribute("data-pressed")) return;
      const timeLeft = Math.max(0, shortestPress() - (performance.now() - startedAt));
      releaseTimer = setTimeout(() => element()?.setAttribute("data-released", "true"), timeLeft);
    },
    destroy() {
      clearTimeout(releaseTimer);
      forgetTouch();
    },
  };
  return layer;
}

/** Puts the middle of the circle under the finger, and makes it large enough to reach the farthest corner. */
function placeCircle(ripple: HTMLElement, event: PressEvent): void {
  const box = ripple.getBoundingClientRect();
  const target = event.target.getBoundingClientRect();
  const hasNoPoint = event.pointerType === "keyboard" || event.pointerType === "virtual";
  const x = hasNoPoint ? box.width / 2 : target.left + event.x - box.left;
  const y = hasNoPoint ? box.height / 2 : target.top + event.y - box.top;
  const size = 2 * Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y));
  ripple.style.setProperty("--pressable-feedback-ripple-x", `${x}px`);
  ripple.style.setProperty("--pressable-feedback-ripple-y", `${y}px`);
  ripple.style.setProperty("--pressable-feedback-ripple-size", `${size}px`);
}

/** Starts the animation of `data-pressed` from its beginning, also when the attribute is there already. */
function startGrowing(ripple: HTMLElement): void {
  ripple.removeAttribute("data-pressed");
  // The browser has to see the element without the attribute, or the animation goes on where it was.
  void ripple.offsetWidth;
  ripple.setAttribute("data-pressed", "true");
}
