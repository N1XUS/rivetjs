import { activeWordAt } from "./active-word.ts";
import type { TimedWord } from "./active-word.ts";

/** Milliseconds in which a scroll of the box is taken for our own. */
const OWN_SCROLL_TIME = 700;

/** What `followWords` can be told. */
interface FollowOptions {
  /** Whether the box scrolls to the spoken word. Read each time. @default true */
  autoScroll?: () => boolean;
}

/** Marks the words of a box while the sound plays. */
export interface WordFollower {
  /** Marks the words for this time. Touches only the words that change. */
  show(time: number): void;
  /** Follow playback again after the reader scrolled away (a word was pressed). */
  resume(): void;
  /** Ends it. The marks stay as they are. */
  stop(): void;
}

/** A word in the box, with its time read once. */
interface BoxWord extends TimedWord {
  /** The element that gets the marks. */
  element: HTMLElement;
}

/** Marks the words in `box`, and scrolls `box` (never the page) unless the reader scrolled away from the spoken word. */
export function followWords(box: HTMLElement, options: FollowOptions = {}): WordFollower {
  /** The words in reading order, `undefined` when they have to be read again. */
  let words: BoxWord[] | undefined;
  let active = -1;
  let shownTime = -1;
  const scroll = followScroll(box, () => words?.[active]?.element);

  // The words changed: read them again and mark them from scratch.
  const changes = new MutationObserver(() => {
    words = undefined;
    active = -1;
    // A paused recording sends no new time.
    follower.show(shownTime);
  });
  changes.observe(box, { attributeFilter: ["data-start"], childList: true, subtree: true });

  const follower: WordFollower = {
    show(time) {
      shownTime = time;
      const known = words;
      const list = (words ??= wordsIn(box));
      const next = activeWordAt(list, time);
      if (next === active && known) return;
      if (known) moveMarks(list, active, next);
      else markAll(list, next);
      active = next;
      if (next >= 0 && options.autoScroll?.() !== false) scroll.reveal(list[next]!.element);
    },
    resume: () => scroll.resume(),
    stop() {
      changes.disconnect();
      scroll.stop();
    },
  };
  return follower;
}

/** Reads the words of the box in their order. */
const wordsIn = (box: HTMLElement): BoxWord[] =>
  [...box.querySelectorAll<HTMLElement>("[data-word]")].map((element) => ({
    start: Number(element.dataset.start),
    element,
  }));

/** Marks every word, over marks from the server or from an earlier follower. */
function markAll(words: readonly BoxWord[], active: number): void {
  for (let i = 0; i < words.length; i++) {
    words[i]!.element.toggleAttribute("data-spoken", i <= active);
    words[i]!.element.toggleAttribute("data-active", i === active);
  }
}

/** Marks the words between the last active one and the next, and no others. */
function moveMarks(words: readonly BoxWord[], from: number, to: number): void {
  words[from]?.element.removeAttribute("data-active");
  for (let i = from + 1; i <= to; i++) words[i]!.element.setAttribute("data-spoken", "");
  for (let i = to + 1; i <= from; i++) words[i]!.element.removeAttribute("data-spoken");
  words[to]?.element.setAttribute("data-active", "");
}

/** Keeps the spoken word in view until the reader scrolls away. */
interface ScrollFollower {
  /** Scrolls the box to a word that is not comfortably in view. */
  reveal: (word: HTMLElement) => void;
  /** Scrolls again after the reader went away. */
  resume: () => void;
  /** Stops listening to the box. */
  stop: () => void;
}

/** Scrolls the box after the spoken word, and hears when the reader scrolls it. */
function followScroll(box: HTMLElement, activeWord: () => HTMLElement | undefined): ScrollFollower {
  let isAway = false;
  let ownScrollUntil = 0;

  /** Hears whether the reader scrolled the spoken word out of view, or back into it. */
  const onScroll = (): void => {
    if (performance.now() < ownScrollUntil) return;
    const word = activeWord();
    isAway = word !== undefined && !isInView(box, word);
  };
  box.addEventListener("scroll", onScroll, { passive: true });

  const follower: ScrollFollower = {
    reveal(word) {
      if (isAway || box.scrollHeight <= box.clientHeight) return;
      const outer = box.getBoundingClientRect();
      const inner = word.getBoundingClientRect();
      // Reading room of one line above, two below.
      const isReadable =
        inner.top >= outer.top + inner.height && inner.bottom <= outer.bottom - inner.height * 2;
      if (isReadable) return;
      ownScrollUntil = performance.now() + OWN_SCROLL_TIME;
      const isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
      box.scrollTo({
        top: box.scrollTop + inner.top - outer.top - box.clientHeight / 3,
        behavior: isStill ? "auto" : "smooth",
      });
    },
    resume() {
      isAway = false;
    },
    stop: () => box.removeEventListener("scroll", onScroll),
  };
  return follower;
}

/** Tells whether any part of the word can be seen in the box. */
const isInView = (box: HTMLElement, word: HTMLElement): boolean => {
  const outer = box.getBoundingClientRect();
  const inner = word.getBoundingClientRect();
  return inner.bottom > outer.top && inner.top < outer.bottom;
};
