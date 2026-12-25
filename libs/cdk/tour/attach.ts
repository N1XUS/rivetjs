// A tour of a page: a dark layer with one soft hole in it, and a note. Reads its parts by attribute:
//   [data-tour] (`data-open`)      fixed to the window
//     [data-tour-light]            a square with a soft round hole of `HOLE` pixels radius in the middle; only moved and scaled
//     [data-tour-note]             role=dialog, tabindex=-1, absolute at the top left
//       [data-tour-text]           comes in again with each step, optional
//       [data-tour-focus]          gets the focus, optional
// The words in the note are the app's: change them first, then call `go`.
import { animateAfter, clamp, moveFocus, reducesMotion, samplesDuration, springCurve, springValue } from "../gestures/index.tsx";
import { ariaHideOutside } from "../overlay/aria-hide-outside.ts";
import { lightOver, noteBeside, SMALLEST, type TourLight } from "./place.ts";

export type TourMove = "next" | "back" | "close";

export interface TourOptions {
  /** A key, or a press beside the note. */
  onMove?: (move: TourMove) => void;
}

export interface TourController {
  /** Lights `target` up and brings the note to it; opens the layer the first time. */
  go(target: Element): void;
  /** Dark layer and note leave. Resolves when they are gone. */
  close(): Promise<void>;
  destroy(): void;
}

/** Radius of the hole in the picture. Small, so that a picture of modest size covers a large window once it is scaled. */
const HOLE = 8.5;
const LIGHT = { stiffness: 170, damping: 24 };
const NOTE = { stiffness: 210, damping: 25 };
/** The page has stopped when the target stands still for so many frames. */
const STILL = 3;

/** `true` when a person can see it, or could after scrolling. */
export const canLight = (target: Element | null | undefined): target is Element => {
  if (!target?.isConnected) return false;
  const { width, height } = target.getBoundingClientRect();
  return width > 0 && height > 0 && getComputedStyle(target).visibility !== "hidden";
};

/** Everything that scrolls around `element`. */
const scrollersOf = (element: Element): Element[] => {
  const out: Element[] = [];
  const page = element.ownerDocument;
  for (let node = element.parentElement; node; node = node.parentElement)
    if (node !== page.body && node !== page.documentElement && (node.scrollHeight > node.clientHeight || node.scrollWidth > node.clientWidth)) out.push(node);
  if (page.scrollingElement) out.push(page.scrollingElement);
  return out;
};

