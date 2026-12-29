import { controlIn, usesArrows } from "../gestures/touch.ts";
import { followWords } from "./follow-words.ts";
import type { WordFollower } from "./follow-words.ts";
import { isRtl } from "./scrub-time.ts";
import { wordForKey } from "./word-keys.ts";

/** What `createTranscript` can be told. */
export interface TranscriptControllerOptions {
  /** A word was chosen. Without it the words are plain text. */
  onSeek?: (time: number) => void;
  /** Keep the spoken word in view. @default true */
  autoScroll?: () => boolean;
  /** Said with a word that has the keyboard focus, e.g. "Play from 0:12". */
  describe?: (time: number) => string;
}

/** Marks and keys of a transcript box. Call each `on…` from the listener with its name. */
export interface TranscriptController {
  /** Starts in `box`. Returns the cleanup. */
  connect(box: HTMLElement): () => void;
  /** Marks the words for this time. */
  show(time: number): void;
  /** Goes to the word that was pressed. */
  onClick(event: MouseEvent): void;
  /** Goes through the words, and plays from one. */
  onKeyDown(event: KeyboardEvent): void;
  /** Passes the focus from the box to a word. */
  onFocusIn(event: FocusEvent): void;
  /** Makes the word plain text again. */
  onFocusOut(event: FocusEvent): void;
}

/** Keys for which the box passes its focus to a word. */
const WORD_KEYS = /^(Arrow|Home|End|Enter| )/;
/** What a word has only while it is focused. */
const FOCUS_ATTRIBUTES = ["tabindex", "role", "aria-description"];

/**
 * A transcript box: one tab stop, however many words. The words stay plain text for reading; only the word that has the
 * focus is a button. Arrow keys move by word and by line, Home / End to the ends, Enter or Space seeks, a press seeks.
 */
export function createTranscript(options: TranscriptControllerOptions): TranscriptController {
  let follower: WordFollower | undefined;
  let shownTime = -1;

  /** Plays from a word, and follows the sound again. */
  const seek = (word: HTMLElement): void => {
    follower?.resume();
    options.onSeek?.(timeOf(word));
  };
  /** Makes a word a button and focuses it. */
  const focusWord = (word: HTMLElement | undefined, preventScroll = false): void => {
    if (!word) return;
    word.tabIndex = -1;
    word.setAttribute("role", "button");
    if (options.describe) word.setAttribute("aria-description", options.describe(timeOf(word)));
    word.focus({ preventScroll });
  };
  /** Finds the word that a key is for. The box may still have the focus, when it came before this code. */
  const wordForEvent = (event: KeyboardEvent, box: HTMLElement): HTMLElement | null => {
    if (event.target !== box) return wordOf(event.target);
    if (WORD_KEYS.test(event.key)) focusWord(entryOf(box));
    return wordOf(document.activeElement);
  };
  /** Moves the focus to another word, by word, by line or to an end. */
  const moveFocus = (event: KeyboardEvent, box: HTMLElement, word: HTMLElement): void => {
    const words = wordsOf(box);
    const index = words.indexOf(word);
    const next = wordForKey(event.key, words, index, isRtl(box));
    if (next === undefined) return;
    event.preventDefault();
    if (next !== index) focusWord(words[next]);
  };

  const controller: TranscriptController = {
    connect(box) {
      follower = followWords(box, { autoScroll: options.autoScroll });
      follower.show(shownTime);
      return () => {
        follower?.stop();
        follower = undefined;
      };
    },
    show(time) {
      shownTime = time;
      follower?.show(time);
    },
    onClick(event) {
      const word = wordOf(event.target);
      if (!options.onSeek || !word || controlIn(event.target, word)) return;
      // The end of a text selection is not a press.
      if (getSelection()?.isCollapsed === false) return;
      focusWord(word, true);
      seek(word);
    },
    onKeyDown(event) {
      if (!options.onSeek || event.altKey || event.ctrlKey || event.metaKey) return;
      const box = event.currentTarget as HTMLElement;
      const word = wordForEvent(event, box);
      if (!word) return;
      const isPress = event.key === "Enter" || event.key === " ";
      // A link or a button of an app inside the word keeps its keys.
      if (controlIn(event.target, word) && (isPress || usesArrows(event.target))) return;
      if (!isPress) return moveFocus(event, box, word);
      event.preventDefault();
      if (!event.repeat) seek(word);
    },
    onFocusIn(event) {
      const box = event.currentTarget as HTMLElement;
      if (event.target === box) {
        if (options.onSeek && box.matches(":focus-visible")) focusWord(entryOf(box));
        return;
      }
      // Shift+Tab from a word leaves the box.
      if (wordOf(event.target)) box.tabIndex = -1;
    },
    onFocusOut(event) {
      const box = event.currentTarget as HTMLElement;
      const word = wordOf(event.target);
      if (word) for (const name of FOCUS_ATTRIBUTES) word.removeAttribute(name);
      if (!box.contains(event.relatedTarget as Node | null)) box.tabIndex = 0;
    },
  };
  return controller;
}

/** Finds the word around a place in the page. */
const wordOf = (target: EventTarget | null): HTMLElement | null =>
  (target as Element | null)?.closest<HTMLElement>("[data-word]") ?? null;

/** Lists the words of a box in their order. */
const wordsOf = (box: Element): HTMLElement[] => [...box.querySelectorAll<HTMLElement>("[data-word]")];

/** Reads when a word is said, in seconds. */
const timeOf = (word: HTMLElement): number => Number(word.dataset.start);

/** Where the keyboard starts: the spoken word, else the first. */
const entryOf = (box: Element): HTMLElement | undefined =>
  box.querySelector<HTMLElement>("[data-word][data-active]") ?? wordsOf(box)[0];
