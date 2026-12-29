/** A word with the moment it is said. */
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
