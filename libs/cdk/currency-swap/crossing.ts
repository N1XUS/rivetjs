import { clamp, springValue } from "../gestures/index.tsx";
import type { Side, SidePair } from "./sides.ts";

const CROSS = { stiffness: 210, damping: 23 };
/** The side in front gets larger half way, the one behind smaller and paler. */
const LIFT = 0.05;
const FADE = 0.35;

/**
 * The way of both sides to each other's place. They are one spring from 0, as they stand in the page, to 1, the other way round.
 * So a second press turns them around where they are, with the speed they have.
 */
export function createCrossing(row: HTMLElement | null, sides: SidePair) {
  let front = sides.first;
  let gap = 0;

  /** The place of one side on the way. `direction` is 1 for down and -1 for up. */
  const poseOf = (side: Side, direction: number, at: number): Record<string, string | number> => {
    const height = Math.sin(Math.PI * clamp(at, 0, 1));
    const isFront = side === front;
    const way = direction * at;
    const scale = 1 + height * (isFront ? LIFT : -LIFT);
    return {
      transform: at === 0 ? "none" : `translateY(${way * 100}%) translateY(${way * gap}px) scale(${scale})`,
      opacity: isFront ? 1 : 1 - FADE * height,
    };
  };
  const way = springValue(0, {
    precision: 0.002,
    pose: (at) => [
      [sides.first.element, poseOf(sides.first, 1, at)],
      [sides.second.element, poseOf(sides.second, -1, at)],
    ],
  });

  /** Hands both sides back to CSS once they rest. */
  const clearStyles = (): void => {
    for (const { element } of sides.all) {
      element.style.removeProperty("transform");
      element.style.removeProperty("opacity");
    }
  };

  /** Gives the page the order that people see, so the keyboard goes from the top to the bottom. */
  const settle = (): void => {
    for (const { element } of sides.all) element.removeAttribute("data-over");
    if (!sides.isTurned) return clearStyles();
    // Moving a field takes the focus away from it. It can wait for the next time.
    const { activeElement } = sides.first.element.ownerDocument;
    if (sides.all.some(({ element }) => element.contains(activeElement))) return;
    exchangePlaces(sides);
    way.set(0);
    clearStyles();
  };

  return {
    /** Decides who passes in front, unless both are on their way already. Call it before the sides turn. */
    prepare(): void {
      if (way.isMoving) return;
      front = sides.receiving;
      gap = row ? parseFloat(getComputedStyle(row).rowGap) || 0 : 0;
      for (const side of sides.all) side.element.dataset.over = side === front ? "front" : "back";
    },

    /** Lets both sides go to where `isTurned` says they belong. */
    start(): void {
      way.to(sides.isTurned ? 1 : 0, { ...CROSS, onRest: settle });
    },

    /** Stops both sides and puts them where the page has them. */
    destroy(): void {
      way.stop();
      clearStyles();
    },
  };
}

/** Changes the places of the two in the page. What stands between them, like the button with the focus, is not touched. */
function exchangePlaces(sides: SidePair): void {
  const { first, second } = sides;
  const place = first.element.ownerDocument.createComment("");
  first.element.replaceWith(place);
  second.element.replaceWith(first.element);
  place.replaceWith(second.element);
  sides.first = second;
  sides.second = first;
  sides.isTurned = false;
}
