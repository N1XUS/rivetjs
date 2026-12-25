// The number in the middle. Every digit has a place of its own, so 9.5 to 10 or 99 to 100 never pushes the others. Only a digit
// that changed moves.
import { animateAfter, clamp } from "../gestures/index.tsx";
import { changesAtOnce } from "../text-transition/stage.ts";
import { dialDigits, isNarrow, type DialRange } from "./scale.ts";

/** Digits that change together follow each other, left to right. */
const CASCADE = 26;
const SLIDE = 150;

export interface PlacedDigits {
  /** `isUp`: the number got larger. `isCascade`: not under a finger. */
  show(text: string, isUp: boolean, isCascade: boolean): void;
}

export function placedDigits(number: HTMLElement, range: DialRange): PlacedDigits {
  const running = new WeakMap<HTMLElement, { slide: Animation; wait: number }>();
  const small = number.querySelector<HTMLElement>("[data-dial-small]");
  const places = [...number.querySelectorAll<HTMLElement>("[data-dial-place]")];

  const write = (place: HTMLElement, text: string, isUp: boolean, wait: number, isStill: boolean): boolean => {
    if (place.textContent === text) return false;
    place.textContent = text;
    const last = running.get(place);
    // Steps that come faster than a digit slides would start it over each time: a pale digit that flickers. The faster they come,
    // the less it moves.
    const way = last?.slide.playState === "running" ? clamp((Number(last.slide.currentTime) - last.wait) / SLIDE, 0, 1) : 1;
    last?.slide.cancel();
    if (isStill || !text) return true;
    const from = { transform: `translateY(${(isUp ? 9 : -9) * way}px)`, opacity: 1 - 0.75 * way };
    const slide = animateAfter(place, wait, [from, { transform: "none", opacity: 1 }], { duration: SLIDE, easing: "cubic-bezier(0.2, 0, 0, 1)" });
    running.set(place, { slide, wait });
    return true;
  };

  return {
    show(text, isUp, isCascade) {
      const digits = dialDigits(text, range, places.length);
      // Longer than both ends of the scale.
      while (places.length < digits.whole.length) {
        const place = places[0]!.cloneNode(false) as HTMLElement;
        places[0]!.before(place);
        places.unshift(place);
      }
      const isStill = changesAtOnce(number);
      let changed = 0;
      let empty = 0;
      digits.whole.forEach((char, i) => {
        const place = places[i]!;
        if (char) place.toggleAttribute("data-narrow", isNarrow(char));
        else empty += place.hasAttribute("data-narrow") ? 0.5 : 1;
        if (write(place, char, isUp, isCascade ? changed * CASCADE : 0, isStill)) changed++;
      });
      if (small) write(small, digits.small, isUp, isCascade ? changed * CASCADE : 0, isStill);
      number.style.setProperty("--empty", String(empty));
    },
  };
}
