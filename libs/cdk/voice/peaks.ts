// Peaks for a recording's waveform, and the time format every voice component shares.

/** Decodes at a low sample rate: enough for bars, a fraction of the memory of the full recording. */
const decode = async (data: ArrayBuffer): Promise<AudioBuffer> => {
  let offline: OfflineAudioContext;
  try {
    offline = new OfflineAudioContext(1, 1, 8000);
  } catch {
    offline = new OfflineAudioContext(1, 1, 44_100);
  }
  return offline.decodeAudioData(data);
};

/**
 * Loudness of a recording in `count` equal parts, 0–1, the loudest part being 1. Decodes the whole file in the browser: for
 * long recordings compute the peaks once (on upload) and store them.
 *
 * A string is a URL and is fetched (the only voice helper that uses the network); a `Blob` or `ArrayBuffer` stays on the page
 * and is not changed. Rejects when the file cannot be fetched or decoded, and with an `AbortError` after `signal` aborts.
 */
export const getAudioPeaks = async (source: string | Blob | ArrayBuffer, count: number, signal?: AbortSignal): Promise<number[]> =>
  (await getAudioShape(source, count, signal)).peaks;

/** What a waveform needs to know about a recording. */
export interface AudioShape {
  /** Loudness of equal parts, 0–1. */
  peaks: number[];
  /** Length in seconds. */
  duration: number;
}

/** `getAudioPeaks` with the length, which the decoded file knows anyway. */
export async function getAudioShape(source: string | Blob | ArrayBuffer, count: number, signal?: AbortSignal): Promise<AudioShape> {
  signal?.throwIfAborted();
  let data: ArrayBuffer;
  if (typeof source === "string") {
    const response = await fetch(source, { signal });
    if (!response.ok) throw new Error(`Could not load the audio: ${response.status}`);
    data = await response.arrayBuffer();
  } else if (source instanceof ArrayBuffer) {
    // Decoding empties the buffer it gets.
    data = source.slice(0);
  } else {
    data = await source.arrayBuffer();
  }
  signal?.throwIfAborted();
  const audio = await decode(data);
  signal?.throwIfAborted();
  const channels = Array.from({ length: audio.numberOfChannels }, (_, i) => audio.getChannelData(i));
  return { peaks: peaksOf(channels, count), duration: Math.round(audio.duration * 100) / 100 };
}

/** Average loudness (RMS) of each part, over all channels, scaled to the loudest part. */
export function peaksOf(channels: readonly Float32Array[], count: number): number[] {
  const parts = Math.max(0, Math.floor(count));
  const length = channels[0]?.length ?? 0;
  const peaks: number[] = [];
  let loudest = 0;
  for (let i = 0; i < parts; i++) {
    const from = Math.floor((i * length) / parts);
    const to = Math.max(from + 1, Math.floor(((i + 1) * length) / parts));
    // 4000 samples describe a part well; an hour of audio does not need more.
    const step = Math.max(1, Math.floor((to - from) / 4000));
    let sum = 0;
    let seen = 0;
    for (const channel of channels) {
      for (let j = from; j < to && j < length; j += step) {
        sum += channel[j]! * channel[j]!;
        seen++;
      }
    }
    const value = seen ? Math.sqrt(sum / seen) : 0;
    peaks.push(value);
    if (value > loudest) loudest = value;
  }
  return loudest ? peaks.map((value) => Math.round((value / loudest) * 1000) / 1000) : peaks;
}

/** `0:42`, `12:05`, `1:02:18`. Rounds down; an unknown length (`NaN`, `Infinity`) reads `0:00`. */
export function formatDuration(seconds: number): string {
  const whole = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const rest = String(whole % 60).padStart(2, "0");
  return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}

/**
 * Fits stored peaks to `count` bars: averages when there are more, repeats the nearest when there are fewer. Pure, so the
 * server and the browser give the same bars. Without peaks it returns `undefined`.
 */
export function fitPeaks(peaks: readonly number[] | undefined, count: number): number[] | undefined {
  const size = peaks?.length ?? 0;
  if (!size) return undefined;
  return Array.from({ length: count }, (_, i) => {
    const from = Math.floor((i * size) / count);
    const to = Math.max(from + 1, Math.floor(((i + 1) * size) / count));
    let sum = 0;
    for (let j = from; j < to; j++) sum += peaks![j]!;
    return Math.round(Math.min(1, Math.max(0, sum / (to - from))) * 100) / 100;
  });
}
