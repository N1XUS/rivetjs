// `import peaks, { duration } from "./note.mp3?peaks"`: the bars of a recording that belongs to the app, read once by the
// build. The browser then downloads and decodes nothing to draw them.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { rivetCacheDir } from "../cache-dir.ts";
import { diskCache, hash } from "../images/cache.ts";

/** As many as `@rivetjs/cdk/voice` reads in the browser; fewer bars are averages of these. */
const PARTS = 96;
/** Part of every cache key: raise it when the numbers for the same file change. */
const VERSION = "1";

export interface PeaksRequest {
  file: string;
  parts: number;
}

interface Sound {
  channels: Float32Array[];
  rate: number;
}

/** The request of a `…?peaks` id, `null` for every other module. */
export function parsePeaksId(id: string): PeaksRequest | null {
  const at = id.indexOf("?");
  if (at < 0) return null;
  const query = new URLSearchParams(id.slice(at + 1));
  if (!query.has("peaks")) return null;
  const file = id.slice(0, at);
  if (!/\.(?:mp3|wav)$/i.test(file))
    throw new Error(`${file}: ?peaks reads .mp3 and .wav files. For another format pass the file as \`src\`: the browser reads it`);
  const text = query.get("parts");
  const parts = text === null ? PARTS : Number(text);
  if (!Number.isInteger(parts) || parts < 1 || parts > 2000) throw new Error(`${file}: \`parts\` must be a whole number from 1 to 2000, got "${text}"`);
  return { file, parts };
}

/** Source of the module behind a `?peaks` import. */
export async function peaksModule({ file, parts }: PeaksRequest): Promise<string> {
  const data = await readFile(file);
  const cache = diskCache(join(rivetCacheDir(), "peaks"));
  const name = hash(VERSION, String(parts), "\0", data) + ".js";
  const known = await cache.get(name);
  if (known) return known.toString("utf8");
  let sound: Sound;
  try {
    sound = /\.wav$/i.test(file) ? readWav(data) : await readMp3(data);
  } catch (error) {
    throw new Error(`${file}: ${(error as Error).message}`, { cause: error });
  }
  const seconds = Math.round(((sound.channels[0]?.length ?? 0) / sound.rate) * 100) / 100;
  if (!(seconds > 0)) throw new Error(`${file}: no sound found in this file`);
  const code = `export const duration = ${seconds};\nexport default /* @__PURE__ */ Object.freeze([${peaksOf(sound.channels, parts).join(",")}]);\n`;
  await cache.set(name, Buffer.from(code));
  return code;
}

/** Average loudness (RMS) of each part over all channels, the loudest part being 1: as `getAudioPeaks` in the browser. */
export function peaksOf(channels: readonly Float32Array[], parts: number): number[] {
  const length = channels[0]?.length ?? 0;
  const loudness = Array.from({ length: parts }, (_, i) => {
    const from = Math.floor((i * length) / parts);
    const to = Math.min(length, Math.max(from + 1, Math.floor(((i + 1) * length) / parts)));
    let sum = 0;
    for (const channel of channels) for (let j = from; j < to; j++) sum += channel[j]! * channel[j]!;
    return to > from ? Math.sqrt(sum / ((to - from) * channels.length)) : 0;
  });
  const loudest = loudness.reduce((a, b) => Math.max(a, b), 0);
  return loudness.map((value) => (loudest ? Math.round((value / loudest) * 100) / 100 : 0));
}

async function readMp3(data: Buffer): Promise<Sound> {
  let MPEGDecoder: new () => {
    ready: Promise<void>;
    decode(data: Uint8Array): { channelData: Float32Array[]; sampleRate: number };
    free(): void;
  };
  try {
    ({ MPEGDecoder } = await import("mpg123-decoder" as string));
  } catch (error) {
    if ((error as { code?: string }).code !== "ERR_MODULE_NOT_FOUND") throw error;
    throw new Error("`?peaks` needs `mpg123-decoder` to read MP3 files: npm i -D mpg123-decoder", { cause: error });
  }
  const decoder = new MPEGDecoder();
  await decoder.ready;
  try {
    const { channelData, sampleRate } = decoder.decode(data);
    return { channels: channelData, rate: sampleRate };
  } finally {
    decoder.free();
  }
}

/** PCM (8, 16, 24, 32 bit) and float (32, 64 bit) WAV files. */
export function readWav(data: Buffer): Sound {
  if (data.toString("latin1", 0, 4) !== "RIFF" || data.toString("latin1", 8, 12) !== "WAVE") throw new Error("not a WAV file");
  let format = 0;
  let count = 0;
  let rate = 0;
  let bits = 0;
  for (let at = 12; at + 8 <= data.length;) {
    const name = data.toString("latin1", at, at + 4);
    const size = data.readUInt32LE(at + 4);
    const start = at + 8;
    if (name === "fmt ") {
      if (start + 16 > data.length) break;
      format = data.readUInt16LE(start);
      count = data.readUInt16LE(start + 2);
      rate = data.readUInt32LE(start + 4);
      bits = data.readUInt16LE(start + 14);
      // "Extensible": the real format is the first field of a longer id.
      if (format === 0xfffe && size >= 26 && start + 26 <= data.length) format = data.readUInt16LE(start + 24);
    } else if (name === "data") {
      const bytes = bits / 8;
      const read =
        format === 3 && bits === 32
          ? (i: number) => data.readFloatLE(i)
          : format === 3 && bits === 64
            ? (i: number) => data.readDoubleLE(i)
            : format === 1 && bits === 8
              ? (i: number) => (data[i]! - 128) / 128
              : format === 1 && (bits === 16 || bits === 24 || bits === 32)
                ? (i: number) => data.readIntLE(i, bytes) / 2 ** (bits - 1)
                : undefined;
      if (!read || !count || !rate) throw new Error(`this kind of WAV file is not supported (format ${format}, ${bits} bit)`);
      // A recorder that was cut off leaves a length that is too long.
      const frames = Math.floor(Math.min(size, data.length - start) / (bytes * count));
      const channels = Array.from({ length: count }, (_, c) => Float32Array.from({ length: frames }, (_, i) => read(start + (i * count + c) * bytes)));
      return { channels, rate };
    }
    // Chunks start at even positions.
    at = start + size + (size % 2);
  }
  throw new Error("this WAV file holds no sound");
}
