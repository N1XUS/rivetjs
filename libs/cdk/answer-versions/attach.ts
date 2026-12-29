// One of several answers in the same place. The old one leaves to one side, the next one comes from the other, what stands below slides to
// its new height and carries the speed it has.
// Whoever renders the answer calls `before` right before it changes it, in the same task. The way is played after that; at rest nothing is
// left of it.
import { batch } from "@rivetjs/reactivity";

import { cloneWithoutIds, directionOf, isInView, reducesMotion } from "../gestures/utils.ts";
import { glide } from "../gestures/glide.ts";
import { springCurve } from "../gestures/spring.ts";
import { animateAfter } from "../gestures/wait.ts";

export interface AnswerVersionsController {
  /** `way`: `1` to a later answer, `-1` to an earlier one. */
  before(way: 1 | -1): void;
  destroy(): void;
}

const FAR = 24;
const LEAVE = 90;
/** The old one is out of the way before the new one can be read. */
const WAIT = 85;
const COME = springCurve(529, 46);
const HEIGHT = { stiffness: 529, damping: 46 };

/** `root` holds `view` with the answer, and what stands below it. */
export function attachAnswerVersions(root: HTMLElement, view: HTMLElement): AnswerVersionsController {
  let leaving: HTMLElement | undefined;
  let coming: Animation | undefined;
  let isAsked = false;
  const clear = (): void => {
    leaving?.remove();
    leaving = undefined;
  };
  return {
    before(way) {
      // Several calls in one task are one change.
      if (isAsked || reducesMotion() || !isInView(root)) return;
      isAsked = true;
      clear();
      const height = view.offsetHeight;
      const { opacity } = getComputedStyle(view);
      const copy = cloneWithoutIds(view);
      copy.inert = true;
      copy.setAttribute("aria-hidden", "true");
      copy.removeAttribute("data-answer-view");
      const { offsetTop, offsetLeft, offsetWidth } = view;
      Object.assign(copy.style, {
        position: "absolute",
        margin: "0",
        top: `${offsetTop}px`,
        left: `${offsetLeft}px`,
        width: `${offsetWidth}px`,
        pointerEvents: "none",
      });
      const side = way * directionOf(root);
      queueMicrotask(() => {
        // The first mouse click of a page keeps its changes for the next task. A batch lets them go first, also an empty one.
        batch(() => {});
        isAsked = false;
        coming?.cancel();
        if (!view.isConnected) return;
        const own = view.style.height;
        view.style.height = `${height}px`;
        const below: HTMLElement[] = [];
        for (let next = view.nextElementSibling; next; next = next.nextElementSibling) if (next instanceof HTMLElement) below.push(next);
        glide(below, () => (view.style.height = own), { list: root, ...HEIGHT });
        view.after(copy);
        leaving = copy;
        copy.animate(
          [
            { opacity, transform: "none" },
            { opacity: 0, transform: `translateX(${-FAR * side}px)` },
          ],
          { duration: LEAVE, easing: "ease-out", fill: "forwards" },
        ).onfinish = () => copy === leaving && clear();
        coming = animateAfter(
          view,
          WAIT,
          COME.map((at) => ({ opacity: Math.min(1, at * 1.4), transform: `translateX(${((1 - at) * FAR * side).toFixed(2)}px)` })),
          { duration: ((COME.length - 1) * 1000) / 60 },
        );
      });
    },
    destroy() {
      coming?.cancel();
      clear();
    },
  };
}
