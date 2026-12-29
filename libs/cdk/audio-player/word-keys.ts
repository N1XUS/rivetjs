/** Two words whose tops are closer than this many pixels stand on one line. */
const SAME_LINE = 2;

/** Index of the word that a key goes to, or `undefined` when it is not a key for moving. */
export function wordForKey(
  key: string,
  words: readonly HTMLElement[],
  from: number,
  isRtl: boolean,
): number | undefined {
  switch (key) {
    case "ArrowRight":
      return from + (isRtl ? -1 : 1);
    case "ArrowLeft":
      return from + (isRtl ? 1 : -1);
    case "ArrowDown":
      return wordOnNextLine(words, from, 1);
    case "ArrowUp":
      return wordOnNextLine(words, from, -1);
    case "Home":
      return 0;
    case "End":
      return words.length - 1;
  }
  return undefined;
}

/** Finds the closest word on the next (`1`) or previous (`-1`) line, or stays where there is none. */
function wordOnNextLine(words: readonly HTMLElement[], from: number, direction: 1 | -1): number {
  const start = placeOf(words[from]!);
  let lineTop: number | undefined;
  let closest = from;
  let closestDistance = Infinity;
  for (let i = from + direction; i >= 0 && i < words.length; i += direction) {
    const place = placeOf(words[i]!);
    if (Math.abs(place.top - start.top) < SAME_LINE) continue;
    lineTop ??= place.top;
    if (Math.abs(place.top - lineTop) >= SAME_LINE) break;
    const distance = Math.abs(place.middle - start.middle);
    if (distance >= closestDistance) continue;
    closestDistance = distance;
    closest = i;
  }
  return closest;
}

/** Where a word stands on the screen. */
interface Place {
  /** Distance of its top edge from the top of the window. */
  top: number;
  /** Distance of its middle from the left of the window. */
  middle: number;
}

/** Reads where a word stands. Nothing is written in between, so the layout is worked out once. */
function placeOf(word: HTMLElement): Place {
  const { left, top, width } = word.getBoundingClientRect();
  return { top, middle: left + width / 2 };
}
