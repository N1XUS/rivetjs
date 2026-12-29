import { cloneWithoutIds, samplesDuration, springCurve } from "../gestures/index.tsx";
import { COUNT, findPill, findPlate } from "./counts-row.ts";
import type { RowPicture } from "./counts-row.ts";

const MOVE = { stiffness: 380, damping: 30 };
const FADE = { duration: 200, easing: "ease-out" };
/** Less than this many pixels is not worth a move. */
const LEAST = 0.5;

/** Moves a row from one picture to the next. Its layout is final at once; it only looks as if it were still on its way. */
export function createRowMotion() {
  let running: Animation[] = [];

  /** Plays frames on an element that may be missing, and keeps the animation to end it. */
  const play = (element: Element | null, frames: Keyframe[], options: KeyframeAnimationOptions): void => {
    if (element) running.push(element.animate(frames, options));
  };

  /** Plays a spring. `frame` gets how much of the way is left, from 1 to 0. */
  const move = (element: Element | null, frame: (rest: number) => Keyframe): void => {
    const curve = springCurve(MOVE.stiffness, MOVE.damping);
    const frames = curve.map((share) => frame(1 - share));
    play(element, frames, { duration: samplesDuration(curve) });
  };

  /** Lets an element grow from a part of its size, and fade in faster than that. */
  const growFrom = (element: Element | null, size: number, fadeSpeed = 3): void =>
    move(element, (rest) => ({
      transform: `scale(${1 - (1 - size) * rest})`,
      opacity: Math.min(1, fadeSpeed * (1 - rest)),
    }));

  /** Moves both edges of an element from where they were, given in pixels. */
  const moveEdges = (element: Element | null, left: number, right: number): void => {
    if (Math.abs(left) + Math.abs(right) <= LEAST) return;
    move(element, (rest) => ({ left: `${left * rest}px`, right: `${right * rest}px` }));
  };

  /** Shows a new reaction: its icon grows, unless it comes flying, and the number fades in once there is room. */
  const arrive = (element: HTMLElement): void => {
    const icon = element.querySelector("[data-reaction-icon]");
    if (!element.hasAttribute("data-reaction-landing")) growFrom(icon, 0.3);
    const fadeIn = [{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }];
    for (const part of element.children)
      if (part !== icon && !part.matches("[data-reaction-plate], [data-reaction-spark]"))
        play(part, fadeIn, { duration: 240 });
  };

  /** Moves the shape around all reactions to its new width. */
  const movePill = (last: RowPicture, now: RowPicture): void => {
    const left = last.pill.left - now.pill.left;
    const right = now.pill.left + now.pill.width - last.pill.left - last.pill.width;
    moveEdges(findPill(now.row), left, right);
  };

  /** Moves the reactions that were there before, and shows the new ones. */
  const moveCounts = (last: RowPicture, now: RowPicture): void => {
    for (const [id, { element }] of now.counts) {
      const way = wayOf(id, last, now);
      // Moved with `left`, not with a transform: that would lift one of them, with the plate in it, over the others.
      if (Math.abs(way) > LEAST) move(element, (rest) => ({ left: `${way * rest}px` }));
      if (!last.counts.has(id)) arrive(element);
    }
  };

  /** Moves the mark from the reaction that was yours to the one that is. */
  const movePlate = (last: RowPicture, now: RowPicture): void => {
    const [from, to] = [last.plate, now.plate];
    if (from && !to)
      play(findPlate(now, from.id), [{ opacity: 1 }, { opacity: 0, transform: "scale(0.5)" }], FADE);
    if (!to) return;
    const plate = findPlate(now, to.id);
    if (!from) return growFrom(plate, 0.5, 2);
    // The reaction it is in may be on its way itself.
    const way = wayOf(to.id, last, now);
    const left = from.box.left - to.box.left - way;
    const right = to.box.left + to.box.width - from.box.left - from.box.width + way;
    moveEdges(plate, left, right);
  };

  return {
    /** Shows a row that was not there before. */
    enter(now: RowPicture): void {
      for (const part of [findPill(now.row), findPlate(now, now.plate?.id)]) growFrom(part, 0.4);
      for (const { element } of now.counts.values()) arrive(element);
    },

    /** Moves everything from where it was to where it is. */
    change(last: RowPicture, now: RowPicture): void {
      movePill(last, now);
      moveCounts(last, now);
      fadeMissing(last, now);
      movePlate(last, now);
    },

    /** Lets a row fade out that the app has taken away. */
    leave: (last: RowPicture): void => fadeCopy(last.row, last.parent, {}),

    /** Puts everything to its place at once. */
    end(): void {
      for (const animation of running.splice(0)) animation.cancel();
    },
  };
}

/** How far a reaction has to go from its old place, 0 for a new one. */
function wayOf(id: string, last: RowPicture, now: RowPicture): number {
  const from = last.counts.get(id);
  const to = now.counts.get(id);
  return from && to ? from.box.left - to.box.left : 0;
}

/** Fades out the reactions that nobody has any more, where they stood. */
function fadeMissing(last: RowPicture, now: RowPicture): void {
  for (const [id, { element, box }] of last.counts) {
    if (now.counts.has(id)) continue;
    fadeCopy(element, now.row, {
      position: "absolute",
      left: `${box.left - now.pill.left}px`,
      top: `${box.top}px`,
      width: `${box.width}px`,
      height: `${box.height}px`,
    });
  }
}

/** Fades out a copy of what the app has taken away. */
function fadeCopy(element: HTMLElement, into: HTMLElement, style: Partial<CSSStyleDeclaration>): void {
  const copy = cloneWithoutIds(element);
  for (const part of [copy, ...copy.querySelectorAll(COUNT)]) part.removeAttribute("data-reaction-count");
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  Object.assign(copy.style, { pointerEvents: "none", ...style });
  into.append(copy);
  const animation = copy.animate([{}, { opacity: 0, transform: "scale(0.5)" }], {
    ...FADE,
    fill: "forwards",
  });
  animation.onfinish = animation.oncancel = () => copy.remove();
}
