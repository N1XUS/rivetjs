// Used with `vi.mock("../platform/index.ts", { spy: true })`: `isIOS` says which browser it plays.
import { isIOS } from "../platform/index.ts";

/**
 * A finger while the browser scrolls: the pointer is taken away, the touch goes on and nobody can stop it. `to` moves the finger; the list
 * follows it one to one down to its top. Measured (iOS 27 simulator, Chromium): Safari tells of the scroll after the move and starts again
 * where it came to the top, Chrome tells before the move and starts again as soon as the finger turns, unless the list is locked.
 */
export function finger(target: Element, scroller: Element, y = 400) {
  const touch = (at: number) => new Touch({ identifier: 1, target, clientX: 100, clientY: at });
  const fire = (type: string, at: number, cancelable = false, touches = type === "touchend" || type === "touchcancel" ? [] : [touch(at)]) => {
    const event = new TouchEvent(type, { bubbles: true, cancelable, touches, changedTouches: [touch(at)] });
    target.dispatchEvent(event);
    return event;
  };
  const point = (to: EventTarget, type: string, at: number) =>
    to.dispatchEvent(
      new PointerEvent(type, { bubbles: true, cancelable: true, clientX: 100, clientY: at, pointerId: 1, isPrimary: true, buttons: 1, pointerType: "touch" }),
    );
  let wanted = scroller.scrollTop;
  let isTaken = false;
  point(target, "pointerdown", y);
  fire("touchstart", y, true);
  return {
    to(next: number, step = 20) {
      while (y !== next) {
        const before = y;
        y += Math.sign(next - y) * Math.min(step, Math.abs(next - y));
        const isSafari = isIOS();
        const scroll = () => {
          wanted += before - y;
          if (!isSafari && getComputedStyle(scroller).overflowY === "hidden") wanted = 0;
          scroller.scrollTop = Math.max(0, wanted);
          if (!isSafari) wanted = scroller.scrollTop;
        };
        if (!isSafari) scroll();
        if (!isTaken) point(window, "pointermove", y);
        fire("touchmove", y);
        if (!isTaken) point(window, "pointercancel", y);
        isTaken = true;
        if (isSafari) scroll();
      }
    },
    second: () => fire("touchstart", y, false, [touch(y), new Touch({ identifier: 2, target, clientX: 200, clientY: y })]),
    up: (type: "touchend" | "touchcancel" = "touchend") => fire(type, y),
  };
}
