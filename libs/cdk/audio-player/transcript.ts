// Timing of a transcript: which word is spoken at a moment, and a follower that marks the words of a box and keeps the
// spoken one in view.
//
// DOM contract: words are `[data-word]` with `data-start` (seconds), in reading order. The follower writes `data-spoken`
// on words already said and `data-active` on the current one.

export interface TimedWord {
  /** Seconds from the start of the recording. */
  readonly start: number;
}

/** Index of the last word that starts at or before `time`; `-1` before the first. `words` are in order of `start`. */
export function activeWordAt(words: readonly TimedWord[], time: number): number {
  let low = 0;
  let high = words.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (words[middle]!.start <= time) low = middle + 1;
    else high = middle;
  }
  return low - 1;
}

export interface WordFollower {
  /** Marks the words for this time. Touches only the words that change. */
  show(time: number): void;
  /** Follow playback again after the reader scrolled away (a word was pressed). */
  resume(): void;
  stop(): void;
}

/** Marks the words in `box`, and scrolls `box` (never the page) unless the reader scrolled away from the spoken word. */
export function followWords(box: HTMLElement, options: { autoScroll?: () => boolean } = {}): WordFollower {
  let words: { start: number; element: HTMLElement }[] | undefined;
  let active = -1;
  let shown = -1;
  let isAway = false;
  let ownScrollUntil = 0;

  const collect = () => (words ??= [...box.querySelectorAll<HTMLElement>("[data-word]")].map((element) => ({ start: Number(element.dataset.start), element })));

  // The words changed: read them again and mark them from scratch.
  const changes = new MutationObserver(() => {
    words = undefined;
    active = -1;
    // A paused recording sends no new time.
    follower.show(shown);
  });
  changes.observe(box, { childList: true, subtree: true });

  const isInView = (word: HTMLElement): boolean => {
    const outer = box.getBoundingClientRect();
    const inner = word.getBoundingClientRect();
    return inner.bottom > outer.top && inner.top < outer.bottom;
  };
  const onScroll = () => {
    if (performance.now() < ownScrollUntil) return;
    const word = words?.[active]?.element;
    isAway = word !== undefined && !isInView(word);
  };
  box.addEventListener("scroll", onScroll, { passive: true });

  const reveal = (word: HTMLElement) => {
    if (isAway || options.autoScroll?.() === false || box.scrollHeight <= box.clientHeight) return;
    const outer = box.getBoundingClientRect();
    const inner = word.getBoundingClientRect();
    // Reading room of one line above, two below.
    if (inner.top >= outer.top + inner.height && inner.bottom <= outer.bottom - inner.height * 2) return;
    ownScrollUntil = performance.now() + 700;
    box.scrollTo({
      top: box.scrollTop + inner.top - outer.top - box.clientHeight / 3,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };

  const follower: WordFollower = {
    show(time) {
      shown = time;
      const isFirst = words === undefined;
      const list = collect();
      const next = activeWordAt(list, time);
      if (next === active && !isFirst) return;
      if (isFirst) {
        // Marks from the server or from an earlier follower.
        for (let i = 0; i < list.length; i++) {
          list[i]!.element.toggleAttribute("data-spoken", i <= next);
          list[i]!.element.toggleAttribute("data-active", i === next);
        }
      } else {
        list[active]?.element.removeAttribute("data-active");
        for (let i = active + 1; i <= next; i++) list[i]!.element.setAttribute("data-spoken", "");
        for (let i = next + 1; i <= active; i++) list[i]!.element.removeAttribute("data-spoken");
        list[next]?.element.setAttribute("data-active", "");
      }
      active = next;
      if (next >= 0) reveal(list[next]!.element);
    },
    resume() {
      isAway = false;
    },
    stop() {
      changes.disconnect();
      box.removeEventListener("scroll", onScroll);
    },
  };
  return follower;
}

export interface TranscriptControllerOptions {
  /** A word was chosen. Without it the words are plain text. */
  onSeek?: (time: number) => void;
  /** Keep the spoken word in view. @default true */
  autoScroll?: () => boolean;
  /** Said with a word that has the keyboard focus, e.g. "Play from 0:12". */
  describe?: (time: number) => string;
}

export interface TranscriptController {
  /** Starts in `box`. Returns the cleanup. */
  connect(box: HTMLElement): () => void;
  /** Marks the words for this time. */
  show(time: number): void;
  onClick(event: MouseEvent): void;
  onKeyDown(event: KeyboardEvent): void;
  onFocusIn(event: FocusEvent): void;
  onFocusOut(event: FocusEvent): void;
}

/**
 * A transcript box: one tab stop, however many words. The words stay plain text for reading; only the word that has the
 * focus is a button. Arrow keys move by word and by line, Home / End to the ends, Enter or Space seeks, a press seeks.
 */
export function createTranscript(options: TranscriptControllerOptions): TranscriptController {
  let follower: WordFollower | undefined;
  let time = -1;

  const wordOf = (event: Event): HTMLElement | null => (event.target as Element | null)?.closest<HTMLElement>("[data-word]") ?? null;
  const wordsOf = (box: Element): HTMLElement[] => [...box.querySelectorAll<HTMLElement>("[data-word]")];
  const seek = (word: HTMLElement): void => {
    follower?.resume();
    options.onSeek?.(Number(word.dataset.start));
  };
  const focusWord = (word: HTMLElement | undefined, preventScroll = false): void => {
    if (!word) return;
    word.tabIndex = -1;
    word.setAttribute("role", "button");
    if (options.describe) word.setAttribute("aria-description", options.describe(Number(word.dataset.start)));
    word.focus({ preventScroll });
  };
  /** Where the keyboard starts: the spoken word, else the first. */
  const entryOf = (box: Element): HTMLElement | undefined => box.querySelector<HTMLElement>("[data-word][data-active]") ?? wordsOf(box)[0];
  /** The closest word on the next (`1`) or previous (`-1`) line. */
  const onNextLine = (words: HTMLElement[], from: number, direction: 1 | -1): number => {
    const start = words[from]!.getBoundingClientRect();
    const middle = start.left + start.width / 2;
    let line: number | undefined;
    let best = from;
    let distance = Infinity;
    for (let i = from + direction; i >= 0 && i < words.length; i += direction) {
      const box = words[i]!.getBoundingClientRect();
      if (Math.abs(box.top - start.top) < 2) continue;
      line ??= box.top;
      if (Math.abs(box.top - line) >= 2) break;
      const off = Math.abs(box.left + box.width / 2 - middle);
      if (off < distance) {
        distance = off;
        best = i;
      }
    }
    return best;
  };

  return {
    connect(box) {
      follower = followWords(box, { autoScroll: options.autoScroll });
      follower.show(time);
      return () => {
        follower?.stop();
        follower = undefined;
      };
    },
    show(next) {
      time = next;
      follower?.show(next);
    },
    onClick(event) {
      const word = wordOf(event);
      // The end of a text selection is not a press.
      if (!options.onSeek || !word || getSelection()?.isCollapsed === false) return;
      focusWord(word, true);
      seek(word);
    },
    onKeyDown(event) {
      const box = event.currentTarget as HTMLElement;
      if (!options.onSeek || event.altKey || event.ctrlKey || event.metaKey) return;
      // The box itself still has the focus when it came before this code: the first key goes to a word.
      if (event.target === box && /^(Arrow|Home|End|Enter| )/.test(event.key)) focusWord(entryOf(box));
      const word = event.target === box ? (document.activeElement?.closest<HTMLElement>("[data-word]") ?? null) : wordOf(event);
      if (!word) return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (!event.repeat) seek(word);
        return;
      }
      const words = wordsOf(box);
      const index = words.indexOf(word);
      const forward = getComputedStyle(box).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
      let next: number;
      switch (event.key) {
        case "ArrowRight":
        case "ArrowLeft":
          next = index + (event.key === forward ? 1 : -1);
          break;
        case "ArrowDown":
          next = onNextLine(words, index, 1);
          break;
        case "ArrowUp":
          next = onNextLine(words, index, -1);
          break;
        case "Home":
          next = 0;
          break;
        case "End":
          next = words.length - 1;
          break;
        default:
          return;
      }
      event.preventDefault();
      if (next !== index) focusWord(words[next]);
    },
    onFocusIn(event) {
      const box = event.currentTarget as HTMLElement;
      if (event.target !== box) {
        // Shift+Tab from a word leaves the box.
        if (wordOf(event)) box.tabIndex = -1;
        return;
      }
      if (!options.onSeek || !box.matches(":focus-visible")) return;
      focusWord(entryOf(box));
    },
    onFocusOut(event) {
      const box = event.currentTarget as HTMLElement;
      const word = wordOf(event);
      if (word) for (const name of ["tabindex", "role", "aria-description"]) word.removeAttribute(name);
      if (!box.contains(event.relatedTarget as Node | null)) box.tabIndex = 0;
    },
  };
}
