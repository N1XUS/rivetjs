// Sound for the examples: a low hum shaped like speech, made in the browser. Your app has real files:
// `<AudioPlayer src="/standup.mp3" duration={138} peaks={peaks} />`.

/** Loudness of a made-up voice at `t` seconds, 0-1: words in phrases, with pauses. */
export type Loudness = (t: number) => number;

export const speech =
  (seed: number): Loudness =>
  (t) => {
    const phrase = Math.min(1, Math.max(0, Math.sin(t * 0.9 + seed) * 2 + 1.5));
    const word = Math.pow(Math.abs(Math.sin(t * 3.1 + seed * 2.3)), 0.6);
    return phrase * word * (0.55 + 0.45 * Math.sin(t * 1.7 + seed * 5));
  };

/** Peaks for the waveform. A real app computes them once with `getAudioPeaks` and stores them. */
export const peaksOf = (seconds: number, loudness: Loudness): number[] =>
  Array.from({ length: 64 }, (_, i) => Math.round(Math.max(0.05, loudness(((i + 0.5) / 64) * seconds)) * 100) / 100);

function wav(seconds: number, loudness: Loudness, pitch: number): Blob {
  const rate = 8000;
  const size = Math.round(seconds * rate);
  const view = new DataView(new ArrayBuffer(44 + size));
  const text = (at: number, value: string) => [...value].forEach((char, i) => view.setUint8(at + i, char.charCodeAt(0)));
  text(0, "RIFF");
  view.setUint32(4, 36 + size, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  text(36, "data");
  view.setUint32(40, size, true);
  let level = 0;
  for (let i = 0; i < size; i++) {
    if (i % 80 === 0) level = loudness(i / rate);
    const turn = (i / rate) * pitch * Math.PI * 2;
    view.setUint8(44 + i, 128 + 30 * level * (Math.sin(turn) + 0.5 * Math.sin(turn * 2) + 0.25 * Math.sin(turn * 5)));
  }
  return new Blob([view], { type: "audio/wav" });
}

/** For `audioRef`: gives the element its sound on the first use. */
export const voice =
  (seconds: number, loudness: Loudness, pitch = 140) =>
  (audio: HTMLAudioElement): void => {
    audio.src = URL.createObjectURL(wav(seconds, loudness, pitch));
  };
