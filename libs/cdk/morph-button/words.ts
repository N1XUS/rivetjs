import { animateAfter } from "../gestures/index.tsx";
import { stopTextSwap, swapText, TEXT_ANIMATIONS } from "../text-transition/index.tsx";
import type { TextAnimation, TextAnimationName } from "../text-transition/index.tsx";
import type { WordTiming } from "./timings.ts";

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
/** A word that shares no start with the last one arrives this much later, in ms. */
const OTHER_WORD = 25;
const LEAVE = { duration: 110, easing: "ease-out", fill: "both" } as const;

/** Where a word stands and how large it is, as computed styles. */
interface WordPlace {
  /** Its distance from the start edge. */
  start: string;
  /** Its distance from the upper edge. */
  top: string;
  /** The size of its letters. */
  size: string;
  /** The height of its line. */
  line: string;
}

/** The one word the shape shows, see `createWords`. */
export type Words = ReturnType<typeof createWords>;

/**
 * The one word the shape shows. In its place it changes letter by letter; one that comes somewhere else, or in another size, arrives
 * while the old one leaves as a whole. `holder` has the word of the first status in it.
 */
export function createWords(
  holder: HTMLElement,
  animation: () => TextAnimationName | TextAnimation | undefined,
) {
  let word = holder.querySelector<HTMLElement>("[data-morph-word]")!;
  const empty = word.cloneNode(false) as HTMLElement;
  /** Where the word was before the status changed. */
  let held: WordPlace | undefined;

  /** All words in the holder, also those on their way out. */
  const all = (): HTMLElement[] => [...holder.querySelectorAll<HTMLElement>("[data-morph-word]")];

  /** The way words change here, with a wait where the app gave none. */
  const recipe = (delay: number): TextAnimationName | TextAnimation => {
    const given = animation() ?? WORDS;
    // Whole rows move only under this name.
    if (given === "roll") return given;
    const own = typeof given === "string" ? TEXT_ANIMATIONS[given] : given;
    return { ...own, delay: own.delay ?? delay };
  };

  /** Writes the word that is there, without motion. */
  const put = (text: string): void => {
    stopTextSwap(word);
    if (word.textContent !== text) word.textContent = text;
  };

  return {
    put,

    /** Remembers where the word is. Call it before the status changes. */
    hold(): void {
      held = placeOf(word);
    },

    /** Shows the next word at once, empty for none, and takes leaving ones away. */
    putAlone(text: string): void {
      for (const each of all()) if (each !== word) each.remove();
      put(text);
    },

    /** Changes to the next word, empty for none. Call it after the status has changed. */
    changeTo(text: string, { leave, come }: WordTiming): void {
      const old = word.firstChild?.nodeValue ?? "";
      if (old === text) return;
      const isInPlace = held !== undefined && isSamePlace(held, placeOf(word));
      if (old && text && isInPlace) {
        swapText(word, text, { animation: recipe(startsAlike(old, text) ? come : OTHER_WORD) });
        return;
      }
      const last = word;
      word = empty.cloneNode(false) as HTMLElement;
      holder.append(word);
      if (old && held) sendAway(last, held, leave);
      else last.remove();
      if (text) swapText(word, text, { animation: recipe(come) });
    },

    /** Ends the motion of all words. */
    destroy(): void {
      all().forEach(stopTextSwap);
    },
  };
}

/** Reads where a word stands and how large it is. */
function placeOf(word: HTMLElement): WordPlace {
  const style = getComputedStyle(word);
  return { start: style.insetInlineStart, top: style.top, size: style.fontSize, line: style.lineHeight };
}

/** Tells whether a word can change where it is. */
const isSamePlace = (one: WordPlace, other: WordPlace): boolean =>
  one.start === other.start && one.top === other.top && one.size === other.size;

/** Tells whether two words share enough letters at the start to be the same word going on. */
const startsAlike = (one: string, other: string): boolean =>
  one.length > 2 && one.slice(0, 3) === other.slice(0, 3);

/** Lets a word fade upwards from the place it had, then removes it. */
function sendAway(word: HTMLElement, from: WordPlace, wait: number): void {
  word.style.insetInlineStart = from.start;
  word.style.top = from.top;
  word.style.fontSize = from.size;
  word.style.lineHeight = from.line;
  const frames = [
    { opacity: 1, translate: "0 0", filter: "blur(0px)" },
    { opacity: 0, translate: "0 -8px", filter: "blur(3px)" },
  ];
  animateAfter(word, wait, frames, LEAVE).onfinish = () => {
    stopTextSwap(word);
    word.remove();
  };
}
