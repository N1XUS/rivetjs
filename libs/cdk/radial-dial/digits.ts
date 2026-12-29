import { animateAfter, clamp } from "../gestures/index.tsx";
import { changesAtOnce } from "../text-transition/stage.ts";
import { dialDigits, isNarrow, type DialRange } from "./scale.ts";

/** Digits that change together follow each other, left to right, by so many milliseconds. */
const CASCADE = 26;
/** How long a digit slides into its place, in milliseconds. */
const SLIDE = 150;
/** How far a digit slides, in pixels. */
const DISTANCE = 9;

/** The number in the middle, with a place for each digit. */
export interface PlacedDigits {
  /** Writes a number. `isUp`: it got larger. `isCascade`: its digits change one after the other, not under a finger. */
  show(text: string, isUp: boolean, isCascade: boolean): void;
}

/** A digit that slides into its place. */
interface Slide {
  /** The keyframes that move the digit and make it visible. */
  animation: Animation;
  /** How long it waits for the digits before it, in milliseconds. */
  wait: number;
}

/** Shows a number whose digits never push each other: only those that changed move. */
export function placedDigits(number: HTMLElement, range: DialRange): PlacedDigits {
  const slides = new WeakMap<HTMLElement, Slide>();
  const small = number.querySelector<HTMLElement>("[data-dial-small]");
  const places = [...number.querySelectorAll<HTMLElement>("[data-dial-place]")];

  /** Adds places in front for a number longer than both ends of the scale. */
  const addPlaces = (count: number): void => {
    while (places.length < count) {
      const place = places[0]!.cloneNode(false) as HTMLElement;
      places[0]!.before(place);
      places.unshift(place);
    }
  };

  /**
   * How much of its way a digit slides, 0 to 1. Steps that come faster than a digit slides would start it over each time: a pale digit
   * that flickers. The faster they come, the less it moves.
   */
  const wayFor = (last: Slide | undefined): number => {
    if (last?.animation.playState !== "running") return 1;
    return clamp((Number(last.animation.currentTime) - last.wait) / SLIDE, 0, 1);
  };

  /** Lets a digit slide in, from below when the number got larger. */
  const slideIn = (place: HTMLElement, isUp: boolean, wait: number): void => {
    const last = slides.get(place);
    const way = wayFor(last);
    last?.animation.cancel();
    const from = {
      transform: `translateY(${(isUp ? DISTANCE : -DISTANCE) * way}px)`,
      opacity: 1 - 0.75 * way,
    };
    const animation = animateAfter(place, wait, [from, { transform: "none", opacity: 1 }], {
      duration: SLIDE,
      easing: "cubic-bezier(0.2, 0, 0, 1)",
    });
    slides.set(place, { animation, wait });
  };

  return {
    show(text, isUp, isCascade) {
      const digits = dialDigits(text, range, places.length);
      addPlaces(digits.whole.length);
      const isStill = changesAtOnce(number);
      let changed = 0;
      let empty = 0;

      /** Writes one place, and lets it move if it has another digit now. */
      const write = (place: HTMLElement, digit: string): void => {
        if (place.textContent === digit) return;
        place.textContent = digit;
        if (isStill || !digit) slides.get(place)?.animation.cancel();
        else slideIn(place, isUp, isCascade ? changed * CASCADE : 0);
        changed++;
      };

      digits.whole.forEach((digit, i) => {
        const place = places[i]!;
        if (digit) place.toggleAttribute("data-narrow", isNarrow(digit));
        else empty += place.hasAttribute("data-narrow") ? 0.5 : 1;
        write(place, digit);
      });
      if (small) write(small, digits.small);
      number.style.setProperty("--empty", String(empty));
    },
  } satisfies PlacedDigits;
}
