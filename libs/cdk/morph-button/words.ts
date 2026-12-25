// The one word the shape shows. A word that stays in its place changes there (`swapText`); a word that comes somewhere else, or in
// another size, leaves as a whole while the next one arrives.
import { animateAfter } from "../gestures/index.tsx";
import { stopTextSwap, swapText, TEXT_ANIMATIONS, type TextAnimation, type TextAnimationName } from "../text-transition/index.tsx";

/** Letters hand over to letters. Three equal ones at the start stand still; one or two are chance, not the same word. */
const WORDS: TextAnimation = {
  by: "letter",
  stagger: 13,
  spread: 120,
  duration: 200,
  from: { y: "9px", blur: 3 },
  leave: { duration: 120 },
  keep: 3,
};

export interface Words {
  /** Before the status changes: where the word is. */
  hold(): void;
  /**
   * After it: the next word, `""` for none. `leave` and `come` are when the old one starts to go and the new one to arrive, in ms; a
   * word that changes in its place does both at once.
   */
  say(text: string, leave: number, come: number, isInstant: boolean): void;
  /** The word that is there, without motion. */
  put(text: string): void;
  destroy(): void;
}

interface Place {
  start: string;
  top: string;
  size: string;
  line: string;
}

const placeOf = (word: HTMLElement): Place => {
  const style = getComputedStyle(word);
  return { start: style.insetInlineStart, top: style.top, size: style.fontSize, line: style.lineHeight };
};

const startsAlike = (a: string, b: string): boolean => a.length > 2 && a.slice(0, 3) === b.slice(0, 3);

/** `holder` has the word of the first status in it. */
export function wordsIn(holder: HTMLElement, animation: () => TextAnimationName | TextAnimation | undefined): Words {
  let now = holder.querySelector<HTMLElement>("[data-morph-word]")!;
  const empty = now.cloneNode(false) as HTMLElement;
  let place: Place | undefined;

  const recipe = (delay: number): TextAnimationName | TextAnimation => {
    const given = animation() ?? WORDS;
    // Whole rows move only under this name.
    if (given === "roll") return given;
    const own = typeof given === "string" ? TEXT_ANIMATIONS[given] : given;
    return { ...own, delay: own.delay ?? delay };
  };
  const put = (text: string): void => {
    stopTextSwap(now);
    if (now.textContent !== text) now.textContent = text;
  };
  const go = (word: HTMLElement, from: Place, wait: number): void => {
    word.style.insetInlineStart = from.start;
    word.style.top = from.top;
    word.style.fontSize = from.size;
    word.style.lineHeight = from.line;
    const goes = [
      { opacity: 1, translate: "0 0", filter: "blur(0px)" },
      { opacity: 0, translate: "0 -8px", filter: "blur(3px)" },
    ];
    const away = animateAfter(word, wait, goes, { duration: 110, easing: "ease-out", fill: "both" });
    away.onfinish = () => {
      stopTextSwap(word);
      word.remove();
    };
  };

  return {
    hold() {
      place = placeOf(now);
    },
    say(text, leave, come, isInstant) {
      const old = now.firstChild?.nodeValue ?? "";
      if (isInstant || typeof now.animate !== "function") {
        for (const word of holder.querySelectorAll<HTMLElement>("[data-morph-word]")) if (word !== now) word.remove();
        return put(text);
      }
      if (old === text) return;
      const next = placeOf(now);
      const stays = old && text && place && next.start === place.start && next.top === place.top && next.size === place.size;
      if (stays) return swapText(now, text, { animation: recipe(startsAlike(old, text) ? come : 25) });
      const word = now;
      now = empty.cloneNode(false) as HTMLElement;
      holder.append(now);
      if (old && place) go(word, place, leave);
      else word.remove();
      if (text) swapText(now, text, { animation: recipe(come) });
    },
    put,
    destroy() {
      for (const word of holder.querySelectorAll<HTMLElement>("[data-morph-word]")) stopTextSwap(word);
    },
  };
}
