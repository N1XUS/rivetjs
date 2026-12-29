import type { VoiceSource } from "./types.ts";

/** A made-up voice for demos and tests: phrases with pauses, driven by the clock. Opens no microphone. */
export function simulateVoice(options: { seed?: number; pace?: number } = {}): VoiceSource {
  const { seed = 0, pace = 1 } = options;
  return () => {
    const t = (performance.now() / 1000) * pace + seed * 7.3;
    const phrase = Math.max(0, Math.sin(t * 1.1) + 0.95) / 1.95;
    const bands: number[] = [];
    let sum = 0;
    for (let k = 0; k < 5; k++) {
      const v = Math.max(0, phrase * (0.5 + 0.5 * Math.sin(t * (4.3 + k * 1.7) + k * 2.1)) * (0.7 + 0.3 * Math.sin(t * (11 + k))));
      bands.push(v);
      sum += v;
    }
    return { level: sum / 5, bands };
  };
}
