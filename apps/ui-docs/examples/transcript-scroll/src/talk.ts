import type { TranscriptWordData } from "@rivetjs/ui/transcript";
import type { Loudness } from "./demo-audio.ts";

/** Spreads the words of a talk over its length. Your transcription service returns these times. */
export function timed(lines: readonly (readonly [speaker: string, text: string])[], seconds: number): TranscriptWordData[] {
  const words = lines.flatMap(([speaker, text]) => text.split(" ").map((word) => ({ text: word, speaker })));
  const total = words.reduce((sum, word) => sum + word.text.length + 2, 0);
  let at = 0;
  return words.map((word) => {
    const start = Math.round((at / total) * seconds * 100) / 100;
    at += word.text.length + 2;
    return { ...word, start, end: Math.round(((at - 1.5) / total) * seconds * 100) / 100 };
  });
}

/** The sound swells with every word. */
export const loudnessOf =
  (words: readonly TranscriptWordData[]): Loudness =>
  (t) => {
    const word = words.find((entry) => t >= entry.start && t < entry.end!);
    if (!word) return 0;
    const share = (t - word.start) / (word.end! - word.start);
    return Math.pow(Math.sin(share * Math.PI), 0.6) * (0.5 + 0.5 * Math.abs(Math.sin(word.start * 5)));
  };