export function attachTour(layer: HTMLElement, options: TourOptions = {}): TourController {
  const light = layer.querySelector<HTMLElement>("[data-tour-light]")!;
  const note = layer.querySelector<HTMLElement>("[data-tour-note]")!;
  const page = layer.ownerDocument;
  const view = page.defaultView!;
  let target: Element | undefined;
  let release: (() => void)[] = [];
  let watching = 0;
  /** The page scrolls to the target by itself; the light is on its way to where it will be. */
  let isScrolling = false;
  let last: DOMRect | undefined;

  let lit: TourLight | undefined;
  let litTo: TourLight | undefined;
  const mix = (share: number): TourLight => ({
    x: lit!.x + (litTo!.x - lit!.x) * share,
    y: lit!.y + (litTo!.y - lit!.y) * share,
    rx: lit!.rx + (litTo!.rx - lit!.rx) * share,
    ry: lit!.ry + (litTo!.ry - lit!.ry) * share,
  });
  const lightWay = springValue(1, {
    precision: 0.005,
    pose(share) {
      const { x, y, rx, ry } = mix(share);
      // It never closes on the way.
      const least = HOLE * 0.8;
      return [[light, { transform: `translate(${x}px, ${y}px) scale(${Math.max(least, rx) / HOLE}, ${Math.max(least, ry) / HOLE})` }]];
    },
  });
  let at = { x: 0, y: 0 };
  let to = { x: 0, y: 0 };
  const noteWay = springValue(1, {
    precision: 0.005,
    pose: (share) => [[note, { transform: `translate(${at.x + (to.x - at.x) * share}px, ${at.y + (to.y - at.y) * share}px)` }]],
  });

  /** The height the note rests at. Its words change before `go`, and the box follows them from the height that is seen. */
  let tall = 0;
  let growing: Animation | undefined;
  const stretch = (isFirst: boolean): void => {
    const isMoving = growing?.playState === "running";
    const seen = isMoving ? note.getBoundingClientRect().height : tall;
    growing?.cancel();
    growing = undefined;
    tall = note.offsetHeight;
    if (isFirst || reducesMotion() || !note.animate || Math.abs(seen - tall) < 1) return;
    const samples = springCurve(NOTE.stiffness, NOTE.damping);
    growing = note.animate(
      samples.map((share) => ({ height: `${(seen + (tall - seen) * share).toFixed(2)}px` })),
      { duration: samplesDuration(samples) },
    );
  };

  /** The picture has to cover the window from wherever its middle is. */
  const size = (): void => {
    const side = Math.ceil((2 * Math.hypot(view.innerWidth, view.innerHeight) * HOLE) / SMALLEST);
    if (light.offsetWidth !== side) Object.assign(light.style, { width: `${side}px`, height: `${side}px`, margin: `${-side / 2}px` });
  };

  /** Speed is kept where the new way goes on in the direction of the old one. */
  const carried = (speed: number, old: readonly number[], goal: readonly number[]): number => {
    const length = goal.reduce((sum, value) => sum + value * value, 0);
    return length > 1 ? clamp((speed * old.reduce((sum, value, i) => sum + value * goal[i]!, 0)) / length, -20, 20) : 0;
  };
  const place = (box: DOMRect, isAnimated: boolean): void => {
    const goal = lightOver(box);
    if (growing?.playState !== "running") tall = note.offsetHeight;
    const beside = noteBeside(box, { width: note.offsetWidth, height: tall }, { width: page.documentElement.clientWidth, height: view.innerHeight });
    if (!lit || !litTo) {
      // The first light opens over its target, and the note comes up to it.
      lit = { ...goal, rx: goal.rx * 6, ry: goal.ry * 6 };
      litTo = lit;
      at = { x: beside.x, y: beside.y + 16 };
      to = at;
    }
    if (!isAnimated) {
      lightWay.stop();
      noteWay.stop();
      lit = litTo = goal;
      at = to = beside;
      lightWay.set(1);
      noteWay.set(1);
      return;
    }
    const from = mix(lightWay.get());
    const lightSpeed = carried(lightWay.velocity(), [litTo.x - lit.x, litTo.y - lit.y], [goal.x - from.x, goal.y - from.y]);
    lightWay.stop();
    lit = from;
    litTo = goal;
    lightWay.set(0);
    lightWay.to(1, { ...LIGHT, velocity: lightSpeed });

    const share = noteWay.get();
    const now = { x: at.x + (to.x - at.x) * share, y: at.y + (to.y - at.y) * share };
    const noteSpeed = carried(noteWay.velocity(), [to.x - at.x, to.y - at.y], [beside.x - now.x, beside.y - now.y]);
    noteWay.stop();
    at = now;
    to = beside;
    noteWay.set(0);
    noteWay.to(1, { ...NOTE, velocity: noteSpeed });
  };

  /** Where the target will be once the page has scrolled to it. Starts the scrolling. */
  const bringIntoView = (element: Element): DOMRect => {
    const box = element.getBoundingClientRect();
    const room = 16;
    const isSeen = box.top >= room && box.bottom <= view.innerHeight - room && box.left >= 0 && box.right <= view.innerWidth;
    const around = scrollersOf(element);
    if (isSeen && around.length < 2) return box;
    const before = around.map((scroller) => [scroller.scrollLeft, scroller.scrollTop] as const);
    element.scrollIntoView({ block: isSeen ? "nearest" : "center", inline: "nearest", behavior: "instant" });
    const goal = element.getBoundingClientRect();
    if (reducesMotion()) return goal;
    // Nothing is painted in between: back to where it was, and there again so that a person can follow.
    around.forEach((scroller, i) => {
      const [left, top] = before[i]!;
      const end = [scroller.scrollLeft, scroller.scrollTop] as const;
      if (end[0] === left && end[1] === top) return;
      scroller.scrollTo({ left, top, behavior: "instant" });
      scroller.scrollTo({ left: end[0], top: end[1], behavior: "smooth" });
      isScrolling = true;
    });
    return goal;
  };
  /** Until the page stands still. Then the light goes to where the target really is. */
  const watch = (): void => {
    cancelAnimationFrame(watching);
    let still = 0;
    let seen = target?.getBoundingClientRect();
    const start = performance.now();
    const look = (): void => {
      const box = target?.getBoundingClientRect();
      if (!box || !seen) return;
      still = box.top === seen.top && box.left === seen.left ? still + 1 : 0;
      seen = box;
      if (still < STILL && performance.now() - start < 1500) return void (watching = requestAnimationFrame(look));
      isScrolling = false;
      if (last && Math.hypot(box.top - last.top, box.left - last.left) > 1) place((last = box), true);
    };
    watching = requestAnimationFrame(look);
  };

  /** The person scrolls, or the window has another size: the light stays on its target. */
  const follow = (): void => {
    if (!target || isScrolling) return;
    size();
    const box = target.getBoundingClientRect();
    if (last && box.top === last.top && box.left === last.left && box.width === last.width && box.height === last.height) return;
    place((last = box), false);
  };

  const onKey = (event: KeyboardEvent): void => {
    const isRtl = getComputedStyle(note).direction === "rtl";
    const move: TourMove | undefined =
      event.key === "Escape"
        ? "close"
        : event.key === (isRtl ? "ArrowLeft" : "ArrowRight")
          ? "next"
          : event.key === (isRtl ? "ArrowRight" : "ArrowLeft")
            ? "back"
            : undefined;
    if (!move) return;
    event.preventDefault();
    event.stopPropagation();
    options.onMove?.(move);
  };
  const onClick = (event: MouseEvent): void => {
    if (event.target instanceof Node && !note.contains(event.target)) options.onMove?.("next");
  };
  /** A press beside the note does not take the focus out of it. */
  const still = (event: Event): void => {
    if (event.target instanceof Node && !note.contains(event.target)) event.preventDefault();
  };

  const stop = (): void => {
    cancelAnimationFrame(watching);
    for (const undo of release.splice(0)) undo();
    isScrolling = false;
    target = undefined;
    growing?.cancel();
  };
  const open = (): void => {
    layer.setAttribute("data-open", "");
    page.addEventListener("keydown", onKey, true);
    layer.addEventListener("click", onClick);
    layer.addEventListener("mousedown", still);
    view.addEventListener("scroll", follow, { passive: true, capture: true });
    view.addEventListener("resize", follow);
    release = [
      ariaHideOutside([layer], { shouldUseInert: true }),
      () => {
        page.removeEventListener("keydown", onKey, true);
        layer.removeEventListener("click", onClick);
        layer.removeEventListener("mousedown", still);
        view.removeEventListener("scroll", follow, { capture: true });
        view.removeEventListener("resize", follow);
      },
    ];
  };

  return {
    go(next) {
      const isFirst = release.length === 0;
      if (isFirst) lit = litTo = undefined;
      size();
      stretch(isFirst);
      target = next;
      last = bringIntoView(next);
      place(last, true);
      const words = isFirst || reducesMotion() ? null : note.querySelector<HTMLElement>("[data-tour-text]");
      const come = [
        { opacity: 0, transform: "translateY(6px)" },
        { opacity: 1, transform: "none" },
      ];
      if (words?.animate) animateAfter(words, 60, come, { duration: 260, easing: "cubic-bezier(0.32, 0.72, 0, 1)" });
      if (isFirst) {
        open();
        moveFocus(note.querySelector<HTMLElement>("[data-tour-focus]") ?? note);
      }
      if (isScrolling) watch();
    },
    async close() {
      stop();
      layer.removeAttribute("data-open");
      const { opacity } = getComputedStyle(layer);
      if (reducesMotion() || typeof layer.animate !== "function" || opacity === "0") return;
      await Promise.allSettled(layer.getAnimations().map((animation) => animation.finished));
    },
    destroy() {
      stop();
      lightWay.stop();
      noteWay.stop();
    },
  };
}
