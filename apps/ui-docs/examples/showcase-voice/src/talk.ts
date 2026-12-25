import type { TranscriptWordData } from "@rivetjs/ui/transcript";

// What a transcription service returns for `last-call.mp3`: every word with its times.
const LINES: readonly (readonly [speaker: string, words: readonly (readonly [text: string, start: number, end: number])[]])[] = [
  [
    "You",
    [
      ["Which", 0, 0.3],
      ["train", 0.3, 0.6],
      ["gets", 0.6, 0.84],
      ["me", 0.84, 1.02],
      ["to", 1.02, 1.14],
      ["Porto", 1.14, 1.5],
      ["before", 1.5, 1.74],
      ["noon?", 1.74, 2.16],
    ],
  ],
  [
    "Rivet",
    [
      ["The", 2.7, 3],
      ["08:02", 3, 3.72],
      ["arrives", 3.72, 4.2],
      ["at", 4.2, 4.32],
      ["11:14.", 4.32, 4.98],
      ["Shall", 5.46, 5.88],
      ["I", 5.88, 6],
      ["keep", 6, 6.12],
      ["a", 6.12, 6.18],
      ["window", 6.18, 6.36],
      ["seat?", 6.36, 6.84],
    ],
  ],
  [
    "You",
    [
      ["Yes,", 7.2, 7.86],
      ["and", 7.86, 8.16],
      ["remind", 8.16, 8.4],
      ["me", 8.4, 8.64],
      ["an", 8.64, 8.76],
      ["hour", 8.76, 8.88],
      ["before.", 8.88, 9.36],
    ],
  ],
];

export const LAST_CALL: TranscriptWordData[] = LINES.flatMap(([speaker, words]) => words.map(([text, start, end]) => ({ text, start, end, speaker })));

/** Seconds. Known up front, so the player shows its length and its waveform before a byte of sound is loaded. */
export const LAST_CALL_DURATION = 9.8;

/** Computed once from the file with `getAudioPeaks` and stored. */
export const LAST_CALL_PEAKS = [
  0.68, 0.44, 0.21, 0.57, 0.65, 0.32, 0.58, 0.08, 0.47, 0.26, 0.2, 0.35, 0.41, 0.24, 0.09, 0.05, 0.05, 0.05, 0.64, 0.63, 0.64, 0.51, 0.25, 0.51, 0.4, 0.51,
  0.25, 0.36, 0.41, 0.36, 0.22, 0.32, 0.31, 0.2, 0.06, 0.05, 0.05, 0.45, 0.44, 0.39, 0.42, 0.49, 0.32, 0.31, 0.05, 0.05, 0.05, 0.66, 0.67, 0.07, 0.05, 0.05,
  0.69, 1, 0.71, 0.46, 0.66, 0.44, 0.51, 0.25, 0.23, 0.14, 0.05, 0.05,
];
